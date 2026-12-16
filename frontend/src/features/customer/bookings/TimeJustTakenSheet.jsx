import React from 'react';
import { CustomerBottomSheet, CustomerButton, CustomerInput } from '@/components/customer';

/**
 * TimeJustTakenSheet — matches 04-android-customer/sheets/55-time-just-taken.png
 */
function TimeJustTakenSheet({
  visible,
  nextAvailableLabel = 'Wed 16 Dec · 13:00',
  onChooseAnother,
  onClose,
}) {
  return (
    <CustomerBottomSheet
      visible={visible}
      title="Time just taken"
      subtitle="Your previous booking is unchanged."
      onClose={onClose}
    >
      <CustomerInput
        name="nextAvailableTime"
        label="Next available time"
        value={nextAvailableLabel}
        editable={false}
      />

      <CustomerButton
        title="Choose another time"
        onPress={() => {
          onClose?.();
          onChooseAnother?.();
        }}
      />
    </CustomerBottomSheet>
  );
}

export default TimeJustTakenSheet;
