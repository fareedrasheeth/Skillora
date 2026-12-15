import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CircleCheck, CircleDashed } from 'lucide-react-native';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

export const DEFAULT_JOB_TIMELINE_STEPS = Object.freeze([
  { id: 'CREATED', label: 'Request created' },
  { id: 'QUOTED', label: 'Quotations received' },
  { id: 'BOOKED', label: 'Booking confirmed' },
  { id: 'IN_PROGRESS', label: 'Service in progress' },
  { id: 'COMPLETED', label: 'Completed' },
]);

/**
 * JobStatusTimeline — matches 04-android-customer/screens/11-visit-details.png
 * Each step: { id, label, timestamp?, state?: 'done' | 'current' | 'upcoming' }
 */
function JobStatusTimeline({
  steps = DEFAULT_JOB_TIMELINE_STEPS,
  currentStepId,
  style,
}) {
  const { colors, typography, spacing } = useCustomerTheme();

  const currentIndex = currentStepId
    ? steps.findIndex((step) => step.id === currentStepId)
    : -1;

  return (
    <View style={[styles.container, style]}>
      {steps.map((step, index) => {
        const resolvedState =
          step.state ||
          (currentIndex >= 0
            ? index < currentIndex
              ? 'done'
              : index === currentIndex
                ? 'current'
                : 'upcoming'
            : 'upcoming');

        const isCompleted = resolvedState === 'done' || resolvedState === 'current';
        const isLast = index === steps.length - 1;
        const nextStep = steps[index + 1];
        const nextDone =
          nextStep &&
          (nextStep.state === 'done' ||
            nextStep.state === 'current' ||
            (currentIndex >= 0 && index + 1 <= currentIndex));

        return (
          <View key={step.id || step.label} style={[styles.row, { gap: spacing.md }]}>
            <View style={styles.rail}>
              {isCompleted ? (
                <CircleCheck size={24} color={colors.good} strokeWidth={2} />
              ) : (
                <CircleDashed size={24} color={colors.sub} strokeWidth={1.85} />
              )}
              {!isLast ? (
                <View
                  style={[
                    styles.connector,
                    {
                      backgroundColor:
                        isCompleted && nextDone ? colors.good : colors.line,
                    },
                  ]}
                />
              ) : null}
            </View>

            <View
              style={[
                styles.contentRow,
                { paddingBottom: isLast ? 0 : spacing.sectionSm },
              ]}
            >
              <Text
                style={[
                  typography.strong,
                  styles.label,
                  {
                    color: isCompleted ? colors.ink : colors.sub,
                    includeFontPadding: false,
                  },
                ]}
              >
                {step.label}
              </Text>
              {step.timestamp ? (
                <Text
                  style={[
                    typography.copy,
                    { color: colors.sub, includeFontPadding: false },
                  ]}
                >
                  {step.timestamp}
                </Text>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

export default JobStatusTimeline;

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  rail: {
    width: 24,
    alignItems: 'center',
  },
  connector: {
    width: 2,
    flex: 1,
    minHeight: 24,
  },
  contentRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  label: {
    flex: 1,
  },
});
