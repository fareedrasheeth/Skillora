import test from 'node:test';
import assert from 'node:assert/strict';
import { messagePage, messageSubmission, ticketApi, ticketSubmission } from '../src/api/support/tickets.js';
import { watchTicket } from '../src/api/support/watchTicket.js';

const baseUrl = '/api/v1';
const root = baseUrl + '/support';
const api = ticketApi({ baseUrl, getAccessToken: () => 'token' });
const file = new File(['test'], 'proof.pdf', { type: 'application/pdf' });

test('a message retry reuses both its protected upload and its key until acknowledged', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, ...options });
    if (url.endsWith('/attachments')) return Response.json({ id: 'proof' });
    if (calls.length === 2) throw new Error('response lost');
    return Response.json({ id: 'sent' });
  });
  const submit = messageSubmission(api, 'ticket');
  const draft = { body: '  More details? ', file, requestAdditionalInfo: true };
  await assert.rejects(submit(draft), { status: 0 });
  await submit(draft);
  await submit({ body: '', file });
  const [upload, first, retry, nextUpload, next] = calls;
  assert.equal(upload.url, root + '/tickets/ticket/attachments');
  assert.equal(upload.body.get('file').name, file.name);
  assert.equal(upload.headers['Content-Type'], undefined);
  assert.equal(nextUpload.url, upload.url);
  assert.equal(first.url, root + '/tickets/ticket/messages');
  assert.deepEqual(JSON.parse(first.body), { body: 'More details?', fileIds: ['proof'], requestAdditionalInfo: true });
  assert.equal(first.body, retry.body);
  assert.ok(first.headers['Idempotency-Key']);
  assert.equal(first.headers['Idempotency-Key'], retry.headers['Idempotency-Key']);
  assert.notEqual(next.headers['Idempotency-Key'], retry.headers['Idempotency-Key']);
  assert.equal(JSON.parse(next.body).body, undefined);
  assert.ok(calls.every(call => call.headers.Authorization === 'Bearer token'));
});

test('intake uploads carry company scope and only the receipt ID goes in the ticket', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, ...options });
    return Response.json({ id: 'uploaded' });
  });
  await ticketSubmission(api)({ subject: 'Help', description: 'Details', categoryId: 'a', companyId: 'b', file });
  assert.equal(calls[0].url, root + '/attachments');
  assert.equal(calls[0].body.get('companyId'), 'b');
  assert.deepEqual(JSON.parse(calls[1].body), {
    subject: 'Help', description: 'Details', categoryId: 'a', companyId: 'b', fileIds: ['uploaded'],
  });
});

test('only an authorised download returns bytes and a safe local file name', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, ...options });
    if (calls.length > 1) return Response.json({}, { status: 404 });
    return new Response(new Uint8Array([0, 255]), {
      headers: { 'Content-Disposition': "attachment; filename*=UTF-8''..%2Fmy%20proof.pdf" },
    });
  });
  assert.deepEqual(await api.download('t', 'f'), { fileName: 'my proof.pdf', bytes: new Uint8Array([0, 255]) });
  assert.equal(calls[0].url, root + '/tickets/t/attachments/f');
  assert.equal(calls[0].headers.Authorization, 'Bearer token');
  await assert.rejects(api.download('t', 'f'), { status: 404 });
});

test('latest history follows the final page while explicit pages stay fixed', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, ...options });
    return Response.json({ size: 20, totalItems: 41 });
  });
  const { signal } = new AbortController();
  await messagePage(api, 't', null, signal);
  await messagePage(api, 't', 1, signal);
  assert.deepEqual(calls.map(call => call.url), [0, 2, 1].map(page =>
    root + '/tickets/t/messages?page=' + page + '&size=20'));
  assert.ok(calls.every(call => call.signal === signal));
});

test('notification reads and conversation markers use distinct authenticated endpoints', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, ...options });
    return options.method === 'PUT' ? new Response(null, { status: 204 }) : Response.json({});
  });
  await api.notifications(1);
  await api.notification('alert');
  await api.readNotification('alert');
  await api.conversation('t');
  await api.markRead('t', 'visible');
  assert.deepEqual(calls.map(call => [call.method, call.url.slice(root.length)]), [
    ['GET', '/notifications?page=1&size=20'], ['GET', '/notifications/alert'],
    ['PUT', '/notifications/alert/read'], ['GET', '/tickets/t/conversation'],
    ['PUT', '/tickets/t/conversation/read'],
  ]);
  assert.equal(calls[2].body, undefined);
  assert.deepEqual(JSON.parse(calls[4].body), { throughMessageId: 'visible' });
});

test('live reconnect renews credentials, resubscribes and refreshes only the active ticket', async () => {
  let token = 'first';
  let count = 0;
  const client = {
    activate() { this.active = true; },
    deactivate() { this.active = false; },
    subscribe(topic, receive) {
      assert.equal(topic, '/topic/support/tickets/t');
      this.receive = receive;
    },
  };
  const stop = watchTicket('https://example.test' + root, () => token, 't', () => count++, client);
  assert.equal(client.brokerURL, 'wss://example.test/api/v1/support/ws');
  for (const value of ['first', 'second']) {
    token = value;
    await client.beforeConnect();
    assert.equal(client.connectHeaders.Authorization, 'Bearer ' + value);
    client.onConnect();
  }
  client.receive({ body: '{"ticketId":"other","messageId":"m"}' });
  client.receive({ body: '{"ticketId":"t","messageId":"m"}' });
  assert.equal(count, 3);
  client.onWebSocketClose({ code: 1008 });
  assert.equal(count, 4);
  stop();
  assert.equal(client.active, false);
});
