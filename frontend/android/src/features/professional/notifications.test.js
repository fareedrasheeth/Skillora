import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatProfessionalNotificationTime,
  getProfessionalNotificationDestination,
  initialProfessionalNotifications,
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
