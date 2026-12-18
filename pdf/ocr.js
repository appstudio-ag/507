// 507 · lecture des images (captures, photos, PDF scannés) par reconnaissance de caractères (OCR), V22.21.
// Moteur : Tesseract.js (Apache 2.0, lib/ocr/), langue française, tout se passe sur l'appareil.
//
// Sécurité, comme le reste du lecteur :
// - l'OCR tourne dans un processus séparé (Web Worker) sans accès à la page ni aux données de l'appli ;
// - avant de charger le moteur, ce processus perd l'accès au réseau : il ne peut lire que ses propres fichiers (lib/ocr/) ;
// - l'image n'est ni envoyée ni gardée ; le processus est arrêté après la lecture.
// Le moteur pèse environ 4,6 Mo (téléchargé une seule fois, à la première lecture d'une image, puis gardé pour le hors ligne).
//
// lignesOcr(pages) range les mots lus en lignes, au même format que le texte d'un PDF (lecteur.js, lignesDe) :
// les lecteurs de documents (formats/) et les cadres de la visionneuse s'en servent sans savoir que le texte vient d'une image.

const V = new URL(import.meta.url).search;
const url = p => new URL(p + V, import.meta.url).href;
const BASE = new URL('./lib/ocr/', import.meta.url).href;

