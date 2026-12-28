import * as React from 'react';
import { useMemo, useRef, useState } from 'react';
import { BookOpen, ChartNoAxesCombined, Headphones, Inbox, LayoutDashboard, ListChecks, MessageSquareText,
  RefreshCw, RotateCcw, Search, UserRoundCheck } from 'lucide-react';
import { ticketApi } from '@skillora/shared/api/support';
import { finished, label, nextDeadline, priorities, statuses } from '@skillora/shared/contracts/support';
import { ticketHooks } from '@skillora/shared/hooks/support';
import SupportLayout from './components/SupportLayout';
import QueuePagination from './components/QueuePagination';
import TicketEditor from './components/TicketEditor';
import TicketDetails from './pages/TicketDetails';
import TicketConversation from './components/TicketConversation';
import HelpWorkspace from './components/HelpWorkspace';
import TicketRating from './components/TicketRating';
import './pages/TicketQueue.css';
import './TicketWorkspace.css';

const Reporting = React.lazy(() => import('./pages/Reporting'));
const { useTickets, useNotifications, useResource } = ticketHooks(React);
const pageSize = 7;
const help = { label: 'Help centre', icon: BookOpen, content: 'articles' };
const officerPages = [
  { label: 'Inbox', icon: Inbox, scope: 'assigned' },
  { label: 'All tickets', icon: ListChecks, scope: 'queue' },
  { label: 'Assigned to me', icon: UserRoundCheck, scope: 'assigned' },
  help,
  { label: 'Templates', icon: MessageSquareText, content: 'templates' },
];
const requesterPages = [{ label: 'My tickets', icon: Headphones, scope: 'mine' }, help];
const reportingPages = [
  { label: 'Dashboard', icon: LayoutDashboard, content: 'dashboard', reporting: true },
  { label: 'Reports', icon: ChartNoAxesCombined, content: 'analytics', reporting: true },
];

