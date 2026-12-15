import { useRef, useState } from 'react';
import { FileText, Search, ShieldCheck } from 'lucide-react';
import Conversation from '../components/Conversation';
import ReferralDrawer from '../components/ReferralDrawer';
import ResolutionDrawer from '../components/ResolutionDrawer';
import { currentOfficer, formatTime } from '../sampleTickets';
import { canTriage } from '../ticketTriage';
import './Inbox.css';

function Inbox({ searchInput, ticketId, assignedTickets, onSelect, threads, templates, onUpdate, onTriage }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const conversation = useRef(null);
  const referralDialog = useRef(null);
  const resolutionDialog = useRef(null);
  const activity = useRef(null);

  const active = assignedTickets.filter((ticket) => {
    const status = threads[ticket.id]?.resolution?.status;
    return status !== 'Resolved' && status !== 'Closed';
  });
  const groups = {
    All: assignedTickets,
    Unread: assignedTickets.filter((ticket) => !ticket.reply && !threads[ticket.id]?.read),
    Due: active.filter((ticket) => !threads[ticket.id]?.referral && ticket.minutesLeft <= 60),
  };

  const tickets = groups[filter].filter((ticket) => {
    const text = [ticket.id, ticket.name, ticket.subject, ticket.summary].join(' ');
    return text.toLowerCase().includes(search.trim().toLowerCase());
  });
  const selected = tickets.find((ticket) => ticket.id === ticketId) ?? tickets[0];
  const thread = threads[selected?.id] ?? {};

  function startWork() {
    onUpdate(selected.id, {
      ...thread,
      awaitingStart: false,
      read: true,
      history: [...(thread.history ?? []), 'Started work'],
    });
    onSelect(selected.id);
    setFilter('All');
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
    onUpdate(selected.id, { ...thread, read: true, referral });
    onSelect(selected.id);
    setFilter('All');
  }

  function showReferral() {
    referralDialog.current.showModal();
  }

  function resumeReferral() {
    const { referral, history = [] } = thread;
    if (referral?.status !== 'Returned') return;
    onUpdate(selected.id, {
      ...thread,
      referral: null,
      history: [...history, `${referral.id} · Resumed work. ${referral.summary}`],
    });
    onSelect(selected.id);
  }

  function updateResolution(resolution, event) {
    const history = [...(thread.history ?? []), event];
    onUpdate(selected.id, { ...thread, resolution, history, read: true });
    onSelect(selected.id);
    setFilter('All');
  }

  function resolveTicket(details) {
    if (selected.pendingReview || thread.referral || thread.resolution) return;
    updateResolution(
      { ...details, status: 'Resolved' },
      `Resolved · ${details.type} · ${details.followUp} — ${details.summary}`
    );
  }

  function selectTicket(id) {
    onSelect(id);
    if (filter !== 'Unread') onUpdate(id, { ...threads[id], read: true });
    if (window.innerWidth < 760) conversation.current.scrollIntoView();
  }

  function sendReply(reply) {
    const id = selected.id;
    const replies = threads[id]?.replies ?? [];
    onUpdate(id, { ...thread, draft: '', read: true, replies: [...replies, reply] });
    // Keep the conversation open when the reply removes it from Unread.
    onSelect(id);
    if (filter === 'Unread') setFilter('All');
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
                <small>{threads[ticket.id]?.resolution?.status ?? ticket.summary}</small>
              </span>
            </button>
          ))}
        </div>
      </section>

      {selected ? (
        <>
          <div className="inbox-thread" ref={conversation}>
            <Conversation
              key={selected.id}
              ticket={selected}
              thread={thread}
              templates={templates}
              onStart={startWork}
              onDraft={(draft) => onUpdate(selected.id, { ...thread, draft })}
              onSend={sendReply}
              onViewReferral={showReferral}
              onResumeReferral={resumeReferral}
              onViewHistory={() => activity.current.focus()}
              onUpdateResolution={updateResolution}
            />
          </div>
          <TicketDetails
            ticket={selected}
            thread={thread}
            onTriage={() => onTriage(selected)}
            onRefer={showReferral}
            onResolve={() => resolutionDialog.current.showModal()}
            activityRef={activity}
          />
          {!thread.awaitingStart && !thread.resolution && (
            <ReferralDrawer
              key={`referral-${selected.id}`}
              dialogRef={referralDialog}
              ticket={selected}
              referral={thread.referral}
              onSubmit={submitReferral}
            />
          )}
          {!thread.awaitingStart && !thread.resolution && !thread.referral && (
            <ResolutionDrawer
              key={`resolution-${selected.id}`}
              dialogRef={resolutionDialog}
              ticket={selected}
              onResolve={resolveTicket}
            />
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

function TicketDetails({ ticket, thread, onRefer, onResolve, onTriage, activityRef }) {
  const { referral, resolution, history = [] } = thread;
  let timer = ticket.minutesLeft < 0 ? formatTime(ticket.minutesLeft) : `Due in ${formatTime(ticket.minutesLeft)}`;
  if (referral) timer = 'Paused';
  if (resolution && resolution.status !== 'Reopened') timer = 'Completed';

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
        <dt>First reply</dt><dd>{ticket.firstReply ?? 'Pending'}</dd>
        <dt>Resolution</dt><dd>{timer}</dd>
      </dl>
      <h2>Linked records</h2>
      {ticket.records.map(({ title, detail }) => (
        <div className="inbox-record" key={title}>
          {title.startsWith('Case') ? <ShieldCheck size={21} /> : <FileText size={21} />}
          <div><strong>{title}</strong><small>{detail}</small></div>
        </div>
      ))}
      <section className="ticket-activity" ref={activityRef} tabIndex={-1} aria-label="Activity">
        <h2>Activity</h2>
        {ticket.claimed && <p><time>{ticket.claimed}</time> You claimed this ticket</p>}
        {ticket.repliedAt && <p><time>{ticket.repliedAt}</time> Replied to {ticket.name}</p>}
        {referral && <p>{referral.id} · Referred to Administration</p>}
        {history.map((entry, index) => <p key={index}>{entry}</p>)}
      </section>
      {!thread.awaitingStart && !referral && !resolution && (
        <div className="inbox-actions">
          <button onClick={onRefer} aria-haspopup="dialog">Refer to Administration</button>
          <button onClick={onResolve} aria-haspopup="dialog">Resolve ticket</button>
        </div>
      )}
    </aside>
  );
}

export default Inbox;
