import { useState } from 'react';
import { ChevronDown, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import QueuePagination from '../components/QueuePagination';
import { currentOfficer, formatTime, otherOfficers, priorities } from '../sampleTickets';
import { canTriage } from '../ticketTriage';
import { isPaused } from '../ticketLifecycle';
import './TicketQueue.css';

const pageSize = 7;
const emptyFilters = { search: '', priority: '', due: '', assignment: '' };

function TicketQueue({ title, searchInput, onOpen, threads, initialFilters, queue, onTriage, notice }) {
  const assignedOnly = title === 'Assigned to me';
  const [filters, setFilters] = useState({ ...emptyFilters, ...initialFilters });
  const [showFilters, setShowFilters] = useState(true);
  const [page, setPage] = useState(1);

  function timeRemaining(ticket) {
    const thread = threads[ticket.id];
    if (thread?.waitingFor) return 'Waiting for user';
    if (thread?.referral) return 'Paused';
    if (thread?.resolution) return thread.resolution.status;
    return formatTime(ticket.minutesLeft);
  }

  function updateFilters(changes) {
    setFilters({ ...filters, ...changes });
    setPage(1);
  }

  const query = filters.search.trim().toLowerCase();
  const results = queue.filter((ticket) => {
    const summary = `${ticket.id} ${ticket.category} ${ticket.reference}`;
    if (!summary.toLowerCase().includes(query)) return false;
    if (filters.priority && ticket.priority !== filters.priority) return false;
    if (assignedOnly && ticket.assignment !== 'You') return false;
    if (filters.assignment && ticket.assignment !== filters.assignment) return false;
    const thread = threads[ticket.id];
    const status = thread?.resolution?.status;
    if (filters.due && (isPaused(thread) || status === 'Resolved' || status === 'Closed')) return false;
    if (filters.due === 'overdue') return ticket.minutesLeft < 0;
    if (filters.due === 'soon') return ticket.minutesLeft >= 0 && ticket.minutesLeft <= 60;
    if (filters.due === 'later') return ticket.minutesLeft > 60;
    return true;
  });

  const currentPage = Math.min(page, Math.ceil(results.length / pageSize) || 1);
  const start = (currentPage - 1) * pageSize;
  const tickets = results.slice(start, start + pageSize);
  const filterCount = [filters.priority, filters.due, filters.assignment].filter(Boolean).length;

  return (
    <main className="ticket-queue">
      <div className="queue-header">
        <div>
          <h1>{title}</h1>
          <p>{assignedOnly
            ? 'Select a ticket ID to open the conversation or edit its assignment below.'
            : 'Claim an open ticket to read its conversation. Select an assignment to update triage.'}</p>
        </div>
        <button
          aria-expanded={showFilters}
          aria-controls="queue-filters"
          onClick={() => setShowFilters(!showFilters)}
        >
          <SlidersHorizontal size={18} /> Queue filters
          {!showFilters && filterCount > 0 && ` (${filterCount})`}
        </button>
      </div>

      <div className="queue-controls">
        <label className="queue-search">
          <Search size={20} />
          <input
            ref={searchInput}
            type="search"
            aria-label="Search by reference or category"
            placeholder="Reference or category"
            value={filters.search}
            onChange={(event) => updateFilters({ search: event.target.value })}
          />
        </label>
        <div className="queue-filters" id="queue-filters" hidden={!showFilters}>
          <select aria-label="Priority" value={filters.priority}
            onChange={(event) => updateFilters({ priority: event.target.value })}>
            <option value="">Priority</option>
            {priorities.map((priority) => <option key={priority}>{priority}</option>)}
          </select>
          <select aria-label="Due time" value={filters.due}
            onChange={(event) => updateFilters({ due: event.target.value })}>
            <option value="">Due time</option>
            <option value="overdue">Overdue</option>
            <option value="soon">Within 1 hour</option>
            <option value="later">Over 1 hour</option>
          </select>
          <select aria-label="Assignment" disabled={assignedOnly} value={assignedOnly ? 'You' : filters.assignment}
            onChange={(event) => updateFilters({ assignment: event.target.value })}>
            <option value="">Assignment</option>
            <option>Unassigned</option>
            <option>You</option>
            {otherOfficers.map((name) => <option key={name}>{name}</option>)}
            <option>Queue B</option>
          </select>
        </div>
        <button title="Reset filters" aria-label="Reset filters" onClick={() => updateFilters(emptyFilters)}>
          <RotateCcw size={18} />
        </button>
      </div>

      {notice && <p role="status" className="triage-result">{notice}</p>}
      <section className="ticket-table-container" aria-label="Ticket results">
        <div className="ticket-table-scroll">
          <table className="ticket-table" aria-label={title}>
            <thead>
              <tr>
                <th>Ticket</th>
                <th>Category</th>
                <th>Priority</th>
                <th>Assignment</th>
                <th>Time remaining</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((ticket) => (
                <tr key={ticket.id}>
                  <th scope="row">
                    {ticket.assignment === 'You' ? (
                      <button className="ticket-link" onClick={() => onOpen(ticket.id)}>
                        {ticket.id}
                      </button>
                    ) : ticket.id}
                  </th>
                  <td><strong>{ticket.category}</strong><small>{ticket.reference}</small></td>
                  <td><span className="priority" data-priority={ticket.priority}>{ticket.priority}</span></td>
                  <td className="ticket-assignment">
                    {canTriage(ticket, threads[ticket.id], currentOfficer) ? (
                      <button
                        className="triage-trigger"
                        aria-label={ticket.assignment === 'Unassigned'
                          ? `Claim or assign ${ticket.id}`
                          : `Edit assignment for ${ticket.id}, assigned to ${ticket.assignment}`}
                        aria-haspopup="dialog"
                        onClick={() => onTriage(ticket)}
                      >
                        {ticket.assignment === 'Unassigned' ? 'Claim' : ticket.assignment}
                        <ChevronDown size={16} />
                      </button>
                    ) : ticket.assignment}
                  </td>
                  <td className="ticket-time">{timeRemaining(ticket)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {results.length === 0 && (
          <p className="queue-empty">No tickets match your search or filters.</p>
        )}
        <QueuePagination page={currentPage} pageSize={pageSize} total={results.length} onChange={setPage} />
      </section>
    </main>
  );
}

export default TicketQueue;
