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

export function durationLabel(seconds) {
  if (seconds == null) return '—';
  if (seconds < 60) return Math.round(seconds) + 's';
  const minutes = Math.round(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const parts = [Math.floor(hours / 24) + 'd', hours % 24 + 'h', minutes % 60 + 'm'];
  return parts.filter(part => !part.startsWith('0')).join(' ');
}

export function nextDeadline(timing) {
  const { firstResponseDueAt: reply, resolutionDueAt: resolution, resolutionPaused } = timing;
  if (!reply && !resolution) return { state: resolutionPaused ? 'Paused' : 'Complete' };
  const responseFirst = reply && (!resolution || Date.parse(reply) <= Date.parse(resolution));
  return {
    state: timing.overdue ? 'Overdue' : timing.upcoming ? 'Upcoming' : 'On track',
    target: responseFirst ? 'First response' : 'Resolution',
    due: responseFirst ? reply : resolution,
  };
}

export function timingRows(timing) {
  if (!timing) return [];
  const rows = [];
  if (timing.queueWaitSeconds != null) rows.push(['Queue wait', durationLabel(timing.queueWaitSeconds)]);
  if (timing.firstResponseDueAt) {
    rows.push(['First response due', new Date(timing.firstResponseDueAt).toLocaleString()]);
  } else if (timing.firstResponseSeconds != null) {
    rows.push(['First response', durationLabel(timing.firstResponseSeconds)]);
  }
  if (timing.firstResolutionSeconds != null) {
    rows.push(['First resolution', durationLabel(timing.firstResolutionSeconds)]);
  }
  if (timing.resolutionDueAt || timing.resolutionPaused || timing.resolutionCycle > 1) {
    rows.push(['Cycle ' + timing.resolutionCycle + ' elapsed', durationLabel(timing.resolutionElapsedSeconds)]);
  }
  if (timing.resolutionPaused) rows.push(['Resolution timer', 'Paused']);
  if (timing.resolutionDueAt) rows.push(['Resolution due', new Date(timing.resolutionDueAt).toLocaleString()]);
  return rows;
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
