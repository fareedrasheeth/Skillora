import { useMemo, useState } from 'react';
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
import {
  compareSkills,
  getMatchedVacancies,
  sampleVacancies,
} from '../../src/features/professional/career.js';

const filters = [
  { id: 'for-you', label: 'For you' },
  { id: 'all', label: 'All vacancies' },
];

export default function ProfessionalCareerScreen() {
  const theme = useProfessionalTheme();
  const { profile } = useProfessionalProfile();
  const [filter, setFilter] = useState('for-you');
  const [recommendationsAvailable, setRecommendationsAvailable] = useState(true);
  const activeVacancies = sampleVacancies;
  const matchedVacancies = getMatchedVacancies(activeVacancies, profile.skillIds);
  const visibleVacancies = filter === 'for-you' && recommendationsAvailable
    ? matchedVacancies
    : activeVacancies;
  const roleComparisons = useMemo(() => new Map(
    activeVacancies.map((vacancy) => [
      vacancy.id,
      compareSkills(profile.skillIds, vacancy.requiredSkills, vacancy.preferredSkills),
    ]),
  ), [activeVacancies, profile.skillIds]);

  return (
    <Screen footer={<ProfessionalTabs active="career" />}>
      <ScreenTitle title="Career" subtitle="Explore opportunities that fit your experience." />
      <PreviewNotice>
        Preview data only. Vacancy and match details are illustrative, not live opportunities or recommendations.
      </PreviewNotice>

      <View style={[styles.filters, { backgroundColor: theme.surfaceMuted }]}>
        {filters.map((item) => {
          const selected = filter === item.id;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => setFilter(item.id)}
              style={[styles.filter, selected && { backgroundColor: theme.surface }]}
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

      {!recommendationsAvailable ? (
        <Surface style={[styles.stateCard, { backgroundColor: theme.surfaceMuted }]}>
          <Text style={[styles.stateTitle, { color: theme.warning }]}>
            Recommendations unavailable
          </Text>
          <Text style={[styles.stateDetail, { color: theme.textMuted }]}>
            You can still browse all open vacancies and view their details.
          </Text>
        </Surface>
      ) : null}

      <View style={styles.sectionHeading}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          {filter === 'for-you' && recommendationsAvailable ? 'Fits your profile' : 'Open vacancies'}
        </Text>
        <Text style={[styles.count, { color: theme.textMuted }]}>
          {visibleVacancies.length} sample
        </Text>
      </View>

      <View style={styles.vacancies}>
        {visibleVacancies.map((vacancy) => {
          const comparison = roleComparisons.get(vacancy.id);
          const isFeatured = vacancy.id === 'VAC-204'
            && filter === 'for-you'
            && recommendationsAvailable;
          return (
            <Link
              key={vacancy.id}
              href={{
                pathname: '/professional/vacancy/[id]',
                params: {
                  id: vacancy.id,
                  recommendationState: recommendationsAvailable ? 'available' : 'unavailable',
                },
              }}
              asChild
            >
              <Pressable accessibilityRole="button">
                <Surface style={[
                  styles.vacancyCard,
                  isFeatured && { backgroundColor: theme.surfaceMuted, borderColor: theme.surfaceMuted },
                ]}>
                  <View style={styles.cardTop}>
                    <View style={[styles.companyIcon, { backgroundColor: theme.surface }]}>
                      <Text style={[styles.companyInitial, { color: theme.primary }]}>S</Text>
                    </View>
                    <View style={styles.typeBadge}>
                      <Text style={[styles.typeText, { color: theme.success }]}>
                        {vacancy.employmentType}
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.vacancyTitle, { color: theme.text }]}>{vacancy.title}</Text>
                  <Text style={[styles.companyLine, { color: theme.textMuted }]}>
                    {vacancy.company}  ·  {vacancy.location}
                  </Text>
                  {recommendationsAvailable ? (
                    comparison.dataStatus === 'AVAILABLE' ? (
                      <Text style={[styles.matchLine, { color: theme.primary }]}>
                        {comparison.required.matched.length} required skills match
                        {comparison.required.missing.length
                          ? ` · ${comparison.required.missing.length} gap`
                          : ''}
                      </Text>
                    ) : (
                      <Text style={[styles.matchLine, { color: theme.warning }]}>
                        Skill match data is incomplete
                      </Text>
                    )
                  ) : (
                    <Text style={[styles.matchLine, { color: theme.textMuted }]}>
                      Match details unavailable
                    </Text>
                  )}
                  <Text style={[styles.cardLink, { color: theme.primary }]}>View role details  ›</Text>
                </Surface>
              </Pressable>
            </Link>
          );
        })}

        {visibleVacancies.length === 0 ? (
          <Surface style={styles.stateCard}>
            <Text style={[styles.stateTitle, { color: theme.text }]}>
              {activeVacancies.length === 0
                ? 'No sample vacancies'
                : 'No matches for your recorded skills'}
            </Text>
            <Text style={[styles.stateDetail, { color: theme.textMuted }]}>
              {activeVacancies.length === 0
                ? 'Check all vacancies or try again later.'
                : 'Browse all open vacancies, or add supported skills to your profile for a new comparison.'}
            </Text>
            {activeVacancies.length > 0 && filter === 'for-you' ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => setFilter('all')}
                style={styles.browseAll}
              >
                <Text style={[styles.cardLink, { color: theme.primary }]}>Browse all vacancies</Text>
              </Pressable>
            ) : null}
          </Surface>
        ) : null}
      </View>

      {recommendationsAvailable ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setRecommendationsAvailable(false);
            setFilter('for-you');
          }}
          style={styles.previewToggle}
        >
          <Text style={[styles.previewToggleText, { color: theme.textMuted }]}>
            Preview recommendation outage
          </Text>
        </Pressable>
      ) : (
        <Pressable
          accessibilityRole="button"
          onPress={() => setRecommendationsAvailable(true)}
          style={styles.previewToggle}
        >
          <Text style={[styles.previewToggleText, { color: theme.primary }]}>
            Restore recommendation preview
          </Text>
        </Pressable>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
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
  stateCard: {
    gap: 6,
    marginTop: 14,
  },
  stateTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  stateDetail: {
    fontSize: 12,
    lineHeight: 18,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 24,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  count: {
    fontSize: 11,
  },
  vacancies: {
    gap: 11,
  },
  vacancyCard: {
    gap: 9,
    padding: 16,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  companyIcon: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  companyInitial: {
    fontSize: 16,
    fontWeight: '800',
  },
  typeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#D9F5EC',
    borderRadius: 9,
  },
  typeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  vacancyTitle: {
    marginTop: 5,
    fontSize: 18,
    fontWeight: '800',
  },
  companyLine: {
    fontSize: 12,
  },
  matchLine: {
    marginTop: 3,
    fontSize: 12,
    fontWeight: '700',
  },
  cardLink: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: '800',
  },
  previewToggle: {
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  previewToggleText: {
    fontSize: 11,
    fontWeight: '600',
  },
  browseAll: {
    minHeight: 40,
    alignSelf: 'flex-start',
    justifyContent: 'center',
  },
});
