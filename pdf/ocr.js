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
export function lignesOcr(pages, relu = false) { // relu : pages complétées par une relecture de près (fusion)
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
      let s = String(m.s || '').replace(BORD, ''); if (relu) s = s.replace(/^(\d{1,3})[:;](\d{2})$/, '$1,$2'); // V24.30 « 10:00 » heures lues pour « 10,00 »
      if (!s || (!/^\p{L}{6,}$/u.test(s) && ((m.c < 35 && !/\d/.test(s)) || m.c < 20))) continue; // bruit : traits, taches (V22.27 : un long mot de lettres reste, même lu sans confiance : « NETAPAYERAVANTIMPOT… »)
      const k = cle(m), h = Math.max(4, med[k]) * 1.15; // V22.27 ≈ taille de la police (comme le texte d'un PDF), pour les écarts entre mots et colonnes
      const b0 = gonfle(m) ? m.y0 + med[k] : m.by != null ? m.by : m.y1, b = bas[k] != null && Math.abs(b0 - bas[k]) < h * .6 ? bas[k] : b0;
      its.push({s, x: m.x0, y: H - b, w: Math.max(1, m.x1 - m.x0), h, m});
    }
    its.sort((a, b) => b.y - a.y || a.x - b.x);
    const L = [];
    for (const it of its) {
      // V24.30 deux mots l'un sur l'autre sont de deux lignes (cases décalées) : la plus proche des deux dernières lignes où la place est libre
      const l = L.slice(relu ? -2 : -1).filter(l => Math.abs(l.y - it.y) <= Math.max(2, it.h * .45) && !(relu && l.it.some(o => Math.min(o.x + o.w, it.x + it.w) - Math.max(o.x, it.x) > Math.min(o.w, it.w) * .5))).sort((a, b) => Math.abs(a.y - it.y) - Math.abs(b.y - it.y))[0];
      if (l) l.it.push(it); else L.push({y: it.y, it: [it]});
    }
    for (const l of L) {
      l.it.sort((a, b) => a.x - b.x);
      l.it = milliers(l.it, relu);
      for (const it of l.it) it2.push({s: it.s, x: it.m.x0 / W, y: it.m.y0 / H, w: (it.m.x1 - it.m.x0) / W, h: (it.m.y1 - it.m.y0) / H});
      const s = l.it.map(it => it.s).join(' ').replace(/\s+/g, ' ').trim();
      if (s) { lignes.push(s); pos.push({p, W, y: l.y, s, it: l.it.map(it => ({x: it.x, w: it.w, h: it.h, s: it.s, n: it.s.length, d: 0}))}); }
    }
    items.push(it2);
  });
  return {lignes, pos, items};
}
// V22.27 montant coupé en deux mots par le blanc des milliers (« 1 » « 412.50 ») ou après la virgule (« 412, » « 50 ») : un seul mot, pour le lire et le surligner en entier
function milliers(its, relu) {
  const out = [];
  for (const it of its) {
    const a = out[out.length - 1];
    if (a && ((/^-?\d{1,3}(?: \d{3})*$/.test(a.s) && /^\d{3}(?:[.,]\d+)?-?$/.test(it.s)) || (/^-?\d[\d ]*[.,]$/.test(a.s) && /^\d{2}$/.test(it.s))) && it.x - (a.x + a.w) < it.h * .8 && Math.abs(it.y - a.y) < it.h * .5) {
      const m = {x0: a.m.x0, x1: it.m.x1, y0: Math.min(a.m.y0, it.m.y0), y1: Math.max(a.m.y1, it.m.y1)};
      out[out.length - 1] = {...a, s: a.s + (/[.,]$/.test(a.s) ? '' : ' ') + it.s, w: it.x + it.w - a.x, m}; // « 412, 50 » → « 412,50 »
    } else if (a && /^-?\d{1,4}$/.test(a.s) && /^\d{2}$/.test(it.s) && it.x - (a.x + a.w) < it.h * (relu ? .55 : .3) && Math.abs(it.y - a.y) < it.h * .5) { // V22.30 virgule effacée (« 212 » « 50 » tout près) : « 212,50 »
      out[out.length - 1] = {...a, s: a.s + ',' + it.s, w: it.x + it.w - a.x, m: {x0: a.m.x0, x1: it.m.x1, y0: Math.min(a.m.y0, it.m.y0), y1: Math.max(a.m.y1, it.m.y1)}};
    } else out.push(it);
  }
  return out;
}

