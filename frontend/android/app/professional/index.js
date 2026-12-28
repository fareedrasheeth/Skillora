import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ActionButton,
  DesignRow,
  Glyph,
  TimelineRow,
  FeedbackMessage,
  PreviewNotice,
  ProfessionalTabs,
  Screen,
  ScreenTitle,
  Surface,
  useProfessionalTheme,
} from '../../src/features/professional/components.js';
import { Link } from 'expo-router';
import { buildTodayDashboardSummary } from '../../src/features/professional/profile.js';
import { useProfessionalProfile } from '../../src/features/professional/ProfessionalContext.js';

export default function ProfessionalTodayScreen() {
  const theme = useProfessionalTheme();
  const [showActions, setShowActions] = useState(false);
  const {
    profile,
    scheduleEvents,
    serviceRequests,
    registrationPreviewComplete,
    isAuthenticated,
    sessionStatus,
    dashboardSummary,
    dashboardStatus,
    dashboardError,
    refreshDashboard,
    signOut,
  } = useProfessionalProfile();

  useEffect(() => {
    if (!isAuthenticated) {
      return undefined;
    }

    const controller = new AbortController();
    refreshDashboard({ signal: controller.signal }).catch(() => { });
    return () => controller.abort();
  }, [isAuthenticated, refreshDashboard]);

  const derived = useMemo(
    () => buildTodayDashboardSummary({ profile, scheduleEvents, serviceRequests }),
    [profile, scheduleEvents, serviceRequests],
  );

  const todayEvents = Array.isArray(dashboardSummary?.todayEvents)
    ? dashboardSummary.todayEvents
    : derived.dayEvents;
  const nextBooking = dashboardSummary?.nextBooking !== undefined
    ? dashboardSummary.nextBooking
    : derived.nextBooking;
  const openRequestCount = typeof dashboardSummary?.openRequestCount === 'number'
    ? dashboardSummary.openRequestCount
    : derived.openRequestCount;

  return (
    <Screen contentStyle={styles.content} footer={<ProfessionalTabs active="today" />}>
      <ScreenTitle title="Today" actions={[
        { href: '/professional/notifications', icon: 'bell', label: 'Notifications' },
        { href: '/professional/profile', initials: String(profile.fullName || 'PR').split(' ').filter(Boolean).map((part) => part[0]).join('').slice(0, 2).toUpperCase(), label: 'Profile' },
      ]} />
      <PreviewNotice>
        {isAuthenticated
          ? (dashboardStatus === 'loaded'
            ? 'Connected to your live Skillora professional dashboard.'
            : 'Signed in to the Skillora API session. Requesting live dashboard summary...')
          : sessionStatus === 'expired'
            ? 'Your previous session expired. Sign in again to reconnect to live APIs.'
            : registrationPreviewComplete
              ? 'Your registration details are active in this local profile preview only. No account or authenticated session exists; visits and requests are sample data.'
              : 'Example dashboard content only. You are not signed in, and these sample visits and requests are not live data.'}
      </PreviewNotice>

      {isAuthenticated && dashboardStatus === 'loading' ? (
        <View style={styles.syncRow}>
          <ActivityIndicator color={theme.primary} size="small" />
          <Text style={[styles.sectionHint, { color: theme.textMuted }]}>Refreshing Today dashboard...</Text>
        </View>
      ) : null}

      {isAuthenticated && dashboardStatus === 'error' ? (
        <View style={styles.retryBlock}>
          <FeedbackMessage message={dashboardError} tone="danger" style={styles.feedback} />
          <ActionButton onPress={() => refreshDashboard().catch(() => { })} secondary>
            Retry dashboard sync
          </ActionButton>
        </View>
      ) : null}

      <Surface style={[styles.nextVisit, { backgroundColor: theme.hero, borderColor: theme.hero }]}>
        <View style={styles.heroTop}>
          <Text style={[styles.cardEyebrow, { color: theme.heroAccent }]}>
            {nextBooking ? `NEXT VISIT  ·  ${nextBooking.start} - ${nextBooking.end}` : 'NEXT VISIT'}
          </Text>
          <Glyph name="tool" color={theme.heroAccent} />
        </View>
        <Text style={[styles.visitTitle, { color: theme.onHero }]}>
          {nextBooking?.title || 'No visits scheduled'}
        </Text>
        <Text style={[styles.visitDetail, { color: theme.onHero }]}>
          {nextBooking
            ? `${nextBooking.customer}  ·  ${nextBooking.location}`
            : 'Your schedule is clear for this day.'}
        </Text>
        {nextBooking ? (
          <View style={styles.cardAction}>
            <Link href={{ pathname: '/professional/booking/[id]', params: { id: nextBooking.id } }} asChild>
              <Pressable accessibilityRole="button" style={styles.heroLink}>
                <Text style={[styles.heroLinkText, { color: theme.heroAccent }]}>Open booking  ›</Text>
              </Pressable>
            </Link>
          </View>
        ) : null}
      </Surface>

      <View style={styles.sectionHeading}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Today&apos;s schedule</Text>
        <Link href="/professional/schedule" asChild>
          <Pressable accessibilityRole="button" style={styles.heroLink}>
            <Text style={[styles.heroLinkText, { color: theme.primary }]}>Full week</Text>
          </Pressable>
        </Link>
      </View>
      <View style={styles.scheduleCard}>
        {todayEvents.length === 0 ? (
          <View style={styles.emptySchedule}>
            <Text style={[styles.scheduleDetail, { color: theme.textMuted }]}>
              No schedule entries for today.
            </Text>
          </View>
        ) : (
          todayEvents.map((item, index) => (
            <TimelineRow
              key={item.id}
              time={item.start}
              title={item.title}
              detail={item.kind === 'blocked' ? item.detail : `${item.location} · ${item.status}`}
              tone={item.kind === 'blocked' ? 'muted' : item.status === 'confirmed' ? 'green' : 'blue'}
              href={item.kind === 'booking' ? { pathname: '/professional/booking/[id]', params: { id: item.id } } : undefined}
              last={index === todayEvents.length - 1}
            />
          ))
        )}
      </View>

      <DesignRow
        icon="inbox" tone="amber" href="/professional/jobs"
        title={`${openRequestCount} quote requests`}
        detail={isAuthenticated && dashboardStatus === 'loaded' ? 'Open customer requests' : 'Sample request summary'}
      />

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: showActions }}
        onPress={() => setShowActions((value) => !value)}
        style={styles.sectionHeading}
      >
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Workspace actions</Text>
        <Text style={[styles.sectionHint, { color: theme.primary }]}>{showActions ? 'Hide' : 'Show'}</Text>
      </Pressable>
      {showActions ? <View style={styles.actions}>
        <ActionButton href="/professional/jobs">View service requests</ActionButton>
        <ActionButton href="/professional/schedule" secondary>Open schedule</ActionButton>
        <ActionButton href="/professional/history" secondary>History & earnings</ActionButton>
        <ActionButton href="/professional/career" secondary>Explore career opportunities</ActionButton>
        <ActionButton href="/professional/support" secondary>Help & support</ActionButton>
        <ActionButton href="/professional/work-orders" secondary>View work orders</ActionButton>
        <ActionButton href="/professional/notifications" secondary>Notifications</ActionButton>
        <ActionButton href="/professional/categories">Browse service categories</ActionButton>
        <ActionButton
          href={isAuthenticated || registrationPreviewComplete ? '/professional/profile' : '/professional/register'}
          secondary
        >
          {isAuthenticated
            ? 'Manage profile'
            : registrationPreviewComplete
              ? 'Review profile preview'
              : 'Create a professional account'}
        </ActionButton>
        {isAuthenticated ? (
          <ActionButton onPress={signOut} secondary>Sign out</ActionButton>
        ) : (
          <ActionButton href="/professional/sign-in" secondary>Sign in</ActionButton>
        )}
      </View> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 10,
  },
  topline: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  syncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  retryBlock: {
    gap: 8,
    marginTop: 10,
  },
  feedback: {
    marginTop: 0,
  },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  nextVisit: {
    marginTop: 16,
    padding: 20,
    gap: 9,
  },
  cardEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  visitTitle: {
    marginTop: 5,
    fontSize: 23,
    fontWeight: '800',
  },
  visitDetail: {
    fontSize: 14,
  },
  heroLink: {
    minHeight: 44,
    alignSelf: 'flex-start',
    justifyContent: 'center',
  },
  heroLinkText: {
    fontSize: 14,
    fontWeight: '700',
  },
  cardAction: {
    marginTop: 7,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 25,
    marginBottom: 10,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  sectionHint: {
    fontSize: 11,
  },
  scheduleCard: {
    paddingVertical: 0,
  },
  emptySchedule: {
    paddingVertical: 18,
  },
  scheduleRow: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  scheduleTime: {
    fontSize: 12,
    fontWeight: '600',
  },
  scheduleMarker: {
    width: 4,
    height: 36,
    borderRadius: 2,
  },
  scheduleCopy: {
    flex: 1,
    gap: 4,
  },
  scheduleTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  scheduleDetail: {
    fontSize: 12,
  },
  requestsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  requestCopy: {
    gap: 4,
  },
  chevron: {
    fontSize: 22,
  },
  actions: {
    gap: 10,
    marginTop: 16,
  },
});
