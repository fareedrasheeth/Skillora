import test from 'node:test';
import assert from 'node:assert/strict';
import { appealApi } from '../src/api/support/tickets.js';

test('signed-out submission sends the file and retries the same draft without login credentials', async t => {
  const api = appealApi('/api/v1/');
  const draft = { email: ' user@example.org ', reference: ' SU-12 ', grounds: 'Please review.',
    file: new Blob(['example'], { type: 'application/pdf' }) };
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 202 }));
  fetch.mock.mockImplementationOnce(async () => { throw new Error('Disconnected'); });
  await assert.rejects(api.submit(draft), /Cannot reach support/);
  await api.submit(draft);
  const [url, options] = fetch.mock.calls[1].arguments;
  assert.equal(url, '/api/v1/support/suspension-appeals');
  assert.equal(options.credentials, 'omit');
  assert.equal(options.headers.Authorization, undefined);
  assert.equal(options.headers['Idempotency-Key'], fetch.mock.calls[0].arguments[1].headers['Idempotency-Key']);
  assert.equal(options.body.get('reference'), 'SU-12');
  assert.equal(options.body.get('file').type, 'application/pdf');
});

test('a status code travels only in the POST body and expired codes return an error', async t => {
  const api = appealApi('/api/v1');
  const fetch = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ message: 'Expired code' }, { status: 404 }));
  await assert.rejects(api.status(' sample '), /Expired code/);
  const [url, options] = fetch.mock.calls[0].arguments;
  assert.equal(url, '/api/v1/support/suspension-appeals/status');
  assert.equal(options.method, 'POST');
  assert.deepEqual(JSON.parse(options.body), { code: 'sample' });
});
