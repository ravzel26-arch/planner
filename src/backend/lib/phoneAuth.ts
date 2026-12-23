const INTERNAL_EMAIL_DOMAIN = 'plannora.app';

/**
 * Strips formatting characters and normalizes a phone number to E.164 format.
 * Supports 10-digit Indian mobile numbers (returns `+91XXXXXXXXXX`),
 * `0`-prefixed 11-digit Indian numbers, `91`-prefixed 12-digit numbers,
 * and valid international E.164 numbers (`+` followed by 8–15 digits).
 */
export function normalizePhone(phone: string): string {
  const cleaned = phone.trim().replace(/[\s\-().]/g, '');

  if (!cleaned) {
    throw new Error('Phone number is required.');
  }

  // 10-digit Indian mobile number (starts with 6-9)
  if (/^[6-9]\d{9}$/.test(cleaned)) {
    return `+91${cleaned}`;
  }

  // 11-digit Indian mobile number with leading 0
  if (/^0[6-9]\d{9}$/.test(cleaned)) {
    return `+91${cleaned.slice(1)}`;
  }

  // 12-digit Indian mobile number without leading +
  if (/^91[6-9]\d{9}$/.test(cleaned)) {
    return `+${cleaned}`;
  }

  // Indian mobile number already in +91 format
  if (/^\+91[6-9]\d{9}$/.test(cleaned)) {
    return cleaned;
  }

  // Fallback validation for general E.164 format
  if (/^\+[1-9]\d{7,14}$/.test(cleaned)) {
    return cleaned;
  }

  throw new Error('Please enter a valid 10-digit Indian mobile number or E.164 phone number.');
}

/**
 * Deterministically maps a normalized phone number (e.g., `+919876543210`)
 * to an internal auth email (e.g., `919876543210@plannora.app`) so Supabase Auth
 * can handle password hashing and sessions without OTP or email verification.
 */
export function phoneToInternalEmail(normalizedPhone: string): string {
  const canonical = normalizePhone(normalizedPhone);
  const digits = canonical.slice(1);
  return `${digits}@${INTERNAL_EMAIL_DOMAIN}`;
}
