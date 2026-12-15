import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ApiError,
  DEFAULT_ANDROID_API_BASE_URL,
  DEFAULT_IOS_SIMULATOR_API_BASE_URL,
  RECOMMENDATIONS_UNAVAILABLE_CODE,
  createApiClient,
  createIdempotencyKey,
  resolveApiBaseUrl,
  withRecommendationFallback,
} from './apiClient.js';
import {
  REALTIME_TOPICS,
  createRealtimeClient,
  deriveWebSocketUrl,
} from './realtimeClient.js';
import {
  FILE_UPLOAD_PURPOSES,
  uploadProtectedFiles,
  validateUploadFile,
} from './fileUpload.js';

test('resolveApiBaseUrl handles Android emulator, physical phone LAN via Expo Go, iOS simulator, and EXPO_PUBLIC_API_BASE_URL', () => {
  assert.equal(resolveApiBaseUrl({ platform: 'android' }), DEFAULT_ANDROID_API_BASE_URL);
  assert.equal(resolveApiBaseUrl({ platform: 'ios' }), DEFAULT_IOS_SIMULATOR_API_BASE_URL);
  assert.equal(
    resolveApiBaseUrl({
      platform: 'android',
      isPhysicalDevice: true,
      expoHostUri: '192.168.1.42:8081',
    }),
    'http://192.168.1.42:8080/api/v1'
  );
  assert.equal(
    resolveApiBaseUrl({
      envBaseUrl: 'http://192.168.1.25:8080/api/v1/',
      platform: 'android',
      isPhysicalDevice: true,
      expoHostUri: '192.168.1.42:8081',
    }),
    'http://192.168.1.25:8080/api/v1'
  );
});

test('createApiClient attaches JWT Bearer, Idempotency-Key, query params, and parses ErrorResponse + 401 expiry', async () => {
  const calls = [];
  let unauthorizedCalled = false;

  const mockFetch = async (url, init) => {
    calls.push({ url, init });

    if (url.includes('/unauthorized')) {
      return {
        ok: false,
        status: 401,
        headers: { get: () => 'application/json' },
        json: async () => ({
          code: 'UNAUTHORIZED',
          message: 'Token expired',
          requestId: 'req-401',
        }),
      };
    }

    if (url.includes('/invalid')) {
      return {
        ok: false,
        status: 400,
        headers: { get: () => 'application/json' },
        json: async () => ({
          code: 'VALIDATION_ERROR',
          message: 'Invalid fields',
          fieldErrors: [{ field: 'email', message: 'Valid email is required' }],
          requestId: 'req-400',
        }),
      };
    }

    return {
      ok: true,
      status: 201,
      headers: { get: () => 'application/json' },
      json: async () => ({ id: 'bk-1', status: 'BOOKED' }),
    };
  };

  const client = createApiClient({
    baseUrl: 'http://10.0.2.2:8080/api/v1',
    getToken: () => 'jwt-token-123',
    onUnauthorized: () => {
      unauthorizedCalled = true;
    },
    fetchImpl: mockFetch,
  });

  const created = await client.post(
    '/bookings',
    { proposalId: 'pr-1' },
    { idempotent: true, query: { notify: true } }
  );

  assert.equal(created.id, 'bk-1');
  assert.equal(calls[0].url, 'http://10.0.2.2:8080/api/v1/bookings?notify=true');
  assert.equal(calls[0].init.headers.Authorization, 'Bearer jwt-token-123');
  assert.ok(calls[0].init.headers['Idempotency-Key'].length > 8);
  assert.ok(createIdempotencyKey('booking').startsWith('booking-'));

  await assert.rejects(
    () => client.post('/invalid', {}),
    (err) => {
      assert.ok(err instanceof ApiError);
      assert.equal(err.status, 400);
      assert.equal(err.fieldErrors.email, 'Valid email is required');
      assert.equal(err.requestId, 'req-400');
      return true;
    }
  );

  await assert.rejects(() => client.get('/unauthorized'));
  assert.equal(unauthorizedCalled, true);
});

