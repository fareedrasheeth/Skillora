import React, { useState } from 'react';
import { CustomerBottomSheet, CustomerButton, CustomerInput } from '@/components/customer';
import { validateEmail } from '../../../../shared/src/customerAuth';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';
import { useCustomerToast } from '@/context/CustomerToastContext';

function ResetPasswordForm({ initialEmail, onClose }) {
  const { requestPasswordReset } = useCustomerAuth();
  const { showToast } = useCustomerToast();

  const [email, setEmail] = useState(initialEmail || '');
  const [errorMessage, setErrorMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    const emailErr = validateEmail(email);
    if (emailErr) {
      setErrorMessage(emailErr);
      return;
    }

    setErrorMessage(null);
    setSubmitting(true);
    try {
      await requestPasswordReset({ email });
      onClose?.();
      showToast('Check your inbox for the reset link');
    } catch (err) {
      setErrorMessage(err?.message || 'Unable to send reset link right now.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <CustomerInput
        name="accountEmail"
        label="Account email"
        placeholder="anjali@example.com"
        value={email}
        onChangeText={(text) => {
          setEmail(text);
          if (errorMessage) {
            setErrorMessage(null);
          }
        }}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="send"
        onSubmitEditing={handleSubmit}
        errorMessage={errorMessage}
      />

      <CustomerButton
        title="Send reset link"
        loading={submitting}
        onPress={handleSubmit}
      />
    </>
  );
}

/**
 * ResetPasswordSheet — matches 04-android-customer/sheets/51-reset-password.png
 * Triggers Toast 64-check-your-inbox-for-the-reset-link.png
 */
function ResetPasswordSheet({ visible, initialEmail = '', onClose }) {
  return (
    <CustomerBottomSheet
      visible={visible}
      title="Reset password"
      subtitle="We’ll send a secure recovery link."
      onClose={onClose}
    >
      {visible ? (
        <ResetPasswordForm initialEmail={initialEmail} onClose={onClose} />
      ) : null}
    </CustomerBottomSheet>
  );
}

export default ResetPasswordSheet;
