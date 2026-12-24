import { useMemo, useRef, useState } from 'react';
import { Keyboard, ScrollView, StatusBar, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Clock3 from 'lucide-react-native/icons/clock-3';
import { appealApi } from '@skillora/shared/api/support';
import { label } from '@skillora/shared/contracts/support';
import { SupportButton, SupportField, SupportHeader } from './SupportControls';
import { TicketFilePicker } from './TicketMessaging';
import { helpTheme } from './helpTheme';

export default function SuspensionAppeal({ role, onBack }) {
  const dark = useColorScheme() === 'dark';
  const theme = helpTheme(role, dark);
  const scroll = useRef(null);
  const [email, setEmail] = useState('');
  const [reference, setReference] = useState('');
  const [grounds, setGrounds] = useState('');
  const [evidence, setEvidence] = useState(null);
  const api = useMemo(() => appealApi(process.env.EXPO_PUBLIC_API_BASE_URL || 'http://10.0.2.2:8080/api/v1'), []);
  const [sent, setSent] = useState(false);
  const [lookup, setLookup] = useState(false);
  const [code, setCode] = useState('');
  const [status, setStatus] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [preview, setPreview] = useState(false);

  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  async function send() {
    setBusy(true);
    setError('');
    setStatus(null);
    try {
      if (lookup) {
        setStatus(await api.status(code));
        setCode('');
      } else {
        await api.submit({ email, reference, grounds, file: evidence });
        setSent(true);
        setPreview(false);
        setLookup(true);
        setEmail('');
        setReference('');
        setGrounds('');
        setEvidence(null);
      }
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
      scroll.current?.scrollTo({ y: 0 });
    }
  }

  function previewAppeal() {
    Keyboard.dismiss();
    setAttempted(true);
    scroll.current?.scrollTo({ y: 0 });
    if (validEmail && reference.trim() && grounds.trim()) setPreview(true);
  }

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: theme.paper }]}>
      <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />
      <SupportHeader title={lookup ? 'Appeal status' : preview ? 'Appeal preview' : 'Appeal a suspension'}
        theme={theme} onBack={onBack} />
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

        {!!error && <Text accessibilityRole="alert" style={{ color: theme.error }}>{error}</Text>}
        {!preview && !sent && <SupportButton theme={theme} outlined disabled={busy}
          title={lookup ? 'New appeal' : 'Check an existing appeal'}
          onPress={() => { setLookup(!lookup); setError(''); setCode(''); setStatus(null); }} />}
        {lookup ? <>
          {sent && !status && <Text accessibilityLiveRegion="polite" style={{ color: theme.ink }}>
            Appeal received. We’ll verify ownership before sharing updates.
          </Text>}
          <SupportField theme={theme} label="Status code" value={code} secureTextEntry autoCapitalize="none"
            autoCorrect={false} editable={!busy} onChangeText={value => { setCode(value); setStatus(null); }} />
          {status && <Text accessibilityLiveRegion="polite" style={{ color: theme.ink }}>
            {label(status.ticketStatus)} {status.referralState && '· ' + label(status.referralState)}
            {status.approvedUpdate && '\n' + status.approvedUpdate}
          </Text>}
        </> : <>
        <View style={styles.fields}>
          <SupportField theme={theme} label="Account email" placeholder="you@example.com" keyboardType="email-address"
            autoComplete="email" autoCapitalize="none" autoCorrect={false} value={email} maxLength={254} onChangeText={setEmail}
            editable={!preview} error={attempted && !validEmail && 'Enter a valid email address.'} />
          <SupportField theme={theme} label="Suspension reference" placeholder="SU-405" autoCorrect={false}
            value={reference} maxLength={200} onChangeText={setReference} editable={!preview}
            error={attempted && !reference.trim() && 'Enter your suspension reference.'} />
          <SupportField theme={theme} label="Grounds for review" placeholder="Explain why we should review the suspension."
            value={grounds} maxLength={10000} onChangeText={setGrounds} multiline editable={!preview}
            error={attempted && !grounds.trim() && 'Enter your grounds for review.'} />
        </View>

        {preview ? (
          <Text accessibilityLiveRegion="polite" style={[styles.detail, { color: theme.ink }]}>
            Evidence · {evidence?.name || 'None attached'}
          </Text>
        ) : (
          <TicketFilePicker theme={theme} file={evidence} onChange={setEvidence} />
        )}
        {preview && <SupportButton theme={theme} outlined disabled={busy} title="Edit appeal"
          onPress={() => { setPreview(false); setError(''); }} />}
        </>}
      </ScrollView>

      <SupportButton theme={theme} title={lookup ? 'Check status' : preview ? 'Submit appeal' : 'Preview appeal'}
        disabled={busy || (lookup && !code.trim())} onPress={preview || lookup ? send : previewAppeal} />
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
});
