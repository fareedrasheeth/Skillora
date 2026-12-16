/**
 * Skillora Module 4 — Quotation Comparison & Booking Management (@skillora/shared)
 * Requirements: FR-17..FR-20
 */

import { ApiError } from './apiClient.js';

export const VISIT_DAYS = Object.freeze([
  { id: '2026-12-14', dayShort: 'Mon', dayNum: '14', fullLabel: 'Mon 14 Dec', headerLabel: 'Monday, 14 December' },
  { id: '2026-12-15', dayShort: 'Tue', dayNum: '15', fullLabel: 'Tue 15 Dec', headerLabel: 'Tuesday, 15 December' },
  { id: '2026-12-16', dayShort: 'Wed', dayNum: '16', fullLabel: 'Wed 16 Dec', headerLabel: 'Wednesday, 16 December' },
  { id: '2026-12-17', dayShort: 'Thu', dayNum: '17', fullLabel: 'Thu 17 Dec', headerLabel: 'Thursday, 17 December' },
  { id: '2026-12-18', dayShort: 'Fri', dayNum: '18', fullLabel: 'Fri 18 Dec', headerLabel: 'Friday, 18 December' },
]);

export const VISIT_TIME_SLOTS = Object.freeze([
  { id: '08:00', start: '08:00', end: '09:30' },
  { id: '10:00', start: '10:00', end: '11:30' },
  { id: '13:00', start: '13:00', end: '14:30' },
  { id: '15:30', start: '15:30', end: '17:00' },
]);

export const SEEDED_QUOTATIONS = Object.freeze([
  {
    id: 'qt-nimal-01',
    requestId: 'SR-710',
    providerId: 'pro-01-nimal',
    providerName: 'Nimal Perera',
    categorySlug: 'ac-repair',
    categoryName: 'AC repair',
    rating: 4.9,
    reviewCount: 128,
    verified: true,
    avatarTone: 'mint',
    totalLkr: 4500,
    labourLkr: 3000,
    partsLkr: 1500,
    partsLabel: 'Drain hose & fittings',
    warrantyDays: 30,
    availableDayId: '2026-12-16',
    availableDateLabel: 'Wed 16 Dec',
    highlighted: true,
  },
  {
    id: 'qt-sahan-02',
    requestId: 'SR-710',
    providerId: 'pro-02-sahan',
    providerName: 'Sahan Dias',
    categorySlug: 'ac-repair',
    categoryName: 'AC repair',
    rating: 4.8,
    reviewCount: 96,
    verified: true,
    avatarTone: 'peach',
    totalLkr: 5250,
    labourLkr: 3500,
    partsLkr: 1750,
    partsLabel: 'Parts',
    warrantyDays: 14,
    availableDayId: '2026-12-17',
    availableDateLabel: 'Thu 17 Dec',
    highlighted: false,
  },
]);

export function formatTimeRange(startTime) {
  const slot = VISIT_TIME_SLOTS.find((item) => item.start === startTime);
  return slot ? `${slot.start}–${slot.end}` : startTime;
}

export function findVisitDay(dayId) {
  return VISIT_DAYS.find((d) => d.id === dayId) || VISIT_DAYS[2];
}

export function isSlotConflictError(error) {
  if (!error) {
    return false;
  }
  return (
    error.status === 409 ||
    error.code === 'SLOT_UNAVAILABLE' ||
    error.code === 'BOOKING_CONFLICT'
  );
}

/**
 * Checks FR-19 double-booking conflict against existing active bookings for the same provider & slot.
 */
export function hasBookingSlotConflict(
  bookings = [],
  { providerId, dayId, startTime, excludeBookingId } = {}
) {
  return bookings.some(
    (b) =>
      b.id !== excludeBookingId &&
      b.status !== 'Cancelled' &&
      b.providerId === providerId &&
      b.dayId === dayId &&
      b.startTime === startTime
  );
}

export function createSlotConflictError(nextSuggested = 'Wed 16 Dec · 13:00') {
  return new ApiError({
    status: 409,
    code: 'SLOT_UNAVAILABLE',
    message: 'Time just taken',
    raw: { nextAvailableLabel: nextSuggested },
  });
}

export function createCustomerBookingsApi(apiClient) {
  return {
    listQuotations: (requestId) =>
      apiClient.get(`/service-requests/${requestId}/quotations`),

    createBooking: (payload) =>
      apiClient.post('/bookings', payload, {
        idempotent: true,
        idempotencyOperation: 'booking-create',
      }),

    listBookings: (query = {}) => apiClient.get('/bookings', { query }),

    getBookingById: (bookingId) => apiClient.get(`/bookings/${bookingId}`),

    rescheduleBooking: (bookingId, payload) =>
      apiClient.post(`/bookings/${bookingId}/reschedule`, payload, {
        idempotent: true,
        idempotencyOperation: 'booking-reschedule',
      }),

    cancelBooking: (bookingId, payload = {}) =>
      apiClient.post(`/bookings/${bookingId}/cancel`, payload, {
        idempotent: true,
        idempotencyOperation: 'booking-cancel',
      }),
  };
}
