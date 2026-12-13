// Service worker del simulador de centrifugación (v2.1.5).
// - Archivos propios: red primero (así una versión nueva se ve de inmediato) y caché si no hay conexión.
// - Librerías externas (A-Frame, AR.js, Three, marcador Hiro): caché primero, guardadas en la primera visita.
const VERSION = 'centrifuga-v2.1.5-pwa-2';
const LOCAL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/apple-touch-icon.png'];
const CDN = [
  'https://aframe.io/releases/1.6.0/aframe.min.js',
  'https://cdn.jsdelivr.net/gh/AR-js-org/AR.js@3.4.7/three.js/examples/vendor/three.js/build/three.module.min.js',
  'https://cdn.jsdelivr.net/gh/AR-js-org/AR.js@3.4.7/three.js/build/ar-threex.mjs',
  'https://cdn.jsdelivr.net/gh/AR-js-org/AR.js@3.4.7/data/data/camera_para.dat',
  'https://cdn.jsdelivr.net/gh/AR-js-org/AR.js@3.4.7/data/data/patt.hiro'
];
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await c.addAll(LOCAL);
    // Las librerías externas se guardan sin bloquear la instalación si alguna falla.
    await Promise.allSettled(CDN.map(async u => { const r = await fetch(u, {mode: 'cors'}); if (r.ok) await c.put(u, r); }));
    self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const own = new URL(req.url).origin === self.location.origin;
  e.respondWith((async () => {
    if (own) {
      try {
        const res = await fetch(req, {cache: 'no-cache'});
        if (res.ok) (await caches.open(VERSION)).put(req, res.clone());
        return res;
      } catch (err) {
        const hit = (await caches.match(req, {ignoreSearch: true})) || (req.mode === 'navigate' ? await caches.match('./index.html') : undefined);
        if (hit) return hit;
        throw err;
      }
    }
    const cached = await caches.match(req);
    if (cached) return cached;
    const res = await fetch(req);
    if (res.ok || res.type === 'opaque') (await caches.open(VERSION)).put(req, res.clone());
    return res;
  })());
});
