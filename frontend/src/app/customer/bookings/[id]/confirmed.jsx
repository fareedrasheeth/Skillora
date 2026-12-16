import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CheckCheck } from 'lucide-react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import {
  CustomerButton,
  CustomerHeaderBar,
  getInitials,
} from '@/components/customer';
import { formatLkr } from '../../../../../shared/src/customerDiscovery';
import { CUSTOMER_FEATURE_ROUTES } from '@/navigation/customerRoutes';
import { useCustomerBookings } from '@/hooks/useCustomerBookings';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

/**
 * 09-visit-confirmed — booked / Visit confirmed
 */
export default function VisitConfirmedScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { getBookingById } = useCustomerBookings();
  const { colors, typography, radii, spacing } = useCustomerTheme();

  const bookingId = typeof params.id === 'string' ? params.id : 'BK-1842';
  const booking = getBookingById(bookingId);
  const firstName = (booking?.providerName || 'Nimal').split(/\s+/)[0];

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
        <CustomerHeaderBar title="Visit confirmed" />

        <View style={[styles.heroBlock, { gap: spacing.sm }]}>
          <View
            style={[
              styles.checkCircle,
              { backgroundColor: colors.mint, borderRadius: radii.pill },
            ]}
          >
            <CheckCheck size={34} color={colors.good} strokeWidth={2.2} />
          </View>

          <Text
            style={[
              typography.h1,
              styles.centered,
              { color: colors.ink, includeFontPadding: false },
            ]}
          >
            You’re booked!
          </Text>

          <Text
            style={[
              typography.body,
              styles.centered,
              { color: colors.sub, includeFontPadding: false },
            ]}
          >
            {booking?.dateLabel || 'Wed 16 Dec'} ·{' '}
            {booking?.timeRangeLabel || '10:00–11:30'}
          </Text>
        </View>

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
          <View style={[styles.providerRow, { gap: spacing.md }]}>
            <View
              style={[
                styles.avatar,
                { backgroundColor: colors.mint, borderRadius: radii.pill },
              ]}
            >
              <Text
                style={[
                  typography.strong,
                  { color: colors.good, includeFontPadding: false },
                ]}
              >
                {getInitials(booking?.providerName || 'Nimal Perera')}
              </Text>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text
                style={[
                  typography.title,
                  { color: colors.ink, includeFontPadding: false },
                ]}
              >
                {booking?.providerName || 'Nimal Perera'}
              </Text>
              <Text
                style={[
                  typography.copy,
                  { color: colors.sub, includeFontPadding: false },
                ]}
              >
                {booking?.categoryName || 'AC repair'}
              </Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.line }]} />

          <View style={styles.metaRow}>
            <Text style={[typography.copy, { color: colors.sub }]}>Booking</Text>
            <Text style={[typography.strong, { color: colors.ink }]}>
              {booking?.id || bookingId}
            </Text>
          </View>

          <View style={styles.metaRow}>
            <Text style={[typography.copy, { color: colors.sub }]}>Address</Text>
            <Text style={[typography.strong, { color: colors.ink }]}>
              {booking?.addressLine || '18 Temple Road'}
            </Text>
          </View>

          <View style={styles.metaRow}>
            <Text style={[typography.copy, { color: colors.sub }]}>
              Agreed total
            </Text>
            <Text style={[typography.strong, { color: colors.ink }]}>
              {formatLkr(booking?.totalLkr ?? 4500)}
            </Text>
          </View>
        </View>

        <View style={{ gap: spacing.md }}>
          <CustomerButton
            title={`Message ${firstName}`}
            variant="secondary"
            onPress={() =>
              router.push(
                CUSTOMER_FEATURE_ROUTES.serviceChat(
                  booking?.conversationId || 'conv-bk-1842'
                )
              )
            }
          />
          <CustomerButton
            title="Track my visit"
            onPress={() =>
              router.replace(
                CUSTOMER_FEATURE_ROUTES.visitDetails(booking?.id || bookingId)
              )
            }
          />
        </View>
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
  checkCircle: {
    width: 76,
    height: 76,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  centered: {
    textAlign: 'center',
  },
  card: {
    borderWidth: 1,
  },
  providerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
});
