const crypto = require('crypto');

const MIN_KEY_LENGTH = 20;

// Pages need no scripts, forms or frames, so the browser is told to refuse
// them all. A second wall if anything ever slips past the escaping.
const CSP = [
  "default-src 'none'",
  "style-src 'unsafe-inline'",
  'img-src https: data:',
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join('; ');

function sendHtml(res, status, html, cacheControl = 'public, max-age=0, s-maxage=60') {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Content-Security-Policy', CSP);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cache-Control', cacheControl);
  return res.status(status).send(html);
}

// Compares fixed-length digests, so neither content nor length leaks by timing.
function sameSecret(a, b) {
  const digest = (v) => crypto.createHash('sha256').update(String(v)).digest();
  return crypto.timingSafeEqual(digest(a), digest(b));
}

// The configured key, or null when it is missing or short enough to guess.
function apiKey() {
  const key = process.env.RANQR_API_KEY || '';
  if (key.length >= MIN_KEY_LENGTH) return key;
  console.error(`RANQR_API_KEY must be at least ${MIN_KEY_LENGTH} characters. Publishing is locked.`);
  return null;
}

// Draft preview links carry this, so a guessed address does not open a draft.
function previewToken(slug) {
  const key = apiKey();
  return key && crypto.createHmac('sha256', key).update(`preview:${slug}`).digest('hex').slice(0, 32);
}

function isPreviewAllowed(slug, given) {
  const token = previewToken(slug);
  return Boolean(token) && typeof given === 'string' && sameSecret(given, token);
}

module.exports = { sendHtml, sameSecret, apiKey, previewToken, isPreviewAllowed };
