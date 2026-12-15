import { useState } from 'react';
import { ChevronRight, RotateCcw, Search } from 'lucide-react';
import ArticleDrawer from '../components/ArticleDrawer';
import QueuePagination from '../components/QueuePagination';
import { articleCategories } from '../sampleArticles';
import './TicketQueue.css';
import './HelpCentre.css';

const pageSize = 6;
const defaultFilters = { search: '', category: '', status: '', order: 'newest' };
const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });

function HelpCentre({ articles, onChange, searchInput }) {
  const [editing, setEditing] = useState(null);
  const [filters, setFilters] = useState(defaultFilters);
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState('');

  function updateFilters(changes) {
    setFilters({ ...filters, ...changes });
    setPage(1);
    setNotice('');
  }

  function saveArticle(article) {
    // A draft replaces only its previous draft. Publishing replaces both versions.
    const remaining = articles.filter((item) => {
      if (item.id !== article.id) return true;
      if (article.status === 'Draft') return item.status !== 'Draft';
      if (article.status === 'Archived') return item.status === 'Draft';
      return false;
    });
    onChange([{ ...article, updated: Date.now(), editor: 'Sam' }, ...remaining]);
    updateFilters(defaultFilters);
    const action = article.status === 'Draft' ? 'Draft saved' : article.status;
    setNotice(`${action} · ${article.title} · Revision ${article.revision}`);
  }

  const query = filters.search.trim().toLowerCase();
  const results = articles.filter((article) => {
    if (filters.category && filters.category !== article.category) return false;
    if (filters.status && filters.status !== article.status) return false;
    const content = [article.title, article.summary, article.body, article.editor].join(' ');
    return content.toLowerCase().includes(query);
  });
  results.sort((a, b) => filters.order === 'newest' ? b.updated - a.updated : a.updated - b.updated);

  const start = (page - 1) * pageSize;
  const rows = results.slice(start, start + pageSize);

  return (
    <main className="ticket-queue help-centre">
      <div className="queue-header">
        <div>
          <h1>Help centre</h1>
          <p>Published content is separate from drafts. Select a row to edit a revision.</p>
        </div>
        <button onClick={() => setEditing({ id: crypto.randomUUID() })}>Write an article</button>
      </div>

      <div className="queue-controls">
        <label className="queue-search">
          <Search size={20} />
          <input
            type="search"
            ref={searchInput}
            aria-label="Search content"
            placeholder="Search content"
            value={filters.search}
            onChange={(event) => updateFilters({ search: event.target.value })}
          />
        </label>
        <div className="queue-filters">
          <select aria-label="Category" value={filters.category}
            onChange={(event) => updateFilters({ category: event.target.value })}>
            <option value="">All categories</option>
            {articleCategories.map((category) => <option key={category}>{category}</option>)}
          </select>
          <select aria-label="Status" value={filters.status}
            onChange={(event) => updateFilters({ status: event.target.value })}>
            <option value="">Status</option>
            <option>Published</option>
            <option>Draft</option>
            <option>Archived</option>
          </select>
          <select aria-label="Last edited" value={filters.order}
            onChange={(event) => updateFilters({ order: event.target.value })}>
            <option value="newest">Last edited</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>
        <button aria-label="Reset filters" title="Reset filters" onClick={() => updateFilters(defaultFilters)}>
          <RotateCcw size={18} />
        </button>
      </div>

      {notice && <p className="article-notice" role="status">{notice}</p>}
      <section className="ticket-table-container" aria-label="Help articles">
        <div className="ticket-table-scroll">
          <table className="ticket-table" aria-label="Help centre content">
            <thead>
              <tr>
                <th>Title</th>
                <th>Category</th>
                <th>Edited by</th>
                <th>Updated</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((article) => (
                <tr key={`${article.id}-${article.status}`}>
                  <th scope="row">
                    <button onClick={() => setEditing(article)}>
                      {article.title}
                      <ChevronRight size={17} />
                    </button>
                  </th>
                  <td>{article.category}</td>
                  <td>{article.editor}</td>
                  <td>{dateFormat.format(article.updated)}</td>
                  <td><span className="article-status" data-status={article.status}>{article.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!rows.length && <p className="queue-empty">No articles match your search or filters.</p>}
        <QueuePagination page={page} pageSize={pageSize} total={results.length} onChange={setPage} />
      </section>

      {editing && (
        <ArticleDrawer
          article={editing}
          revisions={articles.filter((item) => item.id === editing.id)}
          onSave={saveArticle}
          onClose={() => setEditing(null)}
        />
      )}
    </main>
  );
}

export default HelpCentre;
