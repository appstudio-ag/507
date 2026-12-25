// 507 · lecteur de PDF, chargé seulement quand on importe un document.
// Le PDF est lu sur l'appareil : rien n'est envoyé, rien n'est gardé. Seuls les champs utiles
// (employeur, dates, heures, brut…) sont rendus à l'appli ; nom, identifiant et adresse ne sortent jamais d'ici.
//
// Sécurité :
// - PDF.js (Mozilla) analyse le fichier dans un processus séparé (Web Worker) qui n'a accès ni à la page,
//   ni aux données de l'appli, ni au jeton Google ;
// - ce processus est créé à partir d'un blob : il hérite des règles de sécurité (CSP) de l'appli, et on lui retire
//   l'accès au réseau avant de charger PDF.js ; il est arrêté juste après la lecture ;
// - lecture : texte seulement, pas de polices, pas de scripts ni de formulaires du PDF ;
// - visionneuse (rendre) : les pages sont dessinées en images dans un autre processus isolé, lui aussi sans réseau (rendu.js) ;
//   l'appli ne reçoit que des images, gardées en mémoire tant que la fiche est ouverte, jamais enregistrées ni envoyées ;
// - limites : 10 Mo, 20 pages, 20 secondes.
//
// Ajouter un type de document : écrire formats/<nom>.js (exporter reconnait(texte) et extrait(lignes, pos) ; extraitTous(lignes, pos)
// en plus si un PDF peut en contenir plusieurs), puis l'ajouter à FORMATS ci-dessous (du plus précis au plus général).
// pos : les mêmes lignes avec la position de chaque morceau de texte ({p: page, W: largeur, y, s, it: [{x, w, h, s, n, d}]} ;
// n : longueur du texte avec ses blancs de début et de fin, d : blancs du début, que w compte aussi), pour lire les tableaux en colonnes.

const V = new URL(import.meta.url).search; // ?v=… : même version que l'appli, pour ne jamais mélanger deux versions
const FORMATS = ['france-travail', 'notification', 'audiens', 'bulletin'];
export const LIMITES = {octets: 10 * 1024 * 1024, pages: 20, ms: 20000, msOcr: 120000, pagesOcr: 6};

