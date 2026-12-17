export const PROFILE_EDITABLE_FIELDS = [
  'fullName',
  'trade',
  'phone',
  'location',
  'experience',
];

export function validateProfessionalProfileDraft(draft = {}) {
  const errors = {};

  if (typeof draft.fullName !== 'string' || !draft.fullName.trim()) {
    errors.fullName = 'Enter your full name.';
  }

  if (typeof draft.trade !== 'string' || !draft.trade.trim()) {
    errors.trade = 'Enter your trade or profession.';
  }

  const phoneDigits = String(draft.phone || '').replace(/\D/g, '');
  if (phoneDigits.length < 7) {
    errors.phone = 'Enter a valid phone number.';
  }

  if (typeof draft.location !== 'string' || !draft.location.trim()) {
    errors.location = 'Enter your primary service area.';
  }

  if (typeof draft.experience !== 'string' || !draft.experience.trim()) {
    errors.experience = 'Enter your years of experience.';
  }

  return errors;
}

export function buildProfessionalProfileUpdatePayload(draft = {}) {
  return {
    fullName: String(draft.fullName || '').trim(),
    trade: String(draft.trade || '').trim(),
    phone: String(draft.phone || '').trim(),
    location: String(draft.location || '').trim(),
    experience: String(draft.experience || '').trim(),
    ...(typeof draft.serviceCategory === 'string' && draft.serviceCategory.trim()
      ? { serviceCategory: draft.serviceCategory.trim() }
      : {}),
    ...(typeof draft.serviceCategoryId === 'string' && draft.serviceCategoryId.trim()
      ? { serviceCategoryId: draft.serviceCategoryId.trim() }
      : {}),
  };
}

export function buildTodayDashboardSummary({
  profile = {},
  scheduleEvents = [],
  serviceRequests = [],
  dayKey = 'wed',
} = {}) {
  const dayEvents = Array.isArray(scheduleEvents)
    ? scheduleEvents
      .filter((event) => event && event.day === dayKey)
      .sort((left, right) => String(left.start || '').localeCompare(String(right.start || '')))
    : [];

  const nextBooking = dayEvents.find((event) => (
    event.kind === 'booking'
    && event.status !== 'declined'
    && event.status !== 'cancelled'
  )) || null;

  const openRequestCount = Array.isArray(serviceRequests)
    ? serviceRequests.filter((request) => request && !request.quote).length
    : 0;

  const completedFieldCount = PROFILE_EDITABLE_FIELDS.filter(
    (field) => typeof profile?.[field] === 'string' && profile[field].trim().length > 0,
  ).length;

  return {
    dayEvents,
    nextBooking,
    openRequestCount,
    profileComplete: completedFieldCount === PROFILE_EDITABLE_FIELDS.length
      && Boolean(profile?.serviceCategory),
  };
}

export function createProfessionalProfileApi(apiClient) {
  const requiredMethods = ['get', 'put'];
  if (!apiClient || typeof apiClient !== 'object'
    || requiredMethods.some((method) => typeof apiClient[method] !== 'function')) {
    throw new TypeError('A shared API client with get and put methods is required.');
  }

  return {
    getDashboard(options) {
      return apiClient.get('professionals/me/dashboard', options);
    },
    getProfile(options) {
      return apiClient.get('professionals/me', options);
    },
    updateProfile(payload, options) {
      return apiClient.put('professionals/me', buildProfessionalProfileUpdatePayload(payload), options);
    },
    selectPrimaryCategory({ categoryId, serviceCategory } = {}, options) {
      if (typeof categoryId !== 'string' || !categoryId.trim()) {
        throw new TypeError('A service category ID is required.');
      }

      return apiClient.put(
        'professionals/me/category',
        {
          categoryId: categoryId.trim(),
          ...(typeof serviceCategory === 'string' && serviceCategory.trim()
            ? { serviceCategory: serviceCategory.trim() }
            : {}),
        },
        options,
      );
    },
  };
}
