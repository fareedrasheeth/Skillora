import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import SupportLayout from '../components/SupportLayout';
import { sampleTickets } from '../sampleTickets';
import './TicketQueue.css';

const pageSize = 7;
const emptyFilters = { search: '', priority: '', due: '', assignment: '' };

function formatTime(minutes) {
  if (minutes < 0) return `Overdue ${-minutes}m`;
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

function TicketQueue() {
  const searchInput = useRef(null);
  const [filters, setFilters] = useState(emptyFilters);
  const [showFilters, setShowFilters] = useState(true);
  const [page, setPage] = useState(1);

  function updateFilters(changes) {
    setFilters({ ...filters, ...changes });
    setPage(1);
  }

  const query = filters.search.trim().toLowerCase();
  const results = sampleTickets.filter((ticket) => {
    const summary = `${ticket.id} ${ticket.category} ${ticket.reference}`;
    if (!summary.toLowerCase().includes(query)) return false;
    if (filters.priority && ticket.priority !== filters.priority) return false;
    if (filters.assignment && ticket.assignment !== filters.assignment) return false;
    if (filters.due === 'overdue') return ticket.minutesLeft < 0;
    if (filters.due === 'soon') return ticket.minutesLeft >= 0 && ticket.minutesLeft <= 60;
    if (filters.due === 'later') return ticket.minutesLeft > 60;
    return true;
  });

  const start = (page - 1) * pageSize;
  const tickets = results.slice(start, start + pageSize);
  const title = filters.assignment === 'You' ? 'Assigned to me' : 'All tickets';
  const filterCount = [filters.priority, filters.due, filters.assignment].filter(Boolean).length;

  return (
    <SupportLayout
      title={title}
      searchInput={searchInput}
      onNavigate={{
        'All tickets': () => updateFilters(emptyFilters),
        'Assigned to me': () => updateFilters({ ...emptyFilters, assignment: 'You' }),
      }}
    >
      <main className="ticket-queue">
        <div className="queue-header">
          <div>
            <h1>{title}</h1>
            <p>Only permitted summaries appear here. Claim an open ticket to read its conversation.</p>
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
          <div id="queue-filters" hidden={!showFilters}>
            <select aria-label="Priority" value={filters.priority}
              onChange={(event) => updateFilters({ priority: event.target.value })}>
              <option value="">Priority</option>
              <option>Urgent</option>
              <option>High</option>
              <option>Medium</option>
              <option>Low</option>
            </select>
            <select aria-label="Due time" value={filters.due}
              onChange={(event) => updateFilters({ due: event.target.value })}>
              <option value="">Due time</option>
              <option value="overdue">Overdue</option>
              <option value="soon">Within 1 hour</option>
              <option value="later">Over 1 hour</option>
            </select>
            <select aria-label="Assignment" value={filters.assignment}
              onChange={(event) => updateFilters({ assignment: event.target.value })}>
              <option value="">Assignment</option>
              <option>Unassigned</option>
              <option>You</option>
              <option>Queue B</option>
            </select>
          </div>
          <button title="Reset filters" aria-label="Reset filters" onClick={() => updateFilters(emptyFilters)}>
            <RotateCcw size={18} />
          </button>
        </div>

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
                    <th scope="row">{ticket.id}</th>
                    <td><strong>{ticket.category}</strong><small>{ticket.reference}</small></td>
                    <td><span className="priority" data-priority={ticket.priority}>{ticket.priority}</span></td>
                    <td className="ticket-assignment">{ticket.assignment}</td>
                    <td className="ticket-time">{formatTime(ticket.minutesLeft)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {results.length === 0 && (
            <p className="queue-empty">No tickets match your search or filters.</p>
          )}
          <footer className="queue-pages">
            <span role="status">{tickets.length} {tickets.length === 1 ? 'record' : 'records'} shown</span>
            {results.length > 0 && (
              <>
                <button disabled={page === 1} aria-label="Previous page" onClick={() => setPage(page - 1)}>
                  <ChevronLeft size={18} />
                </button>
                <strong>{start + 1}–{start + tickets.length} of {results.length}</strong>
                <button disabled={start + pageSize >= results.length} aria-label="Next page" onClick={() => setPage(page + 1)}>
                  <ChevronRight size={18} />
                </button>
              </>
            )}
          </footer>
        </section>
      </main>
    </SupportLayout>
  );
}

export default TicketQueue;
