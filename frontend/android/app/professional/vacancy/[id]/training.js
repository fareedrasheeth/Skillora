import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';
import {
  ActionButton,
  FeedbackMessage,
  PreviewNotice,
  Screen,
  ScreenTitle,
  Surface,
  useProfessionalTheme,
} from '../../../../src/features/professional/components.js';
import { useProfessionalProfile } from '../../../../src/features/professional/ProfessionalContext.js';
import {
  compareSkills,
  getMatchingTrainingResources,
  isSafeHttpUrl,
} from '../../../../src/features/professional/career.js';

export default function ProfessionalTrainingScreen() {
  const theme = useProfessionalTheme();
  const { id, recommendationState } = useLocalSearchParams();
  const {
    isAuthenticated,
    profile,
    vacancies,
    recommendationsAvailable: contextRecommendationsAvailable,
    vacancyComparisons,
    trainingByVacancy,
    trainingCatalogue,
    refreshVacancyDetail,
    refreshVacancyTraining,
  } = useProfessionalProfile();

  const vacancyId = typeof id === 'string' ? id : '';
  const vacancy = vacancyId
    ? vacancies.find((item) => item.id === vacancyId)
    : undefined;
  const [loading, setLoading] = useState(() => Boolean(isAuthenticated && vacancyId && !trainingByVacancy[vacancyId]));
  const [loadError, setLoadError] = useState('');
  const [linkErrorId, setLinkErrorId] = useState('');

  useEffect(() => {
    if (!isAuthenticated || !vacancyId) {
      return undefined;
    }

    const controller = new AbortController();
    Promise.all([
      refreshVacancyDetail(vacancyId, { signal: controller.signal }),
      refreshVacancyTraining(vacancyId, { signal: controller.signal }),
    ])
      .then(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      })
      .catch((error) => {
        if (error?.name !== 'AbortError') {
          setLoadError(error?.message || 'Unable to load training recommendations.');
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [isAuthenticated, refreshVacancyDetail, refreshVacancyTraining, vacancyId]);

  const liveTraining = trainingByVacancy[vacancyId];
  const recommendationsAvailable = isAuthenticated
    ? (liveTraining ? !liveTraining.unavailable : contextRecommendationsAvailable)
    : recommendationState !== 'unavailable';

  const comparison = isAuthenticated && vacancyComparisons[vacancyId]
    ? vacancyComparisons[vacancyId]
    : (vacancy
      ? compareSkills(profile.skillIds, vacancy.requiredSkills, vacancy.preferredSkills)
      : { dataStatus: 'INSUFFICIENT_DATA' });

  const resources = isAuthenticated && liveTraining && !liveTraining.unavailable
    ? liveTraining.resources
    : (recommendationsAvailable && comparison.dataStatus === 'AVAILABLE'
      ? getMatchingTrainingResources(trainingCatalogue, comparison)
      : []);

  const hasSkillGaps = comparison.dataStatus === 'AVAILABLE'
    && comparison.required.missing.length + comparison.preferred.missing.length > 0;
  const routeParams = {
    id: vacancy?.id || '',
    recommendationState: recommendationsAvailable ? 'available' : 'unavailable',
  };

  async function openCourseUrl(resource) {
    setLinkErrorId('');
    if (!isSafeHttpUrl(resource.url)) {
      setLinkErrorId(resource.id);
      return;
    }
    try {
      await Linking.openURL(resource.url);
    } catch {
      setLinkErrorId(resource.id);
    }
  }

  return (
    <Screen>
      {vacancy ? (
        <Link
          href={{ pathname: '/professional/vacancy/[id]', params: routeParams }}
          asChild
        >
          <Pressable accessibilityRole="button" style={styles.back}>
            <Text style={[styles.backText, { color: theme.primary }]}>‹  {vacancy.title}</Text>
          </Pressable>
        </Link>
      ) : null}
      <ScreenTitle
        title="Training"
        subtitle={vacancy ? `Resources for ${vacancy.title}` : 'Explore training resources.'}
      />

      {loading && !liveTraining ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator color={theme.primary} size="small" />
          <Text style={[styles.detail, { color: theme.textMuted }]}>Loading training recommendations...</Text>
        </View>
      ) : !vacancy ? (
        <Surface style={styles.stateCard}>
          <Text style={[styles.detail, { color: theme.textMuted }]}>
            {loadError || 'This vacancy is not available.'}
          </Text>
          <ActionButton href="/professional/career" secondary>Browse vacancies</ActionButton>
        </Surface>
      ) : !recommendationsAvailable ? (
        <Surface style={[styles.stateCard, { backgroundColor: theme.surfaceMuted }]}>
          <Text style={[styles.stateTitle, { color: theme.warning }]}>Recommendations unavailable</Text>
          <Text style={[styles.detail, { color: theme.textMuted }]}>
            Training suggestions can’t be loaded. You can still browse vacancies.
          </Text>
        </Surface>
      ) : comparison.dataStatus !== 'AVAILABLE' && !(isAuthenticated && liveTraining?.resources?.length) ? (
        <Surface style={[styles.stateCard, { backgroundColor: theme.surfaceMuted }]}>
          <Text style={[styles.stateTitle, { color: theme.warning }]}>Insufficient data for training suggestions</Text>
          <Text style={[styles.detail, { color: theme.textMuted }]}>
            Skill gaps are not available, so no course suggestions are inferred.
          </Text>
        </Surface>
      ) : !hasSkillGaps && !(isAuthenticated && liveTraining?.resources?.length) ? (
        <Surface style={[styles.stateCard, { backgroundColor: theme.surfaceMuted }]}>
          <Text style={[styles.stateTitle, { color: theme.success }]}>No skill gaps identified</Text>
          <Text style={[styles.detail, { color: theme.textMuted }]}>
            Your recorded skills cover the listed requirements and preferences. There are no matching training suggestions for this vacancy.
          </Text>
        </Surface>
      ) : (
        <>
          <PreviewNotice>
            {isAuthenticated
              ? 'Reviewed training catalogue resources matched to your missing vacancy skills.'
              : 'Sample catalogue preview. No resource URL has been reviewed or configured for this demo.'}
          </PreviewNotice>
          {loadError ? (
            <FeedbackMessage message={loadError} tone="danger" style={styles.inlineFeedback} />
          ) : null}
          <Text style={[styles.topic, { color: theme.text }]}>Recommended for your skill gaps</Text>
          <Text style={[styles.detail, { color: theme.textMuted }]}>
            Based on missing required and preferred skills for {vacancy.title}.
          </Text>
          <View style={styles.resources}>
            {resources.map((resource) => (
              <Surface key={resource.id} style={styles.resourceCard}>
                <View style={styles.resourceTop}>
                  <Text style={[styles.provider, { color: theme.textMuted }]}>{resource.provider}</Text>
                  <View style={[styles.badge, { backgroundColor: theme.surfaceMuted }]}>
                    <Text style={[styles.badgeText, { color: theme.success }]}>{resource.costCategory}</Text>
                  </View>
                </View>
                <Text style={[styles.resourceTitle, { color: theme.text }]}>{resource.title}</Text>
                <Text style={[styles.detail, { color: theme.textMuted }]}>
                  {resource.language}  ·  Reviewed {resource.lastReviewedDate}
                </Text>
                {resource.reason ? (
                  <Text style={[styles.detail, { color: theme.textMuted }]}>{resource.reason}</Text>
                ) : null}
                {resource.url ? (
                  <View style={styles.courseAction}>
                    <ActionButton onPress={() => openCourseUrl(resource)} secondary>
                      Open course
                    </ActionButton>
                    {linkErrorId === resource.id ? (
                      <Text selectable style={[styles.linkUnavailable, { color: theme.danger }]}>
                        Couldn’t open the link. Copy it to your browser: {resource.url}
                      </Text>
                    ) : null}
                  </View>
                ) : (
                  <Text style={[styles.linkUnavailable, { color: theme.textMuted }]}>
                    Course link unavailable in this sample
                  </Text>
                )}
              </Surface>
            ))}
            {resources.length === 0 ? (
              <Surface style={styles.stateCard}>
                <Text style={[styles.stateTitle, { color: theme.text }]}>No training results</Text>
                <Text style={[styles.detail, { color: theme.textMuted }]}>
                  There are no matching resources for this vacancy’s known skill gaps.
                </Text>
              </Surface>
            ) : null}
          </View>
          <Surface style={[styles.profileHint, { backgroundColor: theme.surfaceMuted }]}>
            <Text style={[styles.stateTitle, { color: theme.primary }]}>Add your experience</Text>
            <Text style={[styles.detail, { color: theme.text }]}>
              Once you have evidence for a skill, update your profile to refresh the comparison.
            </Text>
          </Surface>
          <View style={styles.actions}>
            <ActionButton href="/professional/skills-portfolio">Update skills</ActionButton>
            <ActionButton
              href={{ pathname: '/professional/vacancy/[id]/skills', params: routeParams }}
              secondary
            >
              Back to skill comparison
            </ActionButton>
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: {
    minHeight: 44,
    alignSelf: 'flex-start',
    justifyContent: 'center',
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
  inlineFeedback: {
    marginTop: 10,
  },
  stateCard: {
    gap: 7,
    marginTop: 16,
  },
  stateTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  topic: {
    marginTop: 18,
    fontSize: 19,
    fontWeight: '800',
  },
  detail: {
    fontSize: 12,
    lineHeight: 19,
  },
  resources: {
    gap: 12,
    marginTop: 24,
  },
  resourceCard: {
    gap: 11,
    padding: 16,
  },
  resourceTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  provider: {
    flex: 1,
    fontSize: 11,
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
  resourceTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  courseAction: {
    gap: 6,
    marginTop: 2,
  },
  linkUnavailable: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: '600',
  },
  profileHint: {
    gap: 7,
    marginTop: 18,
  },
  actions: {
    gap: 10,
    marginTop: 18,
  },
});
