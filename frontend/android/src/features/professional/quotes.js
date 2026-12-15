export function parseQuoteAmount(value) {
  const amount = String(value).trim();
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(amount)) {
    return null;
  }

  const parsed = Number(amount.replace(/,/g, ''));
  return Number.isSafeInteger(parsed) ? parsed : null;
}

export function calculateQuoteTotal(items) {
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
  const errors = {
    items: quote.items.map((item) => {
      const itemErrors = {};
      if (!item.description.trim()) {
        itemErrors.description = 'Enter an item description.';
      }

      const amount = parseQuoteAmount(item.amount);
      if (amount === null || amount < 1) {
        itemErrors.amount = 'Enter a whole LKR amount greater than zero.';
      }

      return itemErrors;
    }),
    warranty: '',
  };

  if (!quote.warranty.trim()) {
    errors.warranty = 'Enter a warranty term or state that no warranty is offered.';
  }

  const hasItemErrors = errors.items.some((item) => Object.keys(item).length > 0);
  return hasItemErrors || errors.warranty ? errors : {};
}

export function formatLkr(amount) {
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new RangeError('A non-negative whole LKR amount is required.');
  }
  return `LKR ${amount.toLocaleString('en-LK')}`;
}
