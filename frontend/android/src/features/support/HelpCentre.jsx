import {
  Keyboard, Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, View, useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BookOpen from 'lucide-react-native/icons/book-open';
import Clock3 from 'lucide-react-native/icons/clock-3';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import FileText from 'lucide-react-native/icons/file-text';
import Headphones from 'lucide-react-native/icons/headphones';
import Search from 'lucide-react-native/icons/search';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import X from 'lucide-react-native/icons/x';
import { helpTheme } from './helpTheme';
import { SupportButton, SupportHeader, SupportRow } from './SupportControls';

function ticketDetail(ticket) {
  const { id, unread, status } = ticket;
  const activity = unread ? `${unread} new ${unread === 1 ? 'reply' : 'replies'}` : status;
  return `${id}   ·   ${activity}`;
}

export default function HelpCentre({
  role, tickets, topics, query, onQueryChange, hasDraft, onTicket, onTopic, onBack, onContact, onAppeal,
  discoveryTitle, onDiscover, onConnect, ticketControls, loadingTickets, articleControls,
}) {
  const dark = useColorScheme() === 'dark';
  const theme = helpTheme(role, dark);
  const search = query.trim().toLowerCase();
  const results = articleControls ? topics : topics.filter((topic) =>
    [topic.title, topic.category, topic.breadcrumb, topic.content].join(' ').toLowerCase().includes(search)
  );
  const icons = {
    verification: { icon: BookOpen, background: theme.sky, color: theme.blue },
    security: { icon: ShieldCheck, background: theme.mint, color: theme.green },
    bookings: { icon: FileText, background: theme.honey, color: theme.amber },
  };

  function contact() {
    Keyboard.dismiss();
    onContact();
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.paper }]}>
      <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />
      <SupportHeader title="Help centre" theme={theme} onBack={onBack} />

      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={styles.content}>
        {onConnect && <SupportButton theme={theme} outlined title="Connect to ticket API" onPress={onConnect} />}
        {(articleControls || topics.length > 0) && <View style={[styles.search, { backgroundColor: theme.soft }]}>
          <Search size={20} color={theme.sub} strokeWidth={1.8} />
          <TextInput
            accessibilityLabel="Search articles and questions"
            placeholder="Search articles and questions"
            placeholderTextColor={theme.sub}
            style={[styles.input, { color: theme.ink }]}
            value={query}
            onChangeText={onQueryChange}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <Pressable accessibilityRole="button" accessibilityLabel="Clear search" style={styles.control}
              onPress={() => onQueryChange('')}>
              <X size={19} color={theme.sub} />
            </Pressable>
          )}
        </View>}

        {!search && (
          <>
            <View style={styles.section}>
              <Text accessibilityRole="header" style={[styles.heading, { color: theme.ink }]}>Your tickets</Text>
              <Pressable accessibilityRole="button" onPress={contact} style={styles.action}>
                <Text style={[styles.link, { color: theme.accent }]}>{hasDraft ? 'Edit draft' : 'New ticket'}</Text>
              </Pressable>
            </View>
            {tickets.map((ticket) => {
              const resolved = ['Resolved', 'Closed'].includes(ticket.status);
              return (
                <SupportRow
                  key={ticket.id} theme={theme} title={ticket.subject} detail={ticketDetail(ticket)}
                  icon={resolved ? CircleCheck : Headphones}
                  background={resolved ? theme.mint : theme.tint}
                  color={resolved ? theme.green : theme.accent}
                  onPress={() => onTicket(ticket)}
                />
              );
            })}
            {!tickets.length && !loadingTickets && <Text style={[styles.detail, { color: theme.sub }]}>No tickets yet.</Text>}
            {ticketControls}
          </>
        )}

        {(articleControls || topics.length > 0) && <View style={styles.section}>
          <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={[styles.heading, { color: theme.ink }]}>
            {articleControls ? 'Help articles' : search ? `Search results (${results.length})` : 'Popular topics'}
          </Text>
        </View>}
        {results.map((topic) => (
          <SupportRow
            key={topic.id} theme={theme} title={topic.title} detail={topic.category}
            {...(icons[topic.id] ?? icons.verification)}
            onPress={() => { Keyboard.dismiss(); onTopic(topic); }}
          />
        ))}
        {topics.length > 0 && !results.length && (
          <Text style={[styles.detail, { color: theme.sub }]}>No articles found. Try another keyword or contact support.</Text>
        )}
        {articleControls}
        {!search && onAppeal && (
          <SupportRow theme={theme} icon={Clock3} background={theme.honey} color={theme.amber}
            title="Appeal a suspension" detail="Request a review of restricted access" onPress={onAppeal} />
        )}
        {!search && onDiscover && (
          <SupportRow theme={theme} icon={Search} background={theme.tint} color={theme.accent}
            title={discoveryTitle} detail="Explore recommendations" onPress={onDiscover} />
        )}
      </ScrollView>

      <SupportButton title="Contact support" theme={theme} onPress={contact} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  control: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 16 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, paddingLeft: 16, borderRadius: 16 },
  input: { flex: 1, fontFamily: 'DMSans_400Regular', fontSize: 15, minHeight: 48, paddingHorizontal: 0 },
  section: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 20, minHeight: 50 },
  heading: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 17, lineHeight: 24, letterSpacing: -0.17 },
  action: { minHeight: 48, minWidth: 48, alignSelf: 'flex-end', justifyContent: 'center', alignItems: 'flex-end' },
  link: { fontFamily: 'DMSans_600SemiBold', fontSize: 14, lineHeight: 20 },
  detail: { fontFamily: 'DMSans_500Medium', fontSize: 13, lineHeight: 18 },
});
