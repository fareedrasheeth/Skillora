import { useState } from 'react';
import { Alert, BackHandler } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { DMSans_400Regular } from '@expo-google-fonts/dm-sans/400Regular';
import { DMSans_500Medium } from '@expo-google-fonts/dm-sans/500Medium';
import { DMSans_600SemiBold } from '@expo-google-fonts/dm-sans/600SemiBold';
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import HelpCentre from './features/support/HelpCentre';
import { sampleTickets, sampleTopics } from './features/support/sampleHelp';

const previewRole = process.env.EXPO_PUBLIC_SUPPORT_ROLE;
const role = ['professional', 'company'].includes(previewRole) ? previewRole : 'customer';

export default function App() {
  const [loaded, error] = useFonts({
    DMSans_400Regular, DMSans_500Medium, DMSans_600SemiBold, DMSans_700Bold, PlusJakartaSans_700Bold,
  });
  const [tickets, setTickets] = useState(() => sampleTickets(role));

  function openTicket(ticket) {
    Alert.alert(ticket.subject, `${ticket.id} · ${ticket.status}\n\n${ticket.reply}`);
    setTickets(tickets.map((item) => item.id === ticket.id ? { ...item, unread: 0 } : item));
  }

  if (!loaded && !error) return null;

  return (
    <SafeAreaProvider>
      <HelpCentre
        role={role}
        tickets={tickets}
        topics={sampleTopics}
        onBack={() => BackHandler.exitApp()}
        onTicket={openTicket}
        onTopic={(topic) => Alert.alert(topic.title, topic.answer)}
      />
    </SafeAreaProvider>
  );
}
