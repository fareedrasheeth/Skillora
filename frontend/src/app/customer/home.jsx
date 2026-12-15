import React from 'react';
import CustomerTabShell from '@/layouts/CustomerTabShell';
import { EmptyStateCard } from '@/components/customer';
import { House } from 'lucide-react-native';

export default function CustomerHomeTab() {
  return (
    <CustomerTabShell
      tabId="home"
      title="Home"
      subtitle="Customer neighbourhood dashboard route (01-neighbourhood)"
    >
      <EmptyStateCard
        icon={House}
        title="Neighbourhood shell ready"
        description="Module 2 dashboard content plugs into this tab."
      />
    </CustomerTabShell>
  );
}
