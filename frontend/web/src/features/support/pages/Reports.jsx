import { useState } from 'react';
import { ArrowRight, ChevronDown, Search } from 'lucide-react';
import SupportMetrics from '../components/SupportMetrics';
import { recentActivity, sampleReports } from '../sampleReports';
import { formatTime } from '../sampleTickets';
import './TicketQueue.css';
import './Reports.css';

function DailyChart({ daily, firstDay }) {
  const step = Math.ceil(Math.max(...daily) / 20) * 5;
  return (
    <section className="report-panel">
      <h2>Tickets created per day <span>{daily.length} days</span></h2>
      <div className="daily-chart">
        <div className="chart-lines" aria-hidden="true">
          {[4, 3, 2, 1, 0].map((tick) => <span key={tick}>{tick * step}</span>)}
        </div>
        <ol aria-label="Daily ticket counts">
          {daily.map((count, index) => (
            <li key={index} tabIndex={0} aria-label={`${firstDay + index} December, ${count} tickets`}>
              <div style={{ height: `${count / (step * 4) * 100}%` }} data-count={count} />
              <span>{firstDay + index}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function CategoryChart({ categories, total }) {
  return (
    <section className="report-panel">
      <h2>Tickets by category</h2>
      <ul className="category-chart">
        {Object.entries(categories).map(([name, count]) => {
          const share = Math.round(count / total * 100);
          return (
            <li key={name}>
              {name} <span>{share}%</span>
              <div title={`${count} tickets`}><div style={{ width: `${share}%` }} /></div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function ReportDetails({ report, days }) {
  return (
    <details className="report-panel report-details">
      <summary>Priority, trends and recent activity</summary>
      <div className="report-charts">
        <div>
          <h2>Tickets by priority</h2>
          <p>{Object.entries(report.priorities).map(([name, count]) => `${name} ${count}`).join(' · ')}</p>
          <p>{report.referrals} referrals to Administration · {report.signInIssues} sign-in issues</p>
          <p>Satisfaction rose from {report.previousRating} to {report.satisfaction} compared with the previous {days} days.</p>
        </div>
        <div>
          <h2>Recent activity · 14 Dec</h2>
          {recentActivity.map(({ time, event }) => <p key={time}><time>{time}</time> · {event}</p>)}
        </div>
      </div>
    </details>
  );
}

function CurrentQueue({ searchInput, onOpenQueue }) {
  function search(event) {
    event.preventDefault();
    onOpenQueue({ search: searchInput.current.value.trim() });
  }

  return (
    <section className="report-panel report-queue">
      <h2>Current queue</h2>
      <form onSubmit={search} className="queue-search">
        <Search size={18} />
        <input ref={searchInput} type="search" aria-label="Search tickets" placeholder="Search by reference or category" />
        <button aria-label="Open ticket results"><ArrowRight size={18} /></button>
      </form>
      <button onClick={() => onOpenQueue({ due: 'overdue' })}>Overdue</button>
      <button onClick={() => onOpenQueue({ due: 'soon' })}>Due within 1 hour</button>
      <button onClick={() => onOpenQueue({ priority: 'Urgent' })}>Urgent</button>
    </section>
  );
}

function Reports({ searchInput, onOpenQueue }) {
  const [days, setDays] = useState(14);
  const report = sampleReports[days];
  const { statuses, daily, categories, firstReply, queueWait, resolution } = report;
  const total = daily.reduce((sum, count) => sum + count, 0);
  const resolved = statuses.Resolved + statuses.Closed;
  const rate = (resolved / total * 100).toFixed(1);
  const metrics = [
    { label: 'Created', value: total, hint: '+18 this week' },
    { label: 'Resolution rate', value: `${rate}%`, hint: `${resolved} of ${total}` },
    { label: 'Overdue', value: report.overdue, hint: `${report.urgentOverdue} urgent`, status: 'Overdue' },
    { label: 'Satisfaction', value: `${report.satisfaction} / 5`, hint: `${report.ratings} ratings` },
  ];

  return (
    <main className="ticket-queue reports">
      <div className="queue-header">
        <div>
          <h1>Support overview</h1>
          <p aria-live="polite">{report.dates} &nbsp; / &nbsp; Completed measurements only</p>
        </div>
        <label className="report-period">
          <select aria-label="Reporting period" value={days} onChange={(event) => setDays(Number(event.target.value))}>
            <option value={7}>Last 7 days</option>
            <option value={14}>Last 14 days</option>
          </select>
          <ChevronDown size={18} />
        </label>
      </div>

      <SupportMetrics label="Support performance" metrics={metrics} />
      <div className="report-charts">
        <DailyChart daily={daily} firstDay={report.firstDay} />
        <CategoryChart categories={categories} total={total} />
      </div>

      <section className="report-panel report-lifecycle">
        <h2>Ticket lifecycle &nbsp;/&nbsp; {total} created</h2>
        <ul>
          {Object.entries(statuses).map(([name, count]) => <li key={name}>{name} {count}</li>)}
        </ul>
        <ul aria-label="Completed averages and counts">
          <li>First reply {formatTime(firstReply.minutes)} ({firstReply.count})</li>
          <li>Queue wait {formatTime(queueWait.minutes)} ({queueWait.count})</li>
          <li>Resolution {formatTime(resolution.minutes)} ({resolution.count})</li>
          <li>Overdue {report.overdue}</li>
          <li>Urgent {report.priorities.Urgent}</li>
          <li>CSAT {report.satisfaction} ({report.ratings})</li>
        </ul>
      </section>

      <ReportDetails report={report} days={days} />
      <CurrentQueue searchInput={searchInput} onOpenQueue={onOpenQueue} />
    </main>
  );
}

export default Reports;
