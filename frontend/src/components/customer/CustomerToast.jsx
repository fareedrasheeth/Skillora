import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CircleAlert, CircleCheck, Info, X } from 'lucide-react-native';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';
import { getTouchHitSlop } from '@/constants/customerTheme';

/**
 * CustomerToast — matches 04-android-customer/toasts/60-review-saved-40-points-earned.png
 * Auto-dismisses after 2.6 s (MOTION.toastAutoDismissMs).
 */
function CustomerToast({
  visible,
  message,
  tone = 'success', // 'success' | 'error' | 'info'
  durationMs,
  onDismiss,
  style,
}) {
  const { colors, typography, radii, spacing, elevation, motion } =
    useCustomerTheme();

  const resolvedDuration = durationMs ?? motion.toastAutoDismissMs;

  useEffect(() => {
    if (!visible || !onDismiss || resolvedDuration <= 0) {
      return undefined;
    }
    const timer = setTimeout(() => {
      onDismiss();
    }, resolvedDuration);
    return () => clearTimeout(timer);
  }, [visible, message, resolvedDuration, onDismiss]);

  if (!visible || !message) {
    return null;
  }

  const Icon =
    tone === 'error' ? CircleAlert : tone === 'info' ? Info : CircleCheck;
  const iconColor =
    tone === 'error' ? colors.bad : tone === 'info' ? colors.accent : colors.pop;

  return (
    <View
      accessibilityLiveRegion="polite"
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        {
          paddingHorizontal: spacing.sideMargin,
          bottom: spacing.sectionSm,
        },
        style,
      ]}
    >
      <View
        style={[
          styles.banner,
          elevation.overlay,
          {
            backgroundColor: colors.nav,
            borderRadius: radii.surface,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md + 2,
            gap: spacing.md,
          },
        ]}
      >
        <Icon size={20} color={iconColor} strokeWidth={2} />
        <Text
          style={[
            typography.strong,
            styles.message,
            { color: colors.white, includeFontPadding: false },
          ]}
        >
          {message}
        </Text>
        {onDismiss ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Dismiss notification"
            hitSlop={getTouchHitSlop(28)}
            onPress={onDismiss}
            style={styles.close}
          >
            <X size={16} color={colors.dim} strokeWidth={2} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

export default CustomerToast;

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 100,
  },
  banner: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
  },
  message: {
    flex: 1,
  },
  close: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
