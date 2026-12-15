import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CircleAlert } from 'lucide-react-native';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

/**
 * FormErrorBanner — matches 09-states/16-invalid-registration.png
 */
function FormErrorBanner({ title, message, style }) {
  const { colors, typography, radii, spacing } = useCustomerTheme();

  if (!title && !message) {
    return null;
  }

  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.banner,
        {
          backgroundColor: colors.peach,
          borderRadius: radii.surface,
          padding: spacing.lg,
          gap: spacing.md,
        },
        style,
      ]}
    >
      <CircleAlert size={20} color={colors.bad} strokeWidth={2} style={styles.icon} />
      <View style={styles.textWrap}>
        {title ? (
          <Text
            style={[
              typography.strong,
              { color: colors.bad, includeFontPadding: false },
            ]}
          >
            {title}
          </Text>
        ) : null}
        {message ? (
          <Text
            style={[
              typography.copy,
              { color: colors.ink, includeFontPadding: false },
            ]}
          >
            {message}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export default FormErrorBanner;

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  icon: {
    marginTop: 2,
  },
  textWrap: {
    flex: 1,
    gap: 4,
  },
});
