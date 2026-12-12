const EMAIL_RE = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$/;

const RESERVED_OR_FAKE_DOMAINS = new Set([
  'example.com', 'example.org', 'example.net', 'example.edu',
  'test.com', 'test.org', 'test.net', 'localhost', 'invalid.com',
  'domain.com', 'email.com', 'sample.com', 'fake.com', 'none.com'
]);

const RESERVED_TLDS = new Set([
  'test', 'example', 'invalid', 'localhost', 'local', 'internal', 'lan', 'home', 'arpa', 'onion'
]);

const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com', 'guerrillamail.com', 'guerrillamail.net', 'guerrillamail.org', 'guerrillamailblock.com',
  '10minutemail.com', '10minutemail.net', 'tempmail.com', 'tempmail.net', 'temp-mail.org', 'temp-mail.io',
  'yopmail.com', 'yopmail.fr', 'yopmail.net', 'trashmail.com', 'trashmail.net', 'sharklasers.com',
  'getnada.com', 'dispostable.com', 'maildrop.cc', 'throwawaymail.com', 'fakeinbox.com', 'mintemail.com',
  'mohmal.com', 'emailondeck.com', 'tempail.com', 'burnermail.io', 'mailnesia.com', 'grr.la', 'pokemail.net',
  'spam4.me', 'mytemp.email', 'tempr.email', 'discard.email', 'discardmail.com', 'spambog.com',
  'mailcatch.com', 'inboxbear.com', 'getairmail.com', 'crazymailing.com', 'tmailor.com', 'internxt.com'
]);

/** Returns null if email format/domain is valid, or an error string describing why it is invalid. */
export function validateEmailClient(email) {
  const value = String(email || '').trim().toLowerCase();
  if (!value) return 'Email address is required.';
  if (value.length > 254 || value.includes('..')) {
    return 'Please enter a valid email address (e.g. name@domain.com).';
  }
  const parts = value.split('@');
  if (parts.length !== 2) {
    return 'Please enter a valid email address (e.g. name@domain.com).';
  }
  const [local, domain] = parts;
  if (!local || local.length > 64 || local.startsWith('.') || local.endsWith('.')) {
    return 'Please enter a valid email address (e.g. name@domain.com).';
  }
  if (!domain || domain.length > 253 || domain.startsWith('.') || domain.endsWith('.')) {
    return 'Please enter a valid email domain.';
  }
  const tld = domain.split('.').pop();
  if (RESERVED_TLDS.has(tld) || RESERVED_OR_FAKE_DOMAINS.has(domain)) {
    return `"${domain}" is a placeholder or reserved domain. Please use a real email address.`;
  }
  if (!EMAIL_RE.test(value)) {
    return 'Please enter a valid email address (e.g. name@domain.com).';
  }
  if (DISPOSABLE_DOMAINS.has(domain)) {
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
