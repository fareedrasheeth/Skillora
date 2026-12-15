import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { ChevronRight, CircleCheck, CircleDashed, Info, Search, SlidersHorizontal } from 'lucide-react';
import { applications, company, skills, suggestions, vacancies } from '@skillora/shared/src/recommendations/sampleMatches';
import { applicantsFor, isOpen } from '@skillora/shared/src/recommendations/matches';
import TicketDrawer from '../support/components/TicketDrawer';
import './CandidateMatches.css';

function ApplicantReview({ role, person, onClose }) {
  const dialog = useRef(null);
  useEffect(() => { dialog.current.showModal(); }, []);

  return (
    <TicketDrawer dialogRef={dialog} workspace="Company" title="Applicant review" closedBy="any"
      context={`${role.title}  ·  ${person.stage}`} onClose={onClose}>
      <div className="applicant-details">
        <h3>{person.name}</h3>
        <p>NVQ Level {person.nvq}  ·  {person.years} years of experience</p>
        {!person.eligible && <p>Mandatory qualifications or experience are unconfirmed.</p>}
        {!suggestions.matching ? <p>Skill matching is unavailable.</p> : !person.comparison ? (
          <p>More information needed. The profile or vacancy has incomplete skill records.</p>
        ) : ['required', 'preferred'].map((group) => {
          const { recorded, missing } = person.comparison[group];
          return (
            <section key={group}>
              <h4>{group === 'required' ? 'Required' : 'Preferred'}</h4>
              {!recorded.length && !missing.length && <p>None specified</p>}
              {[...recorded, ...missing].map((id) => {
                const known = recorded.includes(id);
                const Icon = known ? CircleCheck : CircleDashed;
                return (
                  <div key={id}>
                    <Icon size={21} />
                    <strong>{skills[id]}<small>{known ? 'Recorded' : 'Missing record'}</small></strong>
                  </div>
                );
              })}
            </section>
          );
        })}
      </div>
    </TicketDrawer>
  );
}

function count(group) {
  if (!suggestions.matching) return 'Unavailable';
  if (!group) return 'Incomplete data';
  const total = group.recorded.length + group.missing.length;
  return total ? `${group.recorded.length} of ${total} recorded` : 'None specified';
}

function CandidateMatches({ searchRef }) {
  const open = vacancies.filter((item) => isOpen(item) && item.company.id === company.id);
  const [roleId, setRoleId] = useState(open[0]?.id);
  const [tab, setTab] = useState('Eligible matches');
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState(false);
  const input = useRef(null);
  useImperativeHandle(searchRef, () => ({
    focus() {
      setFilters(true);
      requestAnimationFrame(() => input.current?.focus());
    },
  }), []);
  const [years, setYears] = useState(0);
  const [selected, setSelected] = useState(null);
  const role = open.find((item) => item.id === roleId);
  const ranked = tab === 'Eligible matches';
  const unavailable = ranked && !suggestions.matching;
  const people = !role || unavailable ? [] : applicantsFor(company, role, applications, ranked).filter((person) =>
    (tab !== 'Shortlist' || person.stage === 'Shortlisted') && person.years >= years
    && person.name.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <main className="ticket-queue candidate-matches">
      <header className="queue-header">
        <div>
          <h1>{role?.title ?? 'Applications'}</h1>
          {role && <p>{role.area}  ·  {role.type}  ·  Applications close {role.closes}</p>}
        </div>
        <select aria-label="Open vacancy" value={roleId} disabled={!open.length}
          onChange={(event) => { setRoleId(event.target.value); setQuery(''); setYears(0); }}>
          {open.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
        </select>
      </header>
      <div className="candidate-controls">
        <div className="candidate-tabs" role="group" aria-label="Application view">
          {['Applications', 'Eligible matches', 'Shortlist'].map((name) => (
            <button key={name} aria-pressed={tab === name} onClick={() => setTab(name)}>{name}</button>
          ))}
        </div>
        <button className="candidate-filter" aria-expanded={filters} onClick={() => setFilters(!filters)}>
          <SlidersHorizontal size={17} /> Filter candidates{(years > 0 || query) && ` (${Number(years > 0) + Number(!!query)})`}
        </button>
      </div>
      {filters && (
        <div className="candidate-search">
          <label className="queue-search">
            <Search size={19} />
            <input ref={input} aria-label="Search applicants" type="search" placeholder="Search applicants"
              value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
          <select aria-label="Minimum experience" value={years} onChange={(event) => setYears(Number(event.target.value))}>
            <option value={0}>Any experience</option>
            {[2, 4, 6].map((value) => <option key={value} value={value}>{value}+ years</option>)}
          </select>
          <button onClick={() => { setQuery(''); setYears(0); }}>Clear filters</button>
        </div>
      )}
      <div className="candidate-results">
        <table aria-label={tab}>
          <thead>
            <tr><th>Applicant</th><th>Experience</th><th>Required skills</th><th>Preferred skills</th><th>Stage</th></tr>
          </thead>
          <tbody>
            {people.map((person) => (
              <tr key={person.id}>
                <th scope="row">
                  <button aria-haspopup="dialog" onClick={() => setSelected(person)}>
                    {person.name}<ChevronRight size={18} />
                  </button>
                </th>
                <td>{person.years} years</td>
                <td data-group="Required">{count(person.comparison?.required)}</td>
                <td data-group="Preferred">{count(person.comparison?.preferred)}</td>
                <td><span>{person.stage}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        <p role="status">
          {!role ? 'No open vacancies available.' : unavailable ? 'Suggestions unavailable. Open Applications to review all applicants.'
            : people.length ? `${people.length} applicant${people.length === 1 ? '' : 's'} shown` : 'No applicants match this view.'}
        </p>
      </div>
      <aside className="candidate-info">
        <Info size={20} />
        <div><strong>How matches work</strong>
          <p>Only eligible applicants with enough information appear in Matches. A missing skill means there’s no profile record. Your team decides who advances.</p>
        </div>
      </aside>
      {selected && <ApplicantReview role={role} person={selected} onClose={() => setSelected(null)} />}
    </main>
  );
}

export default CandidateMatches;
