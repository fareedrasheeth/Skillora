import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ApiError,
  DEFAULT_ANDROID_API_BASE_URL,
  DEFAULT_IOS_SIMULATOR_API_BASE_URL,
  RECOMMENDATIONS_UNAVAILABLE_CODE,
  createApiClient,
  createIdempotencyKey,
  resolveApiBaseUrl,
  withRecommendationFallback,
} from './api.js';
import {
  FILE_UPLOAD_PURPOSES,
  buildMultipartFormData,
  uploadProtectedFiles,
  validateUploadFile,
} from './fileUpload.js';
import {
  REALTIME_TOPICS,
  createRealtimeClient,
  deriveWebSocketUrl,
} from './realtimeClient.js';

test('resolveApiBaseUrl resolves Android emulator, iOS simulator, physical device LAN, and explicit env URLs', () => {
  assert.equal(resolveApiBaseUrl({ platform: 'android' }), DEFAULT_ANDROID_API_BASE_URL);
  assert.equal(resolveApiBaseUrl({ platform: 'ios' }), DEFAULT_IOS_SIMULATOR_API_BASE_URL);
  assert.equal(
    resolveApiBaseUrl({
      platform: 'android',
      isPhysicalDevice: true,
      expoHostUri: '192.168.1.42:8081',
    }),
    'http://192.168.1.42:8080/api/v1',
  );
  assert.equal(
    resolveApiBaseUrl({
      envBaseUrl: 'https://api.skillora.lk/api/v1/',
      platform: 'android',
      isPhysicalDevice: true,
      expoHostUri: '192.168.1.42:8081',
    }),
    'https://api.skillora.lk/api/v1',
  );
});

test('createApiClient handles skipAuth, Idempotency-Key, array fieldErrors, and 401 onUnauthorized', async () => {
  const requests = [];
  let unauthorizedCalls = 0;

  const client = createApiClient({
    baseUrl: 'http://10.0.2.2:8080/api/v1',
    getAccessToken: () => 'jwt-123',
    onUnauthorized: () => {
      unauthorizedCalls += 1;
    },
    fetchImpl: async (url, init) => {
      requests.push({ url, init });
      if (url.endsWith('/auth/login')) {
        return Response.json(
          { code: 'INVALID_CREDENTIALS', message: 'Bad credentials' },
          { status: 401 },
        );
      }
      if (url.endsWith('/protected')) {
        return Response.json(
          { code: 'UNAUTHORIZED', message: 'Token expired' },
          { status: 401 },
        );
      }
      if (url.endsWith('/validation')) {
        return Response.json(
          {
            code: 'VALIDATION_ERROR',
            message: 'Check fields',
            fieldErrors: [{ field: 'email', message: 'Invalid email' }],
            requestId: 'req-400',
          },
          { status: 400 },
        );
      }
      return Response.json({ id: 'res-1' }, { status: 201 });
    },
  });

  await client.post(
    '/auth/register',
    { email: 'nimal@example.com' },
    { skipAuth: true, idempotent: true, idempotencyOperation: 'auth-register' },
  );
  assert.equal(requests[0].init.headers.get('Authorization'), null);
  assert.match(requests[0].init.headers.get('Idempotency-Key'), /^auth-register-/);
  assert.ok(createIdempotencyKey('quote').startsWith('quote-'));

  await assert.rejects(
    () => client.post('/auth/login', { email: 'nimal@example.com' }, { skipAuth: true }),
    (error) => error instanceof ApiError && error.status === 401,
  );
  assert.equal(unauthorizedCalls, 0);

  await assert.rejects(
    () => client.get('/protected'),
    (error) => error instanceof ApiError && error.status === 401,
  );
  assert.equal(unauthorizedCalls, 1);

  await assert.rejects(
    () => client.post('/validation', {}),
    (error) => {
      assert.equal(error.fieldErrors.email, 'Invalid email');
      assert.equal(error.requestId, 'req-400');
      return true;
    },
  );
});

test('withRecommendationFallback degrades gracefully on 503 RECOMMENDATIONS_UNAVAILABLE', async () => {
  const client = createApiClient({
    baseUrl: 'http://10.0.2.2:8080/api/v1',
    fetchImpl: async () => Response.json(
      { code: RECOMMENDATIONS_UNAVAILABLE_CODE, message: 'Unavailable' },
      { status: 503 },
    ),
  });

  const result = await withRecommendationFallback(() => client.get('vacancy-matches'));
  assert.equal(result.unavailable, true);
  assert.deepEqual(result.items, []);
});

