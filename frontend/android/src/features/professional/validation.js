export function validateProfessionalRegistration(values) {
  const errors = {};

  if (!values.fullName.trim()) {
    errors.fullName = 'Enter your full name.';
  }

  const email = values.email.trim();
  if (!email) {
    errors.email = 'Enter your email address.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Enter a valid email address.';
  }

  const phoneDigits = values.phone.replace(/\D/g, '');
  if (phoneDigits.length < 7) {
    errors.phone = 'Enter a valid phone number.';
  }

  if (values.password.length < 8) {
    errors.password = 'Use at least 8 characters.';
  }

  if (!values.trade.trim()) {
    errors.trade = 'Enter your trade or profession.';
  }

  return errors;
}

export function createRegistrationPreviewProfile(values) {
  const errors = validateProfessionalRegistration(values);
  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const fullName = values.fullName.trim();
  return {
    ok: true,
    profile: {
      fullName,
      email: values.email.trim(),
      phone: values.phone.trim(),
      trade: values.trade.trim(),
      location: '',
      experience: '',
      serviceCategory: '',
      skills: [],
      skillIds: [],
      portfolioSamples: [],
      verification: {
        legalName: fullName,
        identityDocument: null,
        tradeCertificate: null,
        status: 'not_submitted',
      },
    },
  };
}
