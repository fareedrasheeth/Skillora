import { useEffect, useRef, useState } from 'react';
import { FileText, Search, ShieldCheck } from 'lucide-react';
import ActivityDrawer from '../components/ActivityDrawer';
import WorkDrawer from '../components/WorkDrawer';
import Conversation from '../components/Conversation';
import ReferralDrawer from '../components/ReferralDrawer';
import ResolutionDrawer from '../components/ResolutionDrawer';
import { currentOfficer, formatTime } from '../sampleTickets';
import { canTriage } from '../ticketTriage';
import { applyTicketAction, isPaused, ticketStatus } from '../ticketLifecycle';
import { sampleReferrals } from '../sampleReferrals';
import './Inbox.css';

function ticketActivity(ticket, thread) {
  const events = [{ title: 'Ticket created', time: ticket.time, actor: ticket.name }];
  if (ticket.claimed) events.push({ title: 'Claimed ticket', time: ticket.claimed, actor: currentOfficer.name });
  if (ticket.repliedAt) events.push({ title: 'Sent a reply', time: ticket.repliedAt, actor: currentOfficer.name });
  const referral = sampleReferrals.find((item) => item.ticketId === ticket.id);
  if (referral) events.push({ title: `${referral.id} · ${referral.status}`, time: referral.updated, actor: 'Administration' });
  return events.concat(thread.history ?? []);
}

function Inbox({ searchInput, ticketId, assignedTickets, onSelect, threads, templates, onUpdate, onTriage }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const conversation = useRef(null);
  const dialog = useRef(null);
  const [drawer, setDrawer] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (drawer) dialog.current.showModal();
  }, [drawer]);

  const active = assignedTickets.filter((ticket) => {
    const status = threads[ticket.id]?.resolution?.status;
    return status !== 'Resolved' && status !== 'Closed';
  });
  const groups = {
    All: assignedTickets,
    Unread: assignedTickets.filter((ticket) => !(threads[ticket.id]?.read ?? ticket.reply)),
    Due: active.filter((ticket) => !isPaused(threads[ticket.id]) && ticket.minutesLeft <= 60),
  };

  const tickets = groups[filter].filter((ticket) => {
    const text = [ticket.id, ticket.name, ticket.subject, ticket.summary].join(' ');
    return text.toLowerCase().includes(search.trim().toLowerCase());
  });
  const selected = tickets.find((ticket) => ticket.id === ticketId) ?? tickets[0];
  const thread = threads[selected?.id] ?? {};

  const events = selected ? ticketActivity(selected, thread) : [];
  const drawerProps = { dialogRef: dialog, onClose: () => setDrawer(null) };

  function openDrawer(type) {
    setError('');
    setDrawer({ type, ticket: selected });
  }

  function perform(action) {
    if (drawer && drawer.ticket.id !== selected.id) {
      setError('The selected ticket changed. Review the conversation before trying again.');
      return;
    }
    const result = applyTicketAction(drawer?.ticket ?? selected, thread, action);
    if (result.error) {
      setError(result.error);
      return;
    }
    setError('');
    onUpdate(selected.id, result.thread);
    onSelect(selected.id);
    // Keep this conversation visible when its status removes it from the current filter.
    if (filter === 'Unread' || (filter === 'Due' && action.type !== 'reply')) setFilter('All');
  }

  function submitReferral(details) {
    const referral = {
      ...details,
      id: selected.id.replace('SK-', 'REF-'),
      ticketId: selected.id,
      status: 'Intake',
      sentToday: true,
      submittedAt: Date.now(),
      updated: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
    };
    perform({ type: 'refer', referral });
  }

  function selectTicket(id) {
    setError('');
    onSelect(id);
    if (filter !== 'Unread') onUpdate(id, { ...threads[id], read: true });
    if (window.innerWidth < 760) conversation.current.scrollIntoView();
  }

  return (
    <main className="inbox">
      <section className="inbox-list" aria-label="Assigned conversations">
        <header>
          <h1>Inbox</h1>
          <span className="inbox-badge">{active.length} active</span>
        </header>
        <label className="inbox-search">
          <Search size={19} />
          <input
            type="search"
            ref={searchInput}
            placeholder="Find my tickets"
            aria-label="Find my tickets"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <div className="inbox-filters">
          {Object.entries(groups).map(([label, group]) => (
            <button key={label} aria-pressed={filter === label} onClick={() => setFilter(label)}>
              {label} {group.length}
            </button>
          ))}
        </div>
        <div className="inbox-items">
          {tickets.map((ticket) => (
            <button
              key={ticket.id}
              aria-current={ticket.id === selected.id ? 'true' : undefined}
              onClick={() => selectTicket(ticket.id)}
            >
              <span className="officer-avatar">{ticket.name.split(' ').map((part) => part[0])}</span>
              <span className="inbox-summary">
                <span>{ticket.name} <time>{ticket.time}</time></span>
                <strong>{ticket.subject}</strong>
                <small>{ticketStatus(threads[ticket.id]) === 'In progress' ? ticket.summary : ticketStatus(threads[ticket.id])}</small>
              </span>
            </button>
          ))}
        </div>
      </section>

      {selected ? (
        <>
          <div className="inbox-thread" ref={conversation}>
            {error && <p className="ticket-error" role="alert">{error}</p>}
            <Conversation
              key={selected.id}
              ticket={selected}
              thread={thread}
              templates={templates}
              onDraft={(draft) => onUpdate(selected.id, { ...thread, draft })}
              onAction={perform}
              onOpen={openDrawer}
            />
          </div>
          <TicketDetails
            ticket={selected}
            thread={thread}
            onTriage={() => onTriage(selected)}
            onOpen={openDrawer}
            events={events}
          />
          {drawer?.type === 'history' && (
            <ActivityDrawer {...drawerProps} ticket={selected} events={events} />
          )}
          {drawer?.type === 'refer' && (
            <ReferralDrawer {...drawerProps} ticket={selected} referral={thread.referral} onSubmit={submitReferral} />
          )}
          {drawer?.type === 'resolve' && (
            <ResolutionDrawer {...drawerProps} ticket={selected}
              onResolve={(resolution) => perform({ type: 'resolve', resolution })} />
          )}
          {['start', 'request', 'resume', 'reopen'].includes(drawer?.type) && (
            <WorkDrawer {...drawerProps} type={drawer.type} ticket={selected} thread={thread} onAction={perform} />
          )}
        </>
      ) : (
        <section className="inbox-empty" role="status">
          <h2>No matching tickets</h2>
          <button onClick={() => { setSearch(''); setFilter('All'); }}>Show all assigned tickets</button>
        </section>
      )}
    </main>
  );
}

