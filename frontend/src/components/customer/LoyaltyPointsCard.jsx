import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Gift } from 'lucide-react-native';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

/**
 * LoyaltyPointsCard — matches 04-android-customer/screens/18-rewards.png
 */
function LoyaltyPointsCard({
  pointsBalance = 0,
  monthlyEarned = 0,
  tier,
  style,
}) {
  const { colors, typography, radii, spacing } = useCustomerTheme();
  const formattedPoints = Number(pointsBalance || 0).toLocaleString('en-US');

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.hero,
          borderRadius: radii.surface,
          padding: spacing.sectionSm,
          gap: spacing.sm,
        },
        style,
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.balanceGroup}>
          <View style={styles.labelRow}>
            <Text
              style={[
                typography.label,
                { color: colors.white, opacity: 0.9, includeFontPadding: false },
              ]}
            >
              AVAILABLE POINTS
            </Text>
            {tier ? (
              <View
                style={[
                  styles.tierPill,
                  {
                    backgroundColor: 'rgba(255,255,255,0.16)',
                    borderRadius: radii.pill,
                    paddingHorizontal: spacing.sm,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.label,
                    { color: colors.white, includeFontPadding: false },
                  ]}
                >
                  {String(tier).toUpperCase()}
                </Text>
              </View>
            ) : null}
          </View>

          <Text
            style={[
              typography.display,
              { color: colors.white, includeFontPadding: false },
            ]}
          >
            {formattedPoints}
          </Text>
        </View>

        <Gift size={52} color={colors.pop} strokeWidth={1.75} />
      </View>

      <Text
        style={[
          typography.strong,
          { color: colors.white, includeFontPadding: false },
        ]}
      >
        +{Number(monthlyEarned || 0).toLocaleString('en-US')} earned this month
      </Text>
    </View>
  );
}

export default LoyaltyPointsCard;

const styles = StyleSheet.create({
  card: {
    width: '100%',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  balanceGroup: {
    flex: 1,
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tierPill: {
    paddingVertical: 2,
  },
});
