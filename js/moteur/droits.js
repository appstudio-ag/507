'use strict'; // 507 · Moteur : droits ARE (5.4) : 507 h, AJ, franchises, CSG, examen anticipé, simulation (voir CARTE.md)
// ---------- droits (5.4) ----------
// #212 paramètres en vigueur à une date (aujourd'hui par défaut)
const P = d => ({m: pAt('ajmin', d), smic: pAt('smic', d), pmss: pAt('pmss', d), seuil: pAt('seuil', d)});
const plafond = d => 1.18 * P(d).pmss;
const curCSG = () => { const l = [...(S.csgs || [])].filter(x => x.d && D(x.d) <= TODAY).sort((a, b) => a.d < b.d ? -1 : 1).pop(); return l ? l.t : S.p.csg; };
// V24.5 CSG et CRDS (0,5 %) des allocations, sur 98,25 % du brut. Le taux plein change avec la loi : minima.json (csgrr), à la date du VERSEMENT. 2,4 points et la CRDS ne sont pas déductibles
const csgPlein = d => pAt('csgrr', d), CSG_ND = 2.4;
const csgTaux = (code, pl) => code === 'exo' ? 0 : ((code === 'reduit' ? 3.8 : pl) + .5) / 100 * .9825;
const payeLe = ym => DS(ymFirst(ymAdd(ym, 1))); // l'allocation d'un mois est versée au début du mois suivant
const ALSACE = .015; // V22.35 régime local Alsace-Moselle : 1,5 % de plus
// V22.41 AJ maximale = 34,4 % du plafond journalier des contributions (4 plafonds de la Sécurité sociale) : 174,80 € en 2024, 181,18 € en 2026
const ajMax = d => r2(.344 * 4 * 12 * P(d).pmss / 365);
// net d'un jour : brut (après la retraite) moins CSG et CRDS, qui s'arrêtent au seuil d'exonération ; csgK : part vraiment retenue
function csgJour({bac, code, als, seuil}, pl) {
  const t0 = csgTaux(code, pl), t = t0 + (als && t0 ? ALSACE : 0), c = bac <= seuil ? 0 : Math.min(t * bac, bac - seuil);
  return {csg: c, csgK: t * bac > 0 ? c / (t * bac) : 0, net: r2(bac - c)};
}
// allocation nette d'un jour du mois ym : aj.net est calculé avec la CSG aj.pl (notification, ou premier versement) ; si elle a changé depuis, le net change aussi
// V24.8 aj.rev : ce que le droit donne à partir du 1er juillet, quand l'allocation a été augmentée (hausseDe)
function ajMois(aj0, ym) {
  const aj = aj0.rev && ym >= aj0.rev.ym ? aj0.rev : aj0, pl = csgPlein(payeLe(ym)), x = aj.cs, brute = aj.brute; if (!x || x.code !== 'plein' || aj.pl === pl) return {net: aj.net, csgK: aj.csgK, pl, brute};
  const c = csgJour(x, pl); return {net: r2(aj.net + c.net - csgJour(x, aj.pl).net), csgK: c.csgK, pl, brute};
}
// verse : date du versement qui fixe la CSG (par défaut le premier mois payé)
function ajCalc(sr, nh, cat, csg, at, alsace, verse) {
  const {m, seuil} = P(at); const art = cat === 'artiste';
  const cap = art ? 13700 : 14400, hcap = art ? 690 : 720, ca = art ? .36 : .42;
  const A = m * (ca * Math.min(sr, cap) + .05 * Math.max(0, sr - cap)) / 5000;
  const B = m * (.26 * Math.min(nh, hcap) + .08 * Math.max(0, nh - hcap)) / 507;
  const C = (art ? .70 : .40) * m;
  const min = art ? 44 : 38, mx = ajMax(at);
  const brute = Math.min(mx, Math.max(A + B + C, min));
  const sjm = nh ? sr / (nh / (art ? 10 : 8)) : 0;
  const retraite = Math.max(0, Math.min(.0093 * sjm, brute - m));
  const bac = brute - retraite;
  const c0 = csg || curCSG(), cs = {bac, code: c0 === 'reduit' || c0 === 'exo' ? c0 : 'plein', als: alsace === 'oui', seuil}, pl0 = csgPlein(verse || payeLe(ymOf(typeof at === 'number' ? DS(at) : at || DS(TODAY))));
  return {A, B, C, min, brute, sjm, retraite, bac, cs, pl: pl0, ...csgJour(cs, pl0), floor: A + B + C < min, max: A + B + C > mx};
}
// V22.35 : sr = salaires bruts de la période, TOUS régimes ; mois = mois civils de la période d'indemnisation (franchise salaires répartie sur 8 mois au plus)
function franchises(jours, sr, sjm, wait=true, at, mois=8) {
  const smic = at != null ? smicAt(at) : P().smic;
  const fcp = Math.min(30, Math.floor(jours * 2.5 / 24));
  // V25.6 SMIC journalier = SMIC horaire × 35 h / 7 jours du calendrier, donc 5 h par jour et pas 7 (réponse ministérielle 13721, Assemblée nationale, 2019)
  const fsal = sjm ? Math.max(0, Math.floor(sr / (151.67 * smic) * sjm / (3 * 5 * smic) - 27)) : 0;
  const fw = wait ? 7 : 0, nm = Math.max(1, Math.min(8, mois || 8));
  return {fcp, fsal, wait: fw, total: fcp + fsal + fw, cpRate: cpRateOf(fcp), salRate: Math.ceil(fsal / nm), mois: nm};
}
const cpRateOf = fcp => fcp > 24 ? 3 : 2; // 2 jours par mois jusqu'à 24 jours de franchise, 3 au-delà
// nombre de mois civils touchés entre deux jours (inclus)
const moisCivils = (lo, hi) => { if (hi < lo) return 0; const a = ymOf(DS(lo)), b = ymOf(DS(hi)); return (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(5, 7) - +a.slice(5, 7)) + 1; };
// délai d'attente : 7 jours au plus sur une même période de 12 mois (pas de nouveau délai si un droit commencé dans les 12 mois l'a eu)
const waitDue = start => !S.rights.some(R => R.debut && R.wait === 'oui' && D(R.debut) <= start && D(R.debut) > start - 365);
const EXAM_FORM_MAX = 338;
// V24.8 heures d'enseignement (annexes 8 et 10, art. 3 § 1) : un contrat du régime général avec la case « J'y donne des cours ». 70 h au plus, 120 h à partir de 50 ans ; formation comprise, 338 h au plus.
// Elles comptent pour les 507 h, jamais dans le montant de l'allocation. Technicien : seulement si le contrat est fini à l'examen
const estEns = a => a.type === 'emploi' && a.cat === 'rg' && !!a.ens, ensMax = () => S.p.ens50 === 'oui' ? 120 : 70;
// même jour, un an plus tôt (29 février → 28 février)
const subYear = s => { const [y, m, d] = s.split('-'); const t = (+y - 1) + '-' + m + '-' + d; return DS(D((+y - 1) + '-' + m + '-01') + (+d) - 1) === t ? t : DS(D((+y - 1) + '-03-01') - 1); };
// plus : jours cherchés au-delà des 12 mois (V24.8, réadmission)
function exam(F, from, plus = 0) {
  // 12 mois précédant la fin de contrat retenue (366 jours si la période contient un 29 février), allongés des arrêts maladie entre deux contrats (arrets.js)
  const AJ = arretsJours(), lo0 = D(subYear(DS(F))) + 1; let neut = 0;
  for (let k = 0; k < 20; k++) { const n = nbJours(AJ.n, lo0 - plus - neut, F); if (n === neut) break; neut = n; }
  const lo = Math.max(lo0 - plus - neut, from == null ? -Infinity : from);
  const r = {lo, F, neut, tech:{d:0, p:0}, art:{d:0, p:0}, form:{d:0, p:0}, arr:{d:0, p:0}, ptp:{d:0, p:0}, ens:{d:0, p:0}, nr:0, sr:0, srAll:0, srDone:0, jours:0, monthsDone:{}, monthsPlan:{}};
  for (const a of S.acts) {
    if (!a.start) continue;
    const e = D(a.end || a.start); if (e < lo || e > F) continue;
    const plan = e >= TODAY ? 'p' : 'd';
    let h = 0, bucket;
    // contrat commencé avant la période : seule la part de ses jours dans la période compte
    const dl = a.type === 'emploi' || a.type === 'formation' ? dayList(a) : [], inP = dl.filter(d => d >= lo).length, f = dl.length ? inP / dl.length : 1;
    if (a.type === 'emploi' && CAT_ZERO.includes(a.cat)) { if (a.cat === 'rg') r.srAll += brutOf(a) * f; continue; } // #122 hors annexes : ni heures ni salaire de référence (V22.35 : le régime général compte pour la franchise salaires)
    if (a.type === 'emploi') { const hr = heuresRet(a); h = hr * f; r.nr += Math.max(0, heuresRetBrut(a) - hr) * f; bucket = a.cat === 'artiste' ? r.art : r.tech; r.sr += brutOf(a) * f; if (plan === 'd') r.srDone += brutOf(a) * f; r.jours += inP; }
    else if (a.type === 'formation' && a.ptp) { h = heuresOf(a) * f; bucket = r.ptp; r.sr += brutOf(a) * f; if (plan === 'd') r.srDone += brutOf(a) * f; } // V22.35 PTP : 1 h = 1 h travaillée, hors limite de 338 h
    else if (a.type === 'formation') { h = heuresOf(a) * f; bucket = r.form; }
    else continue;
    bucket[plan] += h;
  }
  // V22.45 arrêts et congés : 5 h par jour de la période, une seule fois par jour, même si l'arrêt finit après la fin de contrat retenue
  for (const d of AJ.h) if (d >= lo && d <= F) r.arr[d >= TODAY ? 'p' : 'd'] += 5;
  r.srAll += r.sr; // salaires réels
  // V22.45 maternité, adoption, ALD hors contrat (annexes, art. 11 § 2) : salaire de référence = salaires / (jours de la période − jours de congé) × jours de la période
  r.srReel = r.sr; r.conge = nbJours(AJ.x, lo, F);
  if (r.conge && r.conge < F - lo + 1) r.sr = r.sr / (F - lo + 1 - r.conge) * (F - lo + 1);
  // les heures des annexes 8 et 10 s'additionnent ; l'annexe retenue est celle qui a le plus d'heures
  r.cat = r.art.d + r.art.p > r.tech.d + r.tech.p ? 'artiste' : 'technicien';
  for (const a of S.acts) if (estEns(a) && a.start && (r.cat === 'artiste' || D(a.end || a.start) <= F)) for (const x of partsJour(a)) if (x.d >= lo && x.d <= F) r.ens[x.d >= TODAY ? 'p' : 'd'] += heuresOf(a) * x.p;
  const M = ensMax(), ed = Math.min(M, r2(r.ens.d)), ep = Math.min(M - ed, r2(r.ens.p)), fd = Math.min(EXAM_FORM_MAX - ed, r.form.d), fp = Math.max(0, Math.min(EXAM_FORM_MAX - ed - fd - ep, r.form.p));
  r.ensRet = ed + ep;
  // PTP : jours travaillés = heures / 8 (annexe 8) ou / 10 (annexe 10)
  r.jours += Math.floor((r.ptp.d + r.ptp.p) / (r.cat === 'artiste' ? 10 : 8));
  r.done = r.tech.d + r.art.d + fd + ed + r.arr.d + r.ptp.d; r.plan = r.tech.p + r.art.p + fp + ep + r.arr.p + r.ptp.p; r.total = r.done + r.plan;
  r.nht = r.total - fd - fp - r.ensRet; // V22.35 heures pour l'AJ (partie B) et le SJM : sans la formation (guide : NHT / NHTM)
  r.status = r.done >= 507 ? 'acquis' : r.total >= 507 ? 'prevu' : 'manque';
  return r;
}
function hoursByMonth(lo, hi) {
  // heures retenues par mois, séparées effectuées (jours passés) / prévues
  const M = {};
  for (const a of S.acts) {
    if (!a.start) continue;
    let h = 0, nr = 0;
    if (a.type === 'emploi') { h = heuresRet(a); nr = Math.max(0, heuresRetBrut(a) - h); } else if (a.type === 'formation') h = heuresOf(a); else continue;
    for (const x of partsJour(a)) { // V24.5 chaque jour travaillé avec ses heures
      if (x.d < lo || x.d > hi) continue;
      const ym = ymOf(DS(x.d)), m = M[ym] || (M[ym] = {d:0, p:0, n:0});
      m[x.d < TODAY ? 'd' : 'p'] += h * x.p; m.n += nr * x.p;
    }
  }
  { let left = ensMax(); // V24.8 enseignement : les premières heures jusqu'au plafond, les autres « non retenues »
    for (const x of S.acts.filter(a => a.start && estEns(a)).flatMap(a => partsJour(a).map(x => ({d: x.d, h: heuresOf(a) * x.p}))).filter(x => x.d >= lo && x.d <= hi).sort((a, b) => a.d - b.d)) {
      const ym = ymOf(DS(x.d)), m = M[ym] || (M[ym] = {d:0, p:0, n:0}), k = Math.min(left, x.h); left -= k; m[x.d < TODAY ? 'd' : 'p'] += k; m.n += x.h - k;
    } }
  for (const d of arretsJours().h) if (d >= lo && d <= hi) { const ym = ymOf(DS(d)), m = M[ym] || (M[ym] = {d:0, p:0, n:0}); m[d < TODAY ? 'd' : 'p'] += 5; } // mêmes jours que exam()
  return M;
}
// V24.8 hausse du 1er juillet (annexes 8 et 10, art. 20) : un montant noté par l'utilisateur (R.revn), sinon le salaire de référence augmenté du taux officiel (reval, minima.json)
// quand toutes ses rémunérations ont au moins 6 mois. Rend null si rien ne change pendant ce droit
const juilletDe = R => { const d = (+R.debut.slice(0, 4) + (R.debut.slice(5) >= '07-01' ? 1 : 0)) + '-07-01'; return D(d) <= rightEnd(R) ? d : ''; };
function hausseDe(R, aj) {
  const d = R.debut ? juilletDe(R) : '', ym = d.slice(0, 7); if (!d) return null;
  if (num(R.revn) > 0) { const q = ajBase({...R, ajn: R.revn, sr: '', nh: ''}); return {...q, ym, brute: q.cs && aj.cs ? aj.brute + q.cs.bac - aj.cs.bac : q.brute}; }
  const e = paramList('reval').filter(x => x.d.slice(0, 4) === d.slice(0, 4)).pop(), p = e ? e.v : 0;
  if (!(p > 0) || !aj.calc || !R.fct || R.fct >= d.slice(0, 4) + '-01-01') return null;
  const c = ajCalc(num(R.sr) * (1 + p / 100), num(R.nh), R.cat, R.csg, R.debut, R.alsace, R.debut), dn = r2(c.net - aj.calc.net);
  return dn > 0 ? {ym, net: r2(aj.net + dn), brute: c.brute, csgK: c.csgK, cs: c.cs, pl: c.pl} : null;
}
function rightAJ(R) { const aj = ajBase(R), v = aj && hausseDe(R, aj); if (v) { aj.rev = v; aj.net0 = aj.net; } return aj; } // net0 : montant d'avant la hausse
function ajBase(R) {
  if (!R) return null; // l'ancienne case « Allocation » (oui / aucune) a été retirée : sans montant ni salaire de référence, pas d'AJ
  if (num(R.sr) && num(R.nh)) { const c = ajCalc(num(R.sr), num(R.nh), R.cat, R.csg, R.debut || undefined, R.alsace, R.debut); return {net: has(R.ajn) ? num(R.ajn) : c.net, brute: c.brute, sjm: c.sjm, csgK: c.csgK, cs: c.cs, pl: c.pl, calc: c}; }
  if (has(R.ajn)) { const net = num(R.ajn), seuil = P(R.debut || undefined).seuil, pl = csgPlein(R.debut); if (net <= seuil) return {net, brute: net, sjm: 0, csgK: 0}; /* V22.41 sous le seuil : pas de CSG */ const code = R.csg === 'reduit' || R.csg === 'exo' ? R.csg : 'plein', als = R.alsace === 'oui', t = csgTaux(code, pl), brute = net / (1 - t - (t && als ? ALSACE : 0)); return {net, brute, sjm: 0, csgK: 1, cs: {bac: brute, code, als, seuil}, pl}; }
  return null;
}
// régime Alsace-Moselle supposé inchangé pour le prochain droit
const nextAlsace = () => { const R = currentRight(); return R ? R.alsace : ''; };
function rightsSorted() { return [...S.rights].filter(r => r.debut).sort((a,b) => a.debut < b.debut ? -1 : 1); }
function currentRight() { const l = rightsSorted().filter(r => D(r.debut) <= TODAY); return l.pop() || null; }
// V22.43 dernier jour d'un droit : sa date anniversaire (fin de contrat retenue + 1 an), sinon un an après son début
const rightEnd = R => R.fct ? D(addYear(R.fct)) : D(addYear(R.debut)) - 1;
const rightSet = R => ({aj: rightAJ(R), cat: R.cat, fr: rightFr(R)}); // ce que simulateRight demande d'un droit
// V22.43 droits déjà commencés, dans l'ordre, avec leurs jours : chacun s'arrête à sa date anniversaire, ou la veille du droit suivant (réadmission)
function rightsRun() {
  const L = rightsSorted().filter(R => D(R.debut) <= TODAY);
  return L.map((R, i) => ({R, ...rightSet(R), lo: D(R.debut), hi: Math.min(rightEnd(R), i + 1 < L.length ? D(L[i + 1].debut) - 1 : Infinity)})).filter(x => x.hi >= x.lo);
}
// droit que B remplace : le dernier commencé avant lui
const rightBefore = B => rightsSorted().filter(R => R.id !== B.id && R.debut < (B.debut || '')).pop() || null;
// V24.5 fin de contrat retenue : un contrat des annexes 8 ou 10. Ni une facture, ni un contrat du régime général : France Travail remonte alors à la fin de contrat d'avant (guide de l'intermittent)
const finsContrat = () => S.acts.filter(a => a.type === 'emploi' && a.start && !CAT_ZERO.includes(a.cat)).map(a => D(a.end || a.start)).sort((a, b) => a - b);
function rightsInfo() {
  const R0 = currentRight();
  const info = {R0, aj0: rightAJ(R0)}; if (info.aj0) info.aj0.net = ajMois(info.aj0, CURYM).net; // V24.5 ce qu'il donne maintenant
  const emplois = finsContrat(); // jours, du plus ancien au plus récent
  if (R0 && R0.fct) {
    const ann = D(addYear(R0.fct));
    info.ann = ann; info.end0 = ann;
    const from = D(R0.fct) + 1;
    const ends = emplois.filter(e => e <= ann && e >= from);
    let F = ends.length ? ends[ends.length-1] : ann, start = ann + 1;
    // V22.35 contrat des annexes 8 ou 10 en cours à la date anniversaire : examen reporté au 1er jour chômé, sur la fin de ce contrat (et des contrats qui s'enchaînent)
    const an = S.acts.filter(a => a.type === 'emploi' && a.start && !CAT_ZERO.includes(a.cat)).map(a => [D(a.start), D(a.end || a.start)]);
    let G = ann; for (let k = 0; k < 400; k++) { const c = an.filter(([x, y]) => x <= G + (k ? 1 : 0) && y > G); if (!c.length) break; G = Math.max(...c.map(z => z[1])); }
    if (G > ann) { F = G; start = G + 1; info.report = DS(start); }
    info.from = from;
    info.next = nextRight(F, from, start);
  } else {
    const F = emplois.length ? emplois[emplois.length-1] : TODAY;
    info.next = nextRight(F, null, F + 1);
  }
  // examen suivant
  if (info.next) { const N = info.next; const ex2 = exam(D(N.end), D(N.fct) + 1); info.after = {date: N.end, from: N.fct, ex: ex2}; }
  return info;
}
function nextRight(F, from, start) {
  const ex = exam(F, from);
  const c = ajCalc(ex.sr, ex.nht, ex.cat, undefined, start, nextAlsace());
  const fr = franchises(ex.jours, ex.srAll, c.sjm, waitDue(start), F, moisCivils(start, D(addYear(DS(F)))));
  return {fct: DS(F), debut: DS(start), end: addYear(DS(F)), ex, aj: c, fr, cat: ex.cat};
}
// V24.8 pas 507 h à la date anniversaire (annexes 8 et 10, art. 9 § 1). null si les 507 h y sont, ou sans droit en cours
//  b) heures plus anciennes : à chaque fin de contrat suivante, on remonte au-delà de 12 mois, avec 42 h de plus à trouver par période de 30 jours, sans dépasser la dernière ouverture (heures déjà utilisées)
//  e) clause de rattrapage : 338 h dans les 12 mois avant la date anniversaire, et 5 fois 507 h (ou 5 ouvertures de droits) dans les 10 ans avant la fin de contrat du droit en cours
function examPlus(F, from) { // le premier palier atteint, sinon celui où il manque le moins d'heures
  let b = null;
  for (let k = 0; k <= 60; k++) { const ex = exam(F, from, 30 * k), need = 507 + 42 * k; if (!b || need - ex.total < b.need - b.ex.total) b = {F, k, ex, need}; if (ex.total >= need || ex.lo <= from) break; }
  return b;
}
function sansDroit(info) {
  const R = info.R0, N = info.next, ann = info.ann; if (!R || !R.fct || ann == null || !N || N.ex.total >= 507) return null;
  const from = info.from, fin = from - 1, dix = fin - 3652, q = {ann, from, h: exam(ann, from).total, tard: null, now: null};
  q.n10 = S.rights.filter(x => x.id !== R.id && x.debut && D(x.debut) <= fin && D(x.debut) > dix).length;
  q.ok10 = q.n10 >= 5 || S.acts.reduce((t, a) => { const e = a.type === 'emploi' && a.start ? D(a.end || a.start) : 0; return t + (e > dix && e <= fin ? heuresRet(a) : 0); }, 0) >= 5 * 507;
  for (const F of new Set(finsContrat())) if (F > ann) { const x = examPlus(F, from); if (x.ex.total >= x.need) { q.tard = x; break; } }
  if (TODAY > ann && !q.tard) q.now = examPlus(TODAY, from);
  return q;
}
// examen anticipé arrêté au dernier contrat effectué à ce jour
function anticipatedNow(info) {
  const from = info.from != null ? info.from : null;
  const ends = finsContrat().filter(e => e < TODAY && (from == null || e >= from));
  if (!ends.length) return null;
  const F = ends[ends.length - 1], ex = exam(F, from), c = ajCalc(ex.sr, ex.nht, ex.cat, undefined, F + 1, nextAlsace());
  return {F: DS(F), ex, aj: c, fr: franchises(ex.jours, ex.srAll, c.sjm, waitDue(F + 1), F, moisCivils(F + 1, D(addYear(DS(F))))), debut: DS(F + 1), end: addYear(DS(F))};
}
// V22.29 : heures et brut des jours a0 → b0 seulement (comme monthStats) : le travail fait avant le début du droit ne retire pas de jours
function moisPart(a0, b0) {
  let heures = 0, bcum = 0;
  for (const a of S.acts) {
    if ((a.type !== 'emploi' && !(a.type === 'formation' && a.remun)) || !a.start) continue;
    const s = D(a.start), e = D(a.end || a.start), lo = Math.max(s, a0), hi = Math.min(e, b0); if (hi < lo) continue;
    const f = (hi - lo + 1) / (e - s + 1), N = nets(a);
    heures += heuresCumul(a) * (f === 1 ? 1 : partEntre(partsJour(a), lo, hi)); bcum += (N.ae ? N.netimp : N.brut) * f;
  }
  return {heures, bcum};
}
// indemnisation mois par mois d'un droit (rightSet) du jour lo au jour hi, ajoutée à acc.out
function simulateRight({aj, cat, fr, lo, hi}, acc) {
  let wait = fr.wait, cp = fr.fcp, sal = fr.fsal, spe = fr.fspe || 0, paid = 0, cpRel = 0, salRel = 0; const cpRate = fr.cpRate || cpRateOf(fr.fcp), salRate = fr.salRate || Math.ceil(fr.fsal / Math.max(1, Math.min(8, fr.mois || 8)));
  const blockedTypes = a => isArret(a) || a.type === 'suspension' || (a.type === 'formation' && a.susp);
  const MS = acc.ms;
  for (let ym = ymOf(DS(lo)); ymFirst(ym) <= hi; ym = ymAdd(ym, 1)) {
    const a0 = Math.max(lo, ymFirst(ym)), b0 = Math.min(hi, ymLast(ym)); if (b0 < a0) continue;
    const days = b0 - a0 + 1, dj = ajMois(aj, ym);
    const blocked = new Set();
    for (const a of S.acts) { if (!blockedTypes(a) || !a.start) continue; const s = Math.max(D(a.start), a0), e = Math.min(D(a.end||a.start), b0); for (let d = s; d <= e; d++) blocked.add(d); }
    const m = a0 > ymFirst(ym) || b0 < ymLast(ym) ? moisPart(a0, b0) : MS[ym] || {}, pl = plafond(ymFirst(ym)); // #212 plafond Sécu du mois ; V22.29 : mois coupé par le début ou la fin du droit → seulement les heures et le brut de ses jours
    const hM = m.heures || 0, bM = m.bcum != null ? m.bcum : (m.brut || 0);
    const nonInd = cat === 'artiste' ? Math.floor(hM * 1.3 / 10) : Math.floor(hM * 1.4 / 8);
    let j = Math.max(0, days - blocked.size - nonInd), cap = false; const j0 = j;
    if (bM >= pl) { j = 0; cap = true; }
    else { const lim = Math.ceil((pl - bM) / dj.brute); if (j > lim) { j = lim; cap = true; } }
    const cj = j0 - j; // V24.44 jours perdus à cause du plafond de cumul (détail de l'Accueil)
    const sp = Math.min(j, spe); spe -= sp; j -= sp; // #111 franchise spécifique en premier
    const w = Math.min(j, wait); wait -= w; j -= w;
    // V22.35 ordre du guide : franchise CP du mois, franchise salaires du mois, puis reliquats CP et salaires des mois d'avant (#115 jours non pris reportés)
    const c1 = Math.min(j, cp, cpRate); cp -= c1; j -= c1;
    const s1 = Math.min(j, sal, salRate); sal -= s1; j -= s1;
    const c2 = Math.min(j, cp, cpRel); cp -= c2; j -= c2;
    const s2 = Math.min(j, sal, salRel); sal -= s2; j -= s2;
    cpRel = Math.min(cp, cpRel - c2 + cpRate - c1); salRel = Math.min(sal, salRel - s2 + salRate - s1);
    const c = c1 + c2, s = s1 + s2;
    const prev = acc.out[ym] || {jours:0, are:0, cap:false, aj:0, fw:0, fc:0, fs:0};
    paid += j;
    acc.out[ym] = {jours: prev.jours + j, are: prev.are + j * dj.net, areEst0: (prev.areEst0 || 0) + j * dj.net, cap: prev.cap || cap, aj: dj.net, fw: prev.fw + w, fc: prev.fc + c, fs: prev.fs + s, ajb: dj.brute, fsp: (prev.fsp || 0) + sp, cj: (prev.cj || 0) + cj};
  }
  return {wait, cp, sal, spe, left: wait + cp + sal + spe, paid};
}
// #111/#112 franchises du droit en cours non écoulées à une date (bascule vers un nouveau droit) → montant à rembourser
const rightFr = R => ({wait: R.wait === 'oui' ? 7 : 0, fcp: num(R.fcp), fsal: num(R.fsal), fspe: num(R.fspe), mois: R.debut && R.fct ? moisCivils(D(R.debut), D(addYear(R.fct))) : 8}); // V22.35 franchise salaires répartie sur les mois du droit (8 au plus) // délai d'attente seulement s'il est indiqué (vide = aucun)
function frLeftAt(endDay) { const R = currentRight(); return R ? tropCalc(R, endDay + 1, {}) : null; }
// V22.43 trop-perçu d'une réadmission (annexes 8 et 10, art. 23 § 2 ; France Travail, « Demande d'allocation anticipée ») :
//  · days : jours de franchise du droit A jamais appliqués, dans la limite des jours versés, au montant de l'allocation de A ;
//  · re : examen anticipé, le nouveau droit part du lendemain de la fin de contrat retenue : ce que A a déjà versé depuis, moins ce que le nouveau droit donne pour ces jours.
// db : premier jour du nouveau droit b (rightSet), paid : dernier jour déjà payé avec A ; full : ARE du dernier mois payé avec A
function tropCalc(A, db, b, paid, ms = monthStats()) {
  const a = rightSet(A), lo = D(A.debut), end = rightEnd(A), hi = Math.min(end, db - 1), to = Math.min(end, paid || 0);
  if (!a.aj || !(hi >= lo)) return {days: 0, re: 0, full: 0, amount: 0};
  const run = (x, lo, hi) => { const out = {}, st = simulateRight({...x, lo, hi}, {out, ms}); return {...st, out, are: Object.values(out).reduce((t, m) => t + m.are, 0)}; };
  const cut = run(a, lo, hi), days = Math.min(cut.left, cut.paid);
  let re = 0, full = 0;
  if (to >= db && b.aj) { const w = run(a, lo, to); re = Math.max(0, r2(w.are - cut.are - run(b, db, to).are)); full = w.out[ymOf(DS(to))].are; }
  return {days, re, full, amount: r2(days * a.aj.net + re)};
}
// trop-perçu estimé quand le droit B commence. Examen anticipé : re ne compte que si l'ARE reçue le mois de la bascule montre qu'il a été payé avec l'ancien droit ;
// sans ARE saisie, l'estimation de ce mois tient déjà compte du nouveau droit (dej : ce qui aurait été versé en trop)
function tropOf(B, ms) {
  const A = rightBefore(B); if (!A) return {days: 0, re: 0, amount: 0};
  const sw = ymOf(B.debut), c = {A, ...tropCalc(A, D(B.debut), rightSet(B), sw < CURYM ? ymLast(sw) : 0, ms)}; if (!c.re) return c;
  const q = areRecu(sw), k = areKde(A, rightAJ(A), sw), apres = q && !q.avis && !q.pas ? 1 - k * areRate(sw, ajMois(rightAJ(A), sw).net * k) : 1; // virement seul : montant après impôt
  return q && q.net + q.pas >= (c.full - c.re / 2) * apres ? c : {...c, re: 0, dej: q ? 0 : c.re, amount: r2(c.amount - c.re)};
}
// part d'une allocation du mois que France Travail peut retenir au plus (code du travail, art. R3252-2, sans personne à charge) : V25.6 limites par an datées (minima.json, saisie), au barème du jour du versement
const SAISIE_F = [1 / 20, 1 / 10, 1 / 5, 1 / 4, 1 / 3, 2 / 3, 1];
const saisieL = () => { const ok = l => (Array.isArray(l) ? l : []).filter(x => x && x.d && Array.isArray(x.g) && x.g.length === 6), l = ok(MINIMA.saisie); return l.length ? l : MINIMA_DEF.saisie; };
const saisie = (mois, ds) => { const L = saisieL(), g = (L.filter(x => x.d <= ds).pop() || L[0]).g; let lo = 0, s = 0; SAISIE_F.forEach((f, i) => { const hi = i < 6 ? +g[i] : Infinity; s += Math.max(0, Math.min(mois * 12, hi) - lo) * f; lo = hi; }); return r2(s / 12); };
// ARE vraiment reçue pour un mois : avis de paiement (#162, Agenda) ou virement de la tuile (#110). #160 / #161 l'impôt prélevé n'est connu qu'avec l'avis, jamais reconstitué
function areRecu(ym) {
  const p = S.pay[ym + '|' + FT]; if (!p) return null;
  const pas = has(p.avisP) ? r2(num(p.avisP)) : 0;
  if (has(p.avisN)) return {net: r2(num(p.avisN)), pas, avis: true};
  return p.recv && (p.amts || []).some(has) ? {net: r2(p.amts.reduce((s, v) => s + num(v), 0)), pas} : null;
}
// V24.8 montant par jour d'un avis de paiement, comparé à celui du droit (avant impôt) : {par, du, d : écart, sansP : impôt prélevé pas saisi}. null sans jours ou net saisis, mois de deux droits, ou trop-perçu retenu ce mois-là
function avisJour(ym, v = S.pay[ym + '|' + FT] || {}) {
  const j = num(v.avisJ), n = num(v.avisN) + num(v.avisP), x = calc().sim[ym] || {}, L = rightsRun().filter(q => q.aj && q.lo <= ymLast(ym) && q.hi >= ymFirst(ym));
  if (!(j > 0) || !(n > 0) || L.length !== 1 || x.tp || x.tpEst) return null;
  const par = r2(n / j), du = r2(ajMois(L[0].aj, ym).net); return {ym, par, du, d: r2(par - du), sansP: !has(v.avisP), R: L[0].R};
}
// #118 rapport ARE nette imposable / ARE nette (non déductibles : CSG 2,4 % et CRDS 0,5 % au taux plein, CRDS 0,5 % au taux réduit)
// V22.41 q : part de la CSG vraiment retenue (0 sous le seuil d'exonération, moins de 1 juste au-dessus)
function areImpK(csg, alsace, q = 1, pl = csgPlein()) { const c = csg || curCSG(), x = alsace === 'oui' ? ALSACE : 0; return c === 'exo' ? 1 : (1 - q * ((c === 'reduit' ? 3.8 : pl - CSG_ND) / 100 * .9825 + x)) / (1 - q * (csgTaux(c, pl) + x)); } // V22.35 cotisation Alsace-Moselle déductible
// #118/#123 taux transmis → ton taux personnel ; non transmis → grille du taux neutre. V25.6 une allocation se calcule par jour : la tranche est celle du net imposable d'UN jour × 26 (jour),
// pas celle du total du mois (BOFiP, BOI-IR-PAS-20-20-30-10, § 180 ; vérifié sur un avis de paiement). Grille en vigueur le jour du versement (d)
const areRate = (ym, jour, d = payeLe(ym)) => transmisAt(ym) ? persoRate(ym) : neutreRate(jour * 26, d);
// V22.43 ce rapport pour un mois : celui du droit qui couvre ce mois
function areK(ym, runs = rightsRun()) { const x = runs.filter(q => ymOf(q.R.debut) <= ym).pop() || runs[0]; return areKde(x && x.R, x && x.aj, ym); }
const areKde = (R, aj, ym) => { const m = aj ? ajMois(aj, ym) : {csgK: 1, pl: csgPlein(payeLe(ym))}; return areImpK(R && R.csg, R && R.alsace, m.csgK, m.pl); };
function simulate() {
  const info = rightsInfo(), runs = rightsRun();
  const acc = {out:{}, ms: monthStats()}, vide = () => ({jours: 0, are: 0, areEst0: 0, cap: false, fw: 0, fc: 0, fs: 0, fsp: 0});
  // V22.43 tous les droits commencés comptent : quand un nouveau droit démarre, l'ARE du précédent reste dans les revenus et l'impôt
  for (const x of runs) if (x.aj) simulateRight(x, acc);
  // mois partagé par deux droits : la part du seul droit en cours, pour sa carte dans Admin
  { const [p, x] = runs.slice(-2), sw = x && ymOf(x.R.debut); if (x && x.aj && x.R === info.R0 && ymOf(DS(p.hi)) === sw) simulateRight({...x, hi: Math.min(x.hi, ymLast(sw))}, {out: info.own = {}, ms: acc.ms}); }
  // V22.43 avis ou virement saisi pour un mois sans droit enregistré : c'est de l'argent reçu, il compte
  for (const key of Object.keys(S.pay)) { const ym = key.slice(0, 7); if (key === ym + '|' + FT && !acc.out[ym] && areRecu(ym)) acc.out[ym] = vide(); }
  // #110 : l'ARE reçue (tuile France Travail) remplace l'estimation
  // #118 prélèvement à la source sur l'ARE : base = ARE nette imposable du mois ; taux transmis à France Travail = taux perso, sinon grille du taux non personnalisé (sans abattement)
  const kOf = ym => areK(ym, runs);
  // #163 taux réellement appliqué par France Travail = celui du dernier avis saisi (impôt / net imposable) ; sinon taux supposé
  const avisRates = Object.keys(S.pay).filter(key => key.endsWith('|France Travail')).map(key => [key.slice(0, 7), S.pay[key]]).filter(([, q]) => has(q.avisN) && has(q.avisP) && (num(q.avisN) + num(q.avisP)) > 0).map(([m, q]) => [m, num(q.avisP) / ((num(q.avisN) + num(q.avisP)) * kOf(m))]).sort((a, b) => a[0] < b[0] ? -1 : 1);
  const ftRate = (ym, jour) => { if (!avisRates.length) return areRate(ym, jour); const prev = avisRates.filter(r => r[0] <= ym); return (prev.length ? prev[prev.length - 1] : avisRates[0])[1]; };
  // V22.43 trop-perçu de chaque réadmission : montant demandé (tp) s'il est saisi, sinon l'estimation ; L : les mois où il est rendu
  info.trop = [];
  for (const {R: B, lo, hi} of runs) {
    const c = tropOf(B, acc.ms), sw = ymOf(B.debut), real = has(B.tp), amt = real ? r2(num(B.tp)) : c.amount; if (!(amt > 0)) continue;
    if (real && c.dej) { const x = acc.out[sw], p = Math.min(c.dej, Math.max(0, amt - c.amount)); x.are += p; x.areEst0 += p; } // demandé au-delà des franchises : le mois de la bascule avait été payé avec l'ancien droit
    const t = {...c, B, amt, real, moi: B.tpr === 'moi' && B.tpd || '', L: []}; info.trop.push(t);
    let rest = amt;
    if (t.moi) { // remboursé par toi, en une ou plusieurs fois à partir de tpd : retiré de ces mois-là et de leur net imposable
      const n = Math.max(1, Math.min(60, Math.round(num(B.tpn)))), k = kOf(ymAdd(sw, -1));
      for (let i = 0; i < n; i++) { const m = ymAdd(ymOf(t.moi), i), x = acc.out[m] = acc.out[m] || vide(), p = i < n - 1 ? r2(amt / n) : rest, r = {ym: m, p, ni: r2(p * k), i, n, t}; rest = r2(rest - p); t.L.push(r); (x.tpL = x.tpL || []).push(r); x.tpMoi = r2((x.tpMoi || 0) + p); x.tpNI = r2((x.tpNI || 0) + r.ni); }
      continue;
    }
    // retenu par France Travail sur les allocations du nouveau droit : tpm par mois, sinon la part saisissable. Une ARE reçue saisie est déjà nette de la retenue
    for (let m = c.A && lo <= rightEnd(c.A) ? ymAdd(sw, 1) : sw; rest > 0 && ymFirst(m) <= hi; m = ymAdd(m, 1)) {
      const x = acc.out[m], are = x ? r2(x.are) : 0, q = Math.min(rest, are, num(B.tpm) || saisie(are, payeLe(m))); if (!(q > 0)) continue;
      t.L.push({ym: m, p: q}); rest = r2(rest - q);
      if (areRecu(m)) x.tpEst = r2((x.tpEst || 0) + q); else { x.are = r2(are - q); x.tp = r2((x.tp || 0) + q); }
    }
  }
  for (const [ym, x] of Object.entries(acc.out)) {
    const p = S.pay[ym + '|' + FT], q = areRecu(ym), k = kOf(ym), jour = (x.aj || (x.jours ? x.are / x.jours : 0)) * k; // net imposable d'un jour
    x.joursEst = x.jours; if (p && has(p.avisJ)) x.jours = num(p.avisJ); // #162 jours de l'avis (Agenda)
    if (q) { x.are = r2(q.net + q.pas); x.areReal = true; x.areRecv = q.net; if (q.avis) x.areAvis = true; } // #162 l'avis ou le virement saisi remplace l'estimation
    x.areNetImp = r2(x.are * k); x.arePas = q ? q.pas : r2(x.areNetImp * ftRate(ym, jour));
    const e = x.areEst = x.areReal ? r2(x.areEst0 - (x.tpEst || 0)) : x.are; x.areEstNet = r2(e - r2(e * k) * ftRate(ym, jour));
  }
  // #86 : le prochain droit (pas encore commencé) n'entre pas dans les revenus
  return {sim: acc.out, ms: acc.ms, info, ij: ijTous()}; // ij : indemnités journalières par mois (V22.45, arrets.js)
}
