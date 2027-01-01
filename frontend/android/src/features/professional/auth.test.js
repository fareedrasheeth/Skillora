import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PROFESSIONAL_ROLE,
  createProfessionalAuthApi,
  createSessionTokenStore,
  getProfessionalAccessPresentation,
  normalizeAuthSessionResult,
  validateEmailVerificationCode,
  validatePasswordResetConfirmDraft,
  validateRecoveryDraft,
  validateSignInDraft,
  validateSuspensionAppeal,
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

test('password reset confirmation validates email, 6-digit code, and new password', () => {
  assert.deepEqual(
    validatePasswordResetConfirmDraft({ email: '', code: '123', newPassword: 'short' }),
    {
      email: 'Enter your email address.',
      code: 'Enter the 6-digit reset code.',
      newPassword: 'Use a password of at least 8 characters.',
    },
  );
  assert.deepEqual(
    validatePasswordResetConfirmDraft({
      email: 'bad-email',
      code: '123456',
      newPassword: 'StrongPassword1',
    }),
    { email: 'Enter a valid email address.' },
  );
  assert.deepEqual(
    validatePasswordResetConfirmDraft({
      email: 'nimal@example.com',
      code: '481 296',
      newPassword: 'StrongPassword1',
    }),
    {},
  );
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

test('email verification code and suspension appeal validation check required fields', () => {
  assert.equal(validateEmailVerificationCode('12345'), 'Enter the 6-digit verification code sent to your email.');
  assert.equal(validateEmailVerificationCode('481 296'), '');

  assert.deepEqual(
    validateSuspensionAppeal({ email: '', suspensionRef: '', grounds: 'short' }),
    {
      email: 'Enter your email address.',
      suspensionRef: 'Enter your suspension reference.',
      grounds: 'Describe the grounds for reviewing your suspension (at least 10 characters).',
    },
  );
  assert.deepEqual(
    validateSuspensionAppeal({
      email: 'bad',
      suspensionRef: 'SP-104',
      grounds: 'Customer confirmed the original booking was completed.',
    }),
    { email: 'Enter a valid email address.' },
  );
  assert.deepEqual(
    validateSuspensionAppeal({
      email: 'nimal@example.com',
      suspensionRef: 'SP-104',
      grounds: 'Customer confirmed the original booking was completed.',
    }),
    {},
  );
});

test('session token store and auth session normalization manage tokens safely', () => {
  const store = createSessionTokenStore();
  assert.equal(store.get(), null);
  assert.equal(store.set('  jwt-token  '), 'jwt-token');
  assert.equal(store.get(), 'jwt-token');
  store.clear();
  assert.equal(store.get(), null);

  const session = normalizeAuthSessionResult(
    { token: 'jwt-999', professional: { fullName: 'Nimal Perera', trade: 'AC technician' } },
    { email: 'nimal@example.com' },
  );
  assert.equal(session.accessToken, 'jwt-999');
  assert.equal(session.profile.email, 'nimal@example.com');
  assert.equal(session.profile.fullName, 'Nimal Perera');
});

test('professional auth API forwards auth, profile, and appeal routes with safe options', async () => {
  const calls = [];
  const client = {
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
  };
  const authApi = createProfessionalAuthApi(client);

  await authApi.register({
    fullName: ' Nimal Perera ',
    email: ' Nimal@Example.com ',
    phone: ' +94 77 555 0186 ',
    password: 'secret-password',
    trade: ' AC technician ',
  });
  await authApi.verifyEmail({ email: 'Nimal@Example.com', code: '481 296' });
  await authApi.login({ email: 'Nimal@Example.com', password: 'secret-password' });
  await authApi.requestPasswordReset({ email: 'Nimal@Example.com' });
  await authApi.confirmPasswordReset({
    email: 'Nimal@Example.com',
    code: '481 296',
    newPassword: 'NewPassword123',
  });
  await authApi.getProfile();
  await authApi.updateProfile({ location: 'Nugegoda' });
  await authApi.submitSuspensionAppeal({
    email: 'Nimal@Example.com',
    suspensionRef: 'SP-104',
    grounds: 'Customer confirmed work completion.',
    fileIds: ['file-1'],
  });

  assert.deepEqual(calls, [
    {
      method: 'post',
      args: [
        'auth/register',
        {
          fullName: 'Nimal Perera',
          email: 'nimal@example.com',
          phone: '+94 77 555 0186',
          password: 'secret-password',
          role: PROFESSIONAL_ROLE,
          trade: 'AC technician',
        },
        { skipAuth: true, idempotent: true, idempotencyOperation: 'auth-register' },
      ],
    },
    {
      method: 'post',
      args: ['auth/verify-email', { email: 'nimal@example.com', code: '481296' }, { skipAuth: true }],
    },
    {
      method: 'post',
      args: ['auth/login', { email: 'nimal@example.com', password: 'secret-password' }, { skipAuth: true }],
    },
    {
      method: 'post',
      args: ['auth/password-reset/request', { email: 'nimal@example.com' }, { skipAuth: true }],
    },
    {
      method: 'post',
      args: [
        'auth/password-reset/confirm',
        { email: 'nimal@example.com', code: '481296', newPassword: 'NewPassword123' },
        { skipAuth: true },
      ],
    },
    { method: 'get', args: ['professionals/me', undefined] },
    { method: 'put', args: ['professionals/me', { location: 'Nugegoda' }, undefined] },
    {
      method: 'post',
      args: [
        'support/suspension-appeals',
        {
          email: 'nimal@example.com',
          suspensionRef: 'SP-104',
          grounds: 'Customer confirmed work completion.',
          fileIds: ['file-1'],
        },
        { skipAuth: true, idempotent: true, idempotencyOperation: 'suspension-appeal' },
      ],
    },
  ]);
});
