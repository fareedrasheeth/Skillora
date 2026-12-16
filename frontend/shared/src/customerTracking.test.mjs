import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SEEDED_CONVERSATIONS,
  SEEDED_NOTIFICATIONS,
  buildWorkTimeline,
  createCustomerTrackingApi,
} from './customerTracking.js';
import { createApiClient } from './apiClient.js';

test('buildWorkTimeline maps workStatus to done/current/upcoming steps', () => {
  const onTheWay = buildWorkTimeline('ON_THE_WAY');
  assert.equal(onTheWay[0].state, 'done');
  assert.equal(onTheWay[1].state, 'current');
  assert.equal(onTheWay[2].state, 'upcoming');

  const completed = buildWorkTimeline('COMPLETED');
  assert.ok(completed.every((s) => s.state === 'done' || s.state === 'current'));
  assert.equal(SEEDED_CONVERSATIONS.length, 3);
  assert.equal(SEEDED_NOTIFICATIONS.length, 5);
});

test('createCustomerTrackingApi sends idempotent chat messages and reads work evidence/receipts', async () => {
  const calls = [];
  const client = createApiClient({
    fetchImpl: async (url, init) => {
      calls.push({ url, method: init.method, headers: init.headers });
      return {
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => ({ id: 'msg-99', status: 'OK' }),
      };
    },
  });

  const trackingApi = createCustomerTrackingApi(client);
  await trackingApi.getWorkEvidence('WO-904');
  await trackingApi.getWorkReceipt('WO-904');
  await trackingApi.sendServiceMessage('conv-bk-1842', { body: 'Gate is open' });
  await trackingApi.markNotificationRead('notif-1');

  assert.ok(calls[0].url.endsWith('/work-orders/WO-904/evidence'));
  assert.ok(calls[1].url.endsWith('/work-orders/WO-904/receipt'));
  assert.ok(calls[2].headers['Idempotency-Key'].startsWith('service-chat-send-'));
  assert.ok(calls[3].url.endsWith('/notifications/notif-1/read'));
});
