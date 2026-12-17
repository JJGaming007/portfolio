/* Offline support. Pages: network first, cached copy when offline. Files: cache first, refreshed in the background. */
const VERSION = 'v63';
const CACHE = 'jj-' + VERSION;
const CORE = [
  '/', '/index.html', '/css/style.css?v=63', '/js/main.js?v=63', '/js/jelly.js?v=63', '/js/stage.js?v=63', '/js/play.js?v=63', '/js/witness.js?v=63', '/manifest.webmanifest', '/icons/icon.svg',
  '/assets/games/OZAJ_zAEZZw-1280.webp', '/assets/games/SEpQK_WnWtU-1280.webp', '/assets/games/PCM3T_C_7pQ-1280.webp',
  '/assets/games/wL1-ypWBDBI-1280.webp', '/assets/games/tlzbEjdZMmE-1280.webp',
  'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js',
  'https://unpkg.com/lenis@1.1.13/dist/lenis.min.js'
];
const CACHEABLE = /^https:\/\/(cdnjs\.cloudflare\.com|unpkg\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(CORE.map(u => c.add(u)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('jj-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === location.origin;
  if (!same && !CACHEABLE.test(req.url)) return;
  if (same && url.pathname.startsWith('/_vercel/')) return; // analytics: never cache            // YouTube and everything else: straight to network
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put('/', copy)); return res; })
      .catch(() => caches.match('/').then(r => r || caches.match('/index.html'))));
    return;
  }
  if (url.pathname.endsWith('.pdf')) return;                 // keep the resume always fresh
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(res => { if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  }));
});
