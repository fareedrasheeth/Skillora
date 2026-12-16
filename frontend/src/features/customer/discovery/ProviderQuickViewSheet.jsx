import React from 'react';
import { CustomerBottomSheet, CustomerButton, CustomerInput } from '@/components/customer';
import { formatLkr } from '../../../../shared/src/customerDiscovery';

/**
 * ProviderQuickViewSheet — matches 04-android-customer/sheets/37-sahan-dias.png
 */
function ProviderQuickViewSheet({
  visible,
  provider,
  ctaLabel = 'Back to comparison',
  onCtaPress,
  onClose,
}) {
  if (!provider) {
    return null;
  }

  const quote = provider.sampleQuote || {
    labourLkr: provider.startingPriceLkr || 3500,
    partsLkr: 0,
    totalLkr: provider.startingPriceLkr || 3500,
    warrantyDays: 14,
  };

  return (
    <CustomerBottomSheet
      visible={visible}
      title={provider.name}
      subtitle={`${provider.tradeName} · ${quote.warrantyDays} days of cover`}
      onClose={onClose}
    >
      <CustomerInput
        name="quoteBreakdown"
        label={`Labour ${Number(quote.labourLkr).toLocaleString('en-US')}   /   Parts ${Number(quote.partsLkr).toLocaleString('en-US')}`}
        value={`Total ${formatLkr(quote.totalLkr)}`}
        editable={false}
      />

      <CustomerButton
        title={ctaLabel}
        onPress={() => {
          onClose?.();
          onCtaPress?.(provider);
        }}
      />
    </CustomerBottomSheet>
  );
}

export default ProviderQuickViewSheet;
