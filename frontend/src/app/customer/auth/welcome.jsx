import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import { CustomerButton } from '@/components/customer';
import { CUSTOMER_TAB_ROUTES } from '@/navigation/customerRoutes';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

export default function CustomerWelcomeRoute() {
  const router = useRouter();
  const { colors, typography, spacing } = useCustomerTheme();

  return (
    <CustomerScreenLayout>
      <View style={[styles.container, { gap: spacing.sectionSm }]}>
        <View style={{ gap: spacing.sm }}>
          <Text
            style={[
              typography.h1,
              { color: colors.ink, includeFontPadding: false },
            ]}
          >
            Welcome to Skillora
          </Text>
          <Text
            style={[
              typography.body,
              { color: colors.sub, includeFontPadding: false },
            ]}
          >
            Auth stack shell ready for Module 1 onboarding, sign-in, and
            registration screens.
          </Text>
        </View>

        <CustomerButton
          title="Continue to Customer Home"
          onPress={() => router.replace(CUSTOMER_TAB_ROUTES.home)}
        />
      </View>
    </CustomerScreenLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
  },
});
