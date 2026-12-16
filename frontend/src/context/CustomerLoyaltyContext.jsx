import React, {
  createContext,
  useCallback,
  useMemo,
  useState,
} from 'react';
import {
  LOYALTY_TRANSACTION_TYPES,
  SEEDED_LOYALTY_TRANSACTIONS,
  SEEDED_REWARDS,
  createCustomerLoyaltyApi,
  formatLoyaltyDate,
  validateRedemption,
} from '../../shared/src/customerLoyalty';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';

export const CustomerLoyaltyContext = createContext(null);

export function CustomerLoyaltyProvider({ children }) {
  const { api, customer, setCustomer } = useCustomerAuth();
  const loyaltyApi = useMemo(() => createCustomerLoyaltyApi(api), [api]);

  const [rewards, setRewards] = useState([...SEEDED_REWARDS]);
  const [transactions, setTransactions] = useState([
    ...SEEDED_LOYALTY_TRANSACTIONS,
  ]);
  const [redemptions, setRedemptions] = useState([]);

  const pointsBalance = customer?.loyaltyPoints ?? 1240;
  const monthlyEarned = customer?.monthlyEarnedPoints ?? 240;
  const tier = customer?.loyaltyTier || null;

  const availableVouchers = useMemo(
    () => redemptions.filter((v) => !v.applied),
    [redemptions]
  );

  const markVoucherApplied = useCallback((voucherId) => {
    if (!voucherId) {
      return;
    }
    setRedemptions((prev) =>
      prev.map((item) =>
        item.id === voucherId ? { ...item, applied: true } : item
      )
    );
  }, []);

  const refreshLoyalty = useCallback(async () => {
    const [walletResult, rewardsResult, txResult] = await Promise.allSettled([
      loyaltyApi.getWallet(),
      loyaltyApi.listRewards(),
      loyaltyApi.listTransactions(),
    ]);

    if (walletResult.status === 'fulfilled' && walletResult.value) {
      const w = walletResult.value;
      const nextPoints = w.pointsBalance ?? w.points_balance;
      const nextMonthly = w.monthlyEarnedPoints ?? w.monthly_earned_points;
      const nextTier = w.tier ?? w.loyaltyTier;
      setCustomer((prev) =>
        prev
          ? {
              ...prev,
              ...(typeof nextPoints === 'number'
                ? { loyaltyPoints: nextPoints }
                : {}),
              ...(typeof nextMonthly === 'number'
                ? { monthlyEarnedPoints: nextMonthly }
                : {}),
              ...(nextTier !== undefined ? { loyaltyTier: nextTier } : {}),
            }
          : prev
      );
    }

    if (rewardsResult.status === 'fulfilled') {
      const items = Array.isArray(rewardsResult.value?.items)
        ? rewardsResult.value.items
        : Array.isArray(rewardsResult.value)
          ? rewardsResult.value
          : null;
      if (items && items.length > 0) {
        setRewards(items);
      }
    }

    if (txResult.status === 'fulfilled') {
      const items = Array.isArray(txResult.value?.items)
        ? txResult.value.items
        : Array.isArray(txResult.value)
          ? txResult.value
          : null;
      if (items && items.length > 0) {
        setTransactions(items);
      }
    }
  }, [loyaltyApi, setCustomer]);

  const redeemReward = useCallback(
    async (reward) => {
      const check = validateRedemption({ pointsBalance, reward });
      if (!check.valid) {
        throw new Error(check.error);
      }

      const applyLocalRedemption = (res) => {
        const remainingPoints =
          res?.remainingPoints ??
          res?.pointsBalance ??
          pointsBalance - reward.pointsRequired;
        const voucherCode =
          res?.voucherCode ||
          `SKL-${reward.discountLkr || 500}-${String(Date.now()).slice(-4)}`;
        const dateLabel = formatLoyaltyDate(new Date());

        setCustomer((prev) =>
          prev ? { ...prev, loyaltyPoints: remainingPoints } : prev
        );

        const newTx = {
          id: `ltx-redeem-${Date.now()}`,
          type: LOYALTY_TRANSACTION_TYPES.REDEEM,
          title: reward.title,
          dateLabel,
          pointsDelta: -reward.pointsRequired,
          voucherCode,
        };
        setTransactions((prev) => [newTx, ...prev]);

        const voucherRecord = {
          id: res?.id || `rdm-${Date.now()}`,
          voucherCode,
          rewardId: reward.id,
          title: reward.title,
          discountLkr: reward.discountLkr ?? 500,
          pointsSpent: reward.pointsRequired,
          redeemedAtLabel: dateLabel,
        };
        setRedemptions((prev) => [voucherRecord, ...prev]);

        return {
          voucherCode,
          remainingPoints,
          pointsSpent: reward.pointsRequired,
          reward,
        };
      };

      try {
        const res = await loyaltyApi.redeemReward({ rewardId: reward.id });
        return applyLocalRedemption(res);
      } catch (err) {
        if (err?.status === 0) {
          return applyLocalRedemption(null);
        }
        throw err;
      }
    },
    [pointsBalance, loyaltyApi, setCustomer]
  );

  const value = useMemo(
    () => ({
      pointsBalance,
      monthlyEarned,
      tier,
      rewards,
      transactions,
      redemptions,
      availableVouchers,
      markVoucherApplied,
      refreshLoyalty,
      redeemReward,
    }),
    [
      pointsBalance,
      monthlyEarned,
      tier,
      rewards,
      transactions,
      redemptions,
      availableVouchers,
      markVoucherApplied,
      refreshLoyalty,
      redeemReward,
    ]
  );

  return (
    <CustomerLoyaltyContext.Provider value={value}>
      {children}
    </CustomerLoyaltyContext.Provider>
  );
}
