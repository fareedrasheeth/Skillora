import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Info, Star } from 'lucide-react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import {
  CustomerButton,
  CustomerHeaderBar,
  CustomerInput,
  StatusBadge,
} from '@/components/customer';
import ReopenTicketSheet from '@/features/customer/support/ReopenTicketSheet';
import { validateSupportFeedback } from '../../../../../../shared/src/customerSupport';
import { CUSTOMER_FEATURE_ROUTES } from '@/navigation/customerRoutes';
import { useCustomerSupport } from '@/hooks/useCustomerSupport';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';
import { useCustomerToast } from '@/context/CustomerToastContext';

/**
 * 29-support-feedback — Post-resolution CSAT rating + reopen option (CS-09, AT-12)
 */
export default function SupportFeedbackScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { getTicketById, getFeedbackForTicket, submitTicketFeedback } =
    useCustomerSupport();
  const { colors, typography, radii, spacing, accessibility } =
    useCustomerTheme();
  const { showToast } = useCustomerToast();

  const ticketIdParam =
    typeof params.ticketId === 'string' ? params.ticketId : 'SK-2172';
  const ticket = getTicketById(ticketIdParam);
  const existingFeedback = getFeedbackForTicket(ticket.id);
  const alreadySubmitted = Boolean(existingFeedback || ticket.feedbackSubmitted);

  const [rating, setRating] = useState(existingFeedback?.rating || 5);
  const [comment, setComment] = useState(existingFeedback?.comment || '');
  const [errorMessage, setErrorMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [reopenOpen, setReopenOpen] = useState(false);

  async function handleSubmit() {
    const check = validateSupportFeedback({
      rating,
      alreadySubmitted,
    });
    if (!check.valid) {
      setErrorMessage(check.error);
      return;
    }

    setErrorMessage(null);
    setSubmitting(true);
    try {
      await submitTicketFeedback(ticket.id, { rating, comment });
      showToast('Thank you for your feedback');
      router.back();
    } catch (err) {
      setErrorMessage(err?.message || 'Unable to submit feedback right now.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <CustomerScreenLayout scrollable>
      <View
        style={[
          styles.container,
          {
            paddingTop: spacing.xs,
            paddingBottom: spacing.sectionSm,
            gap: spacing.lg,
          },
        ]}
      >
        <View style={{ gap: spacing.lg }}>
          <CustomerHeaderBar title="Support feedback" />

          <View style={{ gap: spacing.xs + 2 }}>
            <Text
              style={[
                typography.h1,
                { color: colors.ink, includeFontPadding: false },
              ]}
            >
              How did we do?
            </Text>
            <Text
              style={[
                typography.body,
                { color: colors.sub, includeFontPadding: false },
              ]}
            >
              {ticket.id} · {ticket.subject}
            </Text>
          </View>

          {alreadySubmitted ? (
            <StatusBadge label="Feedback submitted" tone="good" />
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
                  accessibilityLabel={`${starValue} ${
                    starValue === 1 ? 'star' : 'stars'
                  }`}
                  accessibilityState={{
                    selected: filled,
                    disabled: alreadySubmitted,
                  }}
                  disabled={alreadySubmitted}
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
                      opacity: pressed && !alreadySubmitted ? 0.8 : 1,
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
            name="feedbackComment"
            label="Optional comment"
            placeholder="I could sign in again within minutes."
            value={comment}
            onChangeText={setComment}
            editable={!alreadySubmitted}
            multiline
            numberOfLines={2}
          />

          <CustomerButton
            title={
              alreadySubmitted
                ? 'Feedback saved'
                : `Submit ${rating}-star rating`
            }
            loading={submitting}
            disabled={alreadySubmitted || submitting}
            onPress={handleSubmit}
          />

          <View
            style={[
              styles.infoBanner,
              {
                backgroundColor: colors.tint,
                borderRadius: radii.surface,
                padding: spacing.lg,
                gap: spacing.md,
                marginTop: spacing.xs,
              },
            ]}
          >
            <Info
              size={20}
              color={colors.accent}
              strokeWidth={1.9}
              style={styles.infoIcon}
            />
            <View style={styles.infoText}>
              <Text
                style={[
                  typography.strong,
                  { color: colors.accent, includeFontPadding: false },
                ]}
              >
                Still need help?
              </Text>
              <Text
                style={[
                  typography.copy,
                  { color: colors.ink, includeFontPadding: false },
                ]}
              >
                Reopen this ticket while it is eligible and tell us what’s
                missing.
              </Text>
            </View>
          </View>
        </View>

        <CustomerButton
          title="Reopen with a reason"
          variant="secondary"
          onPress={() => setReopenOpen(true)}
        />
      </View>

      <ReopenTicketSheet
        visible={reopenOpen}
        ticket={ticket}
        onReopened={() =>
          router.replace(CUSTOMER_FEATURE_ROUTES.supportThread(ticket.id))
        }
        onClose={() => setReopenOpen(false)}
      />
    </CustomerScreenLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  starCircle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  infoIcon: {
    marginTop: 2,
  },
  infoText: {
    flex: 1,
    gap: 4,
  },
});
