/**
 * Skillora Module 1 — Customer Auth, Profile & Saved Addresses (@skillora/shared)
 * Requirements: FR-01..FR-06, CS-12 (suspension reference on blocked sign-in)
 */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^[+]?[0-9\s()-]{9,18}$/;

export const CUSTOMER_ROLES = Object.freeze({
  CUSTOMER: 'CUSTOMER',
  PROFESSIONAL: 'PROFESSIONAL',
  COMPANY: 'COMPANY',
});

export const NOTIFICATION_CHANNEL_OPTIONS = Object.freeze([
  { id: 'PUSH_AND_EMAIL', label: 'Push and email · Enabled' },
  { id: 'PUSH_ONLY', label: 'Push alerts only · Enabled' },
  { id: 'EMAIL_ONLY', label: 'Email alerts only · Enabled' },
]);

export const LANGUAGE_OPTIONS = Object.freeze([
  { id: 'en', label: 'English' },
  { id: 'si', label: 'සිංහල' },
  { id: 'ta', label: 'தமிழ்' },
]);

export const DEFAULT_CUSTOMER_PROFILE = Object.freeze({
  id: 'cust-anjali-01',
  fullName: 'Anjali Fernando',
  email: 'anjali@example.com',
  phone: '+94 77 123 4567',
  role: CUSTOMER_ROLES.CUSTOMER,
  preferredLanguage: 'en',
  notificationChannel: 'PUSH_AND_EMAIL',
  loyaltyPoints: 1240,
  monthlyEarnedPoints: 240,
  loyaltyTier: 'silver',
});

export const DEFAULT_SAVED_ADDRESSES = Object.freeze([
  {
    id: 'addr-home-1',
    label: 'Home',
    streetAndArea: '18 Temple Road, Nugegoda',
    area: 'Nugegoda',
    isDefault: true,
  },
  {
    id: 'addr-work-2',
    label: 'Work',
    streetAndArea: '422 R.A. De Mel Mawatha, Colombo 03',
    area: 'Colombo 03',
    isDefault: false,
  },
]);

export function extractAreaFromAddress(streetAndArea = '') {
  const cleaned = String(streetAndArea).trim();
  if (!cleaned) {
    return 'Colombo';
  }
  const parts = cleaned
    .split(',')
    .map((segment) => segment.trim())
    .filter(Boolean);
  return parts.length > 1 ? parts[parts.length - 1] : parts[0];
}

export function validateEmail(email) {
  const trimmed = String(email || '').trim();
  if (!trimmed) {
    return 'Enter your email address.';
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return 'Enter an address such as anjali@example.com.';
  }
  return null;
}

export function validateSignInForm({ email, password } = {}) {
  const fieldErrors = {};
  const emailError = validateEmail(email);
  if (emailError) {
    fieldErrors.email = emailError;
  }
  if (!password || String(password).length < 6) {
    fieldErrors.password = 'Enter your account password.';
  }
  return {
    valid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
  };
}

export function validateRegistrationForm({
  fullName,
  email,
  phone,
  password,
} = {}) {
  const fieldErrors = {};
  if (!fullName || String(fullName).trim().length < 2) {
    fieldErrors.fullName = 'Enter your full name.';
  }
  const emailError = validateEmail(email);
  if (emailError) {
    fieldErrors.email = emailError;
  }
  if (!phone || !PHONE_REGEX.test(String(phone).trim())) {
    fieldErrors.phone = 'Enter a valid phone number such as +94 77 123 4567.';
  }
  if (!password || String(password).length < 8) {
    fieldErrors.password = 'Use at least 8 characters for your password.';
  }

  let bannerTitle = null;
  if (fieldErrors.email) {
    bannerTitle = 'Check your email address';
  } else if (fieldErrors.fullName) {
    bannerTitle = 'Check your name';
  } else if (fieldErrors.phone) {
    bannerTitle = 'Check your phone number';
  } else if (fieldErrors.password) {
    bannerTitle = 'Choose a stronger password';
  }

  return {
    valid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
    bannerTitle,
    bannerBody: bannerTitle
      ? 'Your other details are saved here while you correct it.'
      : null,
  };
}

export function validateVerificationCode(code) {
  const digits = String(code || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(digits)) {
    return 'Enter the 6-digit verification code sent to your email.';
  }
  return null;
}

export function validatePersonalDetails({ fullName, phone } = {}) {
  const fieldErrors = {};
  if (!fullName || String(fullName).trim().length < 2) {
    fieldErrors.fullName = 'Display name must be at least 2 characters.';
  }
  if (phone && !PHONE_REGEX.test(String(phone).trim())) {
    fieldErrors.phone = 'Enter a valid phone number.';
  }
  return {
    valid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
  };
}

export function validateSavedAddress({ label, streetAndArea } = {}) {
  const fieldErrors = {};
  if (!label || !String(label).trim()) {
    fieldErrors.label = 'Choose an address label.';
  }
  if (!streetAndArea || String(streetAndArea).trim().length < 5) {
    fieldErrors.streetAndArea = 'Enter your street and area.';
  }
  return {
    valid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
  };
}

export function createCustomerAuthApi(apiClient) {
  return {
    register: (payload) =>
      apiClient.post(
        '/auth/register',
        {
          fullName: payload.fullName.trim(),
          email: payload.email.trim().toLowerCase(),
          phone: payload.phone.trim(),
          password: payload.password,
          role: payload.role || CUSTOMER_ROLES.CUSTOMER,
        },
        { skipAuth: true, idempotent: true, idempotencyOperation: 'auth-register' }
      ),

    verifyEmail: ({ email, code }) =>
      apiClient.post(
        '/auth/verify-email',
        {
          email: email.trim().toLowerCase(),
          code: String(code).replace(/\s+/g, ''),
        },
        { skipAuth: true }
      ),

    login: ({ email, password }) =>
      apiClient.post(
        '/auth/login',
        {
          email: email.trim().toLowerCase(),
          password,
        },
        { skipAuth: true }
      ),

    requestPasswordReset: ({ email }) =>
      apiClient.post(
        '/auth/password-reset/request',
        { email: email.trim().toLowerCase() },
        { skipAuth: true }
      ),

    getProfile: () => apiClient.get('/customers/me'),

    updateProfile: (payload) => apiClient.put('/customers/me', payload),

    listAddresses: () => apiClient.get('/customers/me/addresses'),

    saveAddress: (address) =>
      address.id && !String(address.id).startsWith('local-')
        ? apiClient.put(`/customers/me/addresses/${address.id}`, address)
        : apiClient.post('/customers/me/addresses', address, {
            idempotent: true,
            idempotencyOperation: 'customer-address',
          }),

    deleteAddress: (addressId) =>
      apiClient.delete(`/customers/me/addresses/${addressId}`),
  };
}
