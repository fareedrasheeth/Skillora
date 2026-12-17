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

export function normalizeBookingStatus(status) {
  if (typeof status !== 'string' || !status.trim()) {
    return 'requested';
  }

  const normalized = status.trim().toLowerCase().replace(/[\s-]+/g, '_');
  const map = {
    requested: 'requested',
    pending: 'requested',
    awaiting_response: 'requested',
    confirmed: 'confirmed',
    booked: 'confirmed',
    scheduled: 'confirmed',
    declined: 'declined',
    rejected: 'declined',
    cancelled: 'cancelled',
    canceled: 'cancelled',
    completed: 'completed',
  };
  return map[normalized] || normalized;
}

export function normalizeAvailability(input = {}) {
  const source = input?.availability || input || {};
  const validDayIds = new Set(scheduleDays.map((day) => day.id));
  const rawDays = Array.isArray(source.days) ? source.days : initialAvailability.days;
  const days = scheduleDays
    .map((day) => day.id)
    .filter((id) => rawDays.includes(id) && validDayIds.has(id));

  return {
    days,
    start: typeof source.start === 'string' && timeToMinutes(source.start) !== null
      ? source.start
      : initialAvailability.start,
    end: typeof source.end === 'string' && timeToMinutes(source.end) !== null
      ? source.end
      : initialAvailability.end,
    repeatWeekly: source.repeatWeekly !== undefined ? Boolean(source.repeatWeekly) : true,
    version: source.version,
  };
}

export function normalizeScheduleEvent(item = {}) {
  const source = item?.booking || item || {};
  const start = typeof source.start === 'string' ? source.start : '09:00';
  const end = typeof source.end === 'string' ? source.end : '10:00';
  const startMin = timeToMinutes(start);
  const endMin = timeToMinutes(end);
  const computedDuration = startMin !== null && endMin !== null && endMin > startMin
    ? endMin - startMin
    : 60;

  return {
    id: String(source.id || ''),
    kind: source.kind === 'blocked' ? 'blocked' : 'booking',
    day: typeof source.day === 'string' && source.day.trim() ? source.day.trim().toLowerCase() : 'wed',
    date: String(source.date || ''),
    start,
    end,
    durationMinutes: Number.isInteger(source.durationMinutes) && source.durationMinutes > 0
      ? source.durationMinutes
      : computedDuration,
    title: String(source.title || 'Service visit'),
    customer: String(source.customer || source.customerName || 'Customer'),
    location: String(source.location || source.area || 'Location unavailable'),
    detail: String(source.detail || ''),
    status: source.kind === 'blocked' ? undefined : normalizeBookingStatus(source.status),
    quoteId: source.quoteId || null,
    workOrderId: source.workOrderId || null,
    version: source.version,
  };
}

export function normalizeScheduleResponse(response = {}) {
  const rawEvents = Array.isArray(response)
    ? response
    : Array.isArray(response?.events)
      ? response.events
      : Array.isArray(response?.items)
        ? response.items
        : [];

  return {
    availability: response?.availability ? normalizeAvailability(response.availability) : null,
    events: rawEvents
      .filter((item) => item && typeof item.id === 'string' && item.id.trim())
      .map(normalizeScheduleEvent),
  };
}

export function createScheduleApi(apiClient) {
  const requiredMethods = ['get', 'post', 'put'];
  if (!apiClient || typeof apiClient !== 'object'
    || requiredMethods.some((method) => typeof apiClient[method] !== 'function')) {
    throw new TypeError('A shared API client with get, post, and put methods is required.');
  }

  return {
    getAvailability(options) {
      return apiClient.get('professionals/me/availability', options);
    },
    saveAvailability(availability, options) {
      const normalized = normalizeAvailability(availability);
      return apiClient.put(
        'professionals/me/availability',
        {
          days: normalized.days,
          start: normalized.start,
          end: normalized.end,
          repeatWeekly: normalized.repeatWeekly,
          ...(availability?.expectedVersion !== undefined
            ? { expectedVersion: availability.expectedVersion }
            : {}),
        },
        options,
      );
    },
    getSchedule(query, options) {
      return apiClient.get('professionals/me/schedule', {
        ...(query ? { query } : {}),
        ...options,
      });
    },
    getBookingById(bookingId, options) {
      if (typeof bookingId !== 'string' || !bookingId.trim()) {
        throw new TypeError('A booking ID is required.');
      }
      return apiClient.get(`bookings/${encodeURIComponent(bookingId.trim())}`, options);
    },
    confirmBooking(bookingId, { expectedVersion } = {}, options) {
      if (typeof bookingId !== 'string' || !bookingId.trim()) {
        throw new TypeError('A booking ID is required.');
      }
      return apiClient.post(
        `bookings/${encodeURIComponent(bookingId.trim())}/confirm`,
        expectedVersion !== undefined ? { expectedVersion } : {},
        {
          idempotent: true,
          idempotencyOperation: 'booking-confirm',
          ...options,
        },
      );
    },
    declineBooking(bookingId, { reason, expectedVersion } = {}, options) {
      if (typeof bookingId !== 'string' || !bookingId.trim()) {
        throw new TypeError('A booking ID is required.');
      }
      return apiClient.post(
        `bookings/${encodeURIComponent(bookingId.trim())}/decline`,
        {
          ...(typeof reason === 'string' && reason.trim() ? { reason: reason.trim() } : {}),
          ...(expectedVersion !== undefined ? { expectedVersion } : {}),
        },
        {
          idempotent: true,
          idempotencyOperation: 'booking-decline',
          ...options,
        },
      );
    },
    rescheduleBooking(bookingId, { day, date, start, end, expectedVersion } = {}, options) {
      if (typeof bookingId !== 'string' || !bookingId.trim()) {
        throw new TypeError('A booking ID is required.');
      }
      if (typeof start !== 'string' || typeof end !== 'string') {
        throw new TypeError('Start and end times are required to reschedule a booking.');
      }
      return apiClient.post(
        `bookings/${encodeURIComponent(bookingId.trim())}/reschedule`,
        {
          ...(day ? { day } : {}),
          ...(date ? { date } : {}),
          start,
          end,
          ...(expectedVersion !== undefined ? { expectedVersion } : {}),
        },
        {
          idempotent: true,
          idempotencyOperation: 'booking-reschedule',
          ...options,
        },
      );
    },
    cancelBooking(bookingId, { reason, expectedVersion } = {}, options) {
      if (typeof bookingId !== 'string' || !bookingId.trim()) {
        throw new TypeError('A booking ID is required.');
      }
      return apiClient.post(
        `bookings/${encodeURIComponent(bookingId.trim())}/cancel`,
        {
          ...(typeof reason === 'string' && reason.trim() ? { reason: reason.trim() } : {}),
          ...(expectedVersion !== undefined ? { expectedVersion } : {}),
        },
        {
          idempotent: true,
          idempotencyOperation: 'booking-cancel',
          ...options,
        },
      );
    },
  };
}
