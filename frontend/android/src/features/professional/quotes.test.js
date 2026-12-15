import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateQuoteTotal,
  formatLkr,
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
});
