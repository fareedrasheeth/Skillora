import React from 'react';
import { View } from 'react-native';
import { MessageCircle } from 'lucide-react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import { CustomerHeaderBar, EmptyStateCard } from '@/components/customer';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

export default function ContactSupportStubScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { spacing } = useCustomerTheme();

  const caseRef = typeof params.caseRef === 'string' ? params.caseRef : null;

  return (
    <CustomerScreenLayout>
      <View style={{ paddingTop: spacing.xs, gap: spacing.sectionSm }}>
        <CustomerHeaderBar title="Contact support" />
        <EmptyStateCard
          icon={MessageCircle}
          title={caseRef ? `Ticket for ${caseRef}` : 'Contact support'}
          description="Support ticket intake (26-contact-support) is delivered in Module 9."
          actionLabel="Go back"
          onAction={() => router.back()}
        />
      </View>
    </CustomerScreenLayout>
  );
}
