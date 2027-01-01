'use strict'; // 507 · Moteur : arrêts et congés (V22.45) : jours comptés pour les 507 h, période allongée, indemnités journalières reçues et estimées (voir CARTE.md)
// ---------- arrêts et congés ----------
// maladie (a.ald : affection longue durée), paternité, maternité, adoption, accident du travail, congé supplémentaire de naissance (créé en juillet 2026)
const ARRETS = ['maladie', 'paternite', 'maternite', 'adoption', 'at', 'naissance'];
const isArret = a => ARRETS.includes(a.type), isAld = a => a.type === 'maladie' && !!a.ald, isConge = a => a.type === 'maternite' || a.type === 'adoption';
const typeNom = a => isAld(a) ? 'Arrêt longue durée (ALD)' : TYPES[a.type] || 'Activité';
// a.indem, « indemnisé par » : '' Sécurité sociale, 'audiens' (maternité seulement), 'non' personne
const indemDe = a => a.indem === 'non' || (a.indem === 'audiens' && a.type === 'maternite') ? a.indem : '';
// jours de carence d'un arrêt maladie : les premiers jours, pas indemnisés (3 si rien n'est saisi)
const carenceDe = a => a.type !== 'maladie' ? 0 : has(a.carence) ? Math.max(0, Math.floor(num(a.carence))) : 3;
const arretFin = a => Math.min(D(a.end || a.start), D(a.start) + 1099); // 3 ans au plus : une année mal tapée ne bloque pas l'appli
// périodes des contrats (une facture d'auto-entrepreneur n'est pas un contrat)
function contratsSpan() { const L = []; for (const a of S.acts) if (a.type === 'emploi' && !isAE(a) && a.start) L.push([D(a.start), D(a.end || a.start)]); return L; }
// jours d'un arrêt, ou d'une suspension de contrat, selon leur effet sur les droits (annexes 8 et 10, art. 3, 11 § 2 et 19 ; guide « Intermittents » de France Travail) :
//  h : comptés 5 h pour les 507 h. Pendant un contrat : tous, carence comprise. Hors contrat et indemnisés : maternité, adoption, accident du travail, ALD (avec un droit déjà ouvert)
//  n : maladie ou paternité indemnisée hors contrat : 0 h, la période de 12 mois est allongée d'autant, sans les jours de carence
//  x : maternité, adoption et ALD hors contrat : retirés de la période pour le salaire de référence (pas l'accident du travail)
//  c : nombre de jours pendant un contrat
// Congé supplémentaire de naissance : aucune heure comptée (pas de règle officielle trouvée au 25/12/2026) ; l'allocation, elle, s'arrête pendant le congé
function arretJours(a, spans) {
  const r = {h: [], n: [], x: [], c: 0};
  if (!a.start || !(isArret(a) || a.type === 'suspension')) return r;
  const s = D(a.start), e = arretFin(a), L = (spans || contratsSpan()).filter(([x, y]) => y >= s && x <= e);
  const paye = isArret(a) && indemDe(a) !== 'non', droits = isAld(a) ? S.rights.filter(R => R.debut).map(R => D(R.debut)) : [];
  for (let d = s; d <= e; d++) {
    const ct = L.some(([x, y]) => d >= x && d <= y); if (ct) r.c++;
    if (a.type === 'naissance') continue;
    if (ct || (paye && a.type === 'at')) r.h.push(d);
    else if (paye && (isConge(a) || droits.some(x => x <= d))) { r.h.push(d); r.x.push(d); }
    else if (paye && d >= s + carenceDe(a)) r.n.push(d);
  }
  return r;
}
// tous les arrêts ensemble : un jour couvert par deux arrêts ne compte qu'une fois (gardé avec CAPC, remis à zéro à chaque changement)
function arretsJours() {
  const memo = CAPC && CAPC.src === S.acts && CAPC.n === S.acts.length ? CAPC : null; if (memo && memo.arrets) return memo.arrets;
  const r = {h: new Set(), n: new Set(), x: new Set()}, L = S.acts.filter(a => a.start && (isArret(a) || a.type === 'suspension'));
  if (!L.length) return r;
  const sp = contratsSpan();
  for (const a of L) { const j = arretJours(a, sp); for (const k of ['h', 'n', 'x']) for (const d of j[k]) r[k].add(d); }
  for (const d of r.h) r.n.delete(d);
  if (memo) memo.arrets = r;
  return r;
}
const nbJours = (E, lo, hi) => { let n = 0; for (const d of E) if (d >= lo && d <= hi) n++; return n; };
// effet d'un arrêt, pour sa fiche et l'Agenda (a peut être une saisie en cours) : heures, jours d'allongement, jours sans allocation
//  dbl : jours déjà comptés par un autre arrêt, commencé avant lui ; hors : jours hors contrat ; suivi : un contrat des annexes 8 ou 10 finit après l'arrêt
function arretEffet(a) {
  const sp = contratsSpan(), j = arretJours(a, sp), H0 = new Set(), N0 = new Set(), H = new Set(); // H0, N0 : jours des arrêts commencés avant ; H : jours comptés 5 h par n'importe quel autre
  for (const b of S.acts) if (b.id !== a.id && b.start && (isArret(b) || b.type === 'suspension')) { const k = arretJours(b, sp), av = b.start < a.start || (b.start === a.start && b.id < a.id); for (const d of k.h) { H.add(d); if (av) H0.add(d); } if (av) for (const d of k.n) N0.add(d); }
  const h = j.h.filter(d => !H0.has(d)).length, n = j.n.filter(d => !N0.has(d) && !H.has(d)).length, tot = a.start ? Math.max(0, arretFin(a) - D(a.start) + 1) : 0;
  return {tot, h, heures: 5 * h, n, x: j.x.length, c: j.c, hors: tot - j.c, dbl: j.h.length + j.n.length - h - n, suivi: S.acts.some(b => b.type === 'emploi' && !CAT_ZERO.includes(b.cat) && b.start && D(b.end || b.start) > arretFin(a))};
}

