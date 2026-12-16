import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';
import {
  ActionButton,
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
  sampleTrainingResources,
  sampleVacancies,
} from '../../../../src/features/professional/career.js';

export default function ProfessionalTrainingScreen() {
  const theme = useProfessionalTheme();
  const { id, recommendationState } = useLocalSearchParams();
  const { profile } = useProfessionalProfile();
  const vacancy = typeof id === 'string'
    ? sampleVacancies.find((item) => item.id === id)
    : undefined;
  const recommendationsAvailable = recommendationState !== 'unavailable';
  const comparison = vacancy
    ? compareSkills(profile.skillIds, vacancy.requiredSkills, vacancy.preferredSkills)
    : { dataStatus: 'INSUFFICIENT_DATA' };
  const resources = recommendationsAvailable && comparison.dataStatus === 'AVAILABLE'
    ? getMatchingTrainingResources(sampleTrainingResources, comparison)
    : [];
  const hasSkillGaps = comparison.dataStatus === 'AVAILABLE'
    && comparison.required.missing.length + comparison.preferred.missing.length > 0;
  const routeParams = {
    id: vacancy?.id || '',
    recommendationState: recommendationsAvailable ? 'available' : 'unavailable',
  };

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

      {!vacancy ? (
        <Surface style={styles.stateCard}>
          <Text style={[styles.detail, { color: theme.textMuted }]}>This vacancy is not available.</Text>
          <ActionButton href="/professional/career" secondary>Browse vacancies</ActionButton>
        </Surface>
      ) : !recommendationsAvailable ? (
        <Surface style={[styles.stateCard, { backgroundColor: theme.surfaceMuted }]}>
          <Text style={[styles.stateTitle, { color: theme.warning }]}>Recommendations unavailable</Text>
          <Text style={[styles.detail, { color: theme.textMuted }]}>
            Training suggestions can’t be loaded. You can still browse vacancies.
          </Text>
        </Surface>
      ) : comparison.dataStatus !== 'AVAILABLE' ? (
        <Surface style={[styles.stateCard, { backgroundColor: theme.surfaceMuted }]}>
          <Text style={[styles.stateTitle, { color: theme.warning }]}>Insufficient data for training suggestions</Text>
          <Text style={[styles.detail, { color: theme.textMuted }]}>
            Skill gaps are not available, so no course suggestions are inferred.
          </Text>
        </Surface>
      ) : !hasSkillGaps ? (
        <Surface style={[styles.stateCard, { backgroundColor: theme.surfaceMuted }]}>
          <Text style={[styles.stateTitle, { color: theme.success }]}>No skill gaps identified</Text>
          <Text style={[styles.detail, { color: theme.textMuted }]}>
            Your recorded skills cover the listed requirements and preferences. There are no matching training suggestions for this vacancy.
          </Text>
        </Surface>
      ) : (
        <>
          <PreviewNotice>
            Sample catalogue preview. No resource URL has been reviewed or configured for this demo.
          </PreviewNotice>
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
                <Text style={[styles.detail, { color: theme.textMuted }]}>{resource.reason}</Text>
                <Text style={[styles.linkUnavailable, { color: theme.textMuted }]}>
                  Course link unavailable in this sample
                </Text>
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
