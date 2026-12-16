import { parseQuoteAmount } from './quotes.js';
import { scheduleDays, scheduleMonthLabel } from './schedule.js';
import { MAX_VERIFICATION_FILE_SIZE } from './verification.js';

const allowedEvidenceTypes = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
]);
const allowedEvidenceExtensions = new Set(['pdf', 'jpg', 'jpeg', 'png']);

export const initialWorkOrders = [
  {
    id: 'BK-1843',
    title: 'Inverter inspection',
    status: 'IN_PROGRESS',
    customer: 'Kavindi Silva',
    initials: 'KS',
    location: 'Delkanda',
    address: 'Sample address · not for delivery',
    serviceDate: 'Wed 16 Dec',
    time: '13:30–14:30',
    summary: 'Inspect the inverter and report the cause of the warning light.',
    acceptedQuote: {
      total: 4500,
      warranty: '30 days',
      items: [
        { id: 'inspection', description: 'Inspection and labour', amount: 3000 },
        { id: 'parts', description: 'Drain hose & fittings', amount: 1500 },
      ],
    },
    messages: [
      {
        id: 'BK-1843-M1',
        sender: 'customer',
        body: 'Please let me know when you are on the way.',
        createdAt: '2026-12-15T08:30:00.000Z',
      },
    ],
    completionSubmission: null,
  },
];

export function getWorkOrderStatusLabel(status) {
  return {
    SCHEDULED: 'Scheduled',
    IN_PROGRESS: 'In progress',
    AWAITING_REVIEW: 'Sent for customer review',
    CORRECTION_REQUESTED: 'Correction requested',
    COMPLETED: 'Completed',
  }[status] || 'Status unavailable';
}

export function getCompletionReviewPresentation(workOrder) {
  if (workOrder?.status === 'CORRECTION_REQUESTED') {
    return {
      label: 'Correction requested',
      tone: 'danger',
      description: 'Update the work details or evidence requested below, then resubmit for review.',
      correctionRequest: typeof workOrder.completionSubmission?.correctionRequest === 'string'
        ? workOrder.completionSubmission.correctionRequest
        : '',
    };
  }
  if (workOrder?.status === 'COMPLETED') {
    return {
      label: 'Customer approved completion',
      tone: 'success',
      description: 'The customer has confirmed the completed work.',
      correctionRequest: '',
    };
  }
  if (workOrder?.status === 'AWAITING_REVIEW') {
    return {
      label: 'Awaiting customer review',
      tone: 'warning',
      description: 'Your completion submission is waiting for customer review.',
      correctionRequest: '',
    };
  }

  return {
    label: 'Not submitted',
    tone: 'muted',
    description: 'Submit the completed work and evidence to begin customer review.',
    correctionRequest: '',
  };
}

export function getWorkOrderBookingDetails(workOrder, scheduleEvents) {
  const booking = Array.isArray(scheduleEvents)
    ? scheduleEvents.find((event) => (
      event.id === workOrder.id && event.kind === 'booking'
    ))
    : undefined;
  const day = booking && scheduleDays.find((item) => item.id === booking.day);
  const customer = booking?.customer || workOrder.customer;

  return {
    reference: booking?.id || workOrder.id,
    title: booking?.title || workOrder.title,
    customer,
    initials: customer
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join(''),
    location: booking?.location || workOrder.location,
    serviceDate: day && booking.date
      ? `${day.short}, ${booking.date} ${scheduleMonthLabel}`
      : workOrder.serviceDate,
    time: booking?.start && booking?.end
      ? `${booking.start}–${booking.end}`
      : workOrder.time,
    status: booking?.status || null,
    hasBooking: Boolean(booking),
  };
}

