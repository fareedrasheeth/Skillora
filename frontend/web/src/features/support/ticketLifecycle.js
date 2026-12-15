import { currentOfficer } from './sampleTickets.js';

export function ticketStatus(thread = {}, assignment = 'You') {
  if (assignment === 'Unassigned') return 'Open';
  if (thread.awaitingStart) return 'Assigned';
  if (thread.waitingFor) return 'Waiting for user';
  if (thread.referral) return 'Referred';
  return thread.resolution?.status ?? 'In progress';
}

export function isPaused(thread) {
  return Boolean(thread?.waitingFor || thread?.referral);
}

export function recordActivity(ticket, thread, changes, title, detail, actor = currentOfficer.name) {
  const next = { ...thread, ...changes, version: (thread.version ?? 0) + 1 };
  const event = {
    title, detail, actor,
    time: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
    from: ticketStatus(thread, ticket.assignment),
    to: ticketStatus(next, next.triage?.assignment ?? ticket.assignment),
  };
  return { ...next, history: [...(thread.history ?? []), event] };
}

const allowed = {
  Assigned: ['start'],
  'In progress': ['reply', 'request', 'refer', 'resolve'],
  'Waiting for user': ['resume', 'userReply'],
  Referred: ['resume'],
  Resolved: ['close', 'reopen'],
  Closed: ['reopen'],
  Reopened: ['resume'],
};

export function applyTicketAction(ticket, thread, action) {
  const status = ticketStatus(thread, ticket.assignment);
  if (ticket.assignment !== 'You' || !allowed[status]?.includes(action.type)) {
    return { error: 'This action is unavailable for the current assignment or status.' };
  }
  if ((ticket.version ?? 0) !== (thread.version ?? 0)) {
    return { error: 'The ticket changed. Check its latest status and try again.' };
  }

  const message = action.message?.trim();
  const reason = action.reason?.trim();
  const changes = { read: true };
  let title;
  let detail;

  switch (action.type) {
    case 'start':
      changes.awaitingStart = false;
      title = message ? 'Started work and replied' : 'Started work';
      break;
    case 'reply':
      if (!message) return { error: 'Enter a reply.' };
      changes.draft = '';
      title = 'Sent a reply';
      break;
    case 'request':
      if (!message || !reason) return { error: 'Describe the information needed and enter a message.' };
      changes.waitingFor = reason;
      title = 'Requested information';
      detail = reason;
      break;
    case 'userReply':
      if (!message) return { error: 'A reply is required to resume work.' };
      changes.waitingFor = null;
      changes.read = false;
      title = 'Requester replied';
      break;
    case 'refer':
      if (!action.referral?.reason?.trim()) return { error: 'Enter a referral reason.' };
      changes.referral = action.referral;
      title = 'Referred to Administration';
      detail = `${action.referral.id} · ${action.referral.reason}`;
      break;
    case 'resume':
      if (thread.referral && thread.referral.status !== 'Returned') {
        return { error: 'Wait for Administration to return this referral.' };
      }
      if (thread.waitingFor && !reason) return { error: 'Enter a reason for resuming work.' };
      changes.referral = null;
      changes.waitingFor = null;
      changes.resolution = null;
      title = 'Resumed work';
      detail = thread.referral?.summary ?? reason;
      break;
    case 'resolve': {
      if (ticket.pendingReview) return { error: 'Administrative review is still pending.' };
      const { type, summary, followUp } = action.resolution ?? {};
      if (!summary?.trim()) return { error: 'Enter a resolution summary.' };
      changes.resolution = { ...action.resolution, status: 'Resolved' };
      title = 'Recorded a resolution';
      detail = `${type} · ${followUp} — ${summary}`;
      break;
    }
    case 'close':
      changes.resolution = { ...thread.resolution, status: 'Closed' };
      title = 'Closed ticket';
      break;
    case 'reopen':
      if (!reason) return { error: 'Enter a reason for reopening.' };
      if (thread.resolution.reopenUntil && Date.now() > Date.parse(thread.resolution.reopenUntil)) {
        return { error: 'The reopening period has ended.' };
      }
      changes.resolution = { ...thread.resolution, status: 'Reopened' };
      title = 'Reopened ticket';
      detail = reason;
      break;
  }

  const incoming = action.type === 'userReply';
  const actor = incoming ? ticket.name : currentOfficer.name;
  const next = recordActivity(ticket, thread, changes, title, detail, actor);
  if (message && ['start', 'request', 'reply', 'userReply'].includes(action.type)) {
    const time = next.history.at(-1).time;
    next.replies = [...(thread.replies ?? []), { message, time, incoming }];
    if (!incoming && !thread.firstReplyAt) next.firstReplyAt = time;
  }
  return { thread: next };
}
