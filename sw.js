// Il Mio Diario Alimentare — ideato e creato da Milena Bressan
// Service worker per l'installazione sulla schermata Home.
// Strategia: prima la rete (versione sempre aggiornata), cache solo
// come riserva. Le risposte di errore (per esempio un 404) non vengono
// mai salvate nella cache.
const CACHE = 'il-mio-diario-alimentare-v1';
const CORE_FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './favicon.ico',
  './metro-32.png',
  './metro-180.png',
  './metro-192.png',
  './metro-512.png',
  './intestazione-trasparente.webp',
  './sfondo-reale.webp'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      Promise.allSettled(
        CORE_FILES.map((file) =>
          fetch(file, { cache: 'no-store' }).then((response) => {
            if (response && response.ok) return cache.put(file, response);
            return null;
          })
        )
      )
    ).catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (event.request.headers.has('range')) return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // Solo risposte buone nella cache: mai un 404 o un altro errore,
        // e mai il service worker stesso, così gli aggiornamenti arrivano.
        if (response && response.ok && !url.pathname.endsWith('/sw.js')) {
          const copy = response.clone();
          caches.open(CACHE)
            .then((cache) => cache.put(event.request, copy))
            .catch(() => {});
        }
        return response;
      })
      .catch(() =>
        caches.match(event.request).then((cached) => {
          if (cached) return cached;
          if (event.request.mode === 'navigate') return caches.match('./index.html');
          return new Response('', { status: 504, statusText: 'Offline' });
        })
      )
  );
});
