import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AirVent,
  ChevronRight,
  Gift,
  Sparkles,
  Star,
  Ticket,
} from 'lucide-react-native';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import {
  CustomerHeaderBar,
  LoyaltyPointsCard,
  StatusBadge,
} from '@/components/customer';
import RedeemPointsSheet from '@/features/customer/loyalty/RedeemPointsSheet';
import {
  LOYALTY_TRANSACTION_TYPES,
  formatPoints,
  formatPointsDelta,
} from '../../../shared/src/customerLoyalty';
import { useCustomerLoyalty } from '@/hooks/useCustomerLoyalty';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

function ActivityIconBadge({ type }) {
  const { colors, radii } = useCustomerTheme();

  if (type === LOYALTY_TRANSACTION_TYPES.EARN_SERVICE) {
    return (
      <View
        style={[
          styles.iconBox,
          { backgroundColor: colors.mint, borderRadius: radii.control },
        ]}
      >
        <AirVent size={20} color={colors.good} strokeWidth={1.85} />
      </View>
    );
  }

  if (type === LOYALTY_TRANSACTION_TYPES.EARN_REVIEW) {
    return (
      <View
        style={[
          styles.iconBox,
          { backgroundColor: colors.honey, borderRadius: radii.control },
        ]}
      >
        <Star size={20} color={colors.warn} strokeWidth={1.85} />
      </View>
    );
  }

  if (type === LOYALTY_TRANSACTION_TYPES.REDEEM) {
    return (
      <View
        style={[
          styles.iconBox,
          { backgroundColor: colors.tint, borderRadius: radii.control },
        ]}
      >
        <Gift size={20} color={colors.accent} strokeWidth={1.85} />
      </View>
    );
  }

  return (
    <View
      style={[
        styles.iconBox,
        { backgroundColor: colors.sky, borderRadius: radii.control },
      ]}
    >
      <Sparkles size={20} color={colors.blue} strokeWidth={1.85} />
    </View>
  );
}

/**
 * 18-rewards — Loyalty Wallet & Points Redemption
 */
export default function CustomerRewardsScreen() {
  const {
    pointsBalance,
    monthlyEarned,
    tier,
    rewards,
    transactions,
    redemptions,
    refreshLoyalty,
  } = useCustomerLoyalty();
  const { colors, typography, radii, spacing, accessibility } =
    useCustomerTheme();

  const [selectedReward, setSelectedReward] = useState(null);

  useEffect(() => {
    refreshLoyalty().catch(() => {});
  }, [refreshLoyalty]);

  return (
    <CustomerScreenLayout scrollable>
      <View
        style={{
          paddingTop: spacing.xs,
          paddingBottom: spacing.sectionLg,
          gap: spacing.sectionSm,
        }}
      >
        <CustomerHeaderBar title="Rewards" />

        <LoyaltyPointsCard
          pointsBalance={pointsBalance}
          monthlyEarned={monthlyEarned}
          tier={tier}
        />

        <View style={{ gap: spacing.xs }}>
          <Text
            style={[
              typography.h3,
              { color: colors.ink, includeFontPadding: false },
            ]}
          >
            Redeem points
          </Text>

          <View>
            {rewards.map((reward) => {
              const pointsText = `${formatPoints(reward.pointsRequired)} points`;
              return (
                <Pressable
                  key={reward.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${reward.title}, ${pointsText}`}
                  android_ripple={{ color: colors.line }}
                  onPress={() => setSelectedReward(reward)}
                  style={({ pressed }) => [
                    styles.row,
                    {
                      minHeight: Math.max(68, accessibility.minTouchTarget),
                      borderBottomColor: colors.line,
                      paddingVertical: spacing.md,
                      gap: spacing.md,
                      opacity: pressed ? 0.84 : 1,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.iconBox,
                      {
                        backgroundColor: colors.honey,
                        borderRadius: radii.control,
                      },
                    ]}
                  >
                    <Gift size={20} color={colors.warn} strokeWidth={1.85} />
                  </View>

                  <View style={styles.rowText}>
                    <Text
                      style={[
                        typography.title,
                        { color: colors.ink, includeFontPadding: false },
                      ]}
                    >
                      {reward.title}
                    </Text>
                    <Text
                      style={[
                        typography.copy,
                        { color: colors.sub, includeFontPadding: false },
                      ]}
                    >
                      {pointsText}
                    </Text>
                  </View>

                  <ChevronRight
                    size={19}
                    color={colors.sub}
                    strokeWidth={1.85}
                  />
                </Pressable>
              );
            })}
          </View>
        </View>

        {redemptions.length > 0 ? (
          <View style={{ gap: spacing.xs }}>
            <Text
              style={[
                typography.h3,
                { color: colors.ink, includeFontPadding: false },
              ]}
            >
              Saved vouchers
            </Text>

            <View>
              {redemptions.map((voucher) => (
                <View
                  key={voucher.id}
                  style={[
                    styles.row,
                    {
                      minHeight: Math.max(68, accessibility.minTouchTarget),
                      borderBottomColor: colors.line,
                      paddingVertical: spacing.md,
                      gap: spacing.md,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.iconBox,
                      {
                        backgroundColor: colors.tint,
                        borderRadius: radii.control,
                      },
                    ]}
                  >
                    <Ticket
                      size={20}
                      color={colors.accent}
                      strokeWidth={1.85}
                    />
                  </View>

                  <View style={styles.rowText}>
                    <Text
                      style={[
                        typography.title,
                        { color: colors.ink, includeFontPadding: false },
                      ]}
                    >
                      {voucher.title}
                    </Text>
                    <Text
                      style={[
                        typography.copy,
                        { color: colors.sub, includeFontPadding: false },
                      ]}
                    >
                      Code {voucher.voucherCode} · Ready for next booking
                    </Text>
                  </View>

                  <StatusBadge label="Saved" tone="good" />
                </View>
              ))}
            </View>
          </View>
        ) : null}

        <View style={{ gap: spacing.xs }}>
          <Text
            style={[
              typography.h3,
              { color: colors.ink, includeFontPadding: false },
            ]}
          >
            Recent activity
          </Text>

          <View>
            {transactions.map((tx) => {
              const isPositive = Number(tx.pointsDelta || 0) >= 0;
              return (
                <View
                  key={tx.id}
                  style={[
                    styles.row,
                    {
                      minHeight: Math.max(68, accessibility.minTouchTarget),
                      borderBottomColor: colors.line,
                      paddingVertical: spacing.md,
                      gap: spacing.md,
                    },
                  ]}
                >
                  <ActivityIconBadge type={tx.type} />

                  <View style={styles.rowText}>
                    <Text
                      style={[
                        typography.title,
                        { color: colors.ink, includeFontPadding: false },
                      ]}
                    >
                      {tx.title}
                    </Text>
                    <Text
                      style={[
                        typography.copy,
                        { color: colors.sub, includeFontPadding: false },
                      ]}
                    >
                      {tx.dateLabel}
                    </Text>
                  </View>

                  <Text
                    style={[
                      typography.title,
                      {
                        color: isPositive ? colors.accent : colors.sub,
                        includeFontPadding: false,
                      },
                    ]}
                  >
                    {formatPointsDelta(tx.pointsDelta)}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      </View>

      <RedeemPointsSheet
        visible={Boolean(selectedReward)}
        reward={selectedReward}
        onClose={() => setSelectedReward(null)}
      />
    </CustomerScreenLayout>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconBox: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
});
