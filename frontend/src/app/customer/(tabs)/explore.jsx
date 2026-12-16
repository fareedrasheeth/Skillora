import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ChevronRight,
  History,
  SlidersHorizontal,
  Zap,
} from 'lucide-react-native';
import { useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import {
  CustomerHeaderBar,
  CustomerSearchBar,
} from '@/components/customer';
import SearchFiltersSheet from '@/features/customer/discovery/SearchFiltersSheet';
import { getCategoryIcon } from '@/features/customer/discovery/categoryIcons';
import { findCategoryBySlugOrName } from '../../../../shared/src/customerDiscovery';
import { CUSTOMER_FEATURE_ROUTES } from '@/navigation/customerRoutes';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';
import { useCustomerDiscovery } from '@/hooks/useCustomerDiscovery';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

function ExploreRow({
  icon: Icon,
  initials,
  iconBg,
  iconColor,
  isCircular = false,
  title,
  subtitle,
  onPress,
}) {
  const { colors, typography, radii, spacing, accessibility } = useCustomerTheme();

  return (
    <Pressable
      accessibilityRole="button"
      android_ripple={{ color: colors.line }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          minHeight: Math.max(64, accessibility.minTouchTarget),
          gap: spacing.md,
          opacity: pressed ? 0.84 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.rowIcon,
          {
            backgroundColor: iconBg,
            borderRadius: isCircular ? radii.pill : radii.control,
          },
        ]}
      >
        {initials ? (
          <Text
            style={[
              typography.strong,
              { color: iconColor, includeFontPadding: false },
            ]}
          >
            {initials}
          </Text>
        ) : Icon ? (
          <Icon size={21} color={iconColor} strokeWidth={1.85} />
        ) : null}
      </View>

      <View
        style={[
          styles.rowContent,
          {
            borderBottomColor: colors.line,
            paddingVertical: spacing.md + 2,
          },
        ]}
      >
        <View style={styles.rowText}>
          <Text
            style={[
              typography.title,
              { color: colors.ink, includeFontPadding: false },
            ]}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              style={[
                typography.copy,
                { color: colors.sub, includeFontPadding: false },
              ]}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
        <ChevronRight size={19} color={colors.sub} strokeWidth={1.85} />
      </View>
    </Pressable>
  );
}

/**
 * 02-explore — search / Explore
 */
export default function CustomerExploreTab() {
  const router = useRouter();
  const { activeAddress } = useCustomerAuth();
  const {
    categories,
    recentlyViewed,
    filters,
    setFilters,
    recordViewedCategory,
  } = useCustomerDiscovery();
  const { colors, typography, spacing } = useCustomerTheme();

  const [query, setQuery] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const areaName = activeAddress?.area || filters.area || 'Nugegoda';

  function toneColors(tone) {
    return (
      {
        accent: { bg: colors.tint, fg: colors.accent },
        sky: { bg: colors.sky, fg: colors.blue },
        honey: { bg: colors.honey, fg: colors.warn },
        peach: { bg: colors.peach, fg: colors.bad },
        mint: { bg: colors.mint, fg: colors.good },
      }[tone] || { bg: colors.tint, fg: colors.accent }
    );
  }

  function handleSearchSubmit() {
    const trimmed = query.trim();
    const matched = findCategoryBySlugOrName(trimmed);
    router.push({
      pathname: CUSTOMER_FEATURE_ROUTES.categoryResults(matched?.slug || 'all'),
      params: { q: matched ? '' : trimmed, area: areaName },
    });
  }

  function handleApplyFilters(nextFilters) {
    setFilters(nextFilters);
    const matched = findCategoryBySlugOrName(nextFilters.trade);
    router.push({
      pathname: CUSTOMER_FEATURE_ROUTES.categoryResults(matched?.slug || 'all'),
      params: {
        q: matched ? '' : nextFilters.trade,
        area: nextFilters.area || areaName,
        when: nextFilters.when,
        ...(nextFilters.selectedDate ? { date: nextFilters.selectedDate } : {}),
      },
    });
  }

  return (
    <CustomerScreenLayout scrollable edges={['top', 'left', 'right']}>
      <View
        style={{
          paddingTop: spacing.xs,
          paddingBottom: spacing.sectionLg,
          gap: spacing.sectionSm,
        }}
      >
        <CustomerHeaderBar
          title="Explore"
          showBack={false}
          rightIcon={SlidersHorizontal}
          rightAccessibilityLabel="Open search filters"
          onRightPress={() => setFiltersOpen(true)}
        />

        <CustomerSearchBar
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={handleSearchSubmit}
          placeholder="Try “AC repair”"
        />

        {/* Recently viewed */}
        {recentlyViewed.length > 0 ? (
          <View style={{ gap: spacing.xs }}>
            <Text
              style={[
                typography.title,
                { color: colors.ink, includeFontPadding: false },
              ]}
            >
              Recently viewed
            </Text>

            <View>
              {recentlyViewed.map((item) =>
                item.type === 'professional' ? (
                  <ExploreRow
                    key={item.id}
                    initials={item.initials}
                    isCircular
                    iconBg={colors.mint}
                    iconColor={colors.good}
                    title={item.title}
                    subtitle={item.subtitle}
                    onPress={() =>
                      router.push(
                        CUSTOMER_FEATURE_ROUTES.professionalProfile(item.providerId)
                      )
                    }
                  />
                ) : (
                  <ExploreRow
                    key={item.id}
                    icon={History}
                    iconBg={colors.tint}
                    iconColor={colors.accent}
                    title={item.title}
                    subtitle={item.subtitle}
                    onPress={() =>
                      router.push({
                        pathname: CUSTOMER_FEATURE_ROUTES.categoryResults(
                          item.categorySlug
                        ),
                        params: { area: item.subtitle || areaName },
                      })
                    }
                  />
                )
              )}
            </View>
          </View>
        ) : null}

        {/* All services */}
        <View style={{ gap: spacing.xs }}>
          <Text
            style={[
              typography.title,
              { color: colors.ink, includeFontPadding: false },
            ]}
          >
            All services
          </Text>

          <View>
            {categories.map((cat) => {
              const palette = toneColors(cat.tone);
              return (
                <ExploreRow
                  key={cat.id}
                  icon={getCategoryIcon(cat.iconName)}
                  iconBg={palette.bg}
                  iconColor={palette.fg}
                  title={cat.exploreTitle || cat.name}
                  onPress={() => {
                    recordViewedCategory(cat, areaName);
                    router.push({
                      pathname: CUSTOMER_FEATURE_ROUTES.categoryResults(cat.slug),
                      params: { area: areaName },
                    });
                  }}
                />
              );
            })}

            <ExploreRow
              icon={Zap}
              iconBg={colors.peach}
              iconColor={colors.bad}
              title="Need urgent help?"
              onPress={() =>
                router.push({
                  pathname: CUSTOMER_FEATURE_ROUTES.requestService,
                  params: { urgent: '1' },
                })
              }
            />
          </View>
        </View>
      </View>

      <SearchFiltersSheet
        visible={filtersOpen}
        initialFilters={{ ...filters, area: areaName }}
        onApply={handleApplyFilters}
        onClose={() => setFiltersOpen(false)}
      />
    </CustomerScreenLayout>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowIcon: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
});
