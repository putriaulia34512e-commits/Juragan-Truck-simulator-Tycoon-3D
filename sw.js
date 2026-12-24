/* Juragan Truk - service worker
   Kalau mengunggah versi baru ke GitHub, naikkan angka VERSI (v1 -> v2). */
const VERSI = 'v4';
const CACHE = 'juragan-truk-' + VERSI;
const FILES = [
  './index.html', './manifest.webmanifest', './cover.webp',
  './favicon-32.png', './apple-touch-icon.png',
  './icon-192.png', './icon-512.png',
  './maskable-192.png', './maskable-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('juragan-truk-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('message', e => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

// Buka dari cache dulu (cepat, bisa offline), lalu perbarui diam-diam saat online.
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url), root = new URL('./', self.location);
  if (req.method !== 'GET' || url.origin !== root.origin || !url.pathname.startsWith(root.pathname)) return;
  const isPage = req.mode === 'navigate' && (url.pathname === root.pathname || url.pathname === root.pathname + 'index.html');
  const key = isPage ? new URL('./index.html', root).href : url.origin + url.pathname;
  const cached = caches.open(CACHE).then(c => c.match(key));
  const fresh = fetch(isPage ? key : req, { cache: 'no-cache' }).then(async res => {
    if (res.ok && !res.redirected) await (await caches.open(CACHE)).put(key, res.clone());
    return res;
  });
  e.respondWith(cached.then(hit => hit || fresh));
  e.waitUntil(fresh.catch(() => {}));
});
