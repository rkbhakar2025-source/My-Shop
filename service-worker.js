const CACHE_NAME = 'my-shop-v36';
const CORE = ['./', './index.html', './manifest.json'];
const LIBS = [
  './icon-192.png',
  './icon-512.png',
  'https://cdnjs.cloudflare.com/ajax/libs/html5-qrcode/2.3.8/html5-qrcode.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'
];

// ज़रूरी फ़ाइलें पक्के तौर पर; बाहरी लाइब्रेरी न मिले तो भी ऐप इंस्टॉल हो
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(async (cache) => {
        await cache.addAll(CORE);
        await Promise.allSettled(LIBS.map((url) => cache.add(url)));
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  // ऐप का पेज: पहले internet से नया, न मिले तो फ़ोन वाली copy
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request, { cache: 'no-store' })
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy));
          }
          return res.ok ? res : caches.match('./index.html');
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }
  event.respondWith(
    caches.match(request).then((hit) => hit || fetch(request)
      .then((res) => {
        const keep = (res.ok && res.type === 'basic') || (LIBS.includes(request.url) && (res.ok || res.type === 'opaque'));
        if (keep) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return res;
      })
      .catch(() => (request.mode === 'navigate' ? caches.match('./index.html') : Response.error())))
  );
});
