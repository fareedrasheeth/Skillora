import assert from 'node:assert/strict';
import test from 'node:test';
import {
  findAvailabilityConflicts,
  getBookingStatusLabel,
  getAvailableRescheduleTimes,
  hasScheduleConflict,
  initialAvailability,
  initialScheduleEvents,
  isWithinAvailability,
  minutesToTime,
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
