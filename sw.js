/* ============================================================
   Svarik — Service Worker: офлайн-кэш (stale-while-revalidate)
   ============================================================ */
const CACHE_NAME = 'svarik-cache-v1';

const PRECACHE = [
  './',
  'index.html',
  'style.css',
  'script.js',
  'manifest.webmanifest',
  'data/meta.json',
  'data/lessons/lesson-01.json',
  'data/lessons/lesson-02.json',
  'data/lessons/lesson-03.json',
  'data/reference/chapter-01.json',
  'data/reference/chapter-02.json',
  'data/reference/chapter-03.json',
  'data/reference/chapter-04.json',
  'data/reference/chapter-05.json',
  'images/logo.svg',
  'images/siz-kit.svg',
  'images/gas-cylinders.svg',
  'images/mma-setup.svg',
  'images/polarity.svg',
  'images/electrode-parts.svg',
  'images/defect-undercut.svg',
  'images/defect-porosity.svg',
  'images/defect-slag.svg',
  'images/defect-nofusion.svg',
  'icons/favicon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;

  e.respondWith(
    caches.match(e.request).then((cached) => {
      // фон: обновляем кэш свежей версией
      const fetched = fetch(e.request).then((res) => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(e.request, clone));
        }
        return res;
      }).catch(() => cached);
      return cached || fetched;
    })
  );
});
