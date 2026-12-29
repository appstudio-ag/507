'use strict'; // 507 · Moteur : répartition mensuelle, congés spectacles (Audiens) (voir CARTE.md)
// ---------- répartition mensuelle ----------
// f : part des jours du calendrier (brut, net, impôt : règle de France Travail) ; h : part des heures, d'après les jours vraiment travaillés (V24.5)
function monthShares(a) {
  if (!a.start) return [];
  const s = D(a.start), e = D(a.end || a.start), tot = e - s + 1, out = [];
  let ym = ymOf(a.start);
  while (ymFirst(ym) <= e) { const lo = Math.max(s, ymFirst(ym)), hi = Math.min(e, ymLast(ym)); if (hi >= lo) out.push({ym, f:(hi-lo+1)/tot, lo, hi}); ym = ymAdd(ym, 1); }
  const J = out.length > 1 ? partsJour(a) : null; for (const x of out) x.h = J && J.length ? partEntre(J, x.lo, x.hi) : x.f;
  return out;
}
function monthStats() {
  // agrégats par mois pour les emplois/formations (prorata des jours calendaires)
  const M = {};
  const g = ym => M[ym] || (M[ym] = {brut:0, net:0, paye:0, netimp:0, impot:0, heures:0, hret:0, jours:0, n:0, netToDate:0, brutToDate:0, hToDate:0, missNet:false, approx:false, reel:{brut:0, net:0, netimp:0, impot:0}, est:{brut:0, net:0, netimp:0, impot:0}, impE:0}); // V24.70 est : salaires estimés, faute de bulletin ; V23.30 reel : bulletins saisis seulement ; impE : impôt estimé des contrats sans bulletin
  for (const a of S.acts) {
    if (a.type !== 'emploi' && !(a.type === 'formation' && a.remun)) continue;
    const N = nets(a), h = heuresCumul(a), hr = a.type === 'emploi' ? heuresRet(a) : heuresOf(a), bc = N.ae ? N.netimp : N.brut;
    // impôt du contrat : réel si le bulletin est saisi (net avant impôt et net payé), sinon prélèvement estimé (taux transmis ou taux neutre)
    const real = has(a.netai) && has(a.netpaye), imp = N.ae || N.zero || a.type !== 'emploi' ? 0 : real ? N.impot : N.prelev;
    const s = D(a.start), e = D(a.end || a.start), tot = e - s + 1;
    for (const sh of (N.ae ? [{ym: aeYm(a), f: 1, h: 1}] : monthShares(a))) {
      const m = g(sh.ym);
      // #208 auto-entrepreneur : « autres revenus » (après cotisations URSSAF), à part des salaires
      if (N.ae) { m.autre = (m.autre || 0) + N.netai * sh.f; m.autreCA = (m.autreCA || 0) + N.brut * sh.f; if (N.vlOn) m.autreVL = (m.autreVL || 0) + N.vl * sh.f; else m.autreNI = (m.autreNI || 0) + N.netimp * sh.f; }
      else { m.brut += N.brut * sh.f; m.net += N.netai * sh.f; m.paye += N.netpaye * sh.f; /* V22.41 net après impôt prélevé : ce qui est versé */ }
      if (!N.vlOn) m.netimp += N.netimp * sh.f; /* versement libératoire : impôt déjà payé avec l'URSSAF, hors du reste à payer */ m.impot += imp * sh.f; if (imp && !real) m.impEst = true;
      { const R = m.reel; if (!N.ae && brutReel(a)) R.brut += N.brut * sh.f; if (bulSaisi(a)) { if (!N.ae) R.net += N.netai * sh.f; if (!N.vlOn) R.netimp += N.netimp * sh.f; R.impot += imp * sh.f; } else m.impE += impEstime(a, N, sh.ym) * sh.f; if (a.type === 'emploi' && !N.ae && !N.zero) { const X = m.est; if (!brutReel(a)) X.brut += N.brut * sh.f; if (!bulSaisi(a)) { X.net += N.netai * sh.f; X.netimp += N.netimp * sh.f; X.impot += imp * sh.f; } } }
      m.heures += h * sh.h; m.hret += hr * sh.h; m.bcum = (m.bcum || 0) + bc * sh.f;
      if (N.est) m.approx = true;
      if (N.ae) continue;
      if (sh.ym === CURYM) { const past = Math.max(0, Math.min(sh.hi, TODAY) - sh.lo + 1) / tot; m.netToDate += N.netai * past; m.brutToDate += N.brut * past; m.hToDate += sh.hi <= TODAY ? h * sh.h : h * partEntre(partsJour(a), sh.lo, TODAY); }
      else if (sh.ym < CURYM) { m.netToDate += N.netai * sh.f; m.brutToDate += N.brut * sh.f; m.hToDate += h * sh.h; }
    }
    if (a.type === 'emploi') for (const d of dayList(a)) g(ymOf(DS(d))).jours += 1; // V22.42 règle : chaque contrat compte ses jours, même si un autre contrat a lieu le même jour (limite de jours par employeur)
    if (a.type === 'emploi') g(a.per || ymOf(a.start)).n += 1;
  }
  // auto-entrepreneur : acomptes d'impôt payés dans l'année (saisis dans Revenus › Impôts), répartis sur les 12 mois
  for (const [y, v] of Object.entries(S.p.aeAc || {})) { const x = num(v); if (x > 0) for (let k = 1; k <= 12; k++) { const m = g(y + '-' + String(k).padStart(2, '0')); m.impot += x / 12; m.reel.impot += x / 12; m.aeAc = (m.aeAc || 0) + x / 12; } }
  return M;
}

