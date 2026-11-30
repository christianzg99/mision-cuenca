// Misión Cuenca: funciona sin conexión.
const V = 'mc-20261201b';
const CORE = ['./', 'index.html', 'data.js?v=20261201b', 'manifest.webmanifest', 'apple-touch-icon.png', 'icon-512.png',
  ...['caveat-latin-500-normal','caveat-latin-700-normal','karla-latin-400-normal','karla-latin-600-normal','karla-latin-700-normal','fraunces-latin-wght-normal','fraunces-latin-wght-italic'].map(f => `fonts/${f}.woff2`),
  ...['00','01','02','03','04','05','06','07','08','09','10','11','12','13','14'].map(n => `img/${n}.jpg`)];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== 'mc-fonts').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Tipografías de Google: se guardan la primera vez
  if (url.host.includes('fonts.googleapis.com') || url.host.includes('fonts.gstatic.com')) {
    e.respondWith(caches.open('mc-fonts').then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      c.put(req, res.clone());
      return res;
    }).catch(() => caches.match(req)));
    return;
  }
  if (url.origin !== location.origin) return;
  // Página y datos: primero la red (para recibir cambios), si no hay, la copia guardada
  if (req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('data.js')) {
    e.respondWith(fetch(req).then(res => {
      const copy = res.clone(); caches.open(V).then(c => c.put(req, copy)); return res;
    }).catch(() => caches.match(req, { ignoreSearch: false }).then(r => r || caches.match('index.html'))));
    return;
  }
  // Fotos e iconos: primero la copia guardada
  e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
    const copy = res.clone(); caches.open(V).then(c => c.put(req, copy)); return res;
  })));
});
