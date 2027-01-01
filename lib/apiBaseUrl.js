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
  // Keep each environment reference static so Next.js can inline the
  // NEXT_PUBLIC_* values into the browser bundle at build time.
  const configuredUrls = [
    process.env.NEXT_PUBLIC_API_BASE_URL,
    process.env.NEXT_PUBLIC_BACKEND_URL,
    process.env.NEXT_PUBLIC_AUTH_API_BASE_URL,
    process.env.NEXT_PUBLIC_CHECKOUT_API_BASE_URL,
    process.env.API_BASE_URL,
    process.env.CHECKOUT_API_BASE_URL,
  ];

  for (const value of configuredUrls) {
    const candidate = normalizeApiBaseUrl(value);
    if (candidate) return candidate;
  }

  return process.env.NODE_ENV === 'production'
    ? 'https://fastapi-graciously.fly.dev'
    : 'http://localhost:8000';
}
