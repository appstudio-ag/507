'use strict'; // 507 · Visionneuse du PDF importé (pdf/lecteur.js rendre), glisser-déposer (voir CARTE.md)
// ===================================================================
// V21 VISIONNEUSE DU PDF IMPORTÉ : pages dessinées en images dans un processus isolé et sans réseau (pdf/rendu.js),
// gardées en mémoire tant que la fiche remplie est ouverte, effacées à sa fermeture (enregistrée ou non). Rien n'est enregistré.
// Grand écran (900 px et plus) ou téléphone à l'horizontale : PDF à gauche, appli à droite. Téléphone (V24.27) : PDF en haut, fiche en bas, barre à glisser entre les deux.
// ===================================================================
let PV = null;
const pvWide = () => { const k = telTrop(), w = (window.innerWidth || 0) / k, h = (window.innerHeight || 0) / k; return w >= 900 || (w >= 560 && h < 500 && w > h); };
const PV_KEYS = {heuresb: 'Heures', brutb: 'Brut', netai: 'Net avant impôt', netimp: 'Net imposable', netpaye: 'Net payé', reglement: 'Date de paiement', hsex: 'HS défiscalisées', depass: 'Dépassement',
  ajn: 'Allocation nette', sr: 'Salaire de référence', nh: 'Nombre d\'heures', debut: 'Début d\'indemnisation', fct: 'Fin de contrat', fcp: 'Franchise congés', fsal: 'Franchise salaires', brut: 'Brut', net: 'Net à payer', netap: 'Net après impôt', nimp: 'Net imposable', d: 'Date', siret: 'SIRET'};
