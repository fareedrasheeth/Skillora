import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ArrowRight,
  CalendarDays,
  ChevronRight,
  Gift,
  MapPin,
  Ticket,
} from 'lucide-react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import {
  CustomerButton,
  CustomerHeaderBar,
  StatusBadge,
} from '@/components/customer';
import { CategoryIcon } from '@/features/customer/discovery/categoryIcons';
import ChooseVisitSheet from '@/features/customer/bookings/ChooseVisitSheet';
import TimeJustTakenSheet from '@/features/customer/bookings/TimeJustTakenSheet';
import SavedAddressesSheet from '@/features/customer/profile/SavedAddressesSheet';
import {
  findVisitDay,
  isSlotConflictError,
} from '../../../../../shared/src/customerBookings';
import {
  findCategoryBySlugOrName,
  formatLkr,
} from '../../../../../shared/src/customerDiscovery';
import { CUSTOMER_FEATURE_ROUTES } from '@/navigation/customerRoutes';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';
import { useCustomerBookings } from '@/hooks/useCustomerBookings';
import { useCustomerLoyalty } from '@/hooks/useCustomerLoyalty';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

/**
 * 08-confirm-booking — confirm / Confirm booking
 */
export default function ConfirmBookingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { activeAddress } = useCustomerAuth();
  const {
    getQuotationById,
    pendingSlot,
    confirmBookingFromQuotation,
  } = useCustomerBookings();
  const { availableVouchers, markVoucherApplied } = useCustomerLoyalty();
  const { colors, typography, radii, spacing, accessibility } = useCustomerTheme();

  const proposalId =
    typeof params.proposalId === 'string' ? params.proposalId : 'qt-nimal-01';
  const proposal = getQuotationById(proposalId);

  const [dayId, setDayId] = useState(
    (typeof params.dayId === 'string' && params.dayId) ||
      pendingSlot?.dayId ||
      '2026-12-16'
  );
  const [startTime, setStartTime] = useState(
    (typeof params.startTime === 'string' && params.startTime) ||
      pendingSlot?.startTime ||
      '10:00'
  );
  const [chooseVisitOpen, setChooseVisitOpen] = useState(false);
  const [addressSheetOpen, setAddressSheetOpen] = useState(false);
  const [selectedVoucherId, setSelectedVoucherId] = useState(null);
  const [conflictLabel, setConflictLabel] = useState(null);
  const [confirming, setConfirming] = useState(false);

  const selectedVoucher =
    availableVouchers.find((v) => v.id === selectedVoucherId) || null;
  const discountLkr = selectedVoucher?.discountLkr || 0;
  const finalTotalLkr = Math.max(0, (proposal?.totalLkr || 0) - discountLkr);

  const selectedDay = findVisitDay(dayId);
  const cat = findCategoryBySlugOrName(proposal?.categorySlug || 'ac-repair');
  const addressParts = (
    activeAddress?.streetAndArea || '18 Temple Road, Nugegoda'
  ).split(',');
  const streetLine = addressParts[0]?.trim() || '18 Temple Road';
  const areaLine =
    activeAddress?.area || addressParts[1]?.trim() || 'Nugegoda';

  async function handleConfirm() {
    if (!proposal) {
      return;
    }
    setConfirming(true);
    try {
      const created = await confirmBookingFromQuotation({
        proposal,
        dayId,
        startTime,
        addressLine: streetLine,
        area: areaLine,
        discountLkr,
        voucherCode: selectedVoucher?.voucherCode || null,
        redemptionId: selectedVoucher?.id || null,
      });
      if (selectedVoucher?.id) {
        markVoucherApplied(selectedVoucher.id);
      }
      router.replace(CUSTOMER_FEATURE_ROUTES.visitConfirmed(created.id));
    } catch (err) {
      if (isSlotConflictError(err)) {
        setConflictLabel(
          err?.raw?.nextAvailableLabel || `${selectedDay.fullLabel} · 13:00`
        );
      }
    } finally {
      setConfirming(false);
    }
  }

  return (
    <CustomerScreenLayout scrollable>
      <View
        style={[
          styles.container,
          {
            paddingTop: spacing.xs,
            paddingBottom: spacing.sectionSm,
            gap: spacing.lg,
          },
        ]}
      >
        <View style={{ gap: spacing.lg }}>
          <CustomerHeaderBar title="Confirm booking" />

          {/* Provider & Trade Summary Card */}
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
                />
                <Text
                  style={[
                    typography.title,
                    { color: colors.ink, includeFontPadding: false },
                  ]}
                >
                  {proposal?.categoryName || 'AC repair'}
                </Text>
              </View>
              <StatusBadge label="Verified" tone="good" />
            </View>

            <Text
              style={[
                typography.copy,
                { color: colors.sub, includeFontPadding: false },
              ]}
            >
              {proposal?.providerName} · {proposal?.rating?.toFixed(1)} from{' '}
              {proposal?.reviewCount} reviews
            </Text>

            <View style={[styles.divider, { backgroundColor: colors.line }]} />

            <Pressable
              accessibilityRole="button"
              onPress={() =>
                router.push(
                  CUSTOMER_FEATURE_ROUTES.professionalProfile(
                    proposal?.providerId
                  )
                )
              }
              style={styles.cardAction}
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

          {/* Date/Time & Address Rows */}
          <View>
            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: colors.line }}
              onPress={() => setChooseVisitOpen(true)}
              style={[
                styles.pickerRow,
                {
                  minHeight: Math.max(66, accessibility.minTouchTarget),
                  borderBottomColor: colors.line,
                  paddingVertical: spacing.md,
                  gap: spacing.md,
                },
              ]}
            >
              <View
                style={[
                  styles.iconBox,
                  { backgroundColor: colors.tint, borderRadius: radii.control },
                ]}
              >
                <CalendarDays size={20} color={colors.accent} strokeWidth={1.85} />
              </View>
              <View style={styles.rowText}>
                <Text
                  style={[
                    typography.title,
                    { color: colors.ink, includeFontPadding: false },
                  ]}
                >
                  {selectedDay.fullLabel}, {startTime}
                </Text>
                <Text
                  style={[
                    typography.copy,
                    { color: colors.sub, includeFontPadding: false },
                  ]}
                >
                  Change date or time
                </Text>
              </View>
              <ChevronRight size={19} color={colors.sub} strokeWidth={1.85} />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: colors.line }}
              onPress={() => setAddressSheetOpen(true)}
              style={[
                styles.pickerRow,
                {
                  minHeight: Math.max(66, accessibility.minTouchTarget),
                  borderBottomColor: colors.line,
                  paddingVertical: spacing.md,
                  gap: spacing.md,
                },
              ]}
            >
              <View
                style={[
                  styles.iconBox,
                  { backgroundColor: colors.peach, borderRadius: radii.control },
                ]}
              >
                <MapPin size={20} color={colors.bad} strokeWidth={1.85} />
              </View>
              <View style={styles.rowText}>
                <Text
                  style={[
                    typography.title,
                    { color: colors.ink, includeFontPadding: false },
                  ]}
                >
                  {streetLine}
                </Text>
                <Text
                  style={[
                    typography.copy,
                    { color: colors.sub, includeFontPadding: false },
                  ]}
                >
                  {areaLine}
                </Text>
              </View>
              <ChevronRight size={19} color={colors.sub} strokeWidth={1.85} />
            </Pressable>

            {availableVouchers.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: colors.line }}
                onPress={() =>
                  setSelectedVoucherId((prev) =>
                    prev ? null : availableVouchers[0].id
                  )
                }
                style={[
                  styles.pickerRow,
                  {
                    minHeight: Math.max(66, accessibility.minTouchTarget),
                    borderBottomColor: colors.line,
                    paddingVertical: spacing.md,
                    gap: spacing.md,
                  },
                ]}
              >
                <View
                  style={[
                    styles.iconBox,
                    { backgroundColor: colors.tint, borderRadius: radii.control },
                  ]}
                >
                  <Ticket size={20} color={colors.accent} strokeWidth={1.85} />
                </View>
                <View style={styles.rowText}>
                  <Text
                    style={[
                      typography.title,
                      { color: colors.ink, includeFontPadding: false },
                    ]}
                  >
                    {selectedVoucher
                      ? `Voucher applied · ${selectedVoucher.voucherCode}`
                      : `Apply reward voucher (${availableVouchers.length} saved)`}
                  </Text>
                  <Text
                    style={[
                      typography.copy,
                      { color: colors.sub, includeFontPadding: false },
                    ]}
                  >
                    {selectedVoucher
                      ? `-${formatLkr(selectedVoucher.discountLkr)} · Tap to remove`
                      : `Save ${formatLkr(availableVouchers[0].discountLkr)} on this visit`}
                  </Text>
                </View>
                <ChevronRight size={19} color={colors.sub} strokeWidth={1.85} />
              </Pressable>
            ) : (
              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: colors.line }}
                onPress={() => router.push(CUSTOMER_FEATURE_ROUTES.rewards)}
                style={[
                  styles.pickerRow,
                  {
                    minHeight: Math.max(66, accessibility.minTouchTarget),
                    borderBottomColor: colors.line,
                    paddingVertical: spacing.md,
                    gap: spacing.md,
                  },
                ]}
              >
                <View
                  style={[
                    styles.iconBox,
                    { backgroundColor: colors.honey, borderRadius: radii.control },
                  ]}
                >
                  <Gift size={20} color={colors.warn} strokeWidth={1.85} />
                </View>
                <View style={styles.rowText}>
                  <Text
                    style={[
                      typography.title,
                      { color: colors.ink, includeFontPadding: false },
                    ]}
                  >
                    Have a reward voucher?
                  </Text>
                  <Text
                    style={[
                      typography.copy,
                      { color: colors.sub, includeFontPadding: false },
                    ]}
                  >
                    Redeem points in Rewards
                  </Text>
                </View>
                <ChevronRight size={19} color={colors.sub} strokeWidth={1.85} />
              </Pressable>
            )}
          </View>

          {/* Price breakdown */}
          <View style={{ gap: spacing.md }}>
            <Text
              style={[
                typography.title,
                { color: colors.ink, includeFontPadding: false },
              ]}
            >
              Price breakdown
            </Text>

            <View style={styles.priceRow}>
              <Text
                style={[
                  typography.copy,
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
                {formatLkr(proposal?.labourLkr)}
              </Text>
            </View>

            <View style={styles.priceRow}>
              <Text
                style={[
                  typography.copy,
                  { color: colors.sub, includeFontPadding: false },
                ]}
              >
                {proposal?.partsLabel || 'Parts'}
              </Text>
              <Text
                style={[
                  typography.strong,
                  { color: colors.ink, includeFontPadding: false },
                ]}
              >
                {formatLkr(proposal?.partsLkr)}
              </Text>
            </View>

            {discountLkr > 0 ? (
              <View style={styles.priceRow}>
                <Text
                  style={[
                    typography.copy,
                    { color: colors.good, includeFontPadding: false },
                  ]}
                >
                  Loyalty voucher
                </Text>
                <Text
                  style={[
                    typography.strong,
                    { color: colors.good, includeFontPadding: false },
                  ]}
                >
                  -{formatLkr(discountLkr)}
                </Text>
              </View>
            ) : null}

            <View style={[styles.divider, { backgroundColor: colors.line }]} />

            <View style={styles.priceRow}>
              <Text
                style={[
                  typography.title,
                  { color: colors.ink, includeFontPadding: false },
                ]}
              >
                Total
              </Text>
              <Text
                style={[
                  typography.amount,
                  { color: colors.ink, includeFontPadding: false },
                ]}
              >
                {formatLkr(finalTotalLkr)}
              </Text>
            </View>
          </View>

          <Text
            style={[
              typography.copy,
              { color: colors.sub, includeFontPadding: false },
            ]}
          >
            We’ll check the slot once more when you book. You can manage
            changes under Bookings.
          </Text>
        </View>

        <CustomerButton
          title="Confirm booking"
          loading={confirming}
          onPress={handleConfirm}
        />
      </View>

      <ChooseVisitSheet
        visible={chooseVisitOpen}
        initialDayId={dayId}
        initialStartTime={startTime}
        onContinue={({ dayId: nextDay, startTime: nextTime }) => {
          setDayId(nextDay);
          setStartTime(nextTime);
        }}
        onClose={() => setChooseVisitOpen(false)}
      />

      <SavedAddressesSheet
        visible={addressSheetOpen}
        onClose={() => setAddressSheetOpen(false)}
      />

      <TimeJustTakenSheet
        visible={Boolean(conflictLabel)}
        nextAvailableLabel={conflictLabel}
        onChooseAnother={() => setChooseVisitOpen(true)}
        onClose={() => setConflictLabel(null)}
      />
    </CustomerScreenLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'space-between',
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
  cardAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 32,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconBox: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
});
