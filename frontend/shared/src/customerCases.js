/**
 * Skillora Module 7 — Direct Warranty, Rework & Dispute Intake (@skillora/shared)
 * Requirements: FR-32, FR-33, FR-34, AT-18
 */

export const CASE_TYPES = Object.freeze({
  WARRANTY: 'WARRANTY',
  DISPUTE: 'DISPUTE',
});

export const CASE_STATUSES = Object.freeze({
  UNDER_REVIEW: 'UNDER_REVIEW',
  APPROVED: 'APPROVED',
  RESOLVED: 'RESOLVED',
  REJECTED: 'REJECTED',
});

export const CASE_STATUS_COPY = Object.freeze({
  [CASE_STATUSES.UNDER_REVIEW]: Object.freeze({
    headline: 'Under review',
    reviewStepLabel: 'Evidence review',
    reviewStepOwner: 'Administration',
    tone: 'warn',
  }),
  [CASE_STATUSES.APPROVED]: Object.freeze({
    headline: 'Approved for rework',
    reviewStepLabel: 'Rework scheduled',
    reviewStepOwner: 'Administration',
    tone: 'good',
  }),
  [CASE_STATUSES.RESOLVED]: Object.freeze({
    headline: 'Case resolved',
    reviewStepLabel: 'Decision issued',
    reviewStepOwner: 'Administration',
    tone: 'good',
  }),
  [CASE_STATUSES.REJECTED]: Object.freeze({
    headline: 'Case closed',
    reviewStepLabel: 'Review completed',
    reviewStepOwner: 'Administration',
    tone: 'bad',
  }),
});

export const SEEDED_CASES = Object.freeze([
  {
    id: 'CA-318',
    type: CASE_TYPES.WARRANTY,
    bookingId: 'BK-1842',
    workOrderId: 'WO-904',
    categoryName: 'AC repair',
    subject: 'Drain hose is leaking again',
    details: 'The joint started dripping this morning.',
    status: CASE_STATUSES.UNDER_REVIEW,
    receivedAtLabel: '16 Dec · 14:12',
    serviceReportIncluded: true,
    attachments: [],
  },
]);

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatCaseTimestamp(date = new Date()) {
  const parsed = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(parsed.getTime())) {
    return '16 Dec · 14:12';
  }
  const day = parsed.getDate();
  const month = SHORT_MONTHS[parsed.getMonth()] || 'Dec';
  const hours = String(parsed.getHours()).padStart(2, '0');
  const minutes = String(parsed.getMinutes()).padStart(2, '0');
  return `${day} ${month} · ${hours}:${minutes}`;
}

const MS_PER_DAY = 86400000;

export function isWithinWarrantyWindow({
  completedAt,
  warrantyDays = 30,
  now = new Date(),
} = {}) {
  if (typeof warrantyDays !== 'number' || warrantyDays <= 0) {
    return { eligible: false, daysRemaining: 0 };
  }

  if (!completedAt) {
    return { eligible: true, daysRemaining: warrantyDays };
  }

  const completedMs = new Date(completedAt).getTime();
  const nowDate = now instanceof Date ? now : new Date(now);
  const nowMs = nowDate.getTime();

  if (Number.isNaN(completedMs) || Number.isNaN(nowMs)) {
    return { eligible: true, daysRemaining: warrantyDays };
  }

  const elapsedDays = Math.floor((nowMs - completedMs) / MS_PER_DAY);
  const clampedElapsed = Math.max(0, elapsedDays);

  return {
    eligible: elapsedDays <= warrantyDays,
    daysRemaining: Math.max(0, warrantyDays - clampedElapsed),
  };
}

export function validateCaseSubmission({
  type = CASE_TYPES.WARRANTY,
  subject = '',
  details = '',
  withinWarranty = true,
} = {}) {
  const fieldErrors = {};
  const cleanSubject = typeof subject === 'string' ? subject.trim() : '';
  const cleanDetails = typeof details === 'string' ? details.trim() : '';

  if (cleanSubject.length < 4) {
    fieldErrors.subject = 'Please enter a short summary of the issue.';
  }

  if (cleanDetails.length < 8) {
    fieldErrors.details =
      'Please describe what happened so Administration can review it.';
  }

  let formError = null;
  if (type === CASE_TYPES.WARRANTY && withinWarranty === false) {
    formError =
      'This booking is outside its warranty cover window. You can still report an issue as a dispute.';
  }

  return {
    valid: Object.keys(fieldErrors).length === 0 && !formError,
    fieldErrors,
    formError,
  };
}

export function createCustomerCasesApi(apiClient) {
  return {
    submitWarrantyRequest: (workOrderId, payload) =>
      apiClient.post(`/work-orders/${workOrderId}/warranty-rework`, payload, {
        idempotent: true,
        idempotencyOperation: 'warranty-rework-create',
      }),

    getWarrantyCase: (caseId) =>
      apiClient.get(`/warranty-rework/${caseId}`),

    submitDispute: (workOrderId, payload) =>
      apiClient.post(`/work-orders/${workOrderId}/disputes`, payload, {
        idempotent: true,
        idempotencyOperation: 'dispute-create',
      }),

    getDisputeCase: (caseId) => apiClient.get(`/disputes/${caseId}`),
  };
}
