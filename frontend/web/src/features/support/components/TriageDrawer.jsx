import { useEffect, useRef, useState } from 'react';
import { Clock } from 'lucide-react';
import TicketDrawer from './TicketDrawer';
import { currentOfficer, otherOfficers, priorities, ticketCategories } from '../sampleTickets';

function TriageDrawer({ ticket, onSave, onClose }) {
  const dialog = useRef(null);
  const open = ticket.assignment === 'Unassigned';
  const [assignment, setAssignment] = useState(open ? 'You' : ticket.assignment);
  const [category, setCategory] = useState(ticket.category);
  const [priority, setPriority] = useState(ticket.priority);
  const [error, setError] = useState('');
  const changingOwner = assignment !== ticket.assignment;
  const changed = changingOwner || category !== ticket.category || priority !== ticket.priority;

  useEffect(() => {
    dialog.current.showModal();
  }, []);

  function submit(form) {
    const failure = onSave({
      assignment, category, priority,
      reason: form.get('reason').trim(),
      expectedVersion: ticket.version ?? 0,
    });
    if (failure) setError(failure);
    else dialog.current.close();
  }

  let action = 'Save changes';
  if (open && changingOwner) action = assignment === 'You' ? 'Claim ticket' : 'Assign ticket';
  if (!open && changingOwner) action = 'Reassign ticket';

  const owner = ticket.assignment === 'You' ? currentOfficer.name : ticket.assignment;
  const context = open
    ? `${ticket.id} · ${ticket.reference} · Unassigned. Claim this ticket for yourself or update its queue details.`
    : `${ticket.id} · Assigned to ${owner}. Reassignment keeps the current ticket status.`;

  return (
    <TicketDrawer
      dialogRef={dialog}
      title="Triage & assignment"
      context={context}
      action={action}
      disabled={!changed || Boolean(error)}
      keepOpen
      onSubmit={submit}
      onClose={onClose}
    >
      <fieldset disabled={Boolean(error)}>
        <label>
          Category
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            {ticketCategories.map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
        <label>
          Priority
          <select value={priority} onChange={(event) => setPriority(event.target.value)}>
            {priorities.map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
        <label>
          Assign to
          <select value={assignment} disabled={!currentOfficer.canManageQueue}
            onChange={(event) => setAssignment(event.target.value)}>
            {open && currentOfficer.canManageQueue && <option>Unassigned</option>}
            <option value="You">{currentOfficer.name} (you)</option>
            {otherOfficers.map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
        <label>
          Reason (optional)
          <input name="reason" placeholder="Why are you making this change?" />
        </label>
      </fieldset>
      <div className="drawer-notice triage-notice">
        <Clock size={19} />
        <div>
          <strong>Changes are logged</strong>
          <small>
            {ticket.assignment === 'You' && changingOwner
              ? 'You will lose access to this conversation when you reassign the ticket.'
              : 'Only the assigned officer can reply. Assigning another officer requires queue management access.'}
          </small>
        </div>
      </div>
      {error && <p role="alert">{error}</p>}
    </TicketDrawer>
  );
}

export default TriageDrawer;
