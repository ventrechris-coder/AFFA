// AFFA 6v6 simulator service worker: precache the app shell so it runs fully offline.
// reads.json is served network-first so coached-reads updates propagate without a rebuild.
const CACHE = 'affa6v6-v18';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './reads.json', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const isReads = e.request.url.indexOf('reads.json') !== -1;
  if (isReads) { // NETWORK-FIRST: always try for the latest coached reads, fall back to the last cached copy offline
    e.respondWith(
      fetch(e.request).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
        return res;
      }).catch(() => caches.match(e.request).then((hit) => hit || caches.match('./reads.json')))
    );
    return;
  }
  e.respondWith( // CACHE-FIRST for the shell (a bumped CACHE version forces a refresh on reopen)
    caches.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
      return res;
    }).catch(() => caches.match('./index.html')))
  );
});
