import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CustomerBottomSheet, CustomerButton } from '@/components/customer';
import {
  VISIT_DAYS,
  VISIT_TIME_SLOTS,
} from '../../../../shared/src/customerBookings';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

function ChooseVisitForm({ initialDayId, initialStartTime, onContinue, onClose }) {
  const { colors, typography, radii, spacing, accessibility } = useCustomerTheme();

  const [dayId, setDayId] = useState(initialDayId || '2026-12-16');
  const [startTime, setStartTime] = useState(initialStartTime || '10:00');

  function handleContinue() {
    onContinue?.({ dayId, startTime });
    onClose?.();
  }

  return (
    <>
      <View style={{ gap: spacing.md }}>
        <Text
          style={[
            typography.title,
            { color: colors.ink, includeFontPadding: false },
          ]}
        >
          December 2026
        </Text>

        <View style={[styles.daysRow, { gap: spacing.sm }]}>
          {VISIT_DAYS.map((day) => {
            const active = day.id === dayId;
            return (
              <Pressable
                key={day.id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setDayId(day.id)}
                style={[
                  styles.dayTile,
                  {
                    minHeight: 68,
                    borderRadius: radii.surface,
                    backgroundColor: active ? colors.accent : colors.soft,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.meta,
                    {
                      color: active ? colors.white : colors.sub,
                      includeFontPadding: false,
                    },
                  ]}
                >
                  {day.dayShort}
                </Text>
                <Text
                  style={[
                    typography.h3,
                    {
                      color: active ? colors.white : colors.ink,
                      includeFontPadding: false,
                    },
                  ]}
                >
                  {day.dayNum}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={{ gap: spacing.md }}>
        <Text
          style={[
            typography.title,
            { color: colors.ink, includeFontPadding: false },
          ]}
        >
          Available start times
        </Text>

        <View style={[styles.timeGrid, { gap: spacing.sm }]}>
          {VISIT_TIME_SLOTS.map((slot) => {
            const active = slot.start === startTime;
            return (
              <Pressable
                key={slot.id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setStartTime(slot.start)}
                style={[
                  styles.timeButton,
                  {
                    minHeight: accessibility.minTouchTarget,
                    borderRadius: radii.control,
                    borderColor: active ? colors.accent : colors.line,
                    backgroundColor: colors.paper,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.strong,
                    {
                      color: active ? colors.accent : colors.ink,
                      includeFontPadding: false,
                    },
                  ]}
                >
                  {slot.start}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Text
        style={[
          typography.copy,
          { color: colors.sub, includeFontPadding: false },
        ]}
      >
        Times shown in Sri Lanka time. Availability is checked again when you
        confirm.
      </Text>

      <CustomerButton title={`Continue with ${startTime}`} onPress={handleContinue} />
    </>
  );
}

/**
 * ChooseVisitSheet — matches 04-android-customer/sheets/32-choose-a-visit.png
 */
function ChooseVisitSheet({
  visible,
  initialDayId,
  initialStartTime,
  onContinue,
  onClose,
}) {
  return (
    <CustomerBottomSheet
      visible={visible}
      title="Choose a visit"
      onClose={onClose}
    >
      {visible ? (
        <ChooseVisitForm
          initialDayId={initialDayId}
          initialStartTime={initialStartTime}
          onContinue={onContinue}
          onClose={onClose}
        />
      ) : null}
    </CustomerBottomSheet>
  );
}

export default ChooseVisitSheet;

const styles = StyleSheet.create({
  daysRow: {
    flexDirection: 'row',
  },
  dayTile: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  timeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  timeButton: {
    width: '48.5%',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
