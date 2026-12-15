import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Inbox } from 'lucide-react-native';
import CustomerButton from '@/components/customer/CustomerButton';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

/**
 * EmptyStateCard — matches 03-library/166-empty.png & 67-no-matches.png
 * Used for genuine empty states and REC-12 recommendation-unavailable notices.
 */
function EmptyStateCard({
  icon: Icon = Inbox,
  title = 'No matches found',
  description = 'Try changing your filters or searching a nearby area.',
  actionLabel,
  onAction,
  actionVariant = 'secondary',
  style,
}) {
  const { colors, typography, radii, spacing } = useCustomerTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.paper,
          borderColor: colors.line,
          borderRadius: radii.surface,
          paddingHorizontal: spacing.sectionSm,
          paddingVertical: spacing.sectionLg,
          gap: spacing.md,
        },
        style,
      ]}
    >
      <View
        style={[
          styles.iconCircle,
          { backgroundColor: colors.tint, borderRadius: radii.pill },
        ]}
      >
        <Icon size={24} color={colors.accent} strokeWidth={1.85} />
      </View>

      <View style={styles.textGroup}>
        <Text
          style={[
            typography.title,
            styles.centered,
            { color: colors.ink, includeFontPadding: false },
          ]}
        >
          {title}
        </Text>
        {description ? (
          <Text
            style={[
              typography.copy,
              styles.centered,
              { color: colors.sub, includeFontPadding: false },
            ]}
          >
            {description}
          </Text>
        ) : null}
      </View>

      {actionLabel && onAction ? (
        <View style={styles.actionWrap}>
          <CustomerButton
            title={actionLabel}
            variant={actionVariant}
            fullWidth={false}
            onPress={onAction}
          />
        </View>
      ) : null}
    </View>
  );
}

export default EmptyStateCard;

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textGroup: {
    alignItems: 'center',
    gap: 6,
  },
  centered: {
    textAlign: 'center',
  },
  actionWrap: {
    marginTop: 4,
  },
});
