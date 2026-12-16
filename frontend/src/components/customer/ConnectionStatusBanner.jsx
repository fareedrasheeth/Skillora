import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { WifiOff } from 'lucide-react-native';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

/**
 * ConnectionStatusBanner — surfaces WebSocket reconnecting / offline states
 * and triggers manual reconnect when tapped.
 */
function ConnectionStatusBanner({ status, style }) {
  const { realtimeStatus, realtime } = useCustomerAuth();
  const { colors, typography, radii, spacing, accessibility } =
    useCustomerTheme();

  const resolvedStatus = status || realtimeStatus;
  if (resolvedStatus !== 'reconnecting' && resolvedStatus !== 'offline') {
    return null;
  }

  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.banner,
        {
          backgroundColor: colors.honey,
          borderRadius: radii.surface,
          padding: spacing.md,
          gap: spacing.md,
        },
        style,
      ]}
    >
      <WifiOff
        size={19}
        color={colors.warn}
        strokeWidth={1.9}
        style={styles.icon}
      />

      <View style={styles.textWrap}>
        <Text
          style={[
            typography.strong,
            { color: colors.warn, includeFontPadding: false },
          ]}
        >
          {resolvedStatus === 'offline' ? 'Connection lost' : 'Reconnecting…'}
        </Text>
        <Text
          style={[
            typography.small,
            { color: colors.ink, includeFontPadding: false },
          ]}
        >
          Updates and messages will sync automatically once back online.
        </Text>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Retry connection"
        onPress={() => realtime.connect()}
        style={({ pressed }) => [
          styles.retryBtn,
          {
            minHeight: Math.max(36, accessibility.minTouchTarget - 12),
            paddingHorizontal: spacing.sm,
            borderRadius: radii.control,
            opacity: pressed ? 0.75 : 1,
          },
        ]}
      >
        <Text
          style={[
            typography.ui,
            { color: colors.accent, includeFontPadding: false },
          ]}
        >
          Retry
        </Text>
      </Pressable>
    </View>
  );
}

export default ConnectionStatusBanner;

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    flexShrink: 0,
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
  retryBtn: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
