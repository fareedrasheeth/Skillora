import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme,
  useWindowDimensions,
} from 'react-native';
import { Link } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getTheme } from '@skillora/shared';
import { getProfessionalScreenLayout } from './layout.js';

export function useProfessionalTheme() {
  const colorScheme = useColorScheme();
  return getTheme('work', colorScheme === 'dark' ? 'dark' : 'light');
}

export function Screen({ children, contentStyle, footer }) {
  const theme = useProfessionalTheme();
  const { width, fontScale } = useWindowDimensions();
  const layout = getProfessionalScreenLayout(width, fontScale);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          {
            paddingBottom: footer ? layout.footerPadding : 28,
            maxWidth: layout.maxWidth,
            paddingHorizontal: layout.horizontalPadding,
          },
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

export function ContentList({ children, style }) {
  return (
    <View accessibilityRole="list" style={[styles.contentList, style]}>
      {children}
    </View>
  );
}

function getToneColors(theme, tone) {
  return {
    neutral: { foreground: theme.text, background: theme.surfaceMuted },
    info: { foreground: theme.primary, background: theme.surfaceMuted },
    success: { foreground: theme.success, background: theme.successSurface },
    warning: { foreground: theme.warning, background: theme.warningSurface },
    danger: { foreground: theme.danger, background: theme.dangerSurface },
  }[tone] || { foreground: theme.text, background: theme.surfaceMuted };
}

export function StatusBadge({ label, tone = 'neutral', style }) {
  const theme = useProfessionalTheme();
  const colors = getToneColors(theme, tone);

  return (
    <View style={[
      styles.statusBadge,
      { backgroundColor: colors.background },
      style,
    ]}>
      <Text style={[styles.statusBadgeText, { color: colors.foreground }]}>{label}</Text>
    </View>
  );
}

export function EmptyState({
  title,
  description,
  actionHref,
  actionLabel,
  style,
}) {
  const theme = useProfessionalTheme();

  return (
    <Surface style={[styles.emptyState, style]}>
      <Text accessibilityRole="header" style={[styles.emptyTitle, { color: theme.text }]}>
        {title}
      </Text>
      {description ? (
        <Text style={[styles.emptyDescription, { color: theme.textMuted }]}>
          {description}
        </Text>
      ) : null}
      {actionHref && actionLabel ? (
        <ActionButton href={actionHref} secondary>{actionLabel}</ActionButton>
      ) : null}
    </Surface>
  );
}

export function FeedbackMessage({ message, tone = 'info', style }) {
  const theme = useProfessionalTheme();
  if (!message) return null;

  const { foreground } = getToneColors(theme, tone);

  return (
    <Text
      accessibilityLiveRegion="polite"
      style={[styles.feedbackMessage, { color: foreground }, style]}
    >
      {message}
    </Text>
  );
}

export function ConfirmationOverlay({
  visible,
  presentation = 'dialog',
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  danger = false,
  onConfirm,
  onDismiss,
}) {
  const theme = useProfessionalTheme();
  const isSheet = presentation === 'sheet';

  function confirm() {
    onConfirm();
    onDismiss();
  }

  return (
    <Modal
      animationType={isSheet ? 'slide' : 'fade'}
      onRequestClose={onDismiss}
      statusBarTranslucent
      transparent
      visible={visible}
    >
      <View style={[styles.confirmationRoot, isSheet && styles.confirmationSheetRoot]}>
        <Pressable
          accessibilityLabel="Dismiss confirmation"
          accessibilityRole="button"
          onPress={onDismiss}
          style={StyleSheet.absoluteFillObject}
        />
        <View
          accessibilityViewIsModal
          onAccessibilityEscape={onDismiss}
          style={[
            styles.confirmationPanel,
            { backgroundColor: theme.surface, borderColor: theme.border },
            isSheet && styles.confirmationSheetPanel,
          ]}
        >
          {isSheet ? <View style={[styles.sheetHandle, { backgroundColor: theme.border }]} /> : null}
          <View style={styles.confirmationHeader}>
            <Text accessibilityRole="header" style={[styles.confirmationTitle, { color: theme.text }]}>
              {title}
            </Text>
            <Pressable
              accessibilityLabel="Close confirmation"
              accessibilityRole="button"
              onPress={onDismiss}
              style={styles.confirmationClose}
            >
              <Text style={[styles.confirmationCloseText, { color: theme.primary }]}>Close</Text>
            </Pressable>
          </View>
          <Text style={[styles.confirmationMessage, { color: theme.textMuted }]}>{message}</Text>
          <View style={styles.confirmationActions}>
            <ActionButton onPress={confirm} danger={danger}>{confirmLabel}</ActionButton>
            <ActionButton onPress={onDismiss} secondary>{cancelLabel}</ActionButton>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function ActionButton({
  children,
  onPress,
  href,
  secondary = false,
  danger = false,
  disabled = false,
  loading = false,
  loadingLabel = 'Working...',
}) {
  const theme = useProfessionalTheme();
  const unavailable = disabled || loading;
  const button = (
    <Pressable
      accessibilityLabel={loading ? loadingLabel : undefined}
      accessibilityRole="button"
      accessibilityState={{ disabled: unavailable, busy: loading }}
      disabled={unavailable}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: danger
            ? theme.dangerSurface
            : secondary ? theme.surfaceMuted : theme.primary,
          borderColor: danger ? theme.danger : secondary ? theme.border : theme.primary,
          opacity: unavailable ? 0.55 : pressed ? 0.82 : 1,
        },
      ]}
    >
      <View style={styles.buttonContent}>
        {loading ? (
          <ActivityIndicator
            accessibilityLabel={loadingLabel}
            color={danger ? theme.danger : secondary ? theme.primary : theme.onPrimary}
            size="small"
          />
        ) : null}
        <Text style={[
          styles.buttonText,
          { color: danger ? theme.danger : secondary ? theme.text : theme.onPrimary },
        ]}>
          {loading ? loadingLabel : children}
        </Text>
      </View>
    </Pressable>
  );

  if (href && !unavailable) {
    return (
      <Link href={href} asChild>
        {button}
      </Link>
    );
  }

  return button;
}

