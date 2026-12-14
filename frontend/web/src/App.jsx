import { useEffect, useRef, useState } from 'react';
import SupportLayout from './features/support/components/SupportLayout.jsx';
import Inbox from './features/support/pages/Inbox.jsx';
import TicketQueue from './features/support/pages/TicketQueue.jsx';

function App() {
  const searchInput = useRef(null);
  const [page, setPage] = useState('All tickets');
  const [ticketId, setTicketId] = useState(null);
  const [threads, setThreads] = useState({});

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);

  function openTicket(id) {
    setTicketId(id);
    setThreads({ ...threads, [id]: { ...threads[id], read: true } });
    setPage('Inbox');
  }

  return (
    <SupportLayout
      title={page}
      searchInput={searchInput}
      onNavigate={{
        Inbox: () => setPage('Inbox'),
        'All tickets': () => setPage('All tickets'),
        'Assigned to me': () => setPage('Assigned to me'),
      }}
    >
      {page === 'Inbox' ? (
        <Inbox
          searchInput={searchInput}
          ticketId={ticketId}
          onSelect={setTicketId}
          threads={threads}
          onUpdate={(id, thread) => setThreads({ ...threads, [id]: thread })}
        />
      ) : (
        <TicketQueue
          key={page}
          searchInput={searchInput}
          title={page}
          onOpen={openTicket}
          threads={threads}
        />
      )}
    </SupportLayout>
  );
}

export default App;
