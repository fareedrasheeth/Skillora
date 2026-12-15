import { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  ActionButton,
  PreviewNotice,
  Screen,
  ScreenTitle,
  Surface,
  TextField,
  useProfessionalTheme,
} from '../../src/features/professional/components.js';
import { useProfessionalProfile } from '../../src/features/professional/ProfessionalContext.js';
import {
  findAvailabilityConflicts,
  scheduleDays,
  validateAvailability,
} from '../../src/features/professional/schedule.js';

export default function ProfessionalAvailabilityScreen() {
  const router = useRouter();
  const theme = useProfessionalTheme();
  const {
    availability,
    setAvailability,
    scheduleEvents,
  } = useProfessionalProfile();
  const [draft, setDraft] = useState(() => ({
    ...availability,
    days: [...availability.days],
  }));
  const [errors, setErrors] = useState({});
  const [conflicts, setConflicts] = useState([]);
  const [message, setMessage] = useState('');

  function updateTime(field, value) {
    setDraft((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setConflicts([]);
    setMessage('');
  }

  function toggleDay(dayId) {
    setDraft((current) => ({
      ...current,
      days: current.days.includes(dayId)
        ? current.days.filter((day) => day !== dayId)
        : [...current.days, dayId],
    }));
    setErrors((current) => ({ ...current, days: undefined }));
    setConflicts([]);
    setMessage('');
  }

  function toggleRepeatWeekly(value) {
    setDraft((current) => ({ ...current, repeatWeekly: value }));
    setConflicts([]);
    setMessage('');
  }

  function savePreviewHours() {
    const validationErrors = validateAvailability(draft);
    setErrors(validationErrors);
    setMessage('');
    if (Object.keys(validationErrors).length > 0) {
      setConflicts([]);
      return;
    }

    const conflictingBookings = findAvailabilityConflicts(draft, scheduleEvents);
    if (conflictingBookings.length > 0) {
      setConflicts(conflictingBookings);
      return;
    }

    setAvailability({
      ...draft,
      days: scheduleDays
        .filter((day) => draft.days.includes(day.id))
        .map((day) => day.id),
    });
    setConflicts([]);
    setMessage('Preview availability updated for this session only.');
  }

  function discardDraft() {
    setDraft({ ...availability, days: [...availability.days] });
    setErrors({});
    setConflicts([]);
    setMessage('');
    router.back();
  }

  return (
    <Screen>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.back()}
        style={styles.back}
      >
        <Text style={[styles.backText, { color: theme.primary }]}>‹  Schedule</Text>
      </Pressable>
      <ScreenTitle
        title="Set availability"
        subtitle="Choose the days and hours when you can accept work."
      />
      <PreviewNotice>
        Preview only. Availability changes are not sent to the booking service.
      </PreviewNotice>

      <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Working days</Text>
      <View style={styles.days}>
        {scheduleDays.map((day) => {
          const selected = draft.days.includes(day.id);
          return (
            <Pressable
              key={day.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: selected }}
              onPress={() => toggleDay(day.id)}
              style={[
                styles.day,
                {
                  backgroundColor: selected ? theme.primary : theme.surface,
                  borderColor: selected ? theme.primary : theme.border,
                },
              ]}
            >
              <Text style={[styles.dayText, { color: selected ? theme.onPrimary : theme.text }]}>
                {day.short}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {errors.days ? (
        <Text style={[styles.error, { color: theme.danger }]}>{errors.days}</Text>
      ) : null}

      <View style={styles.timeFields}>
        <TextField
          label="Start time · 24-hour format"
          value={draft.start}
          onChangeText={(value) => updateTime('start', value)}
          error={errors.start}
          keyboardType="numbers-and-punctuation"
        />
        <TextField
          label="End time · 24-hour format"
          value={draft.end}
          onChangeText={(value) => updateTime('end', value)}
          error={errors.end}
          keyboardType="numbers-and-punctuation"
        />
      </View>

      <Surface style={styles.repeatRow}>
        <View style={styles.repeatCopy}>
          <Text style={[styles.repeatTitle, { color: theme.text }]}>Repeat weekly</Text>
          <Text style={[styles.repeatDetail, { color: theme.textMuted }]}>
            Apply these hours on the selected days each week.
          </Text>
        </View>
        <Switch
          accessibilityLabel="Repeat availability weekly"
          onValueChange={toggleRepeatWeekly}
          value={draft.repeatWeekly}
          trackColor={{ false: theme.border, true: theme.primary }}
        />
      </Surface>

      {conflicts.length > 0 ? (
        <Surface style={[styles.conflictCard, { backgroundColor: theme.surfaceMuted }]}>
          <Text style={[styles.conflictTitle, { color: theme.danger }]}>
            Existing bookings conflict with these hours
          </Text>
          {conflicts.map((booking) => (
            <Text key={booking.id} style={[styles.conflictDetail, { color: theme.text }]}>
              {booking.id} · {booking.title} · {booking.start}–{booking.end}
            </Text>
          ))}
          <Text style={[styles.conflictDetail, { color: theme.textMuted }]}>
            Keep the booking times within your availability, or reschedule the bookings first.
          </Text>
        </Surface>
      ) : null}
      {message ? (
        <Text accessibilityLiveRegion="polite" style={[styles.message, { color: theme.success }]}>
          {message}
        </Text>
      ) : null}
      <View style={styles.actions}>
        <ActionButton onPress={savePreviewHours}>Save preview hours</ActionButton>
        <ActionButton onPress={discardDraft} secondary>Cancel</ActionButton>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: {
    minHeight: 40,
    alignSelf: 'flex-start',
    justifyContent: 'center',
  },
  backText: {
    fontSize: 14,
    fontWeight: '700',
  },
  fieldLabel: {
    marginBottom: 9,
    fontSize: 13,
    fontWeight: '600',
  },
  days: {
    flexDirection: 'row',
    gap: 7,
  },
  day: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 12,
  },
  dayText: {
    fontSize: 12,
    fontWeight: '700',
  },
  error: {
    marginTop: 7,
    fontSize: 12,
  },
  timeFields: {
    marginTop: 20,
  },
  repeatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  repeatCopy: {
    flex: 1,
    gap: 5,
  },
  repeatTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  repeatDetail: {
    fontSize: 11,
    lineHeight: 16,
  },
  conflictCard: {
    gap: 8,
    marginTop: 18,
  },
  conflictTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  conflictDetail: {
    fontSize: 12,
    lineHeight: 18,
  },
  message: {
    marginTop: 16,
    fontSize: 13,
    lineHeight: 19,
  },
  actions: {
    gap: 10,
    marginTop: 20,
  },
});
