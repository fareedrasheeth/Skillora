import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import {
  ActionButton,
  ContentList,
  EmptyState,
  FeedbackMessage,
  PreviewNotice,
  ProfessionalTabs,
  Screen,
  ScreenTitle,
  StatusBadge,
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
  const {
    profile,
    isAuthenticated,
    serviceRequests,
    requestsStatus,
    requestsError,
    refreshServiceRequests,
  } = useProfessionalProfile();
  const [filter, setFilter] = useState('requests');

  useEffect(() => {
    if (!isAuthenticated) {
      return undefined;
    }

    const controller = new AbortController();
    refreshServiceRequests({ signal: controller.signal }).catch(() => {});
    return () => controller.abort();
  }, [isAuthenticated, refreshServiceRequests]);

  const visibleRequests = serviceRequests.filter((request) => (
    filter === 'quoted' ? Boolean(request.quote) : !request.quote
  ));

  return (
    <Screen footer={<ProfessionalTabs active="jobs" />}>
      <View style={styles.headerRow}>
        <View style={styles.headerTitleWrap}>
          <ScreenTitle
            eyebrow="Professional workspace"
            title="Jobs"
            subtitle="Review incoming service requests and prepare itemised quotes."
          />
        </View>
        <StatusBadge
          label={isAuthenticated ? 'LIVE' : 'PREVIEW'}
          tone={isAuthenticated ? 'success' : 'neutral'}
        />
      </View>

      <PreviewNotice>
        {isAuthenticated
          ? 'Connected to Skillora service requests. Open a request to submit or revise an itemised quote.'
          : 'Example requests only. They are not live customer requests, and quote actions do not contact customers.'}
      </PreviewNotice>

      {isAuthenticated && requestsStatus === 'loading' ? (
        <View style={styles.syncRow}>
          <ActivityIndicator color={theme.primary} size="small" />
          <Text style={[styles.requestMeta, { color: theme.textMuted }]}>Loading service requests...</Text>
        </View>
      ) : null}

      {isAuthenticated && requestsStatus === 'error' ? (
        <View style={styles.retryBox}>
          <FeedbackMessage message={requestsError} tone="danger" style={styles.inlineFeedback} />
          <ActionButton onPress={() => refreshServiceRequests().catch(() => {})} secondary>
            Retry loading requests
          </ActionButton>
        </View>
      ) : null}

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

      <Text style={[styles.areaTitle, { color: theme.text }]}>
        {profile.location ? `Near ${profile.location}` : 'Service requests'}
      </Text>
      <ContentList style={styles.requestList}>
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
                  <StatusBadge
                    label={request.urgency}
                    tone={request.urgency === 'Urgent' ? 'danger' : 'info'}
                  />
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
          <EmptyState
            title={filter === 'quoted'
              ? (isAuthenticated ? 'No quotes submitted yet' : 'No preview quotes yet')
              : 'No new requests'}
            description={filter === 'quoted'
              ? 'Quotes you prepare will appear here.'
              : 'New service requests will appear here when available.'}
          />
        ) : null}
      </ContentList>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerTitleWrap: {
    flex: 1,
  },
  syncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  retryBox: {
    gap: 8,
    marginTop: 12,
  },
  inlineFeedback: {
    marginTop: 0,
  },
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
    minHeight: 44,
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
});
