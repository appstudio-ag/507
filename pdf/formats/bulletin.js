// 507 · format « Bulletin de salaire » (intermittent, CDD d'usage)
// Chaque logiciel de paie a sa mise en page : on ne lit pas un modèle précis, on cherche les intitulés que tous les
// bulletins portent (« Net à payer avant impôt sur le revenu », « Montant net imposable », « Salaire brut »…) et le
// nombre qui les suit, ou qui est dans la même colonne d'un tableau.
// On ne garde que : employeur, dates travaillées, jours, heures, brut, nets, date de paiement, heures sup. exonérées
// et heures de dépassement, SIRET de l'employeur (V24.58). Nom, adresse, numéros (sécurité sociale, matricule, IBAN) ne sont jamais lus.
//
// Champs rendus : {type: 'bulletin', emp, du, au, jours, days: ['AAAA-MM-JJ'…] | null, hJour: {date: heures} | null,
//   heures, brut, netai, netimp, netpaye, pas, paiement, hsex, depass, depMot (V24.22 : part de depass écrite « dépassement » sur le bulletin), sansDate (V24.30 : case « Date de paiement » vide), siret ('' si pas trouvé), manque: [champs non trouvés], doute: [champs à vérifier] (V22.41), np (pages lues), autrePage (V24.33, pageManque), lien (V24.35, pages qui ne vont pas ensemble)}

const MOIS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
const sansAcc = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const p2 = n => String(n).padStart(2, '0');
const iso = (j, m, a) => +m >= 1 && +m <= 12 && +j >= 1 && +j <= new Date(Date.UTC(+a, +m, 0)).getUTCDate() && +a > 1990 ? a + '-' + p2(+m) + '-' + p2(+j) : ''; // V24.30 jour qui existe (l'OCR lit « 31/04 » pour « 31/01 »)
const jour = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5; // AAAA-MM-JJ → numéro de jour
const dateDe = n => new Date(n * 864e5).toISOString().slice(0, 10);
const r2 = x => Math.round(x * 100) / 100;

// ---------- nombres ----------
const D = '(\\d{2})[\\/.](\\d{2})[\\/.](\\d{4})'; // « 14/09/2026 » ou « 14.09.2026 »
// V24.26 année sur deux chiffres (« 18/04/26 ») écrite en entier
const DC = /(?<![\d\/.])(\d{2})\/(\d{2})\/(\d{2})(?!\d|[\/.]\d)/g;
const annees = s => s.replace(DC, (t, j, m, a) => iso(j, m, '20' + a) ? j + '/' + m + '/20' + a : t);
const NUM = /-?\d{1,3}(?:\.\d{3})+,\d+-?|-?\d{1,3}(?:[ ]\d{3})+(?:[.,]\d+)?-?|-?\d+(?:[.,]\d+)?-?/g; // « 1 204,70 », « 1.147,25 », « 35.5450 », « 5216- »
const nb = t => { const neg = /-/.test(t); const v = +t.replace(/[\s-]/g, '').replace(/\.(?=\d{3}(?:\.|,))/g, '').replace(',', '.'); return isFinite(v) ? (neg ? -v : v) : null; };
// montants d'un bout de ligne (avec décimales) ; sans les dates, les pourcentages et les codes
function montants(s) {
  const t = String(s || '').replace(/\d{1,2}([\/.])\d{1,2}\1\d{2,4}/g, ' ').replace(/\d+(?:[.,]\d+)?\s*%/g, ' ').replace(/\(([^)]*)\)/g, ' ');
  const out = (t.match(NUM) || []).filter(x => /[.,]\d/.test(x)).map(nb).filter(x => x != null);
  if (out.length) return out;
  // vieux bulletins imprimés sur formulaire : la virgule est un trait du cadre, le texte donne « 654 39 »
  const m = t.match(/(?:^|\s)(\d{1,6}) (\d{2})(?=\s|$)/);
  return m ? [+(m[1] + '.' + m[2])] : [];
}
// ligne faite seulement de montants (« 633,83 11 055,22 », « 579,60 € ») : leurs valeurs, sinon null
const seulsMontants = s => /^[-\d\s.,]+(?:\s*(?:€|eur(?:os)?))?$/i.test(String(s || '').trim()) ? montants(s) : null;
const seulNombre = s => /^[-\d\s.,]+(?:€|euros?)?$/i.test(String(s || '').trim()) && montants(s).length > 0;

// Mots « troués » : certains logiciels placent chaque lettre eux-mêmes, avec des largeurs de lettres fausses dans la police ;
// le texte lu a alors des espaces au milieu des mots (« Mont ant net im posable », « sourc e », « ex onérées »).
// On recolle les mots des intitulés cherchés ; les lettres suivies d'un trou servent ensuite à recoller le nom de l'employeur.
const MOTS = ['montant', 'montants', 'imposable', 'imposables', 'impot', 'impots', 'intitule', 'cotisations', 'cotisation', 'contributions', 'contribution',
  'sociales', 'sociale', 'social', 'employeur', 'source', 'exonerees', 'exoneree', 'exonerations', 'exoneration', 'complementaires', 'complementaire',
  'compl', 'suppl', 'supplementaires', 'cumul', 'cumuls', 'annuel', 'total', 'verse', 'allegement', 'allegements', 'remuneration', 'evolution', 'maladie',
  'chomage', 'preleve', 'prelevement', 'revenu', 'heures', 'payees', 'travaillees', 'declarees', 'paiement', 'reglement', 'periode', 'jours', 'salaire',
  'brute', 'payer', 'avant', 'fiscal', 'depassement', 'defiscalisees', 'majoration', 'forfait', 'taux', 'mensuel', 'paye', 'date', 'contrat', 'emploi'];
const ACC = {a: '[aàâ]', e: '[eéèêë]', i: '[iîï]', o: '[oô]', u: '[uùû]', c: '[cç]'};
const TROU = new RegExp('(?<!\\p{L})(?:' + MOTS.sort((x, y) => y.length - x.length).map(w => [...w].map(c => ACC[c] || c).join(' ?')).join('|') + ')(?!\\p{L})', 'giu');
const PETITS = /^(?:et|de|du|des|la|le|les|en|au|aux|sur|sous|pour|par|un|une|a|à)$/i; // vrais mots, à ne pas coller au précédent
function recolleur() {
  const avant = new Set(); // lettres suivies d'un trou dans ce bulletin
  const f = t => !/\p{L} \p{L}/u.test(t) ? t : t.replace(TROU, m => { if (!m.includes(' ')) return m; for (let i = m.indexOf(' '); i > 0; i = m.indexOf(' ', i + 1)) avant.add(m[i - 1].toLowerCase()); return m.replace(/ /g, ''); });
  f.avant = avant;
  return f;
}

export const reconnait = texte => /bulletin\W{0,2}de\W{0,2}(paie|sal\W?aire)/i.test(texte) || (/net\s+[àa]\s+payer/i.test(texte) && /brut|cotisations/i.test(texte));

// V24.30 ligne du détail des cotisations : inutile de la relire de près (captures)
export const detail = l => /^\W*(?:sante|securite sociale|complementaire|retraite|famille|assurance chomage|chomage|apec|agirc|accidents? du travail)\b/.test(sansAcc(l));

// V24.33 (V22.27) bulletin dont on n'a pas toutes les pages : {page: celle qui manque, sur: total ou 0, sure: c'est écrit sur le bulletin} ou null
// lignes : tout ce qui a été lu, np : nombre de pages lues. Écrit : « Page 1/2 », « 1/2 » seul en bout de ligne, « suite page suivante ».
// Sinon deviné, sur une seule page : pas de net, ou ni net imposable ni date de paiement (la suite est après), ou pas de brut, ni son intitulé (la première page manque).
export function pageManque(doc, lignes, np) {
  const vues = new Set(); let sur = 0;
  for (const l of lignes) {
    const m = l.match(/\b(?:pages?|feuillet|folio|p\.)\s*(?:n°)?\s*:?\s*([1-6])\s*(?:\/|sur|de)\s*([1-6])(?![\d\/.,])/i) || l.match(/(?:^|\s)([1-3])\s?\/\s?([23])\s*$/);
    if (m && +m[1] <= +m[2]) { vues.add(+m[1]); sur = Math.max(sur, +m[2]); }
  }
  if (sur > np) { let p = 1; while (vues.has(p)) p++; return {page: Math.min(p, sur), sur, sure: true}; }
  if (sur) return null; // toutes les pages annoncées sont là
  const t = sansAcc(lignes.join('\n'));
  if (np === 1 && /suite (?:en |a la |sur (?:la )?)?page suivante|suite au verso|voir (?:la )?page suivante|report (?:en |a la )?page suivante|\ba reporter\b/.test(t)) return {page: 2, sur: 0, sure: true};
  if (np !== 1) return null;
  // V24.34 le bas de page légal (« sans limitation de durée ») est sur toutes les pages de certains bulletins : il ne prouve rien. Et sans impôt
  // prélevé, le net payé est repris du net avant impôt : c'est l'absence du net imposable ET de la date de paiement qui montre que la suite manque
  if (doc.brut == null && (doc.heures == null || !/\bbrut/.test(t)) && (doc.netpaye != null || doc.netai != null)) return {page: 1, sur: 0, sure: false};
  if ((doc.netpaye == null && doc.netai == null) || (doc.netimp == null && !doc.paiement && !doc.sansDate) || (doc.netpaye == null && doc.netimp == null)) return {page: 2, sur: 0, sure: false};
  return null;
}

