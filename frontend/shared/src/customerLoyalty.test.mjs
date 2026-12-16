import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SEEDED_LOYALTY_TRANSACTIONS,
  SEEDED_REWARDS,
  createCustomerLoyaltyApi,
  formatLoyaltyDate,
  formatPoints,
  formatPointsDelta,
  validateRedemption,
} from './customerLoyalty.js';
import { createApiClient } from './apiClient.js';

test('validateRedemption checks balance sufficiency, exact match, shortfall, and inactive reward', () => {
  const reward = SEEDED_REWARDS[0];

  const sufficient = validateRedemption({ pointsBalance: 1240, reward });
  assert.deepEqual(sufficient, {
    valid: true,
    remainingPoints: 240,
    shortfall: 0,
    error: null,
  });

  const exact = validateRedemption({ pointsBalance: 1000, reward });
  assert.deepEqual(exact, {
    valid: true,
    remainingPoints: 0,
    shortfall: 0,
    error: null,
  });

  const insufficient = validateRedemption({ pointsBalance: 240, reward });
  assert.equal(insufficient.valid, false);
  assert.equal(insufficient.shortfall, 760);
  assert.match(insufficient.error, /760 more points/);

  const inactive = validateRedemption({
    pointsBalance: 5000,
    reward: { ...reward, active: false },
  });
  assert.equal(inactive.valid, false);
  assert.match(inactive.error, /no longer available/i);
});

test('formatPoints and formatPointsDelta format Figma 18-rewards numbers', () => {
  assert.equal(formatPoints(1240), '1,240');
  assert.equal(formatPointsDelta(200), '+200');
  assert.equal(formatPointsDelta(40), '+40');
  assert.equal(formatPointsDelta(-1000), '-1,000');
  assert.equal(formatPointsDelta(0), '0');
  assert.equal(formatLoyaltyDate(new Date(2026, 11, 16)), '16 Dec');
  assert.equal(SEEDED_LOYALTY_TRANSACTIONS.length, 2);
});

test('createCustomerLoyaltyApi calls loyalty endpoints with Idempotency-Key on redeem', async () => {
  const calls = [];
  const client = createApiClient({
    baseUrl: 'http://10.0.2.2:8080/api/v1',
    fetchImpl: async (url, init) => {
      calls.push({ url, init });
      return {
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => ({ remainingPoints: 240 }),
      };
    },
  });

  const api = createCustomerLoyaltyApi(client);

  await api.getWallet();
  assert.equal(
    calls[0].url,
    'http://10.0.2.2:8080/api/v1/customers/me/loyalty-wallet'
  );
  assert.equal(calls[0].init.method, 'GET');

  await api.listTransactions({ page: 0, size: 20 });
  assert.equal(
    calls[1].url,
    'http://10.0.2.2:8080/api/v1/customers/me/loyalty-transactions?page=0&size=20'
  );
  assert.equal(calls[1].init.method, 'GET');

  await api.listRewards();
  assert.equal(calls[2].url, 'http://10.0.2.2:8080/api/v1/loyalty/rewards');
  assert.equal(calls[2].init.method, 'GET');

  await api.redeemReward({ rewardId: 'rw-lkr-500' });
  assert.equal(calls[3].url, 'http://10.0.2.2:8080/api/v1/loyalty/redeem');
  assert.equal(calls[3].init.method, 'POST');
  assert.ok(calls[3].init.headers['Idempotency-Key']);
});
