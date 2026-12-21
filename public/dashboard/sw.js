// Leads dashboard app shell. Data always comes live from /api/dash/ (never cached).
const CACHE = 'hb-dash-v1';
const SHELL = ['/dashboard/', '/dashboard/icon-192.png', '/logo.svg'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  // Network first, so updates show at once; the cached copy only opens the app when offline.
  e.respondWith(fetch(e.request).then((r) => { if (r.ok && u.pathname.startsWith('/dashboard/')) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request)));
});