const pvLab = f => PV_KEYS[String(f || '').replace(/^b\.\d+\./, '')];
function pvSync() {
  const L = [...LAYERS].reverse().find(x => x.pdf);
  if (PV && (!L || PV.L !== L)) pvEnd();
  const neuf = L && !PV; if (neuf) pvStart(L);
  if (PV) pvLayout();
  if (neuf) pvDebut();
}
const PVPRE = new WeakMap(); // V24.88 pages déjà dessinées pendant la lecture (pdfLire) : servies une fois
const pvLarg = () => Math.min(1400, Math.round(Math.max(900, (window.innerWidth || 390) * (window.devicePixelRatio || 2))));
function pvStart(L) {
  PV = {L, name: L.pdf.name, pages: null, full: false, field: null, z: 1, urls: []};
  const el = PV.el = document.createElement('div'); el.id = 'pdfv'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'PDF importé');
  el.innerHTML = '<div class="pvh">' + I.doc + '<b class="sp">' + esc(PV.name) + '</b><span class="pvn"></span><button class="ib pvx" data-pv="plein" aria-label="PDF en plein écran"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/></svg></button><button class="ib" data-pv="x" aria-label="Fermer le PDF">' + I.x + '</button></div><div class="pvw">' + docPvTxt(L.pdf) + '</div><div class="pvs"><div class="pvp"><div class="pvl">Affichage du PDF…</div></div></div><button class="pvr" data-pv="back">' + I.left + 'Retour à la fiche</button><div class="pvb" role="separator" tabindex="0" aria-orientation="horizontal" aria-valuemin="22" aria-valuemax="72" aria-label="Agrandir ou réduire le PDF"></div>';
  document.documentElement.appendChild(el); // hors du body : pas touché par le zoom de la page
  const b = PV.btn = document.createElement('button'); b.id = 'pdfb'; b.setAttribute('aria-label', 'Voir le PDF'); b.innerHTML = I.doc + '<span>PDF</span>'; b.dataset.pv = 'open';
  document.documentElement.appendChild(b);
  pvBind(el); pvBarre(el.querySelector('.pvb')); PV.split = pvWide();
  import(new URL('./pdf/lecteur.js?v=' + APP_V, document.baseURI).href).then(async m => { const f = L.pdf.file, pre = PVPRE.get(f); PVPRE.delete(f); const r = pre && await pre; return r && r.ok ? r : m.rendre(f, pvLarg()); }).then(r => {
    if (!PV || PV.L !== L) return;
    if (!r || !r.ok) { el.querySelector('.pvp').innerHTML = '<div class="pvl">Impossible d\'afficher ce PDF' + (r && r.err === 'module' ? ' (hors ligne ?)' : '') + '. Les valeurs lues restent dans la fiche.</div>'; return; }
    PV.pages = r.pages.map(pg => { const u = URL.createObjectURL(pg.img); PV.urls.push(u); return {...pg, url: u}; });
    el.querySelector('.pvn').textContent = PV.pages.length > 1 ? PV.pages.length + ' pages' : '';
    el.querySelector('.pvp').innerHTML = PV.pages.map((pg, i) => '<div class="pvg" data-i="' + i + '" style="aspect-ratio:' + pg.w + '/' + pg.h + '"><img src="' + pg.url + '" alt="Page ' + (i + 1) + '" draggable="false"><div class="pvo"></div></div>').join('');
    pvMark(true);
  }).catch(() => { if (PV && PV.L === L) el.querySelector('.pvp').innerHTML = '<div class="pvl">Impossible d\'afficher ce PDF.</div>'; });
}
// V24.29 écran partagé : la fiche s'ouvre sur les champs à vérifier (le mot « Rempli avec le bulletin » reste juste au-dessus)
function pvDebut() {
  const P = PV, l = P && P.bas && P.L.el ? [...P.L.el.querySelectorAll('input[data-f]')] : [], f = P && P.L.pdfDeb;
  const i = l.find(x => x.dataset.f === (f || 'heuresb')) || l.find(x => pvLab(x.dataset.f)), b = i && i.closest('.bd'); if (!b) return;
  b.scrollTop += ((i.closest('.fld') || i).getBoundingClientRect().top - b.getBoundingClientRect().top - 8) / (parseFloat(document.body.style.zoom) || 1);
}
function pvEnd() {
  const P = PV; PV = null; if (!P) return;
  document.documentElement.classList.remove('pdfs');
  const done = () => { P.el.remove(); P.btn.remove(); for (const u of P.urls) URL.revokeObjectURL(u); };
  clearTimeout(P.tc); if (P.L) { P.L.pdf = null; if (P.L.el && LAYERS.includes(P.L)) P.L.el.classList.remove('pvbas', 'pvclav'); } // fiche en train de se fermer : elle garde sa place
  if (P.split && !RM() && P.el.isConnected) { P.el.animate([{transform: 'none'}, {transform: P.bas ? 'translateY(-100%)' : 'translateX(-100%)'}], {duration: 260, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards'}).onfinish = done; }
  else done();
}
// place : panneau de gauche (grand écran, téléphone à l'horizontale), écran partagé (V24.27, téléphone : PDF en haut, fiche en bas) ou plein écran ;
// P.bas = écran partagé ; croix = rangé dans le rond « PDF »
function pvLayout() {
  const P = PV, wide = pvWide(), bas = !wide && !P.full && !P.hidden, html = document.documentElement, was = html.classList.contains('pdfs');
  P.bas = bas; P.split = wide || bas; html.classList.toggle('pdfs', wide); P.el.classList.toggle('full', !wide && P.full); P.el.classList.toggle('side', wide); P.el.classList.toggle('haut', bas);
  if (P.L.el) { P.L.el.classList.toggle('pvbas', bas); if (!bas) P.L.el.classList.remove('pvclav'); }
  P.btn.style.display = wide || !P.hidden ? 'none' : '';
  const ft = P.L.el && P.L.el.querySelector('.ft'); P.btn.style.bottom = ((ft ? ft.getBoundingClientRect().height : 0) + 16) + 'px';
  pvPose();
  if (wide && !was && !RM()) { P.el.animate([{transform: 'translateX(-100%)'}, {transform: 'none'}], {duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)'}); } // le PDF arrive par la gauche, l'appli glisse vers la droite (transition CSS)
}
// V24.27 hauteurs de l'écran partagé. Le clavier du téléphone couvre la page sans la redimensionner : visualViewport donne la partie encore visible,
// les deux moitiés s'y resserrent (titre et boutons de la fiche cachés, .pvclav) et le champ choisi reste sous les yeux
let PV_PART = .46; // part de l'écran pour le PDF, réglée avec la barre
const pvChampOn = () => { const a = document.activeElement; return PV && PV.L.el && a && PV.L.el.contains(a) && a.matches('input:not([type=checkbox]):not([type=radio]),textarea') ? a : null; };
// V24.65 fenêtre du SIRET (.sirv, .sirw) : le document laisse la place de la lire en entier, avertissement compris ; la barre tirée à la main reste où on l'a mise (P.tire)
function pvPart(P, H) {
  const w = !P.tire && P.L.el && P.L.el.querySelector('.sirv,.sirw'); if (!w) return PV_PART;
  const h = q => { const e = w.querySelector(q); return e ? e.getBoundingClientRect().height : 0; };
  return Math.max(.18, Math.min(PV_PART, 1 - (h('.hd') + h('.bd>.in') + h('.ft') + 1) / H));
}
function pvPose() {
  const P = PV; if (!P || !P.bas) return;
  const vv = window.visualViewport, H = innerHeight, S = document.documentElement.style; if (vv && vv.scale > 1.05) return; // page agrandie à deux doigts : rien ne bouge
  if (P.w !== innerWidth) { P.w = innerWidth; P.hm = 0; } P.hm = Math.max(P.hm, H);
  const vu = vv ? Math.min(H, vv.height) : H, clav = !!pvChampOn() && P.hm - vu > 140, top = clav && vv ? Math.max(0, vv.offsetTop) : 0;
  const part = clav ? PV_PART : pvPart(P, H), h = Math.round(clav ? Math.max(130, vu * Math.min(.55, part)) : H * part), k = clav ? Math.max(0, Math.round(H - top - vu)) : 0;
  S.setProperty('--pvz', document.body.style.zoom || 1); S.setProperty('--pvt', top + 'px'); S.setProperty('--pvh', h + 'px'); S.setProperty('--pvk', k + 'px');
  P.L.el.classList.toggle('pvclav', clav);
  const m = P.el.querySelector('.pvb'); m.setAttribute('aria-valuenow', Math.round(part * 100));
  if (clav !== !!P.clav || ((clav || part !== PV_PART) && h !== P.h)) { clearTimeout(P.tc); P.tc = setTimeout(() => { if (PV !== P || !P.bas) return; pvChamp(); if (P.field) pvGoTo(P.field, false, P.fieldN); }, 90); } // le clavier s'ouvre en plusieurs étapes
  P.clav = clav; P.h = h;
}
// clavier ouvert : le champ choisi est amené en haut de la partie visible de la fiche
function pvChamp() {
  const i = pvChampOn(), b = i && PV.clav && i.closest('.bd'); if (!b) return;
  const r = (i.closest('.fld') || i).getBoundingClientRect(), s = b.getBoundingClientRect(); b.scrollTop += (r.top - s.top - 8) / (parseFloat(document.body.style.zoom) || 1);
}
if (window.visualViewport) for (const t of ['resize', 'scroll']) visualViewport.addEventListener(t, pvPose);
// barre entre le PDF et la fiche : à glisser ; double appui = taille de départ ; flèches au clavier
function pvBarre(b) {
  let y0 = null, h0 = 0; const pose = h => { if (PV) PV.tire = true; PV_PART = Math.max(.22, Math.min(.72, h / innerHeight)); pvPose(); };
  b.addEventListener('pointerdown', e => { if (PV && PV.clav) document.activeElement.blur(); b.setPointerCapture(e.pointerId); y0 = e.clientY; h0 = (PV && PV.h) || PV_PART * innerHeight; });
  b.addEventListener('pointermove', e => { if (y0 !== null) pose(h0 + e.clientY - y0); });
  for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, () => { if (y0 === null) return; y0 = null; if (PV && PV.field) pvGoTo(PV.field, false, PV.fieldN); });
  b.addEventListener('dblclick', () => { pose(.46 * innerHeight); if (PV) { PV.tire = false; pvPose(); } });
  b.addEventListener('keydown', e => { const d = {ArrowUp: -.05, ArrowDown: .05}[e.key]; if (d) { e.preventDefault(); pose((PV_PART + d) * innerHeight); } });
}
// plein écran depuis l'écran partagé, et retour
function pvPlein() {
  const P = PV; if (!P || !P.bas) return; if (document.activeElement) document.activeElement.blur();
  const h = P.el.offsetHeight; P.full = true; P.scrollTo = true; pvLayout(); pvMark(); bkSync();
  if (!RM()) P.el.animate([{clipPath: 'inset(0 0 ' + (innerHeight - h) + 'px 0)'}, {clipPath: 'inset(0)'}], {duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)'});
}
// valeurs de la fiche retrouvées dans le PDF : surlignées en vert fluo, celle du champ choisi en jaune fluo (V24.90 ; V22.4, plus de cadres)
function pvNorm(t) { return String(t || '').replace(/[\s\u00a0\u202f€]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(/^(-?\d+)\.(\d{1,2}-?)$/, '$1,$2').toLowerCase(); } // V22.27 « 1500.00 » (point décimal) = « 1500,00 »
function pvCands(k, v) {
  v = String(v || '').trim(); if (!v) return [];
  if (/^\d{4}-\d\d-\d\d$/.test(v)) { const [y, m, d] = v.split('-'); return [d + '/' + m + '/' + y, d + '.' + m + '.' + y, d + '/' + m + '/' + y.slice(2)]; }
  const n = num(v); if (!(n >= 0)) return []; // V22.27 zéro aussi (HS défiscalisées, impôt : 0,00), mais seulement à côté de son intitulé (pvFind)
  const f2 = n.toFixed(2).replace('.', ','), out = [f2];
  if (Number.isInteger(n)) out.push(String(n), n + ',0');
  return out.map(pvNorm);
}
// V22.2 un même montant peut être écrit plusieurs fois (net social = net avant impôt = net payé, colonnes Base / Montant / Cumul) :
// on garde celui dont l'intitulé correspond au champ, sur la même ligne à gauche (ou dans le même texte), sinon juste au-dessus
const PV_LBL = {netai: /avant(l'?)?(imp|ir)/, net: /avant(l'?)?(imp|ir)/, netpaye: /netpay(?!eravant)|payeen|netverse|netapayer(?!avant)|apayer(?!avant)|salari/, netap: /netapayertotal|apres|netpay/,
  netimp: /imposable|netmois|netfiscal/, nimp: /imposable/, brutb: /brut|b[a-z]{3}imposable/, brut: /brut|b[a-z]{3}imposable/, // V22.27 « BAUT IMPOSABLE » (OCR)
  heuresb: /heure/, hsex: /exoner|defiscal|hs\/hc|hc\/hs/, depass: /depassement/,
  reglement: /paiement|reglement|payele|versele|datedepaie/, d: /regle|paiement/, ajn: /journali|allocation/, sr: /reference/, nh: /heure/,
  debut: /indemnisable|debut|apartir/, fct: /contrat/, fcp: /conges/, fsal: /salaire/};
// V22.3 sans accents ni espaces : certains bulletins coupent les mots du texte (« Mont ant net im posable »)
const pvTxt = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '');
// V24.30 le même montant peut être écrit pour le mois et pour l'année (« Net imposable annuel », « Net imposable mensuel ») : celui du mois d'abord
const pvAn = t => /annuel|annee|cumul/.test(t) && !/mensuel|mois/.test(t) ? .4 : 0;
// intitulé entier au-dessus d'une valeur : l'OCR rend un mot par texte, et seul celui du milieu (« imposable ») est juste au-dessus
function pvTete(pg, it) {
  const T = pg.items.filter(x => x !== it && x.y + x.h <= it.y + it.h * .2 && it.y - (x.y + x.h) < it.h * 3 && x.x < it.x + it.w && x.x + x.w > it.x), W = PV.pages.length && pg.w && pg.h ? pg.h / pg.w : 1.414;
  for (let i = 0; i < T.length; i++) for (const x of pg.items) if (!T.includes(x) && x !== it && Math.abs(x.y + x.h / 2 - T[i].y - T[i].h / 2) < T[i].h * .5 && Math.max(x.x, T[i].x) - Math.min(x.x + x.w, T[i].x + T[i].w) < T[i].h * W * .6) T.push(x);
  return T.sort((a, b) => a.y - b.y || a.x - b.x).map(x => pvTxt(x.s)).join('');
}
function pvScore(pg, it, re, z) {
  if (!re) return 0;
  const cy = it.y + it.h / 2, own = pvTxt(z ? z.av : String(it.s || '').replace(/[\d\s.,€%-]+$/, ''));
  // V22.3 un intitulé peut être un texte très large (espaces de fin) : on regarde où il commence, pas où il finit
  const row = pg.items.filter(x => x !== it && Math.abs(x.y + x.h / 2 - cy) < Math.max(x.h, it.h) * .6 && (x.x + x.w <= it.x + it.w * .2 || (x.x < it.x - it.w * .3 && /[a-z]{3}/.test(pvTxt(x.s))))).map(x => pvTxt(x.s)).join(''); // V22.27 sans séparateur : l'OCR rend un mot par texte (« avant » « impôt »)
  if (re.test(own) || re.test(row)) return 3 - pvAn(own + row);
  // au-dessus : un titre de colonne ou de case, centré à peu près sur la valeur (pas l'intitulé d'une ligne plus haut qui part de la gauche)
  const above = pg.items.filter(x => x !== it && x.y + x.h <= it.y + it.h * .2 && it.y - (x.y + x.h) < it.h * 3 && x.x < it.x + it.w && x.x + x.w > it.x && Math.abs(x.x + x.w / 2 - (it.x + it.w / 2)) < it.w * 2 + .05).map(x => pvTxt(x.s)).join('');
  if (re.test(above)) return 2 - pvAn(pvTete(pg, it));
  // V22.27 case : intitulé en haut à gauche, montant en bas à droite (« NET À PAYER AU SALARIÉ … 512,40 »)
  const coin = pg.items.filter(x => x !== it && x.y + x.h <= it.y + it.h * .5 && it.y - (x.y + x.h) < it.h * 3.5 && x.x < it.x && it.x - (x.x + x.w) < .15).map(x => pvTxt(x.s)).join('');
  return re.test(coin) ? 1 - pvAn(coin) : 0;
}
// meilleure place d'une valeur dans tout le PDF : {pi, it} ou null ; skip = textes déjà pris pour ce champ (sommes)
// avoid = textes déjà encadrés pour un autre champ : un même montant (net avant impôt = net payé) va sur une autre occurrence s'il y en a une
// V22.4 un texte déjà encadré, ou un autre texte de la MÊME ligne (colonnes Base / Montant) : c'est le même montant
function pvTaken(pg, it, avoid) {
  if (avoid.has(it)) return true;
  const cy = it.y + it.h / 2;
  for (const x of avoid) if (pg.items.includes(x) && Math.abs(x.y + x.h / 2 - cy) < Math.max(x.h, it.h) * .6) return true;
  return false;
}
// V24.21 date de règlement au milieu d'une phrase (« Paiement le 30/09/2026 par virement ») : sa place dans le texte (parts de la largeur) et les mots juste avant elle
function pvDans(s, v, re) {
  const [y, m, d] = v.split('-'), g = new RegExp('(^|\\D)(' + d + '\\s?[/.-]\\s?' + m + '\\s?[/.-]\\s?(?:' + y.slice(0, 2) + ')?' + y.slice(2) + ')(?!\\d)', 'g');
  let z = null, r;
  while ((r = g.exec(s))) {
    const a = s.slice(0, r.index + r[1].length), av = a.replace(/.*\d/, ''), lab = re.test(pvTxt(av)); if (z && !lab) continue;
    const c = document.createElement('canvas').getContext('2d'); c.font = '20px Arial, sans-serif';
    const l = c.measureText(s).width || 1; z = {x: c.measureText(a).width / l, w: c.measureText(r[2]).width / l, av}; if (lab) break;
  }
  return z;
}
// V24.58 SIRET : 14 chiffres d'un seul tenant, avec des espaces, au milieu d'un texte (« Siret : … Code Naf ») ou en plusieurs morceaux (SIREN et NIC dans deux cases)
function pvSiret(v) {
  const ch = s => String(s || '').replace(/[oO]/g, '0').replace(/[Il|]/g, '1'), re = new RegExp('(?<!\\d)' + v.split('').join('[\\s.]*') + '(?!\\d)');
  for (let pi = 0; pi < PV.pages.length; pi++) {
    const T = PV.pages[pi].items;
    for (const it of T) {
      const m = ch(it.s).match(re); if (!m) continue;
      const c = document.createElement('canvas').getContext('2d'); c.font = '20px Arial, sans-serif';
      const l = c.measureText(it.s).width || 1, a = it.s.slice(0, m.index); return {pi, it, z: {x: c.measureText(a).width / l, w: c.measureText(it.s.slice(m.index, m.index + m[0].length)).width / l, av: a}, seul: /[a-z]{3}/i.test(a)};
    }
    for (const it of T) {
      let s = ch(it.s).replace(/[\s.]/g, ''), x1 = it.x + it.w; if (!/^\d+$/.test(s) || !v.startsWith(s)) continue;
      const cy = it.y + it.h / 2, R = T.filter(x => x.x > it.x && Math.abs(x.y + x.h / 2 - cy) < Math.max(x.h, it.h) * .6).sort((a, b) => a.x - b.x);
      for (const x of R) { const t = ch(x.s).replace(/[\s.]/g, ''); if (!t) continue; if (!v.startsWith(s + t)) break; s += t; x1 = x.x + x.w; if (s === v) return {pi, it: {...it, s: v, w: x1 - it.x}}; }
    }
  }
  return null;
}
function pvFind(k, v, skip, avoid) {
  if (k === 'siret') { v = siretNet(v); return v.length === 14 ? pvSiret(v) : null; }
  const C = pvCands(k, v); if (!C.length) return null;
  const re = PV_LBL[String(k).replace(/^b\.\d+\./, '')];
  // V24.21 date de règlement saisie à la main : repérée seulement à côté d'un intitulé de paiement (« Sortie : 12/09/2026 » n'en est pas un)
  const reg = k === 'reglement', B = PV.L.F && PV.L.F.bul, main = reg && !(B && B.paye === v);
  // V24.30 capture : virgule du montant perdue à la lecture (« 24500 » pour 245,00), ou date dont l'année est mal lue ; seulement si le reste concorde
  const ocr = !!(B && B.files), nu = ocr && !reg && /^\d{2,},\d\d$/.test(C[0]) ? C[0].replace(',', '') : '', jm = ocr && reg ? C[0].slice(0, 5).replace('/', '') + '20' : '';
  let best = null; const zero = num(v) === 0;
  PV.pages.forEach((pg, pi) => {
    for (const it of pg.items) {
      if (skip && skip.includes(it)) continue;
      const n = pvNorm(it.s); let z = null, flou = false;
      if (!(C.includes(n) || C.includes(n.replace(/(jours?|j|heures?|h)$/, '')) || C.includes(n.replace(/[^\d,]+$/, '')) || C.some(c => c.length >= 4 && n.endsWith(c) && !/\d$/.test(n.slice(0, -c.length)))) && !(z = reg && pvDans(it.s, v, re)) && !(flou = nu ? n.replace(/\D/g, '') === nu : !!jm && /^\d\d\D?\d\d\D?\d{4}$/.test(n) && n.replace(/\D/g, '').startsWith(jm))) continue; // V22.32 « 48,00 » n'est pas « 8,00 » ; « 8,00] » (trait de case lu par l'OCR) l'est
      const s0 = pvScore(pg, it, re, z); if ((zero || main || z || (flou && !reg)) && !s0) continue; // un zéro sans son intitulé : pas sûr
      const sc = s0 * 2 - (flou ? .3 : 0) + (avoid && pvTaken(pg, it, avoid) ? 0 : 1);
      if (!best || sc > best.sc) best = {pi, it, sc, z: z || (reg && !C.includes(n) ? pvDans(it.s, v, re) : null) /* V24.26 « 30/04/26 par virement » : la date seule */, seul: reg && re.test(pvTxt(z ? z.av : it.s))}; // à égalité, le premier trouvé (page, puis ordre du texte)
    }
  });
  return best;
}
function pvMark(first) {
  const P = PV; if (!P || !P.pages || !P.L.el) return;
  if ((P.L.F && P.L.F.sir) || (first && P.L.sirVu)) { P.field = 'siret'; P.fieldN = 0; } // V24.58 SIRET à valider : le PDF va dessus
  // V22.4 fiche d'un contrat : le brut estimé n'est jamais lu dans le PDF, seul le brut du bulletin est repéré
  const vals = [], fb = !!P.L.el.querySelector('input[data-f="brutb"]'); P.L.el.querySelectorAll('input[data-f]').forEach(i => { if (pvLab(i.dataset.f) && !(fb && i.dataset.f === 'brut')) vals.push([i.dataset.f, i.value]); });
  // V22.4 un montant du PDF n'a qu'un cadre : deux champs de même valeur et de même intitulé (brut estimé du contrat = brut du bulletin) le partagent
  const hit = {}, boxes = [], taken = new Set(), same = {};
  for (const [k, v] of vals) {
    // V22.2 champ rempli par une somme (phrase « Somme de … » affichée) : un cadre numéroté par montant additionné
    const src = P.L.pdfSrc && P.L.pdfSrc[k] && P.L.el.querySelector('[data-f="' + k + '"] ~ .sumh') ? P.L.pdfSrc[k] : null;
    const re = PV_LBL[String(k).replace(/^b\.\d+\./, '')], sig = !src && pvCands(k, v)[0] ? pvCands(k, v)[0] + '|' + (re ? re.source : k) : '';
    if (sig && same[sig]) { same[sig].keys.push(k); hit[k] = 1; continue; }
    const list = src ? src.map((x, j) => [fN(x, 2), j + 1]) : [[v, 0]], used = [];
    for (const [vv, n] of list) {
      const b = pvFind(k, vv, used, taken); if (!b) continue;
      used.push(b.it); hit[k] = (hit[k] || 0) + 1;
      const d = !n && boxes.find(x => x.it === b.it && !x.n); // aucune autre place pour ce montant : cadre partagé plutôt que deux cadres l'un sur l'autre
      if (d) { d.keys.push(k); continue; }
      taken.add(b.it); const o = {pi: b.pi, it: b.it, n, keys: [k], seul: b.seul, ...(b.z && {x: b.it.x + b.z.x * b.it.w, w: b.z.w * b.it.w})}; boxes.push(o); if (sig) same[sig] = o;
    }
  }
  const html = P.pages.map(() => '');
  // V22.4 repère sans cadre : surbrillance derrière la valeur (comme un surligneur), qui ne déborde pas sur les lignes voisines ;
  // le numéro d'une somme est posé à gauche de la valeur, sur la même ligne
  for (const {pi, it, n, keys, x = it.x, w = it.w} of boxes) html[pi] += '<i class="' + (keys.includes(P.field) && (!P.fieldN || n === P.fieldN) ? 'cur' : '') + '" data-k="' + keys.join(' ') + '" style="left:' + (x * 100 - .3) + '%;top:' + (it.y * 100) + '%;width:' + (w * 100 + .6) + '%;height:' + (it.h * 100) + '%">' + (n ? '<b>' + n + '</b>' : '') + '</i>';
  P.boxes = boxes;
  P.el.querySelectorAll('.pvg').forEach((g, pi) => { g.querySelector('.pvo').innerHTML = html[pi] || ''; });
  const lab = P.el.querySelector('.pvc'); if (lab) lab.remove();
  // écran partagé : pas de bulle par-dessus le PDF, sauf valeur pas trouvée
  const lb = P.field && pvLab(P.field), nb = P.field ? P.el.querySelectorAll('.pvo i[data-k~="' + P.field + '"] b').length : 0;
  if (lb && !(P.bas && hit[P.field])) P.el.querySelector('.pvs').insertAdjacentHTML('beforebegin', '<div class="pvc">' + (!hit[P.field] ? lb + ' : valeur pas trouvée dans le PDF' : nb > 1 && P.fieldN ? lb + ' : montant ' + P.fieldN + ' sur ' + nb : nb > 1 ? lb + ' : somme des cadres ' + Array.from({length: nb}, (_, j) => j + 1).join(' + ') : 'Centré sur ' + lb) + (P.bas ? '' : ' · pincer, glisser') + '</div>');
  if (first || P.scrollTo) { P.scrollTo = false; pvGoTo(P.field, !first, P.fieldN); }
  pvChips();
}
// V22.12 pastille du montant choisi allumée dans la fiche
function pvChips() { const P = PV; if (!P || !P.L.el) return; P.L.el.querySelectorAll('input[data-f]').forEach(i => i.classList.toggle('pvsel', !!P.sel && i.dataset.f === P.sel)); P.L.el.querySelectorAll('.sumc').forEach(c => { const i = c.closest('.fld') && c.closest('.fld').querySelector('input[data-f]'); c.classList.toggle('on', !!i && i.dataset.f === P.field && +c.dataset.pvn === P.fieldN); }); }
// V22.2 phrase sous un champ rempli en additionnant des montants du PDF (tant que la valeur n'a pas été changée)
function sumH(l, v) {
  if (!l || l.length < 2 || Math.abs(num(v) - l.reduce((a, b) => a + b, 0)) > .005) return '';
  // V22.12 chaque montant est une pastille numérotée comme son repère dans le PDF : la toucher y amène la visionneuse
  return '<span class="hint sumh">' + I.doc + 'Somme de ' + l.length + ' montants du PDF :</span><span class="sumcs">' + l.map((x, j) => (j ? '<span class="sumplus">+</span>' : '') + '<button type="button" class="sumc" data-pvn="' + (j + 1) + '" aria-label="Voir le montant ' + (j + 1) + ' dans le PDF"><b>' + (j + 1) + '</b>' + fN(x, 2) + '</button>').join('') + '</span>';
}
// V22.8 en touchant un champ, le PDF zoome sur sa ligne : juste assez pour garder l'intitulé ET le montant à l'écran (×2 au plus) ;
// au champ suivant on reste zoomé (nouveau calcul), pincer ou double appui remet la page entière
const PV_ZMAX = 2;
// V22.11 l'intitulé est le texte à lettres le PLUS PROCHE à gauche (pas le plus à gauche de la ligne : dans les cases du bas
// d'une attestation, la ligne traverse plusieurs cases et le zoom retombait à 100 %), étendu aux mots collés à sa gauche
function pvRow(pg, it, seul) { // seul : l'intitulé est dans le texte même (V24.21, date de règlement)
  if (seul) return {x0: it.x, x1: it.x + it.w};
  const cy = it.y + it.h / 2, row = pg.items.filter(x => x !== it && Math.abs(x.y + x.h / 2 - cy) < Math.max(x.h, it.h) * .6 && x.x < it.x);
  let lab = null; for (const x of row) if (/[a-z]{3}/.test(pvTxt(x.s)) && (!lab || x.x + x.w > lab.x + lab.w)) lab = x;
  if (!lab) return {x0: it.x, x1: it.x + it.w};
  let x0 = lab.x, more = true;
  while (more) { more = false; for (const x of row) if (x.x < x0 && x.x + x.w >= x0 - .015) { x0 = x.x; more = true; } }
  return {x0, x1: it.x + it.w};
}
function pvZoomFor(k, bx) {
  const P = PV; bx = bx || P.boxes && P.boxes.find(x => x.keys.includes(k)); if (!bx) return P.z;
  const sc = P.el.querySelector('.pvs'), g = P.el.querySelector('.pvg'); if (!g) return P.z;
  const {x0, x1} = pvRow(P.pages[bx.pi], bx.it, bx.seul), w1 = g.getBoundingClientRect().width / P.z; // largeur de la page à 100 %
  const z = Math.min(PV_ZMAX, sc.clientWidth * .92 / Math.max(.05, x1 - x0 + .02) / w1);
  return z < 1.1 ? 1 : z;
}
function pvGoTo(k, pulse, n) {
  const P = PV; if (!P) return;
  const b = k && (n && [...P.el.querySelectorAll('.pvo i[data-k~="' + k + '"]')].find(x => x.querySelector('b') && +x.querySelector('b').textContent === n) || P.el.querySelector('.pvo i[data-k~="' + k + '"]')), sc = P.el.querySelector('.pvs'), pp = P.el.querySelector('.pvp');
  if (!b) return;
  const bx = P.boxes && (n && P.boxes.find(x => x.keys.includes(k) && x.n === n) || P.boxes.find(x => x.keys.includes(k))), row = bx ? pvRow(P.pages[bx.pi], bx.it, bx.seul) : null, g = b.closest('.pvg');
  // place : milieu de la ligne (de l'intitulé au montant) au centre, à la hauteur du montant
  const aim = () => { const r = b.getBoundingClientRect(), s = sc.getBoundingClientRect(), gr = g.getBoundingClientRect(), cx = row ? gr.left + gr.width * (row.x0 + row.x1) / 2 : r.left + r.width / 2;
    return {top: Math.max(0, sc.scrollTop + r.top - s.top - (s.height - r.height) / 2), left: Math.max(0, sc.scrollLeft + cx - s.left - s.width / 2)}; };
  // V24.38 les deux boutons ronds passent en bas du PDF si la valeur choisie finit dessous (haut de page : le défilement ne peut pas la centrer)
  const btns = a => { const r = b.getBoundingClientRect(), s = sc.getBoundingClientRect(), x = r.right - s.left + sc.scrollLeft - Math.min(a.left, sc.scrollWidth - sc.clientWidth), y = r.top - s.top + sc.scrollTop - a.top; P.el.classList.toggle('pvhb', P.bas && y < 58 && x > sc.clientWidth - 112); };
  const z1 = pvZoomFor(k, bx), z0 = P.z, pulseIt = () => { if (pulse && !RM()) (n ? [b] : P.el.querySelectorAll('.pvo i[data-k~="' + k + '"]')).forEach(x => x.animate([{opacity: 1}, {opacity: .25}, {opacity: 1}], {duration: 700, easing: 'ease-in-out'})); };
  if (P.zAnim) cancelAnimationFrame(P.zAnim);
  if (Math.abs(z1 - z0) < .02 || RM()) {
    if (Math.abs(z1 - z0) >= .02) { P.z = z1; pp.style.width = (z1 * 100) + '%'; }
    const a = aim(); btns(a); sc.scrollTo({...a, behavior: RM() ? 'auto' : 'smooth'}); return pulseIt();
  }
  // zoom et déplacement ensemble, en 500 ms (V22.11 : plus lent qu'avant, départ et arrivée en douceur)
  const t0 = performance.now(), st = {top: sc.scrollTop, left: sc.scrollLeft}, ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const step = now => {
    const t = Math.min(1, (now - t0) / 500), e = ease(t), z = z0 + (z1 - z0) * e;
    P.z = z; pp.style.width = (z * 100) + '%';
    const a = aim(); sc.scrollTop = st.top + (a.top - st.top) * e; sc.scrollLeft = st.left + (a.left - st.left) * e;
    if (t < 1) P.zAnim = requestAnimationFrame(step); else { P.zAnim = 0; const f = aim(); sc.scrollTop = f.top; sc.scrollLeft = f.left; btns(f); pulseIt(); }
  };
  P.zAnim = requestAnimationFrame(step);
}
function pvOpen() { // rond « PDF » : le PDF revient (à gauche, ou en haut sur téléphone)
  const P = PV; if (!P) return;
  P.hidden = P.full = false; P.scrollTo = true; pvLayout(); pvMark(); bkSync();
  if (P.bas && !RM()) P.el.animate([{transform: 'translateY(-100%)'}, {transform: 'none'}], {duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)'});
}
function pvClose() { const P = PV; if (!P || !P.full) return; P.full = false; P.scrollTo = true; pvLayout(); pvMark(); bkSync(); } // fin du plein écran : retour à l'écran partagé
function pvBind(el) {
  // zoom à deux doigts et double appui ; le défilement reste celui du navigateur
  const sc = el.querySelector('.pvs'), pp = el.querySelector('.pvp');
  let d0 = 0, z0 = 1, lastTap = 0;
  const setZ = (z, cx, cy) => { const P = PV; if (!P) return; if (P.zAnim) { cancelAnimationFrame(P.zAnim); P.zAnim = 0; } z = Math.max(1, Math.min(4, z)); const r = sc.getBoundingClientRect(), k = z / P.z, x = cx - r.left + sc.scrollLeft, y = cy - r.top + sc.scrollTop; P.z = z; pp.style.width = (z * 100) + '%'; sc.scrollLeft = x * k - (cx - r.left); sc.scrollTop = y * k - (cy - r.top); };
  const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  sc.addEventListener('touchstart', e => { if (e.touches.length === 2) { d0 = dist(e.touches); z0 = PV ? PV.z : 1; } else if (e.touches.length === 1) { const now = Date.now(); if (now - lastTap < 280 && PV) { e.preventDefault(); setZ(PV.z > 1.4 ? 1 : 2.5, e.touches[0].clientX, e.touches[0].clientY); } lastTap = now; } }, {passive: false});
  sc.addEventListener('touchmove', e => { if (e.touches.length === 2 && d0) { e.preventDefault(); const t = e.touches; setZ(z0 * dist(t) / d0, (t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2); } }, {passive: false});
  sc.addEventListener('touchend', e => { if (e.touches.length < 2) d0 = 0; });
  sc.addEventListener('wheel', e => { if (e.ctrlKey && PV) { e.preventDefault(); setZ(PV.z * Math.exp(-e.deltaY / 200), e.clientX, e.clientY); } }, {passive: false}); // pavé tactile / Ctrl + molette
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-pv]'); if (!b || !PV) return;
  e.preventDefault(); e.stopPropagation();
  const k = b.dataset.pv;
  if (k === 'open') return pvOpen();
  if (k === 'back') return pvClose();
  if (k === 'plein') return pvPlein();
  if (k === 'x') { if (PV.full) return pvClose(); PV.hidden = true; return pvHide(); }
}, true);
// V22.12 pastille d'un montant additionné : le champ garde le focus (pas de retour à la page entière), le PDF va à ce montant
document.addEventListener('pointerdown', e => { if (PV && e.target.closest && e.target.closest('.sumc')) e.preventDefault(); }, true);
document.addEventListener('click', e => {
  const c = e.target.closest && e.target.closest('.sumc'), P = PV; if (!c || !P || !P.L.el || !P.L.el.contains(c)) return;
  const i = c.closest('.fld') && c.closest('.fld').querySelector('input[data-f]'); if (!i || !pvLab(i.dataset.f)) return;
  e.preventDefault(); e.stopPropagation();
  P.field = i.dataset.f; P.fieldN = +c.dataset.pvn;
  if (P.hidden) { P.hidden = false; pvLayout(); }
  if (P.split) { pvMark(); pvGoTo(P.field, true, P.fieldN); } else pvOpen();
}, true);
function pvHide() { const P = PV; if (!P) return; P.sel = null; pvChips(); if (!pvWide()) return pvLayout(); document.documentElement.classList.remove('pdfs'); P.el.classList.remove('side'); P.split = false; P.btn.style.display = ''; P.full = false; }
// champ choisi dans la fiche : le PDF va à sa valeur
// V24.28 téléphone : premier appui sur un champ dont la valeur est repérée dans le PDF = le PDF va à cette valeur, sans clavier (P.sel) ;
// second appui = saisie. Champ vide ou valeur pas trouvée : saisie tout de suite
let PV_TAP = null;
document.addEventListener('touchstart', e => { const t = e.touches; PV_TAP = t.length === 1 ? {x: t[0].clientX, y: t[0].clientY, t: Date.now()} : null; }, {passive: true, capture: true});
document.addEventListener('touchend', e => {
  const P = PV, T = PV_TAP, c = e.changedTouches[0]; PV_TAP = null;
  if (!P || !T || !P.split || !P.boxes || !P.L.el || !P.L.el.contains(e.target) || Math.min(innerWidth, innerHeight) >= 600 || Math.hypot(c.clientX - T.x, c.clientY - T.y) > 10 || Date.now() - T.t > 500) return;
  const i = e.target.matches('label[for]') ? document.getElementById(e.target.htmlFor) : e.target, f = i && i.matches('input[data-f]') && i.dataset.f;
  if (!f || !pvLab(f) || i === document.activeElement || P.sel === f || !P.boxes.some(x => x.keys.includes(f)) || !e.cancelable) return;
  e.preventDefault(); // ni curseur, ni clavier
  const a = pvChampOn(); if (a) a.blur(); // saisie en cours dans un autre champ : gardée, le clavier se ferme
  P.sel = P.field = f; P.fieldN = i.closest('.fld') && i.closest('.fld').querySelector('.sumc') ? 1 : 0; pvMark(); pvGoTo(f, true, P.fieldN);
  let vu = 1; try { vu = localStorage.getItem('507-pv-appui'); localStorage.setItem('507-pv-appui', '1'); } catch (x) {} if (!vu) toast('Touche encore ce champ pour le modifier', 2500);
}, {passive: false, capture: true});
document.addEventListener('focusin', () => { const P = PV; if (!P) return; if (P.sel) { P.sel = null; pvChips(); } if (P.bas) { pvPose(); pvChamp(); } });
document.addEventListener('focusout', () => { if (PV && PV.bas) setTimeout(pvPose, 60); });
document.addEventListener('focusin', e => {
  const P = PV, f = e.target && e.target.dataset && e.target.dataset.f; if (!P || !f || !P.L.el || !P.L.el.contains(e.target) || !pvLab(f)) return;
  if (P.field === f) return; P.field = f; P.fieldN = e.target.closest('.fld') && e.target.closest('.fld').querySelector('.sumc') ? 1 : 0; pvMark(); if (P.split || P.full) pvGoTo(f, true, P.fieldN); // V22.13 champ d'une somme : 1er montant choisi, pastille allumée
});
// V22.11 champ quitté (et pas pour un autre champ repéré dans le PDF) : retour en douceur à la page entière
document.addEventListener('focusout', e => {
  const P = PV, f = e.target && e.target.dataset && e.target.dataset.f; if (!P || !f || !pvLab(f)) return;
  setTimeout(() => { // un redessin de la fiche rend le focus au même champ juste après : on attend
    const Q = PV, a = document.activeElement, g = a && a.dataset && a.dataset.f;
    if (!Q || Q !== P || !Q.split || Q.sel || (g && pvLab(g) && Q.L.el && Q.L.el.contains(a))) return;
    Q.field = null; Q.fieldN = 0; pvMark(); pvZoomOut();
  }, 150);
});
function pvZoomOut() {
  const P = PV; if (!P || P.z <= 1.001) return;
  const sc = P.el.querySelector('.pvs'), pp = P.el.querySelector('.pvp');
  if (P.zAnim) cancelAnimationFrame(P.zAnim);
  const z0 = P.z, cx = (sc.scrollLeft + sc.clientWidth / 2) / z0, cy = (sc.scrollTop + sc.clientHeight / 2) / z0; // centre vu, ramené à 100 %
  const put = z => { P.z = z; pp.style.width = (z * 100) + '%'; sc.scrollLeft = Math.max(0, cx * z - sc.clientWidth / 2); sc.scrollTop = Math.max(0, cy * z - sc.clientHeight / 2); };
  if (RM()) return put(1);
  const t0 = performance.now(), ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const step = now => { const t = Math.min(1, (now - t0) / 500); put(z0 + (1 - z0) * ease(t)); P.zAnim = t < 1 ? requestAnimationFrame(step) : 0; };
  P.zAnim = requestAnimationFrame(step);
}
window.addEventListener('resize', () => { if (PV && !PV.hidden) pvLayout(); });
// V21 glisser-déposer : un PDF lâché sur une zone d'import est lu comme s'il avait été choisi avec le bouton
const DROP_A = new Set(['pdfImp', 'bulImp', 'pdfNotif', 'pdfCs', 'plImp']);
const dropZone = e => { const z = e.target && e.target.closest && e.target.closest('.pimp'); return z && DROP_A.has(z.dataset.a) ? z : null; };
const hasFiles = e => e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files');
let DROP_ON = null;
const dropOff = () => { if (DROP_ON) DROP_ON.classList.remove('drop'); DROP_ON = null; };
document.addEventListener('dragover', e => {
  if (!hasFiles(e)) return;
  e.preventDefault(); // jamais d'ouverture du PDF par le navigateur à la place de l'appli
  const z = dropZone(e); e.dataTransfer.dropEffect = z ? 'copy' : 'none';
  if (z !== DROP_ON) { dropOff(); if (z) { DROP_ON = z; z.classList.add('drop'); } }
});
document.addEventListener('dragleave', e => { if (DROP_ON && !DROP_ON.contains(e.relatedTarget)) dropOff(); });
document.addEventListener('drop', e => {
  if (!hasFiles(e)) return;
  e.preventDefault();
  const z = dropZone(e); dropOff(); if (!z) return;
  const fs = [...e.dataTransfer.files];
  if (fs.length > 1 && fs.every(estImg)) { PDF_DROP = fs; z.click(); PDF_DROP = null; return; } // V22.27 plusieurs captures : les pages d'un même bulletin
  if (fs.length !== 1) return toast(fs.length ? 'Un seul PDF à la fois (ou plusieurs captures d\'un même bulletin)' : 'Dépose un PDF ou une capture', 4000);
  const f = fs[0];
  if (!pdfOk(f)) return toast('« ' + pdfNom(f) + ' » n\'est ni un PDF ni une image', 4000); // V22.21 images acceptées
  if (f.size > 10 * 1024 * 1024) return toast('« ' + pdfNom(f) + ' » est trop lourd (10 Mo maximum)', 4000);
  PDF_DROP = f; z.click(); PDF_DROP = null; // même chemin que le bouton, sans la fenêtre de choix de fichier
});
document.addEventListener('dragend', dropOff);
