import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getProfessionalAccessPresentation,
  validateRecoveryDraft,
  validateSignInDraft,
} from './auth.js';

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

test('access-state presentation directs expired and revoked sessions to safe next steps', () => {
  assert.equal(getProfessionalAccessPresentation('required').actionHref, '/professional/sign-in');
  assert.equal(getProfessionalAccessPresentation('expired').actionLabel, 'Sign in again');
  assert.equal(getProfessionalAccessPresentation('revoked').actionHref, '/professional/support');
  assert.equal(getProfessionalAccessPresentation('unknown').id, 'required');
  assert.equal(getProfessionalAccessPresentation(['expired']).id, 'required');
});

test('invalid credential preview offers sign-in retry and password recovery', () => {
  const presentation = getProfessionalAccessPresentation('invalid');
  assert.equal(presentation.actionHref, '/professional/sign-in');
  assert.equal(presentation.secondaryActionHref, '/professional/recovery');
  assert.match(presentation.message, /preview has not checked your credentials/i);
});
