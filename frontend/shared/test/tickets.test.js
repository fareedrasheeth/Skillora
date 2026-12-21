import test from 'node:test';
import assert from 'node:assert/strict';
import { ticketApi, ticketSubmission } from '../src/api/support/tickets.js';
import { actionsFor } from '../src/contracts/support/tickets.js';

const baseUrl = '/api/v1/';
const ticket = { id: 'ticket-id', version: 7 };
const api = ticketApi({ baseUrl, getAccessToken: () => 'test-token' });

function capture(t) {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, ...options, body: options.body && JSON.parse(options.body) });
    return Response.json(ticket);
  });
  return calls;
}

test('queue filters are encoded and never carried over to assigned or requester scope', async t => {
  const calls = capture(t);
  const filters = { assignment: 'unassigned', q: ' A & B ', priority: 'HIGH', status: 'OPEN', categoryId: 'cat' };
  await api.list({ scope: 'queue', ...filters, page: 2 });
  await api.list({ scope: 'assigned', assignment: 'me' });
  await api.list({ scope: 'mine', assigneeId: 'other' });
  assert.equal(calls[0].url, '/api/v1/support/tickets?scope=queue&page=2&size=7&q=A%20%26%20B&priority=HIGH&status=OPEN&categoryId=cat&assignment=unassigned');
  assert.equal(calls[1].url, '/api/v1/support/tickets?scope=assigned&page=0&size=7');
  assert.equal(calls[2].url, '/api/v1/support/tickets?scope=mine&page=0&size=7');
});

test('category and detail reads use current session credentials and cancellable requests', async t => {
  const calls = capture(t);
  const controller = new AbortController();
  let token = 'first';
  const client = ticketApi({ baseUrl, getAccessToken: async () => token });
  await client.categories(controller.signal);
  token = 'second';
  await client.detail(ticket.id, controller.signal);
  assert.equal(calls[0].url, '/api/v1/support/ticket-categories');
  assert.equal(calls[0].headers.Authorization, 'Bearer first');
  assert.equal(calls[1].url, '/api/v1/support/tickets/ticket-id');
  assert.equal(calls[1].headers.Authorization, 'Bearer second');
  assert.equal(calls[1].signal, controller.signal);
});

test('an absent session stops the request before any network call', async t => {
  const calls = capture(t);
  const client = ticketApi({ baseUrl, getAccessToken: () => null });
  await assert.rejects(client.categories(), { status: 401 });
  assert.equal(calls.length, 0);
});

test('only retries of the same pending submission reuse the creation key', async t => {
  const keys = [];
  const draft = { subject: ' Help ', description: ' Booking ', categoryId: 'cat', companyId: 'company' };
  t.mock.method(globalThis, 'fetch', async (url, request) => {
    keys.push(request.headers['Idempotency-Key']);
    assert.equal(request.method, 'POST');
    assert.equal(url, '/api/v1/support/tickets');
    if (keys.length === 1 || keys.length === 3) throw new Error('offline');
    return Response.json(JSON.parse(request.body), { status: 201 });
  });
  const submit = ticketSubmission(api);
  await assert.rejects(submit(draft), { status: 0 });
  assert.deepEqual(await submit(draft), {
    subject: 'Help', description: 'Booking', companyId: 'company', categoryId: 'cat', fileIds: [],
  });
  await assert.rejects(submit(draft), { status: 0 });
  await submit({ ...draft, subject: 'Changed' });
  assert.ok(keys[0]);
  assert.equal(keys[0], keys[1]);
  assert.notEqual(keys[1], keys[2]);
  assert.notEqual(keys[2], keys[3]);
});

test('claim, transfer, triage and resolution send only the fields for that operation', async t => {
  const calls = capture(t);
  await api.assign(ticket);
  await api.assign(ticket, 'officer', 'Handover');
  await api.triage(ticket, { priority: 'HIGH', categoryId: 'cat', status: 'CLOSED' });
  await api.transition(ticket, { to: 'RESOLVED', resolution: 'Done', assigneeId: 'other' });
  const path = '/api/v1/support/tickets/ticket-id';
  assert.deepEqual(calls.map(({ method, url, body }) => [method, url, body]), [
    ['PUT', path + '/assignment', { expectedVersion: 7 }],
    ['PUT', path + '/assignment', { officerId: 'officer', reason: 'Handover', expectedVersion: 7 }],
    ['PATCH', path, { priority: 'HIGH', categoryId: 'cat', expectedVersion: 7 }],
    ['POST', path + '/transitions', { to: 'RESOLVED', resolution: 'Done', expectedVersion: 7 }],
  ]);
});

test('stale updates surface the conflict without an automatic retry', async t => {
  const send = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ code: 'STALE_TICKET', message: 'Refresh first.' }, { status: 409 }));
  await assert.rejects(api.transition(ticket, { to: 'IN_PROGRESS' }),
    { code: 'STALE_TICKET', status: 409, message: 'Refresh first.' });
  assert.equal(send.mock.callCount(), 1);
});

test('requesters can reopen finished tickets and only officers have work actions', () => {
  assert.deepEqual(actionsFor({ status: 'IN_PROGRESS' }, false), []);
  assert.deepEqual(actionsFor({ status: 'CLOSED' }, false).map(action => action.to), ['REOPENED']);
  assert.deepEqual(actionsFor({ status: 'RESOLVED' }, true).map(action => action.to), ['CLOSED', 'REOPENED']);
  assert.equal(actionsFor({ status: 'WAITING_FOR_USER' }, true)[0].field, 'reason');
  assert.equal(actionsFor({ status: 'IN_PROGRESS' }, true)[0].field, 'resolution');
});