test('REC-12 withRecommendationFallback degrades gracefully on 503 RECOMMENDATIONS_UNAVAILABLE', async () => {
  const client = createApiClient({
    fetchImpl: async () => ({
      ok: false,
      status: 503,
      headers: { get: () => 'application/json' },
      json: async () => ({
        code: RECOMMENDATIONS_UNAVAILABLE_CODE,
        message: 'Recommendations disabled',
      }),
    }),
  });

  const fallbackResult = await withRecommendationFallback(() =>
    client.get('/professionals/recommendations', {
      query: { categoryId: 'cat-1', areaId: 'nugegoda' },
    })
  );

  assert.equal(fallbackResult.unavailable, true);
  assert.deepEqual(fallbackResult.items, []);
});

test('createRealtimeClient manages subscriptions, message delivery, and onReconnect history sync trigger', async () => {
  assert.equal(
    deriveWebSocketUrl('http://10.0.2.2:8080/api/v1'),
    'ws://10.0.2.2:8080/ws'
  );
  assert.equal(
    deriveWebSocketUrl('https://api.skillora.lk/api/v1'),
    'wss://api.skillora.lk/ws'
  );

  const sockets = [];
  class FakeWebSocket {
    constructor(url) {
      this.url = url;
      this.readyState = 0;
      this.sentFrames = [];
      sockets.push(this);
    }
    open() {
      this.readyState = 1;
      this.onopen?.();
    }
    send(data) {
      this.sentFrames.push(JSON.parse(data));
    }
    receive(frame) {
      this.onmessage?.({ data: JSON.stringify(frame) });
    }
    close() {
      this.readyState = 3;
      this.onclose?.();
    }
  }

  const rt = createRealtimeClient({
    apiBaseUrl: 'http://10.0.2.2:8080/api/v1',
    getToken: () => 'jwt-abc',
    WebSocketImpl: FakeWebSocket,
    autoReconnect: false,
  });

  const received = [];
  let reconnectCount = 0;
  const topic = REALTIME_TOPICS.serviceChat('conv-99');

  const unsubscribe = rt.subscribe(topic, (payload) => received.push(payload));
  rt.onReconnect(({ topics }) => {
    reconnectCount += 1;
    assert.deepEqual(topics, [topic]);
  });

  await rt.connect();
  assert.ok(sockets[0].url.includes('token=jwt-abc'));
  sockets[0].open();
  assert.equal(rt.getStatus(), 'connected');
  assert.deepEqual(sockets[0].sentFrames[0], { type: 'SUBSCRIBE', topic });

  sockets[0].receive({ topic, payload: { id: 'msg-1', body: 'On my way' } });
  assert.equal(received.length, 1);
  assert.equal(received[0].body, 'On my way');

  // Simulate connection drop and reconnect
  sockets[0].close();
  await rt.connect();
  sockets[1].open();
  assert.equal(reconnectCount, 1);

  unsubscribe();
  assert.deepEqual(sockets[1].sentFrames.at(-1), { type: 'UNSUBSCRIBE', topic });
  rt.disconnect();
  assert.equal(rt.getStatus(), 'disconnected');
});

test('fileUpload validates file type/size and uploads multipart payload with purpose', async () => {
  assert.equal(
    validateUploadFile({ uri: 'file:///photo.jpg', mimeType: 'image/jpeg', fileSize: 512000 }).valid,
    true
  );
  assert.equal(
    validateUploadFile({ uri: 'file:///bad.exe', mimeType: 'application/x-msdownload' }).valid,
    false
  );

  let postedBody = null;
  let postedHeaders = null;
  const client = createApiClient({
    fetchImpl: async (_url, init) => {
      postedBody = init.body;
      postedHeaders = init.headers;
      return {
        ok: true,
        status: 201,
        headers: { get: () => 'application/json' },
        json: async () => ({
          items: [{ id: 'file-101' }, { id: 'file-102' }],
        }),
      };
    },
  });

  const uploaded = await uploadProtectedFiles(client, {
    purpose: FILE_UPLOAD_PURPOSES.SERVICE_REQUEST,
    files: [
      { uri: 'file:///leak1.jpg', name: 'leak1.jpg', mimeType: 'image/jpeg' },
      { uri: 'file:///leak2.png', name: 'leak2.png', mimeType: 'image/png' },
    ],
  });

  assert.deepEqual(uploaded.fileIds, ['file-101', 'file-102']);
  assert.ok(postedBody instanceof FormData);
  assert.equal(postedHeaders['Content-Type'], undefined);
  assert.ok(postedHeaders['Idempotency-Key'].startsWith('upload-service_request-'));
});
