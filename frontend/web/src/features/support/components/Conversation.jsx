import { useEffect, useRef, useState } from 'react';
import { CircleCheck, Clock, Image, Paperclip } from 'lucide-react';
import { InsertTemplateDrawer } from './TemplateDrawer';

function Conversation({ ticket, thread, templates, onStart, onDraft, onSend, onViewReferral, onResumeReferral, onViewHistory, onUpdateResolution }) {
  const messages = useRef(null);
  const composer = useRef(null);
  const [showTemplates, setShowTemplates] = useState(false);
  const { draft = '', replies = [], referral, resolution } = thread;
  const status = thread.awaitingStart ? 'Assigned' : resolution?.status ?? (referral ? 'Referred' : 'In progress');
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
    onSend(draft.trim());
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
        {replies.map((reply, index) => (
          <div className="outgoing-message" key={index}>
            {reply}
            <small>Local preview</small>
          </div>
        ))}
      </div>

      {resolution && (
        <ResolutionStatus resolution={resolution} onUpdate={onUpdateResolution} onViewHistory={onViewHistory} />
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
            {referral.status === 'Returned' && <button onClick={onResumeReferral}>Resume work</button>}
            <button onClick={onViewReferral} aria-haspopup="dialog">View referral</button>
            {referral.status !== 'Returned' && <button onClick={onViewHistory}>View history</button>}
          </div>
        </section>
      )}
      {thread.awaitingStart && (
        <div className="ticket-status">
          <strong>Assigned to you</strong>
          <small>Start work to reply, refer the ticket or record a resolution.</small>
          <div className="inbox-actions">
            <button onClick={onStart}>Start work to reply</button>
          </div>
        </div>
      )}
      <form className="reply-composer" onSubmit={sendReply} hidden={Boolean(thread.awaitingStart || referral || resolution)}>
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
          <button type="button" onClick={() => insertText('Could you share more details about the issue?')}>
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

function ResolutionStatus({ resolution, onUpdate, onViewHistory }) {
  const [showReason, setShowReason] = useState(false);
  const { status, summary, followUp } = resolution;

  function reopen(event) {
    event.preventDefault();
    const reason = new FormData(event.currentTarget).get('reason').trim();
    if (!reason) return;
    setShowReason(false);
    onUpdate({ ...resolution, status: 'Reopened' }, `Reopened — ${reason}`);
  }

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
      {showReason ? (
        <form onSubmit={reopen}>
          <input name="reason" aria-label="Reason for reopening" placeholder="Reason for reopening" required pattern=".*\S.*" />
          <div className="inbox-actions">
            <button type="submit">Reopen ticket</button>
            <button type="button" onClick={() => setShowReason(false)}>Cancel</button>
          </div>
        </form>
      ) : (
        <div className="inbox-actions">
          {status === 'Resolved' && (
            <button onClick={() => onUpdate({ ...resolution, status: 'Closed' }, 'Closed ticket')}>Close ticket</button>
          )}
          {status === 'Reopened' && <button onClick={() => onUpdate(null, 'Resumed work')}>Resume work</button>}
          {status !== 'Resolved' && <button onClick={onViewHistory}>View history</button>}
          {status !== 'Reopened' && <button onClick={() => setShowReason(true)}>Reopen with reason</button>}
        </div>
      )}
    </section>
  );
}

export default Conversation;
