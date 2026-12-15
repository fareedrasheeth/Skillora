import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowLeft } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';
import { getTouchHitSlop } from '@/constants/customerTheme';

/**
 * CustomerHeaderBar — Native mobile stack screen header
 * Matches 03-ac-repair.png, 07-compare-quotes.png, 11-visit-details.png, 18-rewards.png
 */
function CustomerHeaderBar({
  title,
  showBack = true,
  onBackPress,
  rightIcon: RightIcon,
  rightAccessibilityLabel = 'More actions',
  onRightPress,
  style,
}) {
  const router = useRouter();
  const { colors, typography, radii, spacing, accessibility } = useCustomerTheme();

  function handleBack() {
    if (onBackPress) {
      onBackPress();
    } else if (router.canGoBack()) {
      router.back();
    }
  }

  return (
    <View
      style={[
        styles.container,
        {
          minHeight: 60,
          gap: spacing.sm,
        },
        style,
      ]}
    >
      {showBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={getTouchHitSlop(accessibility.minTouchTarget)}
          onPress={handleBack}
          android_ripple={{ color: colors.line, borderless: true, radius: 22 }}
          style={({ pressed }) => [
            styles.iconButton,
            {
              width: accessibility.minTouchTarget,
              height: accessibility.minTouchTarget,
              borderRadius: radii.pill,
              opacity: pressed ? 0.72 : 1,
            },
          ]}
        >
          <ArrowLeft size={22} color={colors.ink} strokeWidth={2} />
        </Pressable>
      ) : null}

      <Text
        numberOfLines={1}
        style={[
          typography.h3,
          styles.title,
          { color: colors.ink, includeFontPadding: false },
        ]}
      >
        {title}
      </Text>

      {RightIcon ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={rightAccessibilityLabel}
          hitSlop={getTouchHitSlop(accessibility.minTouchTarget)}
          onPress={onRightPress}
          android_ripple={{ color: colors.line, borderless: false }}
          style={({ pressed }) => [
            styles.iconButton,
            {
              width: accessibility.minTouchTarget,
              height: accessibility.minTouchTarget,
              borderRadius: radii.pill,
              backgroundColor: colors.soft,
              opacity: pressed ? 0.78 : 1,
            },
          ]}
        >
          <RightIcon size={20} color={colors.ink} strokeWidth={1.85} />
        </Pressable>
      ) : null}
    </View>
  );
}

export default CustomerHeaderBar;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
  },
});
