import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme,
} from 'react-native';
import { Link } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getTheme } from '@skillora/shared';

export function useProfessionalTheme() {
  const colorScheme = useColorScheme();
  return getTheme('work', colorScheme === 'dark' ? 'dark' : 'light');
}

export function Screen({ children, contentStyle, footer }) {
  const theme = useProfessionalTheme();

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          { paddingBottom: footer ? 100 : 28 },
          contentStyle,
        ]}
      >
        {children}
      </ScrollView>
      {footer}
    </SafeAreaView>
  );
}

export function PreviewNotice({ children }) {
  const theme = useProfessionalTheme();

  return (
    <View style={[styles.notice, { backgroundColor: theme.surfaceMuted, borderColor: theme.border }]}>
      <Text style={[styles.noticeText, { color: theme.text }]}>{children}</Text>
    </View>
  );
}

export function ScreenTitle({ eyebrow, title, subtitle }) {
  const theme = useProfessionalTheme();

  return (
    <View style={styles.titleBlock}>
      {eyebrow ? (
        <Text style={[styles.eyebrow, { color: theme.primary }]}>{eyebrow}</Text>
      ) : null}
      <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
        {title}
      </Text>
      {subtitle ? (
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>{subtitle}</Text>
      ) : null}
    </View>
  );
}

export function Surface({ children, style }) {
  const theme = useProfessionalTheme();

  return (
    <View style={[styles.surface, { backgroundColor: theme.surface, borderColor: theme.border }, style]}>
      {children}
    </View>
  );
}

export function ActionButton({ children, onPress, href, secondary = false, disabled = false }) {
  const theme = useProfessionalTheme();
  const button = (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: secondary ? theme.surfaceMuted : theme.primary,
          borderColor: secondary ? theme.border : theme.primary,
          opacity: disabled ? 0.55 : pressed ? 0.82 : 1,
        },
      ]}
    >
      <Text style={[styles.buttonText, { color: secondary ? theme.text : theme.onPrimary }]}>
        {children}
      </Text>
    </Pressable>
  );

  if (href) {
    return (
      <Link href={href} asChild>
        {button}
      </Link>
    );
  }

  return button;
}

export function TextField({
  label,
  value,
  onChangeText,
  error,
  secureTextEntry = false,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  autoComplete,
}) {
  const theme = useProfessionalTheme();

  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: theme.textMuted }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        autoCapitalize={autoCapitalize}
        autoComplete={autoComplete}
        keyboardType={keyboardType}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        value={value}
        placeholderTextColor={theme.textMuted}
        style={[
          styles.input,
          {
            backgroundColor: theme.surface,
            borderColor: error ? theme.danger : theme.border,
            color: theme.text,
          },
        ]}
      />
      {error ? (
        <Text accessibilityLiveRegion="polite" style={[styles.fieldError, { color: theme.danger }]}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export function ProfessionalTabs({ active }) {
  const theme = useProfessionalTheme();
  const tabs = [
    { id: 'today', label: 'Today', href: '/professional' },
    { id: 'jobs', label: 'Jobs', href: '/professional/jobs' },
    { id: 'schedule', label: 'Schedule', href: '/professional/schedule' },
    { id: 'career', label: 'Career', href: '/professional/career' },
    { id: 'profile', label: 'Profile', href: '/professional/profile' },
  ];

  return (
    <View style={[styles.tabs, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      {tabs.map((tab) => (
        <Link key={tab.id} href={tab.href} asChild>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: active === tab.id }}
            style={[
              styles.tab,
              active === tab.id && { backgroundColor: theme.surfaceMuted },
            ]}
          >
            <Text style={[
              styles.tabText,
              { color: active === tab.id ? theme.primary : theme.textMuted },
            ]}
            >
              {tab.label}
            </Text>
          </Pressable>
        </Link>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    width: '100%',
    maxWidth: 620,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  notice: {
    padding: 14,
    borderWidth: 1,
    borderRadius: 14,
  },
  noticeText: {
    fontSize: 13,
    lineHeight: 19,
  },
  titleBlock: {
    gap: 7,
    marginTop: 20,
    marginBottom: 18,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.9,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 30,
    lineHeight: 37,
    fontWeight: '800',
    letterSpacing: -0.7,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
  },
  surface: {
    padding: 16,
    borderWidth: 1,
    borderRadius: 16,
  },
  button: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderWidth: 1,
    borderRadius: 12,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '700',
  },
  field: {
    gap: 7,
    marginBottom: 17,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
  input: {
    minHeight: 50,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 12,
    fontSize: 15,
  },
  fieldError: {
    fontSize: 12,
    lineHeight: 17,
  },
  tabs: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    left: 12,
    maxWidth: 600,
    alignSelf: 'center',
    flexDirection: 'row',
    padding: 6,
    borderWidth: 1,
    borderRadius: 18,
  },
  tab: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
