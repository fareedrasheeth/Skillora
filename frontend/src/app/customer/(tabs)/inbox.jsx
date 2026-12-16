import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Headphones, MessageCircle } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import {
  ConnectionStatusBanner,
  CustomerHeaderBar,
  EmptyStateCard,
  SegmentedControl,
} from '@/components/customer';
import { CUSTOMER_FEATURE_ROUTES } from '@/navigation/customerRoutes';
import { useCustomerTracking } from '@/hooks/useCustomerTracking';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

const INBOX_TABS = [
  { value: 'messages', label: 'Messages' },
  { value: 'support', label: 'Support tickets' },
];

/**
 * 20-inbox — inbox / Inbox
 */
export default function CustomerInboxTab() {
  const router = useRouter();
  const { conversations } = useCustomerTracking();
  const { colors, typography, radii, spacing, accessibility } = useCustomerTheme();

  const [tab, setTab] = useState('messages');

  const visibleItems =
    tab === 'support'
      ? conversations.filter((c) => c.kind === 'SUPPORT')
      : conversations;

  function avatarColors(tone) {
    return (
      {
        mint: { bg: colors.mint, fg: colors.good },
        peach: { bg: colors.peach, fg: colors.bad },
        sky: { bg: colors.sky, fg: colors.blue },
      }[tone] || { bg: colors.tint, fg: colors.accent }
    );
  }

  return (
    <CustomerScreenLayout scrollable edges={['top', 'left', 'right']}>
      <View
        style={{
          paddingTop: spacing.xs,
          paddingBottom: spacing.sectionLg,
          gap: spacing.lg,
        }}
      >
        <CustomerHeaderBar
          title="Inbox"
          showBack={false}
          rightIcon={Headphones}
          rightAccessibilityLabel="Open Help centre"
          onRightPress={() => router.push(CUSTOMER_FEATURE_ROUTES.helpCentre)}
        />

        <ConnectionStatusBanner />

        <SegmentedControl
          options={INBOX_TABS}
          value={tab}
          onChange={setTab}
        />

        {visibleItems.length === 0 ? (
          <EmptyStateCard
            icon={MessageCircle}
            title="No messages yet"
            description="Your service chats and support replies appear here."
          />
        ) : (
          <View>
            {visibleItems.map((conv) => {
              const palette = avatarColors(conv.avatarTone);
              return (
                <Pressable
                  key={conv.id}
                  accessibilityRole="button"
                  android_ripple={{ color: colors.line }}
                  onPress={() => {
                    if (conv.kind === 'SUPPORT') {
                      router.push(
                        CUSTOMER_FEATURE_ROUTES.supportThread(
                          conv.ticketId || 'SK-2408'
                        )
                      );
                    } else {
                      router.push(CUSTOMER_FEATURE_ROUTES.serviceChat(conv.id));
                    }
                  }}
                  style={({ pressed }) => [
                    styles.row,
                    {
                      minHeight: Math.max(72, accessibility.minTouchTarget),
                      borderBottomColor: colors.line,
                      paddingVertical: spacing.md + 2,
                      gap: spacing.md,
                      opacity: pressed ? 0.84 : 1,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.avatar,
                      { backgroundColor: palette.bg, borderRadius: radii.pill },
                    ]}
                  >
                    <Text
                      style={[
                        typography.strong,
                        { color: palette.fg, includeFontPadding: false },
                      ]}
                    >
                      {conv.initials}
                    </Text>
                  </View>

                  <View style={styles.textGroup}>
                    <View style={styles.topLine}>
                      <Text
                        numberOfLines={1}
                        style={[
                          typography.title,
                          { color: colors.ink, includeFontPadding: false },
                        ]}
                      >
                        {conv.participantName}
                      </Text>
                      <Text
                        style={[
                          typography.ui,
                          { color: colors.accent, includeFontPadding: false },
                        ]}
                      >
                        {conv.lastMessageTime}
                      </Text>
                    </View>
                    <Text
                      numberOfLines={1}
                      style={[
                        typography.copy,
                        { color: colors.sub, includeFontPadding: false },
                      ]}
                    >
                      {conv.lastMessagePreview}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>
    </CustomerScreenLayout>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  avatar: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textGroup: {
    flex: 1,
    gap: 3,
  },
  topLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});
