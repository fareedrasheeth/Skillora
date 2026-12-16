import React from 'react';
import { View } from 'react-native';
import { Wrench } from 'lucide-react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import { CustomerHeaderBar, EmptyStateCard } from '@/components/customer';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

export default function RequestServiceStubScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { spacing } = useCustomerTheme();
  const isUrgent = params.urgent === '1';

  return (
    <CustomerScreenLayout>
      <View style={{ paddingTop: spacing.xs, gap: spacing.sectionSm }}>
        <CustomerHeaderBar
          title={isUrgent ? 'Request urgent help' : 'Request a service'}
        />
        <EmptyStateCard
          icon={Wrench}
          title={isUrgent ? 'Urgent request flow' : 'Service request flow'}
          description="Service request creation (05-request-a-service), emergency dispatch (43), recurring (42), and project planning (15) are delivered in Module 3."
          actionLabel="Go back"
          onAction={() => router.back()}
        />
      </View>
    </CustomerScreenLayout>
  );
}
