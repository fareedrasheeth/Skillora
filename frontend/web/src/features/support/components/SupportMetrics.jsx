import './SupportMetrics.css';

function MetricBars() {
  return (
    <svg className="metric-bars" width="86" height="36" strokeWidth="6" strokeLinecap="round" aria-hidden="true">
      <path stroke="var(--color-border)" d="M3 32v-3 M13 32v-10 M23 32v-8 M33 32v-20 M43 32v-12 M53 32v-17" />
      <path stroke="var(--accent)" d="M63 32v-24 M73 32v-18 M83 32v-28" />
    </svg>
  );
}

function SupportMetrics({ label, metrics, showBars = true }) {
  return (
    <section className="support-metrics" aria-label={label}>
      {metrics.map(({ label, value, hint, status, onClick, selected }) => {
        const Tile = onClick ? 'button' : 'div';
        return (
          <Tile key={label} data-status={status} onClick={onClick} aria-pressed={selected}>
            <span>{label}</span>
            <strong>{value}</strong>
            <small>{hint}</small>
            {showBars && <MetricBars />}
          </Tile>
        );
      })}
    </section>
  );
}

export default SupportMetrics;