// V22.21 images (captures, photos) et PDF scannés : lus par OCR (ocr.js), sur l'appareil. Le résultat est gardé pour la visionneuse
// tant que le fichier est en mémoire (pas de deuxième lecture), puis oublié avec lui.
const IMG = /^image\/(png|jpe?g|webp)$/i;
export const estImage = f => !!f && (IMG.test(f.type || '') || (!f.type && /\.(png|jpe?g|webp)$/i.test(f.name || '')));
const OCR = new WeakMap(); // fichier (ou liste de captures) → {lignes, pos, items}
async function parOcr(file, images, suivi, essai) {
  if (!essai && OCR.has(file)) return OCR.get(file);
  const m = await charge('./ocr.js');
  const r = m.lignesOcr(await Promise.race([m.reconnaitre(images, suivi, essai), delai(LIMITES.msOcr)]));
  if (!essai) OCR.set(file, r);
  return r;
}
// V22.27 l'OCR se trompe d'une lecture à l'autre (petits tableaux, texte gris clair) : si des montants du bulletin manquent,
// deuxième lecture avec un seuil plus clair ; elle ne fait que compléter les champs vides, et ses mots servent aussi à surligner
const CLES = ['emp', 'du', 'au', 'heures', 'brut', 'netai', 'netimp', 'netpaye', 'pas', 'paiement', 'hsex', 'depass', 'depMot'];
const LBL = {emp: 'employeur', du: 'dates', heures: 'heures', brut: 'brut', netai: 'net avant impôt', netimp: 'net imposable', netpaye: 'net payé'};
async function ocrLire(file, images, choisi, suivi) {
  const r = await parOcr(file, images, suivi);
  const res = await formats(r.lignes, r.pos, choisi, true);
  const d = res.ok && res.docs.length === 1 && res.doc.type === 'bulletin' ? res.doc : null;
  // V22.34 attestation Congés Spectacles lue par OCR : même deuxième lecture si un montant manque
  const c = res.ok && res.docs.length === 1 && res.doc.type === 'cs' ? res.doc : null;
  if (c && !r.deux && ['brut', 'net', 'netap'].some(k => c[k] == null)) {
    try {
      const r2 = await parOcr(file, images, f => suivi(f), {clair: 225});
      r.deux = true; r.items = r.items.map((it, i) => it.concat(r2.items[i] || []));
      const x = await formats(r2.lignes, r2.pos, 'audiens', true), c2 = x.ok && x.docs.length === 1 && x.doc.type === 'cs' ? x.doc : null;
      if (c2) { for (const k of ['d', 'brut', 'net', 'netap', 'nimp']) if (c[k] == null && c2[k] != null) c[k] = c2[k];
        if (c.brut != null && c.net != null && c.brut <= c.net) c.net = null; if (c.net != null && c.netap != null && c.netap > c.net + .01) c.netap = null;
        c.manque = ['d', 'brut', 'net', 'netap'].filter(k => c[k] == null); }
    } catch (e) {}
    return res;
  }
  if (!d || !(['brut', 'netai', 'netimp', 'netpaye', 'heures'].some(k => d[k] == null) || (d.depass != null && d.hsex == null)) || r.deux) return res; // V22.30 heures sup. sans leur montant exonéré : relire aussi
  try {
    const r2 = await parOcr(file, images, f => suivi(f), {clair: 225});
    r.deux = true; r.items = r.items.map((it, i) => it.concat(r2.items[i] || []));
    const x = await formats(r2.lignes, r2.pos, 'bulletin', true), d2 = x.ok && x.docs.length === 1 && x.doc.type === 'bulletin' ? x.doc : null;
    if (d2) {
      for (const k of CLES) if ((d[k] == null || d[k] === '') && d2[k] != null && d2[k] !== '') { d[k] = d2[k]; if (k === 'du') { d.days = d2.days; d.jours = d2.jours; d.hJour = d2.hJour; } }
      if (d.brut != null && d.netai != null && d.brut <= d.netai) d.brut = null; // les deux lectures se contredisent
      // V22.41 montants des deux lectures vérifiés entre eux ; un montant hésitant lu pareil la deuxième fois n'est plus à vérifier
      const T = r.lignes.concat(r2.lignes);
      (await charge('./formats/bulletin.js')).coherence(d, T);
      if (d.emp && d2.emp && d.emp !== d2.emp) { const n = e => T.filter(l => l.toLowerCase().includes(e.toLowerCase())).length; if (n(d2.emp) > n(d.emp)) d.emp = d2.emp; } // employeur lu différemment : celui qui revient le plus souvent
      d.doute = (d.doute || []).filter(l => { const k = Object.keys(LBL).find(x => LBL[x] === l), v = d2[k]; return !(v != null && Math.abs(v - d[k]) < .005 && !(d2.doute || []).includes(l)); });
      d.manque = Object.keys(LBL).filter(k => d[k] == null || d[k] === '').map(k => LBL[k]);
    }
  } catch (e) {} // la première lecture reste
  return res;
}
// V22.27 plusieurs captures d'un même bulletin (une par page) : une liste de fichiers, lus comme les pages d'un seul document
export const estLot = f => Array.isArray(f) && f.length > 0 && f.every(estImage);

const url = p => new URL(p + V, import.meta.url).href;
// V24.5 module chargé à la demande : au plus 20 s, sinon la première lecture attendait sans fin sur un réseau très faible
const charge = p => Promise.race([import(url(p)), delai(LIMITES.ms)]).catch(() => { throw Object.assign(new Error('module'), {code: 'module'}); });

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

