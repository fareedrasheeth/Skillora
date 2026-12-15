import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Wrench } from 'lucide-react-native';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

/**
 * ServiceCategoryTile — matches 04-android-customer/screens/01-neighbourhood.png
 * Tones: 'accent' | 'sky' | 'honey' | 'peach' | 'mint'
 */
function ServiceCategoryTile({
  label,
  icon: Icon = Wrench,
  tone = 'accent',
  selected = false,
  onPress,
  style,
}) {
  const { colors, typography, radii, spacing } = useCustomerTheme();

  const palette = {
    accent: { bg: colors.tint, fg: colors.accent },
    sky: { bg: colors.sky, fg: colors.blue },
    honey: { bg: colors.honey, fg: colors.warn },
    peach: { bg: colors.peach, fg: colors.bad },
    mint: { bg: colors.mint, fg: colors.good },
  }[tone] || { bg: colors.tint, fg: colors.accent };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.container,
        {
          gap: spacing.sm,
          opacity: pressed ? 0.84 : 1,
        },
        style,
      ]}
    >
      <View
        style={[
          styles.iconBox,
          {
            borderRadius: radii.surface,
            backgroundColor: palette.bg,
            borderWidth: selected ? 2 : 0,
            borderColor: selected ? colors.accent : 'transparent',
          },
        ]}
      >
        <Icon size={26} color={palette.fg} strokeWidth={1.85} />
      </View>
      <Text
        numberOfLines={2}
        style={[
          typography.small,
          styles.label,
          { color: colors.ink, includeFontPadding: false },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export default ServiceCategoryTile;

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    minWidth: 68,
  },
  iconBox: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    textAlign: 'center',
  },
});
