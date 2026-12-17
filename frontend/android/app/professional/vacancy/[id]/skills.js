import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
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
import { compareSkills } from '../../../../src/features/professional/career.js';

function SkillGroup({ title, skills, matchedIds, theme }) {
  return (
    <View style={styles.group}>
      <Text style={[styles.groupTitle, { color: theme.text }]}>{title}</Text>
      {skills.map((skill) => {
        const matched = matchedIds.has(skill.id);
        return (
          <Surface key={skill.id} style={styles.skillRow}>
            <View style={[
              styles.statusIcon,
              { backgroundColor: matched ? theme.successSurface : theme.warningSurface },
            ]}>
              <Text style={[styles.statusIconText, { color: matched ? theme.success : theme.warning }]}>
                {matched ? 'OK' : '+'}
              </Text>
            </View>
            <View style={styles.skillCopy}>
              <Text style={[styles.skillName, { color: theme.text }]}>{skill.name}</Text>
              <Text style={[styles.skillStatus, { color: theme.textMuted }]}>
                {matched ? 'Recorded in your profile' : 'No record in your profile'}
              </Text>
            </View>
          </Surface>
        );
      })}
      {skills.length === 0 ? (
        <Text style={[styles.emptyGroup, { color: theme.textMuted }]}>
          No {title.toLowerCase()} skills specified for this vacancy.
        </Text>
      ) : null}
    </View>
  );
}

export default function ProfessionalSkillComparisonScreen() {
  const theme = useProfessionalTheme();
  const { id, recommendationState } = useLocalSearchParams();
  const {
    isAuthenticated,
    profile,
    vacancies,
    recommendationsAvailable: contextRecommendationsAvailable,
    vacancyComparisons,
    refreshVacancyDetail,
  } = useProfessionalProfile();

  const vacancyId = typeof id === 'string' ? id : '';
  const vacancy = vacancyId
    ? vacancies.find((item) => item.id === vacancyId)
    : undefined;
  const [loading, setLoading] = useState(() => Boolean(isAuthenticated && vacancyId && !vacancyComparisons[vacancyId]));
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    if (!isAuthenticated || !vacancyId) {
      return undefined;
    }

    const controller = new AbortController();
    refreshVacancyDetail(vacancyId, { signal: controller.signal })
      .then(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      })
      .catch((error) => {
        if (error?.name !== 'AbortError') {
          setLoadError(error?.message || 'Unable to load skill comparison.');
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [isAuthenticated, refreshVacancyDetail, vacancyId]);

  const recommendationsAvailable = isAuthenticated
    ? contextRecommendationsAvailable
    : recommendationState !== 'unavailable';

  const comparison = isAuthenticated && vacancyComparisons[vacancyId]
    ? vacancyComparisons[vacancyId]
    : (vacancy
      ? compareSkills(profile.skillIds, vacancy.requiredSkills, vacancy.preferredSkills)
      : { dataStatus: 'INSUFFICIENT_DATA' });

  const requiredMatched = new Set(
    comparison.dataStatus === 'AVAILABLE'
      ? comparison.required.matched.map((skill) => skill.id)
      : [],
  );
  const preferredMatched = new Set(
    comparison.dataStatus === 'AVAILABLE'
      ? comparison.preferred.matched.map((skill) => skill.id)
      : [],
  );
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
      <ScreenTitle title="Your skill comparison" />

      {loading && !vacancyComparisons[vacancyId] ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator color={theme.primary} size="small" />
          <Text style={[styles.body, { color: theme.textMuted }]}>Comparing canonical skills...</Text>
        </View>
      ) : !vacancy ? (
        <Surface style={styles.stateCard}>
          <Text style={[styles.body, { color: theme.textMuted }]}>
            {loadError || 'This vacancy is not available.'}
          </Text>
          <ActionButton href="/professional/career" secondary>Browse vacancies</ActionButton>
        </Surface>
      ) : !recommendationsAvailable ? (
        <Surface style={[styles.stateCard, { backgroundColor: theme.surfaceMuted }]}>
          <Text style={[styles.stateTitle, { color: theme.warning }]}>Recommendation service unavailable</Text>
          <Text style={[styles.body, { color: theme.textMuted }]}>
            Skill comparison can’t be loaded right now. Vacancy browsing remains available.
          </Text>
        </Surface>
      ) : comparison.dataStatus !== 'AVAILABLE' ? (
        <Surface style={[styles.stateCard, { backgroundColor: theme.surfaceMuted }]}>
          <Text style={[styles.stateTitle, { color: theme.warning }]}>Insufficient skill data</Text>
          <Text style={[styles.body, { color: theme.textMuted }]}>
            The profile or vacancy skill list is incomplete. No matches or gaps are inferred.
          </Text>
        </Surface>
      ) : (
        <>
          <PreviewNotice>
            {isAuthenticated
              ? 'Skill comparison calculated from your saved canonical profile skills.'
              : 'Sample comparison using canonical demo skill IDs. Only the recommendation service can calculate live match results.'}
          </PreviewNotice>
          {loadError ? (
            <FeedbackMessage message={loadError} tone="danger" style={styles.inlineFeedback} />
          ) : null}
          <Text style={[styles.vacancyTitle, { color: theme.text }]}>{vacancy.title}</Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            {isAuthenticated
              ? 'Based on skills recorded in your Skillora profile.'
              : 'Based on skills recorded in the sample profile.'}
          </Text>
          <SkillGroup
            title="Required"
            skills={[...comparison.required.matched, ...comparison.required.missing]}
            matchedIds={requiredMatched}
            theme={theme}
          />
          <SkillGroup
            title="Preferred"
            skills={[...comparison.preferred.matched, ...comparison.preferred.missing]}
            matchedIds={preferredMatched}
            theme={theme}
          />
          <View style={styles.actions}>
            <Link
              href={{ pathname: '/professional/vacancy/[id]/training', params: routeParams }}
              asChild
            >
              <Pressable accessibilityRole="button" style={[styles.trainingButton, { backgroundColor: theme.primary }]}>
                <Text style={[styles.trainingButtonText, { color: theme.onPrimary }]}>
                  Explore training
                </Text>
              </Pressable>
            </Link>
            <ActionButton href="/professional/skills-portfolio" secondary>Update skills</ActionButton>
          </View>
        </>
      )}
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
  inlineFeedback: {
    marginTop: 10,
  },
  body: {
    fontSize: 13,
    lineHeight: 20,
  },
  stateCard: {
    gap: 7,
    marginTop: 16,
  },
  stateTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  vacancyTitle: {
    marginTop: 22,
    fontSize: 22,
    fontWeight: '800',
  },
  subtitle: {
    marginTop: 7,
    fontSize: 13,
    lineHeight: 20,
  },
  group: {
    gap: 8,
    marginTop: 24,
  },
  groupTitle: {
    marginBottom: 4,
    fontSize: 15,
    fontWeight: '800',
  },
  skillRow: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 9,
    paddingHorizontal: 11,
  },
  statusIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  statusIconText: {
    fontSize: 11,
    fontWeight: '800',
  },
  skillCopy: {
    flex: 1,
    gap: 4,
  },
  skillName: {
    fontSize: 13,
    fontWeight: '700',
  },
  skillStatus: {
    fontSize: 11,
  },
  emptyGroup: {
    fontSize: 12,
  },
  actions: {
    gap: 10,
    marginTop: 24,
  },
  trainingButton: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  trainingButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
