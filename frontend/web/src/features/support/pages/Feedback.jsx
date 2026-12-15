import { useEffect, useRef, useState } from 'react';
import { ChevronRight, Search } from 'lucide-react';
import QueuePagination from '../components/QueuePagination';
import ReportPeriod from '../components/ReportPeriod';
import SupportMetrics from '../components/SupportMetrics';
import TicketDrawer from '../components/TicketDrawer';
import { sampleFeedback } from '../sampleFeedback';
import { sampleReports } from '../sampleReports';
import './TicketQueue.css';
import './Feedback.css';

const pageSize = 5;

function FeedbackDetails({ response, onClose }) {
  const dialog = useRef(null);

  useEffect(() => {
    dialog.current.showModal();
  }, []);

  return (
    <TicketDrawer
      dialogRef={dialog}
      title="Support feedback"
      context={`Ticket ${response.ticketId} · ${response.day} December 2026 · Colombo`}
      onClose={onClose}
    >
      <dl>
        <dt>Category</dt>
        <dd>{response.category}</dd>
        <dt>Support rating</dt>
        <dd>{response.rating} / 5</dd>
        <dt>Comment</dt>
        <dd>{response.comment ?? 'No comment provided'}</dd>
      </dl>
    </TicketDrawer>
  );
}

function Feedback({ searchInput, days, onPeriodChange }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const report = sampleReports[days];
  const responses = sampleFeedback.filter((item) => item.day >= report.firstDay);
  const groups = {
    all: responses,
    five: responses.filter((item) => item.rating === 5),
    low: responses.filter((item) => item.rating < 3),
    uploads: responses.filter((item) => item.comment?.toLowerCase().includes('upload')),
  };

  function changeFilter(status) {
    setFilter(status === filter ? 'all' : status);
    setPage(1);
  }

  const metrics = [
    { status: 'all', label: 'Support rating', value: report.satisfaction, hint: `${report.ratings} responses` },
    { status: 'five', label: '5 stars', value: groups.five.length, hint: `${Math.round(groups.five.length / report.ratings * 100)}% of responses` },
    { status: 'low', label: 'Below 3 stars', value: groups.low.length, hint: 'Follow up' },
    { status: 'uploads', label: 'Recurring issue', value: 'Uploads', hint: `${groups.uploads.length} reports` },
  ].map((metric) => ({
    ...metric,
    selected: filter === metric.status,
    onClick: () => changeFilter(metric.status),
  }));

  const query = search.trim().toLowerCase();
  const results = groups[filter].filter((item) =>
    [item.ticketId, item.comment, item.category].join(' ').toLowerCase().includes(query)
  );
  const start = (page - 1) * pageSize;
  const rows = results.slice(start, start + pageSize);

  return (
    <main className="ticket-queue feedback">
      <div className="queue-header">
        <div>
          <h1>Support feedback</h1>
          <p aria-live="polite">{report.dates} &nbsp; / &nbsp; Colombo</p>
        </div>
        <label className="queue-search">
          <Search size={18} />
          <input
            ref={searchInput}
            type="search"
            aria-label="Search feedback"
            placeholder="Ticket, comment or category"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </label>
        <ReportPeriod days={days} onChange={(value) => {
          onPeriodChange(value);
          setPage(1);
        }} />
      </div>

      <SupportMetrics label="Filter support feedback" metrics={metrics} />

      <section className="ticket-table-container" aria-label="Feedback results">
        <div className="ticket-table-scroll">
          <table className="ticket-table" aria-label="Support feedback">
            <thead>
              <tr>
                <th>Ticket</th>
                <th>Comment</th>
                <th>Category</th>
                <th>Rating</th>
                <th>Received</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((item) => (
                <tr key={item.ticketId}>
                  <th scope="row">
                    <button aria-haspopup="dialog" onClick={() => setSelected(item)}>
                      {item.ticketId}
                      <ChevronRight size={17} />
                    </button>
                  </th>
                  <td>{item.comment ?? 'No comment provided'}</td>
                  <td>{item.category}</td>
                  <td>{item.rating} / 5</td>
                  <td>{item.day} Dec</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!rows.length && (
          <div className="queue-empty">
            <p>No feedback matches your search or filter.</p>
            <button onClick={() => { setSearch(''); changeFilter('all'); }}>Clear filters</button>
          </div>
        )}
        <QueuePagination page={page} pageSize={pageSize} total={results.length} onChange={setPage} />
      </section>

      {selected && <FeedbackDetails response={selected} onClose={() => setSelected(null)} />}
    </main>
  );
}

export default Feedback;
