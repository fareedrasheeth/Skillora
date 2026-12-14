import { X } from 'lucide-react';
import './ReferralDrawer.css';

const caseTypes = [
  'Warranty and rework',
  'Dispute',
  'Verification',
  'Fraud and suspicious activity',
  'Account suspension or appeal',
];

function ReferralDrawer({ dialogRef, ticket, referral, onSubmit }) {
  function closeDrawer() {
    dialogRef.current.close();
  }

  function submitReferral(event) {
    event.preventDefault();
    if (referral) return;

    const form = new FormData(event.currentTarget);
    closeDrawer();
    onSubmit({
      type: form.get('type'),
      reason: form.get('reason').trim(),
      reference: form.get('reference').trim(),
      attachment: form.get('attachment'),
    });
  }

  return (
    <dialog
      ref={dialogRef}
      className="referral-drawer"
      aria-labelledby="referral-title"
      aria-describedby="referral-context"
    >
      <form onSubmit={submitReferral}>
        <header>
          <span>Skillora / Support</span>
          <button type="button" aria-label="Close referral" onClick={closeDrawer}>
            <X size={20} />
          </button>
        </header>
        <h2 id="referral-title">{referral ? 'Referral details' : 'Refer to Administration'}</h2>
        <p id="referral-context">
          {ticket.id} / {ticket.subject}.{' '}
          {referral ? 'Awaiting review.' : 'Send only the evidence needed to link or open the case.'}
        </p>

        {referral ? (
          <dl>
            <dt>Referral</dt><dd>{referral.id}</dd>
            <dt>Case type</dt><dd>{referral.type}</dd>
            <dt>Reason</dt><dd>{referral.reason}</dd>
            <dt>Existing reference</dt><dd>{referral.reference || 'None provided'}</dd>
            <dt>Evidence included</dt><dd>{referral.attachment || 'No attachments'}</dd>
          </dl>
        ) : (
          <ReferralFields ticket={ticket} />
        )}

        <p>The ticket stays open during review. This preview stays in your browser until you refresh.</p>
        <footer>
          <button type="button" onClick={closeDrawer}>{referral ? 'Close' : 'Dismiss'}</button>
          {!referral && <button type="submit">Submit referral</button>}
        </footer>
      </form>
    </dialog>
  );
}

function ReferralFields({ ticket }) {
  const defaults = ticket.referralDefaults ?? {};

  return (
    <fieldset>
      <label>
        Case type
        <select name="type" defaultValue={defaults.type ?? ''} required>
          <option value="" disabled>Select a case type</option>
          {caseTypes.map((type) => <option key={type}>{type}</option>)}
        </select>
      </label>
      <label>
        Reason
        <input
          name="reason"
          defaultValue={defaults.reason}
          placeholder="What needs review?"
          required
          pattern=".*\S.*"
          title="Enter a reason for the referral"
        />
      </label>
      <label>
        Existing reference, if known
        <input name="reference" defaultValue={defaults.reference} placeholder="Case or booking reference" />
      </label>
      {ticket.attachment && (
        <label className="referral-evidence">
          <input
            type="checkbox"
            name="attachment"
            value={ticket.attachment}
            defaultChecked
          />
          <span>
            {ticket.attachment}
            <small>{ticket.role} attachment · {ticket.time}</small>
          </span>
        </label>
      )}
      {ticket.caseAttachment && (
        <label className="referral-evidence">
          <input type="checkbox" disabled />
          <span>{ticket.caseAttachment}<small>Already held on the case</small></span>
        </label>
      )}
    </fieldset>
  );
}

export default ReferralDrawer;
