import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ActionButton,
  PreviewNotice,
  ProfessionalTabs,
  Screen,
  ScreenTitle,
  Surface,
  useProfessionalTheme,
} from '../../src/features/professional/components.js';
import {
  calculateEarningsSummary,
  getRecentDailyEarnings,
  isValidCustomerRating,
  sampleCompletedJobs,
} from '../../src/features/professional/completedJobs.js';
import { formatLkr } from '../../src/features/professional/quotes.js';

export default function ProfessionalHistoryScreen() {
  const theme = useProfessionalTheme();
  const [showAllJobs, setShowAllJobs] = useState(false);
  const summary = calculateEarningsSummary(sampleCompletedJobs);
  const dailyEarnings = getRecentDailyEarnings(sampleCompletedJobs);
  const maxDailyEarnings = Math.max(...dailyEarnings.map((day) => day.amount), 1);
  const visibleJobs = showAllJobs ? sampleCompletedJobs : sampleCompletedJobs.slice(0, 2);
  const [expandedJobId, setExpandedJobId] = useState(null);

  return (
    <Screen footer={<ProfessionalTabs active="profile" />}>
      <ScreenTitle title="History & earnings" subtitle="Completed work, customer ratings, and earnings." />
      <PreviewNotice>
        Example figures only. These completed jobs, ratings, and earnings are sample data, not account records.
      </PreviewNotice>

      <Surface style={[styles.summary, { backgroundColor: theme.primary, borderColor: theme.primary }]}>
        <Text style={[styles.summaryEyebrow, { color: theme.onPrimary }]}>DECEMBER  ·  EARNINGS</Text>
        <Text style={[styles.total, { color: theme.onPrimary }]}>{formatLkr(summary.total)}</Text>
        <Text style={[styles.summaryDetail, { color: theme.onPrimary }]}>
          {summary.jobCount} completed jobs  ·  {summary.averageRating?.toFixed(1) || '—'} average rating
        </Text>
        <Text style={[styles.reviewCount, { color: theme.onPrimary }]}>
          {summary.ratingCount} customer ratings
        </Text>
      </Surface>

      <Text style={[styles.sectionTitle, { color: theme.text }]}>Earnings by day</Text>
      {dailyEarnings.length ? (
        <Surface style={styles.chartCard}>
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
        </Surface>
      ) : (
        <Surface style={styles.emptyState}>
          <Text style={[styles.jobTitle, { color: theme.text }]}>No December earnings yet</Text>
          <Text style={[styles.jobMeta, { color: theme.textMuted }]}>
            Earnings from completed work will appear here.
          </Text>
        </Surface>
      )}

      <View style={styles.completedHeading}>
        <Text style={[styles.sectionTitle, styles.headingTitle, { color: theme.text }]}>
          Completed work
        </Text>
        <Text style={[styles.count, { color: theme.textMuted }]}>
          {showAllJobs ? sampleCompletedJobs.length : Math.min(2, sampleCompletedJobs.length)} of {summary.jobCount}
        </Text>
      </View>
      <View style={styles.jobList}>
        {visibleJobs.map((job) => (
          <Surface key={job.id} style={styles.jobCard}>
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
          <Surface style={styles.emptyState}>
            <Text style={[styles.jobTitle, { color: theme.text }]}>No completed jobs yet</Text>
            <Text style={[styles.jobMeta, { color: theme.textMuted }]}>
              Completed work will appear here after it is confirmed.
            </Text>
          </Surface>
        ) : null}
      </View>

      {sampleCompletedJobs.length > 2 ? (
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
    minHeight: 36,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  jobExpanded: {
    gap: 6,
    paddingTop: 9,
    borderTopWidth: 1,
  },
  emptyState: {
    gap: 5,
  },
  toggle: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleText: {
    fontSize: 13,
    fontWeight: '700',
  },
  emptyRating: {
    marginTop: 14,
  },
  actions: {
    marginTop: 14,
  },
});