// V24.24 montant écrit en deux morceaux (« 1 » puis « 412.50 ») : certains logiciels de paie écrivent le blanc des milliers à part (autre police,
// blanc très fin). Morceaux réunis, à la place du premier : la visionneuse retrouve le montant, et un tableau n'en lit plus seulement la fin
// (412,50 pour 1 412,50). Même règle pour les captures : milliers, ocr.js. its : [{s, x, y, w, h}] ; W, H : taille de la page si les places sont en fractions.
function milliers(its, W = 1, H = 1) {
  const bouts = its.filter(b => /^\d{3}(?:\s\d{3})*(?:[.,]\d+)?-?(?:\s?€)?$/.test(b.s.trim())), suite = new Map(), pris = new Set();
  if (bouts.length) for (const a of its) {
    if (!/^-?\s?\d{1,3}(?:\s\d{3})*$/.test(a.s.trim())) continue;
    const h = a.h * H, n = a.s.length * h, l = a.w * W, fin = a.x * W + (l > n * .3 && l < n * .8 ? l : n * .5); // largeur fausse dans la police : celle d'un chiffre courant
    const b = bouts.find(b => !pris.has(b) && b.x > a.x && Math.abs(b.y - a.y) * H < h * .3 && b.x * W - fin > -h * .2 && b.x * W - fin < h * .6); // 0,6 : l'écart que PDF.js accepte entre deux mots
    if (b) { suite.set(a, b); pris.add(b); }
  }
  return !pris.size ? its : its.filter(a => !pris.has(a)).map(a => { let m = a; for (let b = suite.get(a); b; b = suite.get(b)) m = {...m, s: m.s.trimEnd() + ' ' + b.s.trimStart(), w: b.x + b.w - m.x}; return m; });
}

// texte du PDF, ligne par ligne, dans l'ordre de lecture (haut → bas, gauche → droite)
async function lignesDe(doc) {
  const out = [], pos = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const W = page.getViewport({scale: 1}).width;
    const tc = await page.getTextContent();
    const its = milliers(tc.items.filter(it => typeof it.str === 'string' && it.str.trim()).map(it => ({s: it.str, x: it.transform[4], y: it.transform[5], w: it.width || 0, h: Math.abs(it.transform[3]) || it.height || 10})));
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
      if (s) { out.push(s); pos.push({p, W, y: l.y, s, it: l.it.map(it => { const r = it.s.replace(/[   ]/g, ' '); return {x: it.x, w: it.w, h: it.h, s: r.trim(), n: r.length, d: r.length - r.trimStart().length}; }).filter(it => it.s)}); }
    }
    page.cleanup();
  }
  return {lignes: out, pos};
}

const delai = ms => new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error('délai'), {code: 'delai'})), ms));

// lire(fichier[, format attendu, suivi]) → {ok: true, doc, docs, ocr} (docs : tous les documents du PDF, doc le premier ; ocr : texte lu sur une image)
// ou {ok: false, err: 'taille' | 'pages' | 'mdp' | 'illisible' | 'vide' | 'inconnu' | 'delai' | 'module'}
// suivi(étape, fraction) : 'ocr' pendant la lecture d'une image (peut prendre plusieurs secondes)
export async function lire(file, choisi, suivi = () => {}) { // choisi : format attendu (bouton d'import d'Admin), essayé en premier avec une reconnaissance plus large
  if (estLot(file)) {
    if (file.length > LIMITES.pagesOcr) return {ok: false, err: 'pages'};
    if (file.some(f => f.size > LIMITES.octets)) return {ok: false, err: 'taille'};
    suivi('ocr', 0);
    try { return await ocrLire(file, file, choisi, f => suivi('ocr', f)); }
    catch (e) { return {ok: false, err: e && e.code === 'module' ? 'module' : e && e.code === 'delai' ? 'delai' : 'illisible'}; }
  }
  if (!file || file.size > LIMITES.octets) return {ok: false, err: 'taille'};
  if (estImage(file)) {
    suivi('ocr', 0);
    try { return await ocrLire(file, [file], choisi, f => suivi('ocr', f)); }
    catch (e) { return {ok: false, err: e && e.code === 'module' ? 'module' : e && e.code === 'delai' ? 'delai' : 'illisible'}; }
  }
  const data = new Uint8Array(await file.arrayBuffer());
  if (String.fromCharCode(...data.subarray(0, 1024)).indexOf('%PDF-') < 0) return {ok: false, err: 'illisible'};
  let pdfjs;
  try { pdfjs = await charge('./lib/pdf.min.mjs'); } catch (e) { return {ok: false, err: 'module'}; } // hors ligne à la première lecture, ou navigateur trop ancien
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
  if (lignes.join('').replace(/\s/g, '').length < 40) { // PDF scanné (pages en image, au plus quelques mots) : lu par OCR
    suivi('ocr', 0);
    try {
      let r = OCR.get(file);
      if (!r) {
        const rp = await rendre(file, 2400, false);
        if (!rp || !rp.ok) return {ok: false, err: rp && rp.err || 'illisible'};
        if (rp.pages.length > LIMITES.pagesOcr) return {ok: false, err: 'pages'};
        return await ocrLire(file, rp.pages.map(pg => pg.img), choisi, f => suivi('ocr', f));
      }
      return formats(r.lignes, r.pos, choisi, true);
    } catch (e) { return {ok: false, err: e && e.code === 'module' ? 'module' : e && e.code === 'delai' ? 'delai' : e && e.code === 'pages' ? 'pages' : 'vide'}; }
  }
  return formats(lignes, pos, choisi, false);
}
async function formats(lignes, pos, choisi, ocr) {
  if (!lignes.length) return {ok: false, err: 'vide'};
  const texte = lignes.join('\n');
  for (const nom of choisi ? [choisi, ...FORMATS.filter(x => x !== choisi)] : FORMATS) {
    let f; try { f = await charge('./formats/' + nom + '.js'); } catch (e) { return {ok: false, err: 'module'}; }
    if (!(nom === choisi && f.reconnaitLarge ? f.reconnaitLarge(texte) : f.reconnait(texte))) continue;
    const docs = f.extraitTous ? f.extraitTous(lignes, pos) : [f.extrait(lignes, pos)].filter(Boolean);
    if (docs.length) return {ok: true, doc: docs[0], docs, ocr};
  }
  return {ok: false, err: 'inconnu'};
}

