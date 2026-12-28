import { useEffect, useRef, useState } from 'react';
import { BarController, BarElement, CategoryScale, Chart, LinearScale, Tooltip } from 'chart.js';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);

const series = { created: 'Tickets', referrals: 'Referrals', ratings: 'Ratings', satisfaction: 'Average rating' };
const shortDay = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' });

export default function ReportTrends({ days }) {
  const canvas = useRef(null);
  const [measure, setMeasure] = useState('created');
  const score = measure === 'satisfaction';
  const hasData = days.some(day => day[measure] != null && day[measure] > 0);

  useEffect(() => {
    if (!hasData) return;
    const color = () => getComputedStyle(canvas.current).color;
    const chart = new Chart(canvas.current, {
      type: 'bar',
      data: {
        labels: days.map(day => day.day),
        datasets: [{
          label: series[measure], data: days.map(day => day[measure] ?? null),
          backgroundColor: score ? '#098f78' : '#3864f9', maxBarThickness: 34, borderRadius: 5,
        }],
      },
      options: {
        animation: false, maintainAspectRatio: false,
        scales: {
          x: { grid: { display: false }, ticks: {
            color, maxRotation: 0, maxTicksLimit: 8,
            callback: index => shortDay.format(new Date(days[index].day)),
          } },
          y: { beginAtZero: true, max: score ? 5 : undefined, ticks: { color, precision: 0, maxTicksLimit: 6 } },
        },
      },
    });
    return () => chart.destroy();
  }, [days, measure, hasData, score]);

  return (
    <section className="report-panel report-trends">
      <header>
        <h2>Daily trends</h2>
        <select aria-label="Trend measure" value={measure} onChange={event => setMeasure(event.target.value)}>
          {Object.entries(series).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
        </select>
      </header>
      <p>Days with activity in UTC. Unrated days have no score.</p>
      {hasData ? <div className="report-canvas">
        <canvas ref={canvas} role="img" aria-label={series[measure] + ' by day. Values in the daily table below.'} />
      </div> : <p role="status">No {score ? 'ratings' : series[measure].toLowerCase()} for these tickets.</p>}
      <details>
        <summary>Daily table</summary>
        <div className="report-table">
          <table>
            <thead><tr><th scope="col">Date</th>
              {Object.values(series).map(name => <th scope="col" key={name}>{name}</th>)}
            </tr></thead>
            <tbody>{days.map(day => (
              <tr key={day.day}>
                <th scope="row">{day.day}</th><td>{day.created}</td><td>{day.referrals}</td><td>{day.ratings}</td>
                <td>{day.satisfaction?.toFixed(2) ?? '—'}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
