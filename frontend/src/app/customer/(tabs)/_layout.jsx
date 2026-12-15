import React from 'react';
import { Tabs } from 'expo-router';
import CustomerBottomNav from '@/components/customer/CustomerBottomNav';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

export default function CustomerTabsLayout() {
  const { colors } = useCustomerTheme();

  return (
    <Tabs
      tabBar={(props) => <CustomerBottomNav {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="home" options={{ title: 'Home' }} />
      <Tabs.Screen name="explore" options={{ title: 'Explore' }} />
      <Tabs.Screen name="bookings" options={{ title: 'Bookings' }} />
      <Tabs.Screen name="inbox" options={{ title: 'Inbox' }} />
      <Tabs.Screen name="you" options={{ title: 'You' }} />
    </Tabs>
  );
}
