/* LUMEN — service worker: abre offline depois da primeira visita.
   Estratégia "stale-while-revalidate" para os arquivos do próprio site; fontes externas ficam de fora. */
const CACHE = 'lumen-v4';
const CORE = ['./', 'index.html', 'css/app.css', 'manifest.webmanifest', 'assets/icon.svg', 'assets/icon-192.png',
  'js/core.js',
  'js/registry.js',
  'js/anim/canvas.js',
  'js/anim/canvas2.js',
  'js/anim/canvas3.js',
  'js/anim/shaders.js',
  'js/anim/shaders2.js',
  'js/anim/shaders3.js',
  'js/anim/three-d.js',
  'js/anim/three-d2.js',
  'js/anim/ui.js',
  'js/anim/ui2.js',
  'js/util.js',
  'js/playground.js',
  'js/studio.js',
  'js/app.js'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (cache) => {
    const hit = await cache.match(req);
    const net = fetch(req).then((res) => { if (res && res.ok) cache.put(req, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
});
