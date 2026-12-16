import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ArrowRight,
  ChevronRight,
  FileCheck2,
  Scale,
  ShieldCheck,
  Wallet,
} from 'lucide-react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import {
  CustomerButton,
  CustomerHeaderBar,
  StatusBadge,
} from '@/components/customer';
import { CategoryIcon } from '@/features/customer/discovery/categoryIcons';
import WorkEvidenceSheet from '@/features/customer/tracking/WorkEvidenceSheet';
import ServiceReceiptSheet from '@/features/customer/tracking/ServiceReceiptSheet';
import RateServiceSheet from '@/features/customer/reviews/RateServiceSheet';
import {
  findCategoryBySlugOrName,
  formatLkr,
} from '../../../../../shared/src/customerDiscovery';
import { CUSTOMER_FEATURE_ROUTES } from '@/navigation/customerRoutes';
import { useCustomerBookings } from '@/hooks/useCustomerBookings';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

function SummaryActionRow({
  icon: Icon,
  iconBg,
  iconColor,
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
          minHeight: Math.max(66, accessibility.minTouchTarget),
          borderBottomColor: colors.line,
          paddingVertical: spacing.md,
          gap: spacing.md,
          opacity: pressed ? 0.84 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.iconBox,
          { backgroundColor: iconBg, borderRadius: radii.control },
        ]}
      >
        <Icon size={20} color={iconColor} strokeWidth={1.85} />
      </View>
      <View style={styles.rowText}>
        <Text
          style={[
            typography.title,
            { color: colors.ink, includeFontPadding: false },
          ]}
        >
          {title}
        </Text>
        <Text
          style={[
            typography.copy,
            { color: colors.sub, includeFontPadding: false },
          ]}
        >
          {subtitle}
        </Text>
      </View>
      <ChevronRight size={19} color={colors.sub} strokeWidth={1.85} />
    </Pressable>
  );
}

/**
 * 12-check-the-work — complete / Check the work
 */
export default function CheckWorkScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { getBookingById, getReviewForWorkOrder } = useCustomerBookings();
  const { colors, typography, radii, spacing } = useCustomerTheme();

  const workOrderId = typeof params.id === 'string' ? params.id : 'WO-904';
  const booking = getBookingById(workOrderId);
  const existingReview = getReviewForWorkOrder(workOrderId);

  const [evidenceOpen, setEvidenceOpen] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [rateOpen, setRateOpen] = useState(false);

  const cat = findCategoryBySlugOrName(booking?.categorySlug || 'ac-repair');
  const firstName = (booking?.providerName || 'Nimal').split(/\s+/)[0];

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
          <CustomerHeaderBar title="Check the work" />

          <View
            style={[
              styles.card,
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
                  {booking?.categoryName || 'AC repair'}
                </Text>
              </View>
              <StatusBadge label="Finished" tone="good" />
            </View>

            <Text
              style={[
                typography.copy,
                { color: colors.sub, includeFontPadding: false },
              ]}
            >
              16 December · {booking?.id || 'BK-1842'}
            </Text>

            <View style={[styles.divider, { backgroundColor: colors.line }]} />

            <Pressable
              accessibilityRole="button"
              onPress={() =>
                router.push(
                  CUSTOMER_FEATURE_ROUTES.visitDetails(booking?.id || 'BK-1842')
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

          <View style={{ gap: spacing.sm }}>
            <Text
              style={[
                typography.title,
                { color: colors.ink, includeFontPadding: false },
              ]}
            >
              {firstName}’s service note
            </Text>
            <Text
              style={[
                typography.body,
                { color: colors.sub, includeFontPadding: false },
              ]}
            >
              Cleared a blocked drain and fitted a new hose. Water flow tested
              for 15 minutes.
            </Text>
          </View>

          <View>
            <SummaryActionRow
              icon={FileCheck2}
              iconBg={colors.mint}
              iconColor={colors.good}
              title="Service report.pdf"
              subtitle={`Attached by ${firstName} · 11:22`}
              onPress={() => setEvidenceOpen(true)}
            />
            <SummaryActionRow
              icon={Wallet}
              iconBg={colors.sky}
              iconColor={colors.blue}
              title={formatLkr(booking?.totalLkr ?? 4500)}
              subtitle="Agreed total · View receipt"
              onPress={() => setReceiptOpen(true)}
            />
            <SummaryActionRow
              icon={ShieldCheck}
              iconBg={colors.tint}
              iconColor={colors.accent}
              title="Request warranty work"
              subtitle={`${booking?.warrantyDays ?? 30}-day cover`}
              onPress={() =>
                router.push(
                  CUSTOMER_FEATURE_ROUTES.warrantyRequest(workOrderId)
                )
              }
            />
            <SummaryActionRow
              icon={Scale}
              iconBg={colors.peach}
              iconColor={colors.bad}
              title="Raise a dispute"
              subtitle="Send evidence for review"
              onPress={() =>
                router.push(CUSTOMER_FEATURE_ROUTES.reportIssue(workOrderId))
              }
            />
          </View>
        </View>

        <CustomerButton
          title={existingReview ? 'View your review' : 'Approve & review'}
          variant={existingReview ? 'secondary' : 'primary'}
          onPress={() => setRateOpen(true)}
        />
      </View>

      <WorkEvidenceSheet
        visible={evidenceOpen}
        bookingId={booking?.id || 'BK-1842'}
        onClose={() => setEvidenceOpen(false)}
      />

      <ServiceReceiptSheet
        visible={receiptOpen}
        bookingId={booking?.id || 'BK-1842'}
        providerName={booking?.providerName || 'Nimal Perera'}
        labourLkr={booking?.labourLkr ?? 3000}
        partsLkr={booking?.partsLkr ?? 1500}
        totalLkr={booking?.totalLkr ?? 4500}
        onClose={() => setReceiptOpen(false)}
      />

      <RateServiceSheet
        visible={rateOpen}
        workOrderId={workOrderId}
        categoryName={booking?.categoryName || 'AC repair'}
        providerName={booking?.providerName || 'Nimal Perera'}
        onClose={() => setRateOpen(false)}
      />
    </CustomerScreenLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  card: {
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
  row: {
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
});