// V21 visionneuse : rendre(fichier, largeur) → {ok: true, pages: [{img (Blob JPEG), w, h, items: [{s, x, y, w, h}] (place des textes, en fractions de la page)}]}
// Dessin des pages dans un processus isolé et sans réseau (rendu.js), arrêté après le rendu. Mêmes limites que la lecture.
// V22.21 image ou PDF scanné déjà lu par OCR : la place des mots vient de l'OCR (ocr : false pour le seul dessin des pages)
export async function rendre(file, largeur = 1100, ocr = true) {
  if (estLot(file)) { // une page par capture
    const lu = ocr && OCR.get(file), pages = [];
    for (const [i, f] of file.entries()) {
      try { const bm = await createImageBitmap(f), w = bm.width, h = bm.height; bm.close(); pages.push({img: f, w, h, items: lu ? lu.items[i] || [] : []}); }
      catch (e) { return {ok: false, err: 'illisible'}; }
    }
    return {ok: true, pages};
  }
  if (!file || file.size > LIMITES.octets) return {ok: false, err: 'taille'};
  const lu = ocr && OCR.get(file);
  if (estImage(file)) {
    try { const bm = await createImageBitmap(file), w = bm.width, h = bm.height; bm.close(); return {ok: true, pages: [{img: file, w, h, items: lu ? lu.items[0] || [] : []}]}; }
    catch (e) { return {ok: false, err: 'illisible'}; }
  }
  if (lu) { const r = await rendre(file, largeur, false); if (r && r.ok) r.pages.forEach((pg, i) => { pg.items = lu.items[i] || []; }); return r; }
  const data = new Uint8Array(await file.arrayBuffer());
  const src = 'for (const k of ["fetch", "XMLHttpRequest", "WebSocket", "EventSource", "importScripts", "SharedWorker"]) { try { self[k] = undefined; } catch (e) {} }\n' +
    'import(' + JSON.stringify(url('./rendu.js')) + ').then(() => postMessage({pret: true}));';
  const b = URL.createObjectURL(new Blob([src], {type: 'text/javascript'}));
  let w; try { w = new Worker(b, {type: 'module', name: 'rendu-pdf'}); } catch (e) { return {ok: false, err: 'module'}; } finally { setTimeout(() => URL.revokeObjectURL(b), 30000); }
  try {
    const r = await Promise.race([new Promise(res => {
      w.onmessage = e => { if (e.data && e.data.pret) { w.postMessage({data, pages: LIMITES.pages, largeur}, [data.buffer]); return; } res(e.data); };
      w.onerror = () => res({ok: false, err: 'illisible'});
    }), delai(LIMITES.ms).catch(e => ({ok: false, err: e.code || 'delai'}))]);
    if (r && r.ok) for (const pg of r.pages) pg.items = milliers(pg.items, pg.w, pg.h);
    return r;
  } finally { w.terminate(); }
}
