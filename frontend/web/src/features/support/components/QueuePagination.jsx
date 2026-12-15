import { ChevronLeft, ChevronRight } from 'lucide-react';

function QueuePagination({ page, pageSize, total, onChange }) {
  const start = (page - 1) * pageSize;
  const end = Math.min(start + pageSize, total);
  const count = end - start;

  return (
    <footer className="queue-pages">
      <span role="status">{count} {count === 1 ? 'record' : 'records'} shown</span>
      {total > 0 && (
        <>
          <button disabled={page === 1} aria-label="Previous page" onClick={() => onChange(page - 1)}>
            <ChevronLeft size={18} />
          </button>
          <strong>{count === 1 ? end : `${start + 1}–${end}`} of {total}</strong>
          <button disabled={end >= total} aria-label="Next page" onClick={() => onChange(page + 1)}>
            <ChevronRight size={18} />
          </button>
        </>
      )}
    </footer>
  );
}

export default QueuePagination;
