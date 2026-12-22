const CACHE = 'hilvana-v22';
const PRECACHE = ['./', 'index.html', 'fb.js', 'hilvana2.webmanifest', 'icons/h-icon-192.png', 'icons/h-icon-512.png', 'icons/h-maskable-512.png', 'icons/h-apple-touch-icon.png', "assets/01.webp","assets/02.webp","assets/03.webp","assets/04.webp","assets/05-corregida.webp","assets/06.webp","assets/07.webp","assets/08.webp","assets/09.webp","assets/10.webp","assets/11.webp","assets/12.webp","assets/13.webp","assets/14.webp","assets/15.webp","assets/16.webp","assets/17.webp","assets/18.webp","assets/19.webp","assets/20.webp","assets/21.webp","assets/22.webp","assets/23.webp","assets/24.webp","assets/25.webp","assets/26.webp","assets/27.webp","assets/28.webp","assets/29.webp","assets/30.webp","assets/31.webp","assets/32.webp","assets/33.webp","assets/34.webp","assets/35.webp","assets/36.webp","assets/37.webp","assets/38.webp","assets/39.webp","assets/40.webp","assets/41.webp","assets/42.webp","assets/43.webp","assets/44.webp","assets/45.webp","assets/46.webp","assets/47.webp","assets/48.webp","assets/49.webp","assets/nike-playera.webp"];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if(req.method !== 'GET') return;
  const url = new URL(req.url);
  const fontHost = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if(url.origin !== location.origin && !fontHost) return;
  if(req.mode === 'navigate'){
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put('index.html', c)); return r; }).catch(() => caches.match('index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(r => { if(r && (r.ok || r.type === 'opaque')){ const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});
