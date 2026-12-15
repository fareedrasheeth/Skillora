import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getDocumentAsync } from 'expo-document-picker';
import X from 'lucide-react-native/icons/x';
import { SupportButton } from './SupportControls';

export function Sheet({ title, theme, onClose, children }) {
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

export function AttachmentSheet({ theme, customer, attachment, onSave, onClose }) {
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

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontFamily: 'DMSans_600SemiBold', fontSize: 14, lineHeight: 20 },
  input: { borderWidth: 1, borderRadius: 12, minHeight: 50, justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  body: { fontFamily: 'DMSans_400Regular', fontSize: 15, lineHeight: 22, letterSpacing: -0.15 },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#141C3960' },
  sheet: { maxHeight: '90%', borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingBottom: 12 },
  handle: { height: 4, width: 42, borderRadius: 2, alignSelf: 'center', marginTop: 10 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', padding: 12, paddingLeft: 20 },
  sheetTitle: { flex: 1, fontFamily: 'PlusJakartaSans_700Bold', fontSize: 24, letterSpacing: -0.7 },
  close: { height: 48, width: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  option: { minHeight: 56, paddingVertical: 12, marginHorizontal: 20, flexDirection: 'row', alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth },
  fileContent: { marginHorizontal: 20, paddingVertical: 20, gap: 32 },
});
