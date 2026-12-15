import { useState } from 'react';
import { ChevronRight, RotateCcw, Search } from 'lucide-react';
import QueuePagination from './QueuePagination';
import '../pages/TicketQueue.css';
import './ContentList.css';

const pageSize = 6;
const defaultFilters = { search: '', category: '', status: '', order: 'newest' };
const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });

function ContentList({
  title, description, createLabel, items, categories, statuses, searchInput, onSave, editor: Editor,
}) {
  const [editing, setEditing] = useState(null);
  const [filters, setFilters] = useState(defaultFilters);
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState('');

  function updateFilters(changes) {
    setFilters({ ...filters, ...changes });
    setPage(1);
    setNotice('');
  }

  function saveItem(item) {
    const message = onSave({ ...item, updated: Date.now(), editor: 'Sam' });
    updateFilters(defaultFilters);
    setNotice(message);
  }

  const query = filters.search.trim().toLowerCase();
  const results = items.filter((item) => {
    if (filters.category && filters.category !== item.category) return false;
    if (filters.status && filters.status !== item.status) return false;
    const content = [item.title, item.summary, item.body, item.editor].join(' ');
    return content.toLowerCase().includes(query);
  });
  results.sort((a, b) => filters.order === 'newest' ? b.updated - a.updated : a.updated - b.updated);

  const start = (page - 1) * pageSize;
  const rows = results.slice(start, start + pageSize);

  return (
    <main className="ticket-queue content-list">
      <div className="queue-header">
        <div>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
        <button onClick={() => setEditing({ id: crypto.randomUUID() })}>{createLabel}</button>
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
            {categories.map((category) => <option key={category}>{category}</option>)}
          </select>
          <select aria-label="Status" value={filters.status}
            onChange={(event) => updateFilters({ status: event.target.value })}>
            <option value="">Status</option>
            {statuses.map((status) => <option key={status}>{status}</option>)}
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

      {notice && <p className="content-notice" role="status">{notice}</p>}
      <section className="ticket-table-container" aria-label={title}>
        <div className="ticket-table-scroll">
          <table className="ticket-table" aria-label={`${title} content`}>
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
              {rows.map((item) => (
                <tr key={`${item.id}-${item.status}`}>
                  <th scope="row">
                    <button onClick={() => setEditing(item)}>
                      {item.title}
                      <ChevronRight size={17} />
                    </button>
                  </th>
                  <td>{item.category}</td>
                  <td>{item.editor}</td>
                  <td>{dateFormat.format(item.updated)}</td>
                  <td><span className="content-status" data-status={item.status}>{item.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!rows.length && <p className="queue-empty">No results match your search or filters.</p>}
        <QueuePagination page={page} pageSize={pageSize} total={results.length} onChange={setPage} />
      </section>

      {editing && (
        <Editor item={editing} items={items} onSave={saveItem} onClose={() => setEditing(null)} />
      )}
    </main>
  );
}

export default ContentList;
