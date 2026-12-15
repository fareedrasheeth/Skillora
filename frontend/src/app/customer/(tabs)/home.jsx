import React from 'react';
import { Text, View } from 'react-native';
import { House } from 'lucide-react-native';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import { EmptyStateCard } from '@/components/customer';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

export default function CustomerHomeTab() {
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
            Home
          </Text>
          <Text
            style={[
              typography.copy,
              { color: colors.sub, includeFontPadding: false },
            ]}
          >
            Neighbourhood dashboard (01-neighbourhood)
          </Text>
        </View>

        <EmptyStateCard
          icon={House}
          title="Neighbourhood tab ready"
          description="Module 2 dashboard content plugs into this native mobile tab."
        />
      </View>
    </CustomerScreenLayout>
  );
}
