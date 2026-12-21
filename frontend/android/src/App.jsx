import { useCallback, useEffect, useState } from 'react';
import { BackHandler, useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { DMSans_400Regular } from '@expo-google-fonts/dm-sans/400Regular';
import { DMSans_500Medium } from '@expo-google-fonts/dm-sans/500Medium';
import { DMSans_600SemiBold } from '@expo-google-fonts/dm-sans/600SemiBold';
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import HelpCentre from './features/support/HelpCentre';
import HelpArticleDetails from './features/support/HelpArticleDetails';
import ContactSupport from './features/support/ContactSupport';
import TicketConversation from './features/support/TicketConversation';
import RequesterTickets from './features/support/RequesterTickets';
import SuspensionAppeal from './features/support/SuspensionAppeal';
import { helpTheme } from './features/support/helpTheme';
import CandidateMatches from './features/recommendations/CandidateMatches';
import Career from './features/recommendations/Career';
import ProviderResults from './features/recommendations/ProviderResults';
import { requesterMessage, requesters, sampleTickets, sampleTopics, ticketCategories } from './features/support/sampleHelp';

const previewRole = process.env.EXPO_PUBLIC_SUPPORT_ROLE;
const role = ['professional', 'company'].includes(previewRole) ? previewRole : 'customer';
const discovery = {
  customer: { title: 'Find a professional', screen: ProviderResults },
  professional: { title: 'Career', screen: Career },
  company: { title: 'Candidate matches', screen: CandidateMatches },
};
const emptyDraft = { categoryId: '', subject: '', description: '', attachment: '' };

function isFinished(ticket) {
  return ticket.status === 'Resolved' || ticket.status === 'Closed';
}

export default function App({ session, onSignOut }) {
  const [loaded, error] = useFonts({
    DMSans_400Regular, DMSans_500Medium, DMSans_600SemiBold, DMSans_700Bold, PlusJakartaSans_700Bold,
  });
  if (!loaded && !error) return null;

  return (
    <SafeAreaProvider>
      {session ? (
        <RequesterTickets key={session.accountId + ':' + session.companyId}
          role={session.role} session={session} onExit={onSignOut} />
      ) : previewRole === 'suspended'
        ? <SuspensionAppeal role={role} onBack={() => BackHandler.exitApp()} />
        : <SupportWorkspace />}
    </SafeAreaProvider>
  );
}

function SupportWorkspace() {
  const theme = helpTheme(role, useColorScheme() === 'dark');
  const DiscoveryScreen = discovery[role].screen;
  const [tickets, setTickets] = useState(() => sampleTickets(role));
  const [page, setPage] = useState('help');
  const [ticketId, setTicketId] = useState(null);
  const selected = tickets.find((ticket) => ticket.id === ticketId);
  const [draft, setDraft] = useState(emptyDraft);
  const [query, setQuery] = useState('');
  const [article, setArticle] = useState(null);
  const [feedback, setFeedback] = useState({});
  const revisionKey = article && `${article.id}:${article.revision}`;

  const goBack = useCallback(() => {
    if (page === 'conversation' && isFinished(selected)) {
      setPage('feedback');
      return;
    }
    if (page === 'article') setArticle(null);
    setPage(page === 'contact' && article ? 'article' : 'help');
  }, [page, article, selected]);

  useEffect(() => {
    if (page === 'help' || page === 'discovery') return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      goBack();
      return true;
    });
    return () => back.remove();
  }, [page, goBack]);

  function rateArticle(helpful) {
    setFeedback((current) => ({ ...current, [revisionKey]: helpful }));
    if (!helpful) setPage('contact');
  }

  function createTicket(details) {
    const ticket = {
      ...details, id: `DEMO-${tickets.length + 1}`, status: 'Open', unread: 0,
      messages: [requesterMessage(details.description, details.attachment)],
    };
    setTickets([ticket, ...tickets]);
    setDraft(emptyDraft);
    openTicket(ticket);
  }

  function updateTicket(updated) {
    setTickets((current) => current.map((ticket) => ticket.id === updated.id ? updated : ticket));
  }

  function openTicket(ticket) {
    if (ticket.unread) updateTicket({ ...ticket, unread: 0 });
    setArticle(null);
    setQuery('');
    setTicketId(ticket.id);
    setPage(isFinished(ticket) ? 'feedback' : 'conversation');
  }

  return (
    <>
      {page === 'connect' && <RequesterTickets role={role} onExit={goBack} />}
      {page === 'discovery' && <DiscoveryScreen theme={theme} onBack={goBack} />}
      {page === 'appeal' && <SuspensionAppeal role={role} onBack={goBack} />}
      {page === 'article' && article && (
        <HelpArticleDetails
          role={role}
          article={article}
          helpful={feedback[revisionKey]}
          onFeedback={rateArticle}
          onBack={goBack}
          onViewTickets={() => { setQuery(''); goBack(); }}
        />
      )}
      {(page === 'conversation' || page === 'feedback') && selected && (
        <TicketConversation
          role={role}
          ticket={selected}
          showFeedback={page === 'feedback'}
          onViewThread={() => setPage('conversation')}
          onChange={updateTicket}
          onBack={goBack}
        />
      )}
      {page === 'contact' && (
        <ContactSupport
          role={role}
          requester={requesters[role]}
          categories={ticketCategories}
          draft={draft}
          onChange={setDraft}
          onBack={goBack}
          onCreate={createTicket}
        />
      )}
      {page === 'help' && (
        <HelpCentre
          onConnect={__DEV__ ? () => setPage('connect') : undefined}
          role={role}
          tickets={tickets}
          topics={sampleTopics}
          query={query}
          onQueryChange={setQuery}
          hasDraft={Object.values(draft).some((value) => value.trim())}
          onBack={() => BackHandler.exitApp()}
          onContact={() => setPage('contact')}
          onAppeal={() => setPage('appeal')}
          discoveryTitle={discovery[role].title}
          onDiscover={() => setPage('discovery')}
          onTicket={openTicket}
          onTopic={(topic) => { setArticle(topic); setPage('article'); }}
        />
      )}
    </>
  );
}
