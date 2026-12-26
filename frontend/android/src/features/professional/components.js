import { createContext, useCallback, useContext, useEffect, useId, useState } from 'react';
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
import { Link, usePathname, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getTheme } from '@skillora/shared';
import { getProfessionalScreenLayout } from './layout.js';

export function useProfessionalTheme() {
  const colorScheme = useColorScheme();
  const dark = colorScheme === 'dark';
  return {
    ...getTheme('work', dark ? 'dark' : 'light'),
    isDark: dark,
    hero: dark ? '#203565' : '#192E75',
    onHero: '#FFFFFF',
    heroAccent: '#42DFCB',
  };
}

const CompactHeading = createContext(false);

export function BackHeader({ href, label = 'Go back', children }) {
  const theme = useProfessionalTheme();
  return (
    <View style={styles.backHeader}>
      <Link href={href} asChild>
        <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={8} style={styles.backIcon}>
          <Glyph name="back" color={theme.text} />
        </Pressable>
      </Link>
      <CompactHeading.Provider value>{children}</CompactHeading.Provider>
    </View>
  );
}

const mainRoutes = {
  '/professional': 'Today',
  '/professional/jobs': 'Jobs',
  '/professional/schedule': 'Schedule',
  '/professional/career': 'Career',
  '/professional/profile': 'Profile',
};

// Line icons drawn with native views so they work in Expo Go.
export function Glyph({ name, color }) {
  const parts = [];
  function box(x, y, width, height, radius = 0) {
    parts.push(<View key={parts.length} style={[styles.glyphPart, {
      left: x, top: y, width, height, borderRadius: radius, borderColor: color,
    }]} />);
  }
  function line(x1, y1, x2, y2, thickness = 1.8) {
    const length = Math.hypot(x2 - x1, y2 - y1);
    const angle = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
    parts.push(<View key={parts.length} style={[styles.glyphPart, {
      left: (x1 + x2 - length) / 2, top: (y1 + y2 - thickness) / 2,
      width: length, height: thickness, borderWidth: 0, borderRadius: thickness / 2,
      backgroundColor: color, transform: [{ rotate: `${angle}deg` }],
    }]} />);
  }
  const icons = {
    today: () => { box(3,3,7,7,1.5); box(14,3,7,7,1.5); box(3,14,7,7,1.5); box(14,14,7,7,1.5); },
    jobs: () => { box(3,8,18,13,3); box(8,4,8,6,2); line(4,13,20,13); line(11,13,13,13); },
    schedule: () => { box(3,5,18,16,3); line(4,10,20,10); line(7,3,7,7); line(16,3,16,7); line(8,15,11,15); line(14,15,17,15); },
    career: () => { line(2,9,12,4); line(12,4,22,9); line(22,9,12,14); line(12,14,2,9); line(6,12,6,17); line(6,17,12,20); line(12,20,18,17); line(18,17,18,12); },
    profile: () => { box(8,3,8,8,4); line(4,21,5,17); line(5,17,9,14); line(9,14,15,14); line(15,14,19,17); line(19,17,20,21); },
    check: () => { line(5,12,10,17); line(10,17,19,7); },
    plus: () => { line(5,12,19,12); line(12,5,12,19); },
    bell: () => { line(5,17,19,17); line(6,17,7,10); line(7,10,9,6); line(9,6,15,6); line(15,6,17,10); line(17,10,18,17); line(10,20,14,20); },
    skills: () => { box(4,3,16,18,3); line(8,8,16,8); line(8,13,16,13); },
    verification: () => { line(12,3,20,6); line(20,6,19,15); line(19,15,12,21); line(12,21,5,15); line(5,15,4,6); line(4,6,12,3); line(8,12,11,15); line(11,15,16,9); },
    help: () => { box(3,3,18,18,9); line(9,8,14,8); line(14,8,15,11); line(15,11,12,13); line(12,16,12,17); },
    chat: () => { box(3,4,18,15,7); line(7,17,5,21); line(5,21,11,18); },
    location: () => { box(6,3,12,13,6); box(10,7,4,4,2); line(7,13,12,21); line(12,21,17,13); },
    calendar: () => { box(3,5,18,16,3); line(4,10,20,10); line(7,3,7,7); line(16,3,16,7); box(13,13,6,6,3); },
    image: () => { box(3,4,18,17,3); box(7,7,4,4,2); line(5,18,11,12); line(11,12,15,16); line(15,16,18,13); },
    camera: () => { box(3,7,18,14,3); box(8,3,8,5,2); box(9,10,7,7,4); },
    document: () => { box(5,3,14,18,2); line(8,9,16,9); line(8,13,16,13); line(8,17,14,17); },
    building: () => { box(5,3,14,18,2); line(8,8,10,8); line(14,8,16,8); line(8,12,10,12); line(14,12,16,12); line(11,21,11,16); line(14,21,14,16); },
    edit: () => { line(5,18,7,13); line(7,13,16,4); line(16,4,20,8); line(20,8,11,17); line(11,17,5,19); },
    arrow: () => { line(4,12,19,12); line(14,7,19,12); line(19,12,14,17); },
    back: () => { line(5,12,20,12); line(5,12,11,6); line(5,12,11,18); },
    more: () => { box(4,10,3,3,2); box(10.5,10,3,3,2); box(17,10,3,3,2); },
    filter: () => { line(3,7,21,7); line(6,12,18,12); line(9,17,15,17); },
    bookmark: () => { line(6,3,18,3); line(6,3,6,21); line(18,3,18,21); line(6,21,12,16); line(12,16,18,21); },
    info: () => { box(3,3,18,18,9); line(12,10,12,16); line(12,7,12,8); },
    search: () => { box(4,4,13,13,6.5); line(15,15,21,21); },
    tool: () => { line(5,19,15,9); line(15,9,19,10); line(19,10,21,5); line(21,5,17,7); line(17,7,14,4); line(14,4,15,9); },
    inbox: () => { line(3,13,6,6); line(6,6,18,6); line(18,6,21,13); line(21,13,21,20); line(21,20,3,20); line(3,20,3,13); line(3,13,9,13); line(9,13,11,16); line(11,16,14,16); line(14,16,16,13); line(16,13,21,13); },
    send: () => { line(3,10,21,3); line(21,3,15,21); line(15,21,11,13); line(11,13,3,10); line(11,13,21,3); },
  };
  icons[name]?.();
  return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.glyph}>{parts}</View>;
}

