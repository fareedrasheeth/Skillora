import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ChevronRight,
  FileText,
  Gift,
  Headphones,
  Navigation,
  Settings,
  ShieldCheck,
} from 'lucide-react-native';
import { useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import { CustomerHeaderBar } from '@/components/customer';
import PreferencesSheet from '@/features/customer/profile/PreferencesSheet';
import { CUSTOMER_FEATURE_ROUTES } from '@/navigation/customerRoutes';
import { useCustomerTracking } from '@/hooks/useCustomerTracking';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

/**
 * 22-notifications — alerts / Notifications
 */
export default function NotificationsScreen() {
  const router = useRouter();
  const { notifications, markNotificationRead } = useCustomerTracking();
  const { colors, typography, radii, spacing, accessibility } = useCustomerTheme();
  const [preferencesOpen, setPreferencesOpen] = useState(false);

  const todayItems = notifications.filter((n) => n.group === 'Today');
  const earlierItems = notifications.filter((n) => n.group !== 'Today');

  function iconForType(type) {
    switch (type) {
      case 'JOB_STATUS':
        return { Icon: Navigation, bg: colors.mint, fg: colors.good };
      case 'SUPPORT_REPLY':
        return { Icon: Headphones, bg: colors.tint, fg: colors.accent };
      case 'QUOTE_RECEIVED':
        return { Icon: FileText, bg: colors.sky, fg: colors.blue };
      case 'LOYALTY_EARNED':
        return { Icon: Gift, bg: colors.honey, fg: colors.warn };
      default:
        return { Icon: ShieldCheck, bg: colors.mint, fg: colors.good };
    }
  }

  function handleOpenNotification(item) {
    markNotificationRead(item.id);
    switch (item.targetType) {
      case 'BOOKING':
        router.push(CUSTOMER_FEATURE_ROUTES.visitDetails(item.targetId));
        break;
      case 'SUPPORT_TICKET':
        router.push(CUSTOMER_FEATURE_ROUTES.supportThread(item.targetId));
        break;
      case 'QUOTES':
        router.push(CUSTOMER_FEATURE_ROUTES.compareQuotes(item.targetId));
        break;
      case 'REWARDS':
        router.push(CUSTOMER_FEATURE_ROUTES.rewards);
        break;
      default:
        router.push(CUSTOMER_FEATURE_ROUTES.caseReceived(item.targetId));
        break;
    }
  }

  function renderSection(title, items) {
    if (items.length === 0) {
      return null;
    }
    return (
      <View style={{ gap: spacing.xs }}>
        <Text
          style={[
            typography.h3,
            { color: colors.ink, includeFontPadding: false },
          ]}
        >
          {title}
        </Text>
        <View>
          {items.map((item) => {
            const { Icon, bg, fg } = iconForType(item.type);
            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                android_ripple={{ color: colors.line }}
                onPress={() => handleOpenNotification(item)}
                style={({ pressed }) => [
                  styles.row,
                  {
                    minHeight: Math.max(68, accessibility.minTouchTarget),
                    borderBottomColor: colors.line,
                    paddingVertical: spacing.md + 2,
                    gap: spacing.md,
                    opacity: pressed ? 0.84 : 1,
                  },
                ]}
              >
                <View
                  style={[
                    styles.iconBox,
                    { backgroundColor: bg, borderRadius: radii.control },
                  ]}
                >
                  <Icon size={20} color={fg} strokeWidth={1.85} />
                </View>
                <View style={styles.rowText}>
                  <Text
                    style={[
                      typography.title,
                      { color: colors.ink, includeFontPadding: false },
                    ]}
                  >
                    {item.title}
                  </Text>
                  <Text
                    style={[
                      typography.copy,
                      { color: colors.sub, includeFontPadding: false },
                    ]}
                  >
                    {item.subtitle}
                  </Text>
                </View>
                <ChevronRight size={19} color={colors.sub} strokeWidth={1.85} />
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  }

  return (
    <CustomerScreenLayout scrollable>
      <View
        style={{
          paddingTop: spacing.xs,
          paddingBottom: spacing.sectionLg,
          gap: spacing.sectionSm,
        }}
      >
        <CustomerHeaderBar
          title="Notifications"
          rightIcon={Settings}
          rightAccessibilityLabel="Notification preferences"
          onRightPress={() => setPreferencesOpen(true)}
        />

        {renderSection('Today', todayItems)}
        {renderSection('Earlier', earlierItems)}
      </View>

      <PreferencesSheet
        visible={preferencesOpen}
        onClose={() => setPreferencesOpen(false)}
      />
    </CustomerScreenLayout>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconBox: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
});
