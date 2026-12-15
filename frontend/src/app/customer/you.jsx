import React from 'react';
import CustomerTabShell from '@/layouts/CustomerTabShell';
import { EmptyStateCard } from '@/components/customer';
import { UserRound } from 'lucide-react-native';

export default function CustomerYouTab() {
  return (
    <CustomerTabShell
      tabId="you"
      title="You"
      subtitle="Customer profile, addresses, rewards, and support hub (19-you)"
    >
      <EmptyStateCard
        icon={UserRound}
        title="Account hub ready"
        description="Module 1 profile, Module 8 rewards, and Module 9 Help Centre plug into this tab."
      />
    </CustomerTabShell>
  );
}