export function IconTile({ name, tone = 'blue' }) {
  const theme = useProfessionalTheme();
  const colors = (theme.isDark ? {
    blue: ['#21345D', '#9EBBFF'],
    green: ['#123B36', '#6DE3C7'],
    amber: ['#493821', '#FFD182'],
    red: ['#492831', '#FFABA5'],
    teal: ['#183653', '#8ECDFF'],
  } : {
    blue: ['#E5EBFA', '#254FDF'],
    green: ['#D4F1E9', '#006953'],
    amber: ['#F8ECD2', '#885300'],
    red: ['#FBE4E1', '#AD3029'],
    teal: ['#DCECF9', '#125DA0'],
  })[tone] || [theme.surfaceMuted, theme.primary];
  return <View style={[styles.iconTile, { backgroundColor: colors[0] }]}><Glyph name={name} color={colors[1]} /></View>;
}

export function HeaderAction({ icon, label, href, onPress, initials }) {
  const theme = useProfessionalTheme();
  const button = (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={StyleSheet.flatten([styles.headerAction, {
        backgroundColor: initials ? theme.successSurface : icon === 'edit' ? (theme.isDark ? '#21345D' : '#E5EBFA') : theme.surfaceMuted,
      }])}>
      {initials
        ? <Text style={[styles.initials, { color: theme.success }]}>{initials}</Text>
        : <Glyph name={icon} color={icon === 'edit' ? theme.primary : theme.text} />}
    </Pressable>
  );
  return href ? <Link href={href} asChild>{button}</Link> : button;
}

