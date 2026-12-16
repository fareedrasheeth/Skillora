import React from 'react';
import { View } from 'react-native';
import { FileText } from 'lucide-react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import { CustomerHeaderBar, EmptyStateCard } from '@/components/customer';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

export default function CompareQuotesStubScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { spacing } = useCustomerTheme();
  const requestId = typeof params.id === 'string' ? params.id : 'SR-710';

  return (
    <CustomerScreenLayout>
      <View style={{ paddingTop: spacing.xs, gap: spacing.sectionSm }}>
        <CustomerHeaderBar title="Compare quotes" />
        <EmptyStateCard
          icon={FileText}
          title={`Quotes for ${requestId}`}
          description="Side-by-side quotation comparison (07-compare-quotes) and booking confirmation (08–09) are delivered in Module 4."
          actionLabel="Go back"
          onAction={() => router.back()}
        />
      </View>
    </CustomerScreenLayout>
  );
}
