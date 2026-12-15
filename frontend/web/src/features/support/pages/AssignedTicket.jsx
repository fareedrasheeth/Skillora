import { useEffect, useRef, useState } from 'react';
import { Info } from 'lucide-react';
import WorkDrawer from '../components/WorkDrawer';
import { applyTicketAction, ticketStatus } from '../ticketLifecycle';
import './TicketQueue.css';
import './AssignedTicket.css';

function AssignedTicket({ ticket, thread, onTriage, onStarted }) {
  const dialog = useRef(null);
  const [starting, setStarting] = useState(null);
  const [error, setError] = useState('');
  const verification = ticket.category === 'Verification' || ticket.referralDefaults?.type === 'Verification';

  useEffect(() => {
    if (starting) dialog.current.showModal();
  }, [starting]);

  function openStart() {
    setError('');
    setStarting(ticket);
  }

  function startWork(action) {
    const result = applyTicketAction(starting, thread, action);
    if (result.error) setError(result.error);
    else onStarted(result.thread);
  }

  return (
    <main className="ticket-queue assigned-ticket">
      <header className="queue-header">
        <div>
          <h1>{ticket.subject}</h1>
          <p>{ticket.id} <span>/</span> Assigned to you <span>/</span> First response due</p>
        </div>
        <button aria-haspopup="dialog" onClick={openStart}>Start work</button>
      </header>
      {error && <p role="alert">{error}</p>}

      <div className="assigned-panels">
        <section>
          <h2>Conversation</h2>
          <div className="assigned-message">
            {ticket.message}
            <time>{ticket.time}</time>
          </div>
          {verification && (
            <div className="verification-notice">
              <Info size={20} />
              <div>
                <strong>Verification documents are private</strong>
                <small>Explain the visible status or refer a delay. Only Administration can inspect the source file.</small>
              </div>
            </div>
          )}
          <button className="assigned-start" aria-haspopup="dialog" onClick={openStart}>
            Start work to reply
          </button>
        </section>

        <section>
          <h2>Triage</h2>
          <dl>
            <dt>Status</dt><dd>{ticketStatus(thread)}</dd>
            <dt>Priority</dt><dd>{ticket.priority}</dd>
            <dt>Category</dt><dd>{ticket.category}</dd>
            <dt>Reference</dt><dd>{ticket.reference}</dd>
          </dl>
          <button aria-haspopup="dialog" onClick={() => onTriage(ticket)}>Edit assignment</button>
        </section>
      </div>

      {starting && (
        <WorkDrawer
          type="start"
          dialogRef={dialog}
          ticket={starting}
          onAction={startWork}
          onClose={() => setStarting(null)}
        />
      )}
    </main>
  );
}

export default AssignedTicket;
