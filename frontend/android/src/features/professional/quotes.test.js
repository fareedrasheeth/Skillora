import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildQuoteSubmissionPayload,
  calculateQuoteTotal,
  createQuotesApi,
  formatLkr,
  getQuoteStatus,
  normalizeQuoteResponse,
  normalizeQuoteStatus,
  parseQuoteAmount,
  validateQuote,
} from './quotes.js';

test('parses valid whole LKR amounts and rejects malformed values', () => {
  assert.equal(parseQuoteAmount('3,000'), 3000);
  assert.equal(parseQuoteAmount('1500'), 1500);
  assert.equal(parseQuoteAmount('3,00'), null);
  assert.equal(parseQuoteAmount('10.50'), null);
  assert.equal(parseQuoteAmount('-1'), null);
});

test('calculates safe itemised totals and formats LKR', () => {
  assert.equal(calculateQuoteTotal([
    { amount: '3,000' },
    { amount: '1,500' },
  ]), 4500);
  assert.equal(formatLkr(4500), 'LKR 4,500');
  assert.equal(calculateQuoteTotal([{ amount: 'bad' }]), null);
  assert.equal(calculateQuoteTotal([]), null);
});

test('requires a description, positive whole amount, and warranty term for every quote', () => {
  assert.deepEqual(validateQuote({
    items: [{ description: '', amount: '0' }],
    warranty: '',
  }), {
    items: [{
      description: 'Enter an item description.',
      amount: 'Enter a whole LKR amount greater than zero.',
    }],
    warranty: 'Enter a warranty term or state that no warranty is offered.',
  });
  assert.deepEqual(validateQuote({
    items: [{ description: 'Labour', amount: '3,000' }],
    warranty: '30 days',
  }), {});
  assert.deepEqual(validateQuote({ items: [], warranty: 'No warranty offered' }), {
    form: 'Add at least one quote item.',
  });
  assert.deepEqual(validateQuote({ items: undefined, warranty: '' }), {
    form: 'Add at least one quote item.',
    warranty: 'Enter a warranty term or state that no warranty is offered.',
  });
});

test('quote statuses explain outcomes and the next available action', () => {
  assert.match(getQuoteStatus('preview_prepared').description, /customer has not received/i);
  assert.equal(getQuoteStatus('sent').label, 'Sent to customer');
  assert.equal(getQuoteStatus('accepted').tone, 'success');
  assert.match(getQuoteStatus('declined').nextAction, /prepare a revision/i);
  assert.equal(getQuoteStatus('revised').label, 'Revised quote sent');
  assert.equal(getQuoteStatus('unknown').label, 'Status unavailable');
});

test('quote submission payload and API adapter normalize amounts, statuses, and revisions', async () => {
  assert.equal(normalizeQuoteStatus('ACCEPTED'), 'accepted');
  assert.equal(normalizeQuoteStatus('REJECTED'), 'declined');

  const payload = buildQuoteSubmissionPayload({
    items: [{ id: 'labour', description: ' Labour ', amount: '3,000' }],
    warranty: ' 30 days ',
    expectedVersion: 1,
  });
  assert.deepEqual(payload, {
    items: [{ id: 'labour', description: 'Labour', amount: 3000 }],
    total: 3000,
    warranty: '30 days',
    expectedVersion: 1,
  });

  const normalized = normalizeQuoteResponse({
    id: 'QT-1',
    bookingId: 'BK-900',
    status: 'ACCEPTED',
    items: [{ description: 'Labour', amount: 3000 }],
    warranty: '30 days',
    total: 3000,
  });
  assert.equal(normalized.bookingId, 'BK-900');
  assert.equal(normalized.formattedTotal, 'LKR 3,000');

  const calls = [];
  const api = createQuotesApi({
    get: (...args) => {
      calls.push({ method: 'get', args });
      return Promise.resolve({});
    },
    post: (...args) => {
      calls.push({ method: 'post', args });
      return Promise.resolve({});
    },
    put: (...args) => {
      calls.push({ method: 'put', args });
      return Promise.resolve({});
    },
  });

  await api.submitQuote('SR-710', { items: [{ description: 'Labour', amount: '3,000' }], warranty: '30 days' });
  await api.reviseQuote('QT-1', { items: [{ description: 'Labour', amount: '3,500' }], warranty: '30 days' });
  await api.getQuote('QT-1');

  assert.equal(calls[0].args[0], 'service-requests/SR-710/quotes');
  assert.equal(calls[1].args[0], 'quotes/QT-1');
  assert.equal(calls[2].args[0], 'quotes/QT-1');
});
