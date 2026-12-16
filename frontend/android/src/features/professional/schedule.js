export const scheduleMonthLabel = 'December 2026';

export const scheduleDays = [
  { id: 'mon', short: 'Mon', date: '14' },
  { id: 'tue', short: 'Tue', date: '15' },
  { id: 'wed', short: 'Wed', date: '16' },
  { id: 'thu', short: 'Thu', date: '17' },
  { id: 'fri', short: 'Fri', date: '18' },
];

export function getBookingStatusLabel(status) {
  return {
    requested: 'Awaiting your response',
    confirmed: 'Confirmed',
    declined: 'Declined in preview',
    cancelled: 'Cancelled in preview',
  }[status] || 'Status unavailable';
}

export const initialAvailability = {
  days: ['mon', 'tue', 'wed', 'thu', 'fri'],
  start: '09:00',
  end: '17:00',
  repeatWeekly: true,
};

export const initialScheduleEvents = [
  {
    id: 'blocked-wed-morning',
    kind: 'blocked',
    day: 'wed',
    date: '16',
    start: '08:00',
    end: '09:00',
    title: 'Blocked time',
    detail: 'Personal · Until 09:00',
  },
  {
    id: 'BK-1842',
    kind: 'booking',
    day: 'wed',
    date: '16',
    start: '10:00',
    end: '11:30',
    durationMinutes: 90,
    title: 'AC repair',
    customer: 'Anjali Fernando',
    location: 'Nugegoda',
    status: 'requested',
  },
  {
    id: 'BK-1843',
    kind: 'booking',
    day: 'wed',
    date: '16',
    start: '13:30',
    end: '14:30',
    durationMinutes: 60,
    title: 'Inverter inspection',
    customer: 'Kavindi Silva',
    location: 'Delkanda',
    status: 'confirmed',
  },
];

export function timeToMinutes(value) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) {
    return null;
  }
  return Number(match[1]) * 60 + Number(match[2]);
}

export function minutesToTime(value) {
  if (!Number.isInteger(value) || value < 0 || value >= 24 * 60) {
    throw new RangeError('Time must be a whole minute within the day.');
  }
  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
}

export function validateAvailability(availability) {
  const errors = {};
  const start = timeToMinutes(availability.start);
  const end = timeToMinutes(availability.end);

  if (availability.days.length === 0) {
    errors.days = 'Select at least one working day.';
  }
  if (start === null) {
    errors.start = 'Enter a time in 24-hour format, such as 09:00.';
  }
  if (end === null) {
    errors.end = 'Enter a time in 24-hour format, such as 17:00.';
  }
  if (start !== null && end !== null && end <= start) {
    errors.end = 'End time must be later than start time.';
  }

  return errors;
}

export function isEventActive(event) {
  return event.kind === 'blocked'
    || (
      event.kind === 'booking'
      && !['declined', 'cancelled', 'completed'].includes(event.status)
    );
}

export function isWithinAvailability(booking, availability) {
  const bookingStart = timeToMinutes(booking.start);
  const bookingEnd = timeToMinutes(booking.end);
  const availabilityStart = timeToMinutes(availability.start);
  const availabilityEnd = timeToMinutes(availability.end);

  return availability.days.includes(booking.day)
    && bookingStart !== null
    && bookingEnd !== null
    && availabilityStart !== null
    && availabilityEnd !== null
    && bookingStart >= availabilityStart
    && bookingEnd <= availabilityEnd
    && bookingEnd > bookingStart;
}

export function hasScheduleConflict({ day, start, end, events, excludingEventId }) {
  const proposedStart = timeToMinutes(start);
  const proposedEnd = timeToMinutes(end);
  if (proposedStart === null || proposedEnd === null || proposedEnd <= proposedStart) {
    return true;
  }

  return events.some((event) => {
    if (
      event.id === excludingEventId
      || event.day !== day
      || !isEventActive(event)
    ) {
      return false;
    }

    const eventStart = timeToMinutes(event.start);
    const eventEnd = timeToMinutes(event.end);
    return eventStart !== null
      && eventEnd !== null
      && proposedStart < eventEnd
      && eventStart < proposedEnd;
  });
}

export function findAvailabilityConflicts(availability, events) {
  const start = timeToMinutes(availability.start);
  const end = timeToMinutes(availability.end);
  if (start === null || end === null || end <= start) {
    return [];
  }

  return events.filter((event) => {
    if (event.kind !== 'booking' || !isEventActive(event)) {
      return false;
    }

    const eventStart = timeToMinutes(event.start);
    const eventEnd = timeToMinutes(event.end);
    return !availability.days.includes(event.day)
      || eventStart === null
      || eventEnd === null
      || eventStart < start
      || eventEnd > end;
  });
}

export function getAvailableRescheduleTimes(booking, availability, events) {
  const start = timeToMinutes(availability.start);
  const end = timeToMinutes(availability.end);
  if (
    start === null
    || end === null
    || !availability.days.includes(booking.day)
    || !Number.isInteger(booking.durationMinutes)
    || booking.durationMinutes < 1
  ) {
    return [];
  }

  const slots = [];
  for (
    let slotStart = start;
    slotStart + booking.durationMinutes <= end;
    slotStart += 30
  ) {
    const slotEnd = slotStart + booking.durationMinutes;
    if (!hasScheduleConflict({
      day: booking.day,
      start: minutesToTime(slotStart),
      end: minutesToTime(slotEnd),
      events,
      excludingEventId: booking.id,
    })) {
      slots.push(minutesToTime(slotStart));
    }
  }

  return slots;
}
