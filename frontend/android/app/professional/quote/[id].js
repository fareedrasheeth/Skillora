import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';
import { mapApiErrorToForm } from '@skillora/shared';
import {
  ActionButton,
  FeedbackMessage,
  PreviewNotice,
  RouteFallback,
  Screen,
  ScreenTitle,
  Surface,
  TextField,
  useProfessionalTheme,
} from '../../../src/features/professional/components.js';
import { useProfessionalProfile } from '../../../src/features/professional/ProfessionalContext.js';
import {
  calculateQuoteTotal,
  formatLkr,
  getQuoteStatus,
  parseQuoteAmount,
  validateQuote,
} from '../../../src/features/professional/quotes.js';

const exampleQuote = {
  items: [
    { id: 'labour', description: 'Labour', amount: '3,000' },
    { id: 'parts', description: 'Drain hose & fittings', amount: '1,500' },
  ],
  warranty: '30 days',
};

function copyQuote(quote) {
  return {
    items: quote.items.map((item) => ({ ...item })),
    warranty: quote.warranty,
  };
}

export default function ItemisedQuoteScreen() {
  const theme = useProfessionalTheme();
  const { id } = useLocalSearchParams();
  const {
    isAuthenticated,
    serviceRequests,
    submitQuoteForRequest,
  } = useProfessionalProfile();
  const request = typeof id === 'string'
    ? serviceRequests.find((item) => item.id === id)
    : undefined;
  const [quote, setQuote] = useState(() => copyQuote(request?.quote || exampleQuote));
  const [errors, setErrors] = useState({});
  const [editing, setEditing] = useState(!request?.quote);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ message: '', tone: 'info' });

  if (!request) {
    return (
      <RouteFallback
        title="Request not found"
        message="This request is not available."
        href="/professional/jobs"
        actionLabel="Back to requests"
      />
    );
  }

  const total = calculateQuoteTotal(quote.items);
  const quoteStatus = request.quote ? getQuoteStatus(request.quote.status) : null;
  const quoteStatusColor = quoteStatus
    ? {
      warning: theme.warning,
      primary: theme.primary,
      success: theme.success,
      danger: theme.danger,
    }[quoteStatus.tone]
    : theme.primary;

  function updateItem(idValue, field, value) {
    setQuote((current) => ({
      ...current,
      items: current.items.map((item) => (
        item.id === idValue ? { ...item, [field]: value } : item
      )),
    }));
    setErrors({});
    setFeedback({ message: '', tone: 'info' });
    setEditing(true);
  }

  function addItem() {
    setQuote((current) => ({
      ...current,
      items: [
        ...current.items,
        { id: `item-${Date.now()}`, description: '', amount: '' },
      ],
    }));
    setEditing(true);
    setErrors({});
    setFeedback({ message: '', tone: 'info' });
  }

  function removeItem(itemId) {
    if (quote.items.length <= 1) {
      return;
    }

    setQuote((current) => ({
      ...current,
      items: current.items.filter((item) => item.id !== itemId),
    }));
    setErrors({});
    setFeedback({ message: '', tone: 'info' });
    setEditing(true);
  }

  async function handleSaveQuote() {
    const validationErrors = validateQuote(quote);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const quoteTotal = calculateQuoteTotal(quote.items);
    if (quoteTotal === null) {
      setErrors({ form: 'The quote total is too large to calculate safely.' });
      return;
    }

    setSubmitting(true);
    setFeedback({ message: '', tone: 'info' });
    try {
      const result = await submitQuoteForRequest({
        requestId: request.id,
        quote,
        existingQuote: request.quote,
      });
      setEditing(false);
      setFeedback({
        message: result.mode === 'live'
          ? 'Quotation submitted to the customer.'
          : 'Preview quote saved locally. Sign in to send this quote to the customer.',
        tone: 'success',
      });
    } catch (error) {
      const mapped = mapApiErrorToForm(error, ['warranty', 'items']);
      setErrors((current) => ({
        ...current,
        ...(mapped.fieldErrors.warranty ? { warranty: mapped.fieldErrors.warranty } : {}),
        form: mapped.requestId ? `${mapped.formError} (Ref: ${mapped.requestId})` : mapped.formError,
      }));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Screen>
      <Link
        href={{ pathname: '/professional/request/[id]', params: { id: request.id } }}
        asChild
      >
        <Pressable accessibilityRole="button" style={styles.back}>
          <Text style={[styles.backText, { color: theme.primary }]}>‹  Request {request.id}</Text>
        </Pressable>
      </Link>
      <ScreenTitle
        eyebrow={request.customer}
        title="Itemised quote"
        subtitle={`For: ${request.title}`}
      />
      <PreviewNotice>
        {isAuthenticated
          ? 'Review every line before sending. Submitted quotes are delivered to the customer for booking.'
          : 'Example quote values. Review every line before saving. This preview does not send a quote to the customer.'}
      </PreviewNotice>

      {editing ? (
        <>
          <View style={styles.heading}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Quote items · LKR</Text>
          </View>
          <View style={styles.items}>
            {quote.items.map((item, index) => (
              <Surface key={item.id} style={styles.itemCard}>
                <View style={styles.itemHeading}>
                  <Text style={[styles.itemNumber, { color: theme.textMuted }]}>Item {index + 1}</Text>
                  {quote.items.length > 1 ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Remove item ${index + 1}`}
                      disabled={submitting}
                      onPress={() => removeItem(item.id)}
                      style={styles.removeAction}
                    >
                      <Text style={[styles.removeText, { color: theme.danger }]}>Remove</Text>
                    </Pressable>
                  ) : null}
                </View>
                <TextField
                  label="Description"
                  value={item.description}
                  disabled={submitting}
                  onChangeText={(value) => updateItem(item.id, 'description', value)}
                  error={errors.items?.[index]?.description}
                />
                <TextField
                  label="Amount · LKR"
                  value={item.amount}
                  disabled={submitting}
                  onChangeText={(value) => updateItem(item.id, 'amount', value)}
                  error={errors.items?.[index]?.amount}
                  keyboardType="numeric"
                />
              </Surface>
            ))}
          </View>

          <ActionButton disabled={submitting} onPress={addItem} secondary>Add quote item</ActionButton>
          <View style={styles.warranty}>
            <TextField
              label="Warranty"
              value={quote.warranty}
              disabled={submitting}
              onChangeText={(value) => {
                setQuote((current) => ({ ...current, warranty: value }));
                setErrors({});
                setFeedback({ message: '', tone: 'info' });
              }}
              error={errors.warranty}
            />
          </View>
          <Surface style={[styles.totalCard, { backgroundColor: theme.surfaceMuted }]}>
            <Text style={[styles.totalLabel, { color: theme.textMuted }]}>Quote total</Text>
            <Text style={[styles.totalValue, { color: theme.text }]}>
              {total === null ? 'Complete valid line items' : formatLkr(total)}
            </Text>
          </Surface>
          {errors.form ? (
            <FeedbackMessage message={errors.form} tone="danger" style={styles.formError} />
          ) : null}
          <View style={styles.submit}>
            <ActionButton
              loading={submitting}
              loadingLabel="Sending quote..."
              onPress={handleSaveQuote}
            >
              {isAuthenticated ? 'Send quote' : 'Preview save'} · {total === null ? 'LKR —' : formatLkr(total)}
            </ActionButton>
          </View>
        </>
      ) : (
        <>
          <Surface style={[styles.savedNotice, { backgroundColor: theme.surfaceMuted }]}>
            <Text style={[styles.savedTitle, { color: quoteStatusColor }]}>
              {quoteStatus.label}
            </Text>
            <Text style={[styles.detail, { color: theme.text }]}>
              {quoteStatus.description}
            </Text>
            <Text style={[styles.detail, { color: theme.textMuted }]}>
              Next: {quoteStatus.nextAction}
            </Text>
          </Surface>
          <FeedbackMessage message={feedback.message} tone={feedback.tone} />
          <View style={styles.savedItems}>
            {request.quote.items.map((item) => (
              <View key={item.id} style={[styles.savedRow, { borderBottomColor: theme.border }]}>
                <Text style={[styles.savedDescription, { color: theme.text }]}>{item.description}</Text>
                <Text style={[styles.savedAmount, { color: theme.text }]}>
                  {parseQuoteAmount(item.amount) === null
                    ? 'Amount unavailable'
                    : formatLkr(parseQuoteAmount(item.amount))}
                </Text>
              </View>
            ))}
            <View style={styles.savedRow}>
              <Text style={[styles.savedDescription, styles.totalLabel, { color: theme.text }]}>Total</Text>
              <Text style={[styles.savedAmount, styles.totalValue, { color: theme.primary }]}>
                {request.quote.formattedTotal}
              </Text>
            </View>
            <Text style={[styles.detail, { color: theme.textMuted }]}>
              Warranty: {request.quote.warranty}
            </Text>
          </View>
          {request.quote.status === 'accepted' ? null : (
            <ActionButton onPress={() => setEditing(true)} secondary>
              {['sent', 'declined', 'revised'].includes(request.quote.status)
                ? (isAuthenticated ? 'Revise quote' : 'Prepare a revised quote preview')
                : (isAuthenticated ? 'Edit quote' : 'Edit preview quote')}
            </ActionButton>
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: {
    minHeight: 44,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  backText: {
    fontSize: 14,
    fontWeight: '700',
  },
  heading: {
    marginTop: 20,
    marginBottom: 11,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  items: {
    gap: 11,
    marginBottom: 14,
  },
  itemCard: {
    paddingBottom: 2,
  },
  itemHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  itemNumber: {
    fontSize: 12,
    fontWeight: '700',
  },
  removeAction: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  removeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  warranty: {
    marginTop: 18,
  },
  totalCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
  totalValue: {
    fontSize: 17,
    fontWeight: '800',
  },
  formError: {
    marginTop: 12,
  },
  submit: {
    marginTop: 18,
    marginBottom: 28,
  },
  savedNotice: {
    gap: 8,
    marginTop: 22,
    borderWidth: 0,
  },
  savedTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  savedItems: {
    gap: 12,
    marginTop: 22,
    marginBottom: 24,
  },
  savedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  savedDescription: {
    flex: 1,
    fontSize: 14,
  },
  savedAmount: {
    fontSize: 14,
    fontWeight: '700',
  },
  detail: {
    fontSize: 13,
    lineHeight: 20,
  },
});
