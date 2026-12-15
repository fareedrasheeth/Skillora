import React from 'react';
import { View } from 'react-native';
import { Headphones } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import { CustomerHeaderBar, EmptyStateCard } from '@/components/customer';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

export default function CustomerHelpCentreStubScreen() {
  const router = useRouter();
  const { spacing } = useCustomerTheme();

  return (
    <CustomerScreenLayout>
      <View style={{ paddingTop: spacing.xs, gap: spacing.sectionSm }}>
        <CustomerHeaderBar title="Help centre" />
        <EmptyStateCard
          icon={Headphones}
          title="Help centre & support"
          description="Help articles, ticket intake, and support chat (25–29) are delivered in Module 9."
          actionLabel="Go back"
          onAction={() => router.back()}
        />
      </View>
    </CustomerScreenLayout>
  );
}
