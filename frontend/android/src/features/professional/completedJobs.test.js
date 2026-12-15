import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateEarningsSummary,
  getRecentDailyEarnings,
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
});

test('daily earnings aggregate multiple jobs and retain days with no jobs', () => {
  assert.deepEqual(getRecentDailyEarnings(sampleCompletedJobs, 3), [
    { day: 12, amount: 8000 },
    { day: 13, amount: 6500 },
    { day: 14, amount: 14500 },
  ]);
});
