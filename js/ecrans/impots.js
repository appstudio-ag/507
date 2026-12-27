'use strict'; // 507 · Écran Revenus › Impôts : détail par bulletin, solde, éléments manquants (voir CARTE.md)
// ===================================================================
// #154 / #159 IMPÔTS : détail par bulletin, rangé au mois du contrat
// ===================================================================
function impData(y, sim) {
  const M = {};
  const add = (ym, g, r) => { const m = M[ym] = M[ym] || {}; (m[g] = m[g] || []).push(r); };
  for (const a of S.acts) {
    if (a.type !== 'emploi' || isAE(a) || isPaidElsewhere(a) || !a.start || D(a.start) > TODAY) continue;
    // année fiscale = année du paiement (comme la déclaration) ; contrat payé l'année suivante : rangé en janvier de cette année-là
    const py = payYear(a); if (py !== String(y)) continue;
    const ym = ymOf(a.start).slice(0, 4) === py ? ymOf(a.start) : py + '-01';
    const l = dayList(a), d1 = DS(l[0]), d2 = DS(l[l.length - 1]);
    const lab = d1 === d2 ? d1.slice(8, 10) + '/' + d1.slice(5, 7) : (d1.slice(5, 7) === d2.slice(5, 7) ? d1.slice(8, 10) : d1.slice(8, 10) + '/' + d1.slice(5, 7)) + '–' + d2.slice(8, 10) + '/' + d2.slice(5, 7);
    const ii = impInfo(a), emp = (a.emp || '—').trim();
    if (!ii) { add(ym, emp, {lab, d: a.start, miss: true, att: !bulDu(a), id: a.id}); continue; } // V22.46 (#16) att : bulletin attendu le mois suivant, pas encore à réclamer
    add(ym, emp, {lab, ...(ymOf(a.start).slice(0, 4) !== py ? {dec: a.start.slice(0, 4), paye: has(a.reglement) ? 'payé le ' + fD(a.reglement) : 'payé en ' + py} : {}), d: a.start, ni: ii.ni, pr: ii.prel ? ii.amt : 0, np: ii.prel ? 0 : ii.amt, inc: ii.inc, k: a.id, id: a.id});
  }
  // ARE d'un mois versée début du mois suivant : rangée au mois du versement (année fiscale du paiement, comme la déclaration)
  for (const [ym, x] of Object.entries(sim)) { const pm = ymAdd(ym, 1); if (pm.slice(0, 4) !== String(y) || ym >= CURYM || !((x.are || 0) > 0)) continue; add(pm, FT, {lab: 'ARE ' + (/^[aeiouy]/.test(monthName(ym)) ? 'd\'' : 'de ') + monthName(ym) + '<br><small class="ils">' + (x.areReal ? (x.areAvis ? 'avis ' : 'reçue ') + fE(x.areRecv, 2) + (has((S.pay[ym + '|' + FT] || {}).avisP) ? '' : ' · impôt non saisi') : 'estimée') + '</small>', d: ym + '-99', ni: x.areNetImp || 0, pr: x.arePas || 0, np: 0, k: 'ft|' + ym, ft: true, nr: !x.areReal, est: !x.areReal || !has((S.pay[ym + '|' + FT] || {}).avisP)}); }
  // V22.43 trop-perçu que tu as remboursé : retiré du net imposable de l'année du remboursement
  for (const [ym, x] of Object.entries(sim)) for (const r of x.tpL || []) if (ym.slice(0, 4) === String(y) && ym <= CURYM) add(ym, FT, {lab: 'Trop-perçu remboursé ' + (r.n > 1 ? r.i + 1 + '/' + r.n : 'le ' + r.t.moi.slice(8, 10) + '/' + r.t.moi.slice(5, 7)), d: ym + '-99', ni: -r.ni, pr: 0, np: 0, k: 'tp|' + r.t.B.id + '|' + r.i, rid: r.t.B.id});
  for (const c of (S.cs || [])) for (const b of (c.bul || [])) {
    if (!has(b.d) || String(b.d).slice(0, 4) !== String(y)) continue;
    const ym = ymOf(b.d), lab = b.d.slice(8, 10) + '/' + b.d.slice(5, 7), nn = num(b.net), ni = csNI(b);
    if (!has(b.netap)) { add(ym, CSN, {lab, d: b.d, miss: true, cs: true, sid: c.id}); continue; }
    const imp = r2(nn - num(b.netap)), t = persoRate(ym);
    add(ym, CSN, {lab, d: b.d, ni, pr: imp > .005 ? imp : 0, np: imp > .005 ? 0 : r2(ni * t), inc: !(imp > .005) && !avantPas(ym) && !tauxConnu(ym), k: 'cs|' + b.id, cs: true, sid: c.id});
  }
  // V22.45 indemnités d'un arrêt ou d'un congé : un versement = une ligne, au mois où il est reçu (rien d'imposable pour une ALD, la moitié pour un accident du travail)
  for (const a of S.acts) if (isArret(a)) for (const v of ijVers(a)) {
    if (v.ym.slice(0, 4) !== String(y)) continue;
    const prel = v.pas > .005, part = ijPart(a);
    add(v.ym, ijQui(a), {lab: v.d.slice(8, 10) + '/' + v.d.slice(5, 7) + '<br><small class="ils ijl">' + (part === 1 ? typeNom(a) : part ? 'Accident du travail, imposable pour moitié' : 'ALD, non imposable') + '&nbsp;›</small>', d: v.d, ni: v.ni, pr: v.pas, np: prel ? 0 : r2(v.ni * persoRate(v.ym)), inc: v.ni > 0 && !prel && !avantPas(v.ym) && !tauxConnu(v.ym), k: 'ij|' + v.id, id: a.id, ij: true});
  }
  return M;
}
// V23.36 mois où un contrat compte pour l'impôt : année du paiement (comme la déclaration), même rangement qu'impData
const impMois = a => { const py = payYear(a), ym = ymOf(a.start); return ym.slice(0, 4) === py ? ym : py + '-01'; };
// V23.36 colonnes d'impôt des tableaux de Revenus : les mêmes lignes que la carte Impôt et le détail du mois, donc les mêmes totaux.
// {mois : {nom : {ni, pr, solde (null si taux inconnu), impE}}} ; montants saisis seulement, impôt des contrats sans bulletin dans impE ; factures à part
function impTab(y) {
  const C = calc(), T = C.impT || (C.impT = {}); if (T[y]) return T[y];
  const O = {}, g = (ym, n) => { const m = O[ym] = O[ym] || {}; return m[n] = m[n] || {ni: 0, pr: 0, solde: null, impE: 0}; };
  for (const [ym, m] of Object.entries(impData(y, C.sim))) for (const [n, L] of Object.entries(m)) for (const r of L) if (!r.miss && !r.nr) { const e = g(ym, n || '—'); e.ni += r.ni; e.pr += r.pr; if (tauxConnu(ym)) e.solde = (e.solde || 0) + r.ni * persoRate(ym) - r.pr; }
  for (const a of S.acts) if (a.type === 'emploi' && a.start && !bulSaisi(a) && !isPaidElsewhere(a) && payYear(a) === String(y)) { const ym = impMois(a); g(ym, (a.emp || '—').trim() || '—').impE += impEstime(a, nets(a), ym); }
  return T[y] = O;
}
// V23.37 parmi ce qui compte en y, la part travaillée une autre année (contrat ou allocation de décembre payés en janvier) : {nom : {année du travail : {netimp, impot, solde}}}, montants saisis seulement
function impDecal(y) {
  y = String(y); const C = calc(), T = C.impD || (C.impD = {}); if (T[y]) return T[y];
  const O = {}, act = new Map(S.acts.map(a => [a.id, a]));
  for (const [ym, m] of Object.entries(impData(y, C.sim))) for (const [g, L] of Object.entries(m)) for (const r of L) {
    if (r.miss || r.nr || r.ij || r.rid || !(r.ft || r.id)) continue;
    const w = String(r.ft ? r.d : act.get(r.id).start).slice(0, 4); if (w === y) continue;
    const e = O[g || '—'] = O[g || '—'] || {}, x = e[w] = e[w] || {netimp: 0, impot: 0, solde: 0};
    x.netimp += r.ni; x.impot += r.pr; if (tauxConnu(ym)) x.solde += r.ni * persoRate(ym) - r.pr;
  }
  return T[y] = O;
}
const impTabMois = ym => impTab(ym.slice(0, 4))[ym] || {};
// reste à payer de l'impôt d'une année : revenus payés dans l'année (comme la déclaration), même base que la carte Impôt.
// base = bulletins saisis et ARE versée (ton taux × net imposable − prélevé) ; est = bulletins pas encore saisis, contrats et ARE à venir ; ae = auto-entreprise
// V22.41 : les mois sans taux connu ne sont pas comptés (incM : ces mois, incNI : leur net imposable) ; solde null si le taux de l'année est
// inconnu ou avant 2019 (avp), quand l'impôt n'était pas prélevé à la source
const impSolde = (y, sim) => !sim || sim === calc().sim ? garde('solde' + y, () => impSolde0(y, calc().sim)) : impSolde0(y, sim); // V24.7 une seule fois par année tant que rien ne change
function impSolde0(y, sim) {
  y = String(y);
  if (avantPas(y)) return {vs: 0, vf: 0, solde: null, base: 0, est: 0, nEst: 0, ae: 0, incM: [], incNI: 0, avp: true};
  let base = 0, est = 0, nEst = 0, ae = 0, incNI = 0, tr = 0; // tr : impôt en moins grâce aux trop-perçus remboursés (V22.43)
  const M = impData(y, sim), incM = new Set(), sans = (ym, ni) => { if (tauxConnu(ym)) return false; if (ni > 0) { incM.add(ym); incNI += ni; } return true; };
  for (const [ym, m] of Object.entries(M)) { const t = persoRate(ym); if (sans(ym, Object.values(m).flat().reduce((s, r) => s + (r.miss ? 0 : r.ni), 0))) continue; for (const L of Object.values(m)) for (const r of L) if (!r.miss) { if (r.nr) { est += t * r.ni - r.pr; continue; } /* V23.36 ARE pas encore saisie : estimée, comme les bulletins */ base += t * r.ni - r.pr; if (r.rid) tr -= t * r.ni; } }
  for (const a of S.acts) {
    if (a.type !== 'emploi' || isAE(a) || isPaidElsewhere(a) || !a.start || payYear(a) !== y) continue;
    const ii = impInfo(a); if (ii && D(a.start) <= TODAY) continue; // déjà dans la base
    const N = nets(a), t = persoRate(ymOf(a.end || a.start));
    if (sans(ymOf(a.end || a.start), N.netimp)) continue;
    est += t * N.netimp - (ii ? (ii.prel ? ii.amt : 0) : N.prelev); if (!ii) nEst++;
  }
  for (const [ym, x] of Object.entries(sim)) { const pm = ymAdd(ym, 1); if (pm.slice(0, 4) !== y || ym < CURYM || !((x.are || 0) > 0) || sans(pm, x.areNetImp || 0)) continue; est += persoRate(pm) * (x.areNetImp || 0) - (x.arePas || 0); } // ARE pas encore versée
  for (const [ym, x] of Object.entries(sim)) if (x.tpNI && ym.slice(0, 4) === y && ym > CURYM && !sans(ym, 0)) est -= persoRate(ym) * x.tpNI; // trop-perçu à rembourser plus tard
  for (const c of (S.cs || [])) for (const b of (c.bul || [])) { if (!has(b.d) || String(b.d).slice(0, 4) !== y || has(b.netap)) continue; const t = persoRate(ymOf(b.d)), ni = csNI(b), k = csAp(b); if (sans(ymOf(b.d), ni)) continue; est += t * ni - (k != null ? Math.max(0, num(b.net) - k) : ni * t); nEst++; }
  for (const [ym, q] of Object.entries(calc().ij)) if (q.estNI > 0 && ym.slice(0, 4) === y && !sans(ym, q.estNI)) est += persoRate(ym) * q.estNI - q.estPas; // V22.45 indemnités estimées, pas encore reçues
  const ms = calc().ms; for (let k = 1; k <= 12; k++) { const ym = y + '-' + String(k).padStart(2, '0'); const ni = (ms[ym] || {}).autreNI || 0; if (!sans(ym, ni)) ae += persoRate(ym) * ni; }
  if (ae) ae -= num((S.p.aeAc || {})[y]);
  const vs = vsSomme(vsFaits(y)), vf = vsSomme(vsReste(y)); // V24 versements libres : faits, puis à confirmer ou à venir dans l'année
  return {vs, vf, solde: tauxConnu(y + '-12') ? r2(base + est + ae - vs - vf) : null, base: r2(base), tr: r2(tr), est: r2(est), nEst, ae: r2(ae), incM: [...incM].sort(), incNI: r2(incNI)};
}
// V22.41 taux noté « transmis » alors que les bulletins n'ont pas d'impôt prélevé (carte de l'année et Admin › Taux d'impôt)
function tauxDouteH() {
  const q = tauxDoute(); if (!q) return '';
  return '<div class="impal"><b>Ton taux est-il vraiment transmis ?</b> Il est noté « transmis », mais ' + (q.k === q.n ? 'aucun de tes ' + q.n + ' derniers bulletins n\'a' : q.k + ' de tes ' + q.n + ' derniers bulletins n\'ont pas') + ' d\'impôt prélevé. Sans correction, l\'appli compte un prélèvement que personne ne fait et ton reste à payer est trop bas.<div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap"><button class="btn s p" data-a="tauxNon">Il n\'est pas transmis</button><button class="btn s" data-a="tauxOui">Il est bien transmis</button></div></div>';
}
// V22.41 pourquoi le reste à payer est inconnu, ou ce qui n'y est pas compté
function impIncH(y, IS) {
  if (IS.avp || (IS.solde != null && !IS.incM.length)) return '';
  const add = ' <a class="lnk" style="font-size:13px" data-a="tauxEdit">Ajouter un taux ›</a>';
  if (IS.solde == null) return '<div class="impal"><b>Taux inconnu en ' + y + '</b> : ajoute ton taux de cette année-là, avec sa date, pour connaître ton reste à payer. Il est sur ton avis d\'impôt ou sur impots.gouv.fr.' + add + '</div>';
  const m = IS.incM, p = m.length > 1 ? monthName(m[0]) + ' à ' + monthName(m[m.length - 1]) : monthName(m[0]);
  return '<div class="impal"><b>' + capF(p) + ' : taux inconnu</b>. Ces revenus (' + fE(IS.incNI) + ' de net imposable) ne sont pas comptés dans le reste à payer.' + add + '</div>';
}
// V24.5 allocation notée par le virement seul : l'impôt prélevé par France Travail est inconnu, donc compté comme non prélevé. On le dit, avec l'avis à saisir
function areSansAvisH(y, sim) {
  const L = Object.keys(sim).filter(ym => { const pm = ymAdd(ym, 1); return pm.slice(0, 4) === String(y) && ym < CURYM && sim[ym].areReal && sim[ym].are > 0 && !has((S.pay[ym + '|' + FT] || {}).avisP) && persoRate(pm) > 0; }).sort();
  if (!L.length) return '';
  const de = ym => (/^[ao]/.test(monthName(ym)) ? 'd\'' : 'de ') + monthName(ym), n = L.length;
  return '<div class="impal"><b>Allocation : ' + (n > 1 ? n + ' avis de paiement à saisir' : 'avis de paiement ' + de(L[0]) + ' à saisir') + '</b>. ' + (n > 1 ? 'Leur impôt n\'est pas noté' : 'Son impôt n\'est pas noté') + ' : il est compté ici comme « non prélevé », même si France Travail l\'a retenu. <a class="lnk" style="font-size:13px" data-a="ftAvis" data-ym="' + L[0] + '">Saisir l\'avis ' + de(L[0]) + ' ›</a></div>';
}
function impAlert(k, w, ym) { return '<div class="impal"><b>' + plural(k, 'bulletin pas encore saisi', 'bulletins pas encore saisis') + '</b> : ' + (k > 1 ? 'saisis-les' : 'saisis-le') + ' pour connaître ' + (avantPas(ym) ? 'le net imposable' : 'l\'impôt exact') + w + '. <a class="lnk" style="font-size:13px" data-a="impMiss" data-m="' + ym + '" data-y="' + String(ym).slice(0, 4) + '">Voir les bulletins manquants ›</a></div>'; }
// #14 page dédiée : tous les bulletins manquants de l'année fiscale (revenus de y)
function impMissList(y) {
  const M = impData(y, {}), out = [];
  for (const ym of Object.keys(M).sort()) for (const [g, L] of Object.entries(M[ym])) for (const r of L) if (r.miss && !r.att) out.push({ym, g, ...r});
  return out.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.g.localeCompare(b.g, 'fr'));
}
function openImpMiss(y) {
  const L = {html: () => {
    const l = impMissList(y);
    let b = '';
    if (!l.length) b += '<div class="card"><b style="color:var(--ok)">Tous les bulletins de ' + y + ' sont saisis ✓</b><div class="sub" style="margin-top:4px">' + (y < 2019 ? 'Le net imposable de l\'année est celui de tes bulletins.' : 'L\'impôt de l\'année est calculé sur les montants réels.') + '</div></div>';
    else {
      b += '<div class="sub" style="margin:0 4px 12px">' + (y < 2019 ? 'Saisis le net imposable et le net à payer de chaque bulletin de ' : 'Saisis le net imposable et le net payé de chaque bulletin pour connaître l\'impôt exact de ') + y + '.</div>';
      let cur = '';
      for (const r of l) {
        if (r.ym !== cur) { cur = r.ym; b += '<div class="sub" style="margin:14px 4px 6px;font-weight:600;color:var(--ink)">' + monthCap(r.ym) + '</div>'; }
        const a = r.id && S.acts.find(x => x.id === r.id);
        const what = a ? datesPhrase(dayList(a), ymOf(a.start), true, true) : 'bulletin du ' + r.lab;
        b += '<button class="li" data-a="' + (r.cs ? 'miCs' : 'miAct') + '" data-id="' + esc(r.cs ? r.sid : r.id) + '"><span class="sp" style="min-width:0"><b style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(r.g) + '</b><span class="sub">' + what + '</span></span><b style="color:var(--acc);white-space:nowrap">Saisir ›</b></button>';
      }
    }
    return sheet({title: 'Bulletins manquants', sub: 'revenus ' + y + (l.length ? ' · ' + plural(l.length, 'bulletin') : ''), back: true, body: b});
  }, act: (n, el) => {
    if (n === 'miAct') { const a = S.acts.find(x => x.id === el.dataset.id); if (a) openFiche(a); return; }
    if (n === 'miCs') return openCs(el.dataset.id);
  }, input: () => {}};
  openLayer(L);
}
// V23.32 ce qui compose le reste à payer, une ligne par montant. V23.36 au centime, comme l'impôt prélevé : l'addition tombe juste et les montants arrondis sont ceux des tableaux de Revenus
function impDetH(y, IS) {
  const np = r2(IS.base + IS.tr), L = [], add = (v, t, x) => { if (Math.abs(v) >= .5) L.push({v: r2(v), t, x}); };
  add(np, np < 0 ? 'Prélevé en trop' : 'Impôt non prélevé', np < 0 ? 'taux des bulletins plus haut que le tien' : 'aucun prélèvement, ou taux trop bas'); // sans prélèvement et prélevés à un taux trop bas : une seule ligne
  if (IS.solde != null) {
    add(-IS.tr, 'Trop-perçu remboursé', 'il baisse ton impôt');
    add(IS.ae, 'Auto-entreprise', 'tes acomptes sont déjà déduits');
    add(IS.est, 'Impôt estimé', 'montants à saisir ou à venir');
    if (L.length) L[L.length - 1].v = r2(L[L.length - 1].v + IS.solde + IS.vs + IS.vf - L.reduce((s, l) => s + l.v, 0));
  }
  const vs = vsDetH(y); // V24 le reste à payer est alors écrit au-dessus (impPage)
  if (!L.length && !vs) return '';
  const an = +y + 1, s = IS.solde, q = s == null ? '' : s > .5 ? 'À payer en ' + an + ', après ta déclaration :' : s < -.5 ? 'Trop prélevé : à te rembourser en ' + an + ', après ta déclaration. Le calcul :' : 'Rien à payer en ' + an + '. Le calcul :';
  return '<div class="idet">' + (q && !vs ? '<div class="sub">' + q + '</div>' : '') + L.map((l, i) => '<div class="row"><span class="sp">' + l.t + '<small>' + l.x + '</small></span><b class="n">' + (l.v < 0 ? '− ' : i ? '+ ' : '') + fE(Math.abs(l.v), 2) + '</b></div>').join('') + vs + '</div>';
}
// V24.53 préparer sa déclaration toute l'année : l'année affichée ; de janvier à juin, aussi celle d'avant tant qu'elle n'est pas déclarée
function declBlocH(y) {
  const tx = taxInfo(), cy = +CURYM.slice(0, 4), L = +y === cy && tx.yr < cy && !impFait(tx.yr) ? [tx.yr, cy] : [+y];
  return '<div class="card wide"><div class="ct">Ma déclaration d\'impôt</div>' + L.map(v => {
    const on = tx.on && v === tx.yr, fait = impFait(v), q = v === cy ? 'année en cours, à déclarer au printemps ' + (v + 1) : fait ? 'déclarée ✓' : on ? 'à déclarer maintenant' : v === tx.yr ? 'à déclarer à partir d\'avril' : '';
    return '<div class="dcl"><div><b>Revenus ' + v + '</b>' + (q ? '<span class="sub">' + q + '</span>' : '') + '</div><div class="vsl"><button class="btn o" data-a="taxPrep" data-y="' + v + '">' + (v < tx.yr || fait ? 'Revoir' : 'Préparer') + (on && !fait ? '' : ' ma déclaration') + '</button>' + (on ? (fait ? '<a class="lnk" data-a="taxOk" data-y="' + v + '" data-v="">Pas encore ›</a>' : '<button class="btn p" data-a="taxOk" data-y="' + v + '" data-v="1">C\'est déclaré</button>') : '') + '</div></div>';
  }).join('') + '</div>';
}
function impPage(y, sim, only) {
  const M = impData(y, sim), chk = S.p.impChk || {};
  let TP = 0, TI = 0, TM = 0, firstMiss = null;
  for (const ym of Object.keys(M).sort()) for (const L of Object.values(M[ym])) for (const r of L) { if (r.miss) { if (r.att) continue; TM++; if (!firstMiss) firstMiss = ym; } else if (!r.nr) { TP += r.pr; TI += r.ni; } }
  // V22.41 les taux de CETTE année (et non le taux d'aujourd'hui)
  const IS = impSolde(y, sim), solde = IS.solde, ts = []; for (let k = 1; k <= 12; k++) { const m = y + '-' + String(k).padStart(2, '0'); if (tauxConnu(m)) { const v = fH(persoRate(m) * 100); if (ts[ts.length - 1] !== v) ts.push(v); } }
  if (IS.avp) return {year: '<div class="card wide"><div class="ct">' + titI('imp', 'Impôt ' + y) + '</div><div class="ig2"><div><div class="sub">Net imposable</div><b class="n" style="font-size:22px">' + fC(TI) + '</b></div></div><div class="sub" style="margin-top:8px">Avant 2019, l\'impôt n\'était pas prélevé à la source : rien n\'était retenu sur tes bulletins.</div>' + (TM ? impAlert(TM, ' de l\'année', firstMiss) : '') + '</div>' + declBlocH(y), month: impMonthH(M, only, chk)};
  let o = '<div class="card wide"><div class="ct">' + titI('imp', 'Impôt ' + y) + '' + (ts.length ? '<span class="pill" style="font-size:12px">taux ' + ts.join(' puis ') + ' %</span>' : '<span class="pill amb" style="font-size:12px">taux inconnu</span>') + '</div>';
  // V23.32 en haut : prélevé et reste à payer ; dessous, une ligne par montant qui compose le reste à payer
  // V24 avec des versements libres : prélevé et versé en haut, le reste à payer dessous
  const V = vsDans(y), rc = solde == null ? 'var(--t2)' : solde > .5 ? 'var(--red)' : 'var(--ok)', rs = solde == null ? '—' : fC(solde), an = +y + 1;
  o += '<div class="ig2"><div><div class="sub">Impôt prélevé</div><b class="n" style="font-size:22px;color:var(--ok)">' + fC(TP) + '</b></div>' + (V ? '<div><div class="sub">Versé par toi</div><b class="n" style="font-size:22px;color:var(--acc)">' + fC(IS.vs) + '</b></div>' : '<div><div class="sub">Reste à payer estimé</div><b class="n" style="font-size:22px;color:' + rc + '">' + rs + '</b></div>') + '</div>';
  o += '<div class="sub" style="margin-top:8px">Net imposable ' + fE(TI, 2) + '</div>';
  if (V) o += '<div class="idet"><div class="row vsr"><span class="sp"><b>Reste à payer estimé</b>' + (solde == null ? '' : '<small>' + (solde > .5 ? 'en ' + an + ', après ta déclaration' : solde < -.5 ? 'payé en trop : à te rembourser en ' + an + ', après ta déclaration' : 'rien à payer en ' + an) + '</small>') + '</span><b class="n" style="color:' + rc + '">' + rs + '</b></div></div>';
  o += impDetH(y, IS) + areSansAvisH(y, sim) + impIncH(y, IS) + (String(y) === CURYM.slice(0, 4) ? tauxDouteH() : '');
  // auto-entrepreneur : acomptes d'impôt prélevés sur ton compte (impots.gouv), déduits du solde
  const aeAc = (S.p.aeAc || {})[y];
  if (taxAE(String(y)).rows.length || has(aeAc)) o += '<div class="fld" style="margin:12px 0 0"><label for="imp-ac">Acomptes d\'impôt auto-entrepreneur payés en ' + y + ' (€)</label><input id="imp-ac" class="inp" inputmode="decimal" data-a2="aeAc" data-y="' + y + '" value="' + esc(aeAc || '') + '"><span class="hint">total prélevé sur ton compte par les impôts (impots.gouv › Gérer mon prélèvement à la source) ; déduit du reste à payer' + (V ? ' ; sans tes versements libres, comptés à part' : '') + '</span></div>';
  o += (TM ? impAlert(TM, ' de l\'année', firstMiss) : '') + '<a class="lnk" style="display:inline-block;margin-top:10px" data-a="taxSet">Paramétrer mon impôt ›</a></div>' + declBlocH(y);
  return {year: o, month: impMonthH(M, only, chk)};
}
// #168 option C : un bloc par employeur (total toujours visible), bulletins dépliables ; #167 lien vers le contrat sur chaque bulletin
function impMonthH(M, ym, chk) {
  const m = M[ym];
  if (!m) return '<div class="card wide"><div class="sub">Aucun bulletin pour ' + monthName(ym) + ' ' + ym.slice(0, 4) + '.</div></div>';
  let mp = 0, mn = 0, miss = 0, att = 0, nb = 0, ck = 0, inc = 0;
  const avp = avantPas(ym);
  for (const L of Object.values(m)) for (const r of L) { if (r.att) att++; else if (r.miss) miss++; else { if (r.inc) inc++; mp += r.pr; mn += r.np; nb++; if (chk[r.k]) ck++; } }
  let o = '<div class="card wide imp"><div class="ct"><span style="white-space:nowrap">' + monthYear(ym) + '</span><span class="chips" style="justify-content:flex-end;gap:6px">' + (mn > 0 ? '<span class="pill red" style="font-size:12px">non prélevé ' + fE(mn, 2) + '</span>' : inc ? '<span class="pill amb" style="font-size:12px">taux inconnu</span>' : (!miss && !att && !avp ? '<span class="pill ok" style="font-size:12px">tout prélevé ✓</span>' : '')) + (nb ? '<span class="pill' + (ck === nb ? ' ok' : '') + '" style="font-size:12px">' + ck + '/' + nb + ' vérifié' + (nb > 1 ? 's' : '') + '</span>' : '') + '</span></div>';
  if (miss) o += impAlert(miss, ' du mois', ym);
  const open = U.impOpen || (U.impOpen = new Set());
  const fin = g => g[0] === FT || g[0] === CSN || g[1].some(r => r.ij), groups = Object.entries(m).sort((a, b) => fin(a) - fin(b) || a[0].localeCompare(b[0], 'fr')); // organismes après les employeurs
  const CK = '<svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>';
  const lkOf = r => r.rid ? 'data-a="tropEdit" data-id="' + esc(r.rid) + '"' : r.ft ? 'data-a="ftAvis" data-ym="' + r.d.slice(0, 7) + '"' : r.sid ? 'data-a="csEdit" data-id="' + esc(r.sid) + '"' : r.id ? 'data-a="tileAct" data-id="' + esc(r.id) + '"' : '';
  const labOf = (r, court) => { const lk = lkOf(r); return lk ? '<a class="lnk" ' + lk + '>' + r.lab + (r.dec && !court ? '/' + r.dec + ', ' + r.paye : '') + (r.ij ? '' : ' ›') + '</a>' : r.lab; };
  for (const [emp, L] of groups) {
    L.sort((x, z) => x.d < z.d ? -1 : 1);
    let ep = 0, en = 0, ei = 0, n = 0, ms = 0, at = 0;
    for (const r of L) { if (r.att) at++; else if (r.miss) ms++; else { ep += r.pr; en += r.np; ei += r.ni; n++; } }
    const ks = L.filter(r => !r.miss).map(r => r.k), nOn = ks.filter(k => chk[k]).length, all = ks.length > 0 && nOn === ks.length;
    const box = ks.length ? '<button class="rd' + (all ? ' on' : '') + '" data-a="impChkE" data-k="' + esc(ks.join('\u0001')) + '" aria-label="Vérifié">' + (all ? CK : '') + '</button>' : '<span class="rd dis" role="img" aria-label="Bulletin à saisir : case indisponible"></span>'; // #174 case grisée
    const pills = (ep > 0 ? '<span class="pill ok">prélevé ' + fE(ep, 2) + '</span>' : '') + (en > 0 ? '<span class="pill red">non prélevé ' + fE(en, 2) + '</span>' : '') + (!(ep > 0) && !(en > 0) && n && !avp ? '<span class="pill">' + (L.some(r => r.inc) ? 'rien de prélevé' : 'aucun impôt') + '</span>' : '') + (ms ? '<span class="pill amb">' + plural(ms, 'bulletin à saisir', 'bulletins à saisir') + '</span>' : '') + (at ? '<span class="pill">' + plural(at, 'bulletin à venir', 'bulletins à venir') + '</span>' : '');
    const name = '<b>' + esc(emp) + (emp === FT ? ' <span class="ftb">FT</span>' : emp === CSN ? ' <span class="ftb csb">CS</span>' : '') + '</b>';
    o += '<div class="ieg"><div class="ieh">' + box + '<div class="sp" style="min-width:0">';
    if (L.length === 1) { const r = L[0]; o += name + '<div class="small">' + labOf(r) + (r.miss ? '' : ' · net imp. ' + fE(r.ni, 2)) + '</div><div class="chips iep">' + pills + '</div></div></div></div>'; continue; } // #169 un seul bulletin : une ligne, rien à déplier
    const key = ym + '|' + emp, on = open.has(key), nr = L.filter(r => r.rid).length; // nr : trop-perçus remboursés
    o += '<div class="row" data-a="impTog" data-k="' + esc(key) + '" role="button" aria-expanded="' + on + '" style="cursor:pointer">' + '<span class="sp">' + name + '</span><span class="chev">' + (on ? '⌃' : '⌄') + '</span></div><div class="small" data-a="impTog" data-k="' + esc(key) + '" style="cursor:pointer">' + [L.length > nr ? plural(L.length - nr, L[0].ij ? 'versement' : 'bulletin') : '', nr ? plural(nr, 'remboursement') : ''].filter(Boolean).join(' + ') + (n ? ' · net imp. ' + fE(ei, 2) : '') + (ks.length ? ' · ' + nOn + '/' + ks.length + ' vérifié' + (ks.length > 1 ? 's' : '') : '') + '</div><div class="chips iep">' + pills + '</div>';
    if (on) for (const r of L) {
      if (r.miss) { o += '<div class="ibr"><span class="rd dis" role="img" aria-label="Bulletin à saisir : case indisponible"></span><div class="sp">' + labOf(r) + '</div><span class="pill' + (r.att ? '' : ' amb') + '" style="font-size:12px">bulletin à ' + (r.att ? 'venir' : 'saisir') + '</span></div>'; continue; }
      const c = !!chk[r.k];
      o += '<div class="ibr"><button class="rd' + (c ? ' on' : '') + '" data-a="impChk" data-k="' + esc(r.k) + '" aria-label="Vérifié">' + (c ? CK : '') + '</button><div class="sp">' + labOf(r, true) + '</div><span class="n ini">' + fE(r.ni, 2) + '</span><b class="n iim" style="color:var(' + (r.pr ? '--ok' : r.np ? '--red' : '--t2') + ')">' + (r.pr ? fE(r.pr, 2) : r.np ? fE(r.np, 2) : '—') + '</b>' + (r.dec ? '<small class="ils pay">contrat de ' + r.dec + ', ' + r.paye + '</small>' : '') + '</div>'; // V24.5 (n° 8) sur sa propre ligne : il passait par-dessus les montants
    }
    o += '</div></div></div>';
  }
  if (avp) return o + '</div>';
  o += '<div class="itot"><b>Total du mois</b><div class="row"><span class="sp">Prélevé</span><b class="n" style="color:var(--ok)">' + fE(mp, 2) + '</b></div><div class="row"><span class="sp">Non prélevé</span><b class="n" style="color:' + (mn ? 'var(--red)' : 'var(--ink)') + '">' + (inc && !mn ? '—' : fE(mn, 2)) + '</b></div></div></div>';
  return o;
}