export function DesignRow({ icon, tone = 'blue', title, detail, href, onPress, trailing, divider = true, selected, accessibilityLabel }) {
  const theme = useProfessionalTheme();
  const content = (
    <>
      <IconTile name={icon} tone={tone} />
      <View style={[styles.designRowCopy, divider && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.border }]}>
        <View style={styles.designRowText}>
          <Text style={[styles.designRowTitle, { color: theme.text }]}>{title}</Text>
          {detail ? <Text style={[styles.designRowDetail, { color: theme.textMuted }]}>{detail}</Text> : null}
        </View>
        {trailing || ((href || onPress) ? <Text accessibilityElementsHidden style={[styles.rowArrow, { color: theme.textMuted }]}>›</Text> : null)}
      </View>
    </>
  );
  if (href) {
    return <Link href={href} asChild><Pressable accessibilityRole="button" style={styles.designRow}>{content}</Pressable></Link>;
  }
  if (onPress) {
    return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityState={selected == null ? undefined : { selected }} onPress={onPress} style={styles.designRow}>{content}</Pressable>;
  }
  return <View style={styles.designRow}>{content}</View>;
}

export function TimelineRow({ time, title, detail, tone = 'blue', href, last = false }) {
  const theme = useProfessionalTheme();
  const marker = tone === 'green' ? theme.tertiary : tone === 'muted' ? theme.textMuted : theme.primary;
  const row = (
    <>
      <Text style={[styles.timelineTime, { color: theme.textMuted }]}>{time}</Text>
      <View style={[styles.timelineMarker, { backgroundColor: marker }]} />
      <View style={[styles.timelineCopy, !last && { borderBottomColor: theme.border, borderBottomWidth: StyleSheet.hairlineWidth }]}>
        <View style={styles.timelineText}>
          <Text style={[styles.designRowTitle, { color: theme.text }]}>{title}</Text>
          {detail ? <Text style={[styles.designRowDetail, { color: theme.textMuted }]}>{detail}</Text> : null}
        </View>
        {href ? <Text accessibilityElementsHidden style={[styles.rowArrow, { color: theme.textMuted }]}>›</Text> : null}
      </View>
    </>
  );
  return href
    ? <Link href={href} asChild><Pressable accessibilityRole="button" style={styles.timelineRow}>{row}</Pressable></Link>
    : <View style={styles.timelineRow}>{row}</View>;
}

const NoticeRegistry = createContext(null);

function NoticeDetails({ text }) {
  const theme = useProfessionalTheme();
  const [open, setOpen] = useState(false);
  const preview = /preview|sample|example/i.test(text);
  return (
    <View style={styles.noticeDetails}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)}>
        <Text style={[styles.previewLabel, { color: theme.textMuted }]}>{preview ? 'Preview · sample data' : 'Workspace status'} {open ? '−' : '+'}</Text>
      </Pressable>
      {open ? <Text style={[styles.noticeText, { color: theme.textMuted }]}>{text}</Text> : null}
    </View>
  );
}

export function ActionDock({ children }) {
  const theme = useProfessionalTheme();
  const { width, fontScale } = useWindowDimensions();
  const layout = getProfessionalScreenLayout(width, fontScale);
  return (
    <View style={[styles.actionDock, { backgroundColor: theme.background, borderColor: theme.border, paddingHorizontal: layout.horizontalPadding }]}>
      <View style={styles.actionDockContent}>{children}</View>
    </View>
  );
}

