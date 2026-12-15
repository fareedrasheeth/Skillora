import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BadgeCheck, ChevronRight, Star } from 'lucide-react-native';
import CustomerButton from '@/components/customer/CustomerButton';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

export function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return '?';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * ProfessionalSummaryCard — matches 03-ac-repair.png & 167-booking-summary.png
 */
function ProfessionalSummaryCard({
  name,
  initials,
  role,
  verified = false,
  rating,
  reviewCount,
  distanceLabel,
  startingPriceLabel,
  avatarTone = 'mint', // 'mint' | 'peach' | 'sky' | 'accent'
  actionLabel,
  onActionPress,
  onPress,
  bordered = true,
  style,
}) {
  const { colors, typography, radii, spacing } = useCustomerTheme();

  const avatarPalette = {
    mint: { bg: colors.mint, fg: colors.good },
    peach: { bg: colors.peach, fg: colors.bad },
    sky: { bg: colors.sky, fg: colors.blue },
    accent: { bg: colors.tint, fg: colors.accent },
  }[avatarTone] || { bg: colors.mint, fg: colors.good };

  const hasRating = typeof rating === 'number' && !Number.isNaN(rating);

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.paper,
          borderColor: colors.line,
          borderRadius: bordered ? radii.surface : 0,
          borderWidth: bordered ? 1 : 0,
          borderBottomWidth: bordered ? 1 : StyleSheet.hairlineWidth,
          padding: bordered ? spacing.lg : 0,
          paddingVertical: spacing.lg,
          gap: spacing.md,
          opacity: pressed && onPress ? 0.88 : 1,
        },
        style,
      ]}
    >
      <View style={[styles.topRow, { gap: spacing.md }]}>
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
            {initials || getInitials(name)}
          </Text>
        </View>

        <View style={styles.info}>
          <View style={[styles.nameRow, { gap: spacing.xs + 2 }]}>
            <Text
              numberOfLines={1}
              style={[
                typography.title,
                styles.nameText,
                { color: colors.ink, includeFontPadding: false },
              ]}
            >
              {name}
            </Text>
            {verified ? (
              <BadgeCheck
                accessibilityLabel="Verified professional"
                size={18}
                color={colors.good}
                strokeWidth={2}
              />
            ) : null}
          </View>

          {role ? (
            <Text
              style={[
                typography.copy,
                { color: colors.sub, includeFontPadding: false },
              ]}
            >
              {role}
            </Text>
          ) : null}

          {hasRating || distanceLabel ? (
            <View style={[styles.metaRow, { gap: spacing.xs + 2 }]}>
              {hasRating ? (
                <>
                  <Star size={15} color={colors.warn} strokeWidth={2} />
                  <Text
                    style={[
                      typography.copy,
                      { color: colors.sub, includeFontPadding: false },
                    ]}
                  >
                    {rating.toFixed(1)}
                    {typeof reviewCount === 'number' ? ` (${reviewCount})` : ''}
                  </Text>
                </>
              ) : (
                <Text
                  style={[
                    typography.copy,
                    { color: colors.sub, includeFontPadding: false },
                  ]}
                >
                  New on Skillora
                </Text>
              )}

              {distanceLabel ? (
                <Text
                  style={[
                    typography.copy,
                    { color: colors.sub, includeFontPadding: false },
                  ]}
                >
                  · {distanceLabel}
                </Text>
              ) : null}
            </View>
          ) : null}

          {startingPriceLabel ? (
            <Text
              style={[
                typography.strong,
                {
                  color: colors.ink,
                  marginTop: spacing.xs,
                  includeFontPadding: false,
                },
              ]}
            >
              {startingPriceLabel}
            </Text>
          ) : null}
        </View>

        {onPress && !actionLabel ? (
          <ChevronRight size={19} color={colors.sub} strokeWidth={1.85} />
        ) : null}
      </View>

      {actionLabel && onActionPress ? (
        <CustomerButton
          title={actionLabel}
          variant="secondary"
          onPress={onActionPress}
        />
      ) : null}
    </Pressable>
  );
}

export default ProfessionalSummaryCard;

const styles = StyleSheet.create({
  card: {
    width: '100%',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
    gap: 3,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  nameText: {
    flexShrink: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
