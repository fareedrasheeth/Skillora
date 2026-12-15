import { useEffect, useRef, useState } from 'react';
import { CircleCheck, Clock, Image, Paperclip } from 'lucide-react';
import { ticketStatus } from '../ticketLifecycle';
import { InsertTemplateDrawer } from './TemplateDrawer';

function Conversation({ ticket, thread, templates, onDraft, onAction, onOpen }) {
  const messages = useRef(null);
  const composer = useRef(null);
  const [showTemplates, setShowTemplates] = useState(false);
  const { draft = '', replies = [], referral, resolution } = thread;
  const status = ticketStatus(thread);
  const recipient = ticket.role === 'Company' ? ticket.name : ticket.name.split(' ')[0];

  useEffect(() => {
    messages.current.scrollTop = messages.current.scrollHeight;
  }, [replies.length, status]);

  function insertText(text) {
    onDraft(draft ? `${draft}\n${text}` : text);
    composer.current.focus();
  }

  function sendReply(event) {
    event.preventDefault();
    if (!draft.trim()) return;
    onAction({ type: 'reply', message: draft });
  }

  return (
    <>
      <header className="conversation-title">
        <div>
          <h2>{ticket.subject}</h2>
          <small>{ticket.id} / {ticket.role} / 16 Dec</small>
        </div>
        <span className="inbox-badge" data-status={status}>{status}</span>
      </header>

      <div className="conversation-messages" ref={messages} role="log" aria-label="Conversation">
        <div className="conversation-date">16 December</div>
        <div className="incoming-message">
          <span className="officer-avatar">{ticket.name.split(' ').map((part) => part[0])}</span>
          <div>
            <strong>{ticket.name}</strong> <time>{ticket.time}</time>
            <p>{ticket.message}</p>
            {ticket.attachment && (
              <div className="message-file">
                <Image size={20} />{ticket.attachment}<Paperclip size={17} />
              </div>
            )}
          </div>
        </div>
        {ticket.reply && (
          <div className="outgoing-message">
            {ticket.reply}
            <small>{ticket.repliedAt} · Read</small>
          </div>
        )}
        {replies.map(({ message, time, incoming }, index) => (
          <div className={incoming ? 'requester-reply' : 'outgoing-message'} key={index}>
            {message}
            <small>{time} · {incoming ? ticket.name : 'Local preview'}</small>
          </div>
        ))}
      </div>

      {resolution && <ResolutionStatus resolution={resolution} onAction={onAction} onOpen={onOpen} />}
      {thread.waitingFor && (
        <section className="ticket-status">
          <div className="referred" role="status">
            <Clock size={19} />
            <div>
              <strong>Waiting for user</strong>
              <small>{thread.waitingFor} · Resolution clock paused</small>
            </div>
          </div>
          <div className="inbox-actions">
            <button onClick={() => onOpen('resume')} aria-haspopup="dialog">Resume work</button>
            <button onClick={() => onOpen('history')} aria-haspopup="dialog">View history</button>
          </div>
        </section>
      )}
      {referral && (
        <section className="ticket-status">
          <div className="referred" role="status">
            <Clock size={19} />
            <div>
              <strong>{referral.status === 'Returned' ? 'Returned by Administration' : 'Referred to Administration'}</strong>
              <small>{referral.id} · {referral.summary ?? 'Awaiting review. The resolution clock is paused.'}</small>
            </div>
          </div>
          <div className="inbox-actions">
            {referral.status === 'Returned' && <button onClick={() => onAction({ type: 'resume' })}>Resume work</button>}
            <button onClick={() => onOpen('refer')} aria-haspopup="dialog">View referral</button>
            {referral.status !== 'Returned' && <button onClick={() => onOpen('history')} aria-haspopup="dialog">View history</button>}
          </div>
        </section>
      )}
      {thread.awaitingStart && (
        <div className="ticket-status">
          <strong>Assigned to you</strong>
          <small>Start work to reply, refer the ticket or record a resolution.</small>
          <div className="inbox-actions">
            <button onClick={() => onOpen('start')} aria-haspopup="dialog">Start work to reply</button>
          </div>
        </div>
      )}
      <form className="reply-composer" onSubmit={sendReply} hidden={status !== 'In progress'}>
        <header>
          <label htmlFor="reply">Reply to {recipient}</label>
          <button type="button" aria-haspopup="dialog" onClick={() => setShowTemplates(true)}>
            Insert template
          </button>
        </header>
        <textarea
          id="reply"
          ref={composer}
          value={draft}
          onChange={(event) => onDraft(event.target.value)}
          placeholder="Write a reply..."
        />
        <div className="reply-actions">
          <button type="button" onClick={() => onOpen('request')} aria-haspopup="dialog">
            Request info
          </button>
          <button type="submit" disabled={!draft.trim()}>Send reply</button>
        </div>
      </form>
      {showTemplates && (
        <InsertTemplateDrawer
          templates={templates}
          category={ticket.category}
          recipient={recipient}
          onInsert={insertText}
          onClose={() => setShowTemplates(false)}
        />
      )}
    </>
  );
}

function ResolutionStatus({ resolution, onAction, onOpen }) {
  const { status, summary, followUp } = resolution;

  return (
    <section className="ticket-status">
      <div className="resolution-summary" role="status">
        <CircleCheck size={19} />
        <div>
          <strong>{status === 'Resolved' ? 'Resolution recorded' : `Ticket ${status.toLowerCase()}`}</strong>
          <small>{summary}</small>
          <small>{followUp} · Local preview</small>
        </div>
      </div>
      <div className="inbox-actions">
        {status === 'Resolved' && (
          <button onClick={() => onAction({ type: 'close' })}>Close ticket</button>
        )}
        {status === 'Reopened' && <button onClick={() => onAction({ type: 'resume' })}>Resume work</button>}
        {status !== 'Resolved' && (
          <button onClick={() => onOpen('history')} aria-haspopup="dialog">View history</button>
        )}
        {status !== 'Reopened' && (
          <button onClick={() => onOpen('reopen')} aria-haspopup="dialog">Reopen with reason</button>
        )}
      </div>
    </section>
  );
}

export default Conversation;
