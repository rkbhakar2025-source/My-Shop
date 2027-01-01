const CACHE_NAME = 'my-shop-v38';
const APP = './index.html';
// इन्हें सेव करने में कोई एक फ़ेल हो, तब भी बाकी सेव हों
const EXTRA = [
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  'https://cdnjs.cloudflare.com/ajax/libs/html5-qrcode/2.3.8/html5-qrcode.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(async (cache) => {
        await cache.add(new Request(APP, { cache: 'reload' }));
        await Promise.allSettled(EXTRA.map((url) => cache.add(url)));
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('my-shop-') || k.startsWith('udhar-khata-')).filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// पहले फ़ोन वाली copy (तुरंत खुले), internet हो तो पीछे से नई copy सेव करें
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const isPage = request.mode === 'navigate';
  const key = isPage ? APP : request;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const saved = await cache.match(key);
    const network = fetch(isPage ? APP : request, isPage ? { cache: 'no-store' } : undefined)
      .then(async (res) => {
        if (res.ok || (EXTRA.includes(request.url) && res.type === 'opaque')) await cache.put(key, res.clone());
        return res;
      });
    if (saved) {
      event.waitUntil(network.catch(() => {}));
      return saved;
    }
    return network.catch(() => Response.error());
  })());
});
