'use strict'; // 507 · Écran Admin › Impôts : détail par bulletin, solde, éléments manquants (voir CARTE.md)
// ===================================================================
// #154 / #159 IMPÔTS : détail par bulletin, rangé au mois du contrat
// ===================================================================
function impYear(years) { const y = S.p.impY && years.includes(+S.p.impY) ? +S.p.impY : (years.includes(+CURYM.slice(0, 4)) ? +CURYM.slice(0, 4) : years[years.length - 1]); return y; }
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
    if (!ii) { add(ym, emp, {lab, d: a.start, miss: true, id: a.id}); continue; }
    add(ym, emp, {lab, d: a.start, ni: ii.ni, pr: ii.prel ? ii.amt : 0, np: ii.prel ? 0 : ii.amt, k: a.id, id: a.id});
  }
  // ARE d'un mois versée début du mois suivant : rangée au mois du versement (année fiscale du paiement, comme la déclaration)
  for (const [ym, x] of Object.entries(sim)) { const pm = ymAdd(ym, 1); if (pm.slice(0, 4) !== String(y) || ym >= CURYM || !((x.are || 0) > 0)) continue; add(pm, FT, {lab: 'ARE ' + (/^[aeiouy]/.test(monthName(ym)) ? 'd\'' : 'de ') + monthName(ym) + '<br><small class="ils">' + (x.areReal ? (x.areAvis ? 'avis ' : 'reçue ') + fE(x.areRecv, 2) + (has((S.pay[ym + '|' + FT] || {}).avisP) ? '' : ' · impôt non saisi') : 'estimée') + '</small>', d: ym + '-99', ni: x.areNetImp || 0, pr: x.arePas || 0, np: 0, k: 'ft|' + ym, ft: true, est: !x.areReal || !has((S.pay[ym + '|' + FT] || {}).avisP)}); }
  for (const c of (S.cs || [])) for (const b of (c.bul || [])) {
    if (!has(b.d) || String(b.d).slice(0, 4) !== String(y)) continue;
    const ym = ymOf(b.d), lab = b.d.slice(8, 10) + '/' + b.d.slice(5, 7), nn = num(b.net), ni = csNI(b);
    if (!has(b.netap)) { add(ym, CSN, {lab, d: b.d, miss: true, cs: true, sid: c.id}); continue; }
    const imp = r2(nn - num(b.netap)), t = persoRate(ym);
    add(ym, CSN, {lab, d: b.d, ni, pr: imp > .005 ? imp : 0, np: imp > .005 ? 0 : r2(ni * t), k: 'cs|' + b.id, cs: true, sid: c.id});
  }
  return M;
}
// reste à payer de l'impôt d'une année : revenus payés dans l'année (comme la déclaration), même base que la carte Impôt.
// base = bulletins saisis et ARE versée (ton taux × net imposable − prélevé) ; est = bulletins pas encore saisis, contrats et ARE à venir ; ae = auto-entreprise
function impSolde(y, sim) {
  y = String(y); sim = sim || calc().sim;
  let base = 0, est = 0, nEst = 0, ae = 0;
  const M = impData(y, sim);
  for (const [ym, m] of Object.entries(M)) { const t = persoRate(ym); for (const L of Object.values(m)) for (const r of L) if (!r.miss) base += t * r.ni - r.pr; }
  for (const a of S.acts) {
    if (a.type !== 'emploi' || isAE(a) || isPaidElsewhere(a) || !a.start || payYear(a) !== y) continue;
    const ii = impInfo(a); if (ii && D(a.start) <= TODAY) continue; // déjà dans la base
    const N = nets(a), t = persoRate(ymOf(a.end || a.start));
    est += t * N.netimp - (ii ? (ii.prel ? ii.amt : 0) : N.prelev); if (!ii) nEst++;
  }
  for (const [ym, x] of Object.entries(sim)) { const pm = ymAdd(ym, 1); if (pm.slice(0, 4) !== y || ym < CURYM || !((x.are || 0) > 0)) continue; est += persoRate(pm) * (x.areNetImp || 0) - (x.arePas || 0); } // ARE pas encore versée
  for (const c of (S.cs || [])) for (const b of (c.bul || [])) { if (!has(b.d) || String(b.d).slice(0, 4) !== y || has(b.netap)) continue; const t = persoRate(ymOf(b.d)), ni = csNI(b), k = csAp(b); est += t * ni - (k != null ? Math.max(0, num(b.net) - k) : ni * t); nEst++; }
  const ms = calc().ms; for (let k = 1; k <= 12; k++) { const ym = y + '-' + String(k).padStart(2, '0'); ae += persoRate(ym) * ((ms[ym] || {}).autreNI || 0); }
  if (ae) ae -= num((S.p.aeAc || {})[y]);
  return {solde: r2(base + est + ae), base: r2(base), est: r2(est), nEst, ae: r2(ae)};
}
function impAlert(k, w, ym) { return '<div class="impal"><b>' + plural(k, 'bulletin pas encore saisi', 'bulletins pas encore saisis') + '</b> : ' + (k > 1 ? 'saisis-les' : 'saisis-le') + ' pour connaître l\'impôt exact' + w + '. <a class="lnk" style="font-size:13px" data-a="impMiss" data-m="' + ym + '" data-y="' + String(ym).slice(0, 4) + '">Voir les bulletins manquants ›</a></div>'; }
// #14 page dédiée : tous les bulletins manquants de l'année fiscale (revenus de y)
function impMissList(y) {
  const M = impData(y, {}), out = [];
  for (const ym of Object.keys(M).sort()) for (const [g, L] of Object.entries(M[ym])) for (const r of L) if (r.miss) out.push({ym, g, ...r});
  return out.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.g.localeCompare(b.g, 'fr'));
}
function openImpMiss(y) {
  const L = {html: () => {
    const l = impMissList(y);
    let b = '';
    if (!l.length) b += '<div class="card"><b style="color:var(--ok)">Tous les bulletins de ' + y + ' sont saisis ✓</b><div class="sub" style="margin-top:4px">L\'impôt de l\'année est calculé sur les montants réels.</div></div>';
    else {
      b += '<div class="sub" style="margin:0 4px 12px">Saisis le net imposable et le net payé de chaque bulletin pour connaître l\'impôt exact de ' + y + '.</div>';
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
function impPage(y, sim, only) {
  const M = impData(y, sim), chk = S.p.impChk || {};
  let TP = 0, TN = 0, TI = 0, TM = 0, firstMiss = null;
  for (const ym of Object.keys(M).sort()) for (const L of Object.values(M[ym])) for (const r of L) { if (r.miss) { TM++; if (!firstMiss) firstMiss = ym; } else { TP += r.pr; TN += r.np; TI += r.ni; } }
  const t = persoRate(CURYM);
  let o = '<div class="card wide"><div class="ct"><span>Impôt ' + y + '</span>' + (t ? '<span class="pill" style="font-size:12px">taux ' + fN(t * 100, 1) + ' %</span>' : '') + '</div>';
  o += '<div class="ig2"><div><div class="sub">Prélevé</div><b class="n" style="font-size:22px;color:var(--ok)">' + fE(TP, 2) + '</b></div><div><div class="sub">Non prélevé</div><b class="n" style="font-size:22px;color:' + (TN ? 'var(--red)' : 'var(--ink)') + '">' + fE(TN, 2) + '</b></div></div>';
  o += '<div class="sub" style="margin-top:8px">Net imposable ' + fE(TI, 2) + (TN ? ' · le non prélevé sera à payer au solde de l\'impôt.' : '') + '</div>';
  // reste à payer estimé : base de la carte (ton taux × net imposable − prélevé) + estimations, détaillées dessous
  const IS = impSolde(y, sim), solde = IS.solde;
  o += '<div class="row" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--line);align-items:baseline;gap:8px"><span class="sp" style="font-size:14px">Reste à payer estimé</span><b class="n" style="font-size:17px;color:' + (solde > .5 ? 'var(--red)' : 'var(--ok)') + '">' + fE(solde) + '</b></div><div class="sub" style="margin-top:2px">' + (() => { const dif = r2(IS.base - TN); return Math.abs(dif) >= .5 ? 'non prélevé ' + fE(TN) + (dif > 0 ? ' + ' + fE(dif) + ' d\'impôt manquant sur les bulletins déjà prélevés (taux appliqué plus bas que ton taux)' : ' − ' + fE(-dif) + ' prélevés en trop sur des bulletins (taux appliqué plus haut que ton taux)') : 'ton taux × net imposable − prélevé'; })() /* V22.18 (#29) on explique l'écart entre « Non prélevé » et la base du reste à payer */ + (Math.abs(IS.est) >= .5 || Math.abs(IS.ae) >= .5 ? ' = ' + fE(IS.base) + (Math.abs(IS.est) >= .5 ? ', + ' + fE(IS.est) + ' estimés pour les bulletins pas encore saisis et les revenus à venir' : '') + (Math.abs(IS.ae) >= .5 ? ', + ' + fE(IS.ae) + ' pour l\'auto-entreprise' : '') : '') + '.</div>';
  // auto-entrepreneur : acomptes d'impôt prélevés sur ton compte (impots.gouv), déduits du solde
  const aeAc = (S.p.aeAc || {})[y];
  if (taxAE(String(y)).rows.length || has(aeAc)) o += '<div class="fld" style="margin:12px 0 0"><label for="imp-ac">Acomptes d\'impôt auto-entrepreneur payés en ' + y + ' (€)</label><input id="imp-ac" class="inp" inputmode="decimal" data-a2="aeAc" data-y="' + y + '" value="' + esc(aeAc || '') + '"><span class="hint">total prélevé sur ton compte par les impôts (impots.gouv › Gérer mon prélèvement à la source) ; déduit du reste à payer</span></div>';
  o += (TM ? impAlert(TM, ' de l\'année', firstMiss) : '') + '<a class="lnk" style="display:inline-block;margin-top:10px" data-a="taxSet">Paramétrer mon impôt ›</a></div>';
  return {year: o, month: impMonthH(M, only, chk)};
}
// #168 option C : un bloc par employeur (total toujours visible), bulletins dépliables ; #167 lien vers le contrat sur chaque bulletin
function impMonthH(M, ym, chk) {
  const m = M[ym];
  if (!m) return '<div class="card wide"><div class="sub">Aucun bulletin pour ' + monthName(ym) + ' ' + ym.slice(0, 4) + '.</div></div>';
  let mp = 0, mn = 0, miss = 0, nb = 0, ck = 0;
  for (const L of Object.values(m)) for (const r of L) { if (r.miss) miss++; else { mp += r.pr; mn += r.np; nb++; if (chk[r.k]) ck++; } }
  let o = '<div class="card wide imp"><div class="ct"><span style="white-space:nowrap">' + monthYear(ym) + '</span><span class="chips" style="justify-content:flex-end;gap:6px">' + (mn > 0 ? '<span class="pill red" style="font-size:12px">non prélevé ' + fE(mn, 2) + '</span>' : (!miss ? '<span class="pill ok" style="font-size:12px">tout prélevé ✓</span>' : '')) + (nb ? '<span class="pill' + (ck === nb ? ' ok' : '') + '" style="font-size:12px">' + ck + '/' + nb + ' vérifié' + (nb > 1 ? 's' : '') + '</span>' : '') + '</span></div>';
  if (miss) o += impAlert(miss, ' du mois', ym);
  const open = U.impOpen || (U.impOpen = new Set());
  const groups = Object.entries(m).sort((a, b) => ((a[0] === FT || a[0] === CSN) - (b[0] === FT || b[0] === CSN)) || a[0].localeCompare(b[0], 'fr'));
  const CK = '<svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>';
  const lkOf = r => r.ft ? 'data-a="ftAvis" data-ym="' + r.d.slice(0, 7) + '"' : r.sid ? 'data-a="csEdit" data-id="' + r.sid + '"' : r.id ? 'data-a="tileAct" data-id="' + r.id + '"' : '';
  const labOf = r => { const lk = lkOf(r); return lk ? '<a class="lnk" ' + lk + '>' + r.lab + ' ›</a>' : r.lab; };
  for (const [emp, L] of groups) {
    L.sort((x, z) => x.d < z.d ? -1 : 1);
    let ep = 0, en = 0, ei = 0, n = 0, ms = 0;
    for (const r of L) { if (r.miss) ms++; else { ep += r.pr; en += r.np; ei += r.ni; n++; } }
    const ks = L.filter(r => !r.miss).map(r => r.k), nOn = ks.filter(k => chk[k]).length, all = ks.length > 0 && nOn === ks.length;
    const box = ks.length ? '<button class="rd' + (all ? ' on' : '') + '" data-a="impChkE" data-k="' + esc(ks.join('\u0001')) + '" aria-label="Vérifié">' + (all ? CK : '') + '</button>' : '<span class="rd dis" role="img" aria-label="Bulletin à saisir : case indisponible"></span>'; // #174 case grisée
    const pills = (ep > 0 ? '<span class="pill ok">prélevé ' + fE(ep, 2) + '</span>' : '') + (en > 0 ? '<span class="pill red">non prélevé ' + fE(en, 2) + '</span>' : '') + (!(ep > 0) && !(en > 0) && n ? '<span class="pill">aucun impôt</span>' : '') + (ms ? '<span class="pill amb">' + plural(ms, 'bulletin à saisir', 'bulletins à saisir') + '</span>' : '');
    const name = '<b>' + esc(emp) + (emp === FT ? ' <span class="ftb">FT</span>' : emp === CSN ? ' <span class="ftb csb">CS</span>' : '') + '</b>';
    o += '<div class="ieg"><div class="ieh">' + box + '<div class="sp" style="min-width:0">';
    if (L.length === 1) { const r = L[0]; o += name + '<div class="small">' + labOf(r) + (r.miss ? '' : ' · net imp. ' + fE(r.ni, 2)) + '</div><div class="chips iep">' + pills + '</div></div></div></div>'; continue; } // #169 un seul bulletin : une ligne, rien à déplier
    const key = ym + '|' + emp, on = open.has(key);
    o += '<div class="row" data-a="impTog" data-k="' + esc(key) + '" role="button" aria-expanded="' + on + '" style="cursor:pointer">' + '<span class="sp">' + name + '</span><span class="chev">' + (on ? '⌃' : '⌄') + '</span></div><div class="small" data-a="impTog" data-k="' + esc(key) + '" style="cursor:pointer">' + plural(L.length, 'bulletin') + (n ? ' · net imp. ' + fE(ei, 2) : '') + (ks.length ? ' · ' + nOn + '/' + ks.length + ' vérifié' + (nOn > 1 ? 's' : '') : '') + '</div><div class="chips iep">' + pills + '</div>';
    if (on) for (const r of L) {
      if (r.miss) { o += '<div class="ibr"><span class="rd dis" role="img" aria-label="Bulletin à saisir : case indisponible"></span><div class="sp">' + labOf(r) + '</div><span class="pill amb" style="font-size:12px">bulletin à saisir</span></div>'; continue; }
      const c = !!chk[r.k];
      o += '<div class="ibr"><button class="rd' + (c ? ' on' : '') + '" data-a="impChk" data-k="' + esc(r.k) + '" aria-label="Vérifié">' + (c ? CK : '') + '</button><div class="sp" style="min-width:0">' + labOf(r) + '</div><span class="n ini">' + fE(r.ni, 2) + '</span><b class="n iim" style="color:var(' + (r.pr ? '--ok' : r.np ? '--red' : '--t2') + ')">' + (r.pr ? fE(r.pr, 2) : r.np ? fE(r.np, 2) : '—') + '</b></div>';
    }
    o += '</div></div></div>';
  }
  o += '<div class="itot"><b>Total du mois</b><div class="row"><span class="sp">Prélevé</span><b class="n" style="color:var(--ok)">' + fE(mp, 2) + '</b></div><div class="row"><span class="sp">Non prélevé</span><b class="n" style="color:' + (mn ? 'var(--red)' : 'var(--ink)') + '">' + fE(mn, 2) + '</b></div></div></div>';
  return o;
}
