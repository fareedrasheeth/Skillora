import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ActionButton,
  ContentList,
  EmptyState,
  FeedbackMessage,
  PreviewNotice,
  Screen,
  ScreenTitle,
  StatusBadge,
  Surface,
  useProfessionalTheme,
} from '../../src/features/professional/components.js';
import {
  calculateEarningsSummary,
  getRecentDailyEarnings,
  isValidCustomerRating,
} from '../../src/features/professional/completedJobs.js';
import { useProfessionalProfile } from '../../src/features/professional/ProfessionalContext.js';
import { formatLkr } from '../../src/features/professional/quotes.js';

export default function ProfessionalHistoryScreen() {
  const theme = useProfessionalTheme();
  const {
    isAuthenticated,
    completedJobs,
    earningsData,
    historyStatus,
    historyError,
    historyPage,
    historyHasMore,
    refreshHistory,
  } = useProfessionalProfile();
  const [showAllJobs, setShowAllJobs] = useState(false);
  const [expandedJobId, setExpandedJobId] = useState(null);

  useEffect(() => {
    if (!isAuthenticated) {
      return undefined;
    }

    const controller = new AbortController();
    refreshHistory({ page: 0, size: 20, signal: controller.signal }).catch(() => {});
    return () => controller.abort();
  }, [isAuthenticated, refreshHistory]);

  const summary = isAuthenticated && earningsData?.summary
    ? earningsData.summary
    : calculateEarningsSummary(completedJobs);
  const dailyEarnings = isAuthenticated && earningsData?.dailyEarnings
    ? earningsData.dailyEarnings
    : getRecentDailyEarnings(completedJobs);
  const maxDailyEarnings = Math.max(...dailyEarnings.map((day) => day.amount), 1);
  const visibleJobs = showAllJobs ? completedJobs : completedJobs.slice(0, 2);

  return (
    <Screen>
      <View style={styles.headerRow}>
        <View style={styles.headerTitleWrap}>
          <ScreenTitle title="History & earnings" subtitle="Completed work, customer ratings, and earnings." />
        </View>
        <StatusBadge
          label={isAuthenticated ? 'LIVE' : 'PREVIEW'}
          tone={isAuthenticated ? 'success' : 'neutral'}
        />
      </View>

      <PreviewNotice>
        {isAuthenticated
          ? 'Live completed-job history, verified customer ratings, and earnings from your Skillora account.'
          : 'Example figures only. These completed jobs, ratings, and earnings are sample data, not account records.'}
      </PreviewNotice>

      {isAuthenticated && historyStatus === 'loading' ? (
        <View style={styles.syncRow}>
          <ActivityIndicator color={theme.primary} size="small" />
          <Text style={[styles.count, { color: theme.textMuted }]}>Loading completed jobs and earnings...</Text>
        </View>
      ) : null}

      {isAuthenticated && historyStatus === 'error' ? (
        <View style={styles.retryBox}>
          <FeedbackMessage message={historyError} tone="danger" style={styles.inlineFeedback} />
          <ActionButton onPress={() => refreshHistory({ page: 0, size: 20 }).catch(() => {})} secondary>
            Retry loading history
          </ActionButton>
        </View>
      ) : null}

      <Surface style={[styles.summary, { backgroundColor: theme.hero, borderColor: theme.hero }]}>
        <Text style={[styles.summaryEyebrow, { color: theme.onHero }]}>DECEMBER  ·  EARNINGS</Text>
        <Text style={[styles.total, { color: theme.onHero }]}>{formatLkr(summary.total)}</Text>
        <Text style={[styles.summaryDetail, { color: theme.onHero }]}>
          {summary.jobCount} completed jobs  ·  {summary.averageRating?.toFixed(1) || '—'} average rating
        </Text>
        <Text style={[styles.reviewCount, { color: theme.onHero }]}>
          {summary.ratingCount} customer ratings
        </Text>
      </Surface>

      <Text style={[styles.sectionTitle, { color: theme.text }]}>Earnings by day</Text>
      {dailyEarnings.length ? (
        <View style={styles.chartCard}>
          <View style={styles.chart}>
            {dailyEarnings.map((day) => {
              const height = day.amount
                ? Math.max(9, (day.amount / maxDailyEarnings) * 84)
                : 6;
              return (
                <View key={day.day} style={styles.barColumn}>
                  <View
                    accessibilityLabel={`${day.day} December: ${formatLkr(day.amount)}`}
                    style={[
                      styles.bar,
                      {
                        height,
                        backgroundColor: day.amount ? theme.primary : theme.surfaceMuted,
                      },
                    ]}
                  />
                </View>
              );
            })}
          </View>
          <View style={styles.chartLabels}>
            <Text style={[styles.chartLabel, { color: theme.textMuted }]}>
              {dailyEarnings[0].day} Dec
            </Text>
            <Text style={[styles.chartLabel, { color: theme.textMuted }]}>
              {dailyEarnings[dailyEarnings.length - 1].day} Dec
            </Text>
          </View>
        </View>
      ) : (
        <EmptyState
          title="No December earnings yet"
          description="Earnings from completed work will appear here."
        />
      )}

      <View style={styles.completedHeading}>
        <Text style={[styles.sectionTitle, styles.headingTitle, { color: theme.text }]}>
          Completed work
        </Text>
        <Text style={[styles.count, { color: theme.textMuted }]}>
          {showAllJobs ? completedJobs.length : Math.min(2, completedJobs.length)} of {summary.jobCount}
        </Text>
      </View>
      <ContentList style={styles.jobList}>
        {visibleJobs.map((job) => (
          <Surface key={job.id} style={[styles.jobCard, {
            backgroundColor: 'transparent', borderWidth: 0, borderRadius: 0,
            borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.border,
          }]}>
            <View style={styles.jobSummary}>
              <View style={[styles.jobIcon, { backgroundColor: theme.surfaceMuted }]}>
                <Text style={[styles.jobInitial, { color: theme.primary }]}>
                  {job.title.charAt(0)}
                </Text>
              </View>
              <View style={styles.jobDetails}>
                <Text style={[styles.jobTitle, { color: theme.text }]}>{job.title}</Text>
                <Text style={[styles.jobMeta, { color: theme.textMuted }]}>
                  {job.customer}  ·  {job.day} {job.month}
                </Text>
                <Text style={[styles.jobRating, { color: theme.primary }]}>
                  {isValidCustomerRating(job.rating)
                    ? `${job.rating}/5 customer rating`
                    : 'No rating yet'}
                </Text>
              </View>
              <Text style={[styles.jobAmount, { color: theme.primary }]}>{formatLkr(job.amount)}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: expandedJobId === job.id }}
              onPress={() => setExpandedJobId((current) => current === job.id ? null : job.id)}
              style={styles.detailsToggle}
            >
              <Text style={[styles.toggleText, { color: theme.primary }]}>
                {expandedJobId === job.id ? 'Hide details' : 'View details'}
              </Text>
            </Pressable>
            {expandedJobId === job.id ? (
              <View style={[styles.jobExpanded, { borderTopColor: theme.border }]}>
                <Text style={[styles.jobMeta, { color: theme.textMuted }]}>Reference · {job.id}</Text>
                <Text style={[styles.jobMeta, { color: theme.textMuted }]}>Status · Completed</Text>
                <Text style={[styles.jobMeta, { color: theme.textMuted }]}>
                  Earnings · {formatLkr(job.amount)}
                </Text>
                <Text style={[styles.jobMeta, { color: theme.textMuted }]}>
                  Rating · {isValidCustomerRating(job.rating) ? `${job.rating}/5` : 'Not rated'}
                </Text>
              </View>
            ) : null}
          </Surface>
        ))}
        {visibleJobs.length === 0 ? (
          <EmptyState
            title="No completed jobs yet"
            description="Completed work will appear here after it is confirmed."
          />
        ) : null}
      </ContentList>

      {completedJobs.length > 2 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: showAllJobs }}
          onPress={() => setShowAllJobs((current) => !current)}
          style={styles.toggle}
        >
          <Text style={[styles.toggleText, { color: theme.primary }]}>
            {showAllJobs ? 'Show recent work only' : 'View all completed jobs'}
          </Text>
        </Pressable>
      ) : null}

      {isAuthenticated && historyHasMore ? (
        <View style={styles.loadMore}>
          <ActionButton
            loading={historyStatus === 'loading_more'}
            loadingLabel="Loading more jobs..."
            onPress={() => refreshHistory({ page: historyPage + 1, size: 20, append: true }).catch(() => {})}
            secondary
          >
            Load more completed jobs
          </ActionButton>
        </View>
      ) : null}

      {summary.jobCount > 0 && summary.ratingCount === 0 ? (
        <Surface style={styles.emptyRating}>
          <Text style={[styles.jobMeta, { color: theme.textMuted }]}>
            Customer ratings will appear here after completed work is reviewed.
          </Text>
        </Surface>
      ) : null}

      <View style={styles.actions}>
        <ActionButton href="/professional/profile" secondary>Back to profile</ActionButton>
      </View>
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
  summary: {
    gap: 9,
    marginTop: 16,
    padding: 20,
  },
  summaryEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  total: {
    marginTop: 3,
    fontSize: 26,
    fontWeight: '800',
  },
  summaryDetail: {
    fontSize: 13,
    fontWeight: '600',
  },
  reviewCount: {
    fontSize: 11,
  },
  sectionTitle: {
    marginTop: 24,
    marginBottom: 10,
    fontSize: 16,
    fontWeight: '800',
  },
  chartCard: {
    paddingHorizontal: 13,
    paddingTop: 15,
    paddingBottom: 12,
  },
  chart: {
    height: 100,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 5,
  },
  barColumn: {
    flex: 1,
    height: '100%',
    justifyContent: 'flex-end',
  },
  bar: {
    width: '100%',
    borderRadius: 4,
  },
  chartLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 7,
  },
  chartLabel: {
    fontSize: 10,
  },
  completedHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  headingTitle: {
    marginBottom: 10,
  },
  count: {
    fontSize: 11,
    fontWeight: '600',
  },
  jobList: {
    gap: 9,
  },
  jobCard: {
    gap: 8,
    padding: 12,
  },
  jobSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  jobIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
  },
  jobInitial: {
    fontSize: 15,
    fontWeight: '800',
  },
  jobDetails: {
    flex: 1,
    gap: 4,
  },
  jobTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  jobMeta: {
    fontSize: 10,
    lineHeight: 15,
  },
  jobRating: {
    fontSize: 10,
    fontWeight: '700',
  },
  jobAmount: {
    fontSize: 12,
    fontWeight: '800',
  },
  detailsToggle: {
    minHeight: 44,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  jobExpanded: {
    gap: 6,
    paddingTop: 9,
    borderTopWidth: 1,
  },
  toggle: {
    minHeight: 44,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    marginTop: 10,
  },
  toggleText: {
    fontSize: 13,
    fontWeight: '700',
  },
  loadMore: {
    marginTop: 10,
  },
  emptyRating: {
    marginTop: 12,
  },
  actions: {
    marginTop: 14,
  },
});
