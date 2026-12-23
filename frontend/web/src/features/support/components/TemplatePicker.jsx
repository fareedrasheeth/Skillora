import * as React from 'react';
import { ArrowDownLeft } from 'lucide-react';
import { ticketHooks } from '@skillora/shared/hooks/support';
import TicketDrawer from './TicketDrawer';
import './TemplatePicker.css';

const { useResource } = ticketHooks(React);

export default function TemplatePicker({ api, categoryId, onClose, onInsert }) {
  const dialog = React.useRef(null);
  const [query, setQuery] = React.useState({ categoryId, page: 0, size: 6, active: true });
  const [revision, setRevision] = React.useState(0);
  const { data, error, loading } = useResource(api, 'templates', query, revision);
  React.useEffect(() => { dialog.current.showModal(); }, []);

  return (
    <TicketDrawer dialogRef={dialog} title="Use a template" onClose={onClose}
      context="Select a reply to add it to your draft. You can edit it before sending.">
      <label>Search templates
        <input type="search" placeholder="Search titles and replies" value={query.q || ''}
          onChange={event => setQuery({ ...query, q: event.target.value, page: 0 })} />
      </label>
      <label>Category
        <select value={query.categoryId} onChange={event => setQuery({ ...query, categoryId: event.target.value, page: 0 })}>
          <option value={categoryId}>This ticket’s category</option>
          <option value="">All categories</option>
        </select>
      </label>
      <div className="template-results">
        {loading && <p role="status">Searching templates…</p>}
        {error && <p role="alert">{error.message} <button type="button"
          onClick={() => setRevision(revision + 1)}>Retry</button></p>}
        {data?.totalItems === 0 && <p>No matches. Try a different search or choose all categories.</p>}
        {data?.items.map(item => (
          <button className="template-result" type="button" key={item.id} onClick={() => onInsert(item)}>
            <strong>{item.title}</strong><ArrowDownLeft size={18} /><span>{item.body}</span>
          </button>
        ))}
        {data && data.totalItems > data.size && <div className="thread-tools">
          <button type="button" disabled={!query.page} onClick={() => setQuery({ ...query, page: query.page - 1 })}>Previous</button>
          <span>Page {query.page + 1} of {Math.ceil(data.totalItems / data.size)}</span>
          <button type="button" disabled={(query.page + 1) * data.size >= data.totalItems}
            onClick={() => setQuery({ ...query, page: query.page + 1 })}>Next</button>
        </div>}
      </div>
    </TicketDrawer>
  );
}
