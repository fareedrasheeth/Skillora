import React from 'react';
import { View } from 'react-native';
import { MessageCircle } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import { CustomerHeaderBar, EmptyStateCard } from '@/components/customer';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

export default function ServiceChatStubScreen() {
  const router = useRouter();
  const { spacing } = useCustomerTheme();

  return (
    <CustomerScreenLayout>
      <View style={{ paddingTop: spacing.xs, gap: spacing.sectionSm }}>
        <CustomerHeaderBar title="Service chat" />
        <EmptyStateCard
          icon={MessageCircle}
          title="Real-time service chat"
          description="Live customer–professional messaging (21-nimal-perera) is delivered in Module 5."
          actionLabel="Go back"
          onAction={() => router.back()}
        />
      </View>
    </CustomerScreenLayout>
  );
}