// V24.21 bulletin de deux pages sous le même en-tête : la première a le détail et le net avant impôt, l'autre seulement le bas du bulletin
// (net payé, cumuls, net imposable, date de paiement). C'est la suite, pas un autre bulletin : même employeur, dates communes, ni brut ni
// heures, et le net payé attendu (net avant impôt moins l'impôt prélevé). Employeur mal lu sur une capture : mêmes dates et même net.
const estSuite = (a, b) => {
  if (!a || !b || a.brut == null || a.netai == null || b.brut != null || b.heures != null || b.netpaye == null) return false;
  if (a.du && b.du && (a.du > b.au || b.du > a.au)) return false;
  const net = [a.netai, a.netai - (a.pas || 0)].some(v => Math.abs(v - b.netpaye) < .02), emp = !a.emp || !b.emp || cle(a.emp) === cle(b.emp);
  return emp ? net || (a.pas == null && b.netpaye < a.netai && b.netpaye > a.netai * .5) : net && !!a.du && a.du === b.du && a.au === b.au;
};
// V24.35 captures réunies en un bulletin : une page est-elle clairement d'un autre document ? null : non, ou rien ne permet de le dire ;
// {k: 'non'} : montants incompatibles, ou document qui n'est pas un bulletin. Montants compatibles : un montant commun (brut, net), ou un
// total de retenues sur la première page qui mène du brut au net de l'autre.
const PAIE = /bulletin|net (?:a )?pay|imposable|cotisation|\bcsg\b|urssaf|salari|conges spectacles|retraite|securite sociale|cumul/;
function lien(g, lit, lignesDe) {
  if (!PAIE.test(sansAcc(lignesDe(g[0]).join('\n')))) return {k: 'non', doc: true};
  for (let i = 1; i < g.length; i++) {
    let a = lit(g.slice(0, i)) || {}, x = lit([g[i]]) || {}, A = g.slice(0, i).flatMap(lignesDe), X = lignesDe(g[i]);
    if (!PAIE.test(sansAcc(X.join('\n')))) return {k: 'non', doc: true};
    if (x.netai == null && x.netpaye == null && x.brut != null && a.brut == null) [a, x, A, X] = [x, a, X, A]; // pages données à l'envers : le brut est sur la seconde
    const nA = new Set(A.flatMap(montants)), nX = new Set(X.flatMap(montants));
    const dans = (E, v) => v != null && v > 0 && [...E].some(n => Math.abs(n - v) < .006), net = x.netai != null ? x.netai : x.netpaye;
    if (net == null) continue; // pas de net sur cette page : annexe
    const commun = dans(nX, a.brut) || dans(nX, a.netai) || dans(nX, a.netpaye) || (a.brut != null && [...nA].some(t => t > a.brut * .03 && t < a.brut * .5 && Math.abs(a.brut - t - net) < .015));
    if (commun) continue;
    // refus seulement si le net avant impôt contredit la première page ; un net payé peut être réduit par un acompte, un net gonflé par des frais
    const loin = a.brut != null && net < a.brut * .55, autre = a.netai != null;
    if (x.netai != null && (loin || autre)) return {k: 'non', net}; // sinon rien ne permet de le dire : acceptée sans question (V24.36)
  }
  return null;
}
// Plusieurs bulletins dans un même PDF (un par contrat, souvent de plusieurs pages) : on coupe le PDF en bulletins.
// Un bulletin finit à la page où le net à payer a un montant : une case « Net à payer » vide (première page d'un bulletin
// de deux pages) ne finit rien. Après une fin, une page qui porte le titre « Bulletin de paie » en commence un autre ;
// une page sans titre (annexe, mentions) reste avec le bulletin d'avant. Un bulletin commence aussi à une page « Page 1/… »
// ou au titre d'une autre période. Rend la liste des bulletins lus.
const NET_FIN = /\bnet\s*(?:[àa]\s*)?payer(?:\s*avant\s*(?:l['’]\s*)?imp[ôo]ts?(?:\s*sur\s*le\s*revenu)?)?|\bnet\s*pay[ée](?:\s*en\s*euros)?/i;
export function extraitTous(lignes, pos, ocr = false) { // ocr : texte lu sur une image, donc avec des erreurs
  const pages = [...new Set(pos.map(l => l.p))];
  const lit = ps => { const k = pos.map((l, i) => ps.includes(l.p) ? i : -1).filter(i => i >= 0); return extrait(k.map(i => lignes[i]), k.map(i => pos[i]), ocr); };
  if (pages.length < 2) { const d = extrait(lignes, pos, ocr); return d ? [d] : []; }
  const rc = recolleur();
  const info = pages.map(p => {
    const P = pos.filter(l => l.p === p).map(l => ({...l, s: rc(l.s)})), L = P.map(l => l.s), t = L.join('\n');
    const titre = /bulletin\s+de\s+(?:paie|salaire)/i.test(t);
    // net à payer suivi d'un montant (sur la ligne, sur la ligne d'en dessous, ou sous l'intitulé)
    const fin = L.some((l, i) => { const m = l.match(NET_FIN); if (!m) return false; const r = l.slice(m.index + m[0].length); return /(?:^|\s):?\s*-?\d[\d\s.]*,\d{2}|(?:^|\s)-?\d+\.\d{2}(?!\d)/.test(r) || (!r.trim() && seulNombre(L[i + 1] || '')); }) ||
      dessous(P, /^net\s*(?:[àa]\s*)?pay(?:er|[ée])(?:\s*en\s*euros)?\s*:?$/i) != null;
    return {p, titre, fin, num: (t.match(/\b(?:page|feuillet)\s*:?\s*(\d+)\s*(?:\/|sur)\s*\d+/i) || [])[1], per: titre ? perTete(L.slice(0, 20).join('\n')) : '',
      dates: new Set((t.match(/\d{2}[\/.]\d{2}[\/.]\d{4}/g) || []).map(d => d.replace(/\./g, '/'))),
      obj: ((t.match(/\bn[°o]\s*(?:d['’]\s*)?objet\s*:?\s*([0-9][0-9a-z]{7,})/i) || [])[1] || '').toUpperCase()}; // V22.27 n° d'objet (Audiens) : un par contrat
  });
  const titres = info.some(x => x.titre);
  const G = []; let cur = null, per0 = '', obj0 = '', dat0 = null;
  for (const x of info) {
    const autres = dat0 && dat0.size >= 2 && x.dates.size >= 2 && ![...x.dates].some(d => dat0.has(d)); // V22.27 aucune date en commun : un autre bulletin
    const fort = x.num === '1' || (x.per && per0 && x.per !== per0) || (x.obj && obj0 && x.obj !== obj0) || autres; // début sûr
    const meme = !fort && ((x.obj && x.obj === obj0) || (x.per && x.per === per0 && x.num && x.num !== '1')); // V22.27 même n° d'objet, ou même période et « page 2 » : même bulletin
    const diff = autres || (x.obj && obj0 && x.obj !== obj0); // sûrement un autre bulletin
    const suite = !!cur && cur.fin && x.titre && x.fin && !diff && x.num !== '1' && estSuite(lit(cur.p), lit([x.p]));
    if (cur && cur.deux && !x.titre && !x.fin && !diff) continue; // page sans titre ni net après un bulletin de deux pages (certificat d'emploi…) : rien à y lire
    if (!cur || (!suite && ((fort && cur.p.length) || (!meme && cur.fin && (x.titre || !titres))))) { cur = {p: [], fin: false, fort: !cur || fort, autre: !!cur && diff}; G.push(cur); per0 = ''; obj0 = ''; dat0 = null; }
    if (suite) cur.deux = true;
    cur.p.push(x.p); per0 = per0 || x.per; obj0 = obj0 || x.obj; dat0 = dat0 || (x.dates.size ? x.dates : null);
    if (x.fin) cur.fin = true;
  }
  // un morceau sans fin (annexe, bulletin coupé) reste avec le précédent, sauf s'il commence sûrement un autre bulletin
  const H = [];
  for (const g of G) if (H.length && !g.fin && !g.fort) H[H.length - 1].p.push(...g.p); else H.push(g); // (g.autre : sûrement un autre bulletin, jamais réuni au précédent)
  const ok = d => !!d && (d.netai != null || d.netpaye != null);
  const out = []; // [pages, bulletin lu]
  for (const g of H) {
    const d = lit(g.p), der = out[out.length - 1];
    if (der && !g.autre && (!ok(d) || !ok(der[1]))) { der[0] = der[0].concat(g.p); der[1] = lit(der[0]); } else out.push([g.p, d]);
  }
  return out.map(([g, d]) => d && Object.assign(d, {pages: g, lien: ocr && g.length > 1 ? lien(g, lit, p => lignes.filter((l, i) => pos[i].p === p)) : null})).filter(Boolean);
}
// période annoncée en tête de page (« Du 14.09.2026 Au 14.09.2026 », « Période : Septembre 2026 »), pour comparer deux pages
function perTete(t) {
  const m = t.match(new RegExp('\\bdu\\s*:?\\s*' + D + '[\\s\\S]{0,40}?\\bau\\s*:?\\s*' + D, 'i'));
  if (m) return m.slice(1).join('');
  const n = t.match(/p[ée]riode\s*:?\s*([a-zéû]+\s+\d{4})/i);
  return n ? sansAcc(n[1]) : '';
}

export function extrait(lignes, pos, ocr = false) {
  const rc = recolleur();
  const L = lignes.map(l => rc(String(l).trim()));
  const P = (pos || L.map((s, i) => ({p: 1, W: 600, y: -i, s, it: [{x: 0, w: 0, h: 10, s}]}))).map(l => ({...l, s: rc(l.s), it: l.it.map(it => { const s = rc(it.s); return s === it.s ? it : {...it, s, n: (it.n || it.s.length) - (it.s.length - s.length)}; })}));
  const tout = L.join('\n');
  const doc = {type: 'bulletin', titre: 'Bulletin de salaire', emp: '', du: '', au: '', jours: null, days: null, hJour: null,
    heures: null, brut: null, netai: null, netimp: null, netpaye: null, pas: null, paiement: '', hsex: null, depass: null, depMot: null, sansDate: false, siret: '', manque: []};

  // premier nombre après l'intitulé ; sinon sur la ligne d'à côté si elle ne contient qu'un nombre (valeur sous l'intitulé)
  const apres = (re, {i0 = 0, suivante = false, dernier = false, exclure = null} = {}) => {
    for (let i = i0; i < L.length; i++) {
      const m = L[i].match(re); if (!m || (exclure && exclure.test(L[i]))) continue;
      let n = montants(L[i].slice(m.index + m[0].length));
      if (!n.length && suivante) for (const j of [i + 1, i - 1]) if (L[j] && (seulNombre(L[j]) || (j === i + 1 && /^-?\d/.test(L[j])))) { n = montants(L[j]); if (n.length) break; }
      if (n.length) return {i, v: dernier ? n[n.length - 1] : n[0], n};
    }
    return null;
  };
  const val = (...essais) => { for (const [re, o] of essais) { const r = apres(re, o); if (r) return r.v; } return null; };

  // ---------- montants ----------
  // V22.30 montant de « dont évolution de la rémunération… » (sous le net avant impôt) : jamais le net, même lu sur une ligne à part
  const evol = new Set();
  P.forEach((l, i) => { if (!/dont\s*[ée]volution/i.test(L[i])) return; montants(L[i]).forEach(v => evol.add(v));
    P.forEach((q, j) => { if (j !== i && q.p === l.p && Math.abs(q.y - l.y) < (l.it[0] ? l.it[0].h : 10) * .8 && seulNombre(L[j])) montants(L[j]).forEach(v => evol.add(v)); }); });
  doc.netai = val([/(?:net\s*)?(?:[àa]\s*)?payer\s*avant\s*(?:l['’]\s*)?(?:imp[ôo]ts?(?:\s*sur\s*le\s*revenu)?|ir\b)/i, {suivante: true}]); // V22.27 « avant IR » ; V22.30 « NET » perdu par l'OCR
  if (doc.netai != null && evol.has(doc.netai)) doc.netai = null;
  if (doc.netai == null) { const r = rangee(P, /netapayeravantlimpo|netapayeravantimpo|netpayeravantimpo/); if (r && !evol.has(r[0])) doc.netai = r[0]; }
  doc.brut = val([/(?:\*+|(?:^|\s)\++)\s*brut\s*(?:[*+]+|(?=\s+-?\d))/i, {}], [/^(?:\d+\s+)?montant\s+brut\b/i, {suivante: true}], [/\bsalaire\s+brut\b/i, {dernier: true, suivante: true}],
    [/r[ée]mun[ée]ration\s+brute\b[^\d]*/i, {dernier: true}], [/\bbrut\s+(?:imposable|imp[ôo]ts?|mois)\b/i, {}], [/^b[a-z]{3}\s+imposable\b/i, {}], [/^(?:\d{3,6}\s+)?[*+]?\s*brut(?=\s+-?\d)/i, {}],
    [/^\d{3,6}\s+[^\w\s]*\s*brut\s*[^\w\s]*(?=\s+-?\d)/i, {}]); // V22.27 « 125000 “.. BRUT + 412,50 » (étoiles mal lues par l'OCR)
  if (doc.brut == null) doc.brut = dessous(P, /^brut\s+(?:fiscal|du\s+mois|de\s+la\s+p[ée]riode)\s*:?$/i); // V22.27 panneau « Base du mois » : valeur sous l'intitulé
  // V22.30 le brut sert de base à la plupart des cotisations : c'est le montant le plus répété du bulletin. Brut illisible, ou mal lu
  // par l'OCR (« 223.45 », « 32345 » pour 323,45) : on prend ce montant répété, s'il ne diffère que d'un chiffre (ou si rien n'a été lu)
  { const cpt = new Map(); for (const l of L) for (const v of new Set(montants(l))) if (v > 0) cpt.set(v, (cpt.get(v) || 0) + 1);
    const n = v => cpt.get(v) || 0, net = doc.netai;
    const best = [...cpt].filter(([v, c]) => c >= 4 && (net == null || (v > net && v < net * 2.2))).sort((a, b) => b[1] - a[1])[0];
    const chiffres = v => Math.round(v * 100).toString(), proche = (a, b) => { const x = chiffres(a), y = chiffres(b); if (x === y) return true; if (Math.abs(x.length - y.length) > 1) return false;
      if (x.length === y.length) return [...x].filter((c, i) => c !== y[i]).length <= 1; const [c, l] = x.length < y.length ? [x, y] : [y, x]; for (let i = 0; i < l.length; i++) if (l.slice(0, i) + l.slice(i + 1) === c) return true; return false; };
    if (best && best[1] > 2 * n(doc.brut) && (doc.brut == null ? net != null : proche(doc.brut, best[0]))) doc.brut = best[0];
    // brut et net avant impôt incompatibles : on garde celui qui revient le plus souvent dans le bulletin (un montant mal lu n'y est qu'une fois)
    if (doc.brut != null && net != null && (doc.brut < net || net < doc.brut * .5) && n(net) < n(doc.brut) && n(doc.brut) >= 3) doc.netai = null; }
  const HSX = /exon[ée]r|d[ée]fiscalis|heures\s*(?:compl|supp?l?)/i; // « montant net imposable des heures compl/suppl exonérées » : un autre montant
  // V22.30 chaque piste est vérifiée : un montant égal au brut (rangée mal découpée par l'OCR) ou hors de proportion n'est pas le net imposable
  const okImp = v => v != null && (doc.brut == null || (Math.abs(v - doc.brut) > .005 && v <= doc.brut * 1.2)) && (doc.netai == null || v >= doc.netai * .5);
  const imp = f => { if (doc.netimp == null) { const v = f(); if (okImp(v)) doc.netimp = v; } };
  for (const e of [[/montant\s*net\s*imposable/i, {exclure: HSX}], [/(?:^|\s)net\s+imposable(?=\s+-?\d)/i, {exclure: HSX}], [/\bnet\s+fiscal\b(?!\s+tom)/i, {}], [/\bnet\s+mois\b/i, {}]]) imp(() => val(e));
  imp(() => dessous(P, /^(?:montant\s+)?net\s*imposable(?:\s+mensuel|\s+du\s+mois)?\s*:?$/i)); // case ou panneau : valeur sous l'intitulé
  imp(() => colonne(P, /net\s*imposable\s+(?:mensuel|du\s+mois)/i, /^/)); // V22.27 petit tableau aux cases serrées
  imp(() => colonne(P, /net\s+imp(?:osable|\.)/i, /^(mensuel|mois|p[ée]riode)\b/i));
  imp(() => colonne(P, /^\S?[mn]posable$/i, /^mensuel\w*\b/i)); // V22.30 en-tête « Net imposable » mal lu (« umposable »), rangée « Mensuel »
  imp(() => { const r = rangee(P, /^montantnetimposable$/); return r && r[0]; }); // montant, puis cumul annuel
  // V22.30 tableau des cumuls aux intitulés trop pâles pour l'OCR (« Brut imposable », puis « Net imposable », colonnes mois et année) :
  // la rangée « brut du mois, brut de l'année », puis celle du net imposable (plus petit que le brut, mois et année)
  imp(() => { if (doc.brut == null) return null;
    for (let i = 0; i < L.length; i++) { const n = montants(L[i]); if (n.length !== 2 || Math.abs(n[0] - doc.brut) > .005 || n[1] < n[0]) continue;
      for (const j of [i + 1, i + 2]) { const m = montants(L[j] || ''); if (m.length >= 2 && m[0] < doc.brut && Math.max(...m) < n[1]) return m[0]; } }
    return null; });
  imp(() => { const r = rangee(P, /^net(?:imposable)?mois$/); return r && r[0]; }); // V22.27 panneau « Net mois » (montant un peu plus bas)
  // impôt prélevé : base, taux, montant (+ cumul) ; le taux se reconnaît à ses 3 ou 4 décimales
  { const r = apres(/(?:imp[ôo]t\s*)?(?:sur\s*\S{1,3}\s*)?revenu\s*pr[ée]l[éeo][vy][ée]|(?:^|\s)ir\s+pr[ée]lev[ée]/i);
    if (r) {
      let s = L[r.i].slice(L[r.i].search(/pr[ée]l[éeo][vy][ée]/i)); if (ocr) s = s.replace(/(?<!\S)000(?!\S)/g, '0,00'); // V24.30 virgule perdue
      const t = (s.replace(/\d+(?:[.,]\d+)?\s*%/g, ' ').match(NUM) || []).filter(x => /[.,]\d/.test(x));
      const k = t.findIndex(x => /[.,]\d{3,4}-?$/.test(x)); // le taux
      doc.pas = k >= 0 && k + 1 < t.length ? nb(t[k + 1]) : t.length >= 3 ? nb(t[2]) : t.length === 1 ? nb(t[0]) : t.length && t.slice(ocr ? 1 : 0).every(x => nb(x) === 0) ? 0 : null; // que des zéros : rien de prélevé
    }
    if (doc.pas == null) { const v = rangee(P, /impotsurlerevenupreleve/); if (v) doc.pas = v.length >= 3 ? v[2] : v.length === 1 ? v[0] : null; } } // base, taux, montant, cumul
  if (ocr && doc.pas > 0 && doc.netai != null && doc.pas > doc.netai * .5) doc.pas = null; // V24.30 la base, pas l'impôt
  doc.netpaye = val([/\bnet\s*pay[ée](?:\s*en\s*euros)?\s*:?/i, {}]);
  if (doc.netpaye == null) doc.netpaye = dessous(P, /^net\s*pay[ée](?:\s*en\s*euros)?\s*:?$/i, undefined, {motif: /^netpaye(?:eneuros)?$/}); // case : valeur sous l'intitulé
  if (doc.netpaye == null) doc.netpaye = val([/\bnet\s*pay[ée](?:\s*en\s*euros)?\s*:?/i, {suivante: true}], [/montant\s+net\s+[àa]\s+payer\s*\(en\s+euros\)/i, {}],
    [/(?:^|\s)net\s+[àa]\s+payer(?!\s+avant)(?:\s+en\s+euros)?\s*:?/i, {suivante: true, exclure: /avant\s*imp/i}]);
  if (doc.netpaye == null) doc.netpaye = sousCase(P, /^\d*(?:n?et)+a?payer$/, v => v > 0 && (doc.brut == null || v < doc.brut)); // V24.30 rangée d'en-têtes « Net à payer | Cotis. Sal. | … » et montants à droite, plus bas
  secours(doc, L, tout);
  // heures sup. exonérées (montant net du mois) et heures de dépassement (brut)
  for (let i = 0; i < L.length && doc.hsex == null; i++) {
    const l = L[i];
    const m = l.match(/heures\s+sup\.?\s*d[ée]fiscalis[ée]es|hs\s*\/\s*hc\s+non\s+imposables|(?:heures?|hc|hs)\b[^\d]{0,40}?exon[ée]r[ée]e?s|exon[ée]ration\s+sur\s+h[cs]\W[^\d]{0,20}?montant\s+net\s+fiscal/i); // V22.27 « Exonération sur HC/HS/RTT : montant net fiscal »
    if (!m || /cotisation|csg|crds|all[ée]gement|[ée]cr[ée]tement/i.test(l)) continue;
    const n = montants(l.slice(m.index + m[0].length)); if (n.length) doc.hsex = n[0];
  }
  if (doc.hsex == null) { const r = rangee(P, /heures(?:compl|supp?l?)\w*exoner/, {exclure: /cotisation|csg|crds|allegement/}); if (r) doc.hsex = r[0]; }
  { let t = 0, td = 0, any = false;
    for (const l of L) { if (!/d[ée]passement|heures?\s+sup(?:pl[ée]mentaires|p?\.)/i.test(l) || /cumul|exon|d[ée]fisc|r[ée]duc|cotis|csg|net/i.test(l)) continue; /* V22.30 « Heures supplémentaires 25 % » : dépassement aussi */ const n = montants(l); if (n.length >= 2 && n[n.length - 1] > 0) { t += n[n.length - 1]; any = true; if (/d[ée]passement/i.test(l)) td += n[n.length - 1]; } }
    if (any) doc.depass = r2(t); if (td) doc.depMot = r2(td); }
  coherence(doc, L, ocr);
  // V22.33 net avant impôt et net payé différents alors que rien n'est prélevé : l'un des deux est mal lu (un 9 lu comme un 0).
  // On garde celui qui s'accorde avec le net imposable (net imposable − CSG/CRDS non déductibles + heures exonérées), sinon avec ~78 % du brut
  if (doc.netai != null && doc.netpaye != null && Math.abs(doc.netai - doc.netpaye) > .01 && !(doc.pas > 0)) {
    const ref = doc.netimp != null && doc.brut != null ? doc.netimp - doc.brut * .029 + (doc.hsex || 0) : doc.brut != null ? doc.brut * .78 : null;
    if (ref != null) { const v = Math.abs(doc.netpaye - ref) < Math.abs(doc.netai - ref) ? doc.netpaye : doc.netai; if (v !== doc.netai || doc.pas === 0) doc.doute = [...new Set([...(doc.doute || []), 'net avant impôt', 'net payé'])]; /* V22.41 lectures contradictoires : à vérifier dans la fiche */ doc.netai = v; if (doc.pas === 0) doc.netpaye = v; } }
  if (doc.netai != null && (doc.netpaye == null || doc.netpaye > doc.netai + .01 || doc.netpaye < doc.netai * .5)) doc.netpaye = doc.pas != null && doc.pas >= 0 && doc.pas < doc.netai ? r2(doc.netai - doc.pas) : doc.netpaye != null && doc.netpaye <= doc.netai + .01 ? doc.netpaye : null;
  if (doc.netpaye == null && doc.netai != null && doc.pas === 0) doc.netpaye = doc.netai;
  if (doc.netai == null && doc.netpaye != null && doc.pas === 0 && (doc.brut == null || (doc.netpaye < doc.brut && doc.netpaye > doc.brut * .5))) doc.netai = doc.netpaye; // V22.32 rien de prélevé : net avant impôt = net payé (montant du net avant impôt illisible)
  if (doc.netai != null && doc.netpaye != null && doc.pas > 0 && Math.abs(doc.netpaye - doc.netai) < .01) doc.netpaye = r2(doc.netai - doc.pas); // V22.27 impôt prélevé : le net payé n'est pas le net avant impôt (« Net à payer » lu au mauvais endroit)
  if (doc.brut != null && doc.netai != null && (doc.brut < doc.netai || doc.netai < doc.brut * .5)) doc.brut = null; // lu de travers, ou cumul de l'année (V22.27)
  if (doc.netimp != null && doc.netai != null && (doc.netimp < doc.netai * .5 || (doc.brut != null && doc.netimp > doc.brut * 1.2))) doc.netimp = null;
  // tableau du bas aux en-têtes illisibles (coupés, ou dessinés dans un bandeau) : ligne de montants qui commence par le brut
  // (« Mensuel 1 288.58 667.50 1 044.64 … ») ; le net imposable y est le montant proche du net avant impôt + CSG/CRDS non déductibles
  if (doc.netimp == null && doc.brut != null && doc.netai != null) {
    const vise = doc.netai + doc.brut * .029 - (doc.hsex || 0); // V22.27 heures sup. exonérées : hors du net imposable
    for (const l of L) {
      const n = seulsMontants(l.replace(/^(?:mensuel\w*|mois|p[ée]riode)\s*:?\s*/i, '').replace(/\s+[^\d\s]{1,2}$/, '').replace(/^\d{3,8}(?=\s)/, t => +t === Math.round(doc.brut * 100) ? doc.brut.toFixed(2) : t)); // V22.27 virgule du brut perdue par l'OCR (« 141250 » pour 1 412,50)
      if (!n || n.length < 3 || Math.abs(n[0] - doc.brut) > .005) continue;
      const c = n.slice(1).filter(v => v >= doc.netai * .85 && v <= doc.brut && Math.abs(v - doc.netai) > .005 && (doc.netpaye == null || Math.abs(v - doc.netpaye) > .005)).sort(/* V24.30 « 300,00 8,00 235,00 » : le net payé, écrit à la même hauteur dans la case d'à côté */ (x, y) => Math.abs(x - vise) - Math.abs(y - vise));
      if (c.length && Math.abs(c[0] - vise) <= doc.netai * .1) { doc.netimp = c[0]; break; }
    }
  }

  // ---------- date de paiement ---------- (V22.27 : « Date de p…… » aussi, « paiement » mal lu par l'OCR)
  // V24.26 dates du bulletin aux années sur deux chiffres : relues en entier, seulement si rien n'a été trouvé
  let C = null; const court = () => C || (C = {L: L.map(annees), P: P.map(l => ({...l, s: annees(l.s), it: l.it.map(it => { const s = annees(it.s); return s === it.s ? it : {...it, s, n: (it.n || it.s.length) + s.length - it.s.length}; })})), tout: annees(tout)});
  let impossible = null; // V24.30 date lue, mais qui n'existe pas (« 31/04 »)
  const paie = (tout, P) => {
    if (ocr) tout = tout.replace(/(?<![\d\/])(\d{2})\/?(\d{2})\/?(20\d{2})(?!\d)/g, '$1/$2/$3'); // V24.30 barre perdue par l'OCR (« 28/022026 »)
    let m = tout.match(new RegExp('date\\s+de\\s+p(?:aie(?:ment)?|a[il1][eo]|[a-z]{5,8})\\s*:?\\s*' + D, 'i')) || tout.match(new RegExp('paiement(?:\\s+effectu[ée])?\\s+le\\s*:?\\s*' + D, 'i')) || tout.match(new RegExp('pay[ée]\\s+le\\s*:?\\s*' + D, 'i'));
    if (m) { const d = iso(m[1], m[2], m[3]); if (!d) impossible = m; return d; }
    if ((m = tout.match(/date\s+de\s+paiement\s*:?\s*(\d{1,2})\s+([a-zéû]+)\s+(\d{4})/i))) return iso(m[1], MOIS.indexOf(sansAcc(m[2])) + 1, m[3]);
    const d = dessous(P, /^date\s+de\s+(?:paie(?:ment)?|r[èe]glement)\s*:?$/i, s => { const d = s.trim().match(new RegExp('^' + D + '$')); return d ? iso(d[1], d[2], d[3]) || null : null; });
    if (d) return d;
    m = tout.match(new RegExp('r[èée]glement\\s*:?\\s*(?:le\\s*:?\\s*)?' + D, 'i')); // V24.26 « Règlement 30/04/26 par virement »
    return m ? iso(m[1], m[2], m[3]) : '';
  };
  doc.paiement = paie(tout, P) || (tout !== annees(tout) ? paie(court().tout, court().P) : '');

  // ---------- jours et heures ----------
  { const j1 = apres(/nombre\s+de\s+jour\(?s?\)?[^:\d]*:?/i) || apres(/jours\s+travaill[ée]s(?:\s+intermittents?)?/i);
    if (j1) doc.jours = j1.v;
    else { let t = 0, any = false; for (const l of L) { const m = l.match(/^(?:\d{3,7}\s+)?(?:jours|journ[ée]es?)\b(?!\s*pay)/i); if (!m) continue; const n = montants(l.slice(m[0].length)); if (n.length && n[0] > 0 && n[0] <= 31) { t += n[0]; any = true; } }
      if (any) doc.jours = t; else { const r = apres(/jours\s+pay[ée]s\s*:?/i); if (r) doc.jours = r.v; } }
    if (doc.jours != null && (doc.jours <= 0 || doc.jours > 31 || doc.jours % 1)) doc.jours = null; }
  // V22.30 ligne « nombre, taux, montant » : le nombre, vérifié (nombre × taux = montant) ; virgule du nombre perdue (« 3000 36.0708 1082.12 ») : montant ÷ taux
  const qte = (n, s) => { if (n.length < 3 && !/\d[.,]\d{3,4}(?!\d)/.test(s)) return n[0]; const [q, t, a] = n.length >= 3 ? n.slice(-3) : [null, ...n.slice(-2)]; if (q != null && Math.abs(q * t - a) <= Math.max(.02, a * .01)) return q; return t > 0 && a / t <= 300 ? r2(a / t) : n[0]; }; // (sans taux à 3-4 décimales : le premier nombre)
  doc.heures = val([/(?<!\.)\bheures\s+pay[ée]es\s*:?/i, {}], [/\bheures\s+travaill[ée]es\s*:?/i, {}], [/\bheures\s+d[ée]clar[ée]es\s*:?/i, {}], [/\bhoraire\s+travaill[ée]\b/i, {}]);
  if (doc.heures == null) doc.heures = dessous(P, /^heures\s*pay[ée]es\s*:?$/i, undefined, {motif: /^h[a-z]{3,5}payees$/}); // case « Heures payées » (V22.27, lue « Houres » par l'OCR)
  if (doc.heures == null) doc.heures = colonne(P, /(?<=^(?:\W?brut\s*)?)[hm][eo]ures$/i, /^-?\d/, {memeLigne: /^\W?brut(?:\s*[hm][eo]ures)?$/i}); // petit tableau « Brut | Heures » (V22.30 « “Brut Meures » lu par l'OCR)
  if (doc.heures == null) { const i = L.findIndex(l => /^heures\b.*\btrav/i.test(l)); if (i >= 0) { const r = apres(/^p[ée]riode\b/i, {i0: i + 1}); if (r && r.i <= i + 3) doc.heures = r.v; } }
  if (doc.heures == null) { let t = 0, any = false; for (const l of L) { const m = l.match(/\(?\s*n[°o]\s*objet\s*:?\s*(?:[0-9a-z]{6,}\)?)?/i); /* V22.30 parenthèse ou numéro perdus par l'OCR */ if (!m) continue; const r = l.slice(m.index + m[0].length), n = montants(r); if (n.length >= 2) { t += qte(n, r); any = true; } } if (any) doc.heures = r2(t); }
  // V22.32 ligne de contrat « du 13/06/2026 au 14/06/2026 16,00 33,13 530,00 » : nombre × taux = montant ; le nombre est en heures
  // s'il n'est ni le nombre de jours de la plage, ni les jours travaillés du bulletin
  if (doc.heures == null) { let t = 0, any = false;
    for (const l of L) { const m = l.match(new RegExp('\\bdu\\s*:?\\s*' + D + '\\s*(?:au|à|-)\\s*:?\\s*' + D)); if (!m) continue;
      const r = l.slice(m.index + m[0].length), n = montants(r); if (n.length < 3) continue;
      const [q, tx, a] = n.slice(-3), nj = jour(iso(m[4], m[5], m[6]) || '1970-01-01') - jour(iso(m[1], m[2], m[3]) || '1970-01-01') + 1;
      if (!(q > 0) || Math.abs(q * tx - a) > Math.max(.05, a * .01) || q === nj || q === doc.jours || nj < 1 || q > nj * 24) continue;
      t += q; any = true; }
    if (any) doc.heures = r2(t); }
  // V24.26 petit tableau « Base | Période | Cumul » en bas du bulletin : rangée « Heures », nombre de la période
  if (doc.heures == null) { const i = L.findIndex((l, i) => /^heures\s+\d/i.test(l) && [1, 2, 3].some(k => /p[ée]riode/i.test(L[i - k]) && /cumul/i.test(L[i - k]))); if (i >= 0) { const n = montants(L[i]); if (n.length) doc.heures = n[0]; } }
  // V24.26 lignes du détail : « 8 Heures 37,50 300,00 », « 1 Journée de 8h 300,00 300,00 » (nombre × taux = montant)
  if (doc.heures == null) { let t = 0, any = false;
    for (const l of L) { const m = l.match(/^(\d{1,3}(?:[.,]\d+)?)\s+(?:heures?(?=\s+\d)|journ[ée]es?\s+(?:de\s+)?(\d{1,2})\s*h(?:eures?)?\s?([0-5]\d)?(?=\s))/i); if (!m) continue;
      const q = nb(m[1]), n = montants(l.slice(m[0].length)); if (n.length < 2 || Math.abs(q * n[0] - n[1]) > Math.max(.05, n[1] * .01)) continue;
      t += m[2] ? q * (+m[2] + (+m[3] || 0) / 60) : q; any = true; }
    if (any) doc.heures = r2(t); }
  if (doc.heures == null) { const r = apres(/\bsalaire\s+brut\b/i); if (r && r.n.length >= 2 && r.n[0] < r.n[1] && r.n[0] !== doc.brut /* V24.26 brut du mois, puis de l'année */ && r.n[0] <= 300) doc.heures = r.n[0]; }
  // intitulé illisible : la ligne de montants qui commence par le brut, suivie des heures (tableau « Brut | Heures »)
  if (doc.heures == null && doc.brut != null) for (const l of L) { const n = seulsMontants((l.match(/^[-\d\s.,]+(?=\s|$)/) || [''])[0]); /* V22.30 la rangée peut continuer (banque, BIC) */ if (n && n.length >= 2 && Math.abs(n[0] - doc.brut) < .005 && n[1] >= .5 && n[1] <= doc.brut / 10 && (!ocr || Number.isInteger(n[1] * 4)) && !/^\S*(?: \d{3}\S*)?\s+\d+[.,]\d{3}/.test(l) /* V24.30 « 300,00 0,024 0,07 » : un taux de cotisation */) { doc.heures = n[1]; break; } }
  if (doc.heures != null && (doc.heures <= 0 || doc.heures > 24 * 31)) doc.heures = null;

  // ---------- dates ----------
  periode(doc, L, P, tout);
  if (!doc.du && tout !== annees(tout)) periode(doc, court().L, court().P, court().tout);
  // V24.30 année mal lue par l'OCR (« 28/02/2006 ») : celle de la période, ou la suivante, si le paiement tombe juste après
  if (ocr && doc.paiement && doc.au && Math.abs(jour(doc.paiement) - jour(doc.au)) > 300) {
    const v = [0, 1].map(n => iso(doc.paiement.slice(8), doc.paiement.slice(5, 7), +doc.au.slice(0, 4) + n)).find(d => d && jour(d) >= jour(doc.au) - 3 && jour(d) <= jour(doc.au) + 95);
    if (v) { doc.paiement = v; doc.doute = [...new Set([...(doc.doute || []), 'date de règlement'])]; }
  }
  if (ocr && !doc.paiement && impossible) dateReparee(doc, impossible[1] + impossible[2], impossible[3]);
  // V24.30 date de paiement absente : case vide sur le bulletin, ou intitulé que l'OCR n'a pas su lire
  if (!doc.paiement) { if (ocr) dateEnTete(doc, L); doc.sansDate = !doc.paiement && caseVide(P); }
  { const ids = tout.match(/(?:^|\s)IDS\|\d{9,14}\|([^|\n]{2,60})\|/); // ligne cachée de certains logiciels : on n'en lit que l'employeur
    doc.emp = ids ? ids[1].replace(/\s+/g, ' ').trim() : employeur(P, ocr);
    if (rc.avant.size) doc.emp = doc.emp.replace(new RegExp('([' + [...rc.avant].join('') + ']) (?=([a-zàâçéèêëîïôûùü]+))', 'g'), (m, c, x) => PETITS.test(x) ? m : c); }

  doc.siret = siretDe(P, tout);
  for (const k of ['netai', 'netpaye']) if (doc.brut != null && doc[k] != null && doc[k] >= doc.brut) doc[k] = null; // un net ne peut pas atteindre le brut
  { const plafond = doc.netai != null ? doc.netai : doc.netpaye != null ? doc.netpaye : doc.brut; if (doc.hsex != null && plafond != null && doc.hsex > plafond) doc.hsex = null; } // heures sup. exonérées : une partie du net (sinon c'est un cumul de l'année)
  doc.np = new Set(P.map(l => l.p)).size; doc.autrePage = pageManque(doc, L, doc.np);
  for (const [k, lbl] of [['emp', 'employeur'], ['du', 'dates'], ['heures', 'heures'], ['brut', 'brut'], ['netai', 'net avant impôt'], ['netimp', 'net imposable'], ['netpaye', 'net payé']]) if (doc[k] == null || doc[k] === '') doc.manque.push(lbl);
  return doc.netai != null || doc.brut != null || (doc.emp && (doc.du || doc.paiement)) ? doc : null; // V22.27 première page seule (montants sur la page suivante) : gardée, pour y ajouter la suite
}

// Intitulés illisibles : certains logiciels dessinent les intitulés fixes du bas du bulletin (net à payer avant impôt,
// net imposable, impôt prélevé, heures exonérées) dans le fond de page ; seuls les montants sont du texte. On les reconnaît
// alors à leur ordre, celui du bulletin clarifié (net social, net à payer avant impôt, net imposable, impôt prélevé,
// heures exonérées), et à leurs rapports. Seulement quand l'intitulé est absent du texte.
function secours(doc, L, tout) {
  const N = L.map(seulsMontants), un = i => N[i] && N[i].length === 1, brut = doc.brut;
  let iNet = -1;
  if (doc.netai == null && !/avant\s*imp/i.test(tout)) {
    const ok = v => v > 0 && (brut == null || (v < brut && v > brut * .4));
    const eu = L.map((l, i) => un(i) && /€|eur/i.test(l) ? i : -1).filter(i => i >= 0);
    // « net social » puis « net à payer avant impôt » (le second), ou un seul montant en euros
    let i = eu.length >= 2 && eu[1] - eu[0] <= 2 ? eu[1] : eu.length === 1 ? eu[0] : -1;
    if (i < 0) for (let j = 0; j + 1 < L.length; j++) if (un(j) && un(j + 1) && N[j + 1][0] <= N[j][0] + .01 && N[j + 1][0] >= N[j][0] * .8 && ok(N[j + 1][0])) { i = j + 1; break; }
    if (i >= 0 && ok(N[i][0])) { doc.netai = N[i][0]; iNet = i; }
  }
  if (iNet < 0) return;
  const na = doc.netai;
  let jI = -1, jP = -1;
  if (doc.netimp == null && !/imposable|net\s*imp\b|net\s*fiscal/i.test(tout)) // net imposable, puis son cumul annuel
    for (let j = iNet + 1; j < Math.min(L.length, iNet + 6); j++) { const n = N[j]; if (n && n.length >= 2 && n[0] >= na * .85 && (brut == null || n[0] <= brut * 1.05) && n[1] >= n[0]) { doc.netimp = n[0]; jI = j; break; } }
  if (jI >= 0 && doc.pas == null && !/pr[ée]lev/i.test(tout)) { // impôt prélevé : base (= net imposable), taux, montant, cumul
    const n = N[jI + 1];
    if (n && n.length >= 3 && Math.abs(n[0] - doc.netimp) < .01) { const v = n.length >= 4 ? n[2] : n[n.length - 1]; if (v >= 0 && v < na) { doc.pas = v; jP = jI + 1; } }
  }
  if (jP >= 0 && doc.hsex == null && !/exon[ée]r|d[ée]fiscalis/i.test(tout)) { const n = N[jP + 1]; if (n && n.length === 2 && n[0] <= n[1] && n[0] < na) doc.hsex = n[0]; } // heures exonérées, puis cumul
  if (doc.netpaye == null && doc.pas == null && !/net\s*pay/i.test(tout) && N.slice(iNet + 1).some(n => n && n.some(v => Math.abs(v - na) < .005))) doc.netpaye = na; // même montant plus bas : net payé
}

// V22.41 les montants d'un bulletin se vérifient entre eux : net imposable = net avant impôt + CSG/CRDS non déductibles (2,9 % de
// 98,25 % du brut) − heures sup. exonérées. L'OCR peut se tromper d'un chiffre (un 9 lu comme un 0) ou de rangée (plafond de la
// Sécurité sociale pris pour le net imposable) : on cherche dans tout le bulletin les montants qui respectent cette règle.
// lignes : toutes les lignes lues (une ou deux lectures). Un montant remplacé est noté dans doc.doute, pour être signalé dans la fiche.
// V24.30 règle exacte du bulletin clarifié, vraie au centime sur tous les modèles vus : net imposable = montant net social + CSG/CRDS non
// déductibles (2,9 % de leur base, celle des heures sup. comprise) − heures sup. exonérées. On cherche sur le bulletin le montant qui la
// respecte. nets : net social lu, brut − total des cotisations, net avant impôt (le même s'il n'y a ni repas ni prime en plus).
// Rend ce montant, ou null (un terme illisible, ou aucun montant à cette valeur).
export function netImposable(doc, lignes, ocr) {
  const nets = [], csg = new Map(), csgHs = new Set(), ded = [];
  for (const l of lignes) {
    const n = montants(l).map(Math.abs);
    if (/net\s*social/i.test(l)) { const v = montants(l.slice(l.search(/net\s*social/i))); if (v.length) nets.push(v[0]); continue; }
    if (doc.brut != null && /^\W*total\b.{0,8}cotis/i.test(l) && n.length) nets.push(doc.brut - n[0]);
    if (n.length < 2 || !(/csg|crds|d[ée]duct/i.test(l) || n.some(x => x === 2.9 || x === 9.7 || x === 6.8))) continue;
    const m = n[n.length - 1], pres = (b, t) => b > m && Math.abs(b * t - m) <= .011;
    for (const b of n.slice(0, -1)) { if (pres(b, .029)) csg.set(b, b * .029); else if (pres(b, .097)) csgHs.add(b); else if (pres(b, .068)) ded.push(b); }
  }
  for (const v of [doc.netai, doc.netpaye]) if (v != null) nets.push(v);
  const hs = [...csgHs].reduce((t, b) => t + b * .029, 0), C = [...csg.values()].map(c => c + hs); if (!C.length && !hs) for (const b of ded) C.push(b * .029); // seule la CSG déductible est lisible : même base
  const V = lignes.flatMap(l => montants(l).concat(ocr ? (l.match(/(?<![\d.,\/])\d{4,6}(?![\d.,\/])/g) || []).map(x => +x / 100) : [])); // virgule perdue par l'OCR (« 24500 »)
  let best = null;
  for (const n of nets) for (const c of C) { const vise = n + c - (doc.hsex || 0); for (const v of V) { const e = Math.abs(v - vise); if (e <= .025 && (!best || e < best.e)) best = {v, e}; } }
  return best && (doc.brut == null || best.v < doc.brut * 1.2) ? best.v : null;
}
// V24.30 captures : rangée « brut | heures » du bas du bulletin, écrite deux fois (mois, année) et lue deux fois : on garde les heures qui
// reviennent le plus. Une rangée de cotisation (base, taux, montant) n'en est pas une.
function heuresDuBrut(doc, lignes) {
  if (doc.brut == null) return;
  const n = new Map(), cts = String(Math.round(doc.brut * 100)), max = doc.du && doc.au ? 24 * (jour(doc.au) - jour(doc.du) + 1) : 744; // pas plus de 24 h par jour du contrat
  for (const l of lignes) {
    const m = l.match(/^([\d .,]+?)\s+(\d{1,3}[.,]\d{2})(?=\s|$)/); if (!m || m[1].replace(/\D/g, '') !== cts) continue;
    const h = nb(m[2]), r = montants(l.slice(m[0].length)); if (h < .5 || h > max || h > doc.brut / 10 || (r.length && Math.abs(doc.brut * h / 100 - Math.abs(r[0])) < .02)) continue;
    n.set(h, (n.get(h) || 0) + (Number.isInteger(h * 4) ? 2 : 1)); // presque toujours au quart d'heure près
  }
  const best = [...n].sort((a, b) => b[1] - a[1])[0];
  const plein = best && Number.isInteger(best[0] * 4);
  if (best && ((doc.heures == null && plein) || doc.heures > max || (n.has(doc.heures) && best[1] > n.get(doc.heures)))) doc.heures = best[0];
  if (n.size > 1 && n.has(doc.heures) && [...n].some(([h, x]) => h !== doc.heures && x >= n.get(doc.heures))) doc.doute = [...new Set([...(doc.doute || []), 'heures'])];
}
export function coherence(doc, lignes, ocr = false) {
  if (doc.netimp == null || ocr) {
    const v = netImposable(doc, lignes, ocr);
    if (v != null) { doc.netimp = v; if (doc.doute) doc.doute = doc.doute.filter(x => x !== 'net imposable'); doc.impSur = true; }
  }
  if (ocr) heuresDuBrut(doc, lignes);
  if (doc.netai == null || doc.pas > 0) return;
  const oppose = doc.pas === 0 && doc.netpaye != null && Math.abs(doc.netai - doc.netpaye) > .01; // rien de prélevé : les deux nets sont égaux
  const R = lignes.map(montants), vu = doc.netimp != null && R.filter(n => n.includes(doc.netimp)).length >= 2; // net imposable lu au moins deux fois : sûr
  const faible = doc.netimp != null && !vu && doc.netimp < doc.netai * .9 && doc.hsex == null && doc.depass == null; // sans heures sup. exonérées, jamais sous le net avant impôt
  if (!oppose && !faible && doc.brut != null && doc.netimp != null) return;
  const B = doc.brut != null ? [doc.brut] : [...new Set(R.filter(n => n.length === 2 && n[0] > 0 && n[0] <= n[1]).map(n => n[0]))]; // brut illisible : tableau « mois, année »
  const A = new Set(vu ? [] : R.flatMap(n => n.filter((v, i) => v > 0 && n.slice(i + 1).some(w => w > v)))); // montants suivis de leur cumul annuel
  if (doc.netimp != null && !faible) A.add(doc.netimp);
  let best = null;
  for (const n of oppose ? [doc.netai, doc.netpaye] : [doc.netai]) for (const b of B) {
    if (b <= n || b > n * 1.6) continue;
    const vise = n + b * .9825 * .029 - (doc.hsex || 0);
    for (const v of A) { if (v >= b || Math.abs(v - n) < .005) continue; const e = Math.abs(v - vise); if (e <= n * .008 && (!best || e < best.e)) best = {n, b, v, e}; }
  }
  if (!best) return;
  const doute = new Set(doc.doute || []);
  if (doc.brut == null) { doc.brut = best.b; doute.add('brut'); }
  if (doc.netimp == null || faible) { doc.netimp = best.v; doute.add('net imposable'); }
  if (oppose) { doc.netai = doc.netpaye = best.n; doute.add('net avant impôt').add('net payé'); }
  doc.doute = [...doute];
}

// morceaux de texte d'une ligne, réunis quand ils se touchent (« Net » « imposable » → « Net imposable ») ; un morceau qui
// contient de grands blancs (police à chasse fixe, ligne entière d'un seul tenant) est coupé là, chaque partie à sa place.
// Espace entre deux morceaux seulement s'il y a un blanc entre eux : certains logiciels coupent les mots en morceaux collés
// (« ST » « UDIO G » « AMMA ») ; lettres espacées (« S T U D I O ») réunies
const lettres = t => /^(?:\p{L} ){2,}\p{L}$/u.test(t) ? t.replace(/ /g, '') : t;
function segs(l) {
  const parts = [];
  for (const it of l.it) {
    const n = it.n || it.s.length || 1, cw = it.w / n, d = it.d || 0; // w compte aussi les blancs du début et de la fin
    for (const m of it.s.matchAll(/\S+(?: \S+)*/g)) parts.push({x: it.x + cw * (d + m.index), w: cw * m[0].length, h: it.h || 10, s: lettres(m[0])});
  }
  const out = []; let cur = null;
  for (const g of parts) {
    const gap = cur ? g.x - (cur.x + cur.w) : 0;
    if (cur && gap < Math.max(8, g.h * 1.2)) { cur.s += (gap > g.h * .15 ? ' ' : '') + g.s; cur.w = g.x + g.w - cur.x; } else { cur = {...g}; out.push(cur); }
  }
  return out;
}
// intitulé reconnu sans tenir compte des blancs ni des accents (« NET A PA YER », « Mont ant net im posable ») : « netapayer… »
const cle = s => sansAcc(s).replace(/[^a-z0-9]/g, '');
// texte caché fait de code (ligne « IDS » chiffrée…) : transparent pour la recherche d'une valeur
const code = g => /\||\S{25,}/.test(g.s);
// montants de la rangée d'un intitulé, de gauche à droite : textes à droite de l'intitulé, à sa hauteur, même s'ils ne sont pas
// exactement sur la même ligne de base (montant centré dans sa case, intitulé posé en bas de la sienne, police plus grande).
// motif : expression cherchée dans cle(morceau)
function rangee(P, motif, {exclure = null} = {}) {
  for (let i = 0; i < P.length; i++) for (const g of segs(P[i])) {
    const k = cle(g.s), m = k.match(motif); if (!m || (exclure && exclure.test(k))) continue;
    const c = [];
    for (let j = Math.max(0, i - 6); j < Math.min(P.length, i + 7); j++) {
      if (P[j].p !== P[i].p) continue;
      const dy = Math.abs(P[j].y - P[i].y);
      for (const t of segs(P[j])) {
        if (t.x < g.x + g.w - 1 || code(t) || dy > Math.max(g.h, t.h) * .8) continue;
        const n = seulsMontants(t.s); if (n) n.forEach(v => c.push({x: t.x, dy, v}));
      }
    }
    if (!c.length) continue;
    const d0 = Math.min(...c.map(x => x.dy)); // une seule rangée : la plus proche
    return c.filter(x => x.dy <= d0 + 1.5).sort((a, b) => a.x - b.x).map(x => x.v);
  }
  return null;
}
// valeur écrite sous son intitulé (case, panneau à droite) : premier texte juste en dessous, au droit de l'intitulé ;
// si c'est autre chose qu'une valeur, l'intitulé n'a pas de valeur en dessous
function dessous(P, tete, lit = s => { const n = seulsMontants(s); return n && n.length === 1 ? n[0] : null; }, {motif = null} = {}) {
  for (let i = 0; i < P.length; i++) for (const g of segs(P[i]).filter(g => tete.test(g.s) || (motif && motif.test(cle(g.s))))) {
    const tol = g.h * 2;
    for (let j = i + 1; j < P.length && P[j].p === P[i].p && P[i].y - P[j].y <= g.h * 4; j++) {
      const t = segs(P[j]).find(t => t.x < g.x + g.w + tol && t.x + t.w > g.x - tol && !code(t) && t.h >= g.h * .5); if (!t) continue;
      const v = lit(t.s); if (v != null) return v;
      break;
    }
  }
  return null;
}

// V24.30 montant d'une case dont l'intitulé est en haut à gauche et le montant en bas à droite : le plus proche en dessous, sans
// jamais prendre celui de la case de gauche. motif : expression cherchée dans cle(morceau) ; ok(v) : montant possible
function sousCase(P, motif, ok) {
  for (let i = 0; i < P.length; i++) for (const g of segs(P[i]).filter(g => motif.test(cle(g.s)))) {
    const deb = P[i].it.find(it => it.x >= g.x - 1 && it.x < g.x + g.w && /\p{L}/u.test(it.s)); if (deb) { g.w -= deb.x - g.x; g.x = deb.x; } // montant de la case d'avant collé à l'intitulé (« 245,00 Net à payer »)
    for (let j = i + 1; j < P.length && P[j].p === P[i].p && P[i].y - P[j].y <= g.h * 4.5; j++)
      for (const t of segs(P[j])) { const n = t.x > g.x - g.h * .4 && t.x < g.x + g.w + g.h * 3 ? seulsMontants(t.s) : null; if (n && n.length === 1 && ok(n[0])) return n[0]; }
  }
  return null;
}

// valeur d'un tableau : colonne dont l'en-tête correspond à « tete », ligne qui commence par « ligne »
// (ou la ligne juste sous l'en-tête) ; on prend le nombre le plus proche de l'en-tête horizontalement
function colonne(P, tete, ligne, {memeLigne = null} = {}) {
  for (let i = 0; i < P.length; i++) {
    const l = P[i], it0 = l.it.find(it => tete.test(it.s)) || segs(l).find(g => tete.test(g.s)); if (!it0) continue; // « Net » « imposable » : deux morceaux
    if (memeLigne && !l.it.some(it => memeLigne.test(it.s))) continue;
    // plusieurs en-têtes peuvent former un seul morceau de texte : on situe l'intitulé dans le morceau
    const mm = it0.s.match(tete), n0 = it0.s.length || 1;
    const h = {x: it0.x + it0.w * mm.index / n0, w: it0.w * mm[0].length / n0}, cx = h.x + h.w / 2;
    for (let j = i + 1; j < Math.min(P.length, i + 4) && P[j].p === l.p; j++) {
      const r = P[j]; if (memeLigne ? j !== i + 1 : !ligne.test(r.s)) continue; // V22.30 « Brut | Heures » : seulement la rangée du mois (pas le cumul en dessous)
      let best = null, d0 = Infinity;
      for (const it of r.it) { const n = montants(it.s); if (n.length !== 1) continue; const d = Math.abs(it.x + it.w / 2 - cx); if (d < d0) { d0 = d; best = n[0]; } }
      if (best != null && d0 < Math.max(40, h.w)) return best;
    }
  }
  return null;
}

// période du bulletin et jours réellement travaillés
function periode(doc, L, P, tout) {
  const de = m => iso(m[1], m[2], m[3]);
  const R = []; // toutes les plages « du … au … » écrites en entier
  for (const l of L) {
    for (const m of l.matchAll(new RegExp('\\bdu\\s*:?\\s*' + D + '\\s*(?:au|à|-)\\s*:?\\s*' + D, 'gi'))) { const a = iso(m[1], m[2], m[3]), b = iso(m[4], m[5], m[6]); if (a && b && a <= b) R.push([a, b]); }
    for (const m of l.matchAll(new RegExp('\\ble\\s+' + D + '\\s*\\(\\s*n[°o]\\s*objet', 'gi'))) { const a = iso(m[1], m[2], m[3]); if (a) R.push([a, a]); }
  }
  { const m = tout.match(new RegExp('entr[ée]e\\s*:?\\s*' + D + '[\\s\\S]{0,60}?sortie\\s*:?\\s*' + D, 'i')); if (m) { const a = iso(m[1], m[2], m[3]), b = iso(m[4], m[5], m[6]); if (a && b && a <= b) R.push([a, b]); } }
  // enveloppe : la période annoncée en tête du bulletin
  let E = null, m;
  const dd = '\\s*:?\\s*' + D + '[\\s\\S]{0,80}?\\bau\\s*:?\\s*' + D;
  if ((m = tout.match(new RegExp('p[ée]riode\\s+de\\s+paie\\s*:?\\s*du' + dd, 'i'))) || (m = tout.match(new RegExp("p[ée]riode\\s+d'emploi\\s+du" + dd, 'i'))) ||
      (m = tout.match(new RegExp('p[ée]riode\\s+du' + dd, 'i'))) || (m = tout.match(new RegExp('bulletin\\s+de\\s+(?:paie|salaire)\\s+[a-zéû]+\\s+\\d{4}\\s+du' + dd, 'i')))) E = [de(m), iso(m[4], m[5], m[6])];
  else if ((m = tout.match(/p[ée]riode\s+d'emploi\s+du\s*:?\s*(\d{1,2})\s+([a-zéû]+)\s+(\d{4})[\s\S]{0,80}?\bau\s*:?\s*(\d{1,2})\s+([a-zéû]+)\s+(\d{4})/i))) E = [iso(m[1], MOIS.indexOf(sansAcc(m[2])) + 1, m[3]), iso(m[4], MOIS.indexOf(sansAcc(m[5])) + 1, m[6])];
  else if ((m = tout.match(/p[ée]riode\s*:?\s*([a-zéû]+)\s+(\d{4})/i)) && MOIS.includes(sansAcc(m[1]))) { const mo = MOIS.indexOf(sansAcc(m[1])) + 1; E = [iso(1, mo, m[2]), dateDe(jour(iso(1, mo % 12 + 1, +m[2] + (mo === 12 ? 1 : 0))) - 1)]; }
  if (E && !(E[0] && E[1] && E[0] <= E[1])) E = null;
  // V22.30 intitulés pâles mal lus par l'OCR (« PÉRIODE DU » lu « SCRIODE OL ») : en tête du bulletin, deux dates en fin de deux lignes qui se suivent
  if (!E) for (let i = 0; i + 1 < Math.min(L.length, 25); i++) { const a = L[i].match(new RegExp(D + '$')), b = L[i + 1].match(new RegExp(D + '$')); if (!a || !b || /paie|pay|r[èe]glement|vers/i.test(L[i])) continue;
    const x = de(a), y = de(b); if (x && y && x < y && jour(y) - jour(x) <= 62 && x !== doc.paiement && y !== doc.paiement) { E = [x, y]; break; } }
  if (!E && R.length) E = [R.reduce((x, r) => r[0] < x ? r[0] : x, R[0][0]), R.reduce((x, r) => r[1] > x ? r[1] : x, R[0][1])];
  // V22.33 en-tête illisible : colonne « Dates » d'un bandeau (jour, puis heures du jour, en fin de ligne) sans son titre
  const hJ0 = {};
  { for (const l of L) { const m = l.match(new RegExp(D + '[,.]?\\s+(\\d{1,2}[.,]\\d{2}|\\d{3})$')); if (!m) continue; const d = iso(m[1], m[2], m[3]), h = /^\d{3}$/.test(m[4]) ? +m[4] / 100 : nb(m[4]); if (d && h > 0 && h <= 24) hJ0[d] = h; }
    const ds = Object.keys(hJ0).sort(); if (!E && ds.length && jour(ds[ds.length - 1]) - jour(ds[0]) <= 31) E = [ds[0], ds[ds.length - 1]]; }
  if (!E) return;
  // jours datés dans une colonne « Dates » (avec les heures du jour à côté)
  // V22.41 année mal lue par l'OCR (2028 pour 2026) : même jour, année de la période, s'il tombe dans la période
  const juste = d => { if (!d || (d <= E[1] && jour(d) >= jour(E[0]) - 92)) return d; const q = E[1].slice(0, 4) + d.slice(4); return q >= E[0] && q <= E[1] ? q : ''; };
  const hJ = {}; for (const d in hJ0) if (juste(d)) hJ[juste(d)] = hJ0[d];
  for (let i = 0; i < P.length; i++) {
    const h = P[i].it.find(it => /^dates?$/i.test(it.s)); if (!h) continue;
    for (let j = i + 1; j < P.length && P[j].p === P[i].p; j++) {
      const its = P[j].it;
      for (let k = 0; k < its.length; k++) {
        const t = its[k].s.match(new RegExp('^' + D + '(?:\\s+(\\d+[.,]\\d+))?$')); if (!t || Math.abs(its[k].x - h.x) > 60) continue;
        const d = juste(iso(t[1], t[2], t[3])), hh = t[4] ? nb(t[4]) : its[k + 1] ? (montants(its[k + 1].s)[0] ?? null) : null;
        if (d) hJ[d] = hh; // aussi un jour du mois d'avant, payé avec cette période
      }
    }
  }
  const W = Object.keys(hJ).length ? Object.keys(hJ).sort().map(d => [d, d]) : R.filter(r => r[0] >= E[0] && r[1] <= E[1] && !(r[0] === E[0] && r[1] === E[1]));
  // plages les plus précises : on retire les doublons et celles qui en contiennent une autre
  const U = [...new Map(W.map(r => [r.join(), r])).values()].filter((r, _, a) => !a.some(o => o !== r && o[0] >= r[0] && o[1] <= r[1]));
  const set = new Set(); for (const [a, b] of U) for (let n = jour(a); n <= jour(b); n++) set.add(dateDe(n));
  const days = [...set].sort(), nj = doc.jours;
  if (U.length && (nj == null ? U.every(r => r[0] === r[1]) || U.length > 1 : days.length === nj)) { doc.days = days; doc.du = days[0]; doc.au = days[days.length - 1]; doc.jours = days.length; if (Object.keys(hJ).length) doc.hJour = hJ; return; }
  const [a, b] = U.length ? [U[0][0], U[U.length - 1][1]] : E; // période connue, jours à préciser si moins de jours que la période
  doc.du = a; doc.au = b;
  const sp = jour(b) - jour(a) + 1;
  if (sp === 1 && (nj == null || nj === 1)) { doc.days = [a]; doc.jours = 1; } // un seul jour : c'est le jour travaillé
  else if (nj != null && nj >= sp) { doc.jours = sp; doc.days = null; }
}

// V24.30 case « Date de paiement » lisible, sans date à côté ni dessous
function caseVide(P) {
  const d = /\d{1,2}\s?[\/.-]\s?\d{2}/;
  for (let i = 0; i < P.length; i++) { const g = segs(P[i]).find(g => /^datede(?:paie(?:ment)?|reglement)$/.test(cle(g.s))); if (!g) continue;
    return !P.some((l, j) => l.p === P[i].p && Math.abs(j - i) <= 2 && segs(l).some(t => d.test(t.s) && t.x > g.x - g.h * 3 && t.x < g.x + g.w + g.h * 12)); }
  return false;
}
// V24.30 jour ou mois impossible, un seul chiffre mal lu par l'OCR (« 31/04 » pour « 31/01 ») : la seule date possible juste après le contrat
const PRIS = {0: '689', 1: '47', 2: '7', 3: '89', 4: '1', 5: '6', 6: '058', 7: '12', 8: '036', 9: '03'}; // chiffres que l'OCR confond
function dateReparee(doc, jm, a) {
  if (!doc.au) return; const vu = new Set();
  for (let i = 0; i < 4; i++) for (const c of PRIS[jm[i]]) { const u = jm.slice(0, i) + c + jm.slice(i + 1), d = iso(u.slice(0, 2), u.slice(2), a); if (d && jour(d) >= jour(doc.au) - 3 && jour(d) <= jour(doc.au) + 95) vu.add(d); }
  if (vu.size === 1) { doc.paiement = [...vu][0]; doc.doute = [...new Set([...(doc.doute || []), 'date de règlement'])]; }
}
// V24.30 captures : la seule date de l'en-tête qui peut être celle du paiement (ni la période, ni le contrat, ni une autre date annoncée),
// jusqu'à trois mois après la fin de la période. L'année ou une barre mal lue est réparée. Toujours à vérifier dans la fiche.
function dateEnTete(doc, L) {
  if (!doc.au) return;
  const fin = jour(doc.au), tab = L.findIndex(l => /\b(?:base|taux)\b/i.test(l) && /montant|nombre/i.test(l)), T = L.slice(0, tab > 0 && tab < 30 ? tab : 30), vu = new Set();
  const lit = l => { const m = l.match(/(?<!\d)(\d{2})[\/.]?(\d{2})[\/.](\d{4})$/); return m ? iso(m[1], m[2], m[3]) : ''; };
  const mois = (p, q) => p && q && p.slice(0, 7) === q.slice(0, 7) && /-01$/.test(p) && jour(q) - jour(p) >= 27; // « Période du 01/… » et « au 31/… » sur deux lignes
  T.forEach((l, i) => {
    const x = lit(l); if (mois(x, lit(T[i + 1] || '')) || mois(lit(T[i - 1] || ''), x)) return;
    for (const m of l.matchAll(/(?<!\d)(\d{2})[\/.]?(\d{2})[\/.](\d{4})(?!\d)/g)) {
      if (/p[ée]ri|\bdu\b|\bau\b|entr[ée]e|sortie|naiss|ancien|embauche|d[ée]but|\bfin\b|contrat|[ée]dit|impr/i.test(l.slice(0, m.index))) continue;
      const v = [m[3], doc.au.slice(0, 4), String(+doc.au.slice(0, 4) + 1)].map(y => iso(m[1], m[2], y)).find(d => d && d !== doc.du && d !== doc.au && jour(d) > fin && jour(d) <= fin + 95); if (v) vu.add(v);
    }
  });
  if (vu.size === 1) { doc.paiement = [...vu][0]; doc.doute = [...new Set([...(doc.doute || []), 'date de règlement'])]; }
}

// V24.58 SIRET de l'employeur : 14 chiffres dont la clé est juste, écrits à côté (ou en dessous) du mot « SIRET », en haut du bulletin.
// Sinon SIREN et NIC dans deux cases voisines ; sinon le seul numéro de ce genre du haut de la première page. Jamais celui des Congés Spectacles.
const cleOk = s => { let t = 0; for (let i = 0; i < s.length; i++) { const n = +s[s.length - 1 - i] * (i % 2 ? 2 : 1); t += n > 9 ? n - 9 : n; } return t % 10 === 0 || (/^356000000/.test(s) && [...s].reduce((a, c) => a + +c, 0) % 5 === 0); }; // La Poste a sa propre règle
const siretBon = s => /^\d{14}$/.test(s) && !/^(?:0{9}|775676083)/.test(s) && cleOk(s.slice(0, 9)) && cleOk(s);
export const siretTexte = s => siretDe([{p: 1, s}], s); // une seule ligne, relue de près
function siretDe(P, tout) {
  const ids = tout.match(/(?:^|\s)IDS\|(\d{14})\|/); if (ids && siretBon(ids[1])) return ids[1];
  const ch = s => s.replace(/[oO]/g, '0').replace(/[Il|]/g, '1'); // chiffres mal lus par l'OCR
  const quatorze = s => [...ch(s).matchAll(/(?<![\d,])\d(?:[\s.]{0,2}\d){13}(?!\d|[\s.]?\d{3})/g)].map(m => m[0].replace(/\D/g, '')).filter(siretBon);
  const MOT = /s[il1]r[eé]t(?![a-zé])/i;
  for (let i = 0; i < P.length; i++) {
    const m = P[i].s.match(MOT); if (!m) continue;
    const n = quatorze(P[i].s.slice(m.index + m[0].length))[0] || [1, 2, -1].map(d => P[i + d] && P[i + d].p === P[i].p ? quatorze(P[i + d].s)[0] : '').find(Boolean); if (n) return n;
  }
  const p1 = P.filter(l => l.p === P[0].p), haut = p1.slice(0, Math.max(12, Math.ceil(p1.length * .4)));
  for (const l of haut) for (const m of ch(l.s).matchAll(/(?<!\d)(\d{3}[ .]?\d{3}[ .]?\d{3})[\s:|-]{1,6}(?:nic\W{0,4})?(\d{5})(?!\d)/gi)) { const n = m[1].replace(/\D/g, '') + m[2]; if (siretBon(n)) return n; }
  const seuls = new Set(haut.filter(l => !/urssaf|msa\b|caisse|retraite|pr[ée]voyance|iban|\brib\b|s[ée]curit|objet|matricule|cong[ée]s/i.test(l.s)).flatMap(l => quatorze(l.s)));
  return seuls.size === 1 ? [...seuls][0] : '';
}

// employeur : en haut à gauche, au-dessus du SIRET ; on saute le titre, l'adresse et les numéros
function employeur(P, ocr) {
  const p1 = P.filter(l => l.p === P[0].p);
  let fin = p1.findIndex(l => /siret/i.test(l.s)); if (fin < 0) fin = Math.min(p1.length - 1, 14);
  const tab = p1.findIndex(l => /\b(?:base|taux)\b/i.test(l.s) && /montant|nombre|gain|payer|d[ée]duire|retenue/i.test(l.s)); if (tab >= 0 && tab < fin) fin = tab - 1; // V22.27 capture sans l'en-tête : pas de nom pris dans le tableau
  const NON = /bulletin|salaire|p[ée]riode|date|paiement|paie\b|mode|siret|urssaf|\bape\b|\bnaf\b|code|matricule|n[°o]\s|num[ée]ro|s[ée]curit[ée]|emploi|convention|cedex|^b[âa]t(?:iment)?\b|\d{5}|^\d|:|\bbrut\b|\bheures?\b|\bmontant\b|cotisation|\btotal\b|libell[ée]|intitul[ée]|maladie|^du\s/i; // V22.27 lignes du tableau (capture sans l'en-tête)
  for (let i = 0; i <= fin; i++) {
    const l = p1[i];
    const g = segs(l).find(s => s.x < l.W * .45 && s.h >= 5); if (!g) continue; // pas le texte minuscule caché (ligne « IDS » chiffrée)
    const t = g.s.replace(/\s+/g, ' ').trim().replace(/^soc[il1][ée][tl][ée]\s*:?\s+(?!d['’e]|des?\b)/i, ''); // V22.27 « Société : ABC SA » (deux-points perdus par l'OCR) ; V24.30 « Soclété »
    if (/^soc[il1][ée][tl][ée]\s*:?$/i.test(t)) { const h = segs(l).filter(s => s.x > g.x + g.w && s.x < l.W * .45 && !/^[ée]tabl/i.test(s.s)).map(s => s.s.trim()).join(' '); if (h && !NON.test(h) && /\p{L}{2}/u.test(h)) return /^d['’e]|^des?\b/i.test(h) ? t.replace(/\s*:$/, '') + ' ' + h : h; continue; }
    if (NON.test(t) || !/\p{L}{2}/u.test(t) || (ocr && (!/\p{L}{3}|\p{L}\d/u.test(t) || /^(?:[a-z]{0,2}uc)?tions?$/i.test(t))) /* V24.30 morceau de logo (« Fr », « TIONS ») */ || t.length > 60 || /\||\S{25,}/.test(t)) continue; // ni code (« …=|IDS| », suite sans espace)
    // V24.30 capture : un seul mot court est souvent un logo mal lu (« Looreeee ») ; le nom écrit juste au-dessus de l'adresse est plus sûr
    if (ocr && /^\S{1,9}$/.test(t)) { const a = p1.findIndex((l, j) => j > i && j <= fin + 2 && /^\d{1,4}\s*(?:bis|ter)?[ ,]+(?:rue|av|bd|boul|quai|all|esp|pl|ch|imp|route|cours)/i.test(l.s)), h = a > i + 1 ? segs(p1[a - 1]).find(s => s.x < l.W * .45) : null; if (h && /^[\p{L}\d'&.-]{2,}(?: [\p{L}\d'&.-]{2,})+$/u.test(h.s.trim()) && !NON.test(h.s)) return h.s.trim(); }
    return t;
  }
  return '';
}
