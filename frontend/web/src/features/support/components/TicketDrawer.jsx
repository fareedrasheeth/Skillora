import { useId } from 'react';
import { X } from 'lucide-react';
import './TicketDrawer.css';

function TicketDrawer({ dialogRef, title, context, children, action, onSubmit, disabled, busy, keepOpen, onClose, closedBy, workspace = 'Support' }) {
  const id = useId();

  function closeDrawer() {
    dialogRef.current.close();
  }

  function submit(event) {
    event.preventDefault();
    if (!action || disabled) return;

    const form = new FormData(event.currentTarget);
    if (!keepOpen) closeDrawer();
    onSubmit(form);
  }

  return (
    <dialog
      ref={dialogRef}
      closedby={closedBy}
      onClose={onClose}
      onCancel={event => { if (busy) event.preventDefault(); }}
      className="ticket-drawer"
      aria-labelledby={id}
      aria-describedby={`${id}-context`}
    >
      <form onSubmit={submit}>
        <header>
          <span>Skillora / {workspace}</span>
          <button type="button" aria-label="Close drawer" disabled={busy} onClick={closeDrawer}>
            <X size={20} />
          </button>
        </header>
        <h2 id={id}>{title}</h2>
        <p id={`${id}-context`}>{context}</p>
        {children}
        <footer>
          <button type="button" disabled={busy} onClick={closeDrawer}>{action ? 'Dismiss' : 'Close'}</button>
          {action && <button type="submit" disabled={disabled}>{action}</button>}
        </footer>
      </form>
    </dialog>
  );
}

export default TicketDrawer;
