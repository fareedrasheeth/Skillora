import { useEffect, useRef, useState } from 'react';
import {
  Keyboard, Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, View, useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Info from 'lucide-react-native/icons/info';
import Paperclip from 'lucide-react-native/icons/paperclip';
import Send from 'lucide-react-native/icons/send';
import X from 'lucide-react-native/icons/x';
import { SupportButton, SupportHeader, SupportToast } from './SupportControls';
import { AttachmentSheet, Sheet } from './SupportSheets';
import SupportFeedback from './SupportFeedback';
import { helpTheme } from './helpTheme';
import { requesterMessage } from './sampleHelp';

function Message({ message, theme }) {
  const { mine, text, attachment, time, read, referral, reopened } = message;
  return (
    <View>
      <View accessible accessibilityLabel={[mine ? 'You' : 'Support', reopened && 'Ticket reopened', text,
        attachment, time, read && 'Read', mine && !read && 'Demo only'].filter(Boolean).join(', ')}
        style={[styles.bubble, mine && styles.sent, { backgroundColor: mine ? theme.tint : theme.soft }]}>
        {reopened && <Text style={[styles.label, { color: theme.accent }]}>Ticket reopened</Text>}
        {!!text && <Text selectable style={[styles.body, { color: theme.ink }]}>{text}</Text>}
        {!!attachment && (
          <View style={styles.file}>
            <Paperclip size={16} color={theme.sub} />
            <Text style={[styles.detail, styles.flex, { color: theme.ink }]}>{attachment}</Text>
          </View>
        )}
        <Text style={[styles.meta, { color: theme.sub }]}>
          {time}{mine && (read ? '   ·   Read' : '   ·   Demo only')}
        </Text>
      </View>
      {!!referral && (
        <View style={[styles.notice, { backgroundColor: theme.sky }]}>
          <Info size={20} color={theme.blue} strokeWidth={1.8} />
          <View style={styles.flex}>
            <Text style={[styles.label, { color: theme.blue }]}>Referred for review</Text>
            <Text style={[styles.detail, { color: theme.ink }]}>{referral}</Text>
          </View>
        </View>
      )}
    </View>
  );
}

function ReopenSheet({ ticket, theme, customer, onClose, onReopen }) {
  const [reason, setReason] = useState('');
  const [attachment, setAttachment] = useState('');
  const [picking, setPicking] = useState(false);

  if (picking) {
    return (
      <AttachmentSheet theme={theme} attachment={attachment} onClose={() => setPicking(false)}
        onSave={(file) => { setAttachment(file); setPicking(false); }} />
    );
  }

  return (
    <Sheet title="Reopen ticket" theme={theme} onClose={onClose}>
      <View style={styles.fields}>
        <Text style={[styles.body, { color: theme.sub }]}>{ticket.id}   ·   Tell us what changed.</Text>
        <Text style={[styles.fieldLabel, { color: theme.sub }]}>Reason</Text>
        <TextInput
          accessibilityLabel="Reason" multiline value={reason} onChangeText={setReason}
          placeholder="Explain what still needs attention" placeholderTextColor={theme.sub}
          style={[styles.body, styles.field, { color: theme.ink, borderColor: theme.edge }]}
        />
        {!customer && (
          <>
            <Text style={[styles.fieldLabel, { color: theme.sub }]}>Attachment</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Reopening attachment"
              style={[styles.field, { borderColor: theme.edge }]}
              onPress={() => { Keyboard.dismiss(); setPicking(true); }}>
              <Text style={[styles.body, { color: theme.sub }]}>{attachment || 'Optional'}</Text>
            </Pressable>
          </>
        )}
      </View>
      <SupportButton title={customer ? 'Reopen ticket' : 'Send request'} theme={theme}
        disabled={!reason.trim()} onPress={() => onReopen(reason.trim(), attachment)} />
    </Sheet>
  );
}

export default function TicketConversation({ ticket, role, showFeedback, onViewThread, onChange, onBack }) {
  const dark = useColorScheme() === 'dark';
  const theme = helpTheme(role, dark);
  const scroll = useRef(null);
  const [sheet, setSheet] = useState(null);
  const [notice, setNotice] = useState('');
  const [feedbackDraft, setFeedbackDraft] = useState({ rating: 0, comment: '' });
  const customer = role === 'customer';
  const finished = ticket.status === 'Resolved' || ticket.status === 'Closed';
  const { text = '', attachment = '' } = ticket.draft ?? {};
  const canSend = Boolean(text.trim() || attachment);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 2000);
    return () => clearTimeout(timer);
  }, [notice, ticket.messages.length]);

  function send(body, file) {
    if (finished && (!ticket.canReopen || !body)) return;
    if (!body && !file) return;
    const message = requesterMessage(body, file);
    let status = ticket.status;
    if (finished) {
      status = 'Reopened';
      message.reopened = true;
      onViewThread();
    } else if (status === 'Waiting for user') {
      status = 'In progress';
    }
    onChange({ ...ticket, status, draft: null, messages: [...ticket.messages, message] });
    setSheet(null);
    setNotice(finished ? 'Ticket reopened in demo' : 'Message added to demo');
  }

  function updateDraft(value, file) {
    onChange({ ...ticket, draft: { text: value, attachment: file } });
  }

  function openFiles() {
    Keyboard.dismiss();
    setSheet('attachment');
  }

  function showLatest() {
    scroll.current?.scrollToEnd({ animated: false });
  }

  const reopenSheet = sheet === 'reopen' && (
    <ReopenSheet theme={theme} customer={customer} ticket={ticket} onClose={() => setSheet(null)} onReopen={send} />
  );

  if (finished && showFeedback) {
    return (
      <>
        <SupportFeedback
          role={role} ticket={ticket} theme={theme} dark={dark} onBack={onBack}
          draft={feedbackDraft} onChange={setFeedbackDraft} onViewThread={onViewThread}
          onReopen={() => { Keyboard.dismiss(); setSheet('reopen'); }}
          onRate={(feedback) => onChange({ ...ticket, feedback })}
        />
        {reopenSheet}
      </>
    );
  }

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: theme.paper }]}>
      <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />
      <SupportHeader title={ticket.id} theme={theme} onBack={onBack} />
      <ScrollView
        ref={scroll} style={styles.flex} contentContainerStyle={styles.content}
        keyboardDismissMode="on-drag" onContentSizeChange={showLatest} onLayout={showLatest}
      >
        <Text accessibilityRole="header" style={[styles.subject, { color: theme.ink }]}>{ticket.subject}</Text>
        <View style={styles.context}>
          <View style={[styles.badge, { backgroundColor: finished ? theme.mint : theme.sky }]}>
            <Text style={[styles.meta, { color: finished ? theme.green : theme.blue }]}>●  {ticket.status}</Text>
          </View>
          <Text style={[styles.detail, { color: theme.sub }]}>
            {ticket.officer ? `${ticket.officer}   ·   Support officer` : 'Waiting for assignment'}
          </Text>
        </View>
        <View style={{ gap: ticket.messages.length > 2 ? 16 : 52 }}>
          {ticket.messages.map((message, index) => <Message key={index} message={message} theme={theme} />)}
        </View>
      </ScrollView>

      {finished ? (
        ticket.canReopen
          ? <SupportButton title="Reopen ticket" theme={theme} onPress={() => setSheet('reopen')} />
          : <Text style={[styles.detail, styles.readOnly, { color: theme.sub }]}>This ticket is read-only.</Text>
      ) : (
        <View style={styles.footer}>
          {!!notice && <SupportToast role={role} message={notice} onDismiss={() => setNotice('')} />}
          {!!attachment && (
            <View style={styles.file}>
              <Text numberOfLines={1} style={[styles.detail, styles.flex, { color: theme.ink }]}>{attachment}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Remove attachment" style={styles.control}
                onPress={() => updateDraft(text, '')}>
                <X size={20} color={theme.sub} />
              </Pressable>
            </View>
          )}
          <View style={[styles.composer, { borderColor: theme.edge }]}>
            <Pressable accessibilityRole="button" accessibilityLabel={attachment ? 'Change attachment' : 'Add attachment'}
              style={styles.control} onPress={openFiles}>
              <Paperclip size={21} color={theme.ink} strokeWidth={1.8} />
            </Pressable>
            <TextInput
              accessibilityLabel="Message" placeholder="Write a message..." placeholderTextColor={theme.sub}
              value={text} onChangeText={(value) => updateDraft(value, attachment)} multiline
              style={[styles.body, styles.input, { color: theme.ink }]}
            />
            <Pressable accessibilityRole="button" accessibilityLabel="Send message" disabled={!canSend}
              onPress={() => send(text.trim(), attachment)} style={styles.control}>
              <View style={[styles.send, { backgroundColor: theme.accent, opacity: canSend ? 1 : 0.7 }]}>
                <Send size={21} color={theme.onAccent} strokeWidth={1.8} />
              </View>
            </Pressable>
          </View>
        </View>
      )}

      {sheet === 'attachment' && (
        <AttachmentSheet theme={theme} customer={customer} attachment={attachment}
          onClose={() => setSheet(null)} onSave={(file) => { updateDraft(text, file); setSheet(null); }} />
      )}
      {reopenSheet}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 17, paddingBottom: 24 },
  subject: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 24, lineHeight: 32, letterSpacing: -0.72 },
  context: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, alignItems: 'center', marginTop: 19, marginBottom: 40 },
  badge: { minWidth: 114, paddingHorizontal: 10, paddingVertical: 5, alignItems: 'center', borderRadius: 8 },
  meta: { fontFamily: 'DMSans_600SemiBold', fontSize: 12, lineHeight: 17 },
  label: { fontFamily: 'DMSans_700Bold', fontSize: 15, lineHeight: 22 },
  detail: { fontFamily: 'DMSans_500Medium', fontSize: 13, lineHeight: 18 },
  body: { fontFamily: 'DMSans_400Regular', fontSize: 15, lineHeight: 22, letterSpacing: -0.15 },
  bubble: { width: '86%', alignSelf: 'flex-start', borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12, gap: 6 },
  sent: { alignSelf: 'flex-end' },
  notice: { flexDirection: 'row', gap: 10, borderRadius: 16, padding: 14, minHeight: 100, marginTop: 82 },
  footer: { marginHorizontal: 20, paddingTop: 8, paddingBottom: 20 },
  composer: { flexDirection: 'row', alignItems: 'center', padding: 6, minHeight: 62, borderWidth: 1, borderRadius: 24 },
  input: { flex: 1, minHeight: 48, maxHeight: 120, paddingHorizontal: 0 },
  control: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  send: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  file: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  readOnly: { textAlign: 'center', padding: 20 },
  fields: { padding: 20, paddingBottom: 32 },
  fieldLabel: { fontFamily: 'DMSans_600SemiBold', fontSize: 14, marginTop: 24, marginBottom: 6 },
  field: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12, borderWidth: 1, minHeight: 50, justifyContent: 'center' },
});
