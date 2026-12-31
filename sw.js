// Service worker 507 : VERSION = version affichée (APP_V), outils/version.py met le même numéro partout
// V24.5 l'appli s'ouvre toujours avec la version complète gardée sur l'appareil, sans attendre le réseau ; la nouvelle version se prépare derrière.
const VERSION = '24.88';
const CACHE = 'intermittence-v' + VERSION;
// captures de la notice (notice/) : jamais chargées d'avance, gardées d'une version à l'autre une fois vues ; +1 quand une capture change
const CAPTURES = '507-notice-21';
const POLICES = '507-polices'; // polices de Google : gardées d'une version à l'autre
// fichiers de l'appli, dans l'ordre de index.html (liste recopiée par outils/version.py)
const FICHIERS = [
  'js/theme.js',
  'css/app.css',
  'js/garde.js',
  'js/moteur/base.js',
  'js/moteur/activites.js',
  'js/moteur/heures.js',
  'js/moteur/micro-entreprise.js',
  'js/moteur/brut-net.js',
  'js/moteur/mois.js',
  'js/moteur/arrets.js',
  'js/moteur/droits.js',
  'js/moteur/virements.js',
  'js/moteur/versements.js',
  'js/donnees/stockage.js',
  'js/donnees/synchro.js',
  'js/donnees/import-orlaim.js',
  'js/ui/base.js',
  'js/ui/animations.js',
  'js/ui/couches.js',
  'js/ui/retour.js',
  'js/ui/clavier.js',
  'js/ui/aide-onglets.js',
  'js/ecrans/accueil.js',
  'js/ecrans/agenda.js',
  'js/ecrans/recherche.js',
  'js/ecrans/fiche.js',
  'js/ecrans/arret.js',
  'js/ecrans/brouillon.js',
  'js/ecrans/recap-pdf.js',
  'js/ecrans/revenus.js',
  'js/ecrans/admin.js',
  'js/ecrans/impots.js',
  'js/ecrans/versements.js',
  'js/ecrans/reglages.js',
  'js/ecrans/effacer.js',
  'js/ecrans/siret.js',
  'js/ecrans/declarer.js',
  'js/ecrans/chargement.js',
  'js/ecrans/import-pdf.js',
  'js/ecrans/bulletins.js',
  'js/ecrans/import-unique.js',
  'js/ui/evenements.js',
  'js/donnees/compte.js',
  'js/donnees/drive.js',
  'js/donnees/secours.js',
  'js/donnees/agenda-google.js',
  'js/donnees/documents.js',
  'js/ecrans/visionneuse.js',
  'js/donnees/demo.js',
  'js/ui/demarrage.js',
  'js/ui/avis-ft.js',
  'js/ui/visites.js',
  'js/ui/aide.js',
  'js/ui/notice.js',
  'js/ui/videos.js',
  'js/ui/faq.js',
  'js/lancement.js',
];
const CORE = ['./index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './minima.json', './notice.html', ...FICHIERS.map(f => './' + f + '?v=' + VERSION)];

// nouvelle version : gardée seulement si TOUS ses fichiers sont arrivés, et s'ils sont bien de cette version (juste après une mise en ligne, le site peut encore donner l'ancienne page).
// Sinon rien n'est installé : l'ancienne version reste entière, le navigateur réessaie à l'ouverture suivante.
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(prepare()); });
async function prepare() {
  const c = await caches.open(CACHE), txt = async u => (await c.match(u)).text();
  try {
    await c.addAll(CORE.map(u => new Request(u, {cache: 'no-cache'})));
    if (!(await txt('./index.html')).includes('base.js?v=' + VERSION + '"') || !(await txt('./js/moteur/base.js?v=' + VERSION)).includes("APP_V = '" + VERSION + "'")) throw new Error('version incomplète');
  } catch (er) { await caches.delete(CACHE); throw er; }
}
// l'ancienne version n'est effacée qu'ici, une fois la nouvelle complète ; les pages ouvertes sont prévenues (majInit, js/ui/demarrage.js)
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if ((k.startsWith('intermittence-') && k !== CACHE) || (k.startsWith('507-notice-') && k !== CAPTURES)) await caches.delete(k);
  await self.clients.claim();
  for (const p of await self.clients.matchAll({type: 'window'})) p.postMessage({version: VERSION});
})()));

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url), base = new URL(self.registration.scope).pathname, v = url.searchParams.get('v');
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) return e.respondWith(garde(e, POLICES, req, true));
  if (url.origin !== location.origin) return;
  if (url.pathname.startsWith(base + 'notice/')) return e.respondWith(garde(e, CAPTURES, req, true));
  if (url.pathname === base || url.pathname === base + 'index.html') return e.respondWith(garde(e, CACHE, './index.html', false));
  if (v) return e.respondWith(garde(e, CACHE, req, v === VERSION)); // un fichier numéroté ne change jamais
  e.respondWith(reseau(e, req));
});
// la copie de l'appareil, sinon le réseau ; poser : la garder pour la prochaine fois
async function garde(e, cache, cle, poser) {
  const c = await caches.open(cache), r = await c.match(cle); if (r) return r;
  const res = await fetch(e.request);
  if (poser && (res.ok || res.type === 'opaque')) { const cp = res.clone(); e.waitUntil(c.put(cle, cp).catch(() => {})); }
  return res;
}
// le reste (montants officiels, notice…) : le réseau d'abord ; en cas d'échec ou au bout de 2 s, la copie de l'appareil
function reseau(e, req) {
  const net = fetch(req);
  e.waitUntil(net.then(res => { if (!res.ok) return; const cp = res.clone(); return caches.open(CACHE).then(c => c.put(req, cp)); }).catch(() => {}));
  return caches.open(CACHE).then(c => c.match(req)).then(r => !r ? net : Promise.race([net.then(res => res.ok ? res : r, () => r), new Promise(ok => setTimeout(ok, 2000, r))]));
}
