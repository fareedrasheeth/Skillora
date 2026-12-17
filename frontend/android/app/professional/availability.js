import { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { mapApiErrorToForm } from '@skillora/shared';
import {
  ActionButton,
  FeedbackMessage,
  PreviewNotice,
  Screen,
  ScreenTitle,
  Surface,
  TextField,
  useProfessionalTheme,
} from '../../src/features/professional/components.js';
import { useProfessionalProfile } from '../../src/features/professional/ProfessionalContext.js';
import {
  scheduleDays,
  validateAvailability,
} from '../../src/features/professional/schedule.js';

export default function ProfessionalAvailabilityScreen() {
  const router = useRouter();
  const theme = useProfessionalTheme();
  const {
    isAuthenticated,
    availability,
    saveAvailability,
  } = useProfessionalProfile();
  const [draft, setDraft] = useState(() => ({
    ...availability,
    days: [...availability.days],
  }));
  const [errors, setErrors] = useState({});
  const [conflicts, setConflicts] = useState([]);
  const [feedback, setFeedback] = useState({ message: '', tone: 'info' });
  const [saving, setSaving] = useState(false);

  function updateTime(field, value) {
    setDraft((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setConflicts([]);
    setFeedback({ message: '', tone: 'info' });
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
    setFeedback({ message: '', tone: 'info' });
  }

  function toggleRepeatWeekly(value) {
    setDraft((current) => ({ ...current, repeatWeekly: value }));
    setConflicts([]);
    setFeedback({ message: '', tone: 'info' });
  }

  async function handleSaveHours() {
    const validationErrors = validateAvailability(draft);
    setErrors(validationErrors);
    setFeedback({ message: '', tone: 'info' });
    if (Object.keys(validationErrors).length > 0) {
      setConflicts([]);
      return;
    }

    setSaving(true);
    try {
      const result = await saveAvailability(draft);
      if (!result.ok) {
        setConflicts(result.conflicts || []);
        return;
      }
      setConflicts([]);
      setFeedback({
        message: result.mode === 'live'
          ? 'Working hours saved and synced with bookings.'
          : 'Preview availability updated for this session only.',
        tone: 'success',
      });
    } catch (error) {
      const mapped = mapApiErrorToForm(error, ['days', 'start', 'end']);
      setErrors((current) => ({ ...current, ...mapped.fieldErrors }));
      setFeedback({
        message: mapped.requestId ? `${mapped.formError} (Ref: ${mapped.requestId})` : mapped.formError,
        tone: 'danger',
      });
    } finally {
      setSaving(false);
    }
  }

  function discardDraft() {
    setDraft({ ...availability, days: [...availability.days] });
    setErrors({});
    setConflicts([]);
    setFeedback({ message: '', tone: 'info' });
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
        {isAuthenticated
          ? 'Signed in. Working-hour updates validate against active bookings and sync with the booking service.'
          : 'Preview only. Availability changes are not sent to the booking service.'}
      </PreviewNotice>

      <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Working days</Text>
      <View style={styles.days}>
        {scheduleDays.map((day) => {
          const selected = draft.days.includes(day.id);
          return (
            <Pressable
              key={day.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: selected, disabled: saving }}
              disabled={saving}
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
        <Text accessibilityLiveRegion="polite" style={[styles.error, { color: theme.danger }]}>
          {errors.days}
        </Text>
      ) : null}

      <View style={styles.timeFields}>
        <TextField
          label="Start time · 24-hour format"
          value={draft.start}
          disabled={saving}
          onChangeText={(value) => updateTime('start', value)}
          error={errors.start}
          keyboardType="numbers-and-punctuation"
        />
        <TextField
          label="End time · 24-hour format"
          value={draft.end}
          disabled={saving}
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
          disabled={saving}
          onValueChange={toggleRepeatWeekly}
          value={draft.repeatWeekly}
          trackColor={{ false: theme.border, true: theme.primary }}
        />
      </Surface>

      {conflicts.length > 0 ? (
        <Surface style={[styles.conflictCard, { backgroundColor: theme.surfaceMuted }]}>
          <Text accessibilityLiveRegion="polite" style={[styles.conflictTitle, { color: theme.danger }]}>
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
      <FeedbackMessage message={feedback.message} tone={feedback.tone} />
      <View style={styles.actions}>
        <ActionButton
          loading={saving}
          loadingLabel="Saving availability..."
          onPress={handleSaveHours}
        >
          {isAuthenticated ? 'Save availability' : 'Save preview hours'}
        </ActionButton>
        <ActionButton disabled={saving} onPress={discardDraft} secondary>Cancel</ActionButton>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: {
    minHeight: 44,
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
  actions: {
    gap: 10,
    marginTop: 20,
  },
});
