import { StyleSheet, Text, View } from 'react-native';
import {
  ActionButton,
  PreviewNotice,
  ProfessionalTabs,
  Screen,
  ScreenTitle,
  Surface,
  useProfessionalTheme,
} from '../../src/features/professional/components.js';
import { useProfessionalProfile } from '../../src/features/professional/ProfessionalContext.js';

export default function ProfessionalTodayScreen() {
  const theme = useProfessionalTheme();
  const { profile, scheduleEvents } = useProfessionalProfile();
  const todayEvents = scheduleEvents
    .filter((event) => event.day === 'wed')
    .sort((left, right) => left.start.localeCompare(right.start));

  return (
    <Screen contentStyle={styles.content} footer={<ProfessionalTabs active="today" />}>
      <View style={styles.topline}>
        <Text style={[styles.brand, { color: theme.text }]}>skillora</Text>
        <Text style={[styles.mode, { color: theme.textMuted }]}>DEMO PREVIEW</Text>
      </View>
      <ScreenTitle title="Today" subtitle={`Welcome, ${profile.fullName}`} />
      <PreviewNotice>
        Example dashboard content only. You are not signed in, and these sample visits and requests are not live data.
      </PreviewNotice>

      <Surface style={[styles.nextVisit, { backgroundColor: theme.primary, borderColor: theme.primary }]}>
        <Text style={[styles.cardEyebrow, { color: theme.onPrimary }]}>NEXT VISIT  ·  10:00–11:30</Text>
        <Text style={[styles.visitTitle, { color: theme.onPrimary }]}>AC repair</Text>
        <Text style={[styles.visitDetail, { color: theme.onPrimary }]}>Anjali Fernando  ·  Nugegoda</Text>
        <Text style={[styles.cardLink, { color: theme.onPrimary }]}>Work order preview</Text>
      </Surface>

      <View style={styles.sectionHeading}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Wednesday, 16 Dec</Text>
        <Text style={[styles.sectionHint, { color: theme.textMuted }]}>Sample schedule</Text>
      </View>
      <Surface style={styles.scheduleCard}>
        {todayEvents.map((item, index) => (
          <View key={item.id} style={[
            styles.scheduleRow,
            index < todayEvents.length - 1 && { borderBottomColor: theme.border, borderBottomWidth: 1 },
          ]}>
            <Text style={[styles.scheduleTime, { color: theme.textMuted }]}>{item.start}</Text>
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
        ))}
      </Surface>

      <Surface style={styles.requestsCard}>
        <View style={styles.requestCopy}>
          <Text style={[styles.scheduleTitle, { color: theme.text }]}>3 quote requests</Text>
          <Text style={[styles.scheduleDetail, { color: theme.textMuted }]}>Sample request summary</Text>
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
        <ActionButton href="/professional/register" secondary>Create a professional account</ActionButton>
        <ActionButton href="/professional/sign-in" secondary>Sign in</ActionButton>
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
  mode: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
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
  cardLink: {
    marginTop: 12,
    fontSize: 13,
    fontWeight: '700',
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
  scheduleRow: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  scheduleTime: {
    width: 44,
    fontSize: 12,
    fontWeight: '600',
  },
  scheduleMarker: {
    width: 4,
    height: 38,
    borderRadius: 2,
  },
  scheduleCopy: {
    flex: 1,
    gap: 5,
  },
  scheduleTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  scheduleDetail: {
    fontSize: 12,
    lineHeight: 17,
  },
  requestsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 15,
  },
  requestCopy: {
    flex: 1,
    gap: 5,
  },
  chevron: {
    fontSize: 24,
  },
  actions: {
    gap: 10,
    marginTop: 18,
  },
});
