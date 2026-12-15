import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';
import {
  ActionButton,
  PreviewNotice,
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
  const { serviceRequests, setServiceRequests } = useProfessionalProfile();
  const request = typeof id === 'string'
    ? serviceRequests.find((item) => item.id === id)
    : undefined;
  const [quote, setQuote] = useState(() => copyQuote(request?.quote || exampleQuote));
  const [errors, setErrors] = useState({});
  const [editing, setEditing] = useState(!request?.quote);

  if (!request) {
    return (
      <Screen>
        <ScreenTitle title="Request not found" />
        <Surface>
          <Text style={[styles.detail, { color: theme.textMuted }]}>
            This request is not available in the current preview.
          </Text>
        </Surface>
      </Screen>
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
    setEditing(true);
  }

  function savePreviewQuote() {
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

    setServiceRequests((current) => current.map((item) => (
      item.id === request.id
        ? {
          ...item,
          quote: {
            ...copyQuote(quote),
            status: 'preview_prepared',
            total: quoteTotal,
            formattedTotal: formatLkr(quoteTotal),
          },
        }
        : item
    )));
    setEditing(false);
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
        Example quote values. Review every line before saving. This preview does not send a quote to the customer.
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
                  onChangeText={(value) => updateItem(item.id, 'description', value)}
                  error={errors.items?.[index]?.description}
                />
                <TextField
                  label="Amount · LKR"
                  value={item.amount}
                  onChangeText={(value) => updateItem(item.id, 'amount', value)}
                  error={errors.items?.[index]?.amount}
                  keyboardType="numeric"
                />
              </Surface>
            ))}
          </View>

          <ActionButton onPress={addItem} secondary>Add quote item</ActionButton>
          <View style={styles.warranty}>
            <TextField
              label="Warranty"
              value={quote.warranty}
              onChangeText={(value) => {
                setQuote((current) => ({ ...current, warranty: value }));
                setErrors({});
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
            <Text accessibilityLiveRegion="polite" style={[styles.formError, { color: theme.danger }]}>
              {errors.form}
            </Text>
          ) : null}
          <View style={styles.submit}>
            <ActionButton onPress={savePreviewQuote}>
              Preview save · {total === null ? 'LKR —' : formatLkr(total)}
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
                ? 'Prepare a revised quote preview'
                : 'Edit preview quote'}
            </ActionButton>
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: {
    minHeight: 42,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  backText: {
    fontSize: 14,
    fontWeight: '700',
  },
  heading: {
    marginTop: 20,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  items: {
    gap: 10,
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
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 8,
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
    marginTop: 6,
  },
  totalLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  totalValue: {
    fontSize: 17,
    fontWeight: '800',
  },
  formError: {
    marginTop: 10,
    fontSize: 13,
  },
  submit: {
    marginTop: 18,
  },
  savedNotice: {
    gap: 7,
    marginTop: 18,
  },
  savedTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  detail: {
    fontSize: 13,
    lineHeight: 20,
  },
  savedItems: {
    gap: 10,
    marginTop: 18,
    marginBottom: 20,
  },
  savedRow: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderBottomWidth: 1,
  },
  savedDescription: {
    flex: 1,
    fontSize: 13,
  },
  savedAmount: {
    fontSize: 13,
    fontWeight: '700',
  },
});