// V24.30 lignes à relire de près : L = lignesOcr(pages), garde(texte) : cette ligne sert-elle ? → [{p, x0, x1, haut, bas, base, h}] (pixels de la page)
export function bandes(pages, L, garde = () => true) {
  return L.pos.filter(l => garde(l.s)).map(l => { const pg = pages[l.p - 1], t = l.it.map(i => i.h).sort((a, b) => a - b), m = t[t.length >> 1], h = Math.max(...t.filter(x => x <= m * 1.8)) / 1.15, base = pg.H - l.y; return {p: l.p - 1, x0: 0, x1: pg.W, haut: base - h * 1.35, bas: base + h * .4, base, h}; });
}
// mots relus (lus[i] : ceux de la bande Z[i]) mis à la place des premiers ; un mot de la première lecture reste là où la relecture n'a rien vu
export function fusion(pages, Z, lus) {
  return pages.map((pg, p) => {
    let mots = pg.mots, plus = [];
    const croise = (a, b) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > Math.min(a.x1 - a.x0, b.x1 - b.x0) * .3, haut = (a, b) => Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > Math.min(a.y1 - a.y0, b.y1 - b.y0) * .5;
    Z.forEach((z, i) => {
      const R = z.p === p ? lus[i].filter(m => (m.c >= 30 || (m.c >= 15 && /\d[.,]\d/.test(m.s))) && !plus.some(q => q.c >= m.c && croise(m, q) && haut(m, q))) : []; if (!R.length) return; // deux bandes voisines : un mot vu deux fois
      plus = plus.filter(q => !R.some(m => croise(m, q) && haut(m, q)));
      const dans = m => Math.abs((m.y0 + m.y1) / 2 - (z.base - z.h / 2)) < z.h * .6;
      const V = mots.filter(m => dans(m) || R.some(r => croise(m, r) && haut(m, r))), yb = R.map(m => m.by).sort((a, b) => a - b)[R.length >> 1], ici = v => Math.abs((v.by ?? v.y1) - yb) < z.h * .25 ? {...v, ly0: z.haut, ly1: z.bas, by: yb} : v, sur = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)), pris = new Set();
      mots = mots.filter(m => !V.includes(m));
      // le même mot lu deux fois : la lecture la plus sûre, ou le montant entier plutôt qu'un morceau (« 245,00 » et « 24 »)
      for (const v of V) {
        const r = R.filter(m => croise(v, m)); if (!r.length || r.some(m => pris.has(m) || sur(v, m) < (m.x1 - m.x0) * .7)) continue;
        const part = r.reduce((t, m) => t + sur(v, m), 0) / (v.x1 - v.x0), c = r.reduce((t, m) => t + m.c, 0) / r.length;
        const nu = s => s.replace(/\D/g, ''), coupes = r.length > 1 && /^-?\d[\d ]*[.,]\d\d-?$/.test(v.s) && nu(v.s) === nu(r.map(m => m.s).join('')); // « 220 » « 29 » : mêmes chiffres, virgule perdue
        if (coupes || (part > .75 && v.c > c) || (part <= .75 && v.c >= 50 && /^-?\d[\d ]*[.,]\d\d-?$/.test(v.s))) { plus.push(ici(v)); r.forEach(m => pris.add(m)); }
      }
      plus.push(...R.filter(m => !pris.has(m)));
      plus.push(...V.filter(v => v.c >= 50 && !plus.some(m => croise(v, m) && (R.includes(m) || haut(v, m)))).map(ici));
    });
    return {W: pg.W, H: pg.H, mots: mots.filter(m => !plus.some(q => croise(m, q) && haut(m, q))).concat(plus)};
  });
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
  // V24.32 lignes sans couleur : un seul agrandissement pour les trois couleurs (même résultat)
  const R0 = new Uint8Array(w * h), V0 = new Uint8Array(w * h), B0 = new Uint8Array(w * h), nue = new Uint8Array(h).fill(1);
  for (let y = 0, j = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, j++, i += 4) { const r = R0[j] = d[i], v = V0[j] = d[i + 1], b = B0[j] = d[i + 2]; if (r !== v || r !== b) nue[y] = 0; }
  const R = k > 1 ? bicubique(R0, w, h, W, H) : R0, V = k > 1 ? bicubique(V0, w, h, W, H, nue, R) : V0, B = k > 1 ? bicubique(B0, w, h, W, H, nue, R) : B0;
  for (let j = 0; j < N; j++) { const r = R[j], v = V[j], b = B[j]; if (r === v && r === b) { g[j] = r; continue; } g[j] = (r * 299 + v * 587 + b * 114) / 1000; sat[j] = Math.max(r, v, b) - Math.min(r, v, b) > 60 ? 1 : 0; }
  nettoie(g, W, H, sat, undefined, clair);
  const g0 = new Uint8Array(w * h); for (let i = 0, j = 0; j < g0.length; i += 4, j++) g0[j] = (d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114) / 1000; // V24.30 image d'origine en gris, pour relire une ligne de près
  return {img: pgm(g, W, H), W, H, gris: {g: g0, w, h}};
}
// image en gris donnée telle quelle au moteur (format PGM) : ni compression ni décompression
function pgm(g, W, H) { return new Blob([`P5\n${W} ${H}\n255\n`, g]); }
// V24.30 une ligne relue de près : découpée dans l'image d'origine, en gris (pas de noir et blanc : les lettres pâles et les chiffres serrés
// gardent leur forme), agrandie pour que ses chiffres fassent environ 30 pixels de haut. Chaque case du tableau a son fond : on ne garde que
// l'écart avec lui, donc un texte toujours foncé sur blanc (texte gris pâle, blanc sur un bandeau, cases colorées), et les traits sont effacés.
// z : {x0, x1, haut, bas, h} en pixels de la page lue (W×H), h : hauteur de ses chiffres → {img, px (x dans la page), mot (hauteur réelle d'un mot, dans la page)}
function ligneDePres({g, w, h}, W, z) {
  const r = w / W, x0 = Math.max(0, Math.floor(z.x0 * r)), x1 = Math.min(w, Math.ceil(z.x1 * r)), y0 = Math.max(0, Math.round(z.haut * r)), y1 = Math.min(h, Math.round(z.bas * r)), cw = x1 - x0, ch = y1 - y0, hc = Math.max(4, z.h * r);
  if (cw < 8 || ch < 5) return null;
  const a = new Uint8Array(cw * ch); for (let y = 0; y < ch; y++) a.set(g.subarray((y0 + y) * w + x0, (y0 + y) * w + x1), y * cw);
  // colonne unie de haut en bas (fond, trait vertical) : sa couleur, sinon -1
  const uni = new Int16Array(cw), t = new Uint8Array(ch), q = Math.floor(ch * .15);
  for (let x = 0; x < cw; x++) { for (let y = 0; y < ch; y++) t[y] = a[y * cw + x]; t.sort(); uni[x] = t[ch - 1 - q] - t[q] <= 24 ? t[ch >> 1] : -1; }
  // fonds : suites d'au moins un demi-chiffre de large ; entre deux fonds différents, la limite est la dernière colonne de la couleur du premier
  const fond = new Int16Array(cw).fill(-1), mini = Math.max(3, Math.round(hc * .45)), S = [];
  for (let x = 0; x < cw;) { if (uni[x] < 0) { x++; continue; } let e = x + 1; while (e < cw && uni[e] >= 0 && Math.abs(uni[e] - uni[x]) <= 8) e++; if (e - x >= mini) S.push([x, e, uni[(x + e) >> 1]]); x = e; }
  if (!S.length) S.push([0, 0, a.slice().sort()[a.length >> 1]]);
  for (const [i, [d, e, v]] of S.entries()) {
    fond.fill(v, d, e); const n = S[i + 1];
    if (!i) fond.fill(v, 0, d);
    if (!n) { fond.fill(v, e); break; }
    let l = e; for (let x = e; x < n[0]; x++) if (uni[x] >= 0 && Math.abs(uni[x] - v) <= 16 && Math.abs(uni[x] - v) <= Math.abs(uni[x] - n[2])) l = x + 1;
    if (Math.abs(n[2] - v) <= 16) l = n[0];
    fond.fill(v, e, l); fond.fill(n[2], l, n[0]);
  }
  const o = new Uint8Array(cw * ch); // écart avec le fond
  for (let x = 0; x < cw; x++) { const trait = uni[x] >= 0 && Math.abs(uni[x] - fond[x]) > 16; for (let y = 0; y < ch; y++) o[y * cw + x] = trait ? 0 : Math.abs(a[y * cw + x] - fond[x]); }
  // traits horizontaux : longues suites de la même couleur (le haut des lettres d'un mot change de couleur à chaque lettre)
  const Lt = Math.round(Math.max(w / 40, hc * 2));
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw;) { if (o[y * cw + x] < 24) { x++; continue; } let e = x + 1; while (e < cw && o[y * cw + e] >= 24 && Math.abs(o[y * cw + e] - o[y * cw + e - 1]) <= 12) e++; if (e - x >= Lt) o.fill(0, y * cw + x, y * cw + e); x = e; }
  // morceaux de la ligne du dessus ou du dessous, et bouts de traits verticaux : taches qui touchent le bord de la bande sans entrer dans la ligne
  const c0 = z.base * r - y0 - hc, c1 = z.base * r - y0, vu = new Uint8Array(cw * ch), pile = [];
  for (const y0b of [0, ch - 1]) for (let x = 0; x < cw; x++) {
    if (o[y0b * cw + x] < 24 || vu[y0b * cw + x]) continue;
    const t = []; let ya = y0b, yb = y0b, xa = x, xb = x; pile.push(y0b * cw + x); vu[y0b * cw + x] = 1;
    while (pile.length) { const i = pile.pop(), X = i % cw, Y = (i - X) / cw; t.push(i); if (Y < ya) ya = Y; if (Y > yb) yb = Y; if (X < xa) xa = X; if (X > xb) xb = X;
      for (const [j, ok] of [[i - 1, X > 0], [i + 1, X < cw - 1], [i - cw, Y > 0], [i + cw, Y < ch - 1]]) if (ok && !vu[j] && o[j] >= 24) { vu[j] = 1; pile.push(j); } }
    const dedans = y0b ? ya < c1 - 1 : yb > c0 + hc * .45; // une virgule descend sous la ligne : elle reste
    if (!dedans || (xb - xa < Math.max(2, hc * .2) && yb - ya > hc * .7)) for (const i of t) o[i] = 0;
  }
  // contraste : le texte de chaque morceau (entre deux blancs larges) est ramené au noir
  const max = new Uint8Array(cw); for (let x = 0; x < cw; x++) { let m = 0; for (let y = 0; y < ch; y++) if (o[y * cw + x] > m) m = o[y * cw + x]; max[x] = m; }
  for (let x = 0; x < cw;) { if (max[x] < 24) { for (let y = 0; y < ch; y++) o[y * cw + x] = 0; x++; continue; } let e = x, vide = 0, m = 0; while (e < cw && vide < hc * 1.5) { if (max[e] < 24) vide++; else { vide = 0; m = Math.max(m, max[e]); } e++; }
    const k = 255 / (Math.max(48, m) - 20); for (let i = x; i < e; i++) for (let y = 0; y < ch; y++) o[y * cw + i] = Math.max(0, Math.min(255, (o[y * cw + i] - 20) * k)); x = e; }
  // hauteur réelle d'un mot (celle donnée par le moteur est souvent celle de la bande) : ses lignes de pixels encrées, de a à b en pixels de
  // l'image rendue ; coupé : l'encre touche le bord de la bande, c'est un mot d'une ligne décalée
  const encre = Uint8Array.from(o, v => v > 60 ? 1 : 0); if (encre.reduce((t, v) => t + v, 0) < hc * 2) return null; // bande vide
  const mot = (a, b) => {
    a = Math.max(0, Math.floor((a - M) / k)); b = Math.min(cw, Math.ceil((b - M) / k));
    const n = Array.from({length: ch}, (_, y) => encre.subarray(y * cw + a, y * cw + b).reduce((t, v) => t + v, 0)), y = n.findIndex(v => v), z = n.findLastIndex(v => v);
    return y < 0 ? null : {y0: (y + y0) / r, y1: (z + 1 + y0) / r, coupe: Math.max(n[0], n[ch - 1]) > (b - a) * .15};
  };
  for (let i = 0; i < o.length; i++) o[i] = 255 - o[i];
  const k = Math.min(4, Math.max(1, Math.round(30 / hc))), M = 12, A = k > 1 ? bicubique(o, cw, ch, cw * k, ch * k) : o, Wk = cw * k + 2 * M, Hk = ch * k + 2 * M, im = new Uint8Array(Wk * Hk).fill(255);
  for (let y = 0; y < ch * k; y++) im.set(A.subarray(y * cw * k, (y + 1) * cw * k), (y + M) * Wk + M);
  return {img: pgm(im, Wk, Hk), mot, px: x => ((x - M) / k + x0) / r};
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
// nue, deja (facultatifs) : lignes de src identiques à celles d'une image déjà agrandie (deja), à recopier
export function bicubique(src, w, h, W, H, nue, deja) {
  const [ix, wx] = taps(w, W), [iy, wy] = taps(h, H), tmp = new Float32Array(W * h), out = new Uint8Array(W * H), blanc = new Uint8Array(h);
  for (let y = 0; y < h; y++) { const r = y * w, o = y * W; let b = 1; for (let x = r; x < r + w; x++) if (src[x] !== 255) { b = 0; break; } if (b) { blanc[y] = 1; tmp.fill(255, o, o + W); continue; }
    for (let x = 0; x < W; x++) { const q = x * 4; tmp[o + x] = src[r + ix[q]] * wx[q] + src[r + ix[q + 1]] * wx[q + 1] + src[r + ix[q + 2]] * wx[q + 2] + src[r + ix[q + 3]] * wx[q + 3]; } }
  for (let y = 0; y < H; y++) {
    const q = y * 4, y0 = iy[q], y1 = iy[q + 1], y2 = iy[q + 2], y3 = iy[q + 3], o = y * W;
    if (blanc[y0] && blanc[y1] && blanc[y2] && blanc[y3]) { out.fill(255, o, o + W); continue; }
    if (nue && nue[y0] && nue[y1] && nue[y2] && nue[y3]) { out.set(deja.subarray(o, o + W), o); continue; }
    const a = y0 * W, b = y1 * W, c = y2 * W, e = y3 * W, p0 = wy[q], p1 = wy[q + 1], p2 = wy[q + 2], p3 = wy[q + 3];
    for (let x = 0; x < W; x++) { const v = tmp[a + x] * p0 + tmp[b + x] * p1 + tmp[c + x] * p2 + tmp[e + x] * p3; out[o + x] = v < 0 ? 0 : v > 255 ? 255 : v + .5; }
  }
  return out;
}

