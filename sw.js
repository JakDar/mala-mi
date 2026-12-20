// Change the release for each deployment. A failed download leaves the current version active.
const release = 'pwa1';
const scope = self.registration.scope;
const prefix = 'gry-mi:' + scope + ':';
const cacheName = prefix + release;
const files = [
  'index.html', 'mi-tower.html', 'przymiarka.html', 'app.webmanifest',
  'pwa.js', 'catalog.js', 'progress.js', 'screen.js', 'mobile.css', 'models.js',
  'assets/icon-180.png', 'assets/icon-192.png', 'assets/icon-512.png',
  'assets/dolina.webp', 'assets/mi-tower.webp', 'assets/przymiarka.webp', 'assets/slub.webp',
  'assets/fraunces.ttf', 'assets/nunito.ttf', 'assets/fredoka.woff2', 'assets/fredoka-ext.woff2',
  'assets/three-170.js',
  'przymiarka/style.css', 'przymiarka/adventures.js', 'przymiarka/round.js',
  'przymiarka/fittings.js', 'przymiarka/greenhouse.js', 'przymiarka/gowns.js',
  'przymiarka/salon.js', 'przymiarka/birds.js', 'przymiarka/woodland.js',
  'przymiarka/ribbons.js', 'przymiarka/islands.js', 'przymiarka/outdoors.js', 'przymiarka/play.js'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(files.map(file => new Request(new URL(file + '?v=' + release, scope), { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const obsolete = (await caches.keys()).filter(key => key.startsWith(prefix) && key !== cacheName);
    await Promise.all(obsolete.map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return;

  // Keep the address bar and game flags intact. Only the cache key is canonical.
  const key = new URL(request.url);
  key.search = '';
  if (key.href === scope) key.pathname += 'index.html';
  key.search = '?v=' + release;
  event.respondWith((async () => {
    try {
      const cache = await caches.open(cacheName);
      const response = await cache.match(key);
      if (response) return response;
    } catch {} // Private mode or storage eviction should not block an online game.
    return fetch(request);
  })());
});
