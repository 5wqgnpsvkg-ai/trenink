// Service worker: aplikace funguje i bez signálu (posilovna ve sklepě).
const VERSION = 'trenink-0.7.1';
const IMG_CACHE = 'trenink-img-v1'; // fotky u rozcvičky – při aktualizaci aplikace se nemažou
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './js/app.js',
  './js/data.js',
  './js/store.js',
  './js/engine.js',
  './js/audio.js',
  './js/export.js',
  './js/anim.js',
  './js/anim-cviky.js',
  // ?v=2: nová světlá ikona, ať se nevezme stará z paměti prohlížeče
  './icons/icon-180.png?v=2',
  './icons/icon-192.png?v=2',
  './icons/icon-512.png?v=2',
  './icons/icon-maskable-512.png?v=2',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ASSETS)));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== IMG_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (e) => {
  if (e.data === 'skipWaiting') self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req)
        .then((res) => {
          // fotky se uloží při prvním zobrazení
          if (res.ok && url.pathname.includes('/img/')) {
            const copy = res.clone();
            caches.open(IMG_CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()));
    }),
  );
});
