/**
 * Skillora Module 8 — Loyalty Wallet, Earning & Redemption (@skillora/shared)
 * Requirements: FR-40, FR-41
 */

export const LOYALTY_TRANSACTION_TYPES = Object.freeze({
  EARN_SERVICE: 'EARN_SERVICE',
  EARN_REVIEW: 'EARN_REVIEW',
  EARN_REFERRAL: 'EARN_REFERRAL',
  REDEEM: 'REDEEM',
});

export const SEEDED_REWARDS = Object.freeze([
  {
    id: 'rw-lkr-500',
    title: 'LKR 500 off a service',
    description: 'LKR 500 off an eligible service.',
    pointsRequired: 1000,
    discountLkr: 500,
    active: true,
  },
]);

export const SEEDED_LOYALTY_TRANSACTIONS = Object.freeze([
  {
    id: 'ltx-01',
    type: LOYALTY_TRANSACTION_TYPES.EARN_SERVICE,
    title: 'AC service',
    dateLabel: '16 Dec',
    pointsDelta: 200,
  },
  {
    id: 'ltx-02',
    type: LOYALTY_TRANSACTION_TYPES.EARN_REVIEW,
    title: 'Service review',
    dateLabel: '16 Dec',
    pointsDelta: 40,
  },
]);

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatPoints(value) {
  return Number(value || 0).toLocaleString('en-US');
}

export function formatPointsDelta(delta) {
  const num = Number(delta || 0);
  if (num > 0) {
    return `+${formatPoints(num)}`;
  }
  if (num < 0) {
    return `-${formatPoints(Math.abs(num))}`;
  }
  return '0';
}

export function formatLoyaltyDate(date = new Date()) {
  const parsed = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(parsed.getTime())) {
    return '16 Dec';
  }
  const day = parsed.getDate();
  const month = SHORT_MONTHS[parsed.getMonth()] || 'Dec';
  return `${day} ${month}`;
}

export function validateRedemption({ pointsBalance = 0, reward } = {}) {
  const safeBalance = Number(pointsBalance || 0);
  if (!reward || reward.active === false || !(reward.pointsRequired > 0)) {
    return {
      valid: false,
      remainingPoints: safeBalance,
      shortfall: 0,
      error: 'This reward is no longer available.',
    };
  }

  const remaining = safeBalance - reward.pointsRequired;
  if (remaining < 0) {
    const shortfall = Math.abs(remaining);
    return {
      valid: false,
      remainingPoints: 0,
      shortfall,
      error: `You need ${formatPoints(shortfall)} more points to redeem this reward.`,
    };
  }

  return {
    valid: true,
    remainingPoints: remaining,
    shortfall: 0,
    error: null,
  };
}

export function createCustomerLoyaltyApi(apiClient) {
  return {
    getWallet: () => apiClient.get('/customers/me/loyalty-wallet'),

    listTransactions: (params = {}) =>
      apiClient.get('/customers/me/loyalty-transactions', { query: params }),

    listRewards: () => apiClient.get('/loyalty/rewards'),

    redeemReward: (payload) =>
      apiClient.post('/loyalty/redeem', payload, {
        idempotent: true,
        idempotencyOperation: 'loyalty-redeem',
      }),
  };
}
