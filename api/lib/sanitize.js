/**
 * Sanitize user input to prevent XSS attacks.
 * Escapes HTML special characters in strings.
 */
function escapeHtml(str) {
  if (typeof str !== 'string') return str;
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

/**
 * Sanitize an object's string values (one level deep).
 * Skips specified keys (e.g. 'password').
 */
function sanitizeInput(obj, skipKeys = ['password']) {
  if (!obj || typeof obj !== 'object') return obj;
  const sanitized = {};
  for (const [key, value] of Object.entries(obj)) {
    if (skipKeys.includes(key)) {
      sanitized[key] = value;
    } else if (typeof value === 'string') {
      sanitized[key] = escapeHtml(value.trim());
    } else if (Array.isArray(value)) {
      sanitized[key] = value.map(v => typeof v === 'string' ? escapeHtml(v.trim()) : v);
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

/**
 * Validate email format.
 */
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

module.exports = { escapeHtml, sanitizeInput, isValidEmail };
