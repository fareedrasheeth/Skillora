import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import CircleCheck from 'lucide-react-native/icons/circle-check';

export function SupportHeader({ theme, title, onBack }) {
  return (
    <View style={styles.header}>
      <Pressable accessibilityRole="button" accessibilityLabel="Back" style={styles.control} onPress={onBack}>
        <ArrowLeft size={21} color={theme.ink} />
      </Pressable>
      <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>{title}</Text>
    </View>
  );
}

export function SupportField({ theme, label, error, ...input }) {
  return (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: theme.sub }]}>{label}</Text>
      <TextInput accessibilityLabel={label} placeholderTextColor={theme.sub}
        style={[styles.input, { color: theme.ink, borderColor: error ? theme.error : theme.edge }]}
        {...input} />
      {!!error && <Text accessibilityRole="alert" style={{ color: theme.error }}>{error}</Text>}
    </View>
  );
}

export function SupportButton({ theme, title, onPress, disabled = false, outlined = false }) {
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
      style={({ pressed }) => [
        styles.primary, outlined ? { borderWidth: 1, borderColor: theme.edge } : { backgroundColor: theme.accent },
        (pressed || disabled) && styles.pressed,
      ]}>
      <Text style={[styles.label, { color: outlined ? theme.ink : theme.onAccent }]}>{title}</Text>
    </Pressable>
  );
}

export function SupportToast({ role, message, onDismiss }) {
  const customer = role === 'customer';
  return (
    <Pressable accessibilityRole="button" accessibilityLiveRegion="polite" accessibilityHint="Dismiss message"
      onPress={onDismiss} style={[styles.toast, { backgroundColor: customer ? '#201544' : '#141C39' }]}>
      <CircleCheck size={22} color={customer ? '#FF806F' : '#42DFCB'} />
      <Text style={[styles.label, styles.toastText]}>{message}</Text>
    </Pressable>
  );
}

export function SupportRow({ icon: Icon, background, color, title, detail, theme, onPress }) {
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

const styles = StyleSheet.create({
  field: { gap: 6 },
  fieldLabel: { fontFamily: 'DMSans_600SemiBold', fontSize: 14, lineHeight: 20 },
  input: {
    fontFamily: 'DMSans_400Regular', fontSize: 15, lineHeight: 22, letterSpacing: -0.15,
    borderWidth: 1, borderRadius: 12, minHeight: 50, paddingHorizontal: 16, paddingVertical: 12,
  },
  header: { flexDirection: 'row', alignItems: 'center', paddingLeft: 6, gap: 4 },
  control: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 20, lineHeight: 28, letterSpacing: -0.6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  icon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  rowBody: { flex: 1, minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: 1 },
  copy: { flex: 1, paddingVertical: 12, gap: 1 },
  label: { fontFamily: 'DMSans_700Bold', fontSize: 15, lineHeight: 22, letterSpacing: -0.15 },
  detail: { fontFamily: 'DMSans_500Medium', fontSize: 13, lineHeight: 18 },
  primary: { marginHorizontal: 20, marginVertical: 12, minHeight: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.82 },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, padding: 16, borderRadius: 16, marginBottom: 10 },
  toastText: { color: '#FFFFFF', flex: 1 },
});
