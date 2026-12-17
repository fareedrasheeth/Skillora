import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';
import { REALTIME_TOPICS, mapApiErrorToForm } from '@skillora/shared';
import {
  ActionButton,
  ConfirmationOverlay,
  FeedbackMessage,
  PreviewNotice,
  RouteFallback,
  Screen,
  ScreenTitle,
  Surface,
  useProfessionalTheme,
} from '../../../src/features/professional/components.js';
import { useProfessionalProfile } from '../../../src/features/professional/ProfessionalContext.js';
import {
  getAvailableRescheduleTimes,
  getBookingStatusLabel,
} from '../../../src/features/professional/schedule.js';

export default function ProfessionalBookingScreen() {
  const theme = useProfessionalTheme();
  const { id } = useLocalSearchParams();
  const {
    isAuthenticated,
    realtime,
    availability,
    scheduleEvents,
    workOrders,
    refreshBookingDetail,
    updateBookingStatus,
    rescheduleBooking,
  } = useProfessionalProfile();

  const bookingId = typeof id === 'string' ? id : '';
  const booking = bookingId
    ? scheduleEvents.find((event) => event.id === bookingId && event.kind === 'booking')
    : undefined;

  const [loading, setLoading] = useState(() => Boolean(isAuthenticated && bookingId && !booking));
  const [submitting, setSubmitting] = useState(false);
  const [selectedTime, setSelectedTime] = useState('');
  const [message, setMessage] = useState('');
  const [messageIsError, setMessageIsError] = useState(false);
  const [showReschedule, setShowReschedule] = useState(false);
  const [confirmation, setConfirmation] = useState(null);

  useEffect(() => {
    if (!isAuthenticated || !bookingId) {
      return undefined;
    }

    const controller = new AbortController();
    refreshBookingDetail(bookingId, { signal: controller.signal })
      .then(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      })
      .catch((error) => {
        if (error?.name !== 'AbortError') {
          setMessage(error?.message || 'Unable to load booking details.');
          setMessageIsError(true);
          setLoading(false);
        }
      });

    const unsubscribe = realtime.subscribe(
      REALTIME_TOPICS.bookingStatus(bookingId),
      () => {
        refreshBookingDetail(bookingId).catch(() => {});
      },
    );

    return () => {
      controller.abort();
      unsubscribe();
    };
  }, [bookingId, isAuthenticated, realtime, refreshBookingDetail]);

  if (loading && !booking) {
    return (
      <Screen>
        <View style={styles.loadingRow}>
          <ActivityIndicator color={theme.primary} size="small" />
          <Text style={[styles.detail, { color: theme.textMuted }]}>Loading booking...</Text>
        </View>
      </Screen>
    );
  }

  if (!booking) {
    return (
      <RouteFallback
        title="Booking not found"
        message={message || 'This booking is not available.'}
        href="/professional/schedule"
        actionLabel="Back to schedule"
      />
    );
  }

  const availableTimes = getAvailableRescheduleTimes(
    booking,
    availability,
    scheduleEvents,
  );

  const linkedWorkOrderId = booking.workOrderId
    || workOrders.find((wo) => wo.bookingId === booking.id || wo.id === booking.id)?.id
    || null;

  async function handleUpdateBooking(status) {
    setSubmitting(true);
    setMessage('');
    setMessageIsError(false);
    try {
      const result = await updateBookingStatus({ booking, status });
      if (!result.ok) {
        setMessageIsError(true);
        setMessage(result.error);
        return;
      }
      setMessageIsError(false);
      setMessage(result.mode === 'live'
        ? (status === 'confirmed'
          ? 'Booking confirmed and customer notified.'
          : status === 'declined'
            ? 'Booking declined.'
            : 'Booking cancelled.')
        : (status === 'confirmed'
          ? 'Booking confirmed in this preview session only.'
          : status === 'declined'
            ? 'Booking declined in this preview session only.'
            : 'Booking cancelled in this preview session only.'));
      setShowReschedule(false);
    } catch (error) {
      const mapped = mapApiErrorToForm(error, ['status', 'reason']);
      setMessageIsError(true);
      setMessage(mapped.requestId ? `${mapped.formError} (Ref: ${mapped.requestId})` : mapped.formError);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveReschedule() {
    if (!selectedTime) {
      setMessageIsError(true);
      setMessage('Select an available time first.');
      return;
    }

    if (!availableTimes.includes(selectedTime)) {
      setMessageIsError(true);
      setMessage('That time is no longer available. Choose another slot.');
      setSelectedTime('');
      return;
    }

    setSubmitting(true);
    setMessage('');
    setMessageIsError(false);
    try {
      const result = await rescheduleBooking({ booking, startTime: selectedTime });
      if (!result.ok) {
        setMessageIsError(true);
        setMessage(result.error);
        setSelectedTime('');
        return;
      }
      setShowReschedule(false);
      setMessageIsError(false);
      setMessage(result.mode === 'live'
        ? 'Visit rescheduled and customer notified.'
        : 'Visit moved in this preview session only.');
    } catch (error) {
      const mapped = mapApiErrorToForm(error, ['start', 'end']);
      setMessageIsError(true);
      setMessage(mapped.requestId ? `${mapped.formError} (Ref: ${mapped.requestId})` : mapped.formError);
      setSelectedTime('');
    } finally {
      setSubmitting(false);
    }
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
        {isAuthenticated
          ? 'Live booking connected to the Skillora booking service.'
          : 'Example booking only. Actions update this local preview and do not notify a customer or booking service.'}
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
      {linkedWorkOrderId ? (
        <View style={styles.supportAction}>
          <ActionButton
            href={{ pathname: '/professional/work-order/[id]', params: { id: linkedWorkOrderId } }}
            secondary
          >
            Open work order
          </ActionButton>
        </View>
      ) : null}

      {booking.status === 'requested' ? (
        <View style={styles.actions}>
          <ActionButton
            loading={submitting}
            loadingLabel="Confirming booking..."
            onPress={() => handleUpdateBooking('confirmed')}
          >
            {isAuthenticated ? 'Confirm booking' : 'Confirm preview booking'}
          </ActionButton>
          <ActionButton
            disabled={submitting}
            onPress={() => setConfirmation('decline')}
            secondary
          >
            Decline request
          </ActionButton>
        </View>
      ) : null}

      {booking.status === 'confirmed' ? (
        <View style={styles.actions}>
          <ActionButton
            disabled={submitting}
            onPress={() => {
              setShowReschedule((current) => !current);
              setMessage('');
              setMessageIsError(false);
            }}
            secondary
          >
            {showReschedule ? 'Close reschedule options' : 'Reschedule visit'}
          </ActionButton>
          <ActionButton
            disabled={submitting}
            onPress={() => setConfirmation('cancel')}
            secondary
          >
            Cancel booking
          </ActionButton>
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
                    accessibilityState={{ selected, disabled: submitting }}
                    disabled={submitting}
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
            <ActionButton
              loading={submitting}
              loadingLabel="Rescheduling visit..."
              onPress={handleSaveReschedule}
              disabled={!availableTimes.length}
            >
              {isAuthenticated ? 'Save new time' : 'Preview save new time'}
            </ActionButton>
          </View>
        </Surface>
      ) : null}

      {booking.status === 'declined' || booking.status === 'cancelled' ? (
        <Surface style={styles.closedState}>
          <Text style={[styles.detail, { color: theme.textMuted }]}>
            This booking is no longer active.
          </Text>
        </Surface>
      ) : null}

      <FeedbackMessage message={message} tone={messageIsError ? 'danger' : 'info'} />
      <ConfirmationOverlay
        visible={confirmation !== null}
        presentation={confirmation === 'decline' ? 'sheet' : 'dialog'}
        title={confirmation === 'decline' ? 'Decline this booking request?' : 'Cancel this booking?'}
        message={isAuthenticated
          ? 'This updates the booking and notifies the customer.'
          : 'This changes only the local preview. It will not notify the customer.'}
        confirmLabel={confirmation === 'decline'
          ? (isAuthenticated ? 'Decline booking' : 'Decline preview')
          : (isAuthenticated ? 'Cancel booking' : 'Cancel preview booking')}
        cancelLabel={confirmation === 'decline' ? 'Keep request' : 'Keep booking'}
        danger
        onDismiss={() => setConfirmation(null)}
        onConfirm={() => handleUpdateBooking(confirmation === 'decline' ? 'declined' : 'cancelled')}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: {
    minHeight: 44,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  backText: {
    fontSize: 14,
    fontWeight: '700',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 18,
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
    minHeight: 44,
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
});
