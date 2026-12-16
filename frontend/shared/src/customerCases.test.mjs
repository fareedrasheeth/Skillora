import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CASE_STATUSES,
  CASE_STATUS_COPY,
  CASE_TYPES,
  SEEDED_CASES,
  createCustomerCasesApi,
  formatCaseTimestamp,
  isWithinWarrantyWindow,
  validateCaseSubmission,
} from './customerCases.js';
import { createApiClient } from './apiClient.js';

test('isWithinWarrantyWindow handles active, boundary, expired, and zero warranty days', () => {
  const active = isWithinWarrantyWindow({
    completedAt: '2026-12-01T10:00:00Z',
    warrantyDays: 30,
    now: '2026-12-16T10:00:00Z',
  });
  assert.deepEqual(active, { eligible: true, daysRemaining: 15 });

  const boundary = isWithinWarrantyWindow({
    completedAt: '2026-11-16T10:00:00Z',
    warrantyDays: 30,
    now: '2026-12-16T10:00:00Z',
  });
  assert.deepEqual(boundary, { eligible: true, daysRemaining: 0 });

  const expired = isWithinWarrantyWindow({
    completedAt: '2026-11-15T10:00:00Z',
    warrantyDays: 30,
    now: '2026-12-16T10:00:00Z',
  });
  assert.deepEqual(expired, { eligible: false, daysRemaining: 0 });

  const zeroCover = isWithinWarrantyWindow({
    completedAt: '2026-12-15T10:00:00Z',
    warrantyDays: 0,
    now: '2026-12-16T10:00:00Z',
  });
  assert.deepEqual(zeroCover, { eligible: false, daysRemaining: 0 });
});

test('validateCaseSubmission validates subject, details, and expired warranty (AT-18)', () => {
  const missing = validateCaseSubmission({
    type: CASE_TYPES.WARRANTY,
    subject: 'Hi',
    details: 'Short',
    withinWarranty: true,
  });
  assert.equal(missing.valid, false);
  assert.ok(missing.fieldErrors.subject);
  assert.ok(missing.fieldErrors.details);
  assert.equal(missing.formError, null);

  const expiredWarranty = validateCaseSubmission({
    type: CASE_TYPES.WARRANTY,
    subject: 'Drain hose is leaking again',
    details: 'The joint started dripping this morning.',
    withinWarranty: false,
  });
  assert.equal(expiredWarranty.valid, false);
  assert.match(expiredWarranty.formError, /outside its warranty cover window/i);

  const validWarranty = validateCaseSubmission({
    type: CASE_TYPES.WARRANTY,
    subject: 'Drain hose is leaking again',
    details: 'The joint started dripping this morning.',
    withinWarranty: true,
  });
  assert.equal(validWarranty.valid, true);
  assert.deepEqual(validWarranty.fieldErrors, {});
  assert.equal(validWarranty.formError, null);

  const validDispute = validateCaseSubmission({
    type: CASE_TYPES.DISPUTE,
    subject: 'Charge differs from quote',
    details: 'The invoice includes unapproved parts.',
    withinWarranty: false,
  });
  assert.equal(validDispute.valid, true);
});

test('createCustomerCasesApi hits exact endpoints with Idempotency-Key for mutations', async () => {
  const calls = [];
  const client = createApiClient({
    baseUrl: 'http://10.0.2.2:8080/api/v1',
    fetchImpl: async (url, init) => {
      calls.push({ url, init });
      return {
        ok: true,
        status: 201,
        headers: { get: () => 'application/json' },
        json: async () => ({ id: 'CA-319', status: 'UNDER_REVIEW' }),
      };
    },
  });

  const api = createCustomerCasesApi(client);

  await api.submitWarrantyRequest('WO-904', {
    subject: 'Drain hose is leaking again',
    details: 'The joint started dripping this morning.',
  });
  assert.equal(calls[0].url, 'http://10.0.2.2:8080/api/v1/work-orders/WO-904/warranty-rework');
  assert.equal(calls[0].init.method, 'POST');
  assert.ok(calls[0].init.headers['Idempotency-Key']);

  await api.getWarrantyCase('CA-318');
  assert.equal(calls[1].url, 'http://10.0.2.2:8080/api/v1/warranty-rework/CA-318');
  assert.equal(calls[1].init.method, 'GET');

  await api.submitDispute('WO-904', {
    subject: 'Charge differs from quote',
    details: 'The invoice includes unapproved parts.',
  });
  assert.equal(calls[2].url, 'http://10.0.2.2:8080/api/v1/work-orders/WO-904/disputes');
  assert.equal(calls[2].init.method, 'POST');
  assert.ok(calls[2].init.headers['Idempotency-Key']);

  await api.getDisputeCase('CA-319');
  assert.equal(calls[3].url, 'http://10.0.2.2:8080/api/v1/disputes/CA-319');
  assert.equal(calls[3].init.method, 'GET');
});

test('seeded case and status copy match Figma 16-case-received', () => {
  assert.equal(SEEDED_CASES[0].id, 'CA-318');
  assert.equal(
    CASE_STATUS_COPY[CASE_STATUSES.UNDER_REVIEW].headline,
    'Under review'
  );
  assert.equal(
    CASE_STATUS_COPY[CASE_STATUSES.UNDER_REVIEW].reviewStepOwner,
    'Administration'
  );
  assert.match(formatCaseTimestamp(new Date(2026, 11, 16, 14, 12)), /^16 Dec · 14:12$/);
});
