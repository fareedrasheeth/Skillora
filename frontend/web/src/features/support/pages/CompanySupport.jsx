import { useEffect, useRef, useState } from 'react';
import {
  BookOpen, BriefcaseBusiness, Building2, CalendarDays, ChartNoAxesCombined, ChevronRight,
  Contact, Headphones, Search, UsersRound,
} from 'lucide-react';
import SupportLayout from '../components/SupportLayout';
import CompanySupportDrawer from '../components/CompanySupportDrawer';
import CandidateMatches from '../../recommendations/CandidateMatches';
import './TicketQueue.css';
import './CompanySupport.css';

const company = {
  name: 'Serendib Services', user: 'Maya Silva', role: 'Team lead', initials: 'MS',
  navigation: [
    { label: 'Schedule', icon: CalendarDays },
    { label: 'People & teams', icon: UsersRound },
    { label: 'Vacancies', icon: BriefcaseBusiness },
    { label: 'Applications', icon: Contact },
    { label: 'Performance', icon: ChartNoAxesCombined },
    { label: 'Business profile', icon: Building2 },
    { label: 'Get support', icon: Headphones },
  ],
};

const guides = [
  {
    title: 'Update a company profile', category: 'Company settings',
    steps: ['Open Business profile.', 'Select Edit company.', 'Update the address and contact details.', 'Submit changes for review.'],
  },
  {
    title: 'Publish an opportunity', category: 'Vacancies',
    steps: ['Open Vacancies.', 'Create a vacancy and add the role and location.', 'List the required skills.', 'Review and publish the vacancy.'],
  },
  {
    title: 'Manage your workforce', category: 'People & teams',
    steps: ['Open People & teams.', 'Choose a team to review its members.', 'Open Schedule to check availability before assigning work.'],
  },
  {
    title: 'Respond to a referral', category: 'Support',
    steps: ['Open the related support ticket.', 'Check the latest request from Support.', 'Use Reply to support to provide the requested details.'],
  },
];

const profileTicket = {
  id: 'SK-2391', subject: 'Company profile access', status: 'In progress',
  messages: [
    { text: 'Can I update the company address?', time: '09:36', mine: true, read: true },
    { text: 'Yes. Open Business profile, then Edit company. We’ll tell you if we need any documents.', time: '09:41' },
  ],
};

