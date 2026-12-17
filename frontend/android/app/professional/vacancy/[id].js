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
} from '../../../src/features/professional/components.js';
import { useProfessionalProfile } from '../../../src/features/professional/ProfessionalContext.js';
import { compareSkills } from '../../../src/features/professional/career.js';

export default function ProfessionalVacancyDetailsScreen() {
  const theme = useProfessionalTheme();
  const { id, recommendationState } = useLocalSearchParams();
  const {
    isAuthenticated,
    applications,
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
  const [loading, setLoading] = useState(() => Boolean(isAuthenticated && vacancyId && !vacancy));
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
          setLoadError(error?.message || 'Unable to load vacancy details.');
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

  const routeParams = {
    id: vacancy?.id || '',
    recommendationState: recommendationsAvailable ? 'available' : 'unavailable',
  };
  const application = applications.find((item) => item.vacancyId === vacancy?.id);

  return (
    <Screen>
      <Link
        href={{ pathname: '/professional/career', params: { recommendationState: routeParams.recommendationState } }}
        asChild
      >
        <Pressable accessibilityRole="button" style={styles.back}>
          <Text style={[styles.backText, { color: theme.primary }]}>‹  Career</Text>
        </Pressable>
      </Link>
      {loading && !vacancy ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator color={theme.primary} size="small" />
          <Text style={[styles.description, { color: theme.textMuted }]}>Loading vacancy...</Text>
        </View>
      ) : !vacancy ? (
        <>
          <ScreenTitle title="Role not found" />
          <Surface>
            <Text style={[styles.description, { color: theme.textMuted }]}>
              {loadError || 'This opportunity is not available.'}
            </Text>
          </Surface>
        </>
      ) : (
        <>
          <PreviewNotice>
            {isAuthenticated
              ? 'Live vacancy details from a verified employer.'
              : 'Illustrative vacancy only. Employer verification and opportunity eligibility have not been checked by a service.'}
          </PreviewNotice>

          {loadError ? (
            <FeedbackMessage message={loadError} tone="danger" style={styles.inlineFeedback} />
          ) : null}

          <Surface style={[styles.hero, { backgroundColor: theme.primary, borderColor: theme.primary }]}>
            <Text style={[styles.eyebrow, { color: theme.onPrimary }]}>
              {vacancy.company.toUpperCase()}  ·  {vacancy.verifiedCompany ? 'VERIFIED EMPLOYER' : 'EMPLOYER'}
            </Text>
            <Text style={[styles.title, { color: theme.onPrimary }]}>{vacancy.title}</Text>
            <Text style={[styles.heroDetail, { color: theme.onPrimary }]}>
              {vacancy.location}  ·  {vacancy.employmentType}  ·  {vacancy.workplace}
            </Text>
            {recommendationsAvailable && comparison.dataStatus === 'AVAILABLE' ? (
              <Link
                href={{ pathname: '/professional/vacancy/[id]/skills', params: routeParams }}
                asChild
              >
                <Pressable accessibilityRole="button" style={styles.heroLink}>
                  <Text style={[styles.heroLinkText, { color: theme.onPrimary }]}>Compare my skills  ›</Text>
                </Pressable>
              </Link>
            ) : null}
          </Surface>

          <Text style={[styles.sectionTitle, { color: theme.text }]}>What you’ll do</Text>
          <Text style={[styles.description, { color: theme.textMuted }]}>{vacancy.summary}</Text>

          <View style={styles.facts}>
            <View style={styles.factRow}>
              <Text style={[styles.factLabel, { color: theme.textMuted }]}>Qualification</Text>
              <Text style={[styles.factValue, { color: theme.text }]}>{vacancy.qualification}</Text>
            </View>
            <View style={styles.factRow}>
              <Text style={[styles.factLabel, { color: theme.textMuted }]}>Experience</Text>
              <Text style={[styles.factValue, { color: theme.text }]}>{vacancy.experience}</Text>
            </View>
            <View style={styles.factRow}>
              <Text style={[styles.factLabel, { color: theme.textMuted }]}>Applications close</Text>
              <Text style={[styles.factValue, { color: theme.text }]}>{vacancy.closingDate}</Text>
            </View>
          </View>

          {recommendationsAvailable ? (
            comparison.dataStatus === 'AVAILABLE' ? (
              <Link
                href={{ pathname: '/professional/vacancy/[id]/skills', params: routeParams }}
                asChild
              >
                <Pressable accessibilityRole="button" style={styles.skillLink}>
                  <Surface style={styles.skillCard}>
                    <Text style={[styles.sectionTitle, styles.skillTitle, { color: theme.text }]}>
                      Your skill comparison
                    </Text>
                    <Text style={[styles.skillSummary, { color: theme.textMuted }]}>
                      {comparison.required.matched.length} required matches
                      {'  ·  '}
                      {comparison.required.missing.length} required gaps
                    </Text>
                  </Surface>
                </Pressable>
              </Link>
            ) : (
              <Surface style={[styles.stateCard, { backgroundColor: theme.surfaceMuted }]}>
                <Text style={[styles.stateTitle, { color: theme.warning }]}>
                  Skill comparison needs more data
                </Text>
                <Text style={[styles.description, { color: theme.textMuted }]}>
                  Vacancy skill requirements or canonical profile skills are incomplete. No skill gaps are inferred.
                </Text>
              </Surface>
            )
          ) : (
            <Surface style={[styles.stateCard, { backgroundColor: theme.surfaceMuted }]}>
              <Text style={[styles.stateTitle, { color: theme.warning }]}>
                Recommendation service unavailable
              </Text>
              <Text style={[styles.description, { color: theme.textMuted }]}>
                Vacancy details remain available without a match result.
              </Text>
            </Surface>
          )}

          <View style={styles.trainingAction}>
            <Link
              href={{ pathname: '/professional/vacancy/[id]/training', params: routeParams }}
              asChild
            >
              <Pressable accessibilityRole="button" style={styles.trainingButton}>
                <Text style={[styles.trainingButtonText, { color: theme.primary }]}>
                  Explore training resources
                </Text>
              </Pressable>
            </Link>
          </View>
          <View style={styles.applicationAction}>
            {application ? (
              <ActionButton
                href={{ pathname: '/professional/vacancy/[id]/apply', params: { id: vacancy.id } }}
                secondary
              >
                {application.status === 'PREVIEW_NOT_SUBMITTED'
                  ? 'Application preview saved · not submitted'
                  : `Application ${application.status.toLowerCase()} · View`}
              </ActionButton>
            ) : vacancy.mandatoryQualificationStatus === 'MEETS' ? (
              <ActionButton
                href={{ pathname: '/professional/vacancy/[id]/apply', params: { id: vacancy.id } }}
              >
                {isAuthenticated ? 'Apply for this role' : 'Apply · preview only'}
              </ActionButton>
            ) : (
              <Surface style={[styles.stateCard, { backgroundColor: theme.surfaceMuted }]}>
                <Text style={[styles.stateTitle, { color: theme.warning }]}>
                  Eligibility is not confirmed
                </Text>
                <Text style={[styles.description, { color: theme.textMuted }]}>
                  Mandatory qualifications could not be confirmed for this vacancy, so an application cannot be started.
                </Text>
              </Surface>
            )}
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
  hero: {
    gap: 10,
    marginTop: 16,
    padding: 20,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  title: {
    fontSize: 23,
    fontWeight: '800',
  },
  heroDetail: {
    fontSize: 13,
  },
  heroLink: {
    minHeight: 44,
    justifyContent: 'center',
    marginTop: 4,
  },
  heroLinkText: {
    fontSize: 13,
    fontWeight: '700',
  },
  sectionTitle: {
    marginTop: 22,
    marginBottom: 10,
    fontSize: 16,
    fontWeight: '800',
  },
  description: {
    fontSize: 13,
    lineHeight: 21,
  },
  facts: {
    gap: 13,
    marginTop: 20,
  },
  factRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  factLabel: {
    fontSize: 12,
  },
  factValue: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'right',
  },
  skillLink: {
    marginTop: 18,
  },
  skillCard: {
    gap: 0,
    paddingVertical: 13,
  },
  skillTitle: {
    marginTop: 0,
    marginBottom: 6,
    fontSize: 14,
  },
  skillSummary: {
    fontSize: 12,
  },
  stateCard: {
    gap: 7,
    marginTop: 18,
  },
  stateTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  trainingAction: {
    marginTop: 10,
  },
  applicationAction: {
    marginTop: 8,
    marginBottom: 20,
  },
  trainingButton: {
    minHeight: 48,
    justifyContent: 'center',
  },
  trainingButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