// ---------- mots → lignes ----------
// pages : [{W, H, mots: [{s, x0, y0, x1, y1, ly0, ly1, by, c}]}] en pixels (y vers le bas ; ly0, ly1 : haut et bas de la ligne lue ; by : ligne de base sous le mot ; c : confiance 0-100)
// → {lignes, pos, items} ; pos au format de lignesDe (y vers le haut, h = taille du texte) ; items : place des mots en fractions de la page (visionneuse)
const BORD = /^[|\[\]{}()_—–=~‘’'"`.,:;\\/]+|[|\[\]{}_—–=~‘’'"`\\/]+$/g; // traits de tableau lus comme des lettres
export function lignesOcr(pages) {
  const lignes = [], pos = [], items = [];
  pages.forEach((pg, k) => {
    const p = k + 1, W = pg.W, H = pg.H, its = [], it2 = [];
    // taille du texte d'une ligne lue : hauteur médiane de ses mots (la hauteur de la ligne grandit avec un trait de tableau)
    // et bas commun de ses mots (médiane), pour que les mots d'une même ligne restent ensemble
    // (un mot dont le cadre lu est bien plus haut que les autres a touché une tache ou un trait : sa ligne part de son haut)
    const med = {}, bas = {}, mid = t => t.sort((a, b) => a - b)[t.length >> 1], cle = m => m.ly0 + ':' + m.ly1, gonfle = m => m.y1 - m.y0 > med[cle(m)] * 1.5;
    for (const m of pg.mots) (med[cle(m)] = med[cle(m)] || []).push(m.y1 - m.y0);
    for (const k in med) med[k] = mid(med[k]);
    for (const m of pg.mots) if (!gonfle(m)) (bas[cle(m)] = bas[cle(m)] || []).push(m.by != null ? m.by : m.y1);
    for (const k in bas) bas[k] = mid(bas[k]);
    for (const m of pg.mots) {
      const s = String(m.s || '').replace(BORD, '');
      if (!s || (!/^\p{L}{6,}$/u.test(s) && ((m.c < 35 && !/\d/.test(s)) || m.c < 20))) continue; // bruit : traits, taches (V22.27 : un long mot de lettres reste, même lu sans confiance : « NETAPAYERAVANTIMPOT… »)
      const k = cle(m), h = Math.max(4, med[k]) * 1.15; // V22.27 ≈ taille de la police (comme le texte d'un PDF), pour les écarts entre mots et colonnes
      const b0 = gonfle(m) ? m.y0 + med[k] : m.by != null ? m.by : m.y1, b = bas[k] != null && Math.abs(b0 - bas[k]) < h * .6 ? bas[k] : b0;
      its.push({s, x: m.x0, y: H - b, w: Math.max(1, m.x1 - m.x0), h, m});
    }
    its.sort((a, b) => b.y - a.y || a.x - b.x);
    const L = [];
    for (const it of its) {
      const l = L.length ? L[L.length - 1] : null;
      if (l && Math.abs(l.y - it.y) <= Math.max(2, it.h * .45)) l.it.push(it); else L.push({y: it.y, it: [it]});
    }
    for (const l of L) {
      l.it.sort((a, b) => a.x - b.x);
      l.it = milliers(l.it);
      for (const it of l.it) it2.push({s: it.s, x: it.m.x0 / W, y: it.m.y0 / H, w: (it.m.x1 - it.m.x0) / W, h: (it.m.y1 - it.m.y0) / H});
      const s = l.it.map(it => it.s).join(' ').replace(/\s+/g, ' ').trim();
      if (s) { lignes.push(s); pos.push({p, W, y: l.y, s, it: l.it.map(it => ({x: it.x, w: it.w, h: it.h, s: it.s, n: it.s.length, d: 0}))}); }
    }
    items.push(it2);
  });
  return {lignes, pos, items};
}
// V22.27 montant coupé en deux mots par le blanc des milliers (« 1 » « 412.50 ») ou après la virgule (« 412, » « 50 ») : un seul mot, pour le lire et le surligner en entier
function milliers(its) {
  const out = [];
  for (const it of its) {
    const a = out[out.length - 1];
    if (a && ((/^-?\d{1,3}(?: \d{3})*$/.test(a.s) && /^\d{3}(?:[.,]\d+)?-?$/.test(it.s)) || (/^-?\d[\d ]*[.,]$/.test(a.s) && /^\d{2}$/.test(it.s))) && it.x - (a.x + a.w) < it.h * .8 && Math.abs(it.y - a.y) < it.h * .5) {
      const m = {x0: a.m.x0, x1: it.m.x1, y0: Math.min(a.m.y0, it.m.y0), y1: Math.max(a.m.y1, it.m.y1)};
      out[out.length - 1] = {...a, s: a.s + (/[.,]$/.test(a.s) ? '' : ' ') + it.s, w: it.x + it.w - a.x, m}; // « 412, 50 » → « 412,50 »
    } else if (a && /^-?\d{1,4}$/.test(a.s) && /^\d{2}$/.test(it.s) && it.x - (a.x + a.w) < it.h * .3 && Math.abs(it.y - a.y) < it.h * .5) { // V22.30 virgule effacée (« 201 » « 45 » tout près) : « 201,45 »
      out[out.length - 1] = {...a, s: a.s + ',' + it.s, w: it.x + it.w - a.x, m: {x0: a.m.x0, x1: it.m.x1, y0: Math.min(a.m.y0, it.m.y0), y1: Math.max(a.m.y1, it.m.y1)}};
    } else out.push(it);
  }
  return out;
}

// ---------- image → mots ----------
// préparation : niveaux de gris, et agrandie si elle est petite (capture d'écran) : Tesseract lit mieux un texte d'au moins 20 pixels
export async function prepare(blob, LARGE = 2400, clair = 200) {
  const bmp = await createImageBitmap(blob, {colorSpaceConversion: 'none', premultiplyAlpha: 'none'}), w = bmp.width, h = bmp.height;
  const k = Math.min(3, Math.max(1, LARGE / w)), W = Math.round(w * k), H = Math.round(h * k);
  if (W * H > 40e6) { bmp.close(); throw Object.assign(new Error('taille'), {code: 'taille'}); }
  const c0 = new OffscreenCanvas(w, h), x0 = c0.getContext('2d', {willReadFrequently: true});
  x0.fillStyle = '#fff'; x0.fillRect(0, 0, w, h); x0.drawImage(bmp, 0, 0); bmp.close();
  const d = x0.getImageData(0, 0, w, h).data, N = W * H, g = new Uint8Array(N), sat = new Uint8Array(N);
  // agrandissement bicubique fait ici, couleur par couleur : celui du navigateur (bilinéaire) floute les chiffres et Tesseract en confond (3 / 2) ;
  // la saturation (bandeaux de couleur) se mesure après l'agrandissement, sinon les franges colorées du lissage des polices s'élargissent
  const canal = c => { const t = new Uint8Array(w * h); for (let i = c, j = 0; j < t.length; i += 4, j++) t[j] = d[i]; return k > 1 ? bicubique(t, w, h, W, H) : t; };
  const R = canal(0), V = canal(1), B = canal(2);
  for (let j = 0; j < N; j++) { const r = R[j], v = V[j], b = B[j]; g[j] = (r * 299 + v * 587 + b * 114) / 1000; sat[j] = Math.max(r, v, b) - Math.min(r, v, b) > 60 ? 1 : 0; }
  nettoie(g, W, H, sat, undefined, clair);
  const cv = new OffscreenCanvas(W, H), ctx = cv.getContext('2d'), im = ctx.createImageData(W, H), o = im.data;
  for (let i = 0, j = 0; j < g.length; i += 4, j++) { o[i] = o[i + 1] = o[i + 2] = g[j]; o[i + 3] = 255; }
  ctx.putImageData(im, 0, 0);
  return {img: await cv.convertToBlob({type: 'image/png'}), W, H};
}
// agrandissement d'une image en niveaux de gris (Catmull-Rom, en deux passes : largeur puis hauteur)
const noyau = t => { t = Math.abs(t); return t <= 1 ? 1.5 * t * t * t - 2.5 * t * t + 1 : t < 2 ? -.5 * t * t * t + 2.5 * t * t - 4 * t + 2 : 0; };
function taps(n, N) {
  const ix = new Int32Array(N * 4), wt = new Float32Array(N * 4), r = n / N;
  for (let i = 0; i < N; i++) {
    const x = (i + .5) * r - .5, b = Math.floor(x);
    for (let q = 0; q < 4; q++) { ix[i * 4 + q] = Math.min(n - 1, Math.max(0, b - 1 + q)); wt[i * 4 + q] = noyau(x - (b - 1 + q)); }
  }
  return [ix, wt];
}
export function bicubique(src, w, h, W, H) {
  const [ix, wx] = taps(w, W), [iy, wy] = taps(h, H), tmp = new Float32Array(W * h), out = new Uint8Array(W * H);
  for (let y = 0; y < h; y++) { const r = y * w, o = y * W; for (let x = 0; x < W; x++) { const q = x * 4; tmp[o + x] = src[r + ix[q]] * wx[q] + src[r + ix[q + 1]] * wx[q + 1] + src[r + ix[q + 2]] * wx[q + 2] + src[r + ix[q + 3]] * wx[q + 3]; } }
  for (let y = 0; y < H; y++) {
    const q = y * 4, a = iy[q] * W, b = iy[q + 1] * W, c = iy[q + 2] * W, e = iy[q + 3] * W, p0 = wy[q], p1 = wy[q + 1], p2 = wy[q + 2], p3 = wy[q + 3], o = y * W;
    for (let x = 0; x < W; x++) { const v = tmp[a + x] * p0 + tmp[b + x] * p1 + tmp[c + x] * p2 + tmp[e + x] * p3; out[o + x] = v < 0 ? 0 : v > 255 ? 255 : v + .5; }
  }
  return out;
}

// nettoyage d'une image en niveaux de gris (g : Uint8Array W×H, modifié sur place) :
// - texte clair sur fond foncé (bandeaux de couleur des bulletins : « NET À PAYER » en blanc sur fond rose) → inversé ;
// - puis noir et blanc selon la clarté du voisinage (seuil local), pour effacer les fonds gris et les aplats de couleur.
export function nettoie(g, W, H, sat, o = {seuil: true, traits: true}, CLAIR = 200) { // CLAIR : seuil du texte gris clair // sat : 1 pour les pixels colorés (Uint8Array W×H)
  const integrale = f => { const I = new Uint32Array((W + 1) * (H + 1)); for (let y = 0; y < H; y++) { let s = 0; for (let x = 0; x < W; x++) { s += f(g[y * W + x]); I[(y + 1) * (W + 1) + x + 1] = I[y * (W + 1) + x + 1] + s; } } return I; };
  const somme = I => (x0, y0, x1, y1) => { x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(W, x1); y1 = Math.min(H, y1); const n = (x1 - x0) * (y1 - y0) || 1; return (I[y1 * (W + 1) + x1] - I[y0 * (W + 1) + x1] - I[y1 * (W + 1) + x0] + I[y0 * (W + 1) + x0]) / n; };
  const moy = somme(integrale(v => v));
  // bandeaux de couleur : suites longues de pixels colorés (les franges colorées du lissage des polices, ClearType, sont courtes),
  // reliées entre elles par-dessus les mots qu'elles entourent
  const Lc = Math.max(8, Math.round(W / 250)), G = Math.round(W / 8), bande = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    let deb = -1, fin = -1;
    for (let x = 0; x < W;) {
      if (!sat[y * W + x]) { x++; continue; }
      let e = x; while (e < W && sat[y * W + e]) e++;
      if (e - x >= Lc) { if (deb >= 0 && x - fin <= G) fin = e; else { if (deb >= 0) bande.fill(1, y * W + deb, y * W + fin); deb = x; fin = e; } }
      x = e;
    }
    if (deb >= 0) bande.fill(1, y * W + deb, y * W + fin);
  }
  // V22.27 bandeaux noirs ou très foncés (texte blanc sur noir) : longues suites de pixels foncés, épaisses (un trait de tableau est fin),
  // au-dessus et au-dessous du texte ; tout ce qui est entre les deux est dans le bandeau
  { const Lk = Math.round(W / 30), Tk = Math.max(5, Math.round(W / 340)), Gv = Math.round(W / 25), R = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W;) { if (g[y * W + x] >= 90) { x++; continue; } let e = x; while (e < W && g[y * W + e] < 90) e++; if (e - x >= Lk) R.fill(1, y * W + x, y * W + e); x = e; }
    // entre deux morceaux : surtout du foncé autour (lettres blanches sur fond noir), pas une ligne de texte noir sur la page blanche
    const nD = somme(integrale(v => v < 90 ? 1 : 0)), plein = (x, y0, y1) => nD(x - 2 * Lk, y0, x + 2 * Lk, y1) > .32;
    for (let x = 0; x < W; x++) {
      let fin = -1; // dernière ligne d'un morceau épais
      for (let y = 0; y < H;) {
        if (!R[y * W + x]) { y++; continue; }
        let e = y; while (e < H && R[e * W + x]) e++;
        if (e - y >= Tk) { const d = fin >= 0 && y - fin <= Gv && plein(x, fin, y) ? fin : y; for (let k = d; k < e; k++) bande[k * W + x] = 1; fin = e; }
        y = e;
      }
    } }
  const r = Math.max(6, Math.round(W / 120));
  // V22.27 bandeaux gris ou gris-bleu (pas assez colorés pour être vus plus haut) : fond fait surtout de gris moyens ;
  // le texte y est ce qui s'écarte nettement de ce gris, plus clair (blanc sur gris) ou plus foncé (noir sur gris)
  const GR = Math.max(12, Math.round(W / 40)), mi = v => v > 70 && v < 215 ? 1 : 0, nMi = somme(integrale(mi)), sMi = somme(integrale(v => mi(v) * v)), qMi = somme(integrale(v => mi(v) * v * v / 255)), nNoir = somme(integrale(v => v < 70 ? 1 : 0));
  const uni = (x0, y0, x1, y1, n) => { const m = sMi(x0, y0, x1, y1) / n; return qMi(x0, y0, x1, y1) * 255 / n - m * m < 25 * 25; }; // gris uni (fond), pas les bords flous des lettres
  // texte clair : entouré de ce gris dans les quatre directions (le blanc de la page au bord d'un bandeau ne l'est pas)
  const loin = Math.round(GR * 1.2), en = new Uint8Array(W * H), fond = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; fond[i] = mi(g[i]) && nMi(x - r, y - r, x + r, y + r) > .2 && nNoir(x - r, y - r, x + r, y + r) < .03 ? 1 : 0; }
  { const M = 65535;
    const passe = (i0, pas, n, k) => { let c = M; for (let t = 0, i = i0; t < n; t++, i += pas) { c = fond[i] ? 0 : Math.min(M, c + 1); if (c <= loin) en[i] |= k; } };
    for (let y = 0; y < H; y++) { passe(y * W, 1, W, 1); passe(y * W + W - 1, -1, W, 2); }
    for (let x = 0; x < W; x++) { passe(x, W, H, 4); passe((H - 1) * W + x, -W, H, 8); } }
  const out = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, inv = bande[i] === 1, m = moy(x - r, y - r, x + r, y + r), v = inv ? 255 - g[i] : g[i], mm = inv ? Math.max(150, 255 - m) : m;
    if (o.seuil && !inv && o.gris !== false && nNoir(x - r, y - r, x + r, y + r) < .03) { const f = nMi(x - GR, y - GR, x + GR, y + GR); const fs = f > .55 || f < .35 ? 0 : nMi(x - r, y - r, x + r, y + r), fp = fs > .3 ? fs : 0; if ((f > .55 && uni(x - GR, y - GR, x + GR, y + GR, f)) || (fp && uni(x - r, y - r, x + r, y + r, fp))) { const B = fp ? sMi(x - r, y - r, x + r, y + r) / fp : sMi(x - GR, y - GR, x + GR, y + GR) / f; out[i] = g[i] < B - 45 || (g[i] > B + 45 && (en[i] & 3) === 3 && (en[i] & 12)) ? 0 : 255; continue; } }
    out[i] = o.seuil ? (inv ? (v < 100 ? 0 : 255) : v < Math.min(mm - 12, CLAIR) ? 0 : 255) : v; // texte inversé : seuil fixe, sinon les lettres grasses se collent
  }
  // traits des tableaux (lignes noires longues) effacés : collés aux chiffres, ils les rendent illisibles
  const L = o.traits ? Math.round(W / 22) : 1e9;
  for (let y = 0; y < H; y++) for (let x = 0; x < W;) { if (out[y * W + x] > 100) { x++; continue; } let e = x; while (e < W && out[y * W + e] <= 100) e++; if (e - x >= L) out.fill(255, y * W + x, y * W + e); x = e; }
  for (let x = 0; x < W; x++) for (let y = 0; y < H;) { if (out[y * W + x] > 100) { y++; continue; } let e = y; while (e < H && out[e * W + x] <= 100) e++; if (e - y >= L) for (let k = y; k < e; k++) out[k * W + x] = 255; y = e; }
  // V22.30 bords des petites cases (« 284,36 | 8,00 | ») : traits verticaux fins, plus hauts qu'un chiffre, qui touchent les montants
  if (o.traits) {
    const T = Math.max(3, Math.round(W / 300)), Lv = Math.round(W / 68), fin = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W;) { if (out[y * W + x] > 100) { x++; continue; } let e = x; while (e < W && out[y * W + e] <= 100) e++; if (e - x <= T) fin.fill(1, y * W + x, y * W + e); x = e; }
    for (let x = 0; x < W; x++) for (let y = 0; y < H;) { if (!fin[y * W + x]) { y++; continue; } let e = y; while (e < H && fin[e * W + x]) e++; if (e - y >= Lv) for (let k = y; k < e; k++) { const i = k * W + x; let a = x, b = x; while (a > 0 && out[i - (x - a) - 1] <= 100) a--; while (b < W - 1 && out[i + (b - x) + 1] <= 100) b++; out.fill(255, k * W + a, k * W + b + 1); } y = e; }
  }
  g.set(out);
}

