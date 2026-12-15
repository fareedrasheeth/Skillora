import { Pressable, StyleSheet, Text, View } from 'react-native';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';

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

export function SupportButton({ theme, title, onPress, disabled = false }) {
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.primary, { backgroundColor: theme.accent }, (pressed || disabled) && styles.pressed]}>
      <Text style={[styles.label, { color: theme.onAccent }]}>{title}</Text>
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
});
