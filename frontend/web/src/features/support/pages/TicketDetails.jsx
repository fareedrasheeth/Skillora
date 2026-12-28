import * as React from 'react';
import { useRef } from 'react';
import { ticketHooks } from '@skillora/shared/hooks/support';
import TicketReferrals from '../components/TicketReferrals';
import { actionsFor, finished, label, nextDeadline, timingRows } from '@skillora/shared/contracts/support';
import ActivityDrawer from '../components/ActivityDrawer';
import './AssignedTicket.css';
import './Inbox.css';

const { useReferrals } = ticketHooks(React);

export default function TicketDetails({ ticket, officer, accountId, categoryName, onEdit, children, api, refresh }) {
  const dialog = useRef(null);
  const referrals = useReferrals(api, ticket);
  const assigned = officer && ticket.assigneeId === accountId;
  const deadline = ticket.timing && !finished(ticket) ? nextDeadline(ticket.timing).state : null;
  const events = ticket.activityHistory?.map(event => {
    const format = value => {
      if (!value) return '';
      if (event.kind === 'CATEGORY_CHANGED') return categoryName(value);
      if (event.kind === 'ASSIGNMENT_CHANGED') return value === accountId ? 'You' : value;
      return label(value);
    };
    return {
      title: label(event.kind), time: new Date(event.occurredAt).toLocaleString(),
      actor: event.actorId === accountId ? 'You' : event.actorId,
      from: format(event.oldValue), to: format(event.newValue),
      detail: [event.resolution, event.reason].filter(Boolean).join(' · '),
    };
  });

  return (
    <div className="assigned-panels">
      <section>
        <h2>{ticket.subject}</h2>
        <div className="assigned-message">
          {ticket.description}
          <time>{new Date(ticket.createdAt).toLocaleString()}</time>
        </div>
        {children}
        <h3>Status history</h3>
        <ol className="ticket-statuses">
          {ticket.statusHistory.map((item, index) => (
            <li key={index}>
              <strong>{label(item.status)}</strong> · {new Date(item.occurredAt).toLocaleString()}
              {item.resolution && <p>{item.resolution}</p>}
            </li>
          ))}
        </ol>
        {events && (
          <>
            <button onClick={() => dialog.current.showModal()}>View activity history</button>
            <ActivityDrawer dialogRef={dialog} ticket={ticket} events={events} />
          </>
        )}
      </section>
      <section>
        <h2>Ticket information</h2>
        <dl>
          <dt>Status</dt><dd>{label(ticket.status)}</dd>
          <dt>Priority</dt><dd>{label(ticket.priority)}</dd>
          <dt>Category</dt><dd>{categoryName(ticket.categoryId)}</dd>
          <dt>Assignment</dt><dd>{assigned ? 'You' : ticket.assigneeId || 'Unassigned'}</dd>
          {ticket.companyId && <><dt>Company</dt><dd>{ticket.companyId}</dd></>}
          {deadline && <><dt>Deadline</dt><dd data-deadline={deadline}>{deadline}</dd></>}
          {timingRows(ticket.timing).map(([name, value]) => (
            <React.Fragment key={name}><dt>{name}</dt><dd>{value}</dd></React.Fragment>
          ))}
        </dl>
        {assigned && !finished(ticket) &&
          <button onClick={() => onEdit({ type: 'triage', ticket })}>Edit priority or assignment</button>}
        <TicketReferrals ticket={ticket} api={api} assigned={assigned} referrals={referrals} refresh={refresh} />
        {actionsFor(ticket, assigned, referrals.latest).map(action => (
          <button className="assigned-start" key={action.to} onClick={() => onEdit({ type: 'transition', ticket, action })}>
            {action.name}
          </button>
        ))}
      </section>
    </div>
  );
}