function TicketDetails({ ticket, thread, onOpen, onTriage, events }) {
  const status = ticketStatus(thread);
  let timer = ticket.minutesLeft < 0 ? formatTime(ticket.minutesLeft) : `Due in ${formatTime(ticket.minutesLeft)}`;
  if (isPaused(thread)) timer = 'Paused';
  if (status === 'Resolved' || status === 'Closed') timer = 'Completed';

  return (
    <aside className="inbox-details">
      <header>
        <h2>Ticket details</h2>
        {canTriage(ticket, thread, currentOfficer) && (
          <button className="edit-assignment" onClick={onTriage} aria-haspopup="dialog">Edit assignment</button>
        )}
      </header>
      <dl>
        <dt>Assigned to</dt><dd>{currentOfficer.name}</dd>
        <dt>Category</dt><dd>{ticket.category}</dd>
        <dt>Priority</dt><dd>{ticket.priority}</dd>
        <dt>First reply</dt><dd>{ticket.firstReply ?? thread.firstReplyAt ?? 'Pending'}</dd>
        <dt>Resolution</dt><dd>{timer}</dd>
      </dl>
      <h2>Linked records</h2>
      {ticket.records.map(({ title, detail }) => (
        <div className="inbox-record" key={title}>
          {title.startsWith('Case') ? <ShieldCheck size={21} /> : <FileText size={21} />}
          <div><strong>{title}</strong><small>{detail}</small></div>
        </div>
      ))}
      <section className="ticket-activity" aria-label="Activity">
        <header>
          <h2>Activity</h2>
          <button className="edit-assignment" onClick={() => onOpen('history')} aria-haspopup="dialog">View all</button>
        </header>
        {events.slice(-2).map((event, index) => <p key={index}><time>{event.time}</time> · {event.title}</p>)}
      </section>
      {status === 'In progress' && (
        <div className="inbox-actions">
          <button onClick={() => onOpen('refer')} aria-haspopup="dialog">Refer to Administration</button>
          <button onClick={() => onOpen('resolve')} aria-haspopup="dialog">Resolve ticket</button>
        </div>
      )}
    </aside>
  );
}

export default Inbox;
