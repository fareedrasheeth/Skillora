import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createRegistrationPreviewProfile,
  validateProfessionalRegistration,
} from './validation.js';

const validRegistration = {
  fullName: 'Nimal Perera',
  email: 'nimal@example.com',
  phone: '+94 77 555 0186',
  password: 'secure-passphrase',
  trade: 'AC servicing',
};

test('requires each professional registration field', () => {
  assert.deepEqual(validateProfessionalRegistration({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    trade: '',
  }), {
    fullName: 'Enter your full name.',
    email: 'Enter your email address.',
    phone: 'Enter a valid phone number.',
    password: 'Use at least 8 characters.',
    trade: 'Enter your trade or profession.',
  });
});

test('accepts a valid professional registration draft', () => {
  assert.deepEqual(validateProfessionalRegistration(validRegistration), {});
});

test('reports invalid email, phone, and short password fields', () => {
  assert.deepEqual(validateProfessionalRegistration({
    ...validRegistration,
    email: 'not-an-email',
    phone: '123',
    password: 'short',
  }), {
    email: 'Enter a valid email address.',
    phone: 'Enter a valid phone number.',
    password: 'Use at least 8 characters.',
  });
});

test('registration preview creates an in-session profile without retaining a password', () => {
  const result = createRegistrationPreviewProfile({
    ...validRegistration,
    fullName: '  Nimal Perera  ',
    email: ' nimal@example.com ',
  });

  assert.equal(result.ok, true);
  assert.equal(result.profile.fullName, 'Nimal Perera');
  assert.equal(result.profile.email, 'nimal@example.com');
  assert.equal(result.profile.skills.length, 0);
  assert.equal(result.profile.serviceCategory, '');
  assert.equal(Object.prototype.hasOwnProperty.call(result.profile, 'password'), false);
  assert.deepEqual(createRegistrationPreviewProfile({
    ...validRegistration,
    email: 'invalid',
  }).ok, false);
});
