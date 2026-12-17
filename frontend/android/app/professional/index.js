import { useEffect, useMemo } from 'react';
import { ActivityIndicator, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import {
  ActionButton,
  FeedbackMessage,
  PreviewNotice,
  ProfessionalTabs,
  Screen,
  ScreenTitle,
  StatusBadge,
  Surface,
  useProfessionalTheme,
} from '../../src/features/professional/components.js';
import { buildTodayDashboardSummary } from '../../src/features/professional/profile.js';
import { useProfessionalProfile } from '../../src/features/professional/ProfessionalContext.js';

export default function ProfessionalTodayScreen() {
  const theme = useProfessionalTheme();
  const { fontScale } = useWindowDimensions();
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
    refreshDashboard({ signal: controller.signal }).catch(() => {});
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
      <View style={styles.topline}>
        <Text style={[styles.brand, { color: theme.text }]}>skillora</Text>
        <StatusBadge
          label={isAuthenticated
            ? (dashboardStatus === 'loading' ? 'SYNCING' : dashboardStatus === 'error' ? 'SYNC ERROR' : 'LIVE SESSION')
            : 'DEMO PREVIEW'}
          tone={isAuthenticated
            ? (dashboardStatus === 'error' ? 'warning' : 'success')
            : 'neutral'}
        />
      </View>
      <ScreenTitle title="Today" subtitle={`Welcome, ${profile.fullName}`} />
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
          <ActionButton onPress={() => refreshDashboard().catch(() => {})} secondary>
            Retry dashboard sync
          </ActionButton>
        </View>
      ) : null}

      <Surface style={[styles.nextVisit, { backgroundColor: theme.primary, borderColor: theme.primary }]}>
        <Text style={[styles.cardEyebrow, { color: theme.onPrimary }]}>
          {nextBooking ? `NEXT VISIT  ·  ${nextBooking.start}–${nextBooking.end}` : 'NEXT VISIT'}
        </Text>
        <Text style={[styles.visitTitle, { color: theme.onPrimary }]}>
          {nextBooking?.title || 'No visits scheduled'}
        </Text>
        <Text style={[styles.visitDetail, { color: theme.onPrimary }]}>
          {nextBooking
            ? `${nextBooking.customer}  ·  ${nextBooking.location}`
            : 'Your schedule is clear for this day.'}
        </Text>
        {nextBooking ? (
          <View style={styles.cardAction}>
            <ActionButton
              href={{ pathname: '/professional/booking/[id]', params: { id: nextBooking.id } }}
              secondary
            >
              Open booking
            </ActionButton>
          </View>
        ) : null}
      </Surface>

      <View style={styles.sectionHeading}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Today&apos;s schedule</Text>
        <Text style={[styles.sectionHint, { color: theme.textMuted }]}>
          {isAuthenticated && dashboardStatus === 'loaded' ? 'Live schedule' : 'Sample schedule'}
        </Text>
      </View>
      <Surface style={styles.scheduleCard}>
        {todayEvents.length === 0 ? (
          <View style={styles.emptySchedule}>
            <Text style={[styles.scheduleDetail, { color: theme.textMuted }]}>
              No schedule entries for today.
            </Text>
          </View>
        ) : (
          todayEvents.map((item, index) => (
            <View key={item.id} style={[
              styles.scheduleRow,
              index < todayEvents.length - 1 && { borderBottomColor: theme.border, borderBottomWidth: 1 },
            ]}>
              <Text style={[
                styles.scheduleTime,
                { color: theme.textMuted, width: Math.ceil(44 * fontScale) },
              ]}>
                {item.start}
              </Text>
              <View style={[
                styles.scheduleMarker,
                { backgroundColor: item.kind === 'blocked' ? theme.textMuted : theme.primary },
              ]} />
              <View style={styles.scheduleCopy}>
                <Text style={[styles.scheduleTitle, { color: theme.text }]}>{item.title}</Text>
                <Text style={[styles.scheduleDetail, { color: theme.textMuted }]}>
                  {item.kind === 'blocked'
                    ? item.detail
                    : `${item.location} · ${item.status}`}
                </Text>
              </View>
            </View>
          ))
        )}
      </Surface>

      <Surface style={styles.requestsCard}>
        <View style={styles.requestCopy}>
          <Text style={[styles.scheduleTitle, { color: theme.text }]}>
            {openRequestCount} quote requests
          </Text>
          <Text style={[styles.scheduleDetail, { color: theme.textMuted }]}>
            {isAuthenticated && dashboardStatus === 'loaded' ? 'Open customer requests' : 'Sample request summary'}
          </Text>
        </View>
        <Text accessibilityElementsHidden style={[styles.chevron, { color: theme.textMuted }]}>›</Text>
      </Surface>

      <View style={styles.actions}>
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
      </View>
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
