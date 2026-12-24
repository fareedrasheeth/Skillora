import * as React from 'react';
import { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { label, referralReferences, referralStatus, referralTypes } from '@skillora/shared/contracts/support';
import { ticketHooks } from '@skillora/shared/hooks/support';
import TicketDrawer from './TicketDrawer';
import './TicketReferrals.css';

const { useResource } = ticketHooks(React);

function ReferralForm({ api, ticket, appealReference, onClose, onComplete }) {
  const dialog = useRef(null);
  const [type, setType] = useState(appealReference ? 'SUSPENSION_APPEAL' : '');
  const [selected, setSelected] = useState([]);
  const [page, setPage] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const evidence = useResource(api, 'evidence', { id: ticket.id, page });
  const referenceLabel = referralReferences[type];

  useEffect(() => { dialog.current.showModal(); }, []);

  async function submit(form) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await api.refer(ticket, {
        caseType: type, reason: form.get('reason'), reference: form.get('reference'),
        caseIdHint: form.get('caseIdHint'), evidenceIds: selected,
      });
      onComplete('');
    } catch (failure) {
      if ([401, 403, 404, 409].includes(failure.status)) return onComplete(failure.message);
      setError(failure.message);
      setBusy(false);
    }
  }

  function toggle(id) {
    setSelected(current => current.includes(id) ? current.filter(key => key !== id) : [...current, id]);
  }

  return (
    <TicketDrawer dialogRef={dialog} title="Refer to Administration" context={ticket.subject}
      onClose={onClose} keepOpen busy={busy} disabled={busy || !type}
      action={busy ? 'Submitting…' : 'Submit referral'} onSubmit={submit}>
      <fieldset disabled={busy}>
        <label>Case type
          <select required value={type} disabled={!!appealReference} onChange={event => setType(event.target.value)}>
            <option value="" disabled>Select a case type</option>
            {referralTypes.map(value => <option key={value} value={value}>{label(value)}</option>)}
          </select>
        </label>
        <label>Reason for review
          <textarea required name="reason" rows={3} placeholder="What needs investigation?" />
        </label>
        <label>{referenceLabel || 'Related reference (optional)'}
          <input name="reference" maxLength={200} required={!!referenceLabel}
            defaultValue={appealReference} readOnly={!!appealReference} />
        </label>
        <label>Existing case ID (optional)
          <input name="caseIdHint" placeholder="Administrative case UUID" />
        </label>
      </fieldset>
      <fieldset disabled={busy}>
        <legend>Evidence · {selected.length} selected</legend>
        {evidence.loading && <small>Loading attachments…</small>}
        {evidence.error && <small role="alert">{evidence.error.message}</small>}
        {evidence.data?.totalItems === 0 && <small>No files attached to this ticket.</small>}
        {evidence.data?.items.map(file => (
          <label className="referral-evidence" key={file.id}>
            <input type="checkbox" checked={selected.includes(file.id)} onChange={() => toggle(file.id)} />
            <span>{file.fileName}<small>{file.message ? 'Reply' : 'Ticket'} · {new Date(file.createdAt).toLocaleString()}</small></span>
          </label>
        ))}
        <div className="referral-pages">
          {page > 0 && <button type="button" onClick={() => setPage(page - 1)}>Newer files</button>}
          {evidence.data && (page + 1) * evidence.data.size < evidence.data.totalItems &&
            <button type="button" onClick={() => setPage(page + 1)}>Older files</button>}
        </div>
      </fieldset>
      <p>Only select evidence needed for this review. The ticket stays open until you resume and resolve it.</p>
      {error && <p role="alert">{error}</p>}
    </TicketDrawer>
  );
}

export default function TicketReferrals({ api, ticket, assigned, referrals, refresh }) {
  const [draft, setDraft] = useState(null);
  const [notice, setNotice] = useState('');
  const { items, next, previous, canRefer, appealReference, error, loading } = referrals;

  function complete(message) {
    setNotice(message);
    setDraft(null);
    referrals.reset();
    refresh();
  }

  if (!loading && !items.length && !error && !canRefer && !notice && !previous) return null;
  return (
    <div className="ticket-referrals" aria-live="polite">
      {(items.length > 0 || previous) && <h3>Referral updates</h3>}
      {loading && <small role="status">Checking referral updates…</small>}
      {error && <p role="alert">{error.message}</p>}
      {notice && <p role="alert">{notice}</p>}
      {items.map(item => (
        <article key={item.id}>
          <strong>{referralStatus(item.state)}</strong>
          <time dateTime={item.updatedAt}>{new Date(item.updatedAt).toLocaleString()}</time>
          {item.approvedUpdate && <p>{item.approvedUpdate}</p>}
          {assigned && item.caseType && <details>
            <summary>{label(item.caseType)} details</summary>
            <p>{item.reason}</p>
            {item.reference && <p>Reference · {item.reference}</p>}
            {item.caseId && <p>Case · {item.caseId}</p>}
            <small>{item.evidenceIds?.length ?? 0} attachments</small>
          </details>}
        </article>
      ))}
      {(previous || next) && <div className="referral-pages">
        {previous && <button onClick={previous}>Newer referrals</button>}
        {next && <button onClick={next}>Older referrals</button>}
      </div>}
      {assigned && canRefer && <button onClick={() => { setNotice(''); setDraft(ticket); }} aria-haspopup="dialog">
        <Send size={16} /> Refer to Administration
      </button>}
      {assigned && canRefer && draft && <ReferralForm ticket={draft} api={api} appealReference={appealReference}
        onClose={() => setDraft(null)} onComplete={complete} />}
    </div>
  );
}