export function Screen({ children, contentStyle, footer }) {
  const theme = useProfessionalTheme();
  const { width, fontScale } = useWindowDimensions();
  const layout = getProfessionalScreenLayout(width, fontScale);
  const [notices, setNotices] = useState({});
  const registerNotice = useCallback((id, text) => {
    setNotices((current) => {
      if (current[id] === text || (!text && !current[id])) return current;
      const next = { ...current };
      if (text) next[id] = text;
      else delete next[id];
      return next;
    });
  }, []);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          {
            paddingBottom: footer ? 16 : 28,
            maxWidth: layout.maxWidth,
            paddingHorizontal: layout.horizontalPadding,
          },
          contentStyle,
        ]}
      >
        <NoticeRegistry.Provider value={registerNotice}>
          {children}
        </NoticeRegistry.Provider>
        {Object.entries(notices).map(([id, text]) => <NoticeDetails key={id} text={text} />)}
      </ScrollView>
      {footer}
    </SafeAreaView>
  );
}

export function PreviewNotice({ children }) {
  const theme = useProfessionalTheme();
  const register = useContext(NoticeRegistry);
  const id = useId();
  const path = usePathname();
  const dataPage = path === '/professional/support' || /^\/professional(?:$|\/(?:jobs|schedule|career|profile|history|notifications|request|booking|work-order|vacancy)(?:\/|$))/.test(path);
  const move = Boolean(register && dataPage && typeof children === 'string'
    && /^(?:Preview|Example|Connected|Live|Signed in|Registration details)/i.test(children));
  useEffect(() => {
    if (!move) return undefined;
    register(id, children);
    return () => register(id, null);
  }, [register, id, children, move]);
  if (move) return null;
  return (
    <View style={[styles.notice, { backgroundColor: theme.isDark ? '#21345D' : '#E5EBFA', borderColor: 'transparent' }]}>
      <Glyph name="info" color={theme.primary} />
      <Text style={[styles.noticeText, { color: theme.text, flex: 1 }]}>{children}</Text>
    </View>
  );
}

