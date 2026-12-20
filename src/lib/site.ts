// Public origin used for absolute URLs (sitemap, canonical links, share
// previews). Set NEXT_PUBLIC_SITE_URL on the host if the domain differs.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://vxnta.app').replace(
  /\/$/,
  '',
);
