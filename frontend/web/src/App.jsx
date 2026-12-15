import { useMemo, useState } from 'react';
import { createApiClient, getTheme, useApiConnection } from '@skillora/shared';
import './App.css';

const roles = [
  {
    id: 'support',
    name: 'Customer Support Officer',
    description: 'Support queues, ticket conversations, and referrals.',
    initials: 'CS',
  },
  {
    id: 'admin',
    name: 'Administrator',
    description: 'Governance reviews, verification, and platform oversight.',
    initials: 'AD',
  },
  {
    id: 'company',
    name: 'Company',
    description: 'Hiring, teams, and workforce operations.',
    initials: 'CO',
  },
];

const apiClient = createApiClient({
  baseUrl: import.meta.env.VITE_API_BASE_URL || '/api/v1',
});

function ConnectionStatus({ connection }) {
  const label = {
    checking: 'Checking API connection',
    connected: 'API connected',
    disconnected: 'API unavailable',
  }[connection.status];

  return (
    <section className={`connection-card connection-card--${connection.status}`} aria-live="polite">
      <span className="connection-indicator" aria-hidden="true" />
      <div className="connection-copy">
        <strong>{label}</strong>
        <span>
          {connection.status === 'connected'
            ? 'The health endpoint responded successfully.'
            : connection.status === 'checking'
              ? 'Checking the configured /api/v1/health endpoint.'
              : connection.error}
        </span>
      </div>
      {connection.status === 'disconnected' && (
        <button className="button button--quiet" onClick={connection.retry} type="button">
          Retry
        </button>
      )}
    </section>
  );
}

function App() {
  const [selectedRole, setSelectedRole] = useState(roles[0]);
  const connection = useApiConnection(apiClient);
  const theme = getTheme('work', 'light');

  const themeStyle = useMemo(() => ({
    '--color-background': theme.background,
    '--color-surface': theme.surface,
    '--color-surface-muted': theme.surfaceMuted,
    '--color-text': theme.text,
    '--color-text-muted': theme.textMuted,
    '--color-border': theme.border,
    '--color-primary': theme.primary,
    '--color-accent': theme.accent,
    '--color-success': theme.success,
    '--color-danger': theme.danger,
    '--color-on-primary': theme.onPrimary,
  }), [theme]);

  return (
    <main className="app-shell" style={themeStyle}>
      <header className="topbar">
        <a className="brand" href="/" aria-label="Skillora home">
          <span className="brand-mark" aria-hidden="true">S</span>
          <span>skillora</span>
        </a>
        <span className="environment-label">Development workspace</span>
      </header>

      <section className="intro" aria-labelledby="page-title">
        <p className="eyebrow">One platform, every role</p>
        <h1 id="page-title">Choose a workspace preview</h1>
        <p className="intro-copy">
          Start with a role preview while the authenticated workflows are being built.
        </p>
      </section>

      <section className="workspace-grid" aria-label="Available workspace previews">
        <div className="role-list">
          {roles.map((role) => (
            <button
              aria-pressed={selectedRole.id === role.id}
              className={`role-card${selectedRole.id === role.id ? ' role-card--selected' : ''}`}
              key={role.id}
              onClick={() => setSelectedRole(role)}
              type="button"
            >
              <span className="role-avatar" aria-hidden="true">{role.initials}</span>
              <span className="role-card-copy">
                <strong>{role.name}</strong>
                <span>{role.description}</span>
              </span>
              <span className="role-chevron" aria-hidden="true">›</span>
            </button>
          ))}
        </div>

        <aside className="preview-panel" aria-live="polite">
          <span className="preview-label">Workspace preview</span>
          <div className="preview-icon" aria-hidden="true">{selectedRole.initials}</div>
          <h2>{selectedRole.name}</h2>
          <p>{selectedRole.description}</p>
          <div className="preview-notice">
            <span className="notice-dot" aria-hidden="true" />
            Preview only - this does not sign you in or grant permissions.
          </div>
        </aside>
      </section>

      <ConnectionStatus connection={connection} />

      <footer className="page-footer">
        <span>Skillora workspace foundation</span>
        <span>Client access is not authorization</span>
      </footer>
    </main>
  );
}

export default App;
