const renderOrigin = 'https://vxnta-movie-app.onrender.com';
const netlifyHost = 'vxnta-movie.netlify.app';

// Browser returns must retain the initiating site's session cookie. Webhook
// destinations are configured separately and are not changed by this helper.
export function checkoutBrowserOrigin(
  requestUrl: string,
  configuredUrl: string | undefined,
  production: boolean,
) {
  let configured: URL | undefined;
  try {
    const url = new URL(configuredUrl || '');
    if (url.protocol === 'https:' && !url.username && !url.password) configured = url;
  } catch {
    /* The existing production origin remains the safe fallback. */
  }
  const fallback = configured?.origin || renderOrigin;
  try {
    const request = new URL(requestUrl);
    if (request.username || request.password) return fallback;
    if (!production && ['http:', 'https:'].includes(request.protocol)) return request.origin;
    if (request.protocol !== 'https:') return fallback;
    if (
      request.origin === configured?.origin ||
      request.origin === renderOrigin ||
      (!request.port &&
        (request.hostname === netlifyHost ||
          /^deploy-preview-\d+--vxnta-movie\.netlify\.app$/.test(request.hostname)))
    )
      return request.origin;
  } catch {
    /* Reject malformed, unrelated or credential-bearing origins. */
  }
  return fallback;
}
