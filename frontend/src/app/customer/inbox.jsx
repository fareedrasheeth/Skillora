import React from 'react';
import CustomerTabShell from '@/layouts/CustomerTabShell';
import { EmptyStateCard } from '@/components/customer';
import { MessageCircle } from 'lucide-react-native';

export default function CustomerInboxTab() {
  return (
    <CustomerTabShell
      tabId="inbox"
      title="Inbox"
      subtitle="Service conversations and support threads route (20-inbox)"
    >
      <EmptyStateCard
        icon={MessageCircle}
        title="No conversations yet"
        description="Module 5 service chat and Module 9 support threads plug into this tab."
      />
    </CustomerTabShell>
  );
}
