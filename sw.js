/* Hilvana: abre al instante desde el teléfono y se actualiza sola.
   Al publicar cambios hay que subir el número de V (y APP_V en index.html). */
const V = 'v40', CORE = 'hilvana-' + V, ROPA = 'hilvana-ropa-2', FOTO = 'hilvana-foto';
const FILES = ['fb-lite.js', 'hilvana2.webmanifest', 'fonts/bodoni-moda.woff2', 'fonts/instrument-sans.woff2', 'icons/h-icon-192.png', 'icons/h-icon-512.png', 'icons/h-maskable-512.png', 'icons/h-apple-touch-icon.png'];
const PRENDAS = '01 02 03 04 05 06 07 08 09 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40 41 42 43 44 45 46 47 48 49 50 51 52 53 54 55 56 57 58 59 nike'.split(' ').map(f => `ropa/${f}.webp`);

self.addEventListener('install', e => e.waitUntil((async () => {
  // GitHub tarda en repartir los archivos: si la página que llega aún es la vieja, se cancela y se reintenta en la próxima apertura
  const page = await fetch(new Request('./', {cache: 'reload'}));
  if(!page.ok || !(await page.clone().text()).includes(`APP_V = '${V}'`)) throw new Error('La página nueva aún no llega');
  const c = await caches.open(CORE); await c.put('./', page);
  await c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})));
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for(const k of await caches.keys()) if(![CORE, ROPA, FOTO].includes(k)) await caches.delete(k);
  await self.clients.claim();
})()));

/* Las fotos no cambian: se bajan una sola vez, en segundo plano, para tener el clóset completo sin conexión */
async function bajarRopa(){
  const c = await caches.open(ROPA), have = new Set((await c.keys()).map(q => new URL(q.url).pathname)), falta = PRENDAS.filter(f => !have.has(new URL(f, self.registration.scope).pathname));
  for(let i = 0; i < falta.length; i += 6) await Promise.all(falta.slice(i, i + 6).map(f => c.add(f).catch(() => {})));
}
self.addEventListener('message', e => {
  if(e.data === 'version' && e.ports[0]) e.ports[0].postMessage(V);
  if(e.data === 'ropa') e.waitUntil(bajarRopa());
});

const keep = async (name, req, res) => { if(res && (res.ok || res.type === 'opaque')){ const c = await caches.open(name); await c.put(req, res.clone()); } return res; };
self.addEventListener('fetch', e => {
  const req = e.request; if(req.method !== 'GET') return;
  const url = new URL(req.url), scope = new URL(self.registration.scope);
  if(url.hostname.endsWith('.googleusercontent.com')){                      // foto de perfil
    e.respondWith(caches.match(req, {cacheName: FOTO}).then(h => h || fetch(req).then(r => keep(FOTO, req, r)))); return;
  }
  if(url.origin !== location.origin || !url.pathname.startsWith(scope.pathname)) return;
  const rest = url.pathname.slice(scope.pathname.length);
  if(req.mode === 'navigate'){
    if(rest === '' || rest === 'index.html') e.respondWith(caches.match(scope.href, {cacheName: CORE}).then(h => h || fetch(req)));
    return;
  }
  e.respondWith(caches.match(req, {ignoreSearch: true}).then(h => h || fetch(req).then(r => rest.startsWith('ropa/') ? keep(ROPA, req, r) : r)));
});
