import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Info } from 'lucide-react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import {
  CustomerHeaderBar,
  QuoteComparisonColumn,
} from '@/components/customer';
import ChooseVisitSheet from '@/features/customer/bookings/ChooseVisitSheet';
import ProviderQuickViewSheet from '@/features/customer/discovery/ProviderQuickViewSheet';
import { formatLkr } from '../../../../../shared/src/customerDiscovery';
import { CUSTOMER_FEATURE_ROUTES } from '@/navigation/customerRoutes';
import { useCustomerBookings } from '@/hooks/useCustomerBookings';
import { useCustomerDiscovery } from '@/hooks/useCustomerDiscovery';
import { useCustomerRequests } from '@/hooks/useCustomerRequests';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

/**
 * 07-compare-quotes — quotes / Compare quotes
 */
export default function CompareQuotesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { getServiceRequestById } = useCustomerRequests();
  const { getQuotationsForRequest, setPendingSlot } = useCustomerBookings();
  const { getProfessionalById } = useCustomerDiscovery();
  const { colors, typography, radii, spacing } = useCustomerTheme();

  const requestId = typeof params.id === 'string' ? params.id : 'SR-710';
  const request = getServiceRequestById(requestId);
  const quotations = getQuotationsForRequest(requestId);

  const [pickingQuote, setPickingQuote] = useState(null);
  const [quickViewProvider, setQuickViewProvider] = useState(null);

  const primaryQuote = quotations[0];
  const secondaryQuote = quotations[1];

  function handleSlotPicked({ dayId, startTime }) {
    if (!pickingQuote) {
      return;
    }
    setPendingSlot({ dayId, startTime });
    router.push({
      pathname: CUSTOMER_FEATURE_ROUTES.confirmBooking(pickingQuote.id),
      params: { dayId, startTime },
    });
  }

  return (
    <CustomerScreenLayout scrollable>
      <View
        style={{
          paddingTop: spacing.xs,
          paddingBottom: spacing.sectionLg,
          gap: spacing.lg,
        }}
      >
        <CustomerHeaderBar title="Compare quotes" />

        <View style={{ gap: spacing.xs }}>
          <Text
            style={[
              typography.h1,
              { color: colors.ink, includeFontPadding: false },
            ]}
          >
            {request?.categoryName || 'AC repair'}
          </Text>
          <Text
            style={[
              typography.copy,
              { color: colors.sub, includeFontPadding: false },
            ]}
          >
            {request?.area || 'Nugegoda'} / {requestId} / {quotations.length} offers
          </Text>
        </View>

        <View style={[styles.columnsRow, { gap: spacing.md }]}>
          {quotations.slice(0, 2).map((quote) => (
            <QuoteComparisonColumn
              key={quote.id}
              providerName={quote.providerName}
              rating={quote.rating}
              verified={quote.verified}
              totalLabel={formatLkr(quote.totalLkr)}
              availableDateLabel={quote.availableDateLabel}
              highlighted={quote.highlighted}
              avatarTone={quote.avatarTone}
              ctaLabel={quote.highlighted ? 'Pick a time' : 'See details'}
              onSelect={() => {
                if (quote.highlighted) {
                  setPickingQuote(quote);
                } else {
                  const pro = getProfessionalById(quote.providerId);
                  setQuickViewProvider(pro);
                }
              }}
            />
          ))}
        </View>

        {primaryQuote && secondaryQuote ? (
          <View style={{ gap: spacing.md }}>
            <View style={styles.compareRow}>
              <Text
                style={[
                  typography.copy,
                  styles.compareLabel,
                  { color: colors.sub, includeFontPadding: false },
                ]}
              >
                Labour
              </Text>
              <Text
                style={[
                  typography.strong,
                  { color: colors.ink, includeFontPadding: false },
                ]}
              >
                {Number(primaryQuote.labourLkr).toLocaleString('en-US')}   /   {' '}
                {Number(secondaryQuote.labourLkr).toLocaleString('en-US')}
              </Text>
            </View>

            <View style={styles.compareRow}>
              <Text
                style={[
                  typography.copy,
                  styles.compareLabel,
                  { color: colors.sub, includeFontPadding: false },
                ]}
              >
                Parts
              </Text>
              <Text
                style={[
                  typography.strong,
                  { color: colors.ink, includeFontPadding: false },
                ]}
              >
                {Number(primaryQuote.partsLkr).toLocaleString('en-US')}   /   {' '}
                {Number(secondaryQuote.partsLkr).toLocaleString('en-US')}
              </Text>
            </View>

            <View style={styles.compareRow}>
              <Text
                style={[
                  typography.copy,
                  styles.compareLabel,
                  { color: colors.sub, includeFontPadding: false },
                ]}
              >
                Warranty
              </Text>
              <Text
                style={[
                  typography.strong,
                  { color: colors.ink, includeFontPadding: false },
                ]}
              >
                {primaryQuote.warrantyDays} days   /   {secondaryQuote.warrantyDays} days
              </Text>
            </View>
          </View>
        ) : null}

        <View
          style={[
            styles.infoBanner,
            {
              backgroundColor: colors.sky,
              borderRadius: radii.surface,
              padding: spacing.lg,
              gap: spacing.md,
            },
          ]}
        >
          <Info size={20} color={colors.blue} strokeWidth={1.85} style={styles.infoIcon} />
          <View style={styles.bannerText}>
            <Text
              style={[
                typography.strong,
                { color: colors.blue, includeFontPadding: false },
              ]}
            >
              Compare the full cost
            </Text>
            <Text
              style={[
                typography.copy,
                { color: colors.ink, includeFontPadding: false },
              ]}
            >
              Ask about extra parts before work begins.
            </Text>
          </View>
        </View>
      </View>

      <ChooseVisitSheet
        visible={Boolean(pickingQuote)}
        initialDayId={pickingQuote?.availableDayId || '2026-12-16'}
        initialStartTime="10:00"
        onContinue={handleSlotPicked}
        onClose={() => setPickingQuote(null)}
      />

      <ProviderQuickViewSheet
        visible={Boolean(quickViewProvider)}
        provider={quickViewProvider}
        ctaLabel="Back to comparison"
        onCtaPress={() => setQuickViewProvider(null)}
        onClose={() => setQuickViewProvider(null)}
      />
    </CustomerScreenLayout>
  );
}

const styles = StyleSheet.create({
  columnsRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  compareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  compareLabel: {
    flex: 1,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  infoIcon: {
    marginTop: 2,
  },
  bannerText: {
    flex: 1,
    gap: 2,
  },
});
