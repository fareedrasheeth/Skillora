import * as React from 'react';
import { useState } from 'react';
import { ChevronRight, RefreshCw, Search } from 'lucide-react';
import { ticketHooks } from '@skillora/shared/hooks/support';
import { label } from '@skillora/shared/contracts/support';
import ContentEditor from './ContentEditor';
import QueuePagination from './QueuePagination';
import './HelpWorkspace.css';

const { useResource } = ticketHooks(React);

function Pages({ data, onPage }) {
  if (!data.items.length) {
    return data.page > 0 ? <button className="help-action" onClick={() => onPage(0)}>First page</button>
      : <p className="queue-empty">No matches found.</p>;
  }
  return <QueuePagination page={data.page + 1} pageSize={data.size} total={data.totalItems}
    onChange={number => onPage(number - 1)} />;
}

function History({ api, id, revision }) {
  const [page, setPage] = useState(0);
  const { data, error } = useResource(api, 'revisions', { id, page }, revision);
  if (error) return <p role="alert">{error.message}</p>;
  if (!data) return <p role="status">Loading history…</p>;
  return (
    <section aria-label="Revision history">
      {data.items.map(entry => (
        <details key={entry.revision}>
          <summary>Revision {entry.revision} · {entry.title} · {new Date(entry.createdAt).toLocaleString()}</summary>
          <p className="help-text">{entry.content}</p>
        </details>
      ))}
      <Pages data={data} onPage={setPage} />
    </section>
  );
}

function Article({ api, article, manage, officer, edit, run, busy, revision }) {
  const [history, setHistory] = useState(false);
  return (
    <article className="help-panel">
      <small>Revision {article.revision} {manage && '· ' + label(article.status)}
        {article.hasDraft && article.status !== 'DRAFT' && ' · Showing draft'}</small>
      <h2>{article.title}</h2>
      <p className="help-text">{article.content}</p>
      {manage && <div className="help-actions">
        <button className="help-action" disabled={busy} onClick={() => edit(article)}>Edit article</button>
        {article.hasDraft && <button className="help-action" disabled={busy}
          onClick={() => run(() => api.publication(article, 'PUBLISH'), 'Article published.')}>Publish draft</button>}
        {article.status === 'PUBLISHED' && <button className="help-action" disabled={busy}
          onClick={() => run(() => api.publication(article, 'ARCHIVE'), 'Article archived.')}>Archive</button>}
        <button className="help-action" aria-expanded={history} onClick={() => setHistory(!history)}>Revision history</button>
      </div>}
      {manage && history && <History api={api} id={article.id} revision={revision} />}
      {!officer && <div className="help-actions">
        <strong>Was this helpful?</strong>
        {[true, false].map(value => <button key={String(value)} className="help-action" disabled={busy}
          aria-pressed={article.helpful === value}
          onClick={() => run(() => api.vote(article, value), 'Thanks for your feedback.')}>{value ? 'Yes' : 'No'}</button>)}
      </div>}
    </article>
  );
}

