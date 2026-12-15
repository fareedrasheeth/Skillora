import React from 'react';
import { View } from 'react-native';
import { Gift } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import {
  CustomerHeaderBar,
  EmptyStateCard,
  LoyaltyPointsCard,
} from '@/components/customer';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

export default function CustomerRewardsStubScreen() {
  const router = useRouter();
  const { customer } = useCustomerAuth();
  const { spacing } = useCustomerTheme();

  return (
    <CustomerScreenLayout scrollable>
      <View style={{ paddingTop: spacing.xs, gap: spacing.sectionSm }}>
        <CustomerHeaderBar title="Rewards" />
        <LoyaltyPointsCard
          pointsBalance={customer?.loyaltyPoints ?? 1240}
          monthlyEarned={customer?.monthlyEarnedPoints ?? 240}
          tier={customer?.loyaltyTier}
        />
        <EmptyStateCard
          icon={Gift}
          title="Loyalty rewards (18-rewards)"
          description="Full rewards catalogue and point redemption (48-redeem-1-000-points) are delivered in Module 8."
          actionLabel="Back to You"
          onAction={() => router.back()}
        />
      </View>
    </CustomerScreenLayout>
  );
}
