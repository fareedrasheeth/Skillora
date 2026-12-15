import React from 'react';
import { Text, View } from 'react-native';
import { Search } from 'lucide-react-native';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import { EmptyStateCard } from '@/components/customer';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

export default function CustomerExploreTab() {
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
            Explore
          </Text>
          <Text
            style={[
              typography.copy,
              { color: colors.sub, includeFontPadding: false },
            ]}
          >
            Categories and professional discovery (02-explore)
          </Text>
        </View>

        <EmptyStateCard
          icon={Search}
          title="Explore tab ready"
          description="Module 2 category browsing and REC-06 search plug into this tab."
        />
      </View>
    </CustomerScreenLayout>
  );
}
