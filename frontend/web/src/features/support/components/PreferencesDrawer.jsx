import { useEffect, useRef, useState } from 'react';
import { Circle, CircleCheck } from 'lucide-react';
import TicketDrawer from './TicketDrawer';
import './PreferencesDrawer.css';

function PreferencesDrawer({ draft, theme, onChange, onSave, onClose, onSignOut }) {
  const dialog = useRef(null);
  const [error, setError] = useState('');

  useEffect(() => {
    dialog.current.showModal();
  }, []);

  function save() {
    if (onSave()) dialog.current.close();
    else setError('Could not save preferences. Allow site storage and try again.');
  }

  function signOut() {
    if (window.confirm('Sign out and clear this demo session? Ticket changes and unsaved drafts will be lost.')) {
      onSignOut();
    }
  }

  return (
    <TicketDrawer
      dialogRef={dialog}
      title="Preferences"
      context="Personal details and alerts for the signed-in account. Access changes require Administration."
      action="Save preferences"
      closedBy="any"
      keepOpen
      onSubmit={save}
      onClose={onClose}
    >
      <fieldset className="officer-preferences">
        <AlertOption
          title="Email updates"
          description="Assignments and case decisions"
          checked={draft.email}
          onChange={(email) => onChange({ ...draft, email })}
        />
        <AlertOption
          title="In-app reminders"
          description="Response deadlines and unread messages"
          checked={draft.reminders}
          onChange={(reminders) => onChange({ ...draft, reminders })}
        />
        <label className="display-language">
          Display language
          <input readOnly value="English" />
        </label>
        <div className="theme-options" role="group" aria-label="Appearance">
          {['light', 'dark'].map((mode) => (
            <button
              key={mode}
              type="button"
              aria-pressed={theme === mode}
              onClick={() => onChange({ ...draft, theme: mode })}
            >
              {mode === 'light' ? 'Light' : 'Dark'}
            </button>
          ))}
        </div>
        <button type="button" className="sign-out" onClick={signOut}>Sign out</button>
        {error && <span role="alert">{error}</span>}
      </fieldset>
    </TicketDrawer>
  );
}

function AlertOption({ title, description, checked, onChange }) {
  const Icon = checked ? CircleCheck : Circle;
  return (
    <button type="button" className="alert-option" aria-pressed={checked} onClick={() => onChange(!checked)}>
      <Icon size={24} />
      <span>{title}<small>{description}</small></span>
    </button>
  );
}

export default PreferencesDrawer;
