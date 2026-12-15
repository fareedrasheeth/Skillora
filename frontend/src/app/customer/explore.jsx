import React from 'react';
import CustomerTabShell from '@/layouts/CustomerTabShell';
import { EmptyStateCard } from '@/components/customer';
import { Search } from 'lucide-react-native';

export default function CustomerExploreTab() {
  return (
    <CustomerTabShell
      tabId="explore"
      title="Explore"
      subtitle="Categories and professional discovery route (02-explore)"
    >
      <EmptyStateCard
        icon={Search}
        title="Explore shell ready"
        description="Module 2 category browsing and REC-06 search plug into this tab."
      />
    </CustomerTabShell>
  );
}
