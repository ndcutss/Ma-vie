// Service worker : l'app s'ouvre et fonctionne entièrement hors ligne.
// Tout est mis en cache à l'installation. Ensuite l'app s'ouvre tout de suite
// depuis le cache (même avec un réseau faible), et les fichiers se mettent à
// jour en arrière-plan quand le réseau est là : la nouvelle version s'affiche
// à l'ouverture suivante.
// ⚠ Changer VERSION à chaque mise en ligne pour que tout soit rechargé d'un coup.
const VERSION = 'mavie-v4';
const FILES = [
  './', './index.html', './manifest.webmanifest',
  './css/base.css', './css/sections.css', './css/app.css',
  './js/app.js', './js/sync.js', './js/lock.js', './js/store.js', './js/ui.js', './js/prayertimes.js',
  './js/data/surahs.js', './js/data/names99.js', './js/data/langs.js',
  ...['aujourdhui', 'religion', 'ecole', 'langues', 'sport', 'planning', 'finances', 'sante', 'business', 'maison', 'objectifs', 'journal'].map(s => `./js/sections/${s}.js`),
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-512-maskable.png', './icons/apple-touch-icon.png',
];

// Installation : tout ou rien. Si un fichier manque, l'ancienne version
// (complète) reste en place au lieu d'un cache à trous.
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(VERSION)
      .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

function refresh(req, key) {
  // Une requête de navigation ne peut pas être recopiée avec d'autres options : on redemande la page.
  const src = req.mode === 'navigate' ? './index.html' : req;
  return fetch(src, { cache: 'no-cache' }).then(r => {
    if (r && r.ok && r.type === 'basic') { const copy = r.clone(); caches.open(VERSION).then(c => c.put(key, copy)); }
    return r;
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  const u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin) return; // GitHub (synchro) : jamais mis en cache
  // Ouverture de l'app (avec ou sans #onglet, ?source…) : toujours la page d'accueil en cache.
  const key = req.mode === 'navigate' ? './index.html' : req;
  e.respondWith(
    caches.match(key, { ignoreSearch: true }).then(hit => {
      const net = refresh(req, key);
      if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
      return net.catch(() => caches.match('./index.html'));
    })
  );
});
