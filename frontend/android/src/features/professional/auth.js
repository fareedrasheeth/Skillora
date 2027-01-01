export const PROFESSIONAL_ROLE = 'PROFESSIONAL';

export const professionalAccessStates = [
  {
    id: 'required',
    label: 'Sign-in required',
    title: 'Sign in required',
    message: 'Sign in to continue to a protected professional screen. Live authentication requires a connected Skillora backend.',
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
    message: 'Your session has expired. Sign in again to continue.',
    actionLabel: 'Sign in again',
    actionHref: '/professional/sign-in',
  },
  {
    id: 'revoked',
    label: 'Access revoked',
    title: 'Access revoked',
    message: 'Access is no longer available for this account. Contact support or appeal a suspension if you think this is a mistake.',
    actionLabel: 'Contact support',
    actionHref: '/professional/support',
    secondaryActionLabel: 'Appeal a suspension',
    secondaryActionHref: '/professional/appeal-suspension',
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

export function validateEmailVerificationCode(code) {
  const digits = String(code || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(digits)) {
    return 'Enter the 6-digit verification code sent to your email.';
  }
  return '';
}

export function validatePasswordResetConfirmDraft({ email, code, newPassword } = {}) {
  const errors = { ...validateRecoveryDraft({ email }) };
  const digits = String(code || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(digits)) {
    errors.code = 'Enter the 6-digit reset code.';
  }
  if (typeof newPassword !== 'string' || newPassword.length < 8) {
    errors.newPassword = 'Use a password of at least 8 characters.';
  }
  return errors;
}

export function validateSuspensionAppeal({ email, suspensionRef, grounds } = {}) {
  const errors = {};
  const normalizedEmail = typeof email === 'string' ? email.trim() : '';

  if (!normalizedEmail) {
    errors.email = 'Enter your email address.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    errors.email = 'Enter a valid email address.';
  }

  if (typeof suspensionRef !== 'string' || !suspensionRef.trim()) {
    errors.suspensionRef = 'Enter your suspension reference.';
  }

  if (typeof grounds !== 'string' || grounds.trim().length < 10) {
    errors.grounds = 'Describe the grounds for reviewing your suspension (at least 10 characters).';
  }

  return errors;
}

export function createSessionTokenStore(initialToken = null) {
  let token = typeof initialToken === 'string' && initialToken.trim() ? initialToken.trim() : null;

  return {
    get: () => token,
    set: (nextToken) => {
      token = typeof nextToken === 'string' && nextToken.trim() ? nextToken.trim() : null;
      return token;
    },
    clear: () => {
      token = null;
    },
  };
}

export function normalizeAuthSessionResult(response, fallbackProfile = {}) {
  const accessToken = response?.accessToken || response?.token || null;
  const serverProfile = response?.professional || response?.profile || response?.user || {};
  return {
    accessToken: typeof accessToken === 'string' && accessToken.trim() ? accessToken.trim() : null,
    profile: {
      ...fallbackProfile,
      ...serverProfile,
    },
  };
}

export function createProfessionalAuthApi(apiClient) {
  const requiredMethods = ['get', 'post', 'put'];
  if (!apiClient || typeof apiClient !== 'object'
    || requiredMethods.some((method) => typeof apiClient[method] !== 'function')) {
    throw new TypeError('A shared API client with get, post, and put methods is required.');
  }

  return {
    register(payload = {}) {
      return apiClient.post(
        'auth/register',
        {
          fullName: String(payload.fullName || '').trim(),
          email: String(payload.email || '').trim().toLowerCase(),
          phone: String(payload.phone || '').trim(),
          password: payload.password,
          role: PROFESSIONAL_ROLE,
          trade: String(payload.trade || '').trim(),
        },
        {
          skipAuth: true,
          idempotent: true,
          idempotencyOperation: 'auth-register',
        },
      );
    },
    verifyEmail({ email, code } = {}) {
      return apiClient.post(
        'auth/verify-email',
        {
          email: String(email || '').trim().toLowerCase(),
          code: String(code || '').replace(/\s+/g, ''),
        },
        { skipAuth: true },
      );
    },
    login({ email, password } = {}) {
      return apiClient.post(
        'auth/login',
        {
          email: String(email || '').trim().toLowerCase(),
          password,
        },
        { skipAuth: true },
      );
    },
    requestPasswordReset({ email } = {}) {
      return apiClient.post(
        'auth/password-reset/request',
        { email: String(email || '').trim().toLowerCase() },
        { skipAuth: true },
      );
    },
    confirmPasswordReset({ email, code, newPassword } = {}) {
      return apiClient.post(
        'auth/password-reset/confirm',
        {
          email: String(email || '').trim().toLowerCase(),
          code: String(code || '').replace(/\s+/g, ''),
          newPassword,
        },
        { skipAuth: true },
      );
    },
    getProfile(options) {
      return apiClient.get('professionals/me', options);
    },
    updateProfile(payload, options) {
      return apiClient.put('professionals/me', payload, options);
    },
    submitSuspensionAppeal({ email, suspensionRef, grounds, fileIds = [] } = {}) {
      return apiClient.post(
        'support/suspension-appeals',
        {
          email: String(email || '').trim().toLowerCase(),
          suspensionRef: String(suspensionRef || '').trim(),
          grounds: String(grounds || '').trim(),
          fileIds: Array.isArray(fileIds) ? fileIds : [],
        },
        {
          skipAuth: true,
          idempotent: true,
          idempotencyOperation: 'suspension-appeal',
        },
      );
    },
  };
}
