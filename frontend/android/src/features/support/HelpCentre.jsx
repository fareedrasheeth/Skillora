import { useState } from 'react';
import {
  Keyboard, Modal, Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, View, useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import BookOpen from 'lucide-react-native/icons/book-open';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import FileText from 'lucide-react-native/icons/file-text';
import Headphones from 'lucide-react-native/icons/headphones';
import Search from 'lucide-react-native/icons/search';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import X from 'lucide-react-native/icons/x';
import { helpTheme } from './helpTheme';

function HelpRow({ icon: Icon, background, color, title, detail, theme, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${detail}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.soft }]}
    >
      <View style={[styles.icon, { backgroundColor: background }]}>
        <Icon size={22} color={color} strokeWidth={1.8} />
      </View>
      <View style={[styles.rowBody, { borderBottomColor: theme.line }]}>
        <View style={styles.copy}>
          <Text style={[styles.label, { color: theme.ink }]}>{title}</Text>
          <Text style={[styles.detail, { color: theme.sub }]}>{detail}</Text>
        </View>
        <ChevronRight size={20} color={theme.sub} strokeWidth={1.8} />
      </View>
    </Pressable>
  );
}

function ticketDetail(ticket) {
  const { id, unread, status } = ticket;
  const activity = unread ? `${unread} new ${unread === 1 ? 'reply' : 'replies'}` : status;
  return `${id}   ·   ${activity}`;
}

export default function HelpCentre({ role, tickets, topics, onTicket, onTopic, onBack, onContact }) {
  const dark = useColorScheme() === 'dark';
  const theme = helpTheme(role, dark);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const search = query.trim().toLowerCase();
  const results = topics.filter((topic) =>
    [topic.title, topic.category, topic.answer].join(' ').toLowerCase().includes(search)
  );
  const icons = {
    verification: { icon: BookOpen, background: theme.sky, color: theme.blue },
    security: { icon: ShieldCheck, background: theme.mint, color: theme.green },
    bookings: { icon: FileText, background: theme.honey, color: theme.amber },
  };

  function contact() {
    Keyboard.dismiss();
    if (onContact) onContact();
    else setEditing(true);
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.paper }]}>
      <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" style={styles.control} onPress={onBack}>
          <ArrowLeft size={21} color={theme.ink} />
        </Pressable>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>Help centre</Text>
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={styles.content}>
        <View style={[styles.search, { backgroundColor: theme.soft }]}>
          <Search size={20} color={theme.sub} strokeWidth={1.8} />
          <TextInput
            accessibilityLabel="Search articles and questions"
            placeholder="Search articles and questions"
            placeholderTextColor={theme.sub}
            style={[styles.input, { color: theme.ink }]}
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <Pressable accessibilityRole="button" accessibilityLabel="Clear search" style={styles.control}
              onPress={() => setQuery('')}>
              <X size={19} color={theme.sub} />
            </Pressable>
          )}
        </View>

        {!search && (
          <>
            <View style={styles.section}>
              <Text accessibilityRole="header" style={[styles.heading, { color: theme.ink }]}>Your tickets</Text>
              <Pressable accessibilityRole="button" onPress={contact} style={styles.action}>
                <Text style={[styles.link, { color: theme.accent }]}>{draft.trim() ? 'Edit draft' : 'New ticket'}</Text>
              </Pressable>
            </View>
            {tickets.map((ticket) => {
              const resolved = ['Resolved', 'Closed'].includes(ticket.status);
              return (
                <HelpRow
                  key={ticket.id} theme={theme} title={ticket.subject} detail={ticketDetail(ticket)}
                  icon={resolved ? CircleCheck : Headphones}
                  background={resolved ? theme.mint : theme.tint}
                  color={resolved ? theme.green : theme.accent}
                  onPress={() => onTicket(ticket)}
                />
              );
            })}
            {!tickets.length && <Text style={[styles.detail, { color: theme.sub }]}>No tickets yet.</Text>}
          </>
        )}

        <View style={styles.section}>
          <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={[styles.heading, { color: theme.ink }]}>
            {search ? `Search results (${results.length})` : 'Popular topics'}
          </Text>
        </View>
        {results.map((topic) => (
          <HelpRow
            key={topic.id} theme={theme} title={topic.title} detail={topic.category}
            {...(icons[topic.id] ?? icons.verification)}
            onPress={() => { Keyboard.dismiss(); onTopic(topic); }}
          />
        ))}
        {!results.length && (
          <Text style={[styles.detail, { color: theme.sub }]}>No articles found. Try another keyword or contact support.</Text>
        )}
      </ScrollView>

      <Pressable accessibilityRole="button" onPress={contact}
        style={({ pressed }) => [styles.primary, { backgroundColor: theme.accent }, pressed && styles.pressed]}>
        <Text style={[styles.label, { color: theme.onAccent }]}>Contact support</Text>
      </Pressable>

      <Modal transparent visible={editing} animationType="fade" onRequestClose={() => setEditing(false)}>
        <View style={styles.overlay}>
          <View style={[styles.dialog, { backgroundColor: theme.paper }]}>
            <Text accessibilityRole="header" style={[styles.heading, { color: theme.ink }]}>New ticket</Text>
            <Text style={[styles.detail, { color: theme.sub }]}>This draft stays in this session. Nothing is sent.</Text>
            <TextInput
              accessibilityLabel="Describe your issue" autoFocus multiline value={draft} onChangeText={setDraft}
              placeholder="Describe your issue" placeholderTextColor={theme.sub}
              style={[styles.input, styles.draft, { backgroundColor: theme.soft, color: theme.ink }]}
            />
            <Pressable accessibilityRole="button" style={styles.action} onPress={() => setEditing(false)}>
              <Text style={[styles.link, { color: theme.accent }]}>{draft.trim() ? 'Keep draft' : 'Close'}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingLeft: 6, gap: 4 },
  control: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 20, lineHeight: 28, letterSpacing: -0.6 },
  content: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 16 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, paddingLeft: 16, borderRadius: 16 },
  input: { flex: 1, fontFamily: 'DMSans_400Regular', fontSize: 15, minHeight: 48, paddingHorizontal: 0 },
  section: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 20, minHeight: 50 },
  heading: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 17, lineHeight: 24, letterSpacing: -0.17 },
  action: { minHeight: 48, minWidth: 48, alignSelf: 'flex-end', justifyContent: 'center', alignItems: 'flex-end' },
  link: { fontFamily: 'DMSans_600SemiBold', fontSize: 14, lineHeight: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  icon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  rowBody: { flex: 1, minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: 1 },
  copy: { flex: 1, paddingVertical: 12, gap: 1 },
  label: { fontFamily: 'DMSans_700Bold', fontSize: 15, lineHeight: 22, letterSpacing: -0.15 },
  detail: { fontFamily: 'DMSans_500Medium', fontSize: 13, lineHeight: 18 },
  primary: { marginHorizontal: 20, marginVertical: 12, minHeight: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.82 },
  overlay: { flex: 1, backgroundColor: '#10142166', justifyContent: 'center', padding: 20 },
  dialog: { borderRadius: 20, padding: 20, paddingBottom: 8, gap: 12 },
  draft: { flex: 0, minHeight: 110, maxHeight: 160, paddingHorizontal: 14, borderRadius: 12, textAlignVertical: 'top' },
});
