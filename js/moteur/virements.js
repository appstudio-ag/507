'use strict'; // 507 · Moteur : virements attendus et reçus (tuiles), mois à déclarer (voir CARTE.md)
// ---------- virements (6) ----------
function payPer(a) {
  const per = a.per || ymOf(a.start);
  if (has(a.reglement) && !a.regAuto) { const pm = ymAdd(ymOf(a.reglement), -1); if (pm > per) return pm; }
  return per;
}
// sous-ensemble dont la somme = cible (au centime), ≤22 éléments, préfère les plus récents
function subsetSum(items, target) {
  const T = Math.round(target * 100); if (T <= 0) return null;
  const it = items.slice(-22).map(x => ({x, c: Math.round(x.v * 100)}));
  let best = null;
  const n = it.length;
  // DFS depuis les plus récents
  const order = it.map((_, i) => i).reverse();
  function dfs(k, sum, pick) {
    if (best) return;
    if (sum === T) { best = pick.slice(); return; }
    if (k >= order.length || sum > T) return;
    const i = order[k];
    pick.push(it[i].x); dfs(k + 1, sum + it[i].c, pick); pick.pop();
    dfs(k + 1, sum, pick);
  }
  if (n <= 22) dfs(0, 0, []);
  return best;
}
// V22.46 (#18) « Tout est payé jusqu'à… » (S.p.paidTo, AAAA-MM) : un virement pas saisi ou incomplet de ces mois compte comme payé, sans montant inventé ;
// un écart noté reste rouge. att : ce que la tuile aurait affiché sans cette marque
const payeJusqua = ym => !!S.p.paidTo && ym <= S.p.paidTo;
function tileSolde(t) {
  if (payeJusqua(t.ym) && t.color !== 'rouge' && t.status !== 'ok' && t.status !== 'solde') { t.att = t.status; t.status = 'ok'; t.color = 'vert'; t.label = 'payé ✓'; delete t.resteActs; }
  return t;
}
const tileKey = (ym, emp, reste) => ym + '|' + emp + (reste ? '|reste:' + reste : '');
const payOf = k => S.pay[k] || {recv:false, amts:[]};
function tileBase(ym, emp, acts) {
  const withBul = acts.filter(a => !isPaidElsewhere(a));
  let exp = 0, missing = false;
  for (const a of withBul) { const N = nets(a); exp += N.netpaye; if (!N.ae && !has(a.netpaye)) missing = true; } // #130 facture AE : attendu = montant facturé, pas de bulletin
  return {exp: r2(exp), missing, withBul};
}
function tilesForMonth(ym) {
  const groups = {};
  for (const a of S.acts) { if (a.type !== 'emploi' || !has(a.emp)) continue; if (payPer(a) !== ym) continue; const e = a.emp.trim(); (groups[e] = groups[e] || []).push(a); }
  const tiles = [];
  for (const [emp, acts] of Object.entries(groups)) tiles.push(evalTile(ym, emp, acts, null));
  // restes venant des mois précédents
  for (let k = 1; k <= 6; k++) {
    const om = ymAdd(ym, -k);
    for (const t of tilesForMonthRaw(om)) {
      if (t.status !== 'reste' && t.status !== 'solde') continue;
      const rk = tileKey(ymAdd(om, 1), t.emp, om);
      const rp = payOf(rk);
      // mois d'affichage de la tuile reste : mois suivant, ou reportée jusqu'à 6 mois tant qu'elle n'est pas reçue
      // #105 : la tuile reste s'affiche au mois suivant seulement (un reste ne se décale que d'un mois)
      const showAt = rp.recv ? (rp.m || ymAdd(om, 1)) : ymAdd(om, 1);
      if (showAt !== ym) continue;
      tiles.push(evalTile(ym, t.emp, t.resteActs, om, rk));
    }
  }
  const ord = {saisir:0, ecart:1, bulletin:2, montant:2, reste:2, ok:3, solde:3};
  tiles.sort((a, b) => (ord[a.status] - ord[b.status]) || a.emp.localeCompare(b.emp, 'fr'));
  // #110 tuile France Travail : ARE du mois (versées début du mois suivant)
  const ft = ftTile(ym); if (ft) tiles.push(ft);
  tiles.push(...csTiles(ym)); // #151
  return tiles;
}
function tilesForMonthRaw(ym) {
  const groups = {};
  for (const a of S.acts) { if (a.type !== 'emploi' || !has(a.emp)) continue; if (payPer(a) !== ym) continue; const e = a.emp.trim(); (groups[e] = groups[e] || []).push(a); }
  return Object.entries(groups).map(([emp, acts]) => evalTile(ym, emp, acts, null));
}
const FT = 'France Travail';
function ftTile(ym) {
  const x = (typeof calc === 'function' ? calc().sim : {})[ym]; if (!x || !(x.areEst > 0 || x.areRecv > 0)) return null; // V22.43 aussi quand seule l'ARE reçue est connue (mois sans estimation)
  const key = tileKey(ym, FT, null), pay = payOf(key), recv = r2((pay.amts || []).reduce((s, v) => s + num(v), 0));
  const t = {key, ym, emp: FT, acts: [], exp: has(pay.avisN) ? r2(num(pay.avisN)) : r2(x.areEstNet), missing: true, recv, pay, ft: true, jours: x.jours, tp: x.tp || 0, status: '', color: 'gris', label: ''};
  if (!pay.recv) { t.status = 'saisir'; t.label = 'virement à saisir'; }
  else if (!(pay.amts || []).some(has)) { t.status = 'montant'; t.color = 'ambre'; t.label = 'montant ?'; }
  else { t.status = 'ok'; t.color = 'vert'; t.label = 'reçue ✓'; }
  return tileSolde(t);
}
function evalTile(ym, emp, acts, resteFrom, rk) {
  const key = rk || tileKey(ym, emp, null);
  const pay = payOf(key);
  const {exp, missing, withBul} = tileBase(ym, emp, acts);
  const recv = r2((pay.amts || []).reduce((s, x) => s + num(x), 0));
  const t = {key, ym, emp, acts, exp, missing, recv, pay, reste: !!resteFrom, resteFrom, status:'', color:'gris', label:''};
  if (!pay.recv) { t.status = 'saisir'; t.color = 'gris'; t.label = 'virement à saisir'; }
  else if (!(pay.amts || []).some(has)) { t.status = 'montant'; t.color = 'ambre'; t.label = 'montant ?'; }
  else if (missing) { t.status = 'bulletin'; t.color = 'ambre'; t.label = 'bulletin(s) à saisir'; }
  else if (Math.round(recv * 100) === Math.round(exp * 100)) { t.status = 'ok'; t.color = 'vert'; t.label = 'concordant ✓'; }
  else if (recv < exp && !resteFrom) {
    const items = withBul.slice().sort((a, b) => D(a.start) - D(b.start)).map(a => ({x: a, v: nets(a).netpaye}));
    const sub = subsetSum(items, exp - recv);
    if (sub) {
      t.resteActs = sub.map(s => s.x); t.resteAmt = r2(exp - recv);
      const rk2 = tileKey(ymAdd(ym, 1), emp, ym), rp = payOf(rk2);
      const rRecv = r2((rp.amts || []).reduce((s, x) => s + num(x), 0));
      if (rp.recv && Math.round(rRecv * 100) === Math.round(t.resteAmt * 100)) { t.status = 'solde'; t.color = 'vert'; t.label = 'soldé en ' + monthName(rp.m || ymAdd(ym, 1)) + ' ✓'; t.soldeIn = rp.m || ymAdd(ym, 1); }
      else if (!rp.recv && ymCmp(CURYM, ymAdd(ym, 2)) > 0) { /* #146 le reste est payé avec les contrats du mois suivant, versés le mois d'après : rouge seulement après ce mois-là */ delete t.resteActs; t.status = 'ecart'; t.color = 'rouge'; t.label = 'écart −' + fE(exp - recv, 2); }
      else { t.status = 'reste'; t.color = 'ambre'; t.label = 'reste ' + fE(t.resteAmt, 2) + ' → ' + MOISC[+ymAdd(ym,1).slice(5,7)-1]; }
    } else { t.status = 'ecart'; t.color = 'rouge'; t.label = 'écart ' + (recv - exp > 0 ? '+' : '−') + fE(Math.abs(recv - exp), 2); }
  }
  else { t.status = 'ecart'; t.color = 'rouge'; t.label = 'écart ' + (recv - exp > 0 ? '+' : '−') + fE(Math.abs(recv - exp), 2); }
  return tileSolde(t);
}
// V25.6 virement noté une autre année que celle du contrat (décembre noté en janvier) : la date du jour donnerait peut-être la mauvaise année d'impôt. La date reste vide (regAuto : payé), celle du bulletin la remplira ;
// en attendant, l'impôt reste dans l'année du contrat. Une facture n'a pas de bulletin : date du jour, comme avant
function setTileRecv(t, on) {
  const p = {...payOf(t.key)}; p.recv = on; p.amts = p.amts || [];
  if (t.reste) p.m = on ? t.ym : undefined;
  S.pay[t.key] = p;
  if (t.reste) return;
  const resteIds = new Set();
  // contrats du reste éventuel : on les réévalue après coup
  const t2 = evalTile(t.ym, t.emp, t.acts, null);
  if (t2.resteActs) for (const a of t2.resteActs) resteIds.add(a.id);
  for (const a of t.acts) {
    if (on) { if (!has(a.reglement) && !resteIds.has(a.id)) { a.reglement = isAE(a) || t.ym.slice(0, 4) === CURYM.slice(0, 4) ? DS(TODAY) : ''; a.regAuto = true; } }
    else if (a.regAuto) { a.reglement = ''; a.regAuto = false; }
  }
}
function monthPayColor(ym) {
  const ts = tilesForMonth(ym); if (!ts.length) return '';
  if (ts.some(t => t.status === 'ecart')) return 'rouge';
  const R = ts.filter(t => !['ok', 'solde'].includes(t.status));
  if (ym >= CURYM && R.length && R.every(t => t.status === 'saisir')) return 'bleu'; // V22.46 (#16) mois en cours : à venir, pas « à compléter »
  return R.length ? 'ambre' : 'vert';
}

// ---------- déclaration ----------
// V22.36 (#35) : les virements affichés à l'accueil basculent au mois suivant le 24. V22.40 : le mois à déclarer et la fenêtre d'actualisation restent du 28 au 15
// V24.6 : en février, l'actualisation ouvre le 26 (calendrier France Travail ; minima.json, actu02)
const declJour = ym => ym.slice(5, 7) === '02' ? pAt('actu02', ym + '-01') || 28 : 28;
const BASCULE = 24;
function payDefYm() { return +DS(TODAY).slice(8,10) >= BASCULE ? CURYM : ymAdd(CURYM, -1); } // mois des virements affiché par défaut sur l'accueil
function declMonth() { const d = +DS(TODAY).slice(8,10); return d >= declJour(CURYM) ? CURYM : ymAdd(CURYM, -1); }
function declOpen() { const d = +DS(TODAY).slice(8,10); return d >= declJour(CURYM) || d <= 15; }
function declWindow(ym) { return {lo: D(ym + '-' + declJour(ym)), hi: D(ymAdd(ym, 1) + '-15')}; }
