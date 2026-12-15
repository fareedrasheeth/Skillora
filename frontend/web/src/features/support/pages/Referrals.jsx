import { useState } from 'react';
import { ChevronRight, Search } from 'lucide-react';
import QueuePagination from '../components/QueuePagination';
import { assignedTickets } from '../sampleConversations';
import { sampleReferrals } from '../sampleReferrals';
import { formatTime } from '../sampleTickets';
import './TicketQueue.css';
import './Referrals.css';

const pageSize = 5;

// Completed reviews still count toward turnaround after the officer resumes work.
const durations = sampleReferrals
  .map((referral) => referral.turnaroundMinutes)
  .filter(Number.isFinite)
  .sort((a, b) => a - b);
const middle = Math.floor(durations.length / 2);
const median = durations.length % 2
  ? durations[middle]
  : (durations[middle - 1] + durations[middle]) / 2;

function MetricBars() {
  return (
    <svg className="metric-bars" width="86" height="36" strokeWidth="6" strokeLinecap="round" aria-hidden="true">
      <path stroke="var(--color-border)" d="M3 32v-3 M13 32v-10 M23 32v-8 M33 32v-20 M43 32v-12 M53 32v-17" />
      <path stroke="var(--accent)" d="M63 32v-24 M73 32v-18 M83 32v-28" />
    </svg>
  );
}

function Referrals({ searchInput, threads, onOpen }) {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(null);

  const referrals = assignedTickets
    .map((ticket) => threads[ticket.id]?.referral)
    .filter(Boolean)
    .sort((a, b) => (b.submittedAt ?? 0) - (a.submittedAt ?? 0));

  const sentToday = referrals.filter((item) => item.sentToday).length;
  const metrics = [
    { status: 'Intake', label: 'Awaiting intake', hint: `${sentToday} sent today` },
    { status: 'Linked', label: 'Linked', hint: 'With Administration' },
    { status: 'Returned', label: 'Returned', hint: 'Ready to resume' },
  ];

  const query = search.trim().toLowerCase();
  const results = referrals.filter((item) => {
    if (status && item.status !== status) return false;
    const text = [item.id, item.type, item.ticketId, item.reference, item.status].join(' ');
    return text.toLowerCase().includes(query);
  });

  const start = (page - 1) * pageSize;
  const rows = results.slice(start, start + pageSize);
  const selected = rows.find((item) => item.id === selectedId) ?? rows[0];

  function resetFilters() {
    setSearch('');
    setStatus('');
    setPage(1);
  }

  return (
    <main className="ticket-queue referrals">
      <div className="queue-header">
        <div>
          <h1>Referrals</h1>
          <p>Only approved summaries are shown. Resume work on returned referrals.</p>
        </div>
        <label className="queue-search">
          <Search size={18} />
          <input
            type="search"
            ref={searchInput}
            aria-label="Search referrals"
            placeholder="Search referrals"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </label>
        <button disabled={!selected} onClick={() => onOpen(selected.ticketId)}>
          Open linked ticket
        </button>
      </div>

      <section className="referral-metrics" aria-label="Filter referrals by status">
        {metrics.map((metric) => (
          <button
            key={metric.status}
            data-status={metric.status}
            aria-pressed={status === metric.status}
            onClick={() => {
              setStatus(status === metric.status ? '' : metric.status);
              setPage(1);
            }}
          >
            <span>{metric.label}</span>
            <strong>{referrals.filter((item) => item.status === metric.status).length}</strong>
            <small>{metric.hint}</small>
            <MetricBars />
          </button>
        ))}
        <div>
          <span>Median turnaround</span>
          <strong>{durations.length ? formatTime(Math.round(median)) : '—'}</strong>
          <small>Last 7 days</small>
          <MetricBars />
        </div>
      </section>

      <section className="ticket-table-container" aria-label="Referral results">
        <div className="ticket-table-scroll">
          <table className="ticket-table" aria-label="Referrals">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Issue</th>
                <th>Ticket</th>
                <th>Status</th>
                <th>Last update</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((item) => (
                <tr key={item.id} className={selected.id === item.id ? 'selected-referral' : ''}>
                  <th scope="row">
                    <label>
                      <input
                        type="radio"
                        name="selected-referral"
                        checked={selected.id === item.id}
                        onChange={() => setSelectedId(item.id)}
                      />
                      {item.id}
                    </label>
                  </th>
                  <td>{item.type}</td>
                  <td>
                    <button className="ticket-link" onClick={() => onOpen(item.ticketId)}>{item.ticketId}</button>
                  </td>
                  <td><span className="referral-badge" data-status={item.status}>{item.status}</span></td>
                  <td>
                    <button className="referral-open" aria-label={`Open ticket for ${item.id}`} onClick={() => onOpen(item.ticketId)}>
                      {item.updated} <ChevronRight size={17} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!rows.length && (
          <div className="queue-empty">
            <p>No referrals match your filters.</p>
            <button onClick={resetFilters}>Clear filters</button>
          </div>
        )}
        <QueuePagination page={page} pageSize={pageSize} total={results.length} onChange={setPage} />
      </section>
    </main>
  );
}

export default Referrals;
