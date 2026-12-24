export const priorities = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
export const statuses = [
  'OPEN', 'ASSIGNED', 'IN_PROGRESS', 'WAITING_FOR_USER',
  'REFERRED_TO_ADMIN', 'RESOLVED', 'CLOSED', 'REOPENED',
];

export function label(value) {
  return value[0].toUpperCase() + value.slice(1).toLowerCase().replaceAll('_', ' ');
}

export const referralTypes = [
  'DISPUTE', 'WARRANTY', 'REWORK', 'VERIFICATION', 'FRAUD', 'SUSPENSION_APPEAL',
  'SUSPICIOUS_ACTIVITY', 'POLICY_VIOLATION',
];

export const referralReferences = {
  WARRANTY: 'Booking reference', REWORK: 'Booking reference',
  VERIFICATION: 'Verification reference', SUSPENSION_APPEAL: 'Suspension reference',
};

export function referralStatus(state) {
  return {
    PENDING: 'Awaiting review',
    LINKED: 'Under administrative review',
    DISPOSITION_RECORDED: 'Returned to support',
  }[state] ?? label(state);
}

export function finished(ticket) {
  return ['RESOLVED', 'CLOSED'].includes(ticket.status);
}

// Requests for information and referrals belong to their own workflows.
export function actionsFor(ticket, officer, latestReferral) {
  if (finished(ticket)) {
    const reopen = { name: 'Reopen ticket', to: 'REOPENED', field: 'reason' };
    return officer && ticket.status === 'RESOLVED'
      ? [{ name: 'Close ticket', to: 'CLOSED' }, reopen] : [reopen];
  }
  if (!officer) return [];
  switch (ticket.status) {
    case 'ASSIGNED': return [{ name: 'Start work', to: 'IN_PROGRESS' }];
    case 'IN_PROGRESS': return [{ name: 'Resolve ticket', to: 'RESOLVED', field: 'resolution' }];
    case 'WAITING_FOR_USER': return [{ name: 'Resume work', to: 'IN_PROGRESS', field: 'reason' }];
    case 'REFERRED_TO_ADMIN':
      return latestReferral?.state === 'DISPOSITION_RECORDED' ? [{ name: 'Resume work', to: 'IN_PROGRESS' }] : [];
    case 'REOPENED': return [{ name: 'Resume work', to: 'IN_PROGRESS' }];
    default: return [];
  }
}

export function ticketQuery({ scope, q, priority, status, categoryId, assignment, assigneeId, page = 0, size = 7 }) {
  const filters = { scope, page, size, q: q?.trim(), priority, status, categoryId };
  if (scope === 'queue') {
    if (assigneeId) filters.assigneeId = assigneeId;
    else filters.assignment = assignment;
  }
  return Object.entries(filters)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([name, value]) => name + '=' + encodeURIComponent(value)).join('&');
}
