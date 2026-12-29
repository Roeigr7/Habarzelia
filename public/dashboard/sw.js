/* The dashboard's service worker: opens the app without a network, and shows notifications.
   build/pwa.ts fills in VERSION, API and FILES. Data is never kept here: it always comes live from /api. */
const CACHE = 'crm-b5a693b2d1de';
const API = "/api/crm";
const FILES = ["assets/index-DhEZnrnK.js","assets/browser-bfi3VeIH.js","assets/cards-view-Bw16Zj_2.js","assets/insights-view-S17vaZq2.js","assets/universal-single-thread-DyP5-gii.js","assets/universal-single-thread-ZVCzKNtv.js","assets/workspace-DtruxcRu.js","assets/index-BhC9FuF1.css","brand/font.css","brand/logo-dark.svg","brand/logo.svg","brand/fonts/assistant-hebrew-400-normal.woff2","brand/fonts/assistant-hebrew-600-normal.woff2","brand/fonts/assistant-hebrew-700-normal.woff2","brand/fonts/assistant-latin-400-normal.woff2","brand/fonts/assistant-latin-600-normal.woff2","brand/fonts/assistant-latin-700-normal.woff2","icons/icon-192.png","icons/badge-96.png"];
const isOld = (name) => /-dash-v\d+$/.test(name);

/** Right after an update a file may not have reached the nearest server yet, and some hosts answer with a page instead of "not found".
    Then nothing is stored: the older worker stays, and the browser tries again on the next opening. */
async function store(cache, path) {
  const response = await fetch(path, { cache: 'no-cache' });
  const isPage = (response.headers.get('content-type') ?? '').includes('text/html');
  if (!response.ok || (isPage && path !== './')) throw new Error(`not ready: ${path}`);
  await cache.put(path, response);
}

// Everything the page may need is stored at once, so a page that is open during an update keeps working.
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => Promise.all(['./', ...FILES].map((path) => store(c, path)))).then(async () => {
  // Takes over at once from the worker of the first dashboard, which had this same address. Later updates wait for the open pages to close.
  if ((await caches.keys()).some(isOld)) return self.skipWaiting();
})));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((names) => Promise.all(names.filter((n) => (n.startsWith('crm-') && n !== CACHE) || isOld(n)).map((n) => caches.delete(n)))).then(() => self.clients.claim()),
));

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const path = request.url.slice(self.registration.scope.length).split(/[?#]/)[0];
  if (request.mode === 'navigate' && path === '') {
    // Newest first, so an update shows on the next opening.
    e.respondWith(fetch(request).catch(async () => (await caches.match('./', { cacheName: CACHE })) ?? Response.error()));
  } else if (FILES.includes(path)) {
    e.respondWith(caches.match(path, { cacheName: CACHE }).then((hit) => hit ?? fetch(request)));
  }
});

/** False only when the server says so: a lead's notification must not be lost to a slow connection. */
const signedIn = () => fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"action":"me"}', signal: AbortSignal.timeout(5000) }).then((reply) => reply.status !== 401, () => true);

/** A device that was signed out, such as by a new password, must not go on showing names. It says so once, and gets no more.
    Signing in on it again turns them back on where the browser allows it (src/lib/device.ts). */
async function stopped() {
  if (await signedIn()) return false;
  await self.registration.showNotification('ההתראות נעצרו', { body: 'המכשיר הזה יצא מהדשבורד. כדי לקבל שוב התראות צריך להיכנס אליו.', icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', dir: 'auto', tag: 'crm' });
  await (await self.registration.pushManager.getSubscription())?.unsubscribe(); // the server forgets the address when the next one comes back
  return true;
}

/** The server doesn't know this device by today's password, so it sent no name. A signed-in device registers again, and the next one has the name. */
async function renew() {
  const subscription = await self.registration.pushManager.getSubscription();
  if (subscription) await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'pushSubscribe', subscription }) }).catch(() => {});
}

self.addEventListener('push', (e) => {
  let message = {};
  try { message = e.data.json(); } catch { /* show the general text */ }
  e.waitUntil(stopped().then((stop) => stop || Promise.all([message.renew && renew(), self.registration.showNotification(message.title || 'ליד חדש', {
    body: message.body || '', icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', dir: 'auto',
    tag: message.tag || 'crm', renotify: true, data: { lead: message.lead },
  })])));
});

/** A tap opens the dashboard on that lead, in the window that is already open if there is one. */
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const { lead } = e.notification.data ?? {};
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(async (windows) => {
    const open = windows.find((w) => w.url.startsWith(self.registration.scope));
    if (!open) return self.clients.openWindow(self.registration.scope + (lead ? `#lead=${encodeURIComponent(lead)}` : ''));
    open.postMessage({ openLead: lead });
    return open.focus();
  }));
});
