import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CloudOff, Inbox, SlidersHorizontal } from 'lucide-react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import {
  CustomerButton,
  CustomerHeaderBar,
  CustomerSearchBar,
  EmptyStateCard,
  ProfessionalSummaryCard,
  SegmentedControl,
  SkeletonCard,
} from '@/components/customer';
import SearchFiltersSheet from '@/features/customer/discovery/SearchFiltersSheet';
import SavedAddressesSheet from '@/features/customer/profile/SavedAddressesSheet';
import {
  findCategoryBySlugOrName,
  formatLkr,
} from '../../../../shared/src/customerDiscovery';
import { CUSTOMER_FEATURE_ROUTES } from '@/navigation/customerRoutes';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';
import { useCustomerDiscovery } from '@/hooks/useCustomerDiscovery';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

const AVAILABILITY_TABS = [
  { value: 'anytime', label: 'Top rated' },
  { value: 'today', label: 'Available today' },
];

/**
 * 03-ac-repair — results / AC repair
 * Handles loading skeleton (01-finding-nearby-help), REC-06 results,
 * REC-12 unavailable fallback (03-suggestions-unavailable), and genuine empty state (67-no-matches).
 */
export default function CustomerCategoryResultsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { activeAddress } = useCustomerAuth();
  const {
    filters,
    setFilters,
    searchProviders,
    recordViewedProfessional,
  } = useCustomerDiscovery();
  const { colors, typography, radii, spacing } = useCustomerTheme();

  const categoryParam = typeof params.category === 'string' ? params.category : 'all';
  const matchedCategory = findCategoryBySlugOrName(categoryParam);
  const initialArea =
    (typeof params.area === 'string' && params.area) ||
    activeAddress?.area ||
    filters.area ||
    'Nugegoda';
  const initialQuery = typeof params.q === 'string' ? params.q : '';
  const initialWhen =
    typeof params.when === 'string' ? params.when : 'anytime';
  const initialDate =
    typeof params.date === 'string' ? params.date : null;

  const [tradeSlug, setTradeSlug] = useState(categoryParam);
  const [area, setArea] = useState(initialArea);
  const [query, setQuery] = useState(
    initialQuery ||
      (matchedCategory ? `${matchedCategory.name} in ${initialArea}` : '')
  );
  const [when, setWhen] = useState(initialWhen);
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [recommendationsUnavailable, setRecommendationsUnavailable] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [addressOpen, setAddressOpen] = useState(false);

  const activeCategory = findCategoryBySlugOrName(tradeSlug);
  const screenTitle = activeCategory
    ? activeCategory.name
    : initialQuery || 'Professionals';

  const loadResults = useCallback(
    async ({
      nextSlug = tradeSlug,
      nextArea = area,
      nextWhen = when,
      nextDate = selectedDate,
      nextQuery = '',
    } = {}) => {
      setLoading(true);
      try {
        const res = await searchProviders({
          categorySlug: nextSlug,
          area: nextArea,
          when: nextWhen,
          selectedDate: nextDate,
          query: nextQuery,
        });
        setResults(res.items || []);
        setRecommendationsUnavailable(Boolean(res.recommendationsUnavailable));
      } finally {
        setLoading(false);
      }
    },
    [tradeSlug, area, when, selectedDate, searchProviders]
  );

  useEffect(() => {
    let active = true;
    const cleanQ =
      query && !query.toLowerCase().includes(' in ') ? query.trim() : '';

    searchProviders({
      categorySlug: tradeSlug,
      area,
      when,
      selectedDate,
      query: cleanQ,
    }).then((res) => {
      if (!active) {
        return;
      }
      setResults(res.items || []);
      setRecommendationsUnavailable(Boolean(res.recommendationsUnavailable));
      setLoading(false);
    });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tradeSlug, area, when, selectedDate]);

  function handleSearchSubmit() {
    const trimmed = query.trim();
    const matched = findCategoryBySlugOrName(trimmed);
    setLoading(true);
    if (matched) {
      setTradeSlug(matched.slug);
      return;
    }
    loadResults({ nextQuery: trimmed });
  }

  function handleApplyFilters(next) {
    setLoading(true);
    setFilters(next);
    const matched = findCategoryBySlugOrName(next.trade);
    setTradeSlug(matched ? matched.slug : 'all');
    setArea(next.area || area);
    setWhen(next.when || 'anytime');
    setSelectedDate(next.selectedDate || null);
    setQuery(
      matched
        ? `${matched.name} in ${next.area || area}`
        : next.trade || ''
    );
  }

  function handleClearTimeFilter() {
    setLoading(true);
    setWhen('anytime');
    setSelectedDate(null);
  }

  const countLabel =
    results.length === 1
      ? '1 verified professional'
      : `${results.length} verified professionals`;

  return (
    <CustomerScreenLayout
      scrollable
      refreshing={loading && results.length > 0}
      onRefresh={() => loadResults()}
    >
      <View
        style={{
          paddingTop: spacing.xs,
          paddingBottom: spacing.sectionLg,
          gap: spacing.lg,
        }}
      >
        <CustomerHeaderBar
          title={screenTitle}
          rightIcon={SlidersHorizontal}
          rightAccessibilityLabel="Open search filters"
          onRightPress={() => setFiltersOpen(true)}
        />

        <CustomerSearchBar
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={handleSearchSubmit}
          placeholder={`Search ${screenTitle.toLowerCase()} in ${area}`}
        />

        <SegmentedControl
          options={AVAILABILITY_TABS}
          value={when === 'today' ? 'today' : 'anytime'}
          onChange={(nextWhen) => {
            setLoading(true);
            setWhen(nextWhen);
            setSelectedDate(null);
          }}
        />

        {recommendationsUnavailable ? (
          <View
            style={[
              styles.noticeBanner,
              {
                backgroundColor: colors.tint,
                borderRadius: radii.surface,
                padding: spacing.lg,
                gap: spacing.md,
              },
            ]}
          >
            <CloudOff size={20} color={colors.accent} strokeWidth={1.85} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text
                style={[
                  typography.strong,
                  { color: colors.ink, includeFontPadding: false },
                ]}
              >
                Suggestions unavailable
              </Text>
              <Text
                style={[
                  typography.copy,
                  { color: colors.sub, includeFontPadding: false },
                ]}
              >
                Showing ordinary verified professionals in {area}.
              </Text>
            </View>
          </View>
        ) : null}

        {loading ? (
          <View style={{ gap: spacing.md }}>
            <Text
              style={[
                typography.title,
                { color: colors.ink, includeFontPadding: false },
              ]}
            >
              Finding nearby help
            </Text>
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <CustomerButton
              title="Cancel search"
              variant="secondary"
              onPress={() => router.back()}
            />
          </View>
        ) : results.length === 0 ? (
          <View style={{ gap: spacing.md, paddingTop: spacing.lg }}>
            <EmptyStateCard
              icon={Inbox}
              title={when === 'today' ? 'No matching times' : 'No matches'}
              description={`No ${screenTitle.toLowerCase()} professionals are ${
                when === 'today' ? 'free today ' : 'available '
              }in ${area}. Try a different date or search another area.`}
            />
            {when !== 'anytime' ? (
              <CustomerButton
                title="Clear time filter"
                onPress={handleClearTimeFilter}
              />
            ) : null}
            <CustomerButton
              title="Change area"
              variant="secondary"
              onPress={() => setAddressOpen(true)}
            />
          </View>
        ) : (
          <View style={{ gap: spacing.xs }}>
            <View style={{ gap: 2, paddingBottom: spacing.xs }}>
              <Text
                style={[
                  typography.title,
                  { color: colors.ink, includeFontPadding: false },
                ]}
              >
                {countLabel}
              </Text>
              <Text
                style={[
                  typography.copy,
                  { color: colors.sub, includeFontPadding: false },
                ]}
              >
                Sorted by rating, then number of reviews
              </Text>
            </View>

            {results.map((pro) => (
              <ProfessionalSummaryCard
                key={pro.id}
                name={pro.name}
                verified={Boolean(pro.verified)}
                rating={pro.averageRating}
                reviewCount={pro.reviewCount}
                distanceLabel={
                  typeof pro.distanceKm === 'number'
                    ? `${pro.distanceKm.toFixed(1)} km`
                    : pro.primaryArea
                }
                startingPriceLabel={`From ${formatLkr(pro.startingPriceLkr)}`}
                avatarTone={pro.avatarTone || 'mint'}
                bordered={false}
                onPress={() => {
                  recordViewedProfessional(pro);
                  router.push(
                    CUSTOMER_FEATURE_ROUTES.professionalProfile(pro.id)
                  );
                }}
              />
            ))}
          </View>
        )}
      </View>

      <SearchFiltersSheet
        visible={filtersOpen}
        initialFilters={{
          trade: activeCategory?.name || filters.trade,
          area,
          when,
          selectedDate,
        }}
        onApply={handleApplyFilters}
        onClose={() => setFiltersOpen(false)}
      />

      <SavedAddressesSheet
        visible={addressOpen}
        onClose={() => {
          setAddressOpen(false);
          if (activeAddress?.area && activeAddress.area !== area) {
            setArea(activeAddress.area);
          }
        }}
      />
    </CustomerScreenLayout>
  );
}

const styles = StyleSheet.create({
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
