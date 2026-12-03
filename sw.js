/* Elecmetric service worker: offline app shell. Bump CACHE_VERSION with engine.js VERSION (tests/run_tests.js checks they match). */
const CACHE_VERSION = '1.99.127';
const CACHE = 'elecmetric-' + CACHE_VERSION;
/* v1.99.127: the install step caches only the home page and what it needs to start (19 URLs, about 2 MB raw), not the whole site (it used to fetch 859 URLs, about 73 MB with aliases).
   Everything else is cached the first time it is used by the fetch handler below: calculator, converter, category and article pages when they are visited,
   and engine.js, loan-engine.js and the other scripts when the first page that needs them loads. A page visited once works offline; a page never visited does not. */
const SHELL = [
  './',
  './index.html',
  './home-data.js',
  './nav.css',
  './nav.js',
  './nav-data.js',
  './division.js',
  './division.css',
  './division-data.js',
  './search-index.js',
  './manifest.webmanifest',
  './icon.svg',
  './logo.png',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './calculators/',
  './calculators/index.html',
  './calculators/all-tools/',
  './calculators/all-tools/index.html',
  './converters/index.html'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => (k.startsWith('elecmetric-') || k.startsWith('loadline-')) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  /* Pages: try the network so updates arrive, fall back to the cached copy offline. */
  /* engine.js carries every formula, so it must match the page that loads it: network first, cached copy only when offline. */
  if (req.mode === 'navigate' || /\/engine\.js$/.test(url.pathname)) {
    event.respondWith(
      fetch(req).then((res) => {
        if (res.ok && !url.search) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      }).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error())))
    );
    return;
  }
  /* Everything else: serve the cached copy at once, refresh it in the background. */
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      const fresh = fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      }).catch(() => hit || Response.error());
      return hit || fresh;
    })
  );
});