export function validateWorkCompletionDraft(draft, evidence) {
  const errors = {};
  const summary = typeof draft?.summary === 'string' ? draft.summary.trim() : '';
  const partsUsed = typeof draft?.partsUsed === 'string' ? draft.partsUsed.trim() : '';

  if (summary.length < 10) {
    errors.summary = 'Describe the work performed in at least 10 characters.';
  } else if (summary.length > 500) {
    errors.summary = 'Keep the work description to 500 characters or fewer.';
  }
  if (partsUsed.length > 500) {
    errors.partsUsed = 'Keep the parts note to 500 characters or fewer.';
  }
  if (!evidence) {
    errors.evidence = 'Choose a PDF, JPG, or PNG evidence file.';
  } else {
    const extension = evidence.name?.split('.').pop()?.toLowerCase();
    const mimeType = evidence.mimeType?.toLowerCase() || '';
    const typeAllowed = allowedEvidenceTypes.has(mimeType)
      || ((!mimeType || mimeType === 'application/octet-stream')
        && allowedEvidenceExtensions.has(extension));
    if (!typeAllowed) {
      errors.evidence = 'Choose a PDF, JPG, or PNG evidence file.';
    } else if (typeof evidence.size === 'number' && evidence.size > MAX_VERIFICATION_FILE_SIZE) {
      errors.evidence = 'Choose an evidence file smaller than 10 MB.';
    }
  }

  return errors;
}

export function submitWorkCompletionPreview(workOrder, draft, evidence, submittedAt) {
  const correctionRequested = workOrder?.status === 'CORRECTION_REQUESTED';
  if (!workOrder || (workOrder.status !== 'IN_PROGRESS' && !correctionRequested)) {
    return { ok: false, error: 'Only in-progress work can be submitted for review.' };
  }
  if (correctionRequested && !workOrder.completionSubmission) {
    return { ok: false, error: 'The correction request is not available in the preview.' };
  }
  if (workOrder.completionSubmission && !correctionRequested) {
    return { ok: false, error: 'Completion evidence has already been submitted for this work.' };
  }
  if (!submittedAt || Number.isNaN(Date.parse(submittedAt))) {
    return { ok: false, error: 'A valid submission time is required.' };
  }
  const errors = validateWorkCompletionDraft(draft, evidence);
  const agreedTotal = parseQuoteAmount(String(workOrder.acceptedQuote?.total ?? ''));
  if (agreedTotal === null || agreedTotal < 1) {
    errors.form = 'The accepted quote total is not available.';
  }
  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const previousSubmission = workOrder.completionSubmission;
  return {
    ok: true,
    workOrder: {
      ...workOrder,
      status: 'AWAITING_REVIEW',
      completionSubmission: {
        summary: draft.summary.trim(),
        partsUsed: draft.partsUsed.trim(),
        evidence: {
          name: evidence.name,
          mimeType: evidence.mimeType || '',
          size: evidence.size,
          uri: evidence.uri,
        },
        agreedTotal,
        submittedAt,
        revision: previousSubmission
          ? Number.isInteger(previousSubmission.revision) && previousSubmission.revision > 0
            ? previousSubmission.revision + 1
            : 2
          : 1,
        correctionRequest: null,
      },
    },
  };
}

export function appendWorkOrderPreviewMessage(workOrder, body, messageId, createdAt) {
  const message = typeof body === 'string' ? body.trim() : '';
  if (!workOrder || !Array.isArray(workOrder.messages)) {
    return { ok: false, error: 'This work order is not available in the preview.' };
  }
  if (!message || message.length > 1000) {
    return { ok: false, error: 'Enter a message of 1,000 characters or fewer.' };
  }
  if (typeof messageId !== 'string' || !messageId
    || workOrder.messages.some((item) => item.id === messageId)) {
    return { ok: false, error: 'A unique preview message reference is required.' };
  }
  if (!createdAt || Number.isNaN(Date.parse(createdAt))) {
    return { ok: false, error: 'A valid message time is required.' };
  }

  return {
    ok: true,
    workOrder: {
      ...workOrder,
      messages: [
        ...workOrder.messages,
        { id: messageId, sender: 'professional', body: message, createdAt },
      ],
    },
  };
}
