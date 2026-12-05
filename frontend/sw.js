/* Offline support. Bump VERSION when you change CSS/JS so visitors get the new files. */
const VERSION = 'sushma-v5';
const SHELL = ['./', 'index.html', 'config.js', 'assets/css/style.css', 'assets/js/app.js', 'assets/js/i18n.js', 'assets/js/shell.js',
  'products.json', 'favicon.svg', 'assets/logo/mark.svg', 'assets/owner/owner-800.webp', 'assets/owner/owner-800.jpg', 'img/placeholder.svg', 'manifest.webmanifest'];
const IMG_CACHE = VERSION + '-img', IMG_MAX = 400;

self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => !k.startsWith(VERSION)).map(k => caches.delete(k)))).then(() => self.clients.claim())));

async function trim(cache) {
  const keys = await cache.keys();
  if (keys.length > IMG_MAX) await Promise.all(keys.slice(0, keys.length - IMG_MAX).map(k => cache.delete(k)));
}

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (/\/img\/.+\.(jpg|jpeg|png|webp|svg)$/i.test(u.pathname)) {          // photos: cache first
    e.respondWith(caches.open(IMG_CACHE).then(async c => {
      const hit = await c.match(r); if (hit) return hit;
      const res = await fetch(r); if (res.ok) { c.put(r, res.clone()); trim(c); } return res;
    }).catch(() => caches.match('img/placeholder.svg')));
    return;
  }
  e.respondWith(fetch(r).then(res => {                                      // everything else: network first
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(r, copy)); }
    return res;
  }).catch(() => caches.match(r).then(h => h || (r.mode === 'navigate' ? caches.match('index.html') : undefined))));
});
