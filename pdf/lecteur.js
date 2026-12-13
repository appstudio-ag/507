// 507 · lecteur de PDF, chargé seulement quand on importe un document.
// Le PDF est lu sur l'appareil : rien n'est envoyé, rien n'est gardé. Seuls les champs utiles
// (employeur, dates, heures, brut…) sont rendus à l'appli ; nom, identifiant et adresse ne sortent jamais d'ici.
//
// Sécurité :
// - PDF.js (Mozilla) analyse le fichier dans un processus séparé (Web Worker) qui n'a accès ni à la page,
//   ni aux données de l'appli, ni au jeton Google ;
// - ce processus est créé à partir d'un blob : il hérite des règles de sécurité (CSP) de l'appli, et on lui retire
//   l'accès au réseau avant de charger PDF.js ; il est arrêté juste après la lecture ;
// - texte seulement : pas d'affichage, pas de polices, pas de scripts ni de formulaires du PDF ;
// - limites : 10 Mo, 20 pages, 20 secondes.
//
// Ajouter un type de document : écrire formats/<nom>.js (exporter reconnait(texte) et extrait(lignes, pos)),
// puis l'ajouter à FORMATS ci-dessous (du plus précis au plus général).
// pos : les mêmes lignes avec la position de chaque morceau de texte ({p: page, W: largeur, y, s, it: [{x, w, h, s}]}),
// pour lire les tableaux en colonnes.

const V = new URL(import.meta.url).search; // ?v=… : même version que l'appli, pour ne jamais mélanger deux versions
const FORMATS = ['france-travail', 'bulletin'];
export const LIMITES = {octets: 10 * 1024 * 1024, pages: 20, ms: 20000};

const url = p => new URL(p + V, import.meta.url).href;

// processus de lecture isolé, sans accès au réseau
function workerIsole() {
  const src = 'for (const k of ["fetch", "XMLHttpRequest", "WebSocket", "EventSource", "importScripts", "Worker", "SharedWorker"]) { try { self[k] = undefined; } catch (e) {} }\n' +
    'import(' + JSON.stringify(url('./lib/pdf.worker.min.mjs')) + ');';
  const b = URL.createObjectURL(new Blob([src], {type: 'text/javascript'}));
  try { return new Worker(b, {type: 'module', name: 'lecture-pdf'}); } finally { setTimeout(() => URL.revokeObjectURL(b), 30000); }
}
// PDF.js est chargé après coup dans le processus : on attend qu'il soit prêt avant de lui confier le fichier
const pret = w => new Promise((res, rej) => {
  const on = e => { if (e.data && e.data.action === 'ready') { w.removeEventListener('message', on); res(); } };
  w.addEventListener('message', on); w.addEventListener('error', () => rej(Object.assign(new Error('worker'), {code: 'illisible'})), {once: true});
});

// texte du PDF, ligne par ligne, dans l'ordre de lecture (haut → bas, gauche → droite)
async function lignesDe(doc) {
  const out = [], pos = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const W = page.getViewport({scale: 1}).width;
    const tc = await page.getTextContent();
    const its = tc.items.filter(it => typeof it.str === 'string' && it.str.trim()).map(it => ({s: it.str, x: it.transform[4], y: it.transform[5], w: it.width || 0, h: Math.abs(it.transform[3]) || it.height || 10}));
    its.sort((a, b) => b.y - a.y || a.x - b.x);
    const L = [];
    for (const it of its) {
      const l = L.length ? L[L.length - 1] : null;
      if (l && Math.abs(l.y - it.y) <= Math.max(2, it.h * .3)) l.it.push(it); else L.push({y: it.y, it: [it]});
    }
    for (const l of L) {
      l.it.sort((a, b) => a.x - b.x);
      let s = '', fin = null;
      for (const it of l.it) { if (fin != null && it.x - fin > it.h * .15 && !/\s$/.test(s) && !/^\s/.test(it.s)) s += ' '; s += it.s; fin = it.x + it.w; }
      s = s.replace(/[   ]/g, ' ').replace(/\s+/g, ' ').trim();
      if (s) { out.push(s); pos.push({p, W, y: l.y, s, it: l.it.map(it => ({x: it.x, w: it.w, h: it.h, s: it.s.replace(/[   ]/g, ' ').trim()})).filter(it => it.s)}); }
    }
    page.cleanup();
  }
  return {lignes: out, pos};
}

