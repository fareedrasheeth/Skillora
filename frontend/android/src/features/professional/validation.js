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
