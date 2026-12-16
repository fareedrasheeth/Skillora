export const professionalAccessStates = [
  {
    id: 'required',
    label: 'Sign-in required',
    title: 'Sign in required',
    message: 'Sign in to continue to a protected professional screen. This preview does not check or grant account access.',
    actionLabel: 'Go to sign in',
    actionHref: '/professional/sign-in',
  },
  {
    id: 'invalid',
    label: 'Invalid credentials',
    title: 'Sign-in details could not be verified',
    message: 'In a connected service, this means the email or password could not be verified. Try again or reset your password. This preview has not checked your credentials.',
    actionLabel: 'Try signing in again',
    actionHref: '/professional/sign-in',
    secondaryActionLabel: 'Reset password',
    secondaryActionHref: '/professional/recovery',
  },
  {
    id: 'expired',
    label: 'Session expired',
    title: 'Session expired',
    message: 'Your session has expired. Sign in again to continue. This preview does not create or inspect real sessions.',
    actionLabel: 'Sign in again',
    actionHref: '/professional/sign-in',
  },
  {
    id: 'revoked',
    label: 'Access revoked',
    title: 'Access revoked',
    message: 'Access is no longer available for this account. Contact support if you think this is a mistake. This preview cannot confirm account status.',
    actionLabel: 'Contact support',
    actionHref: '/professional/support',
  },
];

export function getProfessionalAccessPresentation(state) {
  return professionalAccessStates.find((item) => item.id === state)
    || professionalAccessStates[0];
}

export function validateSignInDraft({ email, password } = {}) {
  const errors = {};
  const normalizedEmail = typeof email === 'string' ? email.trim() : '';

  if (!normalizedEmail) {
    errors.email = 'Enter your email address.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    errors.email = 'Enter a valid email address.';
  }
  if (typeof password !== 'string' || password.length === 0) {
    errors.password = 'Enter your password.';
  }

  return errors;
}

export function validateRecoveryDraft({ email } = {}) {
  const normalizedEmail = typeof email === 'string' ? email.trim() : '';
  if (!normalizedEmail) {
    return { email: 'Enter your email address.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return { email: 'Enter a valid email address.' };
  }
  return {};
}
