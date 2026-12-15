import React from 'react';
import { Text, View } from 'react-native';
import { MessageCircle } from 'lucide-react-native';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import { EmptyStateCard } from '@/components/customer';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

export default function CustomerInboxTab() {
  const { colors, typography, spacing } = useCustomerTheme();

  return (
    <CustomerScreenLayout scrollable edges={['top', 'left', 'right']}>
      <View style={{ paddingTop: spacing.lg, gap: spacing.lg }}>
        <View style={{ gap: spacing.xs }}>
          <Text
            style={[
              typography.h1,
              { color: colors.ink, includeFontPadding: false },
            ]}
          >
            Inbox
          </Text>
          <Text
            style={[
              typography.copy,
              { color: colors.sub, includeFontPadding: false },
            ]}
          >
            Service conversations and support threads (20-inbox)
          </Text>
        </View>

        <EmptyStateCard
          icon={MessageCircle}
          title="No conversations yet"
          description="Module 5 service chat and Module 9 support threads plug into this tab."
        />
      </View>
    </CustomerScreenLayout>
  );
}
