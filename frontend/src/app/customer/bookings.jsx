import React from 'react';
import CustomerTabShell from '@/layouts/CustomerTabShell';
import { EmptyStateCard } from '@/components/customer';
import { CalendarDays } from 'lucide-react-native';

export default function CustomerBookingsTab() {
  return (
    <CustomerTabShell
      tabId="bookings"
      title="Bookings"
      subtitle="Customer visits and job tracking route (10-my-bookings)"
    >
      <EmptyStateCard
        icon={CalendarDays}
        title="No active bookings yet"
        description="Module 4 and Module 5 booking and tracking screens plug into this tab."
      />
    </CustomerTabShell>
  );
}
