import { useRef, useState } from 'react';
import {
  Keyboard, Modal, Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, View, useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getDocumentAsync } from 'expo-document-picker';
import Check from 'lucide-react-native/icons/check';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import Clock3 from 'lucide-react-native/icons/clock-3';
import Paperclip from 'lucide-react-native/icons/paperclip';
import X from 'lucide-react-native/icons/x';
import { helpTheme } from './helpTheme';
import { SupportButton, SupportHeader, SupportRow } from './SupportControls';

function Sheet({ title, theme, onClose, children }) {
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={onClose} />
        <SafeAreaView edges={['bottom']} style={[styles.sheet, { backgroundColor: theme.paper }]}>
          <View style={[styles.handle, { backgroundColor: theme.line }]} />
          <View style={styles.sheetHeader}>
            <Text accessibilityRole="header" style={[styles.sheetTitle, { color: theme.ink }]}>{title}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose}
              style={[styles.close, { backgroundColor: theme.soft }]}>
              <X size={20} color={theme.sub} />
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled">{children}</ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

function AttachmentSheet({ theme, customer, attachment, onSave, onClose }) {
  const [file, setFile] = useState(attachment);
  const [error, setError] = useState('');
  const [picking, setPicking] = useState(false);

  async function chooseFile() {
    setError('');
    setPicking(true);
    try {
      const result = await getDocumentAsync({ copyToCacheDirectory: false });
      if (!result.canceled) setFile(result.assets[0].name);
    } catch {
      setError('Could not open the file. Try choosing it again.');
    } finally {
      setPicking(false);
    }
  }

  return (
    <Sheet title={customer ? 'Attach a file' : 'Attachments'} theme={theme} onClose={onClose}>
      <View style={styles.fileContent}>
        <Text style={[styles.body, { color: theme.sub }]}>Only the filename is kept in this demo.</Text>
        <View style={styles.field}>
          <Text style={[styles.label, { color: theme.sub }]}>Device files</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Choose a file" disabled={picking}
            onPress={chooseFile} style={[styles.input, { borderColor: theme.edge }]}>
            <Text style={[styles.body, { color: theme.ink }]}>{file || 'Choose a file'}</Text>
          </Pressable>
        </View>
        {error && <Text accessibilityRole="alert" style={{ color: theme.error }}>{error}</Text>}
        {!!attachment && (
          <Pressable accessibilityRole="button" onPress={() => onSave('')} style={styles.option}>
            <Text style={[styles.label, { color: theme.error }]}>Remove attachment</Text>
          </Pressable>
        )}
      </View>
      <SupportButton theme={theme} title={customer ? 'Attach file' : 'Done'} disabled={!file || picking}
        onPress={() => onSave(file)} />
    </Sheet>
  );
}

export default function ContactSupport({ role, requester, categories, draft, onChange, onBack, onCreate }) {
  const dark = useColorScheme() === 'dark';
  const theme = helpTheme(role, dark);
  const scroll = useRef(null);
  const [sheet, setSheet] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const category = categories.find((item) => item.id === draft.categoryId);

  function openSheet(name) {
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
                accessibilityLabel={label} value={draft[key]} onChangeText={(text) => update(key, text)}
                multiline={key === 'description'} placeholder={requester[key]} placeholderTextColor={theme.sub}
                style={[styles.input, styles.body, { color: theme.ink, borderColor: invalid ? theme.error : theme.edge }]}
              />
              {invalid && <Text accessibilityRole="alert" style={{ color: theme.error }}>{error}</Text>}
            </View>
          );
        })}

        <SupportRow icon={Paperclip} background={theme.sky} color={theme.blue} theme={theme}
          title={draft.attachment ? 'Change attachment' : 'Add attachment'}
          detail={draft.attachment || 'Visible to authorised reviewers'} onPress={() => openSheet('attachment')} />

        <View style={[styles.notice, { backgroundColor: theme.honey }]}>
          <Clock3 size={20} color={theme.amber} strokeWidth={1.8} />
          <View style={styles.flex}>
            <Text style={[styles.noticeTitle, { color: theme.amber }]}>Keep private details safe</Text>
            <Text style={[styles.detail, { color: theme.ink }]}>
              Include a reference. Leave out passwords, identity documents and payment details.
            </Text>
          </View>
        </View>
        <Text style={[styles.detail, styles.hint, { color: theme.sub }]}>Demo only. Tickets stay in this session.</Text>
      </ScrollView>

      <SupportButton title="Create ticket" theme={theme} onPress={submit} />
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
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#141C3960' },
  sheet: { maxHeight: '90%', borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingBottom: 12 },
  handle: { height: 4, width: 42, borderRadius: 2, alignSelf: 'center', marginTop: 10 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', padding: 12, paddingLeft: 20 },
  sheetTitle: { flex: 1, fontFamily: 'PlusJakartaSans_700Bold', fontSize: 24, letterSpacing: -0.7 },
  close: { height: 48, width: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  option: { minHeight: 56, paddingVertical: 12, marginHorizontal: 20, flexDirection: 'row', alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth },
  fileContent: { marginHorizontal: 20, paddingVertical: 20, gap: 32 },
});