// ---------- congés spectacles (Audiens) : #151 sessions (année) → bulletins {id, d, brut, net (avant impôt), netap (après impôt), recv, amts} ; comptés au mois de la date du bulletin ----------
const CSN = 'Congés Spectacles';
const csBuls = () => { const o = []; for (const c of (S.cs || [])) for (const b of (c.bul || [])) if (has(b.d)) o.push(b); return o; };
const csList = () => csBuls().map(b => ({...b, dp: b.d}));
// date de paiement d'une session = date de son bulletin le plus récent ; sessions classées de la plus récente à la plus ancienne
const csPay = c => (c.bul || []).map(b => b.d || '').filter(Boolean).sort().pop() || '';
const csSorted = () => [...(S.cs || [])].sort((a, b) => csPay(a) < csPay(b) ? 1 : csPay(a) > csPay(b) ? -1 : 0);
const csRecv = b => b.recv && (b.amts || []).some(has) ? r2(b.amts.reduce((s, v) => s + num(v), 0)) : null;
// net après impôt connu : saisi, sinon virement reçu ; sinon estimé avec le taux t
// V22.9 attestation d'avant le prélèvement à la source (2019) : un seul « net à payer », le net payé est le même
const csAvantPas = b => has(b.d) && String(b.d) < '2019-01-01';
const bulAvantPas = a => has(a.start) && String(a.start) < '2019-01-01'; // V22.22 (#11) bulletin d'avant le prélèvement à la source : un seul net à payer
const csAp = b => has(b.netap) ? num(b.netap) : csRecv(b);
// net imposable du bulletin : saisi, sinon le net avant impôt
const csNI = b => has(b.nimp) ? num(b.nimp) : num(b.net);
const csMonth = (ym, t) => { let b = 0, n = 0, ni = 0, ap = 0, pas = 0; t = t == null ? persoRate(ym) : t; for (const x of csBuls()) if (ymOf(x.d) === ym) { const nn = num(x.net), xi = csNI(x), k = csAp(x); b += num(x.brut); n += nn; ni += xi; if (k != null) { ap += k; pas += Math.max(0, nn - k); } else { ap += nn - xi * t; pas += xi * t; } } return {brut: b, net: n, ni, ap: r2(ap), pas: r2(pas)}; };
// V23.30 le même mois sans estimation : un bulletin dont le net après impôt est inconnu n'est pas compté, sauf son brut
const csMonthReel = ym => { const t = {brut: 0, net: 0, ni: 0, ap: 0, pas: 0}; for (const x of csBuls()) if (ymOf(x.d) === ym) { t.brut += num(x.brut); const k = csAp(x); if (k == null) continue; const nn = num(x.net); t.net += nn; t.ni += csNI(x); t.ap += k; t.pas += Math.max(0, nn - k); } t.ap = r2(t.ap); t.pas = r2(t.pas); return t; };
// V24.8 congés d'une période (avril de l'année y à mars suivant) : bruts des contrats des annexes 8 et 10, au prorata des jours ; est : 10 % ; recu : brut des bulletins Audiens datés de mai à avril (versés à partir de mai)
function csPeriode(y) {
  const lo = y + '-04', hi = (y + 1) + '-03', brut = S.acts.reduce((t, a) => t + (a.type === 'emploi' && a.start && !CAT_ZERO.includes(a.cat) ? brutOf(a) * monthShares(a).reduce((s, x) => s + (x.ym >= lo && x.ym <= hi ? x.f : 0), 0) : 0), 0);
  return {y, brut: r2(brut), est: Math.round(brut / 10), recu: r2(csBuls().reduce((t, b) => t + (ymOf(b.d) >= (y + 1) + '-05' && ymOf(b.d) <= (y + 2) + '-04' ? num(b.brut) || num(b.net) : 0), 0))};
}
// tuile virement d'un bulletin Congés Spectacles (mois de la date du bulletin) ; attendu = net après impôt, sinon net avant impôt ; la saisie est la même que dans le bulletin
const csKey = b => ymOf(b.d) + '|' + CSN + '|' + b.id;
function csTiles(ym) {
  const out = [];
  for (const c of (S.cs || [])) for (const b of (c.bul || [])) {
    if (!has(b.d) || ymOf(b.d) !== ym) continue;
    const exp = r2(has(b.netap) ? num(b.netap) : num(b.net)), pay = {recv: !!b.recv, amts: (b.amts || []).slice()}, recv = csRecv(b) || 0;
    const t = {key: csKey(b), ym, emp: CSN, acts: [], exp, missing: !has(b.netap), recv, pay, cs: true, bul: b, sess: c, status: '', color: 'gris', label: ''};
    if (!pay.recv) { t.status = 'saisir'; t.label = 'virement à saisir'; }
    else if (!pay.amts.some(has)) { t.status = 'montant'; t.color = 'ambre'; t.label = 'montant ?'; }
    else if (!exp || Math.abs(recv - exp) < .01) { t.status = 'ok'; t.color = 'vert'; t.label = 'reçu ✓'; }
    else { t.status = 'ecart'; t.color = has(b.netap) ? 'rouge' : 'ambre'; t.label = 'écart ' + (recv - exp > 0 ? '+' : '−') + fE(Math.abs(recv - exp), 2); }
    out.push(tileSolde(t)); // V22.46 (#18)
  }
  return out;
}
