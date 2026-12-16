import test from 'node:test';
import assert from 'node:assert/strict';
import {
  REVIEW_POINTS_REWARD,
  createCustomerReviewsApi,
  validateServiceReview,
} from './customerReviews.js';
import { createApiClient } from './apiClient.js';

test('FR-31 validateServiceReview enforces 1-5 rating and single review per work order', () => {
  assert.equal(validateServiceReview({ rating: 0 }).valid, false);
  assert.equal(validateServiceReview({ rating: 6 }).valid, false);
  assert.equal(
    validateServiceReview({ rating: 5, comment: 'Clear quote and a tidy repair.' }).valid,
    true
  );
  assert.equal(
    validateServiceReview({ rating: 5, alreadyReviewed: true }).valid,
    false
  );
  assert.equal(REVIEW_POINTS_REWARD, 40);
});

test('createCustomerReviewsApi posts idempotent review for work order', async () => {
  const calls = [];
  const client = createApiClient({
    fetchImpl: async (url, init) => {
      calls.push({ url, headers: init.headers, body: JSON.parse(init.body) });
      return {
        ok: true,
        status: 201,
        headers: { get: () => 'application/json' },
        json: async () => ({ id: 'rev-1', rating: 5, pointsEarned: 40 }),
      };
    },
  });

  const reviewsApi = createCustomerReviewsApi(client);
  await reviewsApi.submitReview('WO-904', {
    rating: 5,
    comment: '  Clear quote and a tidy repair. ',
  });

  assert.ok(calls[0].url.endsWith('/work-orders/WO-904/review'));
  assert.ok(calls[0].headers['Idempotency-Key'].startsWith('work-order-review-'));
  assert.equal(calls[0].body.rating, 5);
  assert.equal(calls[0].body.comment, 'Clear quote and a tidy repair.');
});
