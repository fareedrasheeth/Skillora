import { useEffect, useRef, useState } from 'react';
import SupportLayout from './features/support/components/SupportLayout.jsx';
import HelpCentre from './features/support/pages/HelpCentre.jsx';
import Inbox from './features/support/pages/Inbox.jsx';
import Referrals from './features/support/pages/Referrals.jsx';
import TicketQueue from './features/support/pages/TicketQueue.jsx';
import { sampleReferrals } from './features/support/sampleReferrals.js';
import { sampleArticles } from './features/support/sampleArticles.js';

const initialThreads = Object.fromEntries(
  sampleReferrals.map((referral) => [referral.ticketId, { read: true, referral }])
);

function App() {
  const searchInput = useRef(null);
  const [page, setPage] = useState('All tickets');
  const [ticketId, setTicketId] = useState(null);
  const [threads, setThreads] = useState(initialThreads);
  const [articles, setArticles] = useState(sampleArticles);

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
        Referrals: () => setPage('Referrals'),
        'Help centre': () => setPage('Help centre'),
      }}
    >
      {page === 'Inbox' && (
        <Inbox
          searchInput={searchInput}
          ticketId={ticketId}
          onSelect={setTicketId}
          threads={threads}
          onUpdate={(id, thread) => setThreads({ ...threads, [id]: thread })}
        />
      )}
      {page === 'Referrals' && (
        <Referrals searchInput={searchInput} threads={threads} onOpen={openTicket} />
      )}
      {page === 'Help centre' && (
        <HelpCentre searchInput={searchInput} articles={articles} onChange={setArticles} />
      )}
      {(page === 'All tickets' || page === 'Assigned to me') && (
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
