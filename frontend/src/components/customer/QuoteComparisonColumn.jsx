import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Star } from 'lucide-react-native';
import CustomerButton from '@/components/customer/CustomerButton';
import { getInitials } from '@/components/customer/ProfessionalSummaryCard';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

/**
 * QuoteComparisonColumn — matches 04-android-customer/screens/07-compare-quotes.png
 */
function QuoteComparisonColumn({
  providerName,
  initials,
  rating,
  verified = true,
  totalLabel,
  availableDateLabel,
  lineItems = [], // [{ label: 'Labour', value: '3,000' }]
  highlighted = false,
  avatarTone = 'mint',
  ctaLabel = 'Pick a time',
  onSelect,
  style,
}) {
  const { colors, typography, radii, spacing } = useCustomerTheme();

  const avatarPalette =
    avatarTone === 'peach'
      ? { bg: colors.peach, fg: colors.bad }
      : { bg: colors.mint, fg: colors.good };

  return (
    <View
      style={[
        styles.column,
        {
          backgroundColor: highlighted ? colors.tint : colors.soft,
          borderRadius: radii.surface,
          padding: spacing.lg,
          gap: spacing.md,
        },
        style,
      ]}
    >
      <View
        style={[
          styles.avatar,
          { backgroundColor: avatarPalette.bg, borderRadius: radii.pill },
        ]}
      >
        <Text
          style={[
            typography.strong,
            { color: avatarPalette.fg, includeFontPadding: false },
          ]}
        >
          {initials || getInitials(providerName)}
        </Text>
      </View>

      <View style={{ gap: 4 }}>
        <Text
          numberOfLines={1}
          style={[
            typography.title,
            { color: colors.ink, includeFontPadding: false },
          ]}
        >
          {providerName}
        </Text>

        <View style={styles.ratingRow}>
          {typeof rating === 'number' ? (
            <>
              <Star size={14} color={colors.warn} strokeWidth={2} />
              <Text
                style={[
                  typography.small,
                  { color: colors.ink, includeFontPadding: false },
                ]}
              >
                {rating.toFixed(1)}
              </Text>
            </>
          ) : null}
          {verified ? (
            <Text
              style={[
                typography.small,
                { color: colors.sub, includeFontPadding: false },
              ]}
            >
              {typeof rating === 'number' ? ' · Verified' : 'Verified'}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={{ gap: 2 }}>
        <Text
          style={[
            typography.h3,
            { color: colors.ink, includeFontPadding: false },
          ]}
        >
          {totalLabel}
        </Text>
        {availableDateLabel ? (
          <Text
            style={[
              typography.copy,
              { color: colors.sub, includeFontPadding: false },
            ]}
          >
            {availableDateLabel}
          </Text>
        ) : null}
      </View>

      {lineItems.length > 0 ? (
        <View
          style={[
            styles.breakdown,
            { borderTopColor: colors.line, paddingTop: spacing.sm, gap: 4 },
          ]}
        >
          {lineItems.map((item) => (
            <View key={item.label} style={styles.lineRow}>
              <Text
                style={[
                  typography.meta,
                  { color: colors.sub, includeFontPadding: false },
                ]}
              >
                {item.label}
              </Text>
              <Text
                style={[
                  typography.meta,
                  { color: colors.ink, includeFontPadding: false },
                ]}
              >
                {item.value}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      <CustomerButton
        title={ctaLabel}
        variant={highlighted ? 'primary' : 'secondary'}
        onPress={onSelect}
      />
    </View>
  );
}

export default QuoteComparisonColumn;

const styles = StyleSheet.create({
  column: {
    flex: 1,
  },
  avatar: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  breakdown: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  lineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
