/**
 * Skillora Module 6 — Service Rating & Reviews (@skillora/shared)
 * Requirements: FR-31, FR-40
 */

export const REVIEW_POINTS_REWARD = 40;

export function validateServiceReview({
  rating,
  comment = '',
  alreadyReviewed = false,
} = {}) {
  if (alreadyReviewed) {
    return {
      valid: false,
      fieldErrors: {
        rating: 'You have already submitted a review for this visit.',
      },
    };
  }

  const fieldErrors = {};
  const numericRating = Number(rating);
  if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
    fieldErrors.rating = 'Select a rating from 1 to 5 stars.';
  }

  if (comment && String(comment).trim().length > 1000) {
    fieldErrors.comment = 'Review must be 1,000 characters or fewer.';
  }

  return {
    valid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
  };
}

export function createCustomerReviewsApi(apiClient) {
  return {
    submitReview: (workOrderId, { rating, comment = '' }) =>
      apiClient.post(
        `/work-orders/${workOrderId}/review`,
        {
          rating: Number(rating),
          comment: String(comment || '').trim(),
        },
        {
          idempotent: true,
          idempotencyOperation: 'work-order-review',
        }
      ),
  };
}
