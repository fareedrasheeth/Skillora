import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SEEDED_QUOTATIONS,
  createCustomerBookingsApi,
  createSlotConflictError,
  formatTimeRange,
  hasBookingSlotConflict,
  isSlotConflictError,
} from './customerBookings.js';
import { createApiClient } from './apiClient.js';

test('FR-19 hasBookingSlotConflict prevents double booking same provider and slot', () => {
  const existing = [
    {
      id: 'BK-1842',
      providerId: 'pro-01-nimal',
      dayId: '2026-12-16',
      startTime: '10:00',
      status: 'Booked',
    },
    {
      id: 'BK-1800',
      providerId: 'pro-01-nimal',
      dayId: '2026-12-16',
      startTime: '13:00',
      status: 'Cancelled',
    },
  ];

  assert.equal(
    hasBookingSlotConflict(existing, {
      providerId: 'pro-01-nimal',
      dayId: '2026-12-16',
      startTime: '10:00',
    }),
    true
  );

  // Cancelled slot is free again
  assert.equal(
    hasBookingSlotConflict(existing, {
      providerId: 'pro-01-nimal',
      dayId: '2026-12-16',
      startTime: '13:00',
    }),
    false
  );

  // Moving same booking checks excluding self
  assert.equal(
    hasBookingSlotConflict(existing, {
      providerId: 'pro-01-nimal',
      dayId: '2026-12-16',
      startTime: '10:00',
      excludeBookingId: 'BK-1842',
    }),
    false
  );

  assert.equal(isSlotConflictError(createSlotConflictError()), true);
  assert.equal(formatTimeRange('10:00'), '10:00–11:30');
  assert.equal(SEEDED_QUOTATIONS.length, 2);
});

test('createCustomerBookingsApi handles quotation fetch, booking create, reschedule, and cancel', async () => {
  const calls = [];
  const client = createApiClient({
    fetchImpl: async (url, init) => {
      calls.push({ url, method: init.method, headers: init.headers });
      return {
        ok: true,
        status: 201,
        headers: { get: () => 'application/json' },
        json: async () => ({ id: 'BK-1843', status: 'Booked' }),
      };
    },
  });

  const bookingsApi = createCustomerBookingsApi(client);
  await bookingsApi.listQuotations('SR-710');
  await bookingsApi.createBooking({ proposalId: 'qt-nimal-01', slot: '2026-12-16T10:00' });
  await bookingsApi.rescheduleBooking('BK-1842', { dayId: '2026-12-17', startTime: '13:00' });
  await bookingsApi.cancelBooking('BK-1842', { reason: 'Schedule changed' });

  assert.ok(calls[0].url.endsWith('/service-requests/SR-710/quotations'));
  assert.ok(calls[1].headers['Idempotency-Key'].startsWith('booking-create-'));
  assert.ok(calls[2].url.endsWith('/bookings/BK-1842/reschedule'));
  assert.ok(calls[3].url.endsWith('/bookings/BK-1842/cancel'));
});
