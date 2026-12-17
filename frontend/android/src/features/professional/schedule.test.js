import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createScheduleApi,
  findAvailabilityConflicts,
  getBookingStatusLabel,
  getAvailableRescheduleTimes,
  hasScheduleConflict,
  initialAvailability,
  initialScheduleEvents,
  isWithinAvailability,
  minutesToTime,
  normalizeAvailability,
  normalizeBookingStatus,
  normalizeScheduleEvent,
  normalizeScheduleResponse,
  timeToMinutes,
  validateAvailability,
} from './schedule.js';

test('booking statuses have clear labels with an unknown fallback', () => {
  assert.equal(getBookingStatusLabel('confirmed'), 'Confirmed');
  assert.equal(getBookingStatusLabel('requested'), 'Awaiting your response');
  assert.equal(getBookingStatusLabel('declined'), 'Declined in preview');
  assert.equal(getBookingStatusLabel('cancelled'), 'Cancelled in preview');
  assert.equal(getBookingStatusLabel('unknown'), 'Status unavailable');
});

test('parses and formats valid 24-hour times', () => {
  assert.equal(timeToMinutes('09:30'), 570);
  assert.equal(timeToMinutes('24:00'), null);
  assert.equal(timeToMinutes('9:00'), null);
  assert.equal(minutesToTime(570), '09:30');
});

test('validates availability days and start/end ordering', () => {
  assert.deepEqual(validateAvailability({
    days: [],
    start: '17:00',
    end: '09:00',
  }), {
    days: 'Select at least one working day.',
    end: 'End time must be later than start time.',
  });
  assert.deepEqual(validateAvailability(initialAvailability), {});
});

test('finds overlapping booking conflicts and allows adjacent slots', () => {
  assert.equal(hasScheduleConflict({
    day: 'wed',
    start: '11:00',
    end: '12:00',
    events: initialScheduleEvents,
  }), true);
  assert.equal(hasScheduleConflict({
    day: 'wed',
    start: '11:30',
    end: '12:30',
    events: initialScheduleEvents,
  }), false);
});

test('inactive bookings do not block slots while personal blocked time does', () => {
  for (const status of ['declined', 'cancelled', 'completed']) {
    assert.equal(hasScheduleConflict({
      day: 'wed',
      start: '10:00',
      end: '11:00',
      events: [{
        id: `BK-${status}`,
        kind: 'booking',
        day: 'wed',
        start: '10:30',
        end: '11:30',
        status,
      }],
    }), false);
  }

  assert.equal(hasScheduleConflict({
    day: 'wed',
    start: '08:30',
    end: '09:30',
    events: [{
      id: 'blocked-wed',
      kind: 'blocked',
      day: 'wed',
      start: '08:00',
      end: '09:00',
    }],
  }), true);
});

test('availability edits cannot move active bookings outside working hours', () => {
  assert.deepEqual(
    findAvailabilityConflicts({
      days: ['wed'],
      start: '09:00',
      end: '12:00',
      repeatWeekly: true,
    }, initialScheduleEvents).map((event) => event.id),
    ['BK-1843'],
  );
  assert.deepEqual(
    findAvailabilityConflicts({
      days: ['mon', 'tue', 'thu', 'fri'],
      start: '09:00',
      end: '17:00',
      repeatWeekly: true,
    }, initialScheduleEvents).map((event) => event.id),
    ['BK-1842', 'BK-1843'],
  );
});

test('booking confirmation requires the selected day and full duration within working hours', () => {
  const booking = {
    day: 'wed',
    start: '10:00',
    end: '11:30',
  };
  assert.equal(isWithinAvailability(booking, initialAvailability), true);
  assert.equal(isWithinAvailability({
    ...booking,
    start: '08:30',
  }, initialAvailability), false);
  assert.equal(isWithinAvailability({
    ...booking,
    day: 'sat',
  }, initialAvailability), false);
  assert.equal(isWithinAvailability({
    ...booking,
    end: '10:00',
  }, initialAvailability), false);
});

test('reschedule choices stay in availability and exclude overlapping events', () => {
  const booking = initialScheduleEvents.find((event) => event.id === 'BK-1842');
  const times = getAvailableRescheduleTimes(
    booking,
    initialAvailability,
    initialScheduleEvents,
  );
  assert.ok(times.includes('09:00'));
  assert.ok(times.includes('11:30'));
  assert.ok(times.includes('14:30'));
  assert.ok(!times.includes('13:00'));
});

test('schedule normalization and createScheduleApi handle availability and booking mutations', async () => {
  assert.equal(normalizeBookingStatus('BOOKED'), 'confirmed');
  assert.equal(normalizeBookingStatus('CANCELED'), 'cancelled');
  assert.equal(normalizeBookingStatus('PENDING'), 'requested');

  const normalizedAvail = normalizeAvailability({
    days: ['fri', 'mon', 'invalid'],
    start: '08:30',
    end: '16:30',
    repeatWeekly: false,
    version: 2,
  });
  assert.deepEqual(normalizedAvail.days, ['mon', 'fri']);
  assert.equal(normalizedAvail.repeatWeekly, false);
  assert.equal(normalizedAvail.version, 2);

  const normalizedEvent = normalizeScheduleEvent({
    id: 'BK-200',
    day: 'THU',
    date: '17',
    start: '09:00',
    end: '10:30',
    status: 'CONFIRMED',
    customerName: 'Anjali Fernando',
    area: 'Nugegoda',
    workOrderId: 'WO-200',
  });
  assert.equal(normalizedEvent.day, 'thu');
  assert.equal(normalizedEvent.durationMinutes, 90);
  assert.equal(normalizedEvent.workOrderId, 'WO-200');

  const schedulePayload = normalizeScheduleResponse({
    availability: normalizedAvail,
    events: [normalizedEvent],
  });
  assert.equal(schedulePayload.events.length, 1);

  const calls = [];
  const api = createScheduleApi({
    get: (...args) => {
      calls.push({ method: 'get', args });
      return Promise.resolve({});
    },
    post: (...args) => {
      calls.push({ method: 'post', args });
      return Promise.resolve({});
    },
    put: (...args) => {
      calls.push({ method: 'put', args });
      return Promise.resolve({});
    },
  });

  await api.getAvailability();
  await api.saveAvailability({ ...normalizedAvail, expectedVersion: 2 });
  await api.getSchedule();
  await api.getBookingById('BK-200');
  await api.confirmBooking('BK-200', { expectedVersion: 1 });
  await api.declineBooking('BK-200', { reason: 'Unavailable', expectedVersion: 1 });
  await api.rescheduleBooking('BK-200', { day: 'thu', date: '17', start: '11:00', end: '12:30', expectedVersion: 1 });
  await api.cancelBooking('BK-200', { reason: 'Emergency', expectedVersion: 2 });

  assert.equal(calls[0].args[0], 'professionals/me/availability');
  assert.equal(calls[1].args[0], 'professionals/me/availability');
  assert.equal(calls[2].args[0], 'professionals/me/schedule');
  assert.equal(calls[3].args[0], 'bookings/BK-200');
  assert.equal(calls[4].args[0], 'bookings/BK-200/confirm');
  assert.equal(calls[5].args[0], 'bookings/BK-200/decline');
  assert.equal(calls[6].args[0], 'bookings/BK-200/reschedule');
  assert.equal(calls[7].args[0], 'bookings/BK-200/cancel');
});
