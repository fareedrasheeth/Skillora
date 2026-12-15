import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import { CustomerButton } from '@/components/customer';
import {
  SkilloraBrandLockup,
  SkilloraHouseIllustration,
} from '@/features/customer/auth/SkilloraBrandAssets';
import { CUSTOMER_AUTH_ROUTES } from '@/navigation/customerRoutes';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

/**
 * 23-welcome — access / Welcome
 */
export default function CustomerWelcomeScreen() {
  const router = useRouter();
  const { colors, typography, spacing } = useCustomerTheme();

  return (
    <CustomerScreenLayout scrollable>
      <View
        style={[
          styles.container,
          {
            paddingTop: spacing.lg,
            paddingBottom: spacing.sectionSm,
            gap: spacing.sectionSm,
          },
        ]}
      >
        <SkilloraBrandLockup />

        <View style={styles.heroWrap}>
          <SkilloraHouseIllustration size={268} />
        </View>

        <View style={{ gap: spacing.md }}>
          <Text
            style={[
              typography.display,
              { color: colors.ink, includeFontPadding: false },
            ]}
          >
            {'Make home\nfeel like home.'}
          </Text>
          <Text
            style={[
              typography.body,
              { color: colors.sub, includeFontPadding: false },
            ]}
          >
            Find trusted help nearby, compare quotes and keep track of every
            visit.
          </Text>
        </View>

        <View style={{ gap: spacing.md }}>
          <CustomerButton
            title="Create an account"
            variant="primary"
            onPress={() => router.push(CUSTOMER_AUTH_ROUTES.register)}
          />
          <CustomerButton
            title="Sign in"
            variant="secondary"
            onPress={() => router.push(CUSTOMER_AUTH_ROUTES.signIn)}
          />
        </View>
      </View>
    </CustomerScreenLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  heroWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
});
