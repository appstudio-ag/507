// Service worker 507 — VERSION = version affichée (APP_V) : outils/version.py met le même numéro partout
const VERSION = '22.14';
const CACHE = 'intermittence-v' + VERSION;
// fichiers de l'appli, dans l'ordre de index.html (liste recopiée par outils/version.py)
const FICHIERS = [
  'css/app.css',
  'js/garde.js',
  'js/moteur/base.js',
  'js/moteur/activites.js',
  'js/moteur/heures.js',
  'js/moteur/micro-entreprise.js',
  'js/moteur/brut-net.js',
  'js/moteur/mois.js',
  'js/moteur/droits.js',
  'js/moteur/virements.js',
  'js/donnees/stockage.js',
  'js/donnees/synchro.js',
  'js/donnees/import-orlaim.js',
  'js/ui/base.js',
  'js/ui/animations.js',
  'js/ui/couches.js',
  'js/ui/aide-onglets.js',
  'js/ecrans/accueil.js',
  'js/ecrans/agenda.js',
  'js/ecrans/fiche.js',
  'js/ecrans/revenus.js',
  'js/ecrans/admin.js',
  'js/ecrans/impots.js',
  'js/ecrans/reglages.js',
  'js/ecrans/declarer.js',
  'js/ecrans/import-pdf.js',
  'js/ecrans/bulletins.js',
  'js/ui/evenements.js',
  'js/donnees/drive.js',
  'js/ecrans/visionneuse.js',
  'js/donnees/demo.js',
  'js/ui/demarrage.js',
  'js/ui/visites.js',
  'js/ui/aide.js',
  'js/lancement.js',
];
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './minima.json', ...FICHIERS.map(f => './' + f + '?v=' + VERSION)];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).catch(() => {})); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('intermittence-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const cacheFirst = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (cacheFirst) {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); return res; })));
    return;
  }
  if (url.origin !== location.origin) return;
  // fichiers du site : réseau d'abord, cache si hors ligne, repli sur index.html
  e.respondWith(fetch(req).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return res; })
    .catch(() => caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : undefined))));
});
