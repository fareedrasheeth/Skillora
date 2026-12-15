import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import {
  CustomerButton,
  CustomerHeaderBar,
  CustomerInput,
  SegmentedControl,
} from '@/components/customer';
import FormErrorBanner from '@/features/customer/auth/FormErrorBanner';
import CheckEmailSheet from '@/features/customer/auth/CheckEmailSheet';
import {
  CUSTOMER_ROLES,
  validateRegistrationForm,
} from '../../../../shared/src/customerAuth';
import { CUSTOMER_TAB_ROUTES } from '@/navigation/customerRoutes';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';
import { useCustomerToast } from '@/context/CustomerToastContext';

const ROLE_OPTIONS = [
  { value: CUSTOMER_ROLES.CUSTOMER, label: 'Book help' },
  { value: CUSTOMER_ROLES.PROFESSIONAL, label: 'Offer skills' },
  { value: CUSTOMER_ROLES.COMPANY, label: 'Hire a team' },
];

/**
 * 31-create-an-account — join / Create an account
 */
export default function CustomerRegisterScreen() {
  const router = useRouter();
  const { registerAccount } = useCustomerAuth();
  const { colors, typography, spacing } = useCustomerTheme();
  const { showToast } = useCustomerToast();

  const [role, setRole] = useState(CUSTOMER_ROLES.CUSTOMER);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [banner, setBanner] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [verifySheetOpen, setVerifySheetOpen] = useState(false);

  function clearFieldError(field) {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (banner) {
      setBanner(null);
    }
  }

  function handleRoleChange(nextRole) {
    setRole(nextRole);
    if (nextRole !== CUSTOMER_ROLES.CUSTOMER) {
      showToast('Customer portal uses Book help — role saved for registration', {
        tone: 'info',
      });
    }
  }

  async function handleSendCode() {
    const check = validateRegistrationForm({
      fullName,
      email,
      phone,
      password,
    });

    if (!check.valid) {
      setFieldErrors(check.fieldErrors);
      setBanner({
        title: check.bannerTitle,
        message: check.bannerBody,
      });
      return;
    }

    setFieldErrors({});
    setBanner(null);
    setSubmitting(true);
    try {
      await registerAccount({ fullName, email, phone, password, role });
      setVerifySheetOpen(true);
    } catch (err) {
      if (err?.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
        setFieldErrors(err.fieldErrors);
      }
      setBanner({
        title: 'Unable to create account',
        message:
          err?.message ||
          'Your details are saved here while you review and try again.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  function handleVerified() {
    showToast(`Welcome, ${fullName.trim().split(' ')[0] || 'there'}!`);
    router.replace(CUSTOMER_TAB_ROUTES.home);
  }

  return (
    <CustomerScreenLayout scrollable>
      <View
        style={[
          styles.container,
          {
            paddingTop: spacing.xs,
            paddingBottom: spacing.sectionSm,
            gap: spacing.sectionSm,
          },
        ]}
      >
        <View style={{ gap: spacing.lg }}>
          <CustomerHeaderBar title="Create an account" />

          <View style={{ gap: spacing.sm + 2 }}>
            <Text
              style={[
                typography.title,
                { color: colors.ink, includeFontPadding: false },
              ]}
            >
              I’m here to
            </Text>
            <SegmentedControl
              options={ROLE_OPTIONS}
              value={role}
              onChange={handleRoleChange}
            />
          </View>

          {banner ? (
            <FormErrorBanner title={banner.title} message={banner.message} />
          ) : null}

          <View style={{ gap: spacing.lg }}>
            <CustomerInput
              name="fullName"
              label="Full name"
              placeholder="Anjali Fernando"
              value={fullName}
              onChangeText={(text) => {
                setFullName(text);
                clearFieldError('fullName');
              }}
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              returnKeyType="next"
              fieldErrors={fieldErrors}
            />

            <CustomerInput
              name="email"
              label="Email address"
              placeholder="anjali@example.com"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                clearFieldError('email');
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              fieldErrors={fieldErrors}
            />

            <CustomerInput
              name="phone"
              label="Phone"
              placeholder="+94 77 123 4567"
              value={phone}
              onChangeText={(text) => {
                setPhone(text);
                clearFieldError('phone');
              }}
              keyboardType="phone-pad"
              autoCapitalize="none"
              autoComplete="tel"
              textContentType="telephoneNumber"
              returnKeyType="next"
              fieldErrors={fieldErrors}
            />

            <CustomerInput
              name="password"
              label="Password"
              placeholder="••••••••••••"
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                clearFieldError('password');
              }}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="done"
              onSubmitEditing={handleSendCode}
              fieldErrors={fieldErrors}
            />
          </View>

          <Text
            style={[
              typography.copy,
              { color: colors.sub, includeFontPadding: false },
            ]}
          >
            Verify your email to finish setting up your profile.
          </Text>
        </View>

        <CustomerButton
          title="Send verification code"
          loading={submitting}
          onPress={handleSendCode}
        />
      </View>

      <CheckEmailSheet
        visible={verifySheetOpen}
        email={email.trim()}
        onVerified={handleVerified}
        onClose={() => setVerifySheetOpen(false)}
      />
    </CustomerScreenLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
});