test('fileUpload validates files, builds multipart form data, reports progress, and retries transient failures', async () => {
  assert.equal(
    validateUploadFile({ uri: 'file:///id.pdf', mimeType: 'application/pdf', size: 1024 }).valid,
    true,
  );
  assert.equal(
    validateUploadFile({ uri: 'file:///bad.exe', mimeType: 'application/x-msdownload', size: 100 }).valid,
    false,
  );
  assert.equal(
    validateUploadFile({ uri: 'file:///big.pdf', mimeType: 'application/pdf', size: 12 * 1024 * 1024 }).valid,
    false,
  );

  const formData = buildMultipartFormData({
    files: [{ uri: 'file:///cert.pdf', name: 'cert.pdf', mimeType: 'application/pdf', size: 2048 }],
    purpose: FILE_UPLOAD_PURPOSES.PROFESSIONAL_VERIFICATION,
  });
  assert.equal(formData.get('purpose'), FILE_UPLOAD_PURPOSES.PROFESSIONAL_VERIFICATION);

  let attempts = 0;
  const idempotencyKeys = [];
  const progressEvents = [];
  const client = createApiClient({
    baseUrl: 'http://10.0.2.2:8080/api/v1',
    fetchImpl: async (_url, init) => {
      attempts += 1;
      idempotencyKeys.push(init.headers.get('Idempotency-Key'));
      if (attempts === 1) {
        return Response.json({ code: 'SERVER_ERROR', message: 'Temporary error' }, { status: 503 });
      }
      return Response.json({ items: [{ id: 'file-123' }] }, { status: 201 });
    },
  });

  const uploaded = await uploadProtectedFiles(client, {
    files: [{ uri: 'file:///cert.pdf', name: 'cert.pdf', mimeType: 'application/pdf', size: 2048 }],
    purpose: FILE_UPLOAD_PURPOSES.PROFESSIONAL_VERIFICATION,
    maxRetries: 1,
    onProgress: (event) => progressEvents.push(event),
  });

  assert.equal(attempts, 2);
  assert.equal(idempotencyKeys[0], idempotencyKeys[1]);
  assert.deepEqual(uploaded.fileIds, ['file-123']);
  assert.equal(progressEvents[0].progress, 0);
  assert.equal(progressEvents.at(-1).progress, 1);
});

test('createRealtimeClient derives WebSocket URL, subscribes to topics, and notifies on reconnect', async () => {
  assert.equal(deriveWebSocketUrl('http://10.0.2.2:8080/api/v1'), 'ws://10.0.2.2:8080/ws');
  assert.equal(deriveWebSocketUrl('https://skillora.lk/api/v1'), 'wss://skillora.lk/ws');

  const sockets = [];
  class FakeWebSocket {
    constructor(url) {
      this.url = url;
      this.readyState = 0;
      this.sent = [];
      sockets.push(this);
    }

    send(frame) {
      this.sent.push(JSON.parse(frame));
    }

    close() {
      this.readyState = 3;
      this.onclose?.();
    }
  }

  const realtime = createRealtimeClient({
    apiBaseUrl: 'http://10.0.2.2:8080/api/v1',
    getToken: () => 'jwt-abc',
    WebSocketImpl: FakeWebSocket,
    initialReconnectDelayMs: 5,
    maxReconnectDelayMs: 10,
  });

  const received = [];
  let reconnected = false;
  const topic = REALTIME_TOPICS.notifications('acc-1');
  const unsubscribe = realtime.subscribe(topic, (payload) => received.push(payload));
  realtime.onReconnect(() => {
    reconnected = true;
  });

  await realtime.connect();
  assert.equal(sockets[0].url, 'ws://10.0.2.2:8080/ws?token=jwt-abc');
  sockets[0].readyState = 1;
  sockets[0].onopen();
  assert.deepEqual(sockets[0].sent, [{ type: 'SUBSCRIBE', topic }]);

  sockets[0].onmessage({ data: JSON.stringify({ topic, payload: { id: 'notif-1' } }) });
  assert.deepEqual(received, [{ id: 'notif-1' }]);

  // Simulate unexpected drop + reconnect
  sockets[0].onclose();
  await new Promise((resolve) => setTimeout(resolve, 25));
  assert.equal(sockets.length, 2);
  sockets[1].readyState = 1;
  sockets[1].onopen();
  assert.equal(reconnected, true);

  unsubscribe();
  realtime.disconnect();
});
