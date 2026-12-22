import { useRef, useState } from 'react';
import {
  Keyboard, Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, View, useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Check from 'lucide-react-native/icons/check';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import Clock3 from 'lucide-react-native/icons/clock-3';
import Paperclip from 'lucide-react-native/icons/paperclip';
import { AttachmentSheet, Sheet } from './SupportSheets';
import { TicketFilePicker } from './TicketMessaging';
import { helpTheme } from './helpTheme';
import { SupportButton, SupportHeader, SupportRow } from './SupportControls';

export default function ContactSupport({ role, requester, categories, draft, onChange, onBack, onCreate, connected, saving, error }) {
  const dark = useColorScheme() === 'dark';
  const theme = helpTheme(role, dark);
  const scroll = useRef(null);
  const [sheet, setSheet] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const category = categories.find((item) => item.id === draft.categoryId);

  function openSheet(name) {
    if (saving) return;
    Keyboard.dismiss();
    setSheet(name);
  }

  function update(field, value) {
    onChange({ ...draft, [field]: value });
    setSheet(null);
  }

  function submit() {
    Keyboard.dismiss();
    const subject = draft.subject.trim();
    const description = draft.description.trim();
    if (!category || !subject || !description) {
      setSubmitted(true);
      scroll.current?.scrollTo({ y: 0 });
      return;
    }
    onCreate({
      ...draft, subject, description,
      ...(role === 'company' && { companyId: requester.companyId }),
    });
  }

  const fields = [
    { key: 'subject', label: 'Subject', error: 'Enter a subject.' },
    { key: 'description', label: 'Description', error: 'Describe what you need help with.' },
  ];

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.paper }]}>
      <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />
      <SupportHeader theme={theme} title="Contact support" onBack={onBack} />
      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        contentContainerStyle={styles.content}>
        <Text style={[styles.requester, { color: theme.ink }]}>{requester.name}  ·  {requester.roleLabel}</Text>

        <View style={styles.field}>
          <Text style={[styles.label, { color: theme.sub }]}>Category</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Category"
            accessibilityValue={{ text: category?.name ?? 'Choose a category' }}
            onPress={() => openSheet('category')}
            style={[styles.input, styles.select, { borderColor: submitted && !category ? theme.error : theme.edge }]}>
            <Text style={[styles.body, styles.flex, { color: category ? theme.ink : theme.sub }]}>
              {category?.name ?? 'Choose a category'}
            </Text>
            <ChevronDown size={20} color={theme.sub} />
          </Pressable>
          {submitted && !category && <Text accessibilityRole="alert" style={{ color: theme.error }}>Choose a category.</Text>}
        </View>

        {fields.map(({ key, label, error }) => {
          const invalid = submitted && !draft[key].trim();
          return (
            <View key={key} style={styles.field}>
              <Text style={[styles.label, { color: theme.sub }]}>{label}</Text>
              <TextInput
                editable={!saving}
                accessibilityLabel={label} value={draft[key]} onChangeText={(text) => update(key, text)}
                multiline={key === 'description'} placeholder={requester[key]} placeholderTextColor={theme.sub}
                style={[styles.input, styles.body, { color: theme.ink, borderColor: invalid ? theme.error : theme.edge }]}
              />
              {invalid && <Text accessibilityRole="alert" style={{ color: theme.error }}>{error}</Text>}
            </View>
          );
        })}

        {connected && <TicketFilePicker theme={theme} file={draft.file} disabled={saving}
          onChange={file => update('file', file)} />}
        {!connected && <SupportRow icon={Paperclip} background={theme.sky} color={theme.blue} theme={theme}
          title={draft.attachment ? 'Change attachment' : 'Add attachment'}
          detail={draft.attachment || 'Visible to authorised reviewers'} onPress={() => openSheet('attachment')} />}

        <View style={[styles.notice, { backgroundColor: theme.honey }]}>
          <Clock3 size={20} color={theme.amber} strokeWidth={1.8} />
          <View style={styles.flex}>
            <Text style={[styles.noticeTitle, { color: theme.amber }]}>Keep private details safe</Text>
            <Text style={[styles.detail, { color: theme.ink }]}>
              Include a reference. Leave out passwords, identity documents and payment details.
            </Text>
          </View>
        </View>
        {!connected && <Text style={[styles.detail, styles.hint, { color: theme.sub }]}>Demo only. Tickets stay in this session.</Text>}
        {!!error && <Text accessibilityRole="alert" style={{ color: theme.error }}>{error}</Text>}
      </ScrollView>

      <SupportButton title={saving ? 'Creating…' : 'Create ticket'} disabled={saving} theme={theme} onPress={submit} />
      {sheet === 'category' && (
        <Sheet title="Category" theme={theme} onClose={() => setSheet(null)}>
          {categories.map((item) => (
            <Pressable key={item.id} accessibilityRole="radio" accessibilityState={{ checked: item.id === draft.categoryId }}
              onPress={() => update('categoryId', item.id)} style={[styles.option, { borderBottomColor: theme.line }]}>
              <Text style={[styles.body, styles.flex, { color: theme.ink }]}>{item.name}</Text>
              {item.id === draft.categoryId && <Check size={20} color={theme.accent} />}
            </Pressable>
          ))}
        </Sheet>
      )}
      {sheet === 'attachment' && (
        <AttachmentSheet theme={theme} customer={role === 'customer'} attachment={draft.attachment}
          onClose={() => setSheet(null)} onSave={(name) => update('attachment', name)} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  content: { paddingHorizontal: 20, paddingVertical: 16, gap: 24 },
  requester: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 17, lineHeight: 24, marginBottom: 11 },
  field: { gap: 6 },
  label: { fontFamily: 'DMSans_600SemiBold', fontSize: 14, lineHeight: 20 },
  input: { borderWidth: 1, borderRadius: 12, minHeight: 50, justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  body: { fontFamily: 'DMSans_400Regular', fontSize: 15, lineHeight: 22, letterSpacing: -0.15 },
  select: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  notice: { marginTop: 16, minHeight: 112, padding: 14, flexDirection: 'row', gap: 10, borderRadius: 16 },
  noticeTitle: { fontFamily: 'DMSans_700Bold', fontSize: 15, lineHeight: 22, marginBottom: 2 },
  detail: { fontFamily: 'DMSans_500Medium', fontSize: 13, lineHeight: 18 },
  hint: { textAlign: 'center' },
  option: { minHeight: 56, paddingVertical: 12, marginHorizontal: 20, flexDirection: 'row', alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth },
});
