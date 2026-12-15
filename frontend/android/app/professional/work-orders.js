import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import {
  PreviewNotice,
  ProfessionalTabs,
  Screen,
  ScreenTitle,
  Surface,
  useProfessionalTheme,
} from '../../src/features/professional/components.js';
import { useProfessionalProfile } from '../../src/features/professional/ProfessionalContext.js';
import { getWorkOrderStatusLabel } from '../../src/features/professional/workOrders.js';
import { formatLkr } from '../../src/features/professional/quotes.js';

export default function ProfessionalWorkOrdersScreen() {
  const theme = useProfessionalTheme();
  const { workOrders } = useProfessionalProfile();

  return (
    <Screen footer={<ProfessionalTabs active="jobs" />}>
      <ScreenTitle title="Work orders" subtitle="Confirmed work and customer updates." />
      <PreviewNotice>
        Example work orders only. Messages and completion evidence stay in this preview and are not sent to customers.
      </PreviewNotice>
      <View style={styles.list}>
        {workOrders.map((workOrder) => (
          <Link
            key={workOrder.id}
            href={{ pathname: '/professional/work-order/[id]', params: { id: workOrder.id } }}
            asChild
          >
            <Pressable accessibilityRole="button">
              <Surface style={styles.card}>
                <View style={styles.top}>
                  <Text style={[styles.reference, { color: theme.primary }]}>{workOrder.id}</Text>
                  <Text style={[styles.status, { color: theme.success }]}>
                    {getWorkOrderStatusLabel(workOrder.status)}
                  </Text>
                </View>
                <Text style={[styles.title, { color: theme.text }]}>{workOrder.title}</Text>
                <Text style={[styles.detail, { color: theme.textMuted }]}>
                  {workOrder.customer}  ·  {workOrder.serviceDate}  ·  {workOrder.time}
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
        ))}
        {workOrders.length === 0 ? (
          <Surface style={styles.empty}>
            <Text style={[styles.title, { color: theme.text }]}>No active work orders</Text>
            <Text style={[styles.detail, { color: theme.textMuted }]}>
              Confirmed work will appear here in the live professional workspace.
            </Text>
          </Surface>
        ) : null}
      </View>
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
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reference: {
    fontSize: 11,
    fontWeight: '800',
  },
  status: {
    fontSize: 11,
    fontWeight: '700',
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
  empty: {
    gap: 8,
  },
});