// diagnostic anonyme, pour comprendre un document mal lu sans le voir : la place de chaque morceau de texte,
// avec seulement les mots courants d'un bulletin ou d'un justificatif, les montants et les dates.
// Tout le reste (noms, adresses, numéros, codes) est remplacé par ▪.
const MOTS = new Set(('a au aux avant apres annee annuel annuelle avantage avantages abattement accident accidents accord allegement allegements apec ' +
  'assurance autre autres base banque brut brute bruts bulletin cadre categorie chomage classification code coefficient coll collective complementaire ' +
  'compl conges contrat contrats contribution contributions conv convention cotis cotisation cotisations cout csg crds cumul cumuls d date dates de ' +
  'deces deductible deduire defiscalisees deplafonnee depassement des designation dimanche discontinus dont du due dues duree effectue elements element ' +
  'emploi employeur en entree et euros evolution exoneration exonerations exonerees exoneres famille ferie fin fiscal fiscale forfait frais gain gains ' +
  'global h hc heure heures horaire hs imposable imposables impot impots incapacite indemnite information informations intermittent intermittents ' +
  'interet intitule invalidite jour journee journees journalieres jours l la le les libelle liee limitation maj majoration majorations maladie ' +
  'maternite mensuel mode montant montants mois msa n naf net nets niveau no nombre non nuit objet ou paie paiement par part patronale patronales ' +
  'pas paye payee payees payer payes periode personnalise personnalisee plafond plafonnee plages pour position prelevement preleve prevues prime ' +
  'primes production professionnelles professionnel quantite rappel regle reglement remuneration repas retenue retenues retraite revenu revenus ' +
  'salaire salaires salarie salariale salariales salarial salariee secu securite situation social sociale sociales sortie soumise source spectacle ' +
  'spectacles statut statutaires suppression sur supp suppl sup supplementaires taux technicien total totaux tranche travail travaille travailles ' +
  'travaillees trav unitaire un une valeur verse virement vos votre').split(' '));
const SANS = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function anonyme(t) {
  return t.split(/\s+/).filter(Boolean).map(w => {
    if (/^-?\d+(?:[.,]\d+)?-?%?$/.test(w) && (/[.,]/.test(w) || w.replace(/\D/g, '').length <= 3 || /^(19|20)\d\d$/.test(w))) return w; // montant, petit nombre, année
    if (/^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(w)) return w; // date
    const m = w.match(/^([^\p{L}\d]*)([\p{L}'’.\/]+?)([^\p{L}\d]*)$/u);
    if (m && m[2].split(/['’.\/]/).every(x => !x || MOTS.has(SANS(x)))) return w;
    if (/^[^\p{L}\d]+$/u.test(w)) return w; // ponctuation seule
    return '▪';
  }).join(' ').replace(/(▪ ?)+/g, '▪ ').trim();
}
export const diagnostic = pos => pos.map(l => 'p' + l.p + ' ' + Math.round(l.y) + ' | ' + l.it.map(it => Math.round(it.x) + ':' + anonyme(it.s)).join(' | ')).join('\n');

const delai = ms => new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error('délai'), {code: 'delai'})), ms));

// lire(fichier) → {ok: true, doc} ou {ok: false, err: 'taille' | 'pages' | 'mdp' | 'illisible' | 'vide' | 'inconnu' | 'delai' | 'module'}
export async function lire(file) {
  if (!file || file.size > LIMITES.octets) return {ok: false, err: 'taille'};
  const data = new Uint8Array(await file.arrayBuffer());
  if (String.fromCharCode(...data.subarray(0, 1024)).indexOf('%PDF-') < 0) return {ok: false, err: 'illisible'};
  let pdfjs;
  try { pdfjs = await import(url('./lib/pdf.min.mjs')); } catch (e) { return {ok: false, err: 'module'}; } // hors ligne à la première lecture, ou navigateur trop ancien
  const w = workerIsole();
  try { await Promise.race([pret(w), delai(LIMITES.ms)]); } catch (e) { w.terminate(); return {ok: false, err: e.code || 'illisible'}; }
  const worker = new pdfjs.PDFWorker({port: w, verbosity: 0});
  const task = pdfjs.getDocument({data, worker, verbosity: 0, disableFontFace: true, useSystemFonts: false, enableXfa: false, disableAutoFetch: true, disableStream: true, useWorkerFetch: false, stopAtErrors: false});
  let mdp = false, lignes, pos;
  task.onPassword = () => { mdp = true; task.destroy(); }; // PDF protégé : pas pris en charge pour l'instant
  try {
    lignes = await Promise.race([(async () => {
      const doc = await task.promise;
      if (doc.numPages > LIMITES.pages) throw Object.assign(new Error('pages'), {code: 'pages'});
      return lignesDe(doc);
    })(), delai(LIMITES.ms)]).then(r => { pos = r.pos; return r.lignes; });
  } catch (e) {
    return {ok: false, err: mdp || (e && e.name === 'PasswordException') ? 'mdp' : e && e.code ? e.code : 'illisible'};
  } finally {
    try { await task.destroy(); } catch (e) {}
    try { worker.destroy(); } catch (e) {}
    w.terminate();
  }
  if (!lignes.length) return {ok: false, err: 'vide'}; // PDF scanné (image) : pas de texte à lire
  const texte = lignes.join('\n');
  const diag = () => diagnostic(pos); // calculé seulement si on le demande
  for (const nom of FORMATS) {
    const f = await import(url('./formats/' + nom + '.js'));
    if (!f.reconnait(texte)) continue;
    const doc = f.extrait(lignes, pos);
    if (doc) return {ok: true, doc, diag};
  }
  return {ok: false, err: 'inconnu', diag};
}
