import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight, Scale } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import {
  CustomerButton,
  CustomerHeaderBar,
  CustomerInput,
} from '@/components/customer';
import FormErrorBanner from '@/features/customer/auth/FormErrorBanner';
import ResetPasswordSheet from '@/features/customer/auth/ResetPasswordSheet';
import { validateSignInForm } from '../../../../shared/src/customerAuth';
import {
  CUSTOMER_AUTH_ROUTES,
  CUSTOMER_TAB_ROUTES,
} from '@/navigation/customerRoutes';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

/**
 * 24-sign-in — login / Sign in
 */
export default function CustomerSignInScreen() {
  const router = useRouter();
  const { signIn, suspensionRef } = useCustomerAuth();
  const { colors, typography, radii, spacing, accessibility } = useCustomerTheme();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [banner, setBanner] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [resetSheetOpen, setResetSheetOpen] = useState(false);

  function clearFieldError(field) {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (banner) {
      setBanner(null);
    }
  }

  async function handleSignIn() {
    const check = validateSignInForm({ email, password });
    if (!check.valid) {
      setFieldErrors(check.fieldErrors);
      setBanner({
        title: check.fieldErrors.email
          ? 'Check your email address'
          : 'Enter your password',
        message: 'Check your details and try signing in again.',
      });
      return;
    }

    setFieldErrors({});
    setBanner(null);
    setSubmitting(true);
    try {
      await signIn({ email, password });
      router.replace(CUSTOMER_TAB_ROUTES.home);
    } catch (err) {
      if (err?.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
        setFieldErrors(err.fieldErrors);
      }
      setBanner({
        title:
          err?.code === 'ACCOUNT_SUSPENDED'
            ? 'Account suspended'
            : 'Unable to sign in',
        message:
          err?.message ||
          'Check your email and password, or reset your password below.',
      });
    } finally {
      setSubmitting(false);
    }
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
          <CustomerHeaderBar title="Sign in" />

          <View style={{ gap: spacing.xs + 2 }}>
            <Text
              style={[
                typography.h1,
                { color: colors.ink, includeFontPadding: false },
              ]}
            >
              Welcome back
            </Text>
            <Text
              style={[
                typography.body,
                { color: colors.sub, includeFontPadding: false },
              ]}
            >
              Continue with your Skillora account.
            </Text>
          </View>

          {banner ? (
            <FormErrorBanner title={banner.title} message={banner.message} />
          ) : null}

          <View style={{ gap: spacing.lg }}>
            <CustomerInput
              name="email"
              label="Email"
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
              autoComplete="password"
              textContentType="password"
              returnKeyType="done"
              onSubmitEditing={handleSignIn}
              fieldErrors={fieldErrors}
            />

            <View style={styles.forgotRow}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setResetSheetOpen(true)}
                style={[
                  styles.forgotButton,
                  { minHeight: accessibility.minTouchTarget - 6 },
                ]}
              >
                <Text
                  style={[
                    typography.ui,
                    { color: colors.accent, includeFontPadding: false },
                  ]}
                >
                  Forgot password?
                </Text>
              </Pressable>
            </View>

            <CustomerButton
              title="Sign in"
              loading={submitting}
              onPress={handleSignIn}
            />
          </View>
        </View>

        <View style={{ gap: spacing.lg }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Appeal a suspension"
            android_ripple={{ color: colors.line }}
            onPress={() =>
              router.push({
                pathname: CUSTOMER_AUTH_ROUTES.appealSuspension,
                params: suspensionRef ? { ref: suspensionRef } : undefined,
              })
            }
            style={({ pressed }) => [
              styles.appealRow,
              {
                borderBottomColor: colors.line,
                paddingVertical: spacing.md,
                gap: spacing.md,
                opacity: pressed ? 0.82 : 1,
              },
            ]}
          >
            <View
              style={[
                styles.appealIconBox,
                { backgroundColor: colors.peach, borderRadius: radii.control },
              ]}
            >
              <Scale size={20} color={colors.bad} strokeWidth={1.85} />
            </View>
            <View style={styles.appealText}>
              <Text
                style={[
                  typography.strong,
                  { color: colors.ink, includeFontPadding: false },
                ]}
              >
                Appeal a suspension
              </Text>
              <Text
                style={[
                  typography.copy,
                  { color: colors.sub, includeFontPadding: false },
                ]}
              >
                Use the reference you received
              </Text>
            </View>
            <ChevronRight size={18} color={colors.sub} strokeWidth={1.85} />
          </Pressable>

          <CustomerButton
            title="Create an account"
            variant="secondary"
            onPress={() => router.push(CUSTOMER_AUTH_ROUTES.register)}
          />
        </View>
      </View>

      <ResetPasswordSheet
        visible={resetSheetOpen}
        initialEmail={email}
        onClose={() => setResetSheetOpen(false)}
      />
    </CustomerScreenLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  forgotRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    marginTop: -6,
  },
  forgotButton: {
    justifyContent: 'center',
  },
  appealRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  appealIconBox: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appealText: {
    flex: 1,
    gap: 2,
  },
});
