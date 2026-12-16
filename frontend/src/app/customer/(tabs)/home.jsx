import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ArrowRight,
  Bell,
  ChevronDown,
  MapPin,
  MessageCircle,
} from 'lucide-react-native';
import { useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import {
  CustomerSearchBar,
  ServiceCategoryTile,
  getInitials,
} from '@/components/customer';
import { SkilloraHouseIllustration } from '@/features/customer/auth/SkilloraBrandAssets';
import SavedAddressesSheet from '@/features/customer/profile/SavedAddressesSheet';
import { getCategoryIcon } from '@/features/customer/discovery/categoryIcons';
import {
  CUSTOMER_FEATURE_ROUTES,
  CUSTOMER_TAB_ROUTES,
} from '@/navigation/customerRoutes';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';
import { useCustomerDiscovery } from '@/hooks/useCustomerDiscovery';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';
import { getTouchHitSlop } from '@/constants/customerTheme';

/**
 * 01-neighbourhood — home / Neighbourhood
 */
export default function CustomerHomeTab() {
  const router = useRouter();
  const { customer, activeAddress } = useCustomerAuth();
  const {
    categories,
    recentActivity,
    refreshCategories,
    recordViewedCategory,
  } = useCustomerDiscovery();
  const { colors, typography, radii, spacing, accessibility } = useCustomerTheme();

  const [searchQuery, setSearchQuery] = useState('');
  const [addressSheetOpen, setAddressSheetOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const areaName = activeAddress?.area || 'Nugegoda';
  const fullName = customer?.fullName || 'Anjali Fernando';
  const firstName = fullName.trim().split(/\s+/)[0] || 'there';
  const popularCategories = categories.filter((c) => c.popular).slice(0, 4);

  async function handleRefresh() {
    setRefreshing(true);
    try {
      await refreshCategories();
    } finally {
      setRefreshing(false);
    }
  }

  function handleSearchSubmit() {
    const trimmed = searchQuery.trim();
    router.push({
      pathname: CUSTOMER_FEATURE_ROUTES.categoryResults('all'),
      params: { q: trimmed, area: areaName },
    });
  }

  function handleCategoryPress(category) {
    recordViewedCategory(category, areaName);
    router.push({
      pathname: CUSTOMER_FEATURE_ROUTES.categoryResults(category.slug),
      params: { area: areaName },
    });
  }

  return (
    <CustomerScreenLayout
      scrollable
      edges={['top', 'left', 'right']}
      refreshing={refreshing}
      onRefresh={handleRefresh}
    >
      <View
        style={{
          paddingTop: spacing.xs,
          paddingBottom: spacing.sectionLg,
          gap: spacing.sectionSm,
        }}
      >
        {/* Top bar: location selector + notification bell + initials avatar */}
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Active area ${areaName}. Tap to change address.`}
            hitSlop={getTouchHitSlop(40)}
            onPress={() => setAddressSheetOpen(true)}
            style={({ pressed }) => [
              styles.locationBtn,
              {
                minHeight: accessibility.minTouchTarget,
                gap: spacing.xs + 2,
                opacity: pressed ? 0.78 : 1,
              },
            ]}
          >
            <MapPin size={19} color={colors.accent} strokeWidth={2} />
            <Text
              style={[
                typography.title,
                { color: colors.ink, includeFontPadding: false },
              ]}
            >
              {areaName}
            </Text>
            <ChevronDown size={16} color={colors.accent} strokeWidth={2} />
          </Pressable>

          <View style={[styles.topActions, { gap: spacing.sm }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open notifications"
              onPress={() => router.push(CUSTOMER_FEATURE_ROUTES.notifications)}
              style={[
                styles.circleAction,
                {
                  width: accessibility.minTouchTarget,
                  height: accessibility.minTouchTarget,
                  borderRadius: radii.pill,
                  backgroundColor: colors.soft,
                },
              ]}
            >
              <Bell size={20} color={colors.ink} strokeWidth={1.85} />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open You account hub"
              onPress={() => router.push(CUSTOMER_TAB_ROUTES.you)}
              style={[
                styles.circleAction,
                {
                  width: accessibility.minTouchTarget,
                  height: accessibility.minTouchTarget,
                  borderRadius: radii.pill,
                  backgroundColor: colors.tint,
                },
              ]}
            >
              <Text
                style={[
                  typography.ui,
                  { color: colors.accent, includeFontPadding: false },
                ]}
              >
                {getInitials(fullName)}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Greeting */}
        <View style={{ gap: 2 }}>
          <Text
            style={[
              typography.h1,
              { color: colors.ink, includeFontPadding: false },
            ]}
          >
            Hi {firstName},
          </Text>
          <Text
            style={[
              typography.h1,
              { color: colors.accent, includeFontPadding: false },
            ]}
          >
            what needs fixing?
          </Text>
        </View>

        {/* Search bar */}
        <CustomerSearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmitEditing={handleSearchSubmit}
          placeholder="Search for a service or a professional"
        />

        {/* Hero banner: One request. Multiple quotes. */}
        <View
          style={[
            styles.heroCard,
            {
              backgroundColor: colors.hero,
              borderRadius: radii.surface,
              padding: spacing.lg + 2,
            },
          ]}
        >
          <View style={[styles.heroLeft, { gap: spacing.lg }]}>
            <Text
              style={[
                typography.h3,
                { color: colors.white, includeFontPadding: false },
              ]}
            >
              {'One request.\nMultiple quotes.'}
            </Text>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Get quotes"
              android_ripple={{ color: colors.tint }}
              onPress={() => router.push(CUSTOMER_FEATURE_ROUTES.requestService)}
              style={({ pressed }) => [
                styles.heroCta,
                {
                  backgroundColor: colors.white,
                  borderRadius: radii.control,
                  minHeight: accessibility.minTouchTarget,
                  paddingHorizontal: spacing.lg,
                  gap: spacing.xs + 2,
                  opacity: pressed ? 0.88 : 1,
                },
              ]}
            >
              <Text
                style={[
                  typography.strong,
                  { color: colors.accent, includeFontPadding: false },
                ]}
              >
                Get quotes
              </Text>
              <ArrowRight size={17} color={colors.accent} strokeWidth={2.1} />
            </Pressable>
          </View>

          <View style={styles.heroIllustration}>
            <SkilloraHouseIllustration size={126} />
          </View>
        </View>

        {/* Popular services */}
        <View style={{ gap: spacing.md }}>
          <View style={styles.sectionHeader}>
            <Text
              style={[
                typography.title,
                { color: colors.ink, includeFontPadding: false },
              ]}
            >
              Popular services
            </Text>
            <Pressable
              accessibilityRole="button"
              hitSlop={getTouchHitSlop(36)}
              onPress={() => router.push(CUSTOMER_TAB_ROUTES.explore)}
            >
              <Text
                style={[
                  typography.ui,
                  { color: colors.accent, includeFontPadding: false },
                ]}
              >
                See all
              </Text>
            </Pressable>
          </View>

          <View style={[styles.popularGrid, { gap: spacing.sm }]}>
            {popularCategories.map((cat) => (
              <ServiceCategoryTile
                key={cat.id}
                label={cat.name}
                icon={getCategoryIcon(cat.iconName)}
                tone={cat.tone}
                onPress={() => handleCategoryPress(cat)}
                style={styles.popularTile}
              />
            ))}
          </View>
        </View>

        {/* Your activity */}
        <View style={{ gap: spacing.md }}>
          <View style={styles.sectionHeader}>
            <Text
              style={[
                typography.title,
                { color: colors.ink, includeFontPadding: false },
              ]}
            >
              Your activity
            </Text>
            <Pressable
              accessibilityRole="button"
              hitSlop={getTouchHitSlop(36)}
              onPress={() => router.push(CUSTOMER_TAB_ROUTES.bookings)}
            >
              <Text
                style={[
                  typography.ui,
                  { color: colors.accent, includeFontPadding: false },
                ]}
              >
                View all
              </Text>
            </Pressable>
          </View>

          {recentActivity.map((item) => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              onPress={() =>
                router.push({
                  pathname: CUSTOMER_FEATURE_ROUTES.categoryResults('ac-repair'),
                  params: { area: areaName },
                })
              }
              style={[
                styles.activityRow,
                {
                  borderBottomColor: colors.line,
                  paddingVertical: spacing.md,
                  gap: spacing.md,
                },
              ]}
            >
              <View
                style={[
                  styles.activityIcon,
                  { backgroundColor: colors.mint, borderRadius: radii.control },
                ]}
              >
                <MessageCircle size={20} color={colors.good} strokeWidth={1.85} />
              </View>
              <View style={styles.activityText}>
                <Text
                  style={[
                    typography.title,
                    { color: colors.ink, includeFontPadding: false },
                  ]}
                >
                  {item.title}
                </Text>
                <Text
                  style={[
                    typography.copy,
                    { color: colors.sub, includeFontPadding: false },
                  ]}
                >
                  {item.subtitle}
                </Text>
              </View>
              <Text
                style={[
                  typography.ui,
                  { color: colors.accent, includeFontPadding: false },
                ]}
              >
                View
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <SavedAddressesSheet
        visible={addressSheetOpen}
        onClose={() => setAddressSheetOpen(false)}
      />
    </CustomerScreenLayout>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  locationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  circleAction: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  heroLeft: {
    flex: 1,
    alignItems: 'flex-start',
  },
  heroCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroIllustration: {
    marginLeft: 8,
    marginRight: -6,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  popularGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  popularTile: {
    flex: 1,
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  activityIcon: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityText: {
    flex: 1,
    gap: 2,
  },
});
