import { useEffect, useRef, useState } from 'react';
import { label, priorities } from '@skillora/shared/contracts/support';
import TicketDrawer from './TicketDrawer';

const uuid = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}';

export default function TicketEditor({
  type, ticket, action, api, submit, categories, companyId, accountId, saving, onSave, onClose,
}) {
  const dialog = useRef(null);
  const [mode, setMode] = useState(type);
  const [error, setError] = useState('');
  const [file, setFile] = useState(null);
  const [target, setTarget] = useState(ticket?.assigneeId ? 'other' : 'me');
  const title = { create: 'New ticket', assign: 'Assignment', triage: 'Priority and category' }[mode] || action?.name;

  useEffect(() => { dialog.current.showModal(); }, []);

  function save(form) {
    setError('');
    const value = name => form.get(name)?.trim() || undefined;
    const reason = value('reason');
    if (mode === 'create') {
      const subject = value('subject');
      const description = value('description');
      if (!subject || !description) return setError('Enter a subject and description.');
      const draft = { subject, description, categoryId: value('categoryId'), companyId, file };
      onSave(() => submit(draft), setError);
    } else if (mode === 'assign') {
      const officerId = target === 'other' ? value('officerId') : ticket.assigneeId ? accountId : undefined;
      onSave(() => api.assign(ticket, officerId, reason), setError);
    } else if (mode === 'triage') {
      const priority = value('priority') === ticket.priority ? undefined : value('priority');
      const categoryId = value('categoryId') === ticket.categoryId ? undefined : value('categoryId');
      if (!priority && !categoryId) return setError('Change priority or category before saving.');
      onSave(() => api.triage(ticket, { categoryId, priority, reason }), setError);
    } else {
      if (action.field && !value(action.field)) return setError('Complete the required field.');
      onSave(() => api.transition(ticket, { to: action.to, reason, resolution: value('resolution') }), setError);
    }
  }

  return (
    <TicketDrawer dialogRef={dialog} title={title} keepOpen disabled={saving} busy={saving}
      context={ticket?.id || (companyId ? 'Company ' + companyId : 'Send a request to support.')}
      action={saving ? 'Saving…' : mode === 'assign' && !ticket.assigneeId && target === 'me' ? 'Claim ticket' :
        mode === 'create' ? 'Create ticket' : action?.name || 'Save changes'}
      onSubmit={save} onClose={onClose}>
      <fieldset disabled={saving}>
        {['assign', 'triage'].includes(type) && (
          <label>Update
            <select value={mode} onChange={event => { setMode(event.target.value); setError(''); }}>
              <option value="assign">Assignment</option>
              <option value="triage">Priority and category</option>
            </select>
          </label>
        )}
        {mode === 'assign' && (
          <>
            <label>Assign to
              <select value={target} onChange={event => setTarget(event.target.value)}>
                {ticket.assigneeId !== accountId && <option value="me">You</option>}
                <option value="other">Another officer</option>
              </select>
            </label>
            {target === 'other' && (
              <label>Officer ID<input name="officerId" required pattern={uuid} title="Enter the officer’s account UUID" /></label>
            )}
            <small>Assigning another officer or transferring a ticket requires queue management access.</small>
          </>
        )}
        {mode === 'triage' && (
          <label>Priority
            <select name="priority" defaultValue={ticket.priority}>
              {priorities.map(priority => <option key={priority} value={priority}>{label(priority)}</option>)}
            </select>
          </label>
        )}
        {['triage', 'create'].includes(mode) && (
          <label>Category
            <select name="categoryId" required defaultValue={ticket?.categoryId || ''}>
              <option disabled value="">Choose a category</option>
              {ticket && !categories.some(item => item.id === ticket.categoryId) &&
                <option value={ticket.categoryId}>{ticket.categoryName || ticket.categoryId}</option>}
              {categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
        )}
        {mode === 'create' ? (
          <>
            <label>Subject<input name="subject" required /></label>
            <label>Description<textarea name="description" required rows={5} /></label>
            <label>Attachment (PDF, PNG or JPEG)
              <input type="file" accept="application/pdf,image/png,image/jpeg"
                onChange={event => setFile(event.target.files[0])} />
            </label>
          </>
        ) : action?.field === 'resolution' ? (
          <label>Resolution summary<textarea name="resolution" required rows={5} /></label>
        ) : (
          <label>{action?.field === 'reason' ? 'Reason' : 'Reason (optional)'}
            <input name="reason" required={action?.field === 'reason'} />
          </label>
        )}
      </fieldset>
      {error && <p role="alert">{error}</p>}
    </TicketDrawer>
  );
}
