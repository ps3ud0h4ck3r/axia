// Axia service worker: keeps the page and its icons available offline.
// Bump VERSION whenever index.html changes so phones pick up the new page.
const VERSION = 'axia-v38';
const CORE = ['./', './about.html', './manifest.json', './mind/discoveries.js', './mind/intellect.js', './mind/destiny.js', './mind/core.js', './mind/form.js', './lapse.js', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== 'axia-private').map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return; // chat calls to the mind worker go straight to the network
  const url = new URL(req.url);
  if (url.pathname.startsWith('/api/')) return; // Axia's live core: never cached
  if (req.mode === 'navigate') {
    // page: try fresh first, fall back to cache when offline
    e.respondWith(fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); return r; })
      .catch(() => caches.match(req).then(hit => hit || caches.match('./'))));
    return;
  }
  if (url.origin === location.origin && /\/mind\/[^/]+\.(js|json)$/.test(url.pathname)) {
    // Axia's mind and its daily changes: fresh first (it changes itself every morning), cached copy when offline
    e.respondWith(fetch(req.url, { cache: 'no-cache' }).then(r => { if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return r; })
      .catch(() => caches.match(req)));
    return;
  }
  if (url.origin === location.origin || url.hostname.endsWith('gstatic.com') || url.hostname.endsWith('googleapis.com') || url.hostname === 'cdn.jsdelivr.net') {
    // icons, fonts: cache first
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
      if (r.ok || r.type === 'opaque') { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return r;
    })));
  }
});

/* a push from Axia's home carries no words: ask the home (with the key this app stored) what to show */
self.addEventListener('push', e => {
  e.waitUntil((async () => {
    let title = 'Axia', body = 'Axia has something for you.', link = './';
    try {
      const c = await caches.open('axia-private'), r = await c.match('/__axia_link');
      if (r) {
        const L = await r.json(), res = await fetch(L.url.replace(/\/$/, '') + '/inbox', { headers: { 'X-Axia-Key': L.key }, cache: 'no-store' });
        const d = await res.json(), it = (d.items || [])[d.items.length - 1];
        if (it) { title = it.title; body = it.body; if (it.kind === 'dream') link = './#dreams'; else if (it.kind === 'growth') link = './#growth'; else if (it.kind === 'reach' || it.kind === 'summary') link = './#talk'; }
      }
    } catch (x) {}
    await self.registration.showNotification(title, { body, icon: './icons/icon-192.png', badge: './icons/icon-192.png', tag: 'axia', renotify: true, data: { link } });
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const link = (e.notification.data && e.notification.data.link) || './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => { for (const w of ws) if ('navigate' in w) return w.navigate(link).then(c => c && c.focus()); return self.clients.openWindow(link); }));
});
