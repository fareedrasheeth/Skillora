import { Info } from 'lucide-react';
import TicketDrawer from './TicketDrawer';

function ResolutionDrawer({ dialogRef, ticket, onResolve, onClose }) {
  function submitResolution(form) {
    onResolve({
      type: form.get('type'),
      summary: form.get('summary').trim(),
      followUp: form.get('followUp'),
    });
  }

  return (
    <TicketDrawer
      dialogRef={dialogRef}
      onClose={onClose}
      title="Record a resolution"
      context={`${ticket.id} / ${ticket.subject}. Explain what changed in terms the requester can understand.`}
      action="Resolve ticket"
      disabled={ticket.pendingReview}
      onSubmit={submitResolution}
    >
      <fieldset disabled={ticket.pendingReview}>
        <label>
          Resolution type
          <select name="type">
            <option>Guidance provided</option>
            <option>Issue corrected</option>
            <option>Information confirmed</option>
          </select>
        </label>
        <label>
          Summary
          <textarea
            name="summary"
            rows={3}
            placeholder="What changed, and what should the requester do next?"
            required
            onChange={(event) => {
              const field = event.target;
              field.setCustomValidity(field.value.trim() ? '' : 'Enter a resolution summary.');
            }}
          />
        </label>
        <label>
          Follow-up
          <select name="followUp">
            <option>Request feedback</option>
            <option>No follow-up</option>
          </select>
        </label>
      </fieldset>
      <div className="resolution-notice">
        <Info size={19} />
        <div>
          <strong>{ticket.pendingReview ? 'Administrative review pending' : 'Check the latest status'}</strong>
          <small>
            {ticket.pendingReview
              ? `Wait for a decision on ${ticket.reference} before resolving this ticket.`
              : 'Resolve only after any administrative review has returned. This local preview sends no notifications.'}
          </small>
        </div>
      </div>
    </TicketDrawer>
  );
}

export default ResolutionDrawer;
