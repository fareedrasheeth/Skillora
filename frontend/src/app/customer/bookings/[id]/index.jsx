import React, { useState } from 'react';
import { View } from 'react-native';
import { CalendarDays, MoreHorizontal } from 'lucide-react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import {
  CustomerButton,
  CustomerHeaderBar,
  JobStatusTimeline,
  ProfessionalSummaryCard,
} from '@/components/customer';
import ManageBookingSheet from '@/features/customer/bookings/ManageBookingSheet';
import MoveVisitSheet from '@/features/customer/bookings/MoveVisitSheet';
import CancelBookingSheet from '@/features/customer/bookings/CancelBookingSheet';
import { CUSTOMER_FEATURE_ROUTES } from '@/navigation/customerRoutes';
import { useCustomerBookings } from '@/hooks/useCustomerBookings';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';
import { useCustomerToast } from '@/context/CustomerToastContext';

/**
 * Visit details entry route wired to Module 4 Manage/Move/Cancel sheets;
 * full live-tracking + work-summary views complete in Module 5 (11-visit-details).
 */
export default function VisitDetailsRoute() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { getBookingById, rescheduleBooking, cancelBooking } =
    useCustomerBookings();
  const { spacing } = useCustomerTheme();
  const { showToast } = useCustomerToast();

  const bookingId = typeof params.id === 'string' ? params.id : 'BK-1842';
  const booking = getBookingById(bookingId);

  const [manageOpen, setManageOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);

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
        style={{
          paddingTop: spacing.xs,
          paddingBottom: spacing.sectionLg,
          gap: spacing.lg,
        }}
      >
        <CustomerHeaderBar
          title="Visit details"
          rightIcon={MoreHorizontal}
          rightAccessibilityLabel="Manage booking"
          onRightPress={() => setManageOpen(true)}
        />

        <ProfessionalSummaryCard
          name={booking?.providerName || 'Nimal Perera'}
          role={`${booking?.categoryName || 'AC repair'} · ${booking?.dateLabel || 'Wed 16 Dec'} · ${booking?.timeRangeLabel || '10:00–11:30'}`}
          verified
          actionLabel={`Message ${(booking?.providerName || 'Nimal').split(' ')[0]}`}
          onActionPress={() =>
            router.push(
              CUSTOMER_FEATURE_ROUTES.serviceChat(
                booking?.conversationId || 'conv-bk-1842'
              )
            )
          }
        />

        <JobStatusTimeline currentStepId="BOOKED" />

        <CustomerButton
          title="Manage booking"
          variant="secondary"
          leftIcon={CalendarDays}
          onPress={() => setManageOpen(true)}
        />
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
