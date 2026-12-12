const EMAIL_RE = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$/;

const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com', 'guerrillamail.com', 'guerrillamail.net', '10minutemail.com', 'tempmail.com',
  'temp-mail.org', 'yopmail.com', 'trashmail.com', 'sharklasers.com', 'getnada.com', 'dispostable.com',
  'maildrop.cc', 'throwawaymail.com', 'fakeinbox.com', 'mintemail.com', 'mohmal.com', 'emailondeck.com',
  'tempail.com', 'burnermail.io', 'mailnesia.com'
]);

/** Returns null if email is valid, or an error string describing why it is invalid. */
export function validateEmailClient(email) {
  const value = String(email || '').trim().toLowerCase();
  if (!value) return 'Email address is required.';
  if (value.length > 254) return 'Email address is too long.';
  const parts = value.split('@');
  if (parts.length !== 2 || !parts[0] || parts[0].length > 64) {
    return 'Please enter a valid email address (e.g. name@example.com).';
  }
  if (!EMAIL_RE.test(value)) {
    return 'Please enter a valid email address (e.g. name@example.com).';
  }
  if (DISPOSABLE_DOMAINS.has(parts[1])) {
    return 'Disposable / temporary email addresses are not permitted.';
  }
  return null;
}

/** Returns null if password meets security policy, or an error string. */
export function validatePasswordClient(password) {
  if (typeof password !== 'string' || !password) return 'Password is required.';
  if (password.length < 8) return 'Password must be at least 8 characters long.';
  if (password.length > 128) return 'Password must be at most 128 characters long.';
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must include at least one letter and one number.';
  }
  const common = ['password1', 'password123', '12345678a', 'qwerty123', 'abc12345', 'letmein1', 'welcome1'];
  if (common.includes(password.toLowerCase())) {
    return 'This password is too common. Please choose a stronger password.';
  }
  return null;
}

/** Ensures a URL uses http:// or https:// (blocks javascript:, data:text/html, etc.). */
export function isSafeHttpUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
