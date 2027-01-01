const API_BASE_URL_KEYS = [
  'NEXT_PUBLIC_API_BASE_URL',
  'NEXT_PUBLIC_BACKEND_URL',
  'NEXT_PUBLIC_AUTH_API_BASE_URL',
  'NEXT_PUBLIC_CHECKOUT_API_BASE_URL',
  'API_BASE_URL',
  'CHECKOUT_API_BASE_URL',
];

function normalizeApiBaseUrl(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';

  // Tolerate legacy values such as "http://https://host" while always
  // preferring HTTPS when either prefix requests it.
  const prefersHttps = /^https:\/\//i.test(raw) || /^http:\/\/https:\/\//i.test(raw);
  const hasHttpPrefix = /^http:\/\//i.test(raw);
  const protocol = prefersHttps
    ? 'https:'
    : hasHttpPrefix
      ? 'http:'
      : (process.env.NODE_ENV === 'production' ? 'https:' : 'http:');
  const hostAndPath = raw.replace(/^(https?:\/\/)+/i, '');

  try {
    const parsed = new URL(`${protocol}//${hostAndPath}`);
    if (!['http:', 'https:'].includes(parsed.protocol)) return '';
    return `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}`;
  } catch (_error) {
    return '';
  }
}

export function getApiBaseUrl() {
  for (const key of API_BASE_URL_KEYS) {
    const candidate = normalizeApiBaseUrl(process.env[key]);
    if (candidate) return candidate;
  }

  return process.env.NODE_ENV === 'production'
    ? 'https://fastapi-graciously.fly.dev'
    : 'http://localhost:8000';
}
