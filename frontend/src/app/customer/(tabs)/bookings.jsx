import React from 'react';
import { Text, View } from 'react-native';
import { CalendarDays } from 'lucide-react-native';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import { EmptyStateCard } from '@/components/customer';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

export default function CustomerBookingsTab() {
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
            Bookings
          </Text>
          <Text
            style={[
              typography.copy,
              { color: colors.sub, includeFontPadding: false },
            ]}
          >
            Visits and live job tracking (10-my-bookings)
          </Text>
        </View>

        <EmptyStateCard
          icon={CalendarDays}
          title="No active bookings yet"
          description="Module 4 and Module 5 booking and tracking screens plug into this tab."
        />
      </View>
    </CustomerScreenLayout>
  );
}
