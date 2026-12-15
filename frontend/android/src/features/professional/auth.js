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
