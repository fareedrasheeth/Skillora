import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import {
  CustomerButton,
  CustomerHeaderBar,
  StatusBadge,
} from '@/components/customer';
import { SkilloraHouseIllustration } from '@/features/customer/auth/SkilloraBrandAssets';
import { CategoryIcon } from '@/features/customer/discovery/categoryIcons';
import { findCategoryBySlugOrName } from '../../../../../shared/src/customerDiscovery';
import {
  CUSTOMER_FEATURE_ROUTES,
  CUSTOMER_TAB_ROUTES,
} from '@/navigation/customerRoutes';
import { useCustomerRequests } from '@/hooks/useCustomerRequests';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

/**
 * 06-request-sent — sent / Request sent
 */
export default function RequestSentScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { getServiceRequestById } = useCustomerRequests();
  const { colors, typography, radii, spacing } = useCustomerTheme();

  const requestId = typeof params.id === 'string' ? params.id : 'SR-710';
  const request = getServiceRequestById(requestId);

  const cat = findCategoryBySlugOrName(request?.categorySlug || 'ac-repair');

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
        <CustomerHeaderBar title="Request sent" />

        <View style={[styles.heroBlock, { gap: spacing.md }]}>
          <SkilloraHouseIllustration size={186} />

          <Text
            style={[
              typography.h1,
              styles.centered,
              { color: colors.ink, includeFontPadding: false },
            ]}
          >
            Your request is in.
          </Text>

          <Text
            style={[
              typography.body,
              styles.centered,
              { color: colors.sub, includeFontPadding: false },
            ]}
          >
            We’ll let you know when a professional replies. Compare the quotes
            before you book.
          </Text>
        </View>

        <View
          style={[
            styles.summaryCard,
            {
              backgroundColor: colors.paper,
              borderColor: colors.line,
              borderRadius: radii.surface,
              padding: spacing.lg,
              gap: spacing.md,
            },
          ]}
        >
          <View style={styles.cardTop}>
            <View style={[styles.tradeRow, { gap: spacing.sm }]}>
              <CategoryIcon
                name={cat?.iconName || 'AirVent'}
                size={20}
                color={colors.accent}
                strokeWidth={1.85}
              />
              <Text
                style={[
                  typography.title,
                  { color: colors.ink, includeFontPadding: false },
                ]}
              >
                {request?.categoryName || 'AC repair'}
              </Text>
            </View>
            <StatusBadge
              label={request?.isUrgent ? 'Urgent' : request?.status || 'Sent'}
              tone={request?.isUrgent ? 'bad' : 'accent'}
            />
          </View>

          <Text
            style={[
              typography.copy,
              { color: colors.sub, includeFontPadding: false },
            ]}
          >
            {request?.dateLabel || '16 Dec'} · {request?.area || 'Nugegoda'} ·{' '}
            {request?.id || requestId}
          </Text>

          <View style={[styles.divider, { backgroundColor: colors.line }]} />

          <Pressable
            accessibilityRole="button"
            onPress={() =>
              router.push(
                CUSTOMER_FEATURE_ROUTES.compareQuotes(request?.id || requestId)
              )
            }
            style={styles.detailsRow}
          >
            <Text
              style={[
                typography.ui,
                { color: colors.accent, includeFontPadding: false },
              ]}
            >
              View details
            </Text>
            <ArrowRight size={17} color={colors.accent} strokeWidth={2} />
          </Pressable>
        </View>

        <CustomerButton
          title="View my requests"
          onPress={() => router.replace(CUSTOMER_TAB_ROUTES.bookings)}
        />
      </View>
    </CustomerScreenLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  heroBlock: {
    alignItems: 'center',
  },
  centered: {
    textAlign: 'center',
  },
  summaryCard: {
    borderWidth: 1,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  tradeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  detailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 32,
  },
});
