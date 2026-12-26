import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ActionButton,
  TimelineRow,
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
} from '../../src/features/professional/schedule.js';

function formatAvailabilityDays(days) {
  const labels = scheduleDays
    .filter((day) => days.includes(day.id))
    .map((day) => day.short);
  return labels.length ? labels.join(', ') : 'No working days selected';
}

export default function ProfessionalScheduleScreen() {
  const theme = useProfessionalTheme();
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
  const dayEvents = scheduleEvents.filter((event) => event.day === selectedDay).sort((a, b) => a.start.localeCompare(b.start));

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
          {({ mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday' })[selectedDayInfo.id]}, {selectedDayInfo.date} Dec
        </Text>
        <Text style={[styles.availabilitySummary, { color: theme.textMuted }]}>
          {formatAvailabilityDays(availability.days)}
        </Text>
      </View>
      <View style={styles.eventList}>
        {dayEvents.map((event, index) => (
          <TimelineRow
            key={event.id} time={event.start} title={event.title}
            detail={event.kind === 'blocked' ? event.detail
              : `${event.location} · ${event.durationMinutes ? `${event.durationMinutes} minutes` : event.status === 'requested' ? 'Awaiting your response' : event.status}`}
            tone={event.kind === 'blocked' ? 'muted' : event.status === 'confirmed' ? 'green' : 'blue'}
            href={event.kind === 'booking' ? { pathname: '/professional/booking/[id]', params: { id: event.id } } : undefined}
            last={index === dayEvents.length - 1}
          />
        ))}
        {dayEvents.length === 0 ? (
          <Surface style={styles.emptyState}>
            <Text style={[styles.eventTitle, { color: theme.text }]}>No visits on this day</Text>
            <Text style={[styles.eventDetail, { color: theme.textMuted }]}>Available work hours are shown below.</Text>
          </Surface>
        ) : null}
      </View>

      <View style={styles.hoursCard}>
        <Text style={[styles.hoursTitle, { color: theme.text }]}>Working hours · {availability.start}–{availability.end}</Text>
        <Text style={[styles.hoursDetail, { color: theme.textMuted }]}>
          {availability.days.includes(selectedDay)
            ? availability.repeatWeekly ? 'Repeats every week' : 'One-week schedule'
            : 'Not available for new work'}
        </Text>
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
    paddingVertical: 6,
    gap: 3,
  },
  hoursTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  hoursDetail: {
    fontSize: 11,
  },
  eventList: {
    marginTop: 12,
  },
  eventRow: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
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
    marginTop: 'auto',
    paddingTop: 24,
  },
});
