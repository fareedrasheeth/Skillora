import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import {
  ContentList,
  EmptyState,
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
  getWorkOrderBookingDetails,
  getWorkOrderStatusLabel,
} from '../../src/features/professional/workOrders.js';
import { formatLkr } from '../../src/features/professional/quotes.js';

const statusTones = {
  SCHEDULED: 'neutral',
  IN_PROGRESS: 'info',
  AWAITING_REVIEW: 'warning',
  CORRECTION_REQUESTED: 'danger',
  COMPLETED: 'success',
};

export default function ProfessionalWorkOrdersScreen() {
  const theme = useProfessionalTheme();
  const { scheduleEvents, workOrders } = useProfessionalProfile();

  return (
    <Screen footer={<ProfessionalTabs active="jobs" />}>
      <ScreenTitle title="Work orders" subtitle="Confirmed work and customer updates." />
      <PreviewNotice>
        Example work orders only. Messages and completion evidence stay in this preview and are not sent to customers.
      </PreviewNotice>
      <ContentList style={styles.list}>
        {workOrders.map((workOrder) => {
          const booking = getWorkOrderBookingDetails(workOrder, scheduleEvents);
          return (
            <Link
              key={workOrder.id}
              href={{ pathname: '/professional/work-order/[id]', params: { id: workOrder.id } }}
              asChild
            >
              <Pressable accessibilityRole="button">
                <Surface style={styles.card}>
                  <View style={styles.top}>
                    <Text style={[styles.reference, { color: theme.primary }]}>
                      {booking.reference}
                    </Text>
                    <StatusBadge
                      label={getWorkOrderStatusLabel(workOrder.status)}
                      tone={statusTones[workOrder.status] || 'neutral'}
                      style={styles.statusBadge}
                    />
                  </View>
                  <Text style={[styles.title, { color: theme.text }]}>{booking.title}</Text>
                  <Text style={[styles.detail, { color: theme.textMuted }]}>
                    {booking.customer}  ·  {booking.serviceDate}  ·  {booking.time}
                  </Text>
                  <View style={[styles.bottom, { borderTopColor: theme.border }]}>
                    <Text style={[styles.detail, { color: theme.textMuted }]}>
                      Accepted quote · {formatLkr(workOrder.acceptedQuote.total)}
                    </Text>
                    <Text style={[styles.chevron, { color: theme.primary }]}>›</Text>
                  </View>
                </Surface>
              </Pressable>
            </Link>
          );
        })}
        {workOrders.length === 0 ? (
          <EmptyState
            title="No active work orders"
            description="Confirmed work will appear here in the live professional workspace."
          />
        ) : null}
      </ContentList>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 12,
    marginTop: 18,
  },
  card: {
    gap: 9,
    padding: 16,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  reference: {
    fontSize: 11,
    fontWeight: '800',
  },
  statusBadge: {
    maxWidth: '70%',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
  },
  detail: {
    fontSize: 12,
    lineHeight: 18,
  },
  bottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  chevron: {
    fontSize: 20,
  },
});
