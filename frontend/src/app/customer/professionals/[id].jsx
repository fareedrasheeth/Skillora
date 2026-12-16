import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ChevronRight,
  Heart,
  ShieldCheck,
  Star,
} from 'lucide-react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import {
  CustomerButton,
  CustomerHeaderBar,
  EmptyStateCard,
  getInitials,
} from '@/components/customer';
import VerifiedCredentialsSheet from '@/features/customer/discovery/VerifiedCredentialsSheet';
import SavedProviderSheet from '@/features/customer/discovery/SavedProviderSheet';
import { CUSTOMER_FEATURE_ROUTES } from '@/navigation/customerRoutes';
import { useCustomerDiscovery } from '@/hooks/useCustomerDiscovery';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

/**
 * 04-professional — provider / Professional
 */
export default function CustomerProfessionalProfileScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const {
    getProfessionalById,
    isProviderSaved,
    toggleSaveProvider,
  } = useCustomerDiscovery();
  const { colors, typography, radii, spacing, accessibility } = useCustomerTheme();

  const providerId = typeof params.id === 'string' ? params.id : '';
  const provider = getProfessionalById(providerId);

  const [credentialsOpen, setCredentialsOpen] = useState(false);
  const [savedSheetOpen, setSavedSheetOpen] = useState(false);

  if (!provider) {
    return (
      <CustomerScreenLayout>
        <View style={{ paddingTop: spacing.xs, gap: spacing.sectionSm }}>
          <CustomerHeaderBar title="Professional" />
          <EmptyStateCard
            title="Professional not found"
            description="This profile may be inactive or unavailable."
            actionLabel="Back to results"
            onAction={() => router.back()}
          />
        </View>
      </CustomerScreenLayout>
    );
  }

  const saved = isProviderSaved(provider.id);
  const firstName = provider.name.split(/\s+/)[0];
  const ratingText =
    typeof provider.averageRating === 'number'
      ? `${provider.averageRating.toFixed(1)} / 5`
      : 'New';

  function handleToggleSave() {
    toggleSaveProvider(provider.id);
    setSavedSheetOpen(true);
  }

  return (
    <CustomerScreenLayout scrollable>
      <View
        style={[
          styles.container,
          {
            paddingTop: spacing.xs,
            paddingBottom: spacing.sectionSm,
            gap: spacing.sectionSm,
          },
        ]}
      >
        <View style={{ gap: spacing.lg }}>
          <CustomerHeaderBar
            title="Professional"
            rightIcon={Heart}
            rightAccessibilityLabel={
              saved ? 'Remove from saved' : 'Save professional'
            }
            onRightPress={handleToggleSave}
          />

          {/* Centered avatar + name + verified subtitle */}
          <View style={[styles.hero, { gap: spacing.sm }]}>
            <View
              style={[
                styles.avatar,
                { backgroundColor: colors.mint, borderRadius: radii.pill },
              ]}
            >
              <Text
                style={[
                  typography.h2,
                  { color: colors.good, includeFontPadding: false },
                ]}
              >
                {getInitials(provider.name)}
              </Text>
            </View>

            <Text
              style={[
                typography.h1,
                styles.centered,
                { color: colors.ink, includeFontPadding: false },
              ]}
            >
              {provider.name}
            </Text>

            <Text
              style={[
                typography.ui,
                styles.centered,
                { color: colors.good, includeFontPadding: false },
              ]}
            >
              {provider.verifiedTitle} · {provider.primaryArea}
            </Text>
          </View>

          {/* 3-column stats card */}
          <View
            style={[
              styles.statsCard,
              {
                backgroundColor: colors.soft,
                borderRadius: radii.surface,
                paddingVertical: spacing.lg,
                paddingHorizontal: spacing.md,
              },
            ]}
          >
            <View style={styles.statCell}>
              <Text
                style={[
                  typography.h3,
                  { color: colors.ink, includeFontPadding: false },
                ]}
              >
                {ratingText}
              </Text>
              <Text
                style={[
                  typography.copy,
                  { color: colors.sub, includeFontPadding: false },
                ]}
              >
                Rating
              </Text>
            </View>

            <View style={styles.statCell}>
              <Text
                style={[
                  typography.h3,
                  { color: colors.ink, includeFontPadding: false },
                ]}
              >
                {provider.reviewCount ?? 0}
              </Text>
              <Text
                style={[
                  typography.copy,
                  { color: colors.sub, includeFontPadding: false },
                ]}
              >
                Reviews
              </Text>
            </View>

            <View style={styles.statCell}>
              <Text
                style={[
                  typography.h3,
                  { color: colors.ink, includeFontPadding: false },
                ]}
              >
                {provider.experienceYears} yrs
              </Text>
              <Text
                style={[
                  typography.copy,
                  { color: colors.sub, includeFontPadding: false },
                ]}
              >
                Experience
              </Text>
            </View>
          </View>

          {/* About section */}
          <View style={{ gap: spacing.sm }}>
            <Text
              style={[
                typography.title,
                { color: colors.ink, includeFontPadding: false },
              ]}
            >
              About {firstName}
            </Text>
            <Text
              style={[
                typography.body,
                { color: colors.sub, includeFontPadding: false },
              ]}
            >
              {provider.bio}
            </Text>
          </View>

          {/* Verified credentials & featured review rows */}
          <View>
            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: colors.line }}
              onPress={() => setCredentialsOpen(true)}
              style={({ pressed }) => [
                styles.infoRow,
                {
                  minHeight: Math.max(68, accessibility.minTouchTarget),
                  borderBottomColor: colors.line,
                  paddingVertical: spacing.md,
                  gap: spacing.md,
                  opacity: pressed ? 0.84 : 1,
                },
              ]}
            >
              <View
                style={[
                  styles.infoIcon,
                  { backgroundColor: colors.mint, borderRadius: radii.control },
                ]}
              >
                <ShieldCheck size={20} color={colors.good} strokeWidth={1.85} />
              </View>
              <View style={styles.infoText}>
                <Text
                  style={[
                    typography.title,
                    { color: colors.ink, includeFontPadding: false },
                  ]}
                >
                  {provider.credentials?.[0]?.title || 'Verified credentials'}
                </Text>
                <Text
                  style={[
                    typography.copy,
                    { color: colors.sub, includeFontPadding: false },
                  ]}
                >
                  Verified by Skillora
                </Text>
              </View>
              <ChevronRight size={19} color={colors.sub} strokeWidth={1.85} />
            </Pressable>

            {provider.featuredReview ? (
              <View
                style={[
                  styles.infoRow,
                  {
                    minHeight: 68,
                    borderBottomColor: colors.line,
                    paddingVertical: spacing.md,
                    gap: spacing.md,
                  },
                ]}
              >
                <View
                  style={[
                    styles.infoIcon,
                    { backgroundColor: colors.honey, borderRadius: radii.control },
                  ]}
                >
                  <Star size={20} color={colors.warn} strokeWidth={1.85} />
                </View>
                <View style={styles.infoText}>
                  <Text
                    style={[
                      typography.title,
                      { color: colors.ink, includeFontPadding: false },
                    ]}
                  >
                    “{provider.featuredReview.quote}”
                  </Text>
                  <Text
                    style={[
                      typography.copy,
                      { color: colors.sub, includeFontPadding: false },
                    ]}
                  >
                    {provider.featuredReview.author} ·{' '}
                    {provider.featuredReview.dateLabel}
                  </Text>
                </View>
                <ChevronRight size={19} color={colors.sub} strokeWidth={1.85} />
              </View>
            ) : null}
          </View>
        </View>

        <CustomerButton
          title="Request a quote"
          onPress={() =>
            router.push({
              pathname: CUSTOMER_FEATURE_ROUTES.requestService,
              params: {
                category: provider.categorySlug,
                providerId: provider.id,
              },
            })
          }
        />
      </View>

      <VerifiedCredentialsSheet
        visible={credentialsOpen}
        credentials={provider.credentials}
        onClose={() => setCredentialsOpen(false)}
      />

      <SavedProviderSheet
        visible={savedSheetOpen}
        providerName={provider.name}
        area={provider.primaryArea}
        isSaved={saved}
        onClose={() => setSavedSheetOpen(false)}
      />
    </CustomerScreenLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  hero: {
    alignItems: 'center',
  },
  avatar: {
    width: 84,
    height: 84,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  centered: {
    textAlign: 'center',
  },
  statsCard: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  infoIcon: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoText: {
    flex: 1,
    gap: 2,
  },
});
