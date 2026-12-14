import { useEffect, useRef } from 'react';
import { Clock, Image, Paperclip } from 'lucide-react';

function Conversation({ ticket, thread, onDraft, onSend, onViewReferral, onViewHistory }) {
  const messages = useRef(null);
  const composer = useRef(null);
  const { draft = '', replies = [], referral } = thread;
  const recipient = ticket.role === 'Company' ? ticket.name : ticket.name.split(' ')[0];

  useEffect(() => {
    messages.current.scrollTop = messages.current.scrollHeight;
  }, [replies.length]);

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
        {referral ? (
          <span className="inbox-badge referred">Referred</span>
        ) : (
          <span className="inbox-badge">In progress</span>
        )}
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

      {referral && (
        <section className="referral-status">
          <div className="referred" role="status">
            <Clock size={19} />
            <div>
              <strong>Referred to Administration</strong>
              <small>{referral.id} · Awaiting review. The resolution clock is paused.</small>
            </div>
          </div>
          <div className="inbox-actions">
            <button onClick={onViewReferral} aria-haspopup="dialog">View referral</button>
            <button onClick={onViewHistory}>View history</button>
          </div>
        </section>
      )}
      <form className="reply-composer" onSubmit={sendReply} hidden={Boolean(referral)}>
        <header>
          <label htmlFor="reply">Reply to {recipient}</label>
          <button type="button" onClick={() => insertText(`Hi ${recipient}, thanks for reaching out. I’ll check this and update you here.`)}>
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
    </>
  );
}

export default Conversation;
