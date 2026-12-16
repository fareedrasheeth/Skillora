import React, { useState } from 'react';
import { CustomerBottomSheet, CustomerButton, CustomerInput } from '@/components/customer';

function UrgentHelpForm({ initialPhone = '+94 77 123 4567', onConfirm, onClose }) {
  const [phone, setPhone] = useState(initialPhone);
  const [errorMessage, setErrorMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleConfirm() {
    if (!phone || phone.trim().length < 9) {
      setErrorMessage('Enter a valid contact number for urgent dispatch.');
      return;
    }
    setErrorMessage(null);
    setSubmitting(true);
    try {
      await onConfirm?.(phone.trim());
      onClose?.();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <CustomerInput
        name="contactPhone"
        label="Confirm contact number"
        placeholder="+94 77 123 4567"
        value={phone}
        onChangeText={(text) => {
          setPhone(text);
          if (errorMessage) {
            setErrorMessage(null);
          }
        }}
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        errorMessage={errorMessage}
      />

      <CustomerButton
        title="Send urgent request"
        loading={submitting}
        onPress={handleConfirm}
      />
    </>
  );
}

/**
 * UrgentHelpSheet — matches 04-android-customer/sheets/43-request-urgent-help.png
 * Triggers Toast 61-urgent-request-sent.png
 */
function UrgentHelpSheet({ visible, initialPhone, onConfirm, onClose }) {
  return (
    <CustomerBottomSheet
      visible={visible}
      title="Request urgent help"
      subtitle="Nearby providers can respond sooner."
      onClose={onClose}
    >
      {visible ? (
        <UrgentHelpForm
          initialPhone={initialPhone}
          onConfirm={onConfirm}
          onClose={onClose}
        />
      ) : null}
    </CustomerBottomSheet>
  );
}

export default UrgentHelpSheet;