export function ScreenTitle({ eyebrow, title, subtitle, actions }) {
  const theme = useProfessionalTheme();
  const path = usePathname();
  const compact = useContext(CompactHeading);
  const router = useRouter();
  const main = mainRoutes[path] === title;
  const headerAction = path === '/professional/schedule'
    ? { href: '/professional/availability', icon: 'plus', label: 'Set availability' }
    : path === '/professional' ? { href: '/professional/notifications', icon: 'bell', label: 'Notifications' } : null;

  if (compact) {
    return (
      <View style={styles.compactTitle}>
        <Text accessibilityRole="header" style={[styles.compactTitleText, { color: theme.text }]}>{title}</Text>
        {subtitle ? <Text style={[styles.subtitle, { color: theme.textMuted }]}>{subtitle}</Text> : null}
      </View>
    );
  }

  if (main) {
    return (
      <View style={styles.mainHeading}>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>{title}</Text>
        <View style={styles.headerActions}>
          {(actions || (headerAction ? [headerAction] : [])).map((action) => (
            <HeaderAction key={action.label} {...action} />
          ))}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.detailHeading}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Go back"
        hitSlop={8}
        onPress={() => router.canGoBack() ? router.back() : router.replace('/professional')}
        style={styles.backIcon}
      >
        <Glyph name="back" color={theme.text} />
      </Pressable>
      <View style={styles.compactTitle}>
        {eyebrow ? <Text style={[styles.eyebrow, { color: theme.primary }]}>{eyebrow}</Text> : null}
        <Text accessibilityRole="header" style={[styles.compactTitleText, { color: theme.text }]}>{title}</Text>
        {subtitle ? <Text style={[styles.subtitle, { color: theme.textMuted }]}>{subtitle}</Text> : null}
      </View>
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

export function MenuRow({ href, title, detail, icon = 'profile' }) {
  const theme = useProfessionalTheme();
  return (
    <Link href={href} asChild>
      <Pressable accessibilityRole="button" style={StyleSheet.flatten([styles.menuRow, { borderBottomColor: theme.border }])}>
        <View style={[styles.menuIcon, { backgroundColor: theme.surfaceMuted }]}>
          <Glyph name={icon} color={theme.primary} />
        </View>
        <View style={styles.menuCopy}>
          <Text style={[styles.menuTitle, { color: theme.text }]}>{title}</Text>
          {detail ? <Text style={[styles.menuDetail, { color: theme.textMuted }]}>{detail}</Text> : null}
        </View>
        <Text accessibilityElementsHidden style={[styles.menuArrow, { color: theme.textMuted }]}>›</Text>
      </Pressable>
    </Link>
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
  const path = usePathname();
  if (mainRoutes[path] && ['PREVIEW', 'DEMO PREVIEW', 'LIVE', 'LIVE SESSION', 'SYNCING', 'SYNC ERROR'].includes(label)) {
    return null;
  }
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
      style={StyleSheet.flatten([
        styles.button,
        {
          backgroundColor: danger
            ? theme.dangerSurface
            : secondary ? theme.surfaceMuted : theme.primary,
          borderColor: danger ? theme.danger : secondary ? theme.border : theme.primary,
          opacity: unavailable ? 0.55 : 1,
        },
      ])}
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
            borderColor: error ? theme.danger : theme.isDark ? '#808EAD' : '#7B87A0',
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
            <Glyph name={tab.id} color={active === tab.id ? theme.primary : theme.textMuted} />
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
  actionDock: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
    paddingBottom: 12,
  },
  actionDockContent: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    gap: 8,
  },
  safeArea: {
    flex: 1,
  },
  menuRow: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuCopy: { flex: 1, gap: 3 },
  menuTitle: { fontSize: 15, fontWeight: '700' },
  menuDetail: { fontSize: 12, lineHeight: 17 },
  menuArrow: { fontSize: 23 },
  detailHeading: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 18,
  },
  backHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 18,
  },
  backIcon: {
    width: 30,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backArrow: {
    fontSize: 32,
    lineHeight: 38,
  },
  compactTitle: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    gap: 4,
  },
  compactTitleText: {
    fontSize: 21,
    lineHeight: 28,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerAction: {
    width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center',
  },
  initials: { fontSize: 15, fontWeight: '700' },
  iconTile: {
    width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center',
  },
  designRow: { minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 12 },
  designRowCopy: { flex: 1, minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 8 },
  designRowText: { flex: 1, gap: 4 },
  designRowTitle: { fontSize: 15, fontWeight: '700', lineHeight: 21 },
  designRowDetail: { fontSize: 13, lineHeight: 19 },
  rowArrow: { fontSize: 24, lineHeight: 28 },
  timelineRow: { minHeight: 86, flexDirection: 'row', alignItems: 'center', gap: 12 },
  timelineTime: { width: 48, fontSize: 14, fontWeight: '600' },
  timelineMarker: { width: 4, height: 48, borderRadius: 2 },
  timelineCopy: { flex: 1, minHeight: 86, flexDirection: 'row', alignItems: 'center' },
  timelineText: { flex: 1, gap: 4, paddingVertical: 12 },
  noticeDetails: { marginTop: 20, paddingVertical: 8, gap: 8 },
  glyph: {
    width: 24,
    height: 24,
  },
  glyphPart: {
    position: 'absolute',
    borderWidth: 1.7,
  },
  mainHeading: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 12,
  },
  previewNotice: {
    marginBottom: 8,
  },
  previewToggle: {
    alignSelf: 'flex-start',
    minHeight: 36,
    justifyContent: 'center',
  },
  previewLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  content: {
    flexGrow: 1,
    width: '100%',
    alignSelf: 'center',
    paddingTop: 16,
  },
  notice: {
    padding: 16,
    borderWidth: 1,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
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
    fontSize: 24,
    lineHeight: 31,
    fontWeight: '800',
    letterSpacing: -0.55,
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
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    flexDirection: 'row',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderTopWidth: 1,
  },
  tab: {
    flex: 1,
    minHeight: 54,
    gap: 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
  },
  tabText: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
});
