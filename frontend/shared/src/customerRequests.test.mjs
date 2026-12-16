import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SEEDED_PROJECT_PROPOSALS,
  createCustomerRequestsApi,
  validateProjectPlanForm,
  validateServiceRequestForm,
} from './customerRequests.js';
import { createApiClient } from './apiClient.js';

test('validateServiceRequestForm validates standard and urgent request fields', () => {
  const invalid = validateServiceRequestForm({
    categorySlug: 'ac-repair',
    description: 'short',
    address: '18',
    isUrgent: true,
    contactPhone: '123',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.fieldErrors.description);
  assert.ok(invalid.fieldErrors.address);
  assert.ok(invalid.fieldErrors.contactPhone);

  const valid = validateServiceRequestForm({
    categorySlug: 'ac-repair',
    description: 'My split AC is leaking indoors.',
    address: '18 Temple Road, Nugegoda',
    isUrgent: true,
    contactPhone: '+94 77 123 4567',
  });
  assert.equal(valid.valid, true);
});

test('validateProjectPlanForm validates multi-professional project fields', () => {
  assert.equal(
    validateProjectPlanForm({
      title: 'Kitchen renovation',
      trades: 'Carpentry, plumbing',
      details: 'Fit cabinets and replace the sink.',
      budgetLkr: 240000,
    }).valid,
    true
  );
  assert.equal(
    validateProjectPlanForm({ title: 'A', trades: '', details: '' }).valid,
    false
  );
  assert.equal(SEEDED_PROJECT_PROPOSALS.length, 2);
});

test('createCustomerRequestsApi sends idempotent service request and project calls', async () => {
  const calls = [];
  const client = createApiClient({
    fetchImpl: async (url, init) => {
      calls.push({ url, method: init.method, headers: init.headers });
      return {
        ok: true,
        status: 201,
        headers: { get: () => 'application/json' },
        json: async () => ({ id: 'SR-710', status: 'SENT' }),
      };
    },
  });

  const api = createCustomerRequestsApi(client);
  await api.createServiceRequest({
    categoryId: 'cat-ac-repair',
    description: 'My split AC is leaking indoors.',
    urgency: 'EMERGENCY',
  });
  await api.createProject({
    title: 'Kitchen renovation',
    trades: ['Carpentry', 'Plumbing'],
  });

  assert.ok(calls[0].url.endsWith('/service-requests'));
  assert.ok(calls[0].headers['Idempotency-Key'].startsWith('service-request-create-'));
  assert.ok(calls[1].url.endsWith('/projects'));
  assert.ok(calls[1].headers['Idempotency-Key'].startsWith('project-create-'));
});
