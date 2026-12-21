// VXNTA service worker. Deliberately small: it only lets the English-learning
// page (/learning) open without internet so saved words can be reviewed.
// Movies, players, APIs and every other page always go to the network.
const CACHE = 'vxnta-learning-v2';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Build files never change once published: cache them as they are used.
  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(CACHE).then((cache) => cache.put(request, copy));
            }
            return response;
          }),
      ),
    );
    return;
  }

  // The learning page: always fresh when online, last copy when offline.
  if (request.mode === 'navigate' && url.pathname === '/learning') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put('/learning', copy));
          }
          return response;
        })
        .catch(() =>
          caches
            .match('/learning')
            .then((hit) => hit || new Response('Интернэт холболт алга.', { status: 503 })),
        ),
    );
  }
});
