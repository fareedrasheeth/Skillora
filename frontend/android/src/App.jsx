import { useEffect, useState } from 'react';
import { Alert, BackHandler } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { DMSans_400Regular } from '@expo-google-fonts/dm-sans/400Regular';
import { DMSans_500Medium } from '@expo-google-fonts/dm-sans/500Medium';
import { DMSans_600SemiBold } from '@expo-google-fonts/dm-sans/600SemiBold';
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import HelpCentre from './features/support/HelpCentre';
import ContactSupport from './features/support/ContactSupport';
import { requesters, sampleTickets, sampleTopics, ticketCategories } from './features/support/sampleHelp';

const previewRole = process.env.EXPO_PUBLIC_SUPPORT_ROLE;
const role = ['professional', 'company'].includes(previewRole) ? previewRole : 'customer';
const emptyDraft = { categoryId: '', subject: '', description: '', attachment: '' };

export default function App() {
  const [loaded, error] = useFonts({
    DMSans_400Regular, DMSans_500Medium, DMSans_600SemiBold, DMSans_700Bold, PlusJakartaSans_700Bold,
  });
  const [tickets, setTickets] = useState(() => sampleTickets(role));
  const [contactOpen, setContactOpen] = useState(false);
  const [draft, setDraft] = useState(emptyDraft);

  useEffect(() => {
    if (!contactOpen) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      setContactOpen(false);
      return true;
    });
    return () => back.remove();
  }, [contactOpen]);

  function createTicket(details) {
    const ticket = { ...details, id: `DEMO-${tickets.length + 1}`, status: 'Open', unread: 0 };
    setTickets([ticket, ...tickets]);
    setDraft(emptyDraft);
    setContactOpen(false);
    Alert.alert('Demo ticket created', `${ticket.id} is in Your tickets. Nothing was sent to Support.`);
  }

  function openTicket(ticket) {
    const file = ticket.attachment ? `\n\nAttachment · ${ticket.attachment}` : '';
    Alert.alert(ticket.subject, `${ticket.id} · ${ticket.status}\n\n${ticket.reply ?? ticket.description}${file}`);
    setTickets(tickets.map((item) => item.id === ticket.id ? { ...item, unread: 0 } : item));
  }

  if (!loaded && !error) return null;

  return (
    <SafeAreaProvider>
      {contactOpen ? (
        <ContactSupport
          role={role}
          requester={requesters[role]}
          categories={ticketCategories}
          draft={draft}
          onChange={setDraft}
          onBack={() => setContactOpen(false)}
          onCreate={createTicket}
        />
      ) : (
        <HelpCentre
          role={role}
          tickets={tickets}
          topics={sampleTopics}
          hasDraft={Object.values(draft).some((value) => value.trim())}
          onBack={() => BackHandler.exitApp()}
          onContact={() => setContactOpen(true)}
          onTicket={openTicket}
          onTopic={(topic) => Alert.alert(topic.title, topic.answer)}
        />
      )}
    </SafeAreaProvider>
  );
}
