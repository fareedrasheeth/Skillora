import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  CalendarDays,
  House,
  MessageCircle,
  Search,
  UserRound,
} from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { CUSTOMER_TAB_ROUTES } from '@/navigation/customerRoutes';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

export const CUSTOMER_TABS = Object.freeze([
  { id: 'home', label: 'Home', icon: House, route: CUSTOMER_TAB_ROUTES.home },
  { id: 'explore', label: 'Explore', icon: Search, route: CUSTOMER_TAB_ROUTES.explore },
  { id: 'bookings', label: 'Bookings', icon: CalendarDays, route: CUSTOMER_TAB_ROUTES.bookings },
  { id: 'inbox', label: 'Inbox', icon: MessageCircle, route: CUSTOMER_TAB_ROUTES.inbox },
  { id: 'you', label: 'You', icon: UserRound, route: CUSTOMER_TAB_ROUTES.you },
]);

/**
 * CustomerBottomNav — Native mobile tab bar matching 03-library/172-android-navigation.png
 * Works both as an Expo Router <Tabs tabBar={...}> custom tabBar and standalone.
 */
function CustomerBottomNav({
  state,
  navigation,
  activeTab,
  unreadInboxCount = 0,
  onTabPress,
}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, typography, radii, spacing, accessibility } = useCustomerTheme();

  const resolvedActiveTab =
    state?.routes?.[state.index]?.name || activeTab || 'home';

  function handlePress(tab) {
    if (onTabPress) {
      onTabPress(tab);
      return;
    }

    if (navigation && state) {
      const targetRoute = state.routes.find((r) => r.name === tab.id);
      const isFocused = resolvedActiveTab === tab.id;
      if (targetRoute) {
        const event = navigation.emit({
          type: 'tabPress',
          target: targetRoute.key,
          canPreventDefault: true,
        });
        if (!isFocused && !event.defaultPrevented) {
          navigation.navigate(targetRoute.name, targetRoute.params);
        }
        return;
      }
    }

    if (tab.id !== resolvedActiveTab && tab.route) {
      router.replace(tab.route);
    }
  }

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.bar,
        {
          backgroundColor: colors.paper,
          borderTopColor: colors.line,
          paddingHorizontal: spacing.sm,
          paddingTop: spacing.sm - 1,
          paddingBottom: Math.max(spacing.sm, insets.bottom),
          gap: 2,
        },
      ]}
    >
      {CUSTOMER_TABS.map((tab) => {
        const isActive = tab.id === resolvedActiveTab;
        const Icon = tab.icon;
        const showBadge = tab.id === 'inbox' && unreadInboxCount > 0;

        return (
          <Pressable
            key={tab.id}
            accessibilityRole="tab"
            accessibilityLabel={
              showBadge ? `${tab.label}, ${unreadInboxCount} unread` : tab.label
            }
            accessibilityState={{ selected: isActive }}
            android_ripple={{ color: colors.tint, borderless: false }}
            onPress={() => handlePress(tab)}
            style={({ pressed }) => [
              styles.item,
              {
                minHeight: Math.max(62, accessibility.minTouchTarget),
                borderRadius: radii.surface,
                backgroundColor: isActive ? colors.tint : 'transparent',
                opacity: pressed && !isActive ? 0.78 : 1,
              },
            ]}
          >
            <View style={styles.iconWrap}>
              <Icon
                size={23}
                color={isActive ? colors.accent : colors.sub}
                strokeWidth={1.85}
              />
              {showBadge ? (
                <View
                  style={[
                    styles.unreadDot,
                    { backgroundColor: colors.pop, borderColor: colors.paper },
                  ]}
                />
              ) : null}
            </View>
            <Text
              style={[
                typography.meta,
                {
                  color: isActive ? colors.accent : colors.sub,
                  includeFontPadding: false,
                },
              ]}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default CustomerBottomNav;

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  iconWrap: {
    position: 'relative',
  },
  unreadDot: {
    position: 'absolute',
    top: -2,
    right: -4,
    width: 9,
    height: 9,
    borderRadius: 5,
    borderWidth: 1.5,
  },
});
