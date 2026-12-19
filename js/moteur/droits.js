'use strict'; // 507 · Moteur : droits ARE (5.4) : 507 h, AJ, franchises, CSG, examen anticipé, simulation (voir CARTE.md)
// ---------- droits (5.4) ----------
// #212 paramètres en vigueur à une date (aujourd'hui par défaut)
const P = d => ({m: pAt('ajmin', d), smic: pAt('smic', d), pmss: pAt('pmss', d), seuil: pAt('seuil', d)});
const plafond = d => 1.18 * P(d).pmss;
const curCSG = () => { const l = [...(S.csgs || [])].filter(x => x.d && D(x.d) <= TODAY).sort((a, b) => a.d < b.d ? -1 : 1).pop(); return l ? l.t : S.p.csg; };
const CSG_T = {plein: .067 * .9825, reduit: .043 * .9825, exo: 0};
const AJ_MAX = 174.80, ALSACE = .015; // V22.35 guide France Travail : AJ plafonnée à 174,80 € (depuis le 01/01/2024) ; régime local Alsace-Moselle : 1,5 % de plus
function ajCalc(sr, nh, cat, csg, at, alsace) {
  const {m, seuil} = P(at); const art = cat === 'artiste';
  const cap = art ? 13700 : 14400, hcap = art ? 690 : 720, ca = art ? .36 : .42;
  const A = m * (ca * Math.min(sr, cap) + .05 * Math.max(0, sr - cap)) / 5000;
  const B = m * (.26 * Math.min(nh, hcap) + .08 * Math.max(0, nh - hcap)) / 507;
  const C = (art ? .70 : .40) * m;
  const pl = art ? 44 : 38;
  const brute = Math.min(AJ_MAX, Math.max(A + B + C, pl));
  const sjm = nh ? sr / (nh / (art ? 10 : 8)) : 0;
  const retraite = Math.max(0, Math.min(.0093 * sjm, brute - m));
  const bac = brute - retraite;
  const t0 = CSG_T[csg || curCSG()] ?? CSG_T.plein, t = t0 + (alsace === 'oui' && t0 ? ALSACE : 0);
  const csgv = bac <= seuil ? 0 : Math.min(t * bac, bac - seuil);
  return {A, B, C, pl, brute, sjm, retraite, bac, csg: csgv, net: r2(bac - csgv), floor: A + B + C < pl, max: A + B + C > AJ_MAX};
}
// V22.35 : sr = salaires bruts de la période, TOUS régimes ; mois = mois civils de la période d'indemnisation (franchise salaires répartie sur 8 mois au plus)
function franchises(jours, sr, sjm, wait=true, at, mois=8) {
  const smic = at != null ? smicAt(at) : P().smic;
  const fcp = Math.min(30, Math.floor(jours * 2.5 / 24));
  const fsal = sjm ? Math.max(0, Math.floor(sr / (151.67 * smic) * sjm / (3 * 7 * smic) - 27)) : 0;
  const fw = wait ? 7 : 0, nm = Math.max(1, Math.min(8, mois || 8));
  return {fcp, fsal, wait: fw, total: fcp + fsal + fw, cpRate: cpRateOf(fcp), salRate: Math.ceil(fsal / nm), mois: nm};
}
const cpRateOf = fcp => fcp > 24 ? 3 : 2; // 2 jours par mois jusqu'à 24 jours de franchise, 3 au-delà
// nombre de mois civils touchés entre deux jours (inclus)
const moisCivils = (lo, hi) => { if (hi < lo) return 0; const a = ymOf(DS(lo)), b = ymOf(DS(hi)); return (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(5, 7) - +a.slice(5, 7)) + 1; };
// délai d'attente : 7 jours au plus sur une même période de 12 mois (pas de nouveau délai si un droit commencé dans les 12 mois l'a eu)
const waitDue = start => !S.rights.some(R => R.debut && R.wait === 'oui' && D(R.debut) <= start && D(R.debut) > start - 365);
const EXAM_FORM_MAX = 338;
// même jour, un an plus tôt (29 février → 28 février)
const subYear = s => { const [y, m, d] = s.split('-'); const t = (+y - 1) + '-' + m + '-' + d; return DS(D((+y - 1) + '-' + m + '-01') + (+d) - 1) === t ? t : DS(D((+y - 1) + '-03-01') - 1); };
// V22.35 jours d'un arrêt ou d'une suspension retenus à 5 h (guide France Travail) : maternité / adoption, accident du travail, ALD : tous les jours ;
// maladie / paternité et suspension : seulement les jours pendant un contrat (suspension du contrat). Arrêt maladie entre deux contrats : pas d'heures, il allonge la période de 12 mois.
const ASSIM = ['maladie', 'at', 'maternite', 'suspension'];
function contratsSpan() { const L = []; for (const a of S.acts) if (a.type === 'emploi' && a.start) L.push([D(a.start), D(a.end || a.start)]); return L; }
function assimJours(a, spans) {
  if (!ASSIM.includes(a.type) || !a.start) return {h: [], n: []};
  const s = D(a.start), e = D(a.end || a.start), h = [], n = [];
  const tout = a.type === 'at' || a.type === 'maternite' || (a.type === 'maladie' && a.ald);
  for (let d = s; d <= e; d++) { if (tout || (spans || contratsSpan()).some(([x, y]) => d >= x && d <= y)) h.push(d); else if (a.type === 'maladie') n.push(d); }
  return {h, n}; // h : jours comptés 5 h ; n : jours neutralisés (allongent la période)
}
function exam(F, from) {
  // 12 mois précédant la fin de contrat retenue (366 jours si la période contient un 29 février), allongés des arrêts maladie entre deux contrats
  const spans = contratsSpan(), AJ = S.acts.map(a => [a, assimJours(a, spans)]);
  let lo0 = D(subYear(DS(F))) + 1, neut = 0;
  for (let k = 0; k < 20; k++) { const n = AJ.reduce((t, [, j]) => t + j.n.filter(d => d >= lo0 - neut && d <= F).length, 0); if (n === neut) break; neut = n; }
  const lo = Math.max(lo0 - neut, from == null ? -Infinity : from);
  const r = {lo, F, neut, tech:{d:0, p:0}, art:{d:0, p:0}, form:{d:0, p:0}, arr:{d:0, p:0}, ptp:{d:0, p:0}, nr:0, sr:0, srAll:0, srDone:0, jours:0, monthsDone:{}, monthsPlan:{}};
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
    else if (ASSIM.includes(a.type)) { h = 5 * AJ.find(x => x[0] === a)[1].h.filter(d => d >= lo).length; bucket = r.arr; }
    else continue;
    bucket[plan] += h;
  }
  r.srAll += r.sr;
  // PTP : jours travaillés = heures / 8 (annexe 8) ou / 10 (annexe 10)
  const fd = Math.min(EXAM_FORM_MAX, r.form.d), fp = Math.min(EXAM_FORM_MAX - fd, r.form.p);
  // les heures des annexes 8 et 10 s'additionnent ; l'annexe retenue est celle qui a le plus d'heures
  r.cat = r.art.d + r.art.p > r.tech.d + r.tech.p ? 'artiste' : 'technicien';
  r.jours += Math.floor((r.ptp.d + r.ptp.p) / (r.cat === 'artiste' ? 10 : 8));
  r.done = r.tech.d + r.art.d + fd + r.arr.d + r.ptp.d; r.plan = r.tech.p + r.art.p + fp + r.arr.p + r.ptp.p; r.total = r.done + r.plan;
  r.nht = r.total - fd - fp; // V22.35 heures pour l'AJ (partie B) et le SJM : sans la formation (guide : NHT / NHTM)
  r.status = r.done >= 507 ? 'acquis' : r.total >= 507 ? 'prevu' : 'manque';
  return r;
}
function hoursByMonth(lo, hi) {
  // heures retenues réparties au prorata par mois, séparées effectuées (jours passés) / prévues
  const M = {};
  for (const a of S.acts) {
    if (!a.start) continue;
    let h = 0, nr = 0;
    if (a.type === 'emploi') { h = heuresRet(a); nr = Math.max(0, heuresRetBrut(a) - h); } else if (a.type === 'formation') h = heuresOf(a); else if (ASSIM.includes(a.type)) h = 5 * assimJours(a).h.length; else continue; // V22.35 : mêmes jours que exam()
    const s = D(a.start), e = D(a.end || a.start), tot = e - s + 1;
    for (const sh of monthShares(a)) {
      if (sh.hi < lo || sh.lo > hi) continue;
      const m = M[sh.ym] || (M[sh.ym] = {d:0, p:0, n:0});
      const past = Math.max(0, Math.min(sh.hi, TODAY - 1) - sh.lo + 1);
      const len = sh.hi - sh.lo + 1;
      m.d += h * past / tot; m.p += h * (len - past) / tot; m.n += nr * len / tot;
    }
  }
  return M;
}
function rightAJ(R) {
  if (!R) return null; // l'ancienne case « Allocation » (oui / aucune) a été retirée : sans montant ni salaire de référence, pas d'AJ
  if (num(R.sr) && num(R.nh)) { const c = ajCalc(num(R.sr), num(R.nh), R.cat, R.csg, R.debut || undefined, R.alsace); return {net: has(R.ajn) ? num(R.ajn) : c.net, brute: c.brute, sjm: c.sjm, calc: c}; }
  if (has(R.ajn)) { const net = num(R.ajn); const t = R.csg === 'reduit' ? .042248 : R.csg === 'exo' ? 0 : .065828; return {net, brute: net / (1 - t - (t && R.alsace === 'oui' ? ALSACE : 0)), sjm: 0}; }
  return null;
}
// régime Alsace-Moselle supposé inchangé pour le prochain droit
const nextAlsace = () => { const R = currentRight(); return R ? R.alsace : ''; };
function rightsSorted() { return [...S.rights].filter(r => r.debut).sort((a,b) => a.debut < b.debut ? -1 : 1); }
function currentRight() { const l = rightsSorted().filter(r => D(r.debut) <= TODAY); return l.pop() || null; }
function rightAnniv(R) { return R && R.fct ? addYear(R.fct) : ''; }
function rightsInfo() {
  const R0 = currentRight();
  const info = {R0, aj0: rightAJ(R0)};
  const emplois = S.acts.filter(a => a.type === 'emploi' && a.start).map(a => D(a.end || a.start)).sort((a,b) => a - b);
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
function anticipated(info) {
  const R0 = info.R0; if (!R0 || !R0.fct) return [];
  const from = D(R0.fct) + 1, ann = info.ann, out = [];
  const ends = S.acts.filter(a => a.type === 'emploi' && a.start).map(a => D(a.end || a.start)).filter(e => e >= from && e < ann).sort((a,b) => a - b);
  const byM = {}; for (const e of ends) byM[ymOf(DS(e))] = e;
  const months = Object.keys(byM).sort().slice(-6);
  for (const ym of months) {
    const F = byM[ym]; const ex = exam(F, from); if (ex.total < 507) continue;
    const c = ajCalc(ex.sr, ex.nht, ex.cat, undefined, F + 1, nextAlsace());
    out.push({ym, F: DS(F), ex, aj: c, debut: DS(F + 1), end: addYear(DS(F))});
  }
  return out;
}
// examen anticipé arrêté au dernier contrat effectué à ce jour
function anticipatedNow(info) {
  const from = info.from != null ? info.from : null;
  const ends = S.acts.filter(a => a.type === 'emploi' && a.start).map(a => D(a.end || a.start)).filter(e => e < TODAY && (from == null || e >= from)).sort((a, b) => a - b);
  if (!ends.length) return null;
  const F = ends[ends.length - 1], ex = exam(F, from), c = ajCalc(ex.sr, ex.nht, ex.cat, undefined, F + 1, nextAlsace());
  return {F: DS(F), ex, aj: c, fr: franchises(ex.jours, ex.srAll, c.sjm, waitDue(F + 1), F, moisCivils(F + 1, D(addYear(DS(F))))), debut: DS(F + 1), end: addYear(DS(F))};
}
// V22.29 : heures et brut des jours a0 → b0 seulement (prorata des jours calendaires, comme monthStats) : le travail fait avant le début du droit ne retire pas de jours
function moisPart(a0, b0) {
  let heures = 0, bcum = 0;
  for (const a of S.acts) {
    if ((a.type !== 'emploi' && !(a.type === 'formation' && a.remun)) || !a.start) continue;
    const s = D(a.start), e = D(a.end || a.start), lo = Math.max(s, a0), hi = Math.min(e, b0); if (hi < lo) continue;
    const f = (hi - lo + 1) / (e - s + 1), N = nets(a);
    heures += heuresCumul(a) * f; bcum += (N.ae ? N.netimp : N.brut) * f;
  }
  return {heures, bcum};
}
// indemnisation mois par mois
function simulateRight(R, lo, hi, ajNet, ajBrute, cat, fr, acc) {
  let wait = fr.wait, cp = fr.fcp, sal = fr.fsal, spe = fr.fspe || 0, paid = 0, cpRel = 0, salRel = 0; const cpRate = fr.cpRate || cpRateOf(fr.fcp), salRate = fr.salRate || Math.ceil(fr.fsal / Math.max(1, Math.min(8, fr.mois || 8)));
  const blockedTypes = a => ['maladie','at','maternite','suspension'].includes(a.type) || (a.type === 'formation' && a.susp);
  const MS = acc.ms;
  for (let ym = ymOf(DS(lo)); ymFirst(ym) <= hi; ym = ymAdd(ym, 1)) {
    const a0 = Math.max(lo, ymFirst(ym)), b0 = Math.min(hi, ymLast(ym)); if (b0 < a0) continue;
    const days = b0 - a0 + 1;
    const blocked = new Set();
    for (const a of S.acts) { if (!blockedTypes(a) || !a.start) continue; const s = Math.max(D(a.start), a0), e = Math.min(D(a.end||a.start), b0); for (let d = s; d <= e; d++) blocked.add(d); }
    const m = a0 > ymFirst(ym) || b0 < ymLast(ym) ? moisPart(a0, b0) : MS[ym] || {}, pl = plafond(ymFirst(ym)); // #212 plafond Sécu du mois ; V22.29 : mois coupé par le début ou la fin du droit → seulement les heures et le brut de ses jours
    const hM = m.heures || 0, bM = m.bcum != null ? m.bcum : (m.brut || 0);
    const nonInd = cat === 'artiste' ? Math.floor(hM * 1.3 / 10) : Math.floor(hM * 1.4 / 8);
    let j = Math.max(0, days - blocked.size - nonInd), cap = false;
    if (bM >= pl) { j = 0; cap = true; }
    else { const lim = Math.ceil((pl - bM) / ajBrute); if (j > lim) { j = lim; cap = true; } }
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
    acc.out[ym] = {jours: prev.jours + j, are: prev.are + j * ajNet, areEst0: (prev.areEst0 || 0) + j * ajNet, cap: prev.cap || cap, aj: ajNet, fw: prev.fw + w, fc: prev.fc + c, fs: prev.fs + s, ajb: ajBrute, fsp: (prev.fsp || 0) + sp};
  }
  return {wait, cp, sal, spe, left: wait + cp + sal + spe, paid};
}
// #111/#112 franchises du droit en cours non écoulées à une date (bascule vers un nouveau droit) → montant à rembourser
const rightFr = R => ({wait: R.wait === 'oui' ? 7 : 0, fcp: num(R.fcp), fsal: num(R.fsal), fspe: num(R.fspe), mois: R.debut && R.fct ? moisCivils(D(R.debut), D(addYear(R.fct))) : 8}); // V22.35 franchise salaires répartie sur les mois du droit (8 au plus) // délai d'attente seulement s'il est indiqué (vide = aucun)
function frLeftAt(endDay) {
  const info = rightsInfo(); if (!info.R0 || !info.aj0) return null;
  const R = info.R0, lo = D(R.debut), hi = Math.min(info.ann || D(addYear(R.debut)) - 1, endDay);
  if (hi < lo) return null;
  const st = simulateRight(R, lo, hi, info.aj0.net, info.aj0.brute, R.cat, rightFr(R), {out: {}, ms: monthStats()});
  const days = Math.min(st.left, st.paid);
  return {days, left: st.left, paid: st.paid, amount: r2(days * info.aj0.net)};
}
// #118 rapport ARE nette imposable / ARE nette (CSG déductible 3,8 % ; non déductibles : CSG 2,4 % + CRDS 0,5 % au taux plein, CRDS 0,5 % au taux réduit)
function areImpK(csg, alsace) { const c = csg || curCSG(), x = alsace === 'oui' ? ALSACE : 0; return c === 'exo' ? 1 : (1 - .038 * .9825 - x) / (1 - (c === 'reduit' ? .043 : .067) * .9825 - x); } // V22.35 cotisation Alsace-Moselle déductible
// #118/#123 taux transmis → ton taux personnel ; non transmis → grille du taux neutre sur le montant imposable du mois (France Travail paie au mois)
const areRate = (ym, baseM) => transmisAt(ym) ? persoRate(ym) : neutreRate(baseM, DS(ymLast(ym)));
function simulate() {
  const info = rightsInfo();
  const acc = {out:{}, ms: monthStats()};
  if (info.R0 && info.aj0) {
    const R = info.R0, lo = D(R.debut), hi = info.ann || D(addYear(R.debut)) - 1;
    simulateRight(R, lo, hi, info.aj0.net, info.aj0.brute, R.cat, rightFr(R), acc);
  }
  // #110 : l'ARE reçue (tuile France Travail) remplace l'estimation
  // #118 prélèvement à la source sur l'ARE : base = ARE nette imposable du mois ; taux transmis à France Travail = taux perso, sinon grille du taux non personnalisé (sans abattement)
  const k = areImpK(info.R0 && info.R0.csg, info.R0 && info.R0.alsace);
  // #163 taux réellement appliqué par France Travail = celui du dernier avis saisi (impôt / net imposable) ; sinon taux supposé
  const avisRates = Object.keys(S.pay).filter(key => key.endsWith('|France Travail')).map(key => [key.slice(0, 7), S.pay[key]]).filter(([, q]) => has(q.avisN) && has(q.avisP) && (num(q.avisN) + num(q.avisP)) > 0).map(([m, q]) => [m, num(q.avisP) / ((num(q.avisN) + num(q.avisP)) * k)]).sort((a, b) => a[0] < b[0] ? -1 : 1);
  const ftRate = (ym, base) => { if (!avisRates.length) return areRate(ym, base); const prev = avisRates.filter(r => r[0] <= ym); return (prev.length ? prev[prev.length - 1] : avisRates[0])[1]; };
  for (const [ym, x] of Object.entries(acc.out)) {
    const p = S.pay[ym + '|France Travail'];
    let pasReel = null;
    x.joursEst = x.jours; if (p && has(p.avisJ)) x.jours = num(p.avisJ); // #162 jours de l'avis (Agenda)
    if (p && has(p.avisN)) { // #162 avis de paiement saisi dans l'Agenda : il remplace l'estimation
      const R = r2(num(p.avisN)); pasReel = has(p.avisP) ? r2(num(p.avisP)) : 0; x.are = r2(R + pasReel); x.areReal = true; x.areRecv = R; x.areAvis = true;
    } else if (p && p.recv && (p.amts || []).some(has)) {
      const R = r2(p.amts.reduce((s, v) => s + num(v), 0));
      // #160 impôt réellement prélevé (avis France Travail) : ARE avant impôt = reçu + impôt ; sinon reconstitué avec le taux supposé
      // #161 sans l'avis : on garde le montant reçu tel quel (plus de reconstitution avec un taux supposé)
      pasReel = has(p.avisP) ? r2(num(p.avisP)) : 0; x.are = r2(R + pasReel);
      x.areReal = true; x.areRecv = R;
    }
    x.areNetImp = r2(x.are * k); x.arePas = pasReel != null ? pasReel : r2(x.areNetImp * ftRate(ym, x.areNetImp));
    const e = x.areEst = x.areReal ? x.areEst0 : x.are; x.areEstNet = r2(e - r2(e * k) * ftRate(ym, e * k));
  }
  // #86 : les ARE s'arrêtent à la fin du droit en cours, le prochain droit n'entre pas dans les revenus
  return {sim: acc.out, ms: acc.ms, info};
}
