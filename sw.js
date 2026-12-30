const BASE = '/Acrobat/';
const CACHE = 'oryxen-pdf-v3';
// The OCR program and languages are large and change rarely: they survive app updates.
const OCR_CACHE = 'oryxen-ocr-v1';
const PRECACHE = ['', 'index.html', 'manifest.json', 'icons/icon.svg', 'icons/favicon.svg'].map((path) => BASE + path);

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => /^oryxen-(pdf|ocr)-/.test(k) && k !== CACHE && k !== OCR_CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then((cached) => {
      if (cached) return cached;
      return fetch(e.request).then((res) => {
        if (!res || res.status !== 200 || res.type === 'opaque') return res;
        const clone = res.clone();
        const isOcr = new URL(e.request.url).pathname.startsWith(BASE + 'ocr/');
        caches.open(isOcr ? OCR_CACHE : CACHE).then((c) => c.put(e.request, clone));
        return res;
      });
    }).catch(() => caches.match(BASE))
  );
});