// processus OCR isolé : réseau limité aux fichiers du moteur, pas de sous-processus
function workerIsole() {
  const src = 'const OK = ' + JSON.stringify(BASE) + ';\n' +
    'const f0 = self.fetch.bind(self), i0 = self.importScripts.bind(self);\n' +
    'self.fetch = (u, o) => { const s = String(u && u.url || u); return s.startsWith(OK) ? f0(s, o) : Promise.reject(new Error("réseau coupé")); };\n' +
    'self.importScripts = (...u) => { for (const x of u) if (!String(x).startsWith(OK)) throw new Error("réseau coupé"); return i0(...u); };\n' +
    'for (const k of ["XMLHttpRequest", "WebSocket", "EventSource", "Worker", "SharedWorker"]) { try { self[k] = undefined; } catch (e) {} }\n' +
    'importScripts(' + JSON.stringify(url('./lib/ocr/worker.min.js')) + ');';
  return URL.createObjectURL(new Blob([src], {type: 'text/javascript'}));
}

// ligne de base du texte (bas des lettres sans jambage) sous un mot : mieux que le bas de la ligne pour ranger les mots d'une même rangée
export const ligneDeBase = (li, wo) => { const b = li.baseline, x = (wo.bbox.x0 + wo.bbox.x1) / 2; if (!b || !b.has_baseline || b.x1 === b.x0) return wo.bbox.y1; const y = b.y0 + (b.y1 - b.y0) * (x - b.x0) / (b.x1 - b.x0); return Math.abs(y - wo.bbox.y1) > (wo.bbox.y1 - wo.bbox.y0) ? wo.bbox.y1 : y; }; // ligne de base loin du mot : bas du mot

