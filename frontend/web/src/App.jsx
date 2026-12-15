import { useEffect, useRef, useState } from 'react';
import SupportLayout from './features/support/components/SupportLayout.jsx';
import Feedback from './features/support/pages/Feedback.jsx';
import HelpCentre from './features/support/pages/HelpCentre.jsx';
import Inbox from './features/support/pages/Inbox.jsx';
import Referrals from './features/support/pages/Referrals.jsx';
import ReplyTemplates from './features/support/pages/ReplyTemplates.jsx';
import Reports from './features/support/pages/Reports.jsx';
import TicketQueue from './features/support/pages/TicketQueue.jsx';
import { sampleReferrals } from './features/support/sampleReferrals.js';
import { sampleArticles } from './features/support/sampleArticles.js';
import { sampleTemplates } from './features/support/sampleTemplates.js';

const initialThreads = Object.fromEntries(
  sampleReferrals.map((referral) => [referral.ticketId, { read: true, referral }])
);

function App() {
  const searchInput = useRef(null);
  const [page, setPage] = useState('All tickets');
  const [ticketId, setTicketId] = useState(null);
  const [threads, setThreads] = useState(initialThreads);
  const [articles, setArticles] = useState(sampleArticles);
  const [templates, setTemplates] = useState(sampleTemplates);
  const [queueFilters, setQueueFilters] = useState({});
  const [reportDays, setReportDays] = useState(14);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);

  function openTicket(id) {
    setTicketId(id);
    setThreads({ ...threads, [id]: { ...threads[id], read: true } });
    setPage('Inbox');
  }

  function openQueue(filters) {
    setQueueFilters(filters);
    setPage('All tickets');
  }

  return (
    <SupportLayout
      title={page}
      searchInput={searchInput}
      onNavigate={{
        Inbox: () => setPage('Inbox'),
        'All tickets': () => openQueue({}),
        'Assigned to me': () => setPage('Assigned to me'),
        Referrals: () => setPage('Referrals'),
        'Help centre': () => setPage('Help centre'),
        Templates: () => setPage('Templates'),
        Reports: () => setPage('Reports'),
        Feedback: () => setPage('Feedback'),
      }}
    >
      {page === 'Inbox' && (
        <Inbox
          searchInput={searchInput}
          ticketId={ticketId}
          onSelect={setTicketId}
          threads={threads}
          templates={templates.filter((template) => template.status === 'Active')}
          onUpdate={(id, thread) => setThreads({ ...threads, [id]: thread })}
        />
      )}
      {page === 'Referrals' && (
        <Referrals searchInput={searchInput} threads={threads} onOpen={openTicket} />
      )}
      {page === 'Help centre' && (
        <HelpCentre searchInput={searchInput} articles={articles} onChange={setArticles} />
      )}
      {page === 'Templates' && (
        <ReplyTemplates searchInput={searchInput} templates={templates} onChange={setTemplates} />
      )}
      {page === 'Reports' && (
        <Reports searchInput={searchInput} onOpenQueue={openQueue} days={reportDays} onPeriodChange={setReportDays} />
      )}
      {page === 'Feedback' && (
        <Feedback searchInput={searchInput} days={reportDays} onPeriodChange={setReportDays} />
      )}
      {(page === 'All tickets' || page === 'Assigned to me') && (
        <TicketQueue
          key={page}
          initialFilters={page === 'All tickets' ? queueFilters : {}}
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
