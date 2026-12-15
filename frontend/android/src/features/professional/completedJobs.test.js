import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateEarningsSummary,
  getRecentDailyEarnings,
  isValidCustomerRating,
  sampleCompletedJobs,
} from './completedJobs.js';

test('completed-job summaries count earnings and round average ratings', () => {
  assert.deepEqual(calculateEarningsSummary(sampleCompletedJobs), {
    total: 84500,
    jobCount: 18,
    averageRating: 4.9,
    ratingCount: 18,
  });
});

test('earnings summary handles empty and unrated job lists', () => {
  assert.deepEqual(calculateEarningsSummary([]), {
    total: 0,
    jobCount: 0,
    averageRating: null,
    ratingCount: 0,
  });
  assert.deepEqual(calculateEarningsSummary([{ amount: 2400, rating: null }]), {
    total: 2400,
    jobCount: 1,
    averageRating: null,
    ratingCount: 0,
  });
  assert.equal(isValidCustomerRating(1), true);
  assert.equal(isValidCustomerRating(5), true);
  assert.equal(isValidCustomerRating(0), false);
  assert.equal(isValidCustomerRating(5.5), false);
});

test('daily earnings aggregate multiple jobs and retain days with no jobs', () => {
  assert.deepEqual(getRecentDailyEarnings(sampleCompletedJobs, 3), [
    { day: 12, amount: 8000 },
    { day: 13, amount: 6500 },
    { day: 14, amount: 14500 },
  ]);
});

test('daily earnings return an empty result without valid December entries', () => {
  assert.deepEqual(getRecentDailyEarnings([]), []);
  assert.deepEqual(getRecentDailyEarnings([
    { day: 32, month: 'Dec', amount: 1000 },
    { day: 14, month: 'Nov', amount: 2000 },
  ]), []);
  assert.throws(() => getRecentDailyEarnings([], 0), RangeError);
});