export default function HelpWorkspace({ page, api, officer, ticketCategories, search }) {
  const templates = page.content === 'templates';
  const kind = templates ? 'template' : 'article';
  const [revision, setRevision] = useState(0);
  const [filters, setFilters] = useState({ page: 0 });
  const [id, setId] = useState(null);
  const [editor, setEditor] = useState(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const permissions = useResource(api, officer ? 'helpPermissions' : null, null, revision);
  const manage = permissions.data?.canManage === true;
  const scope = manage ? 'management' : undefined;
  const helpCategories = useResource(api, !templates && !permissions.loading ? 'helpCategories' : null, scope, revision);
  const categories = templates ? ticketCategories : helpCategories;
  const options = categories.data ?? [];
  const categoryName = key => options.find(option => option.id === key)?.name ?? 'Unavailable category';
  const query = { ...filters, size: 8, scope: templates ? undefined : scope,
    active: templates && manage ? filters.active : undefined };
  const results = useResource(api, !id && !permissions.loading ? page.content : null, query, revision);
  const detail = useResource(api, id ? 'article' : null, { id, scope }, revision);
  const error = permissions.error || categories.error || results.error || detail.error;
  const refresh = () => setRevision(value => value + 1);
  const edit = item => setEditor({ kind, item });

  function filter(change) {
    setId(null);
    setNotice('');
    setFilters({ ...filters, page: 0, ...change });
  }

  async function run(operation, message) {
    setBusy(true);
    try {
      await operation();
      setNotice(message);
    } catch (failure) {
      setNotice(failure.message);
    } finally {
      setBusy(false);
      refresh();
    }
  }

  function saved(item) {
    if (editor.kind === 'article') setId(item.id);
    if (editor.kind === 'template') filter({ q: '', categoryId: '', active: String(item.active) });
    setNotice(editor.kind === 'article' ? 'Draft saved.' : 'Changes saved.');
    setEditor(null);
    refresh();
  }

  return (
    <main className="ticket-queue connected-tickets help-workspace">
      <header className="queue-header">
        <div>
          <h1>{page.label}</h1>
          <p>{templates ? 'Find reusable replies for your ticket conversations.' : manage
            ? 'Manage drafts and published guidance.' : 'Find answers by topic or keyword.'}</p>
        </div>
        {id ? <button onClick={() => { setId(null); setNotice(''); }}>Back to articles</button>
          : manage && <button onClick={() => edit()}>New {kind}</button>}
      </header>
      <div className="queue-controls">
        <label className="queue-search">
          <Search size={20} />
          <input ref={search} type="search" aria-label={'Search ' + page.content} placeholder={'Search ' + page.content}
            value={filters.q ?? ''} onChange={event => filter({ q: event.target.value })} />
        </label>
        <div className="queue-filters">
          <select aria-label="Category" value={filters.categoryId ?? ''}
            onChange={event => filter({ categoryId: event.target.value })}>
            <option value="">All categories</option>
            {options.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
          {templates && manage && <select aria-label="Template status" value={filters.active ?? 'true'}
            onChange={event => filter({ active: event.target.value })}>
            <option value="true">Active</option><option value="false">Inactive</option>
          </select>}
        </div>
      </div>
      <div className="ticket-refresh">
        <span role="status">{permissions.loading || results.loading || detail.loading ? 'Loading…' : notice}</span>
        <button onClick={refresh} disabled={busy}><RefreshCw size={16} /> Refresh</button>
      </div>
      {error && <p role="alert">{error.status === 404 ? 'This content is no longer available.' : error.message}</p>}
      {manage && !templates && !id && <details className="help-panel">
        <summary>Manage categories</summary>
        <div className="help-actions">
          <button className="help-action" onClick={() => setEditor({ kind: 'category' })}>New category</button>
          {options.map(option => <button key={option.id} className="help-action"
            onClick={() => setEditor({ kind: 'category', item: option })}>
            Edit {option.name}{!option.active && ' (inactive)'}
          </button>)}
        </div>
      </details>}
      {detail.data && <Article key={id} api={api} article={detail.data} officer={officer}
        manage={manage} edit={edit} run={run} busy={busy} revision={revision} />}
      {results.data && <section className="help-panel" aria-label={page.label}>
        {results.data.items.map(item => templates ? (
          <article key={item.id} className="help-row">
            <div><small>{categoryName(item.categoryId)}</small><h2>{item.title}</h2><p className="help-text">{item.body}</p></div>
            {manage && <div className="help-actions">
              <button className="help-action" disabled={busy} onClick={() => edit(item)}>Edit template</button>
              <button className="help-action" disabled={busy}
                onClick={() => run(() => api.saveTemplate(item, { active: !item.active }),
                  item.active ? 'Template retired.' : 'Template activated.')}>
                {item.active ? 'Retire' : 'Activate'}
              </button>
            </div>}
          </article>
        ) : (
          <button key={item.id} className="help-row" onClick={() => { setId(item.id); setNotice(''); }}>
            <span><small>{categoryName(item.categoryId)} {manage && '· ' + label(item.status)}
              {item.hasDraft && item.status !== 'DRAFT' && ' · Pending draft'}</small>
              <strong>{item.title}</strong></span>
            <ChevronRight size={18} />
          </button>
        ))}
        <Pages data={results.data} onPage={number => filter({ page: number })} />
      </section>}
      {editor && manage && <ContentEditor {...editor} api={api} categories={options}
        onClose={() => setEditor(null)} onSaved={saved} refresh={refresh} />}
    </main>
  );
}
