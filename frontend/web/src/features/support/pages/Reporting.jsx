import * as React from 'react';
import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { durationLabel, label, priorities } from '@skillora/shared/contracts/support';
import { ticketHooks } from '@skillora/shared/hooks/support';
import SupportMetrics from '../components/SupportMetrics';
import ReportTrends from '../components/ReportTrends';
import './Reports.css';
import './Reporting.css';

const { useResource } = ticketHooks(React);
const measures = {
  firstResponseSeconds: 'First response', queueWaitSeconds: 'Queue wait',
  resolutionSeconds: 'First resolution', referralTurnaroundSeconds: 'Referral turnaround',
  satisfaction: 'Satisfaction',
};

function fortnight() {
  const date = new Date();
  const to = date.toISOString().slice(0, 10);
  date.setUTCDate(date.getUTCDate() - 13);
  return { from: date.toISOString().slice(0, 10), to, categoryId: '', priority: '' };
}

function ReportFilters({ categories, initialFilters, onApply }) {
  const [draft, setDraft] = useState(initialFilters);
  const [today, setToday] = useState(initialFilters.to);
  const field = key => ({ value: draft[key], onChange: event => setDraft({ ...draft, [key]: event.target.value }) });
  return (
    <form className="report-filters" onSubmit={event => { event.preventDefault(); onApply(draft); }}>
      <label>Created from<input type="date" {...field('from')} required max={today} /></label>
      <label>Through<input type="date" {...field('to')} required min={draft.from} max={today} /></label>
      <label>Category<select {...field('categoryId')}>
        <option value="">All categories</option>
        {categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select></label>
      <label>Priority<select {...field('priority')}>
        <option value="">All priorities</option>
        {priorities.map(value => <option key={value} value={value}>{label(value)}</option>)}
      </select></label>
      <button type="submit">Apply</button>
      <button type="button" onClick={() => {
        const initial = fortnight();
        setToday(initial.to);
        setDraft(initial);
        onApply(initial);
      }}>Reset</button>
    </form>
  );
}

function Distribution({ title, counts, format = name => name, children }) {
  const highest = Math.max(1, ...Object.values(counts));
  return (
    <section className="report-panel">
      <h2>{title}</h2>
      {children}
      <dl className="report-distribution">
        {Object.entries(counts).map(([name, count]) => (
          <div key={name}>
            <dt>{format(name)}</dt>
            <dd><span aria-hidden="true"><i style={{ width: count * 100 / highest + '%' }} /></span>{count}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Measurements({ data }) {
  return (
    <section className="report-panel">
      <h2>Service averages</h2>
      <table>
        <thead><tr><th>Measure</th><th>Average</th><th>Samples</th></tr></thead>
        <tbody>{Object.entries(measures).map(([key, name]) => {
          const value = data.averages[key];
          return (
            <tr key={key}>
              <th scope="row">{name}</th>
              <td>{key === 'satisfaction' && value != null ? value.toFixed(2) + ' / 5' : durationLabel(value)}</td>
              <td>{data.sampleSizes[key]}</td>
            </tr>
          );
        })}</tbody>
      </table>
      <p>Only completed measurements count. First resolution excludes time waiting for users or administrators.</p>
    </section>
  );
}

function Activity({ events }) {
  return (
    <section className="report-panel">
      <h2>Recent activity</h2>
      <ol className="report-activity">
        {events.map(({ kind, status, occurredAt }, index) => (
          <li key={index}>
            <span>{label(kind)}{status && ' · ' + label(status)}</span>
            <time dateTime={occurredAt}>{new Date(occurredAt).toLocaleString()}</time>
          </li>
        ))}
      </ol>
      {!events.length && <p>No recorded activity yet.</p>}
    </section>
  );
}

function ReportResults({ data, analytics }) {
  const metrics = [
    { label: 'Tickets', value: data.total, hint: data.backlog + ' in backlog' },
    { label: 'Overdue', value: data.overdue, hint: 'Past a deadline', status: 'Overdue' },
    { label: 'Upcoming', value: data.upcoming, hint: 'Approaching a deadline' },
    { label: 'Resolution rate', value: data.resolutionRate == null ? '—' : data.resolutionRate.toFixed(1) + '%',
      hint: data.resolved + ' resolved at least once' },
  ];
  const recurring = Object.keys(data.recurringIssues).length;
  return (
    <>
      <SupportMetrics label="Ticket totals" metrics={metrics} showBars={false} />
      {!data.total ? <p role="status">{analytics ? 'No tickets match these filters.' : 'No tickets in your reporting categories.'}</p> :
        <div className="report-results">
          {analytics ? <ReportTrends days={data.trends} /> :
            <Distribution title="Tickets by status" counts={data.countsByStatus} format={label} />}
          <Measurements data={data} />
          {analytics ? <>
            <Distribution title="Tickets by category" counts={data.countsByCategory} />
            <Distribution title="Tickets by priority" counts={data.countsByPriority} format={label} />
            <Distribution title="Recurring issues" counts={data.recurringIssues}>
              <p>{recurring ? 'Topics matched by keywords in at least two ticket subjects. Topics may overlap.' :
                'No repeated topics matched the tracked keywords.'}</p>
            </Distribution>
            <Distribution title="Ratings" counts={data.ratings} format={key => key + (key === '1' ? ' star' : ' stars')} />
          </> : <Activity events={data.recentActivity} />}
        </div>}
    </>
  );
}

export default function Reporting({ api, page, categories, onQueue, onCheckAccess }) {
  const analytics = page.content === 'analytics';
  const [filters, setFilters] = useState(() => analytics ? fortnight() : {});
  const [revision, setRevision] = useState(0);
  const { data, error, loading } = useResource(api, page.content, filters, revision);
  const refresh = () => setRevision(value => value + 1);
  const category = categories.find(item => item.id === filters.categoryId);
  return (
    <main className="ticket-queue reports connected-reports">
      <header className="queue-header">
        <div>
          <h1>{page.label}</h1>
          <p>{analytics ? 'Filter by ticket creation date. Outcomes count through the last selected day in UTC.' :
            'All tickets in your reporting categories, including reopened work.'}</p>
        </div>
        <button onClick={onQueue}>Open ticket queue</button>
      </header>
      {analytics && <ReportFilters categories={categories} initialFilters={filters}
        onApply={next => { setFilters(next); refresh(); }} />}
      <div className="ticket-refresh">
        <span role="status">{loading ? 'Loading report…' : data &&
          [analytics && filters.from + ' – ' + filters.to, category?.name, filters.priority && label(filters.priority),
            data.referrals + (data.referrals === 1 ? ' referral' : ' referrals'),
            'As of ' + new Date(data.asOf).toISOString().slice(0, 16).replace('T', ' ') + ' UTC'].filter(Boolean).join(' · ')}</span>
        <button disabled={loading} onClick={() => { onCheckAccess(); refresh(); }}>
          <RefreshCw size={16} /> Refresh
        </button>
      </div>
      {error && <p role="alert">{error.message}</p>}
      {data && <ReportResults data={data} analytics={analytics} />}
    </main>
  );
}
