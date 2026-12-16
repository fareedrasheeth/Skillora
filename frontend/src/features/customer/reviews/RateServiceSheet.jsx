import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Star } from 'lucide-react-native';
import {
  CustomerBottomSheet,
  CustomerButton,
  CustomerInput,
  StatusBadge,
} from '@/components/customer';
import { validateServiceReview } from '../../../../shared/src/customerReviews';
import { useCustomerBookings } from '@/hooks/useCustomerBookings';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';
import { useCustomerToast } from '@/context/CustomerToastContext';

function RateServiceForm({
  workOrderId,
  existingReview,
  onSubmitted,
  onClose,
}) {
  const { submitWorkOrderReview } = useCustomerBookings();
  const { colors, typography, radii, spacing, accessibility } = useCustomerTheme();
  const { showToast } = useCustomerToast();

  const isAlreadyReviewed = Boolean(existingReview);
  const [rating, setRating] = useState(existingReview?.rating || 0);
  const [comment, setComment] = useState(existingReview?.comment || '');
  const [errorMessage, setErrorMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    const check = validateServiceReview({
      rating,
      comment,
      alreadyReviewed: isAlreadyReviewed,
    });
    if (!check.valid) {
      setErrorMessage(
        check.fieldErrors.rating ||
          check.fieldErrors.comment ||
          'Select a rating from 1 to 5 stars.'
      );
      return;
    }

    setErrorMessage(null);
    setSubmitting(true);
    try {
      const saved = await submitWorkOrderReview(workOrderId, {
        rating,
        comment,
      });
      onClose?.();
      showToast(
        `Review saved · ${saved.pointsEarned ?? 40} points earned`
      );
      onSubmitted?.(saved);
    } catch (err) {
      setErrorMessage(err?.message || 'Unable to submit review right now.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      {isAlreadyReviewed ? (
        <StatusBadge label="Review submitted" tone="good" />
      ) : null}

      <View
        accessibilityRole="adjustable"
        accessibilityLabel={`Rating ${rating} out of 5 stars`}
        style={[styles.starsRow, { gap: spacing.sm }]}
      >
        {[1, 2, 3, 4, 5].map((starValue) => {
          const filled = starValue <= rating;
          return (
            <Pressable
              key={starValue}
              accessibilityRole="button"
              accessibilityLabel={`${starValue} ${starValue === 1 ? 'star' : 'stars'}`}
              accessibilityState={{ selected: filled, disabled: isAlreadyReviewed }}
              disabled={isAlreadyReviewed}
              onPress={() => {
                setRating(starValue);
                if (errorMessage) {
                  setErrorMessage(null);
                }
              }}
              style={({ pressed }) => [
                styles.starCircle,
                {
                  width: Math.max(52, accessibility.minTouchTarget),
                  height: Math.max(52, accessibility.minTouchTarget),
                  borderRadius: radii.pill,
                  backgroundColor: filled ? colors.gold : colors.honey,
                  opacity: pressed && !isAlreadyReviewed ? 0.8 : 1,
                },
              ]}
            >
              <Star
                size={24}
                color={filled ? colors.ink : colors.warn}
                fill={filled ? colors.ink : 'transparent'}
                strokeWidth={1.85}
              />
            </Pressable>
          );
        })}
      </View>

      {errorMessage ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[
            typography.meta,
            { color: colors.bad, includeFontPadding: false },
          ]}
        >
          {errorMessage}
        </Text>
      ) : null}

      <CustomerInput
        name="reviewComment"
        label="Your review"
        placeholder="Clear quote and a tidy repair."
        value={comment}
        onChangeText={setComment}
        editable={!isAlreadyReviewed}
        multiline
        numberOfLines={2}
      />

      {isAlreadyReviewed ? (
        <CustomerButton title="Done" variant="secondary" onPress={onClose} />
      ) : (
        <CustomerButton
          title="Submit review"
          loading={submitting}
          onPress={handleSubmit}
        />
      )}
    </>
  );
}

/**
 * RateServiceSheet — matches 04-android-customer/sheets/36-rate-your-service.png
 * Triggers Toast 60-review-saved-40-points-earned.png
 */
function RateServiceSheet({
  visible,
  workOrderId = 'WO-904',
  categoryName = 'AC repair',
  providerName = 'Nimal Perera',
  onSubmitted,
  onClose,
}) {
  const { getReviewForWorkOrder } = useCustomerBookings();
  const existingReview = getReviewForWorkOrder(workOrderId);

  return (
    <CustomerBottomSheet
      visible={visible}
      title="Rate your service"
      subtitle={`${categoryName} by ${providerName}`}
      onClose={onClose}
    >
      {visible ? (
        <RateServiceForm
          workOrderId={workOrderId}
          existingReview={existingReview}
          onSubmitted={onSubmitted}
          onClose={onClose}
        />
      ) : null}
    </CustomerBottomSheet>
  );
}

export default RateServiceSheet;

const styles = StyleSheet.create({
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  starCircle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
