import * as React from 'react';
import { Download, MessageSquareText, Paperclip, Send } from 'lucide-react';
import { insertTemplate } from '@skillora/shared/api/support';
import TemplatePicker from './TemplatePicker';
import { finished } from '@skillora/shared/contracts/support';
import { ticketHooks } from '@skillora/shared/hooks/support';
import './TicketConversation.css';

const { useConversation } = ticketHooks(React);

export default function TicketConversation({ api, ticket, accountId, officer, refresh }) {
  const thread = useConversation(api, ticket, refresh);
  const { history, busy } = thread;
  const [error, setError] = React.useState('');
  const [picking, setPicking] = React.useState(false);
  const reply = React.useRef(null);
  const canUseTemplates = officer && ticket.assigneeId === accountId && !finished(ticket);

  async function download(fileId) {
    setError('');
    try {
      const { bytes, fileName } = await api.download(ticket.id, fileId);
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' }));
      link.download = fileName;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } catch (failure) {
      setError(failure.message);
      refresh();
    }
  }

  function attachments(ids) {
    return ids.map((id, index) => (
      <button key={id} onClick={() => download(id)}>
        <Download size={16} /> Download attachment {index + 1}
      </button>
    ));
  }

  return (
    <div className="ticket-thread">
      {attachments(ticket.fileIds)}
      <div className="thread-tools">
        <h3>Conversation</h3>
        {history && <span role="status">{history.unread} unread</span>}
        {thread.markRead && <button disabled={busy} onClick={thread.markRead}>Mark through this page as read</button>}
      </div>
      {thread.loading && <small>Loading messages…</small>}
      {history?.totalItems === 0 && <small>No replies yet.</small>}
      {thread.previous && <button onClick={thread.previous}>Earlier messages</button>}
      {history?.items.map(message => {
        const mine = message.senderId === accountId;
        return (
          <div key={message.id} className="thread-message" data-mine={mine}>
            <small>{mine ? 'You' : message.senderId === ticket.creatorId ? 'Requester' : 'Support'}
              {' · '}<time dateTime={message.sentAt}>{new Date(message.sentAt).toLocaleString()}</time>
            </small>
            {message.body && <p>{message.body}</p>}
            {attachments(message.fileIds)}
          </div>
        );
      })}
      {thread.latest && <div className="thread-tools">
        {thread.next && <button onClick={thread.next}>Newer messages</button>}
        <button onClick={thread.latest}>Jump to latest</button>
      </div>}
      {canUseTemplates && <button className="template-trigger" type="button" disabled={busy}
        aria-haspopup="dialog" onClick={() => setPicking(true)}>
        <MessageSquareText size={16} /> Use a template
      </button>}
      {canUseTemplates && picking && <TemplatePicker api={api} categoryId={ticket.categoryId}
        onClose={() => setPicking(false)} onInsert={template => {
          thread.setBody(current => insertTemplate(current, template));
          setPicking(false);
          requestAnimationFrame(() => reply.current?.focus());
        }} />}
      {finished(ticket) ? <small>Reopen this ticket to reply.</small> : (
        <form onSubmit={event => { event.preventDefault(); if (thread.canSend) thread.send(); }}>
          <textarea ref={reply} aria-label="Reply" rows={3} placeholder="Write a reply…" disabled={busy}
            value={thread.body} onChange={event => thread.setBody(event.target.value)} />
          {officer && ticket.assigneeId === accountId && ticket.status === 'IN_PROGRESS' &&
            <label><input type="checkbox" checked={thread.requestAdditionalInfo} disabled={busy}
              onChange={event => thread.setRequestInfo(event.target.checked)} /> Request more information</label>}
          <div className="thread-tools">
            {thread.file ? <button type="button" disabled={busy} onClick={() => thread.setFile(null)}>
              Remove {thread.file.name}
            </button> : <label className="thread-attach">
              <Paperclip size={16} /> PDF, PNG or JPEG
              <input type="file" accept="application/pdf,image/png,image/jpeg" disabled={busy}
                onChange={event => thread.setFile(event.target.files[0])} />
            </label>}
            <button type="submit" disabled={!thread.canSend}><Send size={16} /> Send reply</button>
          </div>
        </form>
      )}
      {(thread.error || error) && <p role="alert">{thread.error || error}</p>}
    </div>
  );
}
