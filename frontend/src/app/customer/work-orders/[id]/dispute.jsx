import React from 'react';
import { View } from 'react-native';
import { Scale } from 'lucide-react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import { CustomerHeaderBar, EmptyStateCard } from '@/components/customer';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

export default function DisputeStubScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { spacing } = useCustomerTheme();

  return (
    <CustomerScreenLayout>
      <View style={{ paddingTop: spacing.xs, gap: spacing.sectionSm }}>
        <CustomerHeaderBar title="Report an issue" />
        <EmptyStateCard
          icon={Scale}
          title={`Dispute for ${params.id || 'WO-904'}`}
          description="Dispute reporting (14-report-an-issue) is delivered in Module 7."
          actionLabel="Go back"
          onAction={() => router.back()}
        />
      </View>
    </CustomerScreenLayout>
  );
}
