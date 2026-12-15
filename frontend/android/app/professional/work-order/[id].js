import { Pressable, StyleSheet, Text, View } from 'react-native';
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
import { formatLkr } from '../../../src/features/professional/quotes.js';
import { getWorkOrderStatusLabel } from '../../../src/features/professional/workOrders.js';

export default function ProfessionalWorkOrderScreen() {
  const theme = useProfessionalTheme();
  const { id } = useLocalSearchParams();
  const { workOrders, setWorkOrders } = useProfessionalProfile();
  const workOrder = typeof id === 'string'
    ? workOrders.find((item) => item.id === id)
    : undefined;

  if (!workOrder) {
    return (
      <Screen>
        <ScreenTitle title="Work order not found" />
        <Surface>
          <Text style={[styles.detail, { color: theme.textMuted }]}>
            This work order is not available in the current preview.
          </Text>
        </Surface>
      </Screen>
    );
  }

  function startWork() {
    setWorkOrders((current) => current.map((item) => (
      item.id === workOrder.id ? { ...item, status: 'IN_PROGRESS' } : item
    )));
  }

  return (
    <Screen>
      <Link href="/professional/work-orders" asChild>
        <Pressable accessibilityRole="button" style={styles.back}>
          <Text style={[styles.backText, { color: theme.primary }]}>‹  Work orders</Text>
        </Pressable>
      </Link>
      <ScreenTitle eyebrow={`${workOrder.id}  ·  ${getWorkOrderStatusLabel(workOrder.status)}`} title="Work order" />
      <PreviewNotice>
        Preview only. Status changes, customer messages, and completion submissions are not sent to the booking service.
      </PreviewNotice>

      <Surface style={[styles.hero, { backgroundColor: theme.primary, borderColor: theme.primary }]}>
        <Text style={[styles.heroEyebrow, { color: theme.onPrimary }]}>
          {workOrder.status}
        </Text>
        <Text style={[styles.heroTitle, { color: theme.onPrimary }]}>{workOrder.title}</Text>
        <Text style={[styles.heroDetail, { color: theme.onPrimary }]}>
          {workOrder.location}  ·  {workOrder.serviceDate}  ·  {workOrder.time}
        </Text>
        <Link
          href={{ pathname: '/professional/work-order/[id]/messages', params: { id: workOrder.id } }}
          asChild
        >
          <Pressable accessibilityRole="button" style={styles.heroAction}>
            <Text style={[styles.heroActionText, { color: theme.onPrimary }]}>Message {workOrder.customer.split(' ')[0]}  ›</Text>
          </Pressable>
        </Link>
      </Surface>

      <Surface style={styles.customerCard}>
        <View style={[styles.avatar, { backgroundColor: theme.surfaceMuted }]}>
          <Text style={[styles.avatarText, { color: theme.primary }]}>{workOrder.initials}</Text>
        </View>
        <View style={styles.customerCopy}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>{workOrder.customer}</Text>
          <Text style={[styles.detail, { color: theme.textMuted }]}>Customer  ·  {workOrder.location}</Text>
        </View>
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

      {workOrder.completionSubmission ? (
        <Surface style={[styles.submission, { backgroundColor: theme.surfaceMuted }]}>
          <Text style={[styles.sectionTitle, { color: theme.primary }]}>Sent for customer review</Text>
          <Text style={[styles.detail, { color: theme.text }]}>
            {workOrder.completionSubmission.summary}
          </Text>
          <Text style={[styles.detail, { color: theme.textMuted }]}>
            Evidence · {workOrder.completionSubmission.evidence.name}
          </Text>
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
          <ActionButton onPress={startWork}>Start work · preview</ActionButton>
        </View>
      ) : null}
      {workOrder.status === 'COMPLETED' ? (
        <Surface style={styles.submission}>
          <Text style={[styles.sectionTitle, { color: theme.success }]}>Work completed</Text>
          <Text style={[styles.detail, { color: theme.textMuted }]}>
            The customer review is complete in this sample.
          </Text>
        </Surface>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: {
    minHeight: 40,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  backText: {
    fontSize: 14,
    fontWeight: '700',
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
    minHeight: 42,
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
  avatar: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 21,
  },
  avatarText: {
    fontSize: 12,
    fontWeight: '800',
  },
  customerCopy: {
    flex: 1,
    gap: 4,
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
    gap: 12,
  },
  quoteLine: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  quoteTotal: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  detail: {
    fontSize: 12,
    lineHeight: 18,
  },
  summary: {
    lineHeight: 21,
  },
  actions: {
    marginTop: 18,
  },
  submission: {
    gap: 8,
    marginTop: 18,
  },
});