export function RouteFallback({ title, message, href, actionLabel }) {
  const theme = useProfessionalTheme();

  return (
    <Screen>
      <ScreenTitle title={title} />
      <Surface style={styles.routeFallback}>
        <Text accessibilityLiveRegion="polite" style={[styles.noticeText, { color: theme.textMuted }]}>
          {message}
        </Text>
        <ActionButton href={href}>{actionLabel}</ActionButton>
      </Surface>
    </Screen>
  );
}

export function TextField({
  label,
  value,
  onChangeText,
  error,
  accessibilityHint,
  disabled = false,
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
        accessibilityHint={error ? `Error: ${error}` : accessibilityHint}
        accessibilityState={{ disabled }}
        autoCapitalize={autoCapitalize}
        autoComplete={autoComplete}
        editable={!disabled}
        keyboardType={keyboardType}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        value={value}
        placeholderTextColor={theme.textMuted}
        style={[
          styles.input,
          {
            backgroundColor: disabled ? theme.surfaceMuted : theme.surface,
            borderColor: error ? theme.danger : theme.border,
            color: disabled ? theme.textMuted : theme.text,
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
            style={StyleSheet.flatten([
              styles.tab,
              active === tab.id && { backgroundColor: theme.surfaceMuted },
            ])}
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
    alignSelf: 'center',
    paddingTop: 16,
  },
  notice: {
    padding: 14,
    borderWidth: 1,
    borderRadius: 14,
  },
  routeFallback: {
    gap: 12,
  },
  contentList: {
    gap: 12,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  emptyState: {
    gap: 6,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  emptyDescription: {
    fontSize: 12,
    lineHeight: 18,
  },
  feedbackMessage: {
    marginTop: 14,
    fontSize: 12,
    lineHeight: 18,
  },
  confirmationRoot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  confirmationSheetRoot: {
    justifyContent: 'flex-end',
    paddingHorizontal: 0,
  },
  confirmationPanel: {
    width: '100%',
    maxWidth: 420,
    gap: 12,
    padding: 20,
    borderWidth: 1,
    borderRadius: 18,
  },
  confirmationSheetPanel: {
    maxWidth: '100%',
    paddingBottom: 28,
    borderBottomRightRadius: 0,
    borderBottomLeftRadius: 0,
    borderTopRightRadius: 20,
    borderTopLeftRadius: 20,
  },
  sheetHandle: {
    width: 38,
    height: 4,
    alignSelf: 'center',
    borderRadius: 2,
  },
  confirmationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  confirmationTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '800',
  },
  confirmationClose: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  confirmationCloseText: {
    fontSize: 12,
    fontWeight: '700',
  },
  confirmationMessage: {
    fontSize: 13,
    lineHeight: 20,
  },
  confirmationActions: {
    gap: 10,
    marginTop: 4,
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
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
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
    textAlign: 'center',
  },
});
