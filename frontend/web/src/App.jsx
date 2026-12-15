import { useEffect, useRef, useState } from 'react';
import SupportLayout from './features/support/components/SupportLayout.jsx';
import TriageDrawer from './features/support/components/TriageDrawer.jsx';
import Feedback from './features/support/pages/Feedback.jsx';
import HelpCentre from './features/support/pages/HelpCentre.jsx';
import Inbox from './features/support/pages/Inbox.jsx';
import Referrals from './features/support/pages/Referrals.jsx';
import ReplyTemplates from './features/support/pages/ReplyTemplates.jsx';
import Reports from './features/support/pages/Reports.jsx';
import TicketQueue from './features/support/pages/TicketQueue.jsx';
import { sampleReferrals } from './features/support/sampleReferrals.js';
import { sampleArticles } from './features/support/sampleArticles.js';
import { sampleTemplates } from './features/support/sampleTemplates.js';
import { sampleNotifications } from './features/support/sampleNotifications.js';
import { currentOfficer, sampleTickets } from './features/support/sampleTickets.js';
import { getAssignedTickets } from './features/support/sampleConversations.js';
import { applyTriage } from './features/support/ticketTriage.js';

const initialThreads = Object.fromEntries(
  sampleReferrals.map((referral) => [referral.ticketId, { read: true, referral }])
);

function App() {
  const [signedOut, setSignedOut] = useState(false);

  if (signedOut) {
    return (
      <main className="support-signed-out">
        <h1>Signed out of Skillora Support</h1>
        <button onClick={() => setSignedOut(false)}>Start a new demo session</button>
      </main>
    );
  }

  return <SupportWorkspace onSignOut={() => setSignedOut(true)} />;
}

function SupportWorkspace({ onSignOut }) {
  const searchInput = useRef(null);
  const [page, setPage] = useState('All tickets');
  const [ticketId, setTicketId] = useState(null);
  const [inboxKey, setInboxKey] = useState(0);
  const [threads, setThreads] = useState(initialThreads);
  const [notifications, setNotifications] = useState(sampleNotifications);
  const [articles, setArticles] = useState(sampleArticles);
  const [templates, setTemplates] = useState(sampleTemplates);
  const [queueFilters, setQueueFilters] = useState({});
  const [queueKey, setQueueKey] = useState(0);
  const [editingContent, setEditingContent] = useState(null);
  const [reportDays, setReportDays] = useState(14);
  const [editing, setEditing] = useState(null);
  const [queueNotice, setQueueNotice] = useState('');

  const tickets = sampleTickets.map((ticket) => ({
    ...ticket,
    ...threads[ticket.id]?.triage,
    version: threads[ticket.id]?.version ?? 0,
  }));
  const assignedTickets = getAssignedTickets(tickets);
  const visibleNotifications = notifications.filter((item) =>
    assignedTickets.some((ticket) => ticket.id === item.ticketId)
  );

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);

  function openTicket(id) {
    if (!assignedTickets.some((ticket) => ticket.id === id)) return;
    // A link from the toolbar can target a ticket hidden by the current Inbox filters.
    setInboxKey((key) => key + 1);
    setTicketId(id);
    setThreads({ ...threads, [id]: { ...threads[id], read: true } });
    setPage('Inbox');
  }

  function markRead(items) {
    const ids = new Set(items.map((item) => item.id));
    setNotifications((previous) => previous.map((item) =>
      ids.has(item.id) ? { ...item, read: true } : item
    ));
  }

  function openQueue(filters) {
    setQueueNotice('');
    setQueueKey((key) => key + 1);
    setQueueFilters(filters);
    setPage('All tickets');
  }

  function openSearchResult({ page, item }) {
    if (page === 'Inbox') return openTicket(item.id);
    if (page === 'All tickets') return openQueue({ search: item.id });
    setPage(page);
    setEditingContent(item);
  }

  function saveTriage(changes) {
    const ticket = tickets.find((item) => item.id === editing.id);
    const { thread, message, error } = applyTriage(ticket, threads[ticket.id] ?? {}, changes, currentOfficer);
    if (error) return error;

    const takingOwnership = changes.assignment === 'You' && ticket.assignment !== 'You';
    if (takingOwnership) {
      const notification = {
        id: `${ticket.id}-assignment-${thread.version}`,
        ticketId: ticket.id,
        title: 'Ticket assigned to you',
        type: 'assignment',
        time: thread.history.at(-1).time,
      };
      setNotifications((previous) => [notification, ...previous]);
      setTicketId(ticket.id);
      setPage('Inbox');
    } else if (page === 'Inbox' && changes.assignment !== 'You') {
      setTicketId(null);
      openQueue({});
      setQueueNotice(message);
    } else if (page !== 'Inbox') {
      setQueueNotice(message);
    }
    setThreads({ ...threads, [ticket.id]: thread });
  }

  return (
    <SupportLayout
      title={page}
      onSignOut={onSignOut}
      searchData={{ tickets, assignedTickets, threads, articles, templates }}
      onSearchResult={openSearchResult}
      notifications={visibleNotifications}
      onMarkRead={markRead}
      onOpenTicket={openTicket}
      onNavigate={{
        Inbox: () => setPage('Inbox'),
        'All tickets': () => openQueue({}),
        'Assigned to me': () => { setQueueNotice(''); setPage('Assigned to me'); },
        Referrals: () => setPage('Referrals'),
        'Help centre': () => setPage('Help centre'),
        Templates: () => setPage('Templates'),
        Reports: () => setPage('Reports'),
        Feedback: () => setPage('Feedback'),
      }}
    >
      {page === 'Inbox' && (
        <Inbox
          key={inboxKey}
          searchInput={searchInput}
          assignedTickets={assignedTickets}
          onTriage={setEditing}
          ticketId={ticketId}
          onSelect={setTicketId}
          threads={threads}
          templates={templates.filter((template) => template.status === 'Active')}
          onUpdate={(id, thread) => setThreads({ ...threads, [id]: thread })}
        />
      )}
      {page === 'Referrals' && (
        <Referrals searchInput={searchInput} assignedTickets={assignedTickets} threads={threads} onOpen={openTicket} />
      )}
      {page === 'Help centre' && (
        <HelpCentre articles={articles} onChange={setArticles} editing={editingContent} onEdit={setEditingContent} />
      )}
      {page === 'Templates' && (
        <ReplyTemplates templates={templates} onChange={setTemplates} editing={editingContent} onEdit={setEditingContent} />
      )}
      {page === 'Reports' && (
        <Reports searchInput={searchInput} onOpenQueue={openQueue} days={reportDays} onPeriodChange={setReportDays} />
      )}
      {page === 'Feedback' && (
        <Feedback searchInput={searchInput} days={reportDays} onPeriodChange={setReportDays} />
      )}
      {(page === 'All tickets' || page === 'Assigned to me') && (
        <TicketQueue
          key={`${page}-${queueKey}`}
          queue={tickets}
          onTriage={setEditing}
          notice={queueNotice}
          initialFilters={page === 'All tickets' ? queueFilters : {}}
          searchInput={searchInput}
          title={page}
          onOpen={openTicket}
          threads={threads}
        />
      )}
      {editing && (
        <TriageDrawer ticket={editing} onSave={saveTriage} onClose={() => setEditing(null)} />
      )}
    </SupportLayout>
  );
}

export default App;
