import React from 'react';
import { View } from 'react-native';
import { Scale } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import { CustomerHeaderBar, EmptyStateCard } from '@/components/customer';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

/**
 * Route placeholder linked from 24-sign-in ("Appeal a suspension");
 * full intake form is delivered in Module 9 (30-appeal-a-suspension).
 */
export default function AppealSuspensionPlaceholderScreen() {
  const router = useRouter();
  const { spacing } = useCustomerTheme();

  return (
    <CustomerScreenLayout>
      <View style={{ paddingTop: spacing.xs, gap: spacing.sectionSm }}>
        <CustomerHeaderBar title="Appeal a suspension" />
        <EmptyStateCard
          icon={Scale}
          title="Suspension appeal intake"
          description="Full suspension appeal intake (30-appeal-a-suspension) is part of Module 9 Support Entry Points."
          actionLabel="Back to Sign in"
          onAction={() => router.back()}
        />
      </View>
    </CustomerScreenLayout>
  );
}
