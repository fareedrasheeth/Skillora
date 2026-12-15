import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import {
  ActionButton,
  PreviewNotice,
  ProfessionalTabs,
  Screen,
  ScreenTitle,
  Surface,
  useProfessionalTheme,
} from '../../src/features/professional/components.js';
import { useProfessionalProfile } from '../../src/features/professional/ProfessionalContext.js';

const filters = [
  { id: 'requests', label: 'Requests' },
  { id: 'quoted', label: 'Quoted' },
];

export default function ProfessionalJobsScreen() {
  const theme = useProfessionalTheme();
  const { serviceRequests } = useProfessionalProfile();
  const [filter, setFilter] = useState('requests');
  const visibleRequests = serviceRequests.filter((request) => (
    filter === 'quoted' ? Boolean(request.quote) : !request.quote
  ));

  return (
    <Screen footer={<ProfessionalTabs active="jobs" />}>
      <ScreenTitle
        eyebrow="Professional workspace"
        title="Jobs"
        subtitle="Review incoming service requests and prepare itemised quotes."
      />
      <PreviewNotice>
        Example requests only. They are not live customer requests, and quote actions do not contact customers.
      </PreviewNotice>
      <View style={styles.workOrdersAction}>
        <ActionButton href="/professional/work-orders" secondary>View work orders</ActionButton>
      </View>

      <View style={[styles.filters, { backgroundColor: theme.surfaceMuted }]}>
        {filters.map((item) => {
          const selected = filter === item.id;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => setFilter(item.id)}
              style={[
                styles.filter,
                selected && { backgroundColor: theme.surface },
              ]}
            >
              <Text style={[
                styles.filterText,
                { color: selected ? theme.primary : theme.textMuted },
              ]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[styles.areaTitle, { color: theme.text }]}>Near Nugegoda</Text>
      <View style={styles.requestList}>
        {visibleRequests.map((request) => (
          <Link
            key={request.id}
            href={{ pathname: '/professional/request/[id]', params: { id: request.id } }}
            asChild
          >
            <Pressable accessibilityRole="button">
              <Surface style={styles.requestCard}>
                <View style={styles.requestTop}>
                  <Text style={[styles.requestTitle, { color: theme.text }]}>{request.title}</Text>
                  <View style={[
                    styles.badge,
                    { backgroundColor: request.urgency === 'Urgent' ? '#FDE9E6' : theme.surfaceMuted },
                  ]}>
                    <Text style={[
                      styles.badgeText,
                      { color: request.urgency === 'Urgent' ? theme.danger : theme.primary },
                    ]}>
                      {request.urgency}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.requestMeta, { color: theme.textMuted }]}>
                  {request.customer}  ·  {request.distance}  ·  {request.preferredTime}
                </Text>
                <View style={[styles.cardFooter, { borderTopColor: theme.border }]}>
                  <Text style={[styles.linkText, { color: theme.primary }]}>View details</Text>
                  <Text style={[styles.arrow, { color: theme.primary }]}>›</Text>
                </View>
              </Surface>
            </Pressable>
          </Link>
        ))}
        {visibleRequests.length === 0 ? (
          <Surface style={styles.emptyState}>
            <Text style={[styles.requestTitle, { color: theme.text }]}>
              {filter === 'quoted' ? 'No preview quotes yet' : 'No new requests'}
            </Text>
            <Text style={[styles.requestMeta, { color: theme.textMuted }]}>
              {filter === 'quoted'
                ? 'Quotes you prepare in this preview will appear here.'
                : 'New service requests will appear here when available.'}
            </Text>
          </Surface>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  workOrdersAction: {
    marginTop: 13,
  },
  filters: {
    flexDirection: 'row',
    gap: 5,
    marginTop: 18,
    padding: 5,
    borderRadius: 14,
  },
  filter: {
    flex: 1,
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '700',
  },
  areaTitle: {
    marginTop: 25,
    marginBottom: 12,
    fontSize: 16,
    fontWeight: '800',
  },
  requestList: {
    gap: 12,
    paddingBottom: 20,
  },
  requestCard: {
    paddingVertical: 15,
    paddingHorizontal: 15,
  },
  requestTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  requestTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
  },
  badge: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  requestMeta: {
    marginTop: 10,
    fontSize: 12,
    lineHeight: 18,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 9,
    borderTopWidth: 1,
  },
  linkText: {
    fontSize: 12,
    fontWeight: '700',
  },
  arrow: {
    fontSize: 22,
  },
  emptyState: {
    gap: 5,
  },
});
