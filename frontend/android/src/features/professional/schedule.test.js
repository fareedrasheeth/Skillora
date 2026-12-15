import assert from 'node:assert/strict';
import test from 'node:test';
import {
  findAvailabilityConflicts,
  getAvailableRescheduleTimes,
  hasScheduleConflict,
  initialAvailability,
  initialScheduleEvents,
  minutesToTime,
  timeToMinutes,
  validateAvailability,
} from './schedule.js';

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
