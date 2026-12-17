import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatProfessionalNotificationTime,
  getProfessionalNotificationDestination,
  initialProfessionalNotifications,
  normalizeNotification,
} from './notifications.js';

test('professional notification destinations use only the approved in-app routes', () => {
  const destinations = initialProfessionalNotifications.map(
    (item) => getProfessionalNotificationDestination(item),
  );
  assert.deepEqual(destinations.map((result) => result.ok), [true, true, true, true]);
  assert.deepEqual(destinations.map((result) => result.destination), [
    {
      pathname: '/professional/work-order/[id]/messages',
      params: { id: 'BK-1843' },
    },
    {
      pathname: '/professional/request/[id]',
      params: { id: 'SR-710' },
    },
    { pathname: '/professional/verification' },
    {
      pathname: '/professional/vacancy/[id]',
      params: { id: 'VAC-204' },
    },
  ]);
  assert.deepEqual(getProfessionalNotificationDestination({
    type: 'external_url',
    reference: 'https://example.com',
  }), {
    ok: false,
    error: 'This notification destination is not supported.',
  });
  assert.equal(getProfessionalNotificationDestination({
    type: 'service_request',
    reference: '',
  }).ok, false);
  assert.equal(getProfessionalNotificationDestination({
    type: 'service_request',
    reference: 'https://example.com',
  }).ok, false);
  assert.equal(getProfessionalNotificationDestination({
    type: 'work_order_message',
    reference: 'BK-9999',
  }).ok, false);
  assert.equal(getProfessionalNotificationDestination({
    type: '__proto__',
    reference: 'BK-1843',
  }).ok, false);
  assert.equal(getProfessionalNotificationDestination({
    type: 'toString',
    reference: 'BK-1843',
  }).ok, false);
  assert.equal(getProfessionalNotificationDestination([]).ok, false);
});

test('notification time formatting handles invalid or absent timestamps', () => {
  assert.equal(formatProfessionalNotificationTime('not-a-date'), 'Time unavailable');
  assert.equal(formatProfessionalNotificationTime(''), 'Time unavailable');
  assert.equal(formatProfessionalNotificationTime(null), 'Time unavailable');
});

test('normalizeNotification maps server notification payloads cleanly', () => {
  assert.deepEqual(normalizeNotification({
    id: 'NOTIF-9',
    targetType: 'WORK_ORDER_MESSAGE',
    title: 'New customer reply',
    body: 'See you at 10 AM.',
    sentAt: '2026-12-16T08:00:00.000Z',
    read: false,
    targetId: 'WO-88',
  }), {
    id: 'NOTIF-9',
    type: 'work_order_message',
    title: 'New customer reply',
    detail: 'See you at 10 AM.',
    createdAt: '2026-12-16T08:00:00.000Z',
    read: false,
    reference: 'WO-88',
  });

  assert.equal(normalizeNotification({ targetType: 'VACANCY_MATCH', targetId: 'VAC-99' }).type, 'vacancy');
});

test('dynamic collection destination validation allows live IDs and rejects missing items', () => {
  const collections = {
    workOrders: [{ id: 'WO-88' }],
    serviceRequests: [{ id: 'SR-901' }],
    vacancies: [{ id: 'VAC-999' }],
  };

  assert.deepEqual(
    getProfessionalNotificationDestination({ type: 'work_order_message', reference: 'WO-88' }, collections),
    {
      ok: true,
      destination: {
        pathname: '/professional/work-order/[id]/messages',
        params: { id: 'WO-88' },
      },
    },
  );
  assert.equal(
    getProfessionalNotificationDestination({ type: 'service_request', reference: 'SR-MISSING' }, collections).ok,
    false,
  );
});
