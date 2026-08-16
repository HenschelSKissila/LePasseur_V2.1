/* LE PASSEUR Deutsch — Service Worker V2
   Nom de cache DISTINCT ('lp-deutsch-v2') → coexiste avec la V1 :
   le nettoyage ci-dessous ne supprime QUE les anciens caches 'lp-deutsch-*',
   jamais le cache de ta V1 (qui porte un autre nom).                          */
const CACHE = 'lp-deutsch-v2';

/* Fichiers mis en cache pour un fonctionnement 100% hors-ligne.
   Ajoute ici tes images/icônes si tu veux qu'elles marchent sans réseau.      */
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './logo.png',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      // addAll échoue si un fichier manque : on ajoute un par un, sans bloquer.
      .then(c => Promise.all(ASSETS.map(u => c.add(u).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k.startsWith('lp-deutsch-') && k !== CACHE)
          .map(k => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then(hit => hit || fetch(e.request).then(resp => {
      const copy = resp.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
      return resp;
    }).catch(() => caches.match('./index.html')))
  );
});
