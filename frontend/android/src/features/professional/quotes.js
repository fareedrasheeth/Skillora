export function parseQuoteAmount(value) {
  const amount = String(value).trim();
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(amount)) {
    return null;
  }

  const parsed = Number(amount.replace(/,/g, ''));
  return Number.isSafeInteger(parsed) ? parsed : null;
}

export function calculateQuoteTotal(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return null;
  }

  let total = 0;
  for (const item of items) {
    const amount = parseQuoteAmount(item.amount);
    if (amount === null || !Number.isSafeInteger(total + amount)) {
      return null;
    }
    total += amount;
  }

  return total;
}

export function validateQuote(quote) {
  const items = Array.isArray(quote?.items) ? quote.items : [];
  const errors = {};

  if (items.length === 0) {
    errors.form = 'Add at least one quote item.';
  } else {
    errors.items = items.map((item) => {
      const itemErrors = {};
      if (!item.description?.trim()) {
        itemErrors.description = 'Enter an item description.';
      }

      const amount = parseQuoteAmount(item.amount);
      if (amount === null || amount < 1) {
        itemErrors.amount = 'Enter a whole LKR amount greater than zero.';
      }

      return itemErrors;
    });

    if (!errors.items.some((item) => Object.keys(item).length > 0)) {
      delete errors.items;
    }
  }

  if (!quote?.warranty?.trim()) {
    errors.warranty = 'Enter a warranty term or state that no warranty is offered.';
  }

  return Object.keys(errors).length > 0 ? errors : {};
}

export function formatLkr(amount) {
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new RangeError('A non-negative whole LKR amount is required.');
  }
  return `LKR ${amount.toLocaleString('en-LK')}`;
}

export function getQuoteStatus(status) {
  const statuses = {
    preview_prepared: {
      label: 'Preview quote prepared',
      description: 'Saved in this app session only. The customer has not received it.',
      nextAction: 'A live quote service is required to send this quote.',
      tone: 'warning',
    },
    sent: {
      label: 'Sent to customer',
      description: 'The quote was sent and is awaiting the customer response.',
      nextAction: 'Wait for the customer response.',
      tone: 'primary',
    },
    accepted: {
      label: 'Accepted',
      description: 'The customer accepted this quote.',
      nextAction: 'The booking handoff is not connected in this preview.',
      tone: 'success',
    },
    declined: {
      label: 'Declined',
      description: 'The customer declined this quote.',
      nextAction: 'Review the response and prepare a revision if appropriate.',
      tone: 'danger',
    },
    revised: {
      label: 'Revised quote sent',
      description: 'A revised quote is awaiting the customer response.',
      nextAction: 'Wait for the customer response to the revised quote.',
      tone: 'primary',
    },
  };

  return statuses[status] || {
    label: 'Status unavailable',
    description: 'The quote outcome could not be determined.',
    nextAction: 'Refresh the quote from the live service when available.',
    tone: 'danger',
  };
}

export function normalizeQuoteStatus(status) {
  if (typeof status !== 'string' || !status.trim()) {
    return 'sent';
  }

  const normalized = status.trim().toLowerCase().replace(/[\s-]+/g, '_');
  const map = {
    preview_prepared: 'preview_prepared',
    sent: 'sent',
    submitted: 'sent',
    pending: 'sent',
    accepted: 'accepted',
    declined: 'declined',
    rejected: 'declined',
    revised: 'revised',
  };
  return map[normalized] || normalized;
}

export function buildQuoteSubmissionPayload(quote = {}) {
  const items = Array.isArray(quote.items) ? quote.items : [];
  const normalizedItems = items.map((item) => {
    const amount = parseQuoteAmount(item.amount);
    if (amount === null || amount < 1) {
      throw new TypeError('Every quote item must have a valid positive whole LKR amount.');
    }
    return {
      ...(item.id ? { id: String(item.id) } : {}),
      description: String(item.description || '').trim(),
      amount,
    };
  });

  const total = calculateQuoteTotal(normalizedItems);
  if (total === null || total < 1) {
    throw new TypeError('Quote total could not be calculated.');
  }

  return {
    items: normalizedItems,
    total,
    warranty: String(quote.warranty || '').trim(),
    ...(quote.expectedVersion !== undefined ? { expectedVersion: quote.expectedVersion } : {}),
  };
}

export function normalizeQuoteResponse(response = {}) {
  const source = response?.quote || response || {};
  const total = typeof source.total === 'number'
    ? source.total
    : calculateQuoteTotal(source.items || []);

  return {
    id: source.id || null,
    requestId: source.requestId || source.serviceRequestId || null,
    bookingId: source.bookingId || null,
    status: normalizeQuoteStatus(source.status),
    items: Array.isArray(source.items)
      ? source.items.map((item, index) => ({
          id: String(item.id || `item-${index + 1}`),
          description: String(item.description || ''),
          amount: String(item.amount ?? ''),
        }))
      : [],
    warranty: String(source.warranty || ''),
    total,
    formattedTotal: Number.isSafeInteger(total) && total >= 0 ? formatLkr(total) : 'LKR —',
    version: source.version,
  };
}

export function createQuotesApi(apiClient) {
  const requiredMethods = ['get', 'post', 'put'];
  if (!apiClient || typeof apiClient !== 'object'
    || requiredMethods.some((method) => typeof apiClient[method] !== 'function')) {
    throw new TypeError('A shared API client with get, post, and put methods is required.');
  }

  return {
    getQuote(quoteId, options) {
      if (typeof quoteId !== 'string' || !quoteId.trim()) {
        throw new TypeError('A quote ID is required.');
      }
      return apiClient.get(`quotes/${encodeURIComponent(quoteId.trim())}`, options);
    },
    submitQuote(requestId, quote, options) {
      if (typeof requestId !== 'string' || !requestId.trim()) {
        throw new TypeError('A service request ID is required.');
      }
      return apiClient.post(
        `service-requests/${encodeURIComponent(requestId.trim())}/quotes`,
        buildQuoteSubmissionPayload(quote),
        {
          idempotent: true,
          idempotencyOperation: 'quote-submit',
          ...options,
        },
      );
    },
    reviseQuote(quoteId, quote, options) {
      if (typeof quoteId !== 'string' || !quoteId.trim()) {
        throw new TypeError('A quote ID is required.');
      }
      return apiClient.put(
        `quotes/${encodeURIComponent(quoteId.trim())}`,
        buildQuoteSubmissionPayload(quote),
        options,
      );
    },
  };
}
