import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

function CustomerButton({
  title,
  onPress,
  variant = 'primary', // 'primary' | 'secondary' | 'tinted' | 'destructive'
  disabled = false,
  loading = false,
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  fullWidth = true,
  accessibilityLabel,
  style,
}) {
  const { colors, typography, radii, accessibility } = useCustomerTheme();
  const isDisabled = disabled || loading;

  const palette = {
    primary: {
      bg: colors.accent,
      text: colors.on,
      border: colors.accent,
    },
    secondary: {
      bg: colors.paper,
      text: colors.ink,
      border: colors.edge,
    },
    tinted: {
      bg: colors.tint,
      text: colors.accent,
      border: colors.tint,
    },
    destructive: {
      bg: colors.bad,
      text: colors.white,
      border: colors.bad,
    },
  }[variant] || {
    bg: colors.accent,
    text: colors.on,
    border: colors.accent,
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      android_ripple={
        isDisabled
          ? undefined
          : {
              color:
                variant === 'secondary' || variant === 'tinted'
                  ? colors.line
                  : 'rgba(255,255,255,0.22)',
            }
      }
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          minHeight: Math.max(52, accessibility.minTouchTarget),
          borderRadius: radii.control,
          backgroundColor: isDisabled ? colors.soft : palette.bg,
          borderColor: isDisabled ? colors.line : palette.border,
          borderWidth: variant === 'secondary' ? 1 : 0,
          opacity: pressed && !isDisabled ? 0.86 : 1,
        },
        fullWidth && styles.fullWidth,
        style,
      ]}
    >
      <View style={styles.row}>
        {loading ? (
          <ActivityIndicator
            size="small"
            color={isDisabled ? colors.sub : palette.text}
          />
        ) : LeftIcon ? (
          <LeftIcon
            size={18}
            color={isDisabled ? colors.sub : palette.text}
            strokeWidth={2}
          />
        ) : null}

        <Text
          style={[
            typography.action,
            {
              color: isDisabled ? colors.sub : palette.text,
              includeFontPadding: false,
            },
          ]}
        >
          {title}
        </Text>

        {!loading && RightIcon ? (
          <RightIcon
            size={18}
            color={isDisabled ? colors.sub : palette.text}
            strokeWidth={2}
          />
        ) : null}
      </View>
    </Pressable>
  );
}

export default CustomerButton;

const styles = StyleSheet.create({
  button: {
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullWidth: {
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
});
