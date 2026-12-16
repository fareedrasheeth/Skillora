import React from 'react';
import { CustomerBottomSheet, CustomerButton, CustomerInput } from '@/components/customer';

/**
 * WorkEvidenceSheet — matches 04-android-customer/sheets/44-work-evidence.png
 */
function WorkEvidenceSheet({
  visible,
  bookingId = 'BK-1842',
  timestampLabel = '16 Dec, 11:22',
  fileName = 'Service report.pdf',
  summaryText = 'Drain flow tested · No leak found',
  onClose,
}) {
  return (
    <CustomerBottomSheet
      visible={visible}
      title="Work evidence"
      subtitle={`${bookingId} · ${timestampLabel}`}
      onClose={onClose}
    >
      <CustomerInput
        name="workEvidence"
        label={fileName}
        value={summaryText}
        editable={false}
      />

      <CustomerButton title="Close" onPress={onClose} />
    </CustomerBottomSheet>
  );
}

export default WorkEvidenceSheet;
