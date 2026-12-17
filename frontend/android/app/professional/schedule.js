import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Link } from 'expo-router';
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
import { useProfessionalProfile } from '../../src/features/professional/ProfessionalContext.js';
import {
  scheduleDays,
  scheduleMonthLabel,
  timeToMinutes,
} from '../../src/features/professional/schedule.js';

function formatAvailabilityDays(days) {
  const labels = scheduleDays
    .filter((day) => days.includes(day.id))
    .map((day) => day.short);
  return labels.length ? labels.join(', ') : 'No working days selected';
}

export default function ProfessionalScheduleScreen() {
  const theme = useProfessionalTheme();
  const { fontScale } = useWindowDimensions();
  const {
    isAuthenticated,
    availability,
    scheduleEvents,
    scheduleStatus,
    scheduleError,
    refreshSchedule,
  } = useProfessionalProfile();
  const [selectedDay, setSelectedDay] = useState('wed');

  useEffect(() => {
    if (!isAuthenticated) {
      return undefined;
    }

    const controller = new AbortController();
    refreshSchedule({ signal: controller.signal }).catch(() => {});
    return () => controller.abort();
  }, [isAuthenticated, refreshSchedule]);

  const selectedDayInfo = scheduleDays.find((day) => day.id === selectedDay);
  const dayEvents = scheduleEvents
    .filter((event) => event.day === selectedDay)
    .sort((left, right) => (timeToMinutes(left.start) ?? 0) - (timeToMinutes(right.start) ?? 0));

  return (
    <Screen footer={<ProfessionalTabs active="schedule" />}>
      <View style={styles.headerRow}>
        <View style={styles.headerTitleWrap}>
          <ScreenTitle title="Schedule" subtitle="Review your availability and upcoming visits." />
        </View>
        <StatusBadge
          label={isAuthenticated ? 'LIVE' : 'PREVIEW'}
          tone={isAuthenticated ? 'success' : 'neutral'}
        />
      </View>

      <PreviewNotice>
        {isAuthenticated
          ? 'Live weekly schedule and availability synced with the booking service.'
          : 'Preview schedule only. Bookings and availability are sample session data and are not synced with customers.'}
      </PreviewNotice>

      {isAuthenticated && scheduleStatus === 'loading' ? (
        <View style={styles.syncRow}>
          <ActivityIndicator color={theme.primary} size="small" />
          <Text style={[styles.availabilitySummary, { color: theme.textMuted }]}>Syncing schedule...</Text>
        </View>
      ) : null}

      {isAuthenticated && scheduleStatus === 'error' ? (
        <View style={styles.retryBox}>
          <FeedbackMessage message={scheduleError} tone="danger" style={styles.inlineFeedback} />
          <ActionButton onPress={() => refreshSchedule().catch(() => {})} secondary>
            Retry loading schedule
          </ActionButton>
        </View>
      ) : null}

      <Text style={[styles.month, { color: theme.text }]}>{scheduleMonthLabel}</Text>
      <View style={styles.week}>
        {scheduleDays.map((day) => {
          const selected = day.id === selectedDay;
          return (
            <Pressable
              key={day.id}
              accessibilityRole="button"
              accessibilityLabel={`${day.short} December ${day.date}`}
              accessibilityState={{ selected }}
              onPress={() => setSelectedDay(day.id)}
              style={[
                styles.day,
                {
                  backgroundColor: selected ? theme.primary : theme.surfaceMuted,
                  borderColor: selected ? theme.primary : theme.surfaceMuted,
                },
              ]}
            >
              <Text style={[styles.dayName, { color: selected ? theme.onPrimary : theme.textMuted }]}>
                {day.short}
              </Text>
              <Text style={[styles.dayDate, { color: selected ? theme.onPrimary : theme.text }]}>
                {day.date}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.dayHeading}>
        <Text style={[styles.dayTitle, { color: theme.text }]}>
          {selectedDayInfo.short}, {selectedDayInfo.date} Dec
        </Text>
        <Text style={[styles.availabilitySummary, { color: theme.textMuted }]}>
          {formatAvailabilityDays(availability.days)}
        </Text>
      </View>
      <Surface style={styles.hoursCard}>
        <Text style={[styles.hoursTitle, { color: theme.text }]}>
          Working hours · {availability.start}–{availability.end}
        </Text>
        <Text style={[styles.hoursDetail, { color: theme.textMuted }]}>
          {availability.days.includes(selectedDay)
            ? availability.repeatWeekly ? 'Repeats every week' : 'One-week schedule'
            : 'Not available for new work'}
        </Text>
      </Surface>

      <View style={styles.eventList}>
        {dayEvents.map((event) => {
          const eventBody = (
            <Surface style={styles.eventRow}>
              <Text style={[
                styles.eventTime,
                { color: theme.textMuted, width: Math.ceil(43 * fontScale) },
              ]}>
                {event.start}
              </Text>
              <View style={[
                styles.marker,
                { backgroundColor: event.kind === 'blocked' ? theme.textMuted : theme.primary },
              ]} />
              <View style={styles.eventCopy}>
                <Text style={[styles.eventTitle, { color: theme.text }]}>{event.title}</Text>
                <Text style={[styles.eventDetail, { color: theme.textMuted }]}>
                  {event.kind === 'blocked'
                    ? event.detail
                    : `${event.location}  ·  ${event.status === 'requested' ? 'Awaiting your response' : event.status}`}
                </Text>
              </View>
              <Text accessibilityElementsHidden style={[styles.chevron, { color: theme.textMuted }]}>›</Text>
            </Surface>
          );

          if (event.kind !== 'booking') {
            return <View key={event.id}>{eventBody}</View>;
          }

          return (
            <Link
              key={event.id}
              href={{ pathname: '/professional/booking/[id]', params: { id: event.id } }}
              asChild
            >
              <Pressable accessibilityRole="button">{eventBody}</Pressable>
            </Link>
          );
        })}
        {dayEvents.length === 0 ? (
          <Surface style={styles.emptyState}>
            <Text style={[styles.eventTitle, { color: theme.text }]}>No visits on this day</Text>
            <Text style={[styles.eventDetail, { color: theme.textMuted }]}>
              Available work hours are shown above.
            </Text>
          </Surface>
        ) : null}
      </View>

      <View style={styles.editAction}>
        <ActionButton href="/professional/availability">Edit availability</ActionButton>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerTitleWrap: {
    flex: 1,
  },
  syncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  retryBox: {
    gap: 8,
    marginTop: 12,
  },
  inlineFeedback: {
    marginTop: 0,
  },
  month: {
    marginTop: 24,
    marginBottom: 13,
    fontSize: 16,
    fontWeight: '800',
  },
  week: {
    flexDirection: 'row',
    gap: 7,
  },
  day: {
    flex: 1,
    minHeight: 72,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 14,
  },
  dayName: {
    fontSize: 11,
    fontWeight: '600',
  },
  dayDate: {
    fontSize: 17,
    fontWeight: '800',
  },
  dayHeading: {
    marginTop: 27,
    marginBottom: 11,
    gap: 4,
  },
  dayTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  availabilitySummary: {
    fontSize: 11,
  },
  hoursCard: {
    paddingVertical: 12,
    gap: 5,
  },
  hoursTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  hoursDetail: {
    fontSize: 11,
  },
  eventList: {
    gap: 8,
    marginTop: 12,
  },
  eventRow: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  eventTime: {
    fontSize: 12,
    fontWeight: '600',
  },
  marker: {
    width: 4,
    height: 38,
    borderRadius: 2,
  },
  eventCopy: {
    flex: 1,
    gap: 5,
  },
  eventTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  eventDetail: {
    fontSize: 11,
    lineHeight: 16,
  },
  chevron: {
    fontSize: 22,
  },
  emptyState: {
    gap: 5,
  },
  editAction: {
    marginTop: 19,
  },
});