function QueueDeadline({ ticket }) {
  const { state, target, due } = nextDeadline(ticket);
  return (
    <td className="queue-deadline">
      <span data-deadline={state}>{state}</span>
      {due && <small>{target}<br /><time dateTime={due}>
        {new Date(due).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
      </time></small>}
    </td>
  );
}

export default function TicketWorkspace({ session, onSignOut }) {
  const { accountId, companyId, officer, getAccessToken } = session;
  const api = useMemo(() => ticketApi({
    baseUrl: import.meta.env.VITE_API_BASE_URL || '/api/v1', getAccessToken,
  }), [getAccessToken]);
  const [accessRevision, setAccessRevision] = useState(0);
  const grants = useResource(api, officer ? 'reportingCategories' : null, null, accessRevision);
  const navigation = !officer ? requesterPages : grants.data?.length ? [...officerPages, ...reportingPages] : officerPages;
  const [page, setPage] = useState(officer ? officerPages[1] : requesterPages[0]);
  const [filters, setFilters] = useState({ page: 0 });
  const [ticketId, setTicketId] = useState(null);
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState('');
  const search = useRef(null);
  const query = page.content ? null : { ...filters, scope: page.scope, size: pageSize };
  const { list, detail, categories, save, saving, submit, refresh } = useTickets(api, query, ticketId);
  const current = ticketId ? detail : list;
  const alerts = useNotifications(api);
  // Time alone can move a ticket into the upcoming or overdue group.
  React.useEffect(() => {
    if (!officer || page.content || editing || saving) return;
    const refreshVisible = () => {
      if (!document.hidden) refresh();
    };
    const timer = setInterval(refreshVisible, 60000);
    document.addEventListener('visibilitychange', refreshVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshVisible);
    };
  }, [officer, page, editing, saving, refresh]);
  const options = categories.data ?? [];
  const categoryName = id => options.find(category => category.id === id)?.name ?? id;
  const workspace = {
    name: 'Support', navigation, user: session.name || 'Signed in',
    role: officer ? 'Officer' : companyId ? 'Company' : 'Requester',
    initials: officer ? 'SO' : 'ME',
  };

  function navigate(next) {
    setPage(next);
    setFilters(next.label === 'Inbox' ? { page: 0, status: 'IN_PROGRESS' } : { page: 0 });
    setNotice('');
    setTicketId(null);
    refresh();
  }

  function filter(change) {
    setFilters({ ...filters, ...change, page: 0 });
    setNotice('');
  }

  function open(id) {
    if (page.content) navigate(officer ? officerPages[2] : requesterPages[0]);
    setTicketId(id);
    setNotice('');
    refresh();
  }

  function saveEdit(operation, showError) {
    save(operation, result => {
      setEditing(null);
      // The drawer can switch between assignment and triage. Follow the server's resulting owner.
      if (editing.type === 'create' ||
          (editing.ticket.assigneeId !== accountId && result.assigneeId === accountId)) {
        setTicketId(result.id);
        setFilters({ page: 0 });
      } else if (officer && result.assigneeId !== accountId) {
        setTicketId(null);
      }
      setNotice('Ticket saved.');
    }, (error, refreshed) => {
      if (!refreshed) return showError(error.message);
      setEditing(null);
      setNotice(error.message);
    });
  }

  if (current.error?.status === 401 || categories.error?.status === 401) {
    return (
      <main className="ticket-connect">
        <h1>Sign in to support</h1>
        <p role="alert">Your session is invalid or has expired.</p>
        <button onClick={onSignOut}>Return to sign in</button>
      </main>
    );
  }

  return (
    <SupportLayout
      workspace={workspace} title={page.label} notifications={alerts.items} onSignOut={onSignOut}
      alerts={alerts} onMarkRead={alerts.markRead} onOpenTicket={open}
      onNavigate={Object.fromEntries(navigation.map(item => [item.label, () => navigate(item)]))}
      searchLabel={'Search ' + (page.reporting ? 'tickets' : page.content || 'tickets')} onSearch={() => {
        if (page.reporting) navigate(officerPages[1]);
        else if (ticketId) open(null);
        requestAnimationFrame(() => search.current?.focus());
      }}
    >
      {page.reporting ? (
        <React.Suspense fallback={<p role="status">Loading reports…</p>}>
          {grants.data ? <Reporting key={page.content} api={api} page={page} categories={grants.data}
            onQueue={() => navigate(officerPages[1])} onCheckAccess={() => setAccessRevision(value => value + 1)} />
            : <main className="ticket-queue"><p role="alert">Reporting unavailable. {grants.error?.message}</p>
              <button onClick={() => navigate(officerPages[1])}>Return to ticket queue</button></main>}
        </React.Suspense>
      ) : page.content ? <HelpWorkspace key={page.content} page={page} api={api} officer={officer}
        ticketCategories={categories} search={search} /> : (
      <main className="ticket-queue connected-tickets">
        <header className="queue-header">
          <div>
            <h1>{ticketId ? 'Ticket details' : page.label}</h1>
            <p>{ticketId || (officer ? 'Open your assigned tickets or select an assignment to manage it.' :
              'View your support requests and their latest status.')}</p>
          </div>
          {ticketId ? <button onClick={() => open(null)}>Back to {page.label}</button> :
            !officer && <button onClick={() => setEditing({ type: 'create' })}>New ticket</button>}
        </header>
        {!ticketId && (
          <div className="queue-controls">
            <label className="queue-search">
              <Search size={20} />
              <input ref={search} type="search" placeholder={officer ? 'Ticket ID or category' : 'Subject'}
                aria-label="Search tickets" value={filters.q ?? ''} onChange={event => filter({ q: event.target.value })} />
            </label>
            <div className="queue-filters">
              {Object.entries({ priority: priorities, status: statuses }).map(([key, values]) => (
                <select key={key} aria-label={label(key)} value={filters[key] ?? ''}
                  onChange={event => filter({ [key]: event.target.value })}>
                  <option value="">{label(key)}</option>
                  {values.map(value => <option key={value} value={value}>{label(value)}</option>)}
                </select>
              ))}
              <select aria-label="Category" value={filters.categoryId ?? ''}
                onChange={event => filter({ categoryId: event.target.value })}>
                <option value="">Category</option>
                {options.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
              {page.scope === 'queue' && (
                <select aria-label="Assignment" value={filters.assignment ?? ''}
                  onChange={event => filter({ assignment: event.target.value })}>
                  <option value="">Assignment</option>
                  <option value="me">You</option>
                  <option value="assigned">Assigned</option>
                  <option value="unassigned">Unassigned</option>
                </select>
              )}
            </div>
            <button aria-label="Reset filters" onClick={() => { setFilters({ page: 0 }); setNotice(''); }}>
              <RotateCcw size={18} />
            </button>
          </div>
        )}
        <div className="ticket-refresh">
          <span role="status">{current.loading ? 'Loading tickets…' : notice}</span>
          <button onClick={() => { setNotice(''); setAccessRevision(value => value + 1); refresh(); }}
            disabled={current.loading || saving}>
            <RefreshCw size={16} /> Refresh
          </button>
        </div>
        {categories.error && <p role="alert">Categories unavailable. {categories.error.message}</p>}
        {grants.error && grants.error.status !== 403 && <p role="alert">Reporting unavailable. {grants.error.message}</p>}
        {current.error && <p role="alert">{current.error.message}</p>}
        {alerts.error && <p role="alert">Notifications unavailable. {alerts.error}</p>}
        {detail.data && <TicketDetails key={ticketId} ticket={detail.data} officer={officer} accountId={accountId}
          api={api} refresh={refresh}
          categoryName={categoryName} onEdit={setEditing}>
          <TicketConversation key={ticketId} api={api} ticket={detail.data} accountId={accountId}
            officer={officer} refresh={refresh} />
          {!officer && finished(detail.data) && <TicketRating key={'rating-' + ticketId}
            ticket={detail.data} api={api} save={save} saving={saving} />}
        </TicketDetails>}
        {list.data && (
          <section className="ticket-table-container" aria-label="Ticket results">
            <div className="ticket-table-scroll">
              <table className="ticket-table">
                <thead><tr>
                  <th>Ticket</th><th>Category</th><th>Priority</th><th>Status</th>
                  {officer && <><th>Next deadline</th><th>Assignment</th></>}
                </tr></thead>
                <tbody>
                  {list.data.items.map(ticket => {
                    const mine = ticket.assigneeId === accountId || page.scope === 'assigned';
                    const assignment = mine ? 'You' : ticket.assigneeId || 'Unassigned';
                    return (
                      <tr key={ticket.id}>
                        <th scope="row">
                          {!officer || mine ?
                            <button className="ticket-link" onClick={() => open(ticket.id)}>{ticket.subject || ticket.id}</button>
                            : ticket.id}
                          {ticket.subject && <small>{ticket.id}</small>}
                        </th>
                        <td>{ticket.categoryName || categoryName(ticket.categoryId)}</td>
                        <td><span className="priority" data-priority={label(ticket.priority)}>{label(ticket.priority)}</span></td>
                        <td>{label(ticket.status)}</td>
                        {officer && <QueueDeadline ticket={ticket} />}
                        {officer && (
                          <td className="ticket-assignment">
                            {finished(ticket) ? assignment : (
                              <button className="triage-trigger" onClick={() => setEditing({ type: 'assign', ticket })}>
                                {ticket.assigneeId ? assignment : 'Claim'}
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {list.data.items.length ? (
              <QueuePagination page={filters.page + 1} pageSize={pageSize} total={list.data.totalItems}
                onChange={number => setFilters({ ...filters, page: number - 1 })} />
            ) : (
              <p className="queue-empty">
                {filters.page > 0
                  ? <button onClick={() => filter({})}>This page is empty. Return to the first page</button>
                  : 'No matching tickets.'}
              </p>
            )}
          </section>
        )}
        {editing && <TicketEditor {...editing} api={api} submit={submit} categories={options}
          companyId={companyId} accountId={accountId} saving={saving} onSave={saveEdit}
          onClose={() => setEditing(null)} />}
      </main>)}
    </SupportLayout>
  );
}