// ---------- indemnités journalières ----------
// versements saisis dans la fiche : a.ijs = [{id, d : date, net : montant reçu, pas : impôt prélevé}], comptés au mois de leur date
// ameli.fr (12/2026) : montant versé = brut − CSG − CRDS 0,5 % ; net imposable = brut − CSG déductible (toute, sauf 2,4 points)
// V24.5 CSG à la date du versement : celle des allocations (csgrr) pour la maladie et l'accident du travail ; 6,2 % pour la maternité, la paternité, l'adoption et la naissance
const ijCsg = (a, d) => a.type === 'maladie' || a.type === 'at' ? csgPlein(d) : 6.2, ijNet = (a, d) => 1 - (ijCsg(a, d) + .5) / 100, IJ_AUDIENS = 15.5; // Audiens, maternité sans indemnisation de la Sécurité sociale : brut par jour
// V25.6 part imposable, à la date du versement. Dès les revenus de 2026 (loi de finances pour 2027, art. 2) : tout pour un accident du travail, la moitié pour une ALD ; avant : la moitié et rien
const ijPart = (a, d) => { const n = String(d || DS(TODAY)) >= '2026'; return isAld(a) ? (n ? .5 : 0) : a.type === 'at' && !n ? .5 : 1; };
const ijNI = (a, net, d) => net / ijNet(a, d) * (1 - (ijCsg(a, d) - CSG_ND) / 100) * ijPart(a, d);
const ijQui = a => indemDe(a) === 'audiens' ? 'Audiens (maternité)' : 'Assurance Maladie';
const ijVers = a => !isArret(a) ? [] : (a.ijs || []).filter(v => v && has(v.d) && num(v.net) + num(v.pas) > 0).map(v => { const pas = r2(num(v.pas)), net = r2(num(v.net) + pas); return {id: v.id, d: v.d, ym: ymOf(v.d), pas, net, ap: r2(net - pas), ni: r2(ijNI(a, net, v.d))}; });
// salaires et heures retenus par l'Assurance Maladie, activité discontinue (ameli.fr) : 12 mois civils avant l'arrêt ou, hors contrat, avant la fin du dernier contrat
// (indemnisé par France Travail, on garde les droits qu'on avait à la fin du contrat). Salaire journalier = salaires bruts / 365, chaque mois dans la limite du plafond.
function ijBase(a) {
  const s = D(a.start); let C = S.acts.filter(b => b.type === 'emploi' && !isAE(b) && b.start && b.start <= a.start);
  if (!C.length) return null;
  const ref = Math.min(s, D(C.reduce((m, b) => (b.end || b.start) > m ? b.end || b.start : m, '')) + 1), ym = ymOf(DS(ref)), m0 = ymFirst(ym), M = {};
  if (s - ref > 365 && !S.rights.some(R => R.debut && D(R.debut) <= s && rightEnd(R) >= s)) return null; // plus d'un an sans contrat ni droit ouvert
  C = C.filter(b => D(b.end || b.start) >= ref - 400); // seulement les contrats de la période
  const J = new Map(C.map(b => [b, partsJour(b)]));
  const heures = (lo, hi) => C.reduce((t, b) => t + (heuresOf(b) + (CAT_ZERO.includes(b.cat) ? 0 : 16 * num(b.cachets))) * partEntre(J.get(b), lo, hi), 0); // un cachet vaut 16 h pour l'Assurance Maladie
  for (const b of C) for (const sh of monthShares(b)) if (sh.ym < ym && sh.ym >= ymAdd(ym, -12)) M[sh.ym] = (M[sh.ym] || 0) + brutOf(b) * sh.f;
  const mois = (n, max = Infinity) => Object.entries(M).reduce((t, [m, v]) => t + (m >= ymAdd(ym, -n) ? Math.min(v, max) : 0), 0);
  const smic = smicAt(a.start), pss = P(a.start).pmss, h3 = Math.max(heures(ymFirst(ymAdd(ym, -3)), m0 - 1), heures(ref - 90, ref - 1)), h12 = Math.max(heures(ymFirst(ymAdd(ym, -12)), m0 - 1), heures(ref - 365, ref - 1));
  const an = h12 >= 600 || mois(12) >= 2030 * smic;
  return {h3, h12, an, ok: h3 >= 150 || mois(6) >= 1015 * smic || an, // condition d'accès ; an : celle demandée au-delà de 6 mois d'arrêt
    mal: mois(12, 1.4 * smicAt(DS(ymFirst(ymOf(a.start)) - 1)) * 35 * 52 / 12) / 365, // maladie : 1,4 SMIC au plus par mois (SMIC du mois d'avant)
    mat: mois(12, pss) / 365, // maternité, paternité, adoption, naissance : plafond de la Sécurité sociale
    tot: mois(12) / 365, at: Math.min(mois(12) / 365, r2(12 * pss * (a.start < '2026-11-01' ? .00834 : .00226)))}; // accident du travail : plafond baissé le 01/11/2026 (décret 2026-909)
}
// indemnité brute du jour k de l'arrêt (0 : premier jour)
function ijJour(a, k, B) {
  if (indemDe(a) === 'audiens') return IJ_AUDIENS;
  if (a.type === 'maladie') return k < carenceDe(a) ? 0 : r2(B.mal * .5);
  if (a.type === 'at') return r2(Math.min(B.at * (k < 28 ? .6 : .8), B.tot * .79)); // jamais plus que le salaire net (brut − 21 %)
  return r2(B.mat * .79 * (a.type !== 'naissance' ? 1 : k < ymDays(ymOf(a.start)) ? .7 : .6)); // naissance : 70 % le 1er mois, 60 % le 2e
}
// estimation d'un arrêt : B (ijBase), ok (condition remplie), j jours payés, jour (net du 1er jour payé), net (total), mois {mois: net pas encore versé}, ni {mois: son net imposable}
// les versements saisis remplacent l'estimation : les premiers jours sont tenus pour payés, à hauteur de ce qui est reçu ; un versement après la fin de l'arrêt solde le tout
function ijEst(a) {
  const o = {B: null, ok: false, j: 0, jour: 0, net: 0, mois: {}, ni: {}, jr: {}};
  if (!isArret(a) || !a.start || indemDe(a) === 'non') return o;
  const aud = indemDe(a) === 'audiens', B = o.B = ijBase(a); if (!B && !aud) return o;
  o.ok = aud || a.type === 'at' || B.ok; if (!o.ok) return o;
  const s = D(a.start), n = arretFin(a) - s + 1, max = aud || a.type === 'at' || B.an ? n : Math.min(n, 182), V = ijVers(a), fini = V.some(v => D(v.d) > s + n - 1); // plus de 6 mois : condition sur 12 mois
  let recu = V.reduce((t, v) => t + v.net, 0);
  for (let k = 0; k < max; k++) {
    const pd = DS(s + k + 14), x = ijJour(a, k, B) * ijNet(a, pd); if (!(x > 0)) continue; // versées environ tous les 14 jours
    o.j++; o.net += x; if (!o.jour) o.jour = r2(x);
    if (fini) continue;
    if (recu > x / 2) { recu -= x; continue; }
    const ym = ymOf(DS(s + k)); o.mois[ym] = (o.mois[ym] || 0) + x; o.ni[ym] = (o.ni[ym] || 0) + ijNI(a, x, pd); o.jr[ym] = (o.jr[ym] || 0) + 1;
  }
  o.net = r2(o.net); return o;
}
// indemnités par mois, avant impôt (net), net imposable (ni), après impôt prélevé (ap), impôt (pas) ; est, estNI, estPas : la part estimée, comprise dedans. qui : le détail par organisme
function ijTous() {
  const M = {}, vide = () => ({net: 0, ni: 0, ap: 0, pas: 0, est: 0, estNI: 0, estPas: 0, estJ: 0});
  const g = (ym, q) => { const m = M[ym] || (M[ym] = {...vide(), qui: {}}); return [m, m.qui[q] || (m.qui[q] = vide())]; };
  for (const a of S.acts) if (isArret(a) && a.start) {
    const q = ijQui(a);
    for (const v of ijVers(a)) for (const m of g(v.ym, q)) for (const k of ['net', 'ni', 'ap', 'pas']) m[k] += v[k];
    const E = ijEst(a); for (const [ym, x] of Object.entries(E.mois)) for (const m of g(ym, q)) { m.est += x; m.estNI += E.ni[ym]; m.estJ += E.jr[ym]; }
  }
  for (const [ym, m] of Object.entries(M)) {
    const L = Object.values(m.qui); // impôt estimé comme pour l'ARE : ton taux s'il est transmis, sinon le taux neutre d'un jour, organisme par organisme (V25.6)
    for (const x of L) x.estPas = avantPas(ym) || !(x.estNI > 0) ? 0 : x.estNI * areRate(ym, x.estNI / x.estJ, DS(ymLast(ym)));
    m.estPas = L.reduce((t, x) => t + x.estPas, 0);
    for (const x of [m, ...L]) { x.net += x.est; x.ni += x.estNI; x.pas += x.estPas; x.ap += x.est - x.estPas; for (const k of Object.keys(x)) if (k !== 'qui') x[k] = r2(x[k]); }
  }
  return M;
}
const ijReel = q => ({...q, net: r2(q.net - q.est), ni: r2(q.ni - q.estNI), ap: r2(q.ap - q.est + q.estPas), pas: r2(q.pas - q.estPas), est: 0, estNI: 0, estPas: 0}); // V23.30 sans la part estimée
const ijMois = ym => (calc().ij || {})[ym] || {net: 0, ni: 0, ap: 0, pas: 0, est: 0, estNI: 0, estPas: 0, qui: {}};
const ijAny = () => Object.keys(calc().ij || {}).length > 0; // des indemnités à montrer ? sinon rien n'apparaît dans Revenus
// ---------- rappels ----------
// arrêt déclaré à France Travail : coché dans la fiche ou l'accueil, ou dans l'actualisation d'un mois
const arretDecl = a => !!a.decl || Object.values(S.actuChk || {}).some(l => (l || []).includes('a:' + a.id));
// à la fin (francetravail.fr) : se réinscrire dans les 5 jours après un arrêt de plus de 15 jours ; après un congé maternité ou d'adoption, prévenir France Travail dans les 5 jours
const arretRepr = a => isConge(a) ? 'conge' : ['maladie', 'at'].includes(a.type) && a.start && arretFin(a) - D(a.start) + 1 > 15 ? 'arret' : '';
// V24.8 congé supplémentaire de naissance (service-public.gouv.fr, A18939) : l'allocation s'arrête pendant le congé ; prévenir France Travail 1 mois avant, ou 15 jours s'il suit un congé de paternité
function naissLim(a) {
  if (a.type !== 'naissance' || !a.start) return null;
  if (S.acts.some(b => b.type === 'paternite' && b.start && D(a.start) - arretFin(b) > 0 && D(a.start) - arretFin(b) <= 3)) return D(a.start) - 15;
  const m = ymAdd(ymOf(a.start), -1); return D(m + '-' + String(Math.min(+a.start.slice(8, 10), ymDays(m))).padStart(2, '0'));
}
function arretRappels() {
  const L = [];
  for (const a of S.acts) if (isArret(a) && a.start && a.end) {
    const e = arretFin(a), nl = naissLim(a);
    if (nl != null && TODAY >= nl - 30 && TODAY < D(a.start) && !arretDecl(a)) L.push({a, k: 'decl', lim: nl}); // V24.8 avant le congé
    if (TODAY >= D(a.start) && TODAY <= e + 5 && !arretDecl(a)) L.push({a, k: 'decl'});
    if (arretRepr(a) && TODAY > e && TODAY <= e + 15 && !a.reins) L.push({a, k: 'reins', lim: e + 5});
  }
  return L;
}
