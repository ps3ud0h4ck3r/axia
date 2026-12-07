// Axia service worker: keeps the page and its icons available offline.
// Bump VERSION whenever index.html changes so phones pick up the new page.
const VERSION = 'axia-v15';
const CORE = ['./', './about.html', './manifest.json', './mind/discoveries.js', './mind/intellect.js', './mind/destiny.js', './mind/core.js', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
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
  if (url.origin === location.origin || url.hostname.endsWith('gstatic.com') || url.hostname.endsWith('googleapis.com') || url.hostname === 'cdn.jsdelivr.net') {
    // icons, fonts: cache first
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
      if (r.ok || r.type === 'opaque') { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return r;
    })));
  }
});
