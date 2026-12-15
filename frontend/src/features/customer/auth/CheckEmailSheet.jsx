import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CustomerBottomSheet, CustomerButton, CustomerInput } from '@/components/customer';
import { validateVerificationCode } from '../../../../shared/src/customerAuth';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';
import { useCustomerToast } from '@/context/CustomerToastContext';

function CheckEmailForm({ email, onVerified, onClose }) {
  const { verifyEmailCode } = useCustomerAuth();
  const { colors, typography, spacing } = useCustomerTheme();
  const { showToast } = useCustomerToast();

  const [code, setCode] = useState('');
  const [errorMessage, setErrorMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleVerify() {
    const codeErr = validateVerificationCode(code);
    if (codeErr) {
      setErrorMessage(codeErr);
      return;
    }

    setErrorMessage(null);
    setSubmitting(true);
    try {
      await verifyEmailCode({ email, code });
      onClose?.();
      onVerified?.();
    } catch (err) {
      setErrorMessage(
        err?.fieldErrors?.code ||
          err?.message ||
          'That verification code did not match. Try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleResend() {
    showToast(`Sent a new code to ${email || 'your email'}`, { tone: 'info' });
  }

  return (
    <>
      <CustomerInput
        name="verificationCode"
        label="Verification code"
        placeholder="4 8 1 2 9 6"
        value={code}
        onChangeText={(text) => {
          setCode(text);
          if (errorMessage) {
            setErrorMessage(null);
          }
        }}
        keyboardType="number-pad"
        autoCapitalize="none"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={11}
        returnKeyType="done"
        onSubmitEditing={handleVerify}
        errorMessage={errorMessage}
      />

      <View style={[styles.resendRow, { marginTop: -spacing.xs }]}>
        <Pressable
          accessibilityRole="button"
          onPress={handleResend}
          style={styles.resendBtn}
        >
          <Text
            style={[
              typography.ui,
              { color: colors.accent, includeFontPadding: false },
            ]}
          >
            Resend code
          </Text>
        </Pressable>
      </View>

      <CustomerButton
        title="Verify & continue"
        loading={submitting}
        onPress={handleVerify}
      />
    </>
  );
}

/**
 * CheckEmailSheet — matches 04-android-customer/sheets/53-check-your-email.png
 */
function CheckEmailSheet({ visible, email, onVerified, onClose }) {
  return (
    <CustomerBottomSheet
      visible={visible}
      title="Check your email"
      subtitle={`Enter the code sent to ${email || 'anjali@example.com'}.`}
      onClose={onClose}
    >
      {visible ? (
        <CheckEmailForm
          email={email}
          onVerified={onVerified}
          onClose={onClose}
        />
      ) : null}
    </CustomerBottomSheet>
  );
}

export default CheckEmailSheet;

const styles = StyleSheet.create({
  resendRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
  },
  resendBtn: {
    minHeight: 40,
    justifyContent: 'center',
  },
});
