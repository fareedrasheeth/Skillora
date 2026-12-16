import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError, createApiClient, mapApiErrorToForm } from './api.js';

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

test('getPage encodes page parameters and preserves existing query values', async () => {
  let requestUrl;
  const client = createApiClient({
    baseUrl: ' https://skillora.example/api/v1/ ',
    fetchImpl: async (url) => {
      requestUrl = url;
      return Response.json({ items: [], page: 0, size: 20, totalItems: 0 });
    },
  });

  const result = await client.getPage('/support/tickets?scope=queue', {
    page: 0,
    size: 20,
    status: ['OPEN', 'WAITING_FOR_USER'],
    ignored: undefined,
  });

  assert.equal(
    requestUrl,
    'https://skillora.example/api/v1/support/tickets?scope=queue&page=0&size=20&status=OPEN&status=WAITING_FOR_USER',
  );
  assert.deepEqual(result, { items: [], page: 0, size: 20, totalItems: 0 });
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

test('upload sends FormData without overriding its multipart content type boundary', async () => {
  const formData = new FormData();
  formData.append('file', 'sample');
  let requestBody;
  let requestMethod;
  let requestHeaders;
  const client = createApiClient({
    baseUrl: '/api/v1',
    getAccessToken: async () => 'upload-token',
    fetchImpl: async (url, options) => {
      requestBody = options.body;
      requestMethod = options.method;
      requestHeaders = options.headers;
      return Response.json({ id: 'file-1' }, { status: 201 });
    },
  });

  await client.upload('/files', formData, {
    headers: { 'Content-Type': 'application/json' },
  });

  assert.equal(requestBody, formData);
  assert.equal(requestMethod, 'POST');
  assert.equal(requestHeaders.get('Content-Type'), null);
  assert.equal(requestHeaders.get('Authorization'), 'Bearer upload-token');
});

test('upload rejects bodies that are not FormData', () => {
  const client = createApiClient({ baseUrl: '/api/v1' });

  assert.throws(() => client.upload('/files', {}), TypeError);
});

test('non-success responses preserve the API error contract', async () => {
  const client = createApiClient({
    baseUrl: '/api/v1',
    fetchImpl: async () => Response.json({
      code: 'STALE_TICKET',
      message: 'Reload the ticket.',
      fieldErrors: { subject: 'A new subject is required.' },
      requestId: 'request-1',
    }, { status: 409 }),
  });

  await assert.rejects(client.get('support/tickets/ticket-1'), (error) => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.status, 409);
    assert.equal(error.code, 'STALE_TICKET');
    assert.equal(error.message, 'Reload the ticket.');
    assert.deepEqual(error.fieldErrors, { subject: 'A new subject is required.' });
    assert.equal(error.requestId, 'request-1');
    return true;
  });
});

test('form error mapping exposes known field errors and keeps an API summary', () => {
  const error = new ApiError({
    status: 422,
    code: 'VALIDATION_ERROR',
    message: 'Review the highlighted fields.',
    fieldErrors: {
      email: 'Enter a valid email address.',
      password: 'Use a longer password.',
      serverOnly: 'This field is not on the form.',
      companyId: { message: 'Invalid company.' },
    },
    requestId: 'request-2',
  });

  assert.deepEqual(mapApiErrorToForm(error, ['email', 'password']), {
    fieldErrors: {
      email: 'Enter a valid email address.',
      password: 'Use a longer password.',
    },
    formError: 'Review the highlighted fields.',
    requestId: 'request-2',
  });
});

test('form error mapping uses a safe summary for non-API errors', () => {
  assert.deepEqual(mapApiErrorToForm(new Error('internal detail'), ['email']), {
    fieldErrors: {},
    formError: 'The request could not be completed. Please try again.',
    requestId: undefined,
  });
});

test('form error mapping requires known field names', () => {
  assert.throws(() => mapApiErrorToForm(new Error('failure'), 'email'), TypeError);
});

test('form error mapping leaves request cancellation to the caller', () => {
  const abortError = new Error('aborted');
  abortError.name = 'AbortError';

  assert.throws(
    () => mapApiErrorToForm(abortError, ['email']),
    (error) => error === abortError,
  );
});

test('network failures are normalized as API errors and retain their cause', async () => {
  const cause = new TypeError('offline');
  const client = createApiClient({
    baseUrl: '/api/v1',
    fetchImpl: async () => {
      throw cause;
    },
  });

  await assert.rejects(client.get('health'), (error) => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.status, 0);
    assert.equal(error.code, 'NETWORK_ERROR');
    assert.equal(error.cause, cause);
    assert.deepEqual(error.fieldErrors, {});
    return true;
  });
});

test('aborted requests preserve the AbortError', async () => {
  const cause = new Error('aborted');
  cause.name = 'AbortError';
  const client = createApiClient({
    baseUrl: '/api/v1',
    fetchImpl: async () => {
      throw cause;
    },
  });

  await assert.rejects(client.get('health'), (error) => error === cause);
});

test('access-token provider failures are normalized without sending the request', async () => {
  const cause = new Error('token store unavailable');
  let fetchCalled = false;
  const client = createApiClient({
    baseUrl: '/api/v1',
    getAccessToken: async () => {
      throw cause;
    },
    fetchImpl: async () => {
      fetchCalled = true;
      return Response.json({});
    },
  });

  await assert.rejects(client.get('health'), (error) => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.status, 0);
    assert.equal(error.code, 'AUTH_TOKEN_ERROR');
    assert.equal(error.cause, cause);
    return true;
  });
  assert.equal(fetchCalled, false);
});

test('invalid JSON responses are reported consistently', async () => {
  const client = createApiClient({
    baseUrl: '/api/v1',
    fetchImpl: async () => new Response('{invalid', {
      headers: { 'content-type': 'application/json' },
    }),
  });

  await assert.rejects(client.get('health'), (error) => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.status, 200);
    assert.equal(error.code, 'INVALID_RESPONSE');
    assert.equal(error.message, 'The API returned an invalid response.');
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
