import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';
import { REALTIME_TOPICS, mapApiErrorToForm } from '@skillora/shared';
import {
  ActionButton,
  DesignRow,
  Glyph,
  FeedbackMessage,
  PreviewNotice,
  RouteFallback,
  Screen,
  BackHeader,
  ScreenTitle,
  Surface,
  useProfessionalTheme,
} from '../../../src/features/professional/components.js';
import { useProfessionalProfile } from '../../../src/features/professional/ProfessionalContext.js';
import { formatLkr } from '../../../src/features/professional/quotes.js';
import { getBookingStatusLabel } from '../../../src/features/professional/schedule.js';
import {
  getCompletionReviewPresentation,
  getWorkOrderBookingDetails,
  getWorkOrderStatusLabel,
} from '../../../src/features/professional/workOrders.js';

export default function ProfessionalWorkOrderScreen() {
  const theme = useProfessionalTheme();
  const { id } = useLocalSearchParams();
  const {
    isAuthenticated,
    realtime,
    scheduleEvents,
    workOrders,
    refreshWorkOrderDetail,
    startWorkOrder,
  } = useProfessionalProfile();
  const workOrderId = typeof id === 'string' ? id : '';
  const workOrder = workOrderId
    ? workOrders.find((item) => item.id === workOrderId)
    : undefined;
  const [loading, setLoading] = useState(() => Boolean(isAuthenticated && workOrderId && !workOrder));
  const [starting, setStarting] = useState(false);
  const [showDetails, setShowDetails] = useState(null);
  const [feedback, setFeedback] = useState({ message: '', tone: 'info' });

  useEffect(() => {
    if (!isAuthenticated || !workOrderId) {
      return undefined;
    }

    const controller = new AbortController();
    refreshWorkOrderDetail(workOrderId, { signal: controller.signal })
      .then(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      })
      .catch((error) => {
        if (error?.name !== 'AbortError') {
          setFeedback({
            message: error?.message || 'Unable to refresh work order.',
            tone: 'danger',
          });
          setLoading(false);
        }
      });

    const unsubscribe = realtime.subscribe(
      REALTIME_TOPICS.workOrderStatus(workOrderId),
      () => {
        refreshWorkOrderDetail(workOrderId).catch(() => {});
      },
    );

    return () => {
      controller.abort();
      unsubscribe();
    };
  }, [isAuthenticated, realtime, refreshWorkOrderDetail, workOrderId]);

  if (loading && !workOrder) {
    return (
      <Screen>
        <View style={styles.loadingRow}>
          <ActivityIndicator color={theme.primary} size="small" />
          <Text style={[styles.detail, { color: theme.textMuted }]}>Loading work order...</Text>
        </View>
      </Screen>
    );
  }

  if (!workOrder) {
    return (
      <RouteFallback
        title="Work order not found"
        message={feedback.message || 'This work order is not available.'}
        href="/professional/work-orders"
        actionLabel="Back to work orders"
      />
    );
  }

  const booking = getWorkOrderBookingDetails(workOrder, scheduleEvents);
  const completionReview = getCompletionReviewPresentation(workOrder);
  const reviewColor = {
    danger: theme.danger,
    success: theme.success,
    warning: theme.warning,
    muted: theme.textMuted,
  }[completionReview.tone] || theme.text;

  async function handleStartWork() {
    setStarting(true);
    setFeedback({ message: '', tone: 'info' });
    try {
      const result = await startWorkOrder(workOrder);
      setFeedback({
        message: result.mode === 'live'
          ? 'Work started. Customer has been notified.'
          : 'Work marked in progress for this local preview.',
        tone: 'success',
      });
    } catch (error) {
      const mapped = mapApiErrorToForm(error, ['status']);
      setFeedback({
        message: mapped.requestId ? `${mapped.formError} (Ref: ${mapped.requestId})` : mapped.formError,
        tone: 'danger',
      });
    } finally {
      setStarting(false);
    }
  }

  return (
    <Screen>
      <BackHeader href="/professional/work-orders" label="Back to Work orders">
        <ScreenTitle eyebrow={`${workOrder.id}  ·  ${getWorkOrderStatusLabel(workOrder.status)}`} title="Work order" />
      </BackHeader>
      <PreviewNotice>
        {isAuthenticated
          ? 'Live work order. Status updates, customer messages, and completion evidence sync with Skillora.'
          : 'Preview only. Status changes, customer messages, and completion submissions are not sent to the booking service.'}
      </PreviewNotice>

      <FeedbackMessage message={feedback.message} tone={feedback.tone} />

      <Surface style={[styles.hero, { backgroundColor: theme.hero, borderColor: theme.hero }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={[styles.heroEyebrow, { color: theme.heroAccent }]}>
            {workOrder.id} · {getWorkOrderStatusLabel(workOrder.status)}
          </Text>
          <Glyph name="send" color={theme.heroAccent} />
        </View>
        <Text style={[styles.heroTitle, { color: theme.onHero }]}>{booking.title}</Text>
        <Text style={[styles.heroDetail, { color: theme.onHero }]}>
          {booking.location}  ·  {booking.serviceDate}  ·  {booking.time}
        </Text>
        <Link
          href={{ pathname: '/professional/work-order/[id]/messages', params: { id: workOrder.id } }}
          asChild
        >
          <Pressable accessibilityRole="button" style={styles.heroAction}>
            <Text style={[styles.heroActionText, { color: theme.heroAccent }]}>
              Message {booking.customer.split(' ')[0]}  ›
            </Text>
          </Pressable>
        </Link>
      </Surface>

      <DesignRow icon="profile" tone="blue" title={booking.customer} detail={`Customer · ${booking.location}`}
        href={{ pathname: '/professional/work-order/[id]/messages', params: { id: workOrder.id } }} />
      <DesignRow icon="document" tone="teal" title="Accepted quote"
        detail={`${formatLkr(workOrder.acceptedQuote.total)} · ${workOrder.acceptedQuote.warranty}`}
        onPress={() => setShowDetails((current) => current === 'quote' ? null : 'quote')} />
      <DesignRow icon="camera" tone="green" title="Work evidence"
        detail={workOrder.completionSubmission ? 'View submitted evidence' : 'Photos and service notes'}
        onPress={() => setShowDetails((current) => current === 'evidence' ? null : 'evidence')} />
      {showDetails === 'quote' ? <View>
      <Surface style={[styles.customerCard, { backgroundColor: 'transparent', borderWidth: 0, borderRadius: 0, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.border }]}>
        <View style={[styles.avatar, { backgroundColor: theme.surfaceMuted }]}>
          <Text style={[styles.avatarText, { color: theme.primary }]}>
            {booking.initials || workOrder.initials}
          </Text>
        </View>
        <View style={styles.customerCopy}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>{booking.customer}</Text>
          <Text style={[styles.detail, { color: theme.textMuted }]}>Customer</Text>
        </View>
      </Surface>

      <Text style={[styles.sectionHeading, { color: theme.text }]}>Booking details</Text>
      <Surface style={[styles.bookingDetails, { backgroundColor: 'transparent', borderWidth: 0, borderRadius: 0, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.border }]}>
        <Text style={[styles.detailLabel, { color: theme.textMuted }]}>Booking reference</Text>
        <Text style={[styles.detailValue, { color: theme.text }]}>{booking.reference}</Text>
        {booking.hasBooking ? (
          <>
            <Text style={[styles.detailLabel, { color: theme.textMuted }]}>Booking status</Text>
            <Text style={[styles.detailValue, { color: theme.text }]}>
              {getBookingStatusLabel(booking.status)}
            </Text>
          </>
        ) : null}
        <Text style={[styles.detailLabel, { color: theme.textMuted }]}>Service address</Text>
        <Text style={[styles.detailValue, { color: theme.text }]}>
          {workOrder.address || booking.location}
        </Text>
        {booking.hasBooking ? (
          <ActionButton
            href={{ pathname: '/professional/booking/[id]', params: { id: booking.reference } }}
            secondary
          >
            View booking details
          </ActionButton>
        ) : null}
      </Surface>

      <Text style={[styles.sectionHeading, { color: theme.text }]}>Accepted quote</Text>
      <Surface style={styles.quoteCard}>
        {workOrder.acceptedQuote.items.map((item) => (
          <View key={item.id} style={styles.quoteLine}>
            <Text style={[styles.detail, { color: theme.text }]}>{item.description}</Text>
            <Text style={[styles.detail, { color: theme.text }]}>{formatLkr(item.amount)}</Text>
          </View>
        ))}
        <View style={[styles.quoteTotal, { borderTopColor: theme.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Agreed total</Text>
          <Text style={[styles.sectionTitle, { color: theme.primary }]}>
            {formatLkr(workOrder.acceptedQuote.total)}
          </Text>
        </View>
        <Text style={[styles.detail, { color: theme.textMuted }]}>
          Warranty · {workOrder.acceptedQuote.warranty}
        </Text>
      </Surface>

      <Text style={[styles.sectionHeading, { color: theme.text }]}>Work requested</Text>
      <Text style={[styles.detail, styles.summary, { color: theme.textMuted }]}>{workOrder.summary}</Text>

      </View> : null}
      {showDetails === 'evidence' ? (
        <Surface style={styles.submission}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Work requested</Text>
          <Text style={[styles.detail, { color: theme.textMuted }]}>{workOrder.summary}</Text>
          {workOrder.completionSubmission ? (
            <Text style={[styles.detail, { color: theme.text }]}>
              {workOrder.completionSubmission.summary} · {workOrder.completionSubmission.evidence.name}
            </Text>
          ) : null}
        </Surface>
      ) : null}
      <Surface style={[styles.submission, { backgroundColor: theme.isDark ? '#183653' : '#DCECF9' }]}>
        <Text style={[styles.sectionTitle, { color: theme.isDark ? '#8ECDFF' : '#125DA0' }]}>Share an update</Text>
        <Text style={[styles.detail, { color: theme.text }]}>Changing the job status updates the customer.</Text>
      </Surface>

      {workOrder.completionSubmission ? (
        <Surface style={[styles.submission, { backgroundColor: theme.surfaceMuted }]}>
          <Text style={[styles.sectionTitle, { color: reviewColor }]}>
            {completionReview.label}
          </Text>
          <Text style={[styles.detail, { color: theme.text }]}>
            {completionReview.description}
          </Text>
          <Text style={[styles.detail, { color: theme.text }]}>
            {workOrder.completionSubmission.summary}
          </Text>
          <Text style={[styles.detail, { color: theme.textMuted }]}>
            Evidence · {workOrder.completionSubmission.evidence.name}
          </Text>
          {completionReview.correctionRequest ? (
            <Text style={[styles.detail, { color: theme.danger }]}>
              Requested correction · {completionReview.correctionRequest}
            </Text>
          ) : null}
          {workOrder.status === 'CORRECTION_REQUESTED' ? (
            <ActionButton
              href={{
                pathname: '/professional/work-order/[id]/complete',
                params: { id: workOrder.id },
              }}
            >
              Update and resubmit
            </ActionButton>
          ) : null}
        </Surface>
      ) : workOrder.status === 'IN_PROGRESS' ? (
        <View style={styles.actions}>
          <ActionButton
            href={{ pathname: '/professional/work-order/[id]/complete', params: { id: workOrder.id } }}
          >
            Submit completed work
          </ActionButton>
        </View>
      ) : workOrder.status === 'SCHEDULED' ? (
        <View style={styles.actions}>
          <ActionButton
            loading={starting}
            loadingLabel="Starting work..."
            onPress={handleStartWork}
          >
            {isAuthenticated ? 'Start work' : 'Start work · preview'}
          </ActionButton>
        </View>
      ) : null}
      {workOrder.status === 'COMPLETED' && !workOrder.completionSubmission ? (
        <Surface style={styles.submission}>
          <Text style={[styles.sectionTitle, { color: theme.success }]}>Work completed</Text>
          <Text style={[styles.detail, { color: theme.textMuted }]}>
            The customer review is complete.
          </Text>
        </Surface>
      ) : null}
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
  hero: {
    gap: 10,
    marginTop: 16,
    padding: 20,
  },
  heroEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '800',
  },
  heroDetail: {
    fontSize: 12,
    lineHeight: 18,
  },
  heroAction: {
    minHeight: 44,
    justifyContent: 'center',
    marginTop: 3,
  },
  heroActionText: {
    fontSize: 13,
    fontWeight: '700',
  },
  customerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 15,
  },
  bookingDetails: {
    gap: 7,
  },
  detailLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  detailValue: {
    marginBottom: 4,
    fontSize: 13,
    fontWeight: '600',
  },
  avatar: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '800',
  },
  customerCopy: {
    flex: 1,
    gap: 3,
  },
  sectionHeading: {
    marginTop: 22,
    marginBottom: 9,
    fontSize: 15,
    fontWeight: '800',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  quoteCard: {
    gap: 10,
  },
  quoteLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  quoteTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
  },
  detail: {
    fontSize: 13,
    lineHeight: 20,
  },
  summary: {
    marginBottom: 6,
  },
  submission: {
    gap: 8,
    marginTop: 18,
    marginBottom: 24,
  },
  actions: {
    marginTop: 20,
    marginBottom: 24,
  },
});
