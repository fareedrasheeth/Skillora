import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError, createApiClient } from './api.js';

test('GET resolves relative paths against the API base URL and sends bearer auth', async () => {
  let requestUrl;
  let requestHeaders;
  const client = createApiClient({
    baseUrl: 'https://skillora.example/api/v1/',
    getAccessToken: async () => 'test-token',
    fetchImpl: async (url, options) => {
      requestUrl = url;
      requestHeaders = options.headers;
      return Response.json({ status: 'UP' });
    },
  });

  const result = await client.get('/health');

  assert.equal(requestUrl, 'https://skillora.example/api/v1/health');
  assert.equal(requestHeaders.get('Authorization'), 'Bearer test-token');
  assert.deepEqual(result, { status: 'UP' });
});

test('POST serializes JSON and sets the content type', async () => {
  let requestBody;
  let contentType;
  const client = createApiClient({
    baseUrl: '/api/v1',
    fetchImpl: async (url, options) => {
      requestBody = options.body;
      contentType = options.headers.get('Content-Type');
      return Response.json({ id: 'ticket-1' }, { status: 201 });
    },
  });

  const result = await client.post('support/tickets', { subject: 'Help' });

  assert.equal(requestBody, JSON.stringify({ subject: 'Help' }));
  assert.equal(contentType, 'application/json');
  assert.deepEqual(result, { id: 'ticket-1' });
});

test('non-success responses preserve the API error contract', async () => {
  const client = createApiClient({
    baseUrl: '/api/v1',
    fetchImpl: async () => Response.json({
      code: 'STALE_TICKET',
      message: 'Reload the ticket.',
      fieldErrors: {},
      requestId: 'request-1',
    }, { status: 409 }),
  });

  await assert.rejects(client.get('support/tickets/ticket-1'), (error) => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.status, 409);
    assert.equal(error.code, 'STALE_TICKET');
    assert.equal(error.message, 'Reload the ticket.');
    assert.equal(error.requestId, 'request-1');
    return true;
  });
});

test('204 responses resolve to null', async () => {
  const client = createApiClient({
    baseUrl: '/api/v1',
    fetchImpl: async () => new Response(null, { status: 204 }),
  });

  assert.equal(await client.delete('support/tickets/ticket-1'), null);
});

test('invalid API base URLs fail immediately', () => {
  assert.throws(() => createApiClient({ baseUrl: '' }), TypeError);
});
