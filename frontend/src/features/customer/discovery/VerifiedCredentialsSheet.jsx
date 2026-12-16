import React from 'react';
import { CustomerBottomSheet, CustomerButton, CustomerInput } from '@/components/customer';

/**
 * VerifiedCredentialsSheet — matches 04-android-customer/sheets/39-verified-credentials.png
 */
function VerifiedCredentialsSheet({ visible, credentials = [], onClose }) {
  const primary = credentials[0] || {
    field: 'Refrigeration & AC',
    qualification: 'NVQ Level 4',
  };

  return (
    <CustomerBottomSheet
      visible={visible}
      title="Verified credentials"
      subtitle="Reviewed by Skillora"
      onClose={onClose}
    >
      {credentials.length > 0 ? (
        credentials.map((cred, index) => (
          <CustomerInput
            key={cred.id || `${cred.field}-${index}`}
            name={`credential-${index}`}
            label={cred.field || cred.title}
            value={cred.qualification || cred.issuer}
            editable={false}
          />
        ))
      ) : (
        <CustomerInput
          name="credential-default"
          label={primary.field}
          value={primary.qualification}
          editable={false}
        />
      )}

      <CustomerButton title="Close" onPress={onClose} />
    </CustomerBottomSheet>
  );
}

export default VerifiedCredentialsSheet;
