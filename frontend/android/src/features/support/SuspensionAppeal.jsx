import { useRef, useState } from 'react';
import { Keyboard, ScrollView, StatusBar, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Clock3 from 'lucide-react-native/icons/clock-3';
import Paperclip from 'lucide-react-native/icons/paperclip';
import { SupportButton, SupportField, SupportHeader, SupportRow } from './SupportControls';
import { AttachmentSheet } from './SupportSheets';
import { helpTheme } from './helpTheme';

export default function SuspensionAppeal({ role, onBack }) {
  const dark = useColorScheme() === 'dark';
  const theme = helpTheme(role, dark);
  const scroll = useRef(null);
  const [email, setEmail] = useState('');
  const [reference, setReference] = useState('');
  const [grounds, setGrounds] = useState('');
  const [evidence, setEvidence] = useState('');
  const [picking, setPicking] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [preview, setPreview] = useState(false);

  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  function previewAppeal() {
    Keyboard.dismiss();
    setAttempted(true);
    scroll.current?.scrollTo({ y: 0 });
    if (validEmail && reference.trim() && grounds.trim()) setPreview(true);
  }

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: theme.paper }]}>
      <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />
      <SupportHeader title={preview ? 'Appeal preview' : 'Appeal a suspension'} theme={theme} onBack={onBack} />
      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        contentContainerStyle={styles.content}>
        <View style={[styles.notice, { backgroundColor: theme.honey }]}>
          <Clock3 size={20} color={theme.amber} strokeWidth={1.8} />
          <View style={styles.flex}>
            <Text style={[styles.title, { color: theme.amber }]}>Appeal access only</Text>
            <Text style={[styles.detail, { color: theme.ink }]}>
              We’ll verify account ownership before sharing details. Your other access stays paused.
            </Text>
          </View>
        </View>

        <View style={styles.fields}>
          <SupportField theme={theme} label="Account email" placeholder="you@example.com" keyboardType="email-address"
            autoComplete="email" autoCapitalize="none" autoCorrect={false} value={email} onChangeText={setEmail}
            editable={!preview} error={attempted && !validEmail && 'Enter a valid email address.'} />
          <SupportField theme={theme} label="Suspension reference" placeholder="SU-405" autoCorrect={false}
            value={reference} onChangeText={setReference} editable={!preview}
            error={attempted && !reference.trim() && 'Enter your suspension reference.'} />
          <SupportField theme={theme} label="Grounds for review" placeholder="Explain why we should review the suspension."
            value={grounds} onChangeText={setGrounds} multiline editable={!preview}
            error={attempted && !grounds.trim() && 'Enter your grounds for review.'} />
        </View>

        {preview ? (
          <Text accessibilityLiveRegion="polite" style={[styles.detail, { color: theme.ink }]}>
            Evidence · {evidence || 'None attached'}
          </Text>
        ) : (
          <SupportRow theme={theme} icon={Paperclip} background={theme.tint} color={theme.accent}
            title={evidence ? 'Change evidence' : 'Add relevant evidence'} detail={evidence || 'Optional'}
            onPress={() => { Keyboard.dismiss(); setPicking(true); }} />
        )}
        <Text style={[styles.detail, styles.hint, { color: theme.sub }]}>
          Demo only. Nothing is sent to Support.
        </Text>
      </ScrollView>

      <SupportButton theme={theme} title={preview ? 'Edit appeal' : 'Preview appeal'}
        onPress={preview ? () => setPreview(false) : previewAppeal} />
      {picking && (
        <AttachmentSheet theme={theme} customer={role === 'customer'} attachment={evidence}
          onClose={() => setPicking(false)} onSave={(name) => { setEvidence(name); setPicking(false); }} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 20, paddingVertical: 24, gap: 24 },
  notice: { minHeight: 106, padding: 14, flexDirection: 'row', gap: 10, borderRadius: 16 },
  title: { fontFamily: 'DMSans_700Bold', fontSize: 15, lineHeight: 22, marginBottom: 2 },
  detail: { fontFamily: 'DMSans_500Medium', fontSize: 13, lineHeight: 18 },
  fields: { marginTop: 18, gap: 34 },
  hint: { textAlign: 'center' },
});
