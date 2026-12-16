import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SEEDED_HELP_ARTICLES,
  SEEDED_SUPPORT_TICKETS,
  createCustomerSupportApi,
  filterHelpArticles,
  isStaleTicketConflictError,
  validateReopenReason,
  validateSupportFeedback,
  validateSupportTicketForm,
  validateSuspensionAppeal,
} from './customerSupport.js';
import { ApiError, createApiClient } from './apiClient.js';

test('filterHelpArticles filters by title, category, or paragraph body (AT-10)', () => {
  const all = filterHelpArticles(SEEDED_HELP_ARTICLES, '');
  assert.equal(all.length, SEEDED_HELP_ARTICLES.length);

  const verification = filterHelpArticles(SEEDED_HELP_ARTICLES, 'How verification works');
  assert.equal(verification.length, 1);
  assert.equal(verification[0].id, 'art-verification');

  const quotes = filterHelpArticles(SEEDED_HELP_ARTICLES, 'warranty');
  assert.equal(quotes.length, 1);
  assert.equal(quotes[0].id, 'art-bookings-quotes');

  const empty = filterHelpArticles(SEEDED_HELP_ARTICLES, 'xyznonexistent');
  assert.equal(empty.length, 0);
});

test('support form, reopen reason, feedback (AT-12), appeal, and conflict validators enforce rules', () => {
  const badTicket = validateSupportTicketForm({
    category: '',
    subject: 'Hi',
    description: 'Help',
  });
  assert.equal(badTicket.valid, false);
  assert.ok(badTicket.fieldErrors.category);
  assert.ok(badTicket.fieldErrors.subject);
  assert.ok(badTicket.fieldErrors.description);

  const okTicket = validateSupportTicketForm({
    category: 'Support with a reference',
    subject: 'Warranty follow-up',
    description: 'Any updates on case CA-318?',
  });
  assert.equal(okTicket.valid, true);

  assert.equal(validateReopenReason('Short').valid, false);
  assert.equal(validateReopenReason('My new address is still missing.').valid, true);

  assert.equal(validateSupportFeedback({ rating: 0 }).valid, false);
  assert.equal(
    validateSupportFeedback({ rating: 5, alreadySubmitted: true }).valid,
    false
  );
  assert.equal(validateSupportFeedback({ rating: 5 }).valid, true);

  const badAppeal = validateSuspensionAppeal({
    email: 'invalid',
    suspensionRef: 'S',
    grounds: 'Short',
  });
  assert.equal(badAppeal.valid, false);
  assert.ok(badAppeal.fieldErrors.email);
  assert.ok(badAppeal.fieldErrors.suspensionRef);
  assert.ok(badAppeal.fieldErrors.grounds);

  const okAppeal = validateSuspensionAppeal({
    email: 'anjali@example.com',
    suspensionRef: 'SU-405',
    grounds: 'I can confirm the original booking.',
  });
  assert.equal(okAppeal.valid, true);

  assert.equal(
    isStaleTicketConflictError(new ApiError({ status: 409, code: 'VERSION_CONFLICT' })),
    true
  );
  assert.equal(isStaleTicketConflictError(new ApiError({ status: 400 })), false);
});

test('createCustomerSupportApi calls support, help centre, and appeal endpoints', async () => {
  const calls = [];
  const client = createApiClient({
    baseUrl: 'http://10.0.2.2:8080/api/v1',
    fetchImpl: async (url, init) => {
      calls.push({ url, init });
      return {
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => ({ ok: true }),
      };
    },
  });

  const api = createCustomerSupportApi(client);

  await api.listHelpArticles({ q: 'verification' });
  assert.equal(
    calls[0].url,
    'http://10.0.2.2:8080/api/v1/help/articles?q=verification'
  );

  await api.submitArticleFeedback('art-verification', true);
  assert.equal(
    calls[1].url,
    'http://10.0.2.2:8080/api/v1/help/articles/art-verification/feedback'
  );
  assert.equal(calls[1].init.method, 'PUT');

  await api.createTicket({
    category: 'Support with a reference',
    subject: 'Warranty follow-up',
    description: 'Any updates on case CA-318?',
  });
  assert.equal(calls[2].url, 'http://10.0.2.2:8080/api/v1/support/tickets');
  assert.equal(calls[2].init.method, 'POST');
  assert.ok(calls[2].init.headers['Idempotency-Key']);

  await api.reopenTicket('SK-2172', {
    reason: 'My new address is still missing.',
    expectedVersion: 3,
  });
  assert.equal(
    calls[3].url,
    'http://10.0.2.2:8080/api/v1/support/tickets/SK-2172/transitions'
  );
  assert.equal(calls[3].init.method, 'POST');
  assert.ok(calls[3].init.headers['Idempotency-Key']);

  await api.submitTicketFeedback('SK-2172', { rating: 5, comment: 'Great' });
  assert.equal(
    calls[4].url,
    'http://10.0.2.2:8080/api/v1/support/tickets/SK-2172/feedback'
  );
  assert.ok(calls[4].init.headers['Idempotency-Key']);

  await api.submitSuspensionAppeal({
    email: 'anjali@example.com',
    suspensionRef: 'SU-405',
    grounds: 'I can confirm the original booking.',
  });
  assert.equal(calls[5].url, 'http://10.0.2.2:8080/api/v1/support/appeals');
  assert.ok(calls[5].init.headers['Idempotency-Key']);

  assert.equal(SEEDED_SUPPORT_TICKETS[0].id, 'SK-2408');
});
