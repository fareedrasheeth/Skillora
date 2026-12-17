import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateEarningsSummary,
  createHistoryApi,
  getRecentDailyEarnings,
  isValidCustomerRating,
  normalizeCompletedJob,
  normalizeEarningsSummaryResponse,
  normalizeHistoryPageResponse,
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

test('history normalization, pagination, and createHistoryApi map completed jobs and earnings', async () => {
  const job = normalizeCompletedJob({
    id: 'JOB-1001',
    title: 'AC coil clean',
    customerName: 'Anjali Fernando',
    completedAt: '2026-12-16T10:30:00.000Z',
    earnings: 5200,
    rating: 5,
    bookingId: 'BK-1842',
  });
  assert.equal(job.day, 16);
  assert.equal(job.month, 'Dec');
  assert.equal(job.amount, 5200);
  assert.equal(job.bookingId, 'BK-1842');

  const page = normalizeHistoryPageResponse({
    items: [job],
    page: 0,
    size: 20,
    totalItems: 25,
  });
  assert.equal(page.hasMore, true);
  assert.equal(page.jobs.length, 1);

  const earnings = normalizeEarningsSummaryResponse(
    {
      total: 12000,
      jobCount: 3,
      averageRating: 4.85,
      ratingCount: 2,
      dailyEarnings: [{ day: 16, amount: 5200 }],
    },
    [job],
  );
  assert.equal(earnings.summary.averageRating, 4.9);
  assert.deepEqual(earnings.dailyEarnings, [{ day: 16, amount: 5200 }]);

  const calls = [];
  const api = createHistoryApi({
    get: (...args) => {
      calls.push({ method: 'get', args });
      return Promise.resolve({});
    },
    getPage: (...args) => {
      calls.push({ method: 'getPage', args });
      return Promise.resolve({ items: [] });
    },
  });

  await api.listCompletedJobs({ page: 1, size: 10 });
  await api.getEarningsSummary({ month: '2026-12' });

  assert.deepEqual(calls, [
    { method: 'getPage', args: ['professionals/me/completed-jobs', { page: 1, size: 10 }, undefined] },
    { method: 'get', args: ['professionals/me/earnings', { query: { month: '2026-12' } }] },
  ]);
});
