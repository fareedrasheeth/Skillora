import React from 'react';
import { CustomerBottomSheet, CustomerButton, CustomerInput } from '@/components/customer';
import { formatLkr } from '../../../../shared/src/customerDiscovery';

/**
 * ServiceReceiptSheet — matches 04-android-customer/sheets/45-service-receipt.png
 */
function ServiceReceiptSheet({
  visible,
  bookingId = 'BK-1842',
  providerName = 'Nimal Perera',
  labourLkr = 3000,
  partsLkr = 1500,
  totalLkr = 4500,
  paymentStatusLabel = 'Payment recorded',
  onClose,
}) {
  return (
    <CustomerBottomSheet
      visible={visible}
      title="Service receipt"
      subtitle={`${bookingId} · ${providerName}`}
      onClose={onClose}
    >
      <CustomerInput
        name="serviceReceipt"
        label={`Labour ${Number(labourLkr).toLocaleString('en-US')}   /   Parts ${Number(partsLkr).toLocaleString('en-US')}`}
        value={`${formatLkr(totalLkr)} · ${paymentStatusLabel}`}
        editable={false}
      />

      <CustomerButton title="Done" onPress={onClose} />
    </CustomerBottomSheet>
  );
}

export default ServiceReceiptSheet;
