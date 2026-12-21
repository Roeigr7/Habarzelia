// Leads dashboard app shell. Data always comes live from /api/dash/ (never cached).
const CACHE = '{{SLUG}}-dash-v1';
const SHELL = ['/dashboard/', '/dashboard/icon-192.png', '/dashboard/logo.{{LOGO_EXT}}'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  // Network first, so updates show at once; the cached copy only opens the app when offline.
  e.respondWith(fetch(e.request).then((r) => { if (r.ok && u.pathname.startsWith('/dashboard/')) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request)));
});

// Phone notification for a new lead (sent by /api/contact and the old-sheet sync).
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'פנייה חדשה', {
    body: d.body || 'נכנסה פנייה חדשה לדשבורד',
    icon: '/dashboard/icon-192.png',
    badge: '/dashboard/badge-96.png',
    dir: 'rtl', lang: 'he',
    tag: d.tag || 'lead', renotify: true,
    data: { url: d.url || '/dashboard/' },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/dashboard/', self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ws) => {
    const w = ws.find((c) => c.url.startsWith(self.location.origin + '/dashboard/'));
    if (w) { w.navigate(url).catch(() => {}); return w.focus(); }
    return self.clients.openWindow(url);
  }));
});
