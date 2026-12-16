import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  CustomerBottomSheet,
  CustomerButton,
  SegmentedControl,
} from '@/components/customer';
import {
  VISIT_DAYS,
  findVisitDay,
} from '../../../../shared/src/customerBookings';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

const MOVE_TIMES = [
  { value: '10:00', label: '10:00' },
  { value: '13:00', label: '13:00' },
  { value: '15:30', label: '15:30' },
];

function MoveVisitForm({ booking, onMove, onClose }) {
  const { colors, typography, radii, spacing } = useCustomerTheme();

  const [dayId, setDayId] = useState(
    booking?.dayId === '2026-12-16' ? '2026-12-17' : booking?.dayId || '2026-12-17'
  );
  const [startTime, setStartTime] = useState(
    booking?.startTime === '10:00' ? '13:00' : booking?.startTime || '13:00'
  );
  const [moving, setMoving] = useState(false);

  const selectedDay = findVisitDay(dayId);

  async function handleMove() {
    setMoving(true);
    try {
      await onMove?.({ dayId, startTime });
      onClose?.();
    } finally {
      setMoving(false);
    }
  }

  return (
    <>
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

      <SegmentedControl
        options={MOVE_TIMES}
        value={startTime}
        onChange={setStartTime}
      />

      <Text
        style={[
          typography.copy,
          { color: colors.sub, includeFontPadding: false },
        ]}
      >
        Your original time stays booked until we confirm the new slot.
      </Text>

      <CustomerButton
        title={`Move to ${selectedDay.dayShort} ${selectedDay.dayNum} at ${startTime}`}
        loading={moving}
        onPress={handleMove}
      />
    </>
  );
}

/**
 * MoveVisitSheet — matches 04-android-customer/sheets/35-move-your-visit.png
 * Triggers Toast 59-moved-to-thu-17-dec-at-13-00.png
 */
function MoveVisitSheet({ visible, booking, onMove, onClose }) {
  const currentSubtitle = booking
    ? `Current visit · ${booking.dateLabel}, ${booking.startTime}`
    : 'Current visit · Wed 16 Dec, 10:00';

  return (
    <CustomerBottomSheet
      visible={visible}
      title="Move your visit"
      subtitle={currentSubtitle}
      onClose={onClose}
    >
      {visible ? (
        <MoveVisitForm booking={booking} onMove={onMove} onClose={onClose} />
      ) : null}
    </CustomerBottomSheet>
  );
}

export default MoveVisitSheet;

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
});
