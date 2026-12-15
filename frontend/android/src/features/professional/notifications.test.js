import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getProfessionalNotificationDestination,
  initialProfessionalNotifications,
} from './notifications.js';

test('professional notification destinations use only the approved in-app routes', () => {
  assert.deepEqual(
    initialProfessionalNotifications.map((item) => getProfessionalNotificationDestination(item).ok),
    [true, true, true, true],
  );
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
});
