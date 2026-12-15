import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';
import {
  ActionButton,
  PreviewNotice,
  Screen,
  ScreenTitle,
  Surface,
  useProfessionalTheme,
} from '../../../src/features/professional/components.js';
import { useProfessionalProfile } from '../../../src/features/professional/ProfessionalContext.js';
import {
  getAvailableRescheduleTimes,
  hasScheduleConflict,
  isWithinAvailability,
  minutesToTime,
  timeToMinutes,
} from '../../../src/features/professional/schedule.js';

function getBookingStatusLabel(status) {
  return {
    requested: 'Awaiting your response',
    confirmed: 'Confirmed',
    declined: 'Declined in preview',
    cancelled: 'Cancelled in preview',
  }[status] || 'Status unavailable';
}

export default function ProfessionalBookingScreen() {
  const theme = useProfessionalTheme();
  const { id } = useLocalSearchParams();
  const {
    availability,
    scheduleEvents,
    setScheduleEvents,
    workOrders,
  } = useProfessionalProfile();
  const booking = typeof id === 'string'
    ? scheduleEvents.find((event) => event.id === id && event.kind === 'booking')
    : undefined;
  const [selectedTime, setSelectedTime] = useState('');
  const [message, setMessage] = useState('');
  const [messageIsError, setMessageIsError] = useState(false);
  const [showReschedule, setShowReschedule] = useState(false);

  if (!booking) {
    return (
      <Screen>
        <ScreenTitle title="Booking not found" />
        <Surface>
          <Text style={[styles.detail, { color: theme.textMuted }]}>
            This booking is not available in the current schedule preview.
          </Text>
        </Surface>
      </Screen>
    );
  }

  const availableTimes = getAvailableRescheduleTimes(
    booking,
    availability,
    scheduleEvents,
  );

  function updateBooking(status) {
    if (status === 'confirmed') {
      if (!isWithinAvailability(booking, availability)) {
        setMessageIsError(true);
        setMessage('This visit is outside your saved availability. Update your hours before confirming.');
        return;
      }

      if (hasScheduleConflict({
        day: booking.day,
        start: booking.start,
        end: booking.end,
        events: scheduleEvents,
        excludingEventId: booking.id,
      })) {
        setMessageIsError(true);
        setMessage('This visit conflicts with another booking or blocked time. Reschedule before confirming.');
        return;
      }
    }

    setScheduleEvents((current) => current.map((event) => (
      event.id === booking.id ? { ...event, status } : event
    )));
    setMessageIsError(false);
    setMessage(status === 'confirmed'
      ? 'Booking confirmed in this preview session only.'
      : status === 'declined'
        ? 'Booking declined in this preview session only.'
        : 'Booking cancelled in this preview session only.');
    setShowReschedule(false);
  }

  function confirmDecline() {
    Alert.alert(
      'Decline this booking request?',
      'This only changes the local preview. It will not notify the customer.',
      [
        { text: 'Keep request', style: 'cancel' },
        { text: 'Decline preview', style: 'destructive', onPress: () => updateBooking('declined') },
      ],
    );
  }

  function confirmCancel() {
    Alert.alert(
      'Cancel this booking?',
      'This only changes the local preview. It will not notify the customer.',
      [
        { text: 'Keep booking', style: 'cancel' },
        { text: 'Cancel preview booking', style: 'destructive', onPress: () => updateBooking('cancelled') },
      ],
    );
  }

  function saveReschedule() {
    if (!selectedTime) {
      setMessageIsError(true);
      setMessage('Select an available time first.');
      return;
    }

    const startMinutes = timeToMinutes(selectedTime);
    const endTime = minutesToTime(startMinutes + booking.durationMinutes);
    const hasConflict = hasScheduleConflict({
      day: booking.day,
      start: selectedTime,
      end: endTime,
      events: scheduleEvents,
      excludingEventId: booking.id,
    });
    if (hasConflict || !availableTimes.includes(selectedTime)) {
      setMessageIsError(true);
      setMessage('That time is no longer available. Choose another slot.');
      setSelectedTime('');
      return;
    }

    setScheduleEvents((current) => current.map((event) => (
      event.id === booking.id
        ? { ...event, start: selectedTime, end: endTime }
        : event
    )));
    setShowReschedule(false);
    setMessageIsError(false);
    setMessage('Visit moved in this preview session only.');
  }

  return (
    <Screen>
      <Link href="/professional/schedule" asChild>
        <Pressable accessibilityRole="button" style={styles.back}>
          <Text style={[styles.backText, { color: theme.primary }]}>‹  Schedule</Text>
        </Pressable>
      </Link>
      <ScreenTitle
        eyebrow={booking.id}
        title={booking.title}
        subtitle={`${booking.date} Dec · ${booking.start}–${booking.end}`}
      />
      <PreviewNotice>
        Example booking only. Actions update this local preview and do not notify a customer or booking service.
      </PreviewNotice>

      <Surface style={styles.details}>
        <Text style={[styles.detailLabel, { color: theme.textMuted }]}>Customer</Text>
        <Text style={[styles.detailValue, { color: theme.text }]}>{booking.customer}</Text>
        <Text style={[styles.detailLabel, { color: theme.textMuted }]}>Location</Text>
        <Text style={[styles.detailValue, { color: theme.text }]}>{booking.location}</Text>
        <Text style={[styles.detailLabel, { color: theme.textMuted }]}>Booking status</Text>
        <Text style={[styles.status, { color: theme.primary }]}>
          {getBookingStatusLabel(booking.status)}
        </Text>
      </Surface>

      <View style={styles.supportAction}>
        <ActionButton
          href={{
            pathname: '/professional/support/contact',
            params: { bookingId: booking.id },
          }}
          secondary
        >
          Get help with this booking
        </ActionButton>
      </View>
      {workOrders.some((workOrder) => workOrder.id === booking.id) ? (
        <View style={styles.supportAction}>
          <ActionButton
            href={{ pathname: '/professional/work-order/[id]', params: { id: booking.id } }}
            secondary
          >
            Open work order
          </ActionButton>
        </View>
      ) : null}

      {booking.status === 'requested' ? (
        <View style={styles.actions}>
          <ActionButton onPress={() => updateBooking('confirmed')}>Confirm preview booking</ActionButton>
          <ActionButton onPress={confirmDecline} secondary>Decline request</ActionButton>
        </View>
      ) : null}

      {booking.status === 'confirmed' ? (
        <View style={styles.actions}>
          <ActionButton
            onPress={() => {
              setShowReschedule((current) => !current);
              setMessage('');
              setMessageIsError(false);
            }}
            secondary
          >
            {showReschedule ? 'Close reschedule options' : 'Reschedule visit'}
          </ActionButton>
          <ActionButton onPress={confirmCancel} secondary>Cancel booking</ActionButton>
        </View>
      ) : null}

      {showReschedule ? (
        <Surface style={styles.reschedule}>
          <Text style={[styles.rescheduleTitle, { color: theme.text }]}>Available times</Text>
          {availableTimes.length ? (
            <View style={styles.slotList}>
              {availableTimes.map((time) => {
                const selected = selectedTime === time;
                return (
                  <Pressable
                    key={time}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => {
                      setSelectedTime(time);
                      setMessage('');
                      setMessageIsError(false);
                    }}
                    style={[
                      styles.slot,
                      {
                        backgroundColor: selected ? theme.primary : theme.surfaceMuted,
                        borderColor: selected ? theme.primary : theme.border,
                      },
                    ]}
                  >
                    <Text style={[styles.slotText, { color: selected ? theme.onPrimary : theme.text }]}>
                      {time}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <Text style={[styles.detail, { color: theme.textMuted }]}>
              No available times fit this booking duration on the selected day.
            </Text>
          )}
          <View style={styles.saveReschedule}>
            <ActionButton onPress={saveReschedule} disabled={!availableTimes.length}>
              Preview save new time
            </ActionButton>
          </View>
        </Surface>
      ) : null}

      {booking.status === 'declined' || booking.status === 'cancelled' ? (
        <Surface style={styles.closedState}>
          <Text style={[styles.detail, { color: theme.textMuted }]}>
            This preview booking is no longer active.
          </Text>
        </Surface>
      ) : null}

      {message ? (
        <Text accessibilityLiveRegion="polite" style={[
          styles.message,
          { color: messageIsError ? theme.danger : theme.primary },
        ]}>
          {message}
        </Text>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: {
    minHeight: 42,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  backText: {
    fontSize: 14,
    fontWeight: '700',
  },
  details: {
    gap: 7,
    marginTop: 16,
  },
  supportAction: {
    marginTop: 12,
  },
  detailLabel: {
    marginTop: 6,
    fontSize: 11,
    fontWeight: '600',
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  detail: {
    fontSize: 13,
    lineHeight: 20,
  },
  status: {
    fontSize: 14,
    fontWeight: '800',
  },
  actions: {
    gap: 10,
    marginTop: 18,
  },
  reschedule: {
    gap: 13,
    marginTop: 18,
  },
  rescheduleTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  slotList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  slot: {
    minWidth: 68,
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    borderWidth: 1,
    borderRadius: 12,
  },
  slotText: {
    fontSize: 13,
    fontWeight: '700',
  },
  saveReschedule: {
    marginTop: 2,
  },
  closedState: {
    marginTop: 18,
  },
  message: {
    marginTop: 15,
    fontSize: 13,
    lineHeight: 19,
  },
});
