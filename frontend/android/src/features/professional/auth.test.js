import assert from 'node:assert/strict';
import test from 'node:test';
import { validateRecoveryDraft, validateSignInDraft } from './auth.js';

test('sign-in form validates email and password without authenticating', () => {
  assert.deepEqual(validateSignInDraft({ email: 'bad-email', password: '' }), {
    email: 'Enter a valid email address.',
    password: 'Enter your password.',
  });
  assert.deepEqual(validateSignInDraft({
    email: 'nimal@example.com',
    password: 'password value',
  }), {});
});

test('account recovery validates an email address', () => {
  assert.deepEqual(validateRecoveryDraft({ email: '' }), {
    email: 'Enter your email address.',
  });
  assert.deepEqual(validateRecoveryDraft({ email: 'nimal@example.com' }), {});
});
