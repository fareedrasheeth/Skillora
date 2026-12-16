import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MessageCircle, MoreHorizontal } from 'lucide-react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import {
  ConnectionStatusBanner,
  CustomerButton,
  CustomerHeaderBar,
  JobStatusTimeline,
  getInitials,
} from '@/components/customer';
import ManageBookingSheet from '@/features/customer/bookings/ManageBookingSheet';
import MoveVisitSheet from '@/features/customer/bookings/MoveVisitSheet';
import CancelBookingSheet from '@/features/customer/bookings/CancelBookingSheet';
import { buildWorkTimeline } from '../../../../../shared/src/customerTracking';
import { CUSTOMER_FEATURE_ROUTES } from '@/navigation/customerRoutes';
import { useCustomerBookings } from '@/hooks/useCustomerBookings';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';
import { useCustomerToast } from '@/context/CustomerToastContext';

/**
 * 11-visit-details — track / Visit details
 */
export default function VisitDetailsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { getBookingById, rescheduleBooking, cancelBooking } =
    useCustomerBookings();
  const { colors, typography, radii, spacing, accessibility } = useCustomerTheme();
  const { showToast } = useCustomerToast();

  const bookingId = typeof params.id === 'string' ? params.id : 'BK-1842';
  const booking = getBookingById(bookingId);

  const [manageOpen, setManageOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);

  const firstName = (booking?.providerName || 'Nimal').split(/\s+/)[0];
  const timelineSteps = buildWorkTimeline(booking?.workStatus || 'ON_THE_WAY');

  const headline =
    booking?.status === 'Cancelled'
      ? 'Booking cancelled'
      : booking?.workStatus === 'COMPLETED'
        ? 'Work is complete'
        : `${firstName} is on the way`;

  async function handleMove({ dayId, startTime }) {
    const moved = await rescheduleBooking(booking.id, { dayId, startTime });
    showToast(`Moved to ${moved.day.fullLabel} at ${startTime}`);
  }

  async function handleConfirmCancel() {
    await cancelBooking(booking.id);
    showToast('Booking cancelled');
    router.back();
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
            title="Visit details"
            rightIcon={MoreHorizontal}
            rightAccessibilityLabel="Manage booking"
            onRightPress={() => setManageOpen(true)}
          />

          <ConnectionStatusBanner />

          <View style={{ gap: spacing.xs }}>
            <Text
              style={[
                typography.h1,
                { color: colors.ink, includeFontPadding: false },
              ]}
            >
              {headline}
            </Text>
            <Text
              style={[
                typography.copy,
                { color: colors.sub, includeFontPadding: false },
              ]}
            >
              Arriving around {booking?.startTime || '10:00'} ·{' '}
              {booking?.id || bookingId}
            </Text>
          </View>

          {/* Provider card with violet chat icon button matching 11-visit-details.png */}
          <View
            style={[
              styles.providerCard,
              {
                backgroundColor: colors.tint,
                borderRadius: radii.surface,
                padding: spacing.lg,
                gap: spacing.md,
              },
            ]}
          >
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

            <View style={styles.providerInfo}>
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

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Message ${firstName}`}
              onPress={() =>
                router.push(
                  CUSTOMER_FEATURE_ROUTES.serviceChat(
                    booking?.conversationId || 'conv-bk-1842'
                  )
                )
              }
              style={[
                styles.chatButton,
                {
                  width: accessibility.minTouchTarget,
                  height: accessibility.minTouchTarget,
                  borderRadius: radii.pill,
                  backgroundColor: colors.accent,
                },
              ]}
            >
              <MessageCircle size={20} color={colors.white} strokeWidth={2} />
            </Pressable>
          </View>

          <View style={{ gap: spacing.lg }}>
            <Text
              style={[
                typography.title,
                { color: colors.ink, includeFontPadding: false },
              ]}
            >
              Live updates
            </Text>
            <JobStatusTimeline steps={timelineSteps} />
          </View>
        </View>

        <View style={{ gap: spacing.md }}>
          <CustomerButton
            title="Manage booking"
            variant="secondary"
            onPress={() => setManageOpen(true)}
          />
          <CustomerButton
            title="View work summary"
            onPress={() =>
              router.push(
                CUSTOMER_FEATURE_ROUTES.checkWork(
                  booking?.workOrderId || 'WO-904'
                )
              )
            }
          />
        </View>
      </View>

      <ManageBookingSheet
        visible={manageOpen}
        booking={booking}
        onReschedule={() => setMoveOpen(true)}
        onMessageProvider={() =>
          router.push(
            CUSTOMER_FEATURE_ROUTES.serviceChat(
              booking?.conversationId || 'conv-bk-1842'
            )
          )
        }
        onGetHelp={() => router.push(CUSTOMER_FEATURE_ROUTES.helpCentre)}
        onCancelBooking={() => setCancelOpen(true)}
        onClose={() => setManageOpen(false)}
      />

      <MoveVisitSheet
        visible={moveOpen}
        booking={booking}
        onMove={handleMove}
        onClose={() => setMoveOpen(false)}
      />

      <CancelBookingSheet
        visible={cancelOpen}
        booking={booking}
        onConfirmCancel={handleConfirmCancel}
        onClose={() => setCancelOpen(false)}
      />
    </CustomerScreenLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  providerCard: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  providerInfo: {
    flex: 1,
    gap: 2,
  },
  chatButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
