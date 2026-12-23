import { clerkCspSources } from './src/lib/clerk-csp.mjs';
/** @type {import('next').NextConfig} */

// Helmet-equivalent for Next: a static, dependency-free security-header layer
// applied to every route at the network edge (headers()). Next serves HTTP /
// HTTPS, so runtime middleware (proxy.ts) is unnecessary for these headers.
//   • CSP keeps player iframes allowed (vidsrc.buzz / vidcore.org / YouTube)
//     while blocking everything else from embedding or executing off-origin.
//   • HSTS is emitted in all environments; harmless on localhost, essential on
//     the production domain (add preload when you control HSTS preload lists).
const isDev = process.env.NODE_ENV === 'development';
const clerkSources = clerkCspSources(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
  Boolean(process.env.CLERK_SECRET_KEY),
);
// React dev + our dynamic import('hls.js') need eval to rebuild callstacks —
// NEVER ship 'unsafe-eval' to production. worker-src blob: is required by
// hls.js's optional WebWorker (MediaSource buffering) in both envs.
const scriptSrc = isDev
  ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'" + clerkSources
  : "script-src 'self' 'unsafe-inline'" + clerkSources;

const securityHeaders = [
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  {
    key: 'X-Frame-Options',
    value: 'DENY',
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin',
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), autoplay=(self)',
  },
  {
    key: 'Cross-Origin-Opener-Policy',
    value: 'same-origin',
  },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=15552000; includeSubDomains',
  },
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      "connect-src 'self' https: blob:",
      "img-src 'self' data: blob: https:",
      "media-src 'self' https: blob:",
      "font-src 'self' data:",
      "style-src 'self' 'unsafe-inline'",
      // Next RSC/dev requires inline scripts; player + trailer frames stay allowlisted.
      scriptSrc,
      "worker-src 'self' blob:",
      // Player iframes. Several providers (multiembed, embedmaster) immediately
      // redirect to a separate player origin, so those must be allowlisted too.
      'frame-src https://bingeapi.st https://vidsrc.sh https://cinesrc.st https://multiembed.mov https://streamingnow.mov https://embedmaster.link https://embdmstrplayer.com https://watch.embed-api.stream https://www.youtube.com https://www.youtube-nocookie.com' +
        clerkSources,
      "frame-ancestors 'none'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; '),
  },
];

const nextConfig = {
  reactCompiler: true,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
      {
        // Browsers must always check for a newer service worker.
        source: '/sw.js',
        headers: [{ key: 'Cache-Control', value: 'no-cache' }],
      },
    ];
  },
  images: {
    // Posters rarely change: keep optimized copies for a month instead of
    // re-encoding them on the server after the default 4 hours.
    minimumCacheTTL: 2678400,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'm.media-amazon.com',
      },
      {
        protocol: 'https',
        hostname: 'm.media-amazon.co.uk',
      },
      {
        protocol: 'https',
        hostname: 'placehold.co',
      },
      {
        protocol: 'https',
        hostname: 'image.tmdb.org',
      },
      {
        protocol: 'https',
        hostname: 'live.metahub.space',
      },
      // Catalog artwork also comes from these hosts (src/lib/*.json); an
      // unlisted host makes next/image throw and blanks the page.
      {
        protocol: 'https',
        hostname: 'images.metahub.space',
      },
      {
        protocol: 'https',
        hostname: 'static.tvmaze.com',
      },
    ],
  },
  // Runtime fs reads that Next's tracer can't see statically must ship to Vercel.
  outputFileTracingIncludes: {
    '/api/learning/word': ['./data/learning/**'],
    '/api/subtitles/**': ['./data/subtitles/**/*.vtt'],
    '/api/subtitles/*': ['./data/subtitles/**/*.vtt'],
    '/**': ['./data/db/schema.sql', './data/db/seeds.sql'],
  },
};

export default nextConfig;
