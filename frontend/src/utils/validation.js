const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validates basic email syntax after trimming whitespace.
 */
export function isValidEmail(value) {
  return EMAIL_REGEX.test((value || '').trim());
}
