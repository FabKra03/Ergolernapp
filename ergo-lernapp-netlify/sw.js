const CACHE_NAME = 'ergo-lernapp-v1';
const OFFLINE_URLS = ['/', '/index.html', '/manifest.webmanifest', '/data/ergo-lernapp-icf-pack.json'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(OFFLINE_URLS)));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (e) => {
  e.respondWith(
    fetch(e.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE_NAME).then((c) => c.put(e.request, copy)).catch(()=>{});
      return res;
    }).catch(() => caches.match(e.request)).then(r => r || caches.match('/index.html'))
  );
});