// reconnaitre(images Blob[], suivi(fraction)) → pages [{W, H, mots}] ; erreur {code: 'module'} si le moteur ne se charge pas
export async function reconnaitre(images, suivi = () => {}, essai = {}) {
  let T;
  try { T = (await import(url('./lib/ocr/tesseract.esm.min.js'))).default; } catch (e) { throw Object.assign(new Error('module'), {code: 'module'}); }
  const wp = workerIsole(); let w;
  const n = images.length; let fait = 0;
  try {
    w = await T.createWorker('fra', 1, {workerPath: wp, workerBlobURL: false, corePath: BASE, langPath: BASE, gzip: true, cacheMethod: 'none',
      logger: m => { if (m && m.status === 'recognizing text') suivi((fait + (m.progress || 0)) / n); }, errorHandler: () => {}});
    const {large, clair, ...par} = essai;
    await w.setParameters({preserve_interword_spaces: '1', user_defined_dpi: '300', ...par});
    const out = [];
    for (const b of images) {
      const {img, W, H} = await prepare(b, large, clair);
      const r = await w.recognize(img, {}, {blocks: true, text: false});
      const mots = [];
      for (const bl of r.data.blocks || []) for (const pa of bl.paragraphs || []) for (const li of pa.lines || []) for (const wo of li.words || [])
        mots.push({s: wo.text, x0: wo.bbox.x0, y0: wo.bbox.y0, x1: wo.bbox.x1, y1: wo.bbox.y1, ly0: li.bbox.y0, ly1: li.bbox.y1, by: ligneDeBase(li, wo), c: wo.confidence});
      out.push({W, H, mots, img});
      fait++; suivi(fait / n);
    }
    return out;
  } catch (e) {
    throw Object.assign(new Error('ocr'), {code: e && e.code || (String(e && e.message || e).includes('réseau') ? 'module' : 'ocr')});
  } finally {
    try { if (w) await w.terminate(); } catch (e) {}
    setTimeout(() => URL.revokeObjectURL(wp), 1000);
  }
}