// nettoyage d'une image en niveaux de gris (g : Uint8Array W×H, modifié sur place) :
// - texte clair sur fond foncé (bandeaux de couleur des bulletins : « NET À PAYER » en blanc sur fond rose) → inversé ;
// - puis noir et blanc selon la clarté du voisinage (seuil local), pour effacer les fonds gris et les aplats de couleur.
export function nettoie(g, W, H, sat, o = {seuil: true, traits: true}, CLAIR = 200) { // CLAIR : seuil du texte gris clair // sat : 1 pour les pixels colorés (Uint8Array W×H)
  // V24.32 même résultat au pixel près qu'avant, en 5 à 10 fois moins de temps : valeurs calculées d'avance (256 gris), colonnes parcourues
  // ligne par ligne (la mémoire se lit dans l'ordre), et rien à calculer autour d'un pixel qui restera blanc de toute façon
  const integrale = f => { const T = Float64Array.from({length: 256}, (_, v) => f(v)), I = new Uint32Array((W + 1) * (H + 1)); for (let y = 0, i = 0; y < H; y++) { let s = 0, h = y * (W + 1) + 1, b = h + W + 1; for (let x = 0; x < W; x++, i++, h++, b++) { s += T[g[i]]; I[b] = I[h] + s; } } return I; };
  const somme = I => (x0, y0, x1, y1) => { x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(W, x1); y1 = Math.min(H, y1); const n = (x1 - x0) * (y1 - y0) || 1; return (I[y1 * (W + 1) + x1] - I[y0 * (W + 1) + x1] - I[y1 * (W + 1) + x0] + I[y0 * (W + 1) + x0]) / n; };
  const tard = f => { let s = null; return (a, b, c, d) => (s = s || somme(integrale(f)))(a, b, c, d); }; // calculée seulement si elle sert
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
  { const Lk = Math.round(W / 30), Tk = Math.max(5, Math.round(W / 340)), Gv = Math.round(W / 25), R = new Uint8Array(W * H); let long = false;
    for (let y = 0; y < H; y++) for (let x = 0; x < W;) { if (g[y * W + x] >= 90) { x++; continue; } let e = x; while (e < W && g[y * W + e] < 90) e++; if (e - x >= Lk) { R.fill(1, y * W + x, y * W + e); long = true; } x = e; }
    // entre deux morceaux : surtout du foncé autour (lettres blanches sur fond noir), pas une ligne de texte noir sur la page blanche
    const nD = tard(v => v < 90 ? 1 : 0), plein = (x, y0, y1) => nD(x - 2 * Lk, y0, x + 2 * Lk, y1) > .32;
    const deb = new Int32Array(W).fill(-1), fin = new Int32Array(W).fill(-1); // par colonne : début du morceau en cours, dernière ligne d'un morceau épais
    if (long) for (let y = 0; y <= H; y++) for (let x = 0, i = y * W; x < W; x++, i++) {
      if (y < H && R[i]) { if (deb[x] < 0) deb[x] = y; continue; }
      const y0 = deb[x]; if (y0 < 0) continue; deb[x] = -1;
      if (y - y0 >= Tk) { const f = fin[x], d = f >= 0 && y0 - f <= Gv && plein(x, f, y0) ? f : y0; for (let k = d; k < y; k++) bande[k * W + x] = 1; fin[x] = y; }
    } }
  const r = Math.max(6, Math.round(W / 120));
  // V22.27 bandeaux gris ou gris-bleu (pas assez colorés pour être vus plus haut) : fond fait surtout de gris moyens ;
  // le texte y est ce qui s'écarte nettement de ce gris, plus clair (blanc sur gris) ou plus foncé (noir sur gris)
  const GR = Math.max(12, Math.round(W / 40)), mi = v => v > 70 && v < 215 ? 1 : 0, nMi = somme(integrale(mi)), sMi = tard(v => mi(v) * v), qMi = tard(v => mi(v) * v * v / 255), nNoir = somme(integrale(v => v < 70 ? 1 : 0));
  const uni = (x0, y0, x1, y1, n) => { const m = sMi(x0, y0, x1, y1) / n; return qMi(x0, y0, x1, y1) * 255 / n - m * m < 25 * 25; }; // gris uni (fond), pas les bords flous des lettres
  // texte clair : entouré de ce gris dans les quatre directions (le blanc de la page au bord d'un bandeau ne l'est pas)
  const loin = Math.round(GR * 1.2), en = new Uint8Array(W * H), fond = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, v = g[i]; if (v > 70 && v < 215) fond[i] = 1 && nMi(x - r, y - r, x + r, y + r) > .2 && nNoir(x - r, y - r, x + r, y + r) < .03 ? 1 : 0; }
  const f0 = fond.indexOf(1); // pas de gris moyen dans la page : rien à chercher ; sinon, seulement autour des lignes qui en ont
  if (f0 >= 0) { const M = 65535, ya = Math.max(0, Math.floor(f0 / W) - loin - 1), yb = Math.min(H, Math.floor(fond.lastIndexOf(1) / W) + loin + 2);
    const passe = (i0, pas, n, k) => { let c = M; for (let t = 0, i = i0; t < n; t++, i += pas) { c = fond[i] ? 0 : Math.min(M, c + 1); if (c <= loin) en[i] |= k; } };
    for (let y = ya; y < yb; y++) { passe(y * W, 1, W, 1); passe(y * W + W - 1, -1, W, 2); }
    const c = new Int32Array(W), ligne = (y, k) => { for (let x = 0, i = y * W; x < W; x++, i++) { const v = c[x] = fond[i] ? 0 : Math.min(M, c[x] + 1); if (v <= loin) en[i] |= k; } };
    c.fill(M); for (let y = ya; y < yb; y++) ligne(y, 4); c.fill(M); for (let y = yb - 1; y >= ya; y--) ligne(y, 8); }
  const out = new Uint8Array(W * H), sur = o.seuil, SUR = Math.max(CLAIR, 170);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, inv = bande[i] === 1; if (sur && !inv && g[i] >= SUR && !((en[i] & 3) === 3 && (en[i] & 12))) { out[i] = 255; continue; } // blanc à coup sûr
    const m = moy(x - r, y - r, x + r, y + r), v = inv ? 255 - g[i] : g[i], mm = inv ? Math.max(150, 255 - m) : m;
    if (o.seuil && !inv && o.gris !== false && nNoir(x - r, y - r, x + r, y + r) < .03) { const f = nMi(x - GR, y - GR, x + GR, y + GR); const fs = f > .55 || f < .35 ? 0 : nMi(x - r, y - r, x + r, y + r), fp = fs > .3 ? fs : 0; if ((f > .55 && uni(x - GR, y - GR, x + GR, y + GR, f)) || (fp && uni(x - r, y - r, x + r, y + r, fp))) { const B = fp ? sMi(x - r, y - r, x + r, y + r) / fp : sMi(x - GR, y - GR, x + GR, y + GR) / f; out[i] = g[i] < B - 45 || (g[i] > B + 45 && (en[i] & 3) === 3 && (en[i] & 12)) ? 0 : 255; continue; } }
    out[i] = o.seuil ? (inv ? (v < 100 ? 0 : 255) : v < Math.min(mm - 12, CLAIR) ? 0 : 255) : v; // texte inversé : seuil fixe, sinon les lettres grasses se collent
  }
  // traits des tableaux (lignes noires longues) effacés : collés aux chiffres, ils les rendent illisibles
  const L = o.traits ? Math.round(W / 22) : 1e9;
  for (let y = 0; y < H; y++) for (let x = 0; x < W;) { if (out[y * W + x] > 100) { x++; continue; } let e = x; while (e < W && out[y * W + e] <= 100) e++; if (e - x >= L) out.fill(255, y * W + x, y * W + e); x = e; }
  // suites verticales d'au moins mini pixels foncés ; noir : seule valeur foncée possible, pour sauter d'un coup une ligne vide
  const colonnes = (T, noir, mini, f) => { const deb = new Int32Array(W).fill(-1); let n = 0;
    for (let y = 0; y <= H; y++) { const a = y * W;
      if (!n && (y === H || (noir != null && !T.subarray(a, a + W).includes(noir)))) continue;
      for (let x = 0, i = a; x < W; x++, i++) if (y < H && T[i] <= 100) { if (deb[x] < 0) { deb[x] = y; n++; } } else if (deb[x] >= 0) { if (y - deb[x] >= mini) f(x, deb[x], y); deb[x] = -1; n--; } } };
  if (o.traits) colonnes(out, o.seuil ? 0 : null, L, (x, y, e) => { for (let k = y; k < e; k++) out[k * W + x] = 255; });
  // V22.30 bords des petites cases (« 345,60 | 8,00 | ») : traits verticaux fins, plus hauts qu'un chiffre, qui touchent les montants
  if (o.traits) {
    const T = Math.max(3, Math.round(W / 300)), Lv = Math.round(W / 68), fin = new Uint8Array(W * H).fill(255);
    for (let y = 0; y < H; y++) for (let x = 0; x < W;) { if (out[y * W + x] > 100) { x++; continue; } let e = x; while (e < W && out[y * W + e] <= 100) e++; if (e - x <= T) fin.fill(0, y * W + x, y * W + e); x = e; }
    const S = []; colonnes(fin, 0, Lv, (x, y, e) => S.push([x, y, e])); S.sort((a, b) => a[0] - b[0] || a[1] - b[1]); // dans le même ordre : colonne par colonne
    for (const [x, y, e] of S) for (let k = y; k < e; k++) { const i = k * W + x; let a = x, b = x; while (a > 0 && out[i - (x - a) - 1] <= 100) a--; while (b < W - 1 && out[i + (b - x) + 1] <= 100) b++; out.fill(255, k * W + a, k * W + b + 1); }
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

// V24.32 préparation des images dans un processus à part : l'écran de chargement reste fluide, et le moteur démarre pendant ce temps.
// Sans ce processus (navigateur ancien), elle se fait sur place.
function atelier() {
  let w = null, n = 0; const att = new Map(), tombe = () => { if (w) w.terminate(); w = null; for (const a of att.values()) a.ko(new Error('atelier')); att.clear(); };
  try {
    const u = URL.createObjectURL(new Blob(['const t = []; self.onmessage = e => t.push(e); import(' + JSON.stringify(import.meta.url) + ').then(m => {' +
      ' for (const k of ["fetch", "XMLHttpRequest", "WebSocket", "EventSource", "importScripts", "Worker", "SharedWorker"]) { try { self[k] = undefined; } catch (e) {} }' +
      ' const f = async e => { const {n, a} = e.data; try { const r = await m.prepare(...a); self.postMessage({n, r}, [r.gris.g.buffer]); } catch (x) { self.postMessage({n, err: String(x && x.code || "illisible")}); } };' +
      ' self.onmessage = f; t.forEach(f); }, () => self.postMessage({mort: true}));'], {type: 'text/javascript'}));
    w = new Worker(u); setTimeout(() => URL.revokeObjectURL(u), 5000);
    w.onerror = tombe;
    w.onmessage = ({data: d}) => { if (d.mort) return tombe(); const a = att.get(d.n); att.delete(d.n); if (a) d.err ? a.ko(Object.assign(new Error(d.err), {code: d.err})) : a.ok(d.r); };
  } catch (e) { w = null; }
  const faire = (...a) => !w ? prepare(...a) : new Promise((ok, ko) => { att.set(++n, {ok, ko}); w.postMessage({n, a}); }).catch(e => { if (e.message === 'atelier') return prepare(...a); throw e; });
  return {faire, fin() { if (w) w.terminate(); w = null; att.clear(); }};
}

// ligne de base du texte (bas des lettres sans jambage) sous un mot : mieux que le bas de la ligne pour ranger les mots d'une même rangée
export const ligneDeBase = (li, wo) => { const b = li.baseline, x = (wo.bbox.x0 + wo.bbox.x1) / 2; if (!b || !b.has_baseline || b.x1 === b.x0) return wo.bbox.y1; const y = b.y0 + (b.y1 - b.y0) * (x - b.x0) / (b.x1 - b.x0); return Math.abs(y - wo.bbox.y1) > (wo.bbox.y1 - wo.bbox.y0) ? wo.bbox.y1 : y; }; // ligne de base loin du mot : bas du mot

// V24.35 pages déjà lues, gardées tant que l'image est en mémoire : image → {réglages → page}. Ajouter une page à un bulletin ne relit pas les autres.
// La relecture d'une ligne est gardée avec sa page (page.relu).
const LUES = new WeakMap();
const lue = (b, cle) => (LUES.get(b) || {})[cle];
// moteur(images) → {lire(images Blob[], suivi(fraction), essai) → pages [{W, H, mots, gris}], relire(pages, zones) → mots, fin()} ; à fermer avec fin()
// images (facultatif) : la première est préparée pendant que le moteur démarre
// erreurs {code: 'module'} si le moteur ne se charge pas, {code: 'ocr'} si la lecture échoue
export async function moteur(images) {
  let T, w, w2 = null, clos = false; // w2 : second moteur pour la relecture (V24.32), seulement si l'appareil a de quoi (4 cœurs et 4 Go au moins)
  const erreur = e => Object.assign(new Error('ocr'), {code: e && e.code || (String(e && e.message || e).includes('réseau') ? 'module' : 'ocr')});
  const at = atelier(), pret = new Map(), prep = (b, large, clair) => { const k = large + ':' + clair, m = pret.get(b) || {}; pret.set(b, m); if (!m[k]) { m[k] = at.faire(b, large, clair); m[k].catch(() => {}); } return m[k]; };
  { const b = (images || []).find(b => !LUES.has(b)); if (b) prep(b); }
  const fin = async () => { clos = true; at.fin(); const x = w, y = w2; w = w2 = null; try { if (x) await x.terminate(); } catch (e) {} try { const z = await y; if (z) await z.terminate(); } catch (e) {} };
  let suit = () => {};
  const ouvre = async suivi => { const wp = workerIsole(); try { return await T.createWorker('fra', 1, {workerPath: wp, workerBlobURL: false, corePath: BASE, langPath: BASE, gzip: true, cacheMethod: 'none', logger: m => { if (suivi && m && m.status === 'recognizing text') suit(m.progress || 0); }, errorHandler: () => {}}); } finally { setTimeout(() => URL.revokeObjectURL(wp), 1000); } };
  try { T = (await import(url('./lib/ocr/tesseract.esm.min.js'))).default; } catch (e) { at.fin(); throw Object.assign(new Error('module'), {code: 'module'}); }
  try { w = await ouvre(true); } catch (e) { at.fin(); throw erreur(e); }
  const mots = (r, f) => { const out = []; for (const bl of r.data.blocks || []) for (const pa of bl.paragraphs || []) for (const li of pa.lines || []) for (const wo of li.words || []) f(out, li, wo); return out; };
  const lire = async (images, suivi = () => {}, essai = {}) => {
    const {large, clair, ...par} = essai, cle = JSON.stringify(essai), aLire = images.filter(b => !lue(b, cle)), n = aLire.length, out = []; let fait = 0; suit = p => suivi((fait + p) / n);
    try {
      await w.setParameters({tessedit_pageseg_mode: '6', preserve_interword_spaces: '1', user_defined_dpi: '300', ...par});
      for (const b of images) {
        if (lue(b, cle)) { out.push(lue(b, cle)); continue; }
        const {img, W, H, gris} = await prep(b, large, clair); pret.delete(b);
        const lu = w.recognize(img, {}, {blocks: true, text: false});
        const ap = aLire[aLire.indexOf(b) + 1]; if (ap && ap !== b) prep(ap, large, clair); // la page suivante se prépare pendant la lecture de celle-ci
        if (!w2 && !clos && navigator.hardwareConcurrency >= 4 && navigator.deviceMemory >= 4) { w2 = ouvre(false); w2.catch(() => {}); }
        const r = await lu;
        const pg = {W, H, gris, relu: new Map(), mots: mots(r, (o, li, wo) => o.push({s: wo.text, x0: wo.bbox.x0, y0: wo.bbox.y0, x1: wo.bbox.x1, y1: wo.bbox.y1, ly0: li.bbox.y0, ly1: li.bbox.y1, by: ligneDeBase(li, wo), c: wo.confidence}))};
        out.push(pg); LUES.set(b, {...LUES.get(b), [cle]: pg}); fait++; suivi(fait / n);
      }
      return out;
    } catch (e) { throw erreur(e); } finally { suit = () => {}; }
  };
  // V24.30 zones (bandes) → pour chacune, les mots lus de près, à leur place dans la page
  const relire = async (pages, zones, suivi = () => {}) => {
    const cleZ = z => JSON.stringify({...z, p: 0}), out = zones.map(z => pages[z.p].relu.get(cleZ(z)) || null), reste = zones.map((z, k) => k).filter(k => !out[k]); let i = 0, fait = 0; // lignes déjà relues : reprises
    const suite = async v => { // un moteur : prend la prochaine zone libre ; la suivante est découpée pendant qu'il lit
      await v.setParameters({tessedit_pageseg_mode: '7', preserve_interword_spaces: '1', user_defined_dpi: '300'});
      const prend = () => { const k = reste[i++]; return k != null ? {k, z: zones[k], l: ligneDePres(pages[zones[k].p].gris, pages[zones[k].p].W, zones[k])} : null; };
      for (let a = prend(); a;) {
        const {k, z, l} = a, lu = l && v.recognize(l.img, {}, {blocks: true, text: false}); a = prend();
        out[k] = [];
        if (l) {
          const M = mots(await lu, (o, li, wo) => { const b = wo.bbox, e = l.mot(b.x0, b.x1); if (e) o.push({s: wo.text, x0: l.px(b.x0), x1: l.px(b.x1), y0: e.y0, y1: e.y1, ly0: z.haut, ly1: z.bas, c: wo.confidence * (e.coupe ? .6 : 1)}); });
          const mid = f => M.map(f).sort((a, b) => a - b)[M.length >> 1], y = mid(m => m.y1), t = mid(m => m.y1 - m.y0);
          for (const m of M) { m.by = Math.abs(m.y1 - y) < z.h * .3 ? y : m.y1; if (m.y1 - m.y0 > t * 1.5) m.y0 = m.y1 - t * 1.2; } // bas commun des mots (un mot décalé garde le sien), sans le trait resté au-dessus
          out[k] = M;
        }
        pages[z.p].relu.set(cleZ(z), out[k]); suivi(++fait / reste.length);
      }
    };
    try { let parti = false; const deux = Promise.resolve(w2).then(v => { if (v && !clos && i < reste.length) { parti = true; return suite(v); } }); deux.catch(() => {}); await suite(w); if (parti) await deux; return out; } catch (e) { throw erreur(e); }
  };
  return {lire, relire, fin};
}
