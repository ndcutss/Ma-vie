// Service worker : l'app fonctionne hors-ligne (cache de toute l'interface).
const VERSION = 'mavie-v3';
const FILES = [
  './', './index.html', './manifest.webmanifest',
  './css/base.css', './css/sections.css', './css/app.css',
  './js/app.js', './js/sync.js', './js/lock.js', './js/store.js', './js/ui.js', './js/prayertimes.js',
  './js/data/surahs.js', './js/data/names99.js', './js/data/langs.js',
  ...['aujourdhui', 'religion', 'ecole', 'langues', 'sport', 'planning', 'finances', 'sante', 'business', 'maison', 'objectifs', 'journal'].map(s => `./js/sections/${s}.js`),
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(FILES.map(f => c.add(f).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Réseau d'abord (pour recevoir les mises à jour), cache si hors-ligne.
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});
