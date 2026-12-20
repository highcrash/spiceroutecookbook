// Spice Route service worker: app shell offline, recipes and cook lists readable in the kitchen without signal.
const SHELL = 'sr-shell-v1', DATA = 'sr-data-v1', PHOTOS = 'sr-photos-v1';
self.addEventListener('install', (e) => { e.waitUntil(caches.open(SHELL).then((c) => c.addAll(['/', '/manifest.webmanifest', '/brand/spice-route-icon.svg', '/fonts/Figtree.ttf']))); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => ![SHELL, DATA, PHOTOS].includes(k)).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // photos: cache first (they never change)
  if (url.pathname.startsWith('/api/photos/')) { e.respondWith(caches.open(PHOTOS).then(async (c) => (await c.match(req)) || fetch(req).then((r) => { if (r.ok) c.put(req, r.clone()); return r; }))); return; }
  // recipes, cook lists, shopping: network first, cached copy when offline
  if (/^\/api\/(recipes|cook-lists|shopping|me|meta)/.test(url.pathname)) {
    e.respondWith(fetch(req).then((r) => { if (r.ok) caches.open(DATA).then((c) => c.put(req, r.clone())); return r; }).catch(() => caches.match(req).then((m) => m || new Response(JSON.stringify({ error: 'You are offline.' }), { status: 503, headers: { 'Content-Type': 'application/json' } }))));
    return;
  }
  if (url.pathname.startsWith('/api/')) return;
  // pages and built assets: network first, then cache, then the app shell
  e.respondWith(fetch(req).then((r) => { if (r.ok && (url.pathname.startsWith('/assets/') || req.mode === 'navigate')) caches.open(SHELL).then((c) => c.put(req.mode === 'navigate' ? '/' : req, r.clone())); return r; })
    .catch(async () => (await caches.match(req)) || (req.mode === 'navigate' ? caches.match('/') : undefined)));
});
