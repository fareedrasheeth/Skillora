import React from 'react';
import { View } from 'react-native';
import { Headphones } from 'lucide-react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import { CustomerHeaderBar, EmptyStateCard } from '@/components/customer';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

export default function SupportTicketStubScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { spacing } = useCustomerTheme();

  return (
    <CustomerScreenLayout>
      <View style={{ paddingTop: spacing.xs, gap: spacing.sectionSm }}>
        <CustomerHeaderBar title={String(params.ticketId || 'SK-2408')} />
        <EmptyStateCard
          icon={Headphones}
          title={`Ticket ${params.ticketId || 'SK-2408'}`}
          description="Support ticket thread, live chat, and reopen flow (27-sk-2408) are delivered in Module 9."
          actionLabel="Go back"
          onAction={() => router.back()}
        />
      </View>
    </CustomerScreenLayout>
  );
}
