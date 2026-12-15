import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

/**
 * StatusBadge — matches 03-library/141-status.png
 * Variants: 'accent' | 'good' | 'warn' | 'bad' | 'blue' | 'neutral'
 */
function StatusBadge({ label, tone = 'accent', showDot = true, style }) {
  const { colors, typography, radii, spacing } = useCustomerTheme();

  const palette = {
    accent: { bg: colors.tint, fg: colors.accent },
    good: { bg: colors.mint, fg: colors.good },
    warn: { bg: colors.honey, fg: colors.warn },
    bad: { bg: colors.peach, fg: colors.bad },
    blue: { bg: colors.sky, fg: colors.blue },
    neutral: { bg: colors.soft, fg: colors.sub },
  }[tone] || { bg: colors.tint, fg: colors.accent };

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: palette.bg,
          borderRadius: radii.pill,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.xs + 1,
          gap: spacing.xs + 2,
        },
        style,
      ]}
    >
      {showDot ? (
        <View style={[styles.dot, { backgroundColor: palette.fg }]} />
      ) : null}
      <Text
        style={[
          typography.meta,
          { color: palette.fg, includeFontPadding: false },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

export default StatusBadge;

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
