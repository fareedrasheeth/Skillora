import React, { useState } from 'react';
import { CustomerBottomSheet, CustomerButton, CustomerInput } from '@/components/customer';

/**
 * CancelBookingSheet — matches 04-android-customer/sheets/54-cancel-your-booking.png
 * Triggers Toast 66-booking-cancelled.png
 */
function CancelBookingSheet({ visible, booking, onConfirmCancel, onClose }) {
  const [cancelling, setCancelling] = useState(false);

  async function handleCancel() {
    setCancelling(true);
    try {
      await onConfirmCancel?.();
      onClose?.();
    } finally {
      setCancelling(false);
    }
  }

  return (
    <CustomerBottomSheet
      visible={visible}
      title="Cancel your booking?"
      subtitle="This releases your confirmed time."
      onClose={onClose}
    >
      <CustomerInput
        name="cancelBookingSummary"
        label={`${booking?.id || 'BK-1842'} · Within free cancellation`}
        value={`${booking?.dateLabel || 'Wed 16 Dec'} · ${booking?.startTime || '10:00'}`}
        editable={false}
      />

      <CustomerButton
        title="Cancel booking"
        variant="destructive"
        loading={cancelling}
        onPress={handleCancel}
      />
    </CustomerBottomSheet>
  );
}

export default CancelBookingSheet;
