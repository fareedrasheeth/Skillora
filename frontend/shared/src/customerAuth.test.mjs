import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CUSTOMER_ROLES,
  createCustomerAuthApi,
  extractAreaFromAddress,
  validateEmail,
  validatePersonalDetails,
  validateRegistrationForm,
  validateSavedAddress,
  validateSignInForm,
  validateVerificationCode,
} from './customerAuth.js';
import { createApiClient } from './apiClient.js';

test('validateRegistrationForm reports Figma inline field error and banner on invalid email', () => {
  const result = validateRegistrationForm({
    fullName: 'Anjali Fernando',
    email: 'anjali@',
    phone: '+94 77 123 4567',
    password: 'password123',
  });

  assert.equal(result.valid, false);
  assert.equal(result.fieldErrors.email, 'Enter an address such as anjali@example.com.');
  assert.equal(result.bannerTitle, 'Check your email address');
  assert.equal(
    result.bannerBody,
    'Your other details are saved here while you correct it.'
  );

  const ok = validateRegistrationForm({
    fullName: 'Anjali Fernando',
    email: 'anjali@example.com',
    phone: '+94 77 123 4567',
    password: 'password123',
  });
  assert.equal(ok.valid, true);
});

test('validateSignInForm, validateVerificationCode, validatePersonalDetails, and validateSavedAddress enforce Module 1 rules', () => {
  assert.equal(validateEmail('anjali@example.com'), null);
  assert.equal(validateSignInForm({ email: 'anjali@example.com', password: 'secret' }).valid, true);
  assert.equal(validateSignInForm({ email: 'bad', password: '' }).valid, false);

  assert.equal(validateVerificationCode('4 8 1 2 9 6'), null);
  assert.ok(validateVerificationCode('123'));

  assert.equal(
    validatePersonalDetails({ fullName: 'Anjali Fernando', phone: '+94 77 123 4567' }).valid,
    true
  );
  assert.equal(validatePersonalDetails({ fullName: 'A' }).valid, false);

  assert.equal(
    validateSavedAddress({ label: 'Home', streetAndArea: '18 Temple Road, Nugegoda' }).valid,
    true
  );
  assert.equal(extractAreaFromAddress('18 Temple Road, Nugegoda'), 'Nugegoda');
});

test('createCustomerAuthApi sends normalized Module 1 auth and profile requests', async () => {
  const recorded = [];
  const client = createApiClient({
    fetchImpl: async (url, init) => {
      recorded.push({ url, method: init.method, body: init.body ? JSON.parse(init.body) : null });
      return {
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => ({ token: 'jwt-1', status: 'OK' }),
      };
    },
  });

  const authApi = createCustomerAuthApi(client);
  await authApi.register({
    fullName: '  Anjali Fernando ',
    email: 'Anjali@Example.com ',
    phone: ' +94 77 123 4567 ',
    password: 'password123',
  });
  await authApi.verifyEmail({ email: 'Anjali@Example.com', code: '4 8 1 2 9 6' });

  assert.equal(recorded[0].body.email, 'anjali@example.com');
  assert.equal(recorded[0].body.role, CUSTOMER_ROLES.CUSTOMER);
  assert.equal(recorded[1].body.code, '481296');
});
