import { ChevronDown } from 'lucide-react';
import './ReportPeriod.css';

function ReportPeriod({ days, onChange }) {
  return (
    <label className="report-period">
      <select aria-label="Reporting period" value={days} onChange={(event) => onChange(Number(event.target.value))}>
        <option value={7}>Last 7 days</option>
        <option value={14}>Last 14 days</option>
      </select>
      <ChevronDown size={18} />
    </label>
  );
}

export default ReportPeriod;
