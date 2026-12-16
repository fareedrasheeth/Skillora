import React from 'react';
import { CustomerBottomSheet, CustomerButton, CustomerInput } from '@/components/customer';

/**
 * SavedProviderSheet — matches 04-android-customer/sheets/38-saved.png
 */
function SavedProviderSheet({ visible, providerName, area, isSaved = true, onClose }) {
  const firstName = String(providerName || 'This professional').trim().split(' ')[0];

  return (
    <CustomerBottomSheet
      visible={visible}
      title={isSaved ? 'Saved' : 'Removed from saved'}
      subtitle={
        isSaved
          ? `${firstName} is in your saved list.`
          : `${firstName} was removed from your saved list.`
      }
      onClose={onClose}
    >
      <CustomerInput
        name="savedLocation"
        label="Location"
        value={area || 'Nugegoda'}
        editable={false}
      />

      <CustomerButton title="Done" onPress={onClose} />
    </CustomerBottomSheet>
  );
}

export default SavedProviderSheet;