function CompanySupport() {
  const search = useRef(null);
  const applicantSearch = useRef(null);
  const [applications, setApplications] = useState(window.location.pathname.startsWith('/company/applications'));
  const conversation = useRef(null);
  const [query, setQuery] = useState('');
  const [tickets, setTickets] = useState([profileTicket]);
  const [activeId, setActiveId] = useState(profileTicket.id);
  const [drawer, setDrawer] = useState(null);
  const [rating, setRating] = useState(null);
  const [helpful, setHelpful] = useState([]);
  const [notifications, setNotifications] = useState([
    { id: 'reply', ticketId: profileTicket.id, title: 'Support replied to your ticket', type: 'message', time: '09:41' },
  ]);

  const ticket = tickets.find((item) => item.id === activeId);
  const results = guides.filter(({ title, category, steps }) =>
    [title, category, ...steps].join(' ').toLowerCase().includes(query.trim().toLowerCase())
  );

  useEffect(() => {
    function restorePage() {
      setApplications(window.location.pathname.startsWith('/company/applications'));
    }
    window.addEventListener('popstate', restorePage);
    return () => window.removeEventListener('popstate', restorePage);
  }, []);

  function navigate(showApplications) {
    if (showApplications !== applications) {
      window.history.pushState(null, '', showApplications ? '/company/applications' : '/company/support');
      setApplications(showApplications);
    }
    window.scrollTo(0, 0);
  }

  useEffect(() => {
    conversation.current.scrollTop = conversation.current.scrollHeight;
  }, [ticket, applications]);

  useEffect(() => {
    if (tickets.length > 1) {
      conversation.current.focus({ preventScroll: true });
      conversation.current.scrollIntoView({ block: 'center' });
    }
  }, [tickets.length]);

  function saveMessage(form) {
    const message = {
      mine: true,
      text: form.get('message').trim(),
      attachment: form.get('attachment').name,
      time: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
    };
    if (drawer.type === 'new') {
      const created = {
        id: `DEMO-${tickets.length}`, status: 'Open', subject: form.get('subject').trim(),
        category: form.get('category'), messages: [message],
      };
      setTickets([created, ...tickets]);
      setActiveId(created.id);
    } else {
      setTickets(tickets.map((item) => item.id === activeId
        ? { ...item, messages: [...item.messages, message] } : item
      ));
    }
  }

  function openTicket(id) {
    navigate(false);
    setActiveId(id);
    requestAnimationFrame(() => conversation.current?.focus());
  }

  return (
    <SupportLayout
      preview
      workspace={company}
      title={applications ? 'Applications' : 'Get support'}
      onNavigate={{ 'Get support': () => navigate(false), Applications: () => navigate(true) }}
      searchLabel={applications ? 'Search applicants' : 'Search company guides'}
      onSearch={() => (applications ? applicantSearch : search).current.focus()}
      notifications={notifications}
      onMarkRead={(items) => setNotifications(notifications.map((item) => items.includes(item) ? { ...item, read: true } : item))}
      onOpenTicket={openTicket}
      onSignOut={() => window.location.replace('/company/signed-out')}
    >
      {applications && <CandidateMatches searchRef={applicantSearch} />}
      <main className="ticket-queue company-support" hidden={applications}>
        <header className="queue-header">
          <div>
            <h1>Company support</h1>
            <p>You are acting for {company.name}. Tickets are scoped to your company access.</p>
          </div>
          <button aria-haspopup="dialog" onClick={() => setDrawer({ type: 'new' })}>New ticket</button>
        </header>

        <div className="company-panels">
          <section>
            <h2>Find an answer</h2>
            <label className="queue-search">
              <Search size={20} />
              <input
                ref={search} type="search" aria-label="Search published articles"
                placeholder="Search published articles" value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
            {results.map((guide) => (
              <button className="company-guide" key={guide.title} aria-haspopup="dialog"
                onClick={() => setDrawer({ type: 'guide', guide })}>
                <BookOpen size={42} />
                <span>{guide.title}<small>Guide</small></span>
                <ChevronRight size={20} />
              </button>
            ))}
            {!results.length && <p role="status">No guides found. Try a different search or open a new ticket.</p>}
          </section>

          <section className="company-thread">
            {tickets.length > 1 && (
              <select aria-label="Active tickets" value={activeId} onChange={(event) => setActiveId(event.target.value)}>
                {tickets.map((item) => <option key={item.id} value={item.id}>{item.id} · {item.subject}</option>)}
              </select>
            )}
            <header>
              <h2>{ticket.subject}</h2>
              <span>{ticket.status}</span>
            </header>
            <div className="company-messages" ref={conversation} role="log" aria-label="Ticket conversation" tabIndex={0}>
              {ticket.messages.map((message, index) => (
                <div key={index} className={message.mine ? 'company-sent' : undefined}
                  role="group" aria-label={message.mine ? 'You' : 'Support'}>
                  {message.text}
                  {message.attachment && <small>{message.attachment}</small>}
                  <time>{message.time}{message.read && ' · Read'}{message.mine && !message.read && ' · Demo only'}</time>
                </div>
              ))}
            </div>
            <button className="company-action" aria-haspopup="dialog" onClick={() => setDrawer({ type: 'reply' })}>
              Reply to support
            </button>
            <button className="company-secondary" aria-haspopup="dialog" onClick={() => setDrawer({ type: 'rating' })}>
              Previous tickets &amp; feedback
            </button>
          </section>
        </div>

        {drawer && (
          <CompanySupportDrawer
            key={drawer.type} type={drawer.type} guide={drawer.guide} company={company.name} ticket={ticket}
            rating={rating} onRate={setRating} onMessage={saveMessage}
            helpful={helpful.includes(drawer.guide?.title)}
            onHelpful={() => setHelpful([...helpful, drawer.guide.title])}
            onContact={() => setDrawer({ type: 'new', guide: drawer.guide })}
            onClose={() => setDrawer(null)}
          />
        )}
      </main>
    </SupportLayout>
  );
}

export default CompanySupport;
