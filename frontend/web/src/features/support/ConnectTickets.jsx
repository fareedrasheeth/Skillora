import { useState } from 'react';
import TicketWorkspace from './TicketWorkspace';

// Development entry point until the shared sign-in flow supplies a session.
export default function ConnectTickets() {
  const [session, setSession] = useState(null);
  const [view, setView] = useState('officer');
  const [error, setError] = useState('');

  function connect(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const token = form.get('token').trim();
    try {
      // The subject labels assignments in the UI. Spring validates the token and permissions.
      const payload = token.split('.')[1].replaceAll('-', '+').replaceAll('_', '/');
      const { sub } = JSON.parse(atob(payload));
      if (!sub) throw new Error();
      setError('');
      setSession({
        accountId: sub, officer: view === 'officer', companyId: form.get('companyId')?.trim(),
        getAccessToken: () => token,
      });
    } catch {
      setError('Enter a development JWT with an account subject.');
    }
  }

  if (session) return <TicketWorkspace session={session} onSignOut={() => setSession(null)} />;
  return (
    <main className="ticket-connect">
      <h1>Connect to support</h1>
      <p>Use a development access token. It stays in memory until you sign out or reload.</p>
      <form onSubmit={connect} autoComplete="off">
        <label>Workspace
          <select value={view} onChange={event => setView(event.target.value)}>
            <option value="officer">Officer</option>
            <option value="personal">My tickets</option>
            <option value="company">Company</option>
          </select>
        </label>
        {view === 'company' && <label>Company ID<input name="companyId" required pattern=".*\S.*" /></label>}
        <label>Access token<input type="password" name="token" autoComplete="off" required /></label>
        {error && <p role="alert">{error}</p>}
        <button>Connect</button>
      </form>
      <a href="/">Return to preview</a>
    </main>
  );
}
