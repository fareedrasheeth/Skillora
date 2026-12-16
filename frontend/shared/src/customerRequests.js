/**
 * Skillora Module 3 — Service Requests (Standard, Emergency, Recurring & Projects) (@skillora/shared)
 * Requirements: FR-15, FR-16, FR-21
 */

export const REPEAT_FREQUENCIES = Object.freeze([
  { id: 'ONCE', label: 'One visit' },
  { id: 'MONTHLY', label: 'Every month' },
  { id: 'QUARTERLY', label: 'Every three months' },
  { id: 'BIANNUAL', label: 'Every six months' },
]);

export const PREFERRED_TIME_WINDOWS = Object.freeze([
  { id: 'MORNING', label: 'Morning' },
  { id: 'AFTERNOON', label: 'Afternoon' },
  { id: 'EVENING', label: 'Evening' },
]);

export const SEEDED_PROJECT_PROPOSALS = Object.freeze([
  {
    id: 'prop-serendib-01',
    partnerName: 'Serendib',
    verified: true,
    amountLkr: 235000,
    tradesCount: 2,
    durationDays: 9,
    scopeTitle: 'Cabinets and sink installation',
    milestoneSummary: 'Two milestones',
  },
  {
    id: 'prop-metro-02',
    partnerName: 'Metro Build',
    verified: true,
    amountLkr: 240000,
    tradesCount: 2,
    durationDays: 10,
    scopeTitle: 'Cabinets and sink installation',
    milestoneSummary: 'Two milestones',
  },
]);

export function validateServiceRequestForm({
  categorySlug,
  description,
  address,
  isUrgent = false,
  contactPhone,
} = {}) {
  const fieldErrors = {};
  if (!categorySlug || String(categorySlug).trim() === 'all') {
    fieldErrors.category = 'Choose a service category.';
  }
  if (!description || String(description).trim().length < 8) {
    fieldErrors.description = 'Describe what needs fixing (at least 8 characters).';
  }
  if (!address || String(address).trim().length < 5) {
    fieldErrors.address = 'Enter the visit street and area.';
  }
  if (isUrgent && (!contactPhone || String(contactPhone).trim().length < 9)) {
    fieldErrors.contactPhone = 'Confirm a valid contact number for urgent dispatch.';
  }
  return {
    valid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
  };
}

export function validateProjectPlanForm({
  title,
  trades,
  details,
  budgetLkr,
} = {}) {
  const fieldErrors = {};
  if (!title || String(title).trim().length < 3) {
    fieldErrors.title = 'Enter a short project name.';
  }
  if (!trades || String(trades).trim().length < 3) {
    fieldErrors.trades = 'List the trades needed (e.g. Carpentry, plumbing).';
  }
  if (!details || String(details).trim().length < 8) {
    fieldErrors.details = 'Describe the project scope.';
  }
  if (budgetLkr !== undefined && Number(budgetLkr) <= 0) {
    fieldErrors.budgetLkr = 'Enter a valid estimated budget.';
  }
  return {
    valid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
  };
}

export function createCustomerRequestsApi(apiClient) {
  return {
    createServiceRequest: (payload) =>
      apiClient.post('/service-requests', payload, {
        idempotent: true,
        idempotencyOperation: 'service-request-create',
      }),

    listServiceRequests: (query = {}) =>
      apiClient.get('/service-requests', { query }),

    getServiceRequestById: (requestId) =>
      apiClient.get(`/service-requests/${requestId}`),

    createRecurringContract: (payload) =>
      apiClient.post('/recurring-contracts', payload, {
        idempotent: true,
        idempotencyOperation: 'recurring-contract-create',
      }),

    createProject: (payload) =>
      apiClient.post('/projects', payload, {
        idempotent: true,
        idempotencyOperation: 'project-create',
      }),

    getProjectProposals: (projectId) =>
      apiClient.get(`/projects/${projectId}/proposals`),

    acceptProjectProposal: (projectId, proposalId) =>
      apiClient.post(
        `/projects/${projectId}/proposals/${proposalId}/accept`,
        {},
        { idempotent: true, idempotencyOperation: 'project-proposal-accept' }
      ),
  };
}
