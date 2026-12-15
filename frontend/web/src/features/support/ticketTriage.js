import { otherOfficers, priorities, ticketCategories } from './sampleTickets.js';

export function canTriage(ticket, thread, officer) {
  if (ticket.assignment === 'Queue B') return false;
  if (['Resolved', 'Closed'].includes(thread?.resolution?.status)) return false;
  return ticket.assignment === 'Unassigned' || ticket.assignment === 'You' || officer.canManageQueue;
}

export function applyTriage(ticket, thread, changes, officer) {
  const { assignment, priority, category, reason, expectedVersion } = changes;
  if (expectedVersion !== (ticket.version ?? 0)) {
    return { error: 'This ticket was claimed or updated by another officer. Close the drawer and check the latest assignment.' };
  }

  const open = ticket.assignment === 'Unassigned';
  const claiming = open && assignment === 'You';
  const transferring = assignment !== ticket.assignment && !claiming;
  const needsManager = transferring || (open && !claiming);
  if (!canTriage(ticket, thread, officer) || (needsManager && !officer.canManageQueue)) {
    return { error: 'You no longer have permission to make this change.' };
  }
  const validOwner = assignment === 'You' || otherOfficers.includes(assignment) || (open && assignment === 'Unassigned');
  if (!priorities.includes(priority) || !ticketCategories.includes(category) || !validOwner) {
    return { error: 'Select an available officer, category and priority.' };
  }

  const events = [];
  if (claiming) events.push('You claimed this ticket');
  if (transferring) {
    const previousOwner = ticket.assignment === 'You' ? officer.name : ticket.assignment;
    const owner = assignment === 'You' ? officer.name : assignment;
    events.push(open ? `Assigned to ${owner}` : `Reassigned from ${previousOwner} to ${owner}`);
  }
  if (category !== ticket.category) events.push(`Category ${ticket.category} → ${category}`);
  if (priority !== ticket.priority) events.push(`Priority ${ticket.priority} → ${priority}`);
  if (!events.length) return { error: 'Change a field before saving.' };

  const time = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const entry = `${time} · ${events.join(' · ')}${reason ? ' — ' + reason : ''}`;
  return {
    thread: {
      ...thread,
      read: assignment === 'You' && ticket.assignment !== 'You' ? true : thread.read,
      triage: { assignment, priority, category, version: expectedVersion + 1 },
      awaitingStart: open ? assignment !== 'Unassigned' : thread.awaitingStart,
      history: [...(thread.history ?? []), entry],
    },
    message: `${ticket.id} · ${events.join(' · ')}`,
  };
}
