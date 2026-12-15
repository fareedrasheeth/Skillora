import { useState } from 'react';
import { Clock, Info } from 'lucide-react';
import TicketDrawer from './TicketDrawer';

function WorkDrawer({ type, ticket, thread, onAction, ...drawer }) {
  const [message, setMessage] = useState('');
  const starting = type === 'start';
  const asking = type === 'request';
  const reopening = type === 'reopen';

  if (reopening || type === 'resume') {
    const title = reopening ? 'Reopen ticket' : 'Resume work';
    return (
      <TicketDrawer
        {...drawer}
        title={title}
        context={reopening
          ? `${ticket.id} · Explain what still needs attention. The previous resolution stays in the history.`
          : `${ticket.id} · Waiting for ${thread.waitingFor}. Explain why you can continue without a reply.`}
        action={title}
        onSubmit={(form) => onAction({ type, reason: form.get('reason') })}
      >
        <fieldset>
          <label>
            {reopening ? 'Reason for reopening' : 'Reason for resuming'}
            <input name="reason" required pattern=".*\S.*" />
          </label>
        </fieldset>
      </TicketDrawer>
    );
  }

  const recipient = ticket.name;
  const action = message.trim() ? 'Start & send reply' : 'Start work';
  return (
    <TicketDrawer
      {...drawer}
      title={starting ? 'Start work' : 'Request information'}
      context={starting
        ? `${ticket.id} · ${ticket.subject}. Start work now or include a first reply to ${recipient}.`
        : `${ticket.id} · Sending this request moves the ticket to Waiting for user.`}
      action={asking ? 'Send request' : action}
      disabled={asking && !message.trim()}
      onSubmit={(form) => onAction({ type, message, reason: form.get('reason') })}
    >
      <fieldset>
        {asking ? (
          <>
            <label>Recipient<input readOnly value={recipient} /></label>
            <label>
              Information needed
              <input name="reason" placeholder="Briefly describe what is missing" required pattern=".*\S.*" />
            </label>
          </>
        ) : (
          <>
            <label>Reference<input readOnly value={ticket.records[0]?.title ?? ticket.reference} /></label>
            <label>Visible status<input readOnly value={ticket.records[0]?.detail ?? ticket.summary} /></label>
          </>
        )}
        <label>
          {asking ? 'Message' : 'Message (optional)'}
          <textarea rows={3} required={asking} value={message} onChange={(event) => setMessage(event.target.value)}
            placeholder={asking ? 'What should the requester send?' : 'Write a first reply…'} />
        </label>
      </fieldset>
      {asking ? (
        <div className="drawer-notice triage-notice">
          <Clock size={19} />
          <div>
            <strong>Resolution clock pauses</strong>
            <small>A reply from the requester resumes work. You can also resume with a reason.</small>
          </div>
        </div>
      ) : (
        <div className="drawer-notice">
          <Info size={19} />
          <div>
            <strong>Private records stay restricted</strong>
            <small>Share only the visible status. Refer disputed decisions to Administration.</small>
          </div>
        </div>
      )}
    </TicketDrawer>
  );
}

export default WorkDrawer;
