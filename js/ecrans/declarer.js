'use strict'; // 507 · Fenêtres « Préparer ma déclaration d'impôt » et Déclarer (actualisation) (voir CARTE.md)
// ===================================================================
// DÉCLARER (fenêtre Actualiser)
// ===================================================================
// ---------- page « Préparer ma déclaration d'impôt » (#58, option C : tableau à cocher) ----------
// année de paiement = date de règlement si saisie, sinon mois du contrat
const payYear = a => String(isAE(a) ? aeDate(a) : has(a.reglement) ? a.reglement : (payPer(a) + '-01')).slice(0, 4);
// V24.53 page ouverte toute l'année : pour l'année en cours, seulement ce qui est déjà commencé ou reçu, rien de l'avenir
const taxCours = yr => String(yr) === CURYM.slice(0, 4);
// V24.58 une ligne par SIRET (deux noms saisis pour le même SIRET se rejoignent, deux établissements d'un employeur se séparent), classées du plus petit au plus grand ;
// en bas, les employeurs sans SIRET (du plus gros montant au plus petit), puis les organismes
const taxCle = a => { const s = siretDuContrat(a), n = (a.emp || '—').trim() || '—'; return {id: s ? 's:' + s : 'e:' + n, s}; };
function taxNom(e) {
  const V = {}; for (const n of [...e.noms].sort((x, y) => x.localeCompare(y, 'fr'))) { const c = empKey(n) || n; if (!V[c]) V[c] = n; }
  const noms = [...e.noms].sort((x, y) => x.localeCompare(y, 'fr')), n0 = noms[0], s = e.g.s, p = empSirets(n0)[0];
  return {k: 'e:' + n0 + (s && p && p !== s ? ':' + s : ''), emp: Object.values(V).join(', '), noms, siret: s};
}
const taxTri = (x, y) => !x.siret !== !y.siret ? (x.siret ? -1 : 1) : x.siret ? (x.siret < y.siret ? -1 : x.siret > y.siret ? 1 : 0) : !x.fixe !== !y.fixe ? (x.fixe ? 1 : -1) : y.v - x.v;
const taxTete = '<span class="tx-e2"><span>SIRET</span><span><i class="tx-pt"> · </i>Employeur</span></span>';
// SIRET puis employeur ; toucher le SIRET le corrige, ou le saisit s'il manque
const taxEmpH = (r, plus = '') => '<span class="tx-e2">' + (r.fixe ? '<span class="tx-s">' + (r.siret ? siretFmt(r.siret) : '') + '</span>' : '<button class="tx-s' + (r.siret ? '' : ' no') + '" data-a="taxSir" data-e="' + esc(r.noms.join('\n')) + '" data-v="' + esc(r.siret) + '" aria-label="' + (r.siret ? 'Modifier le SIRET ' : 'Saisir le SIRET de ') + esc(r.siret ? siretFmt(r.siret) : r.emp) + '">' + (r.siret ? siretFmt(r.siret) : 'SIRET à saisir') + '</button>') + '<span class="tx-e">' + esc(r.emp) + plus + '</span></span>';
function taxRows(yr) {
  const E = {};
  for (const a of S.acts) {
    if (a.type !== 'emploi' || !a.start || payYear(a) !== yr || isAE(a) || D(a.start) > TODAY) continue; // #129 factures AE : bloc à part
    const N = nets(a), g = taxCle(a), e = E[g.id] || (E[g.id] = {g, noms: new Set(), v: 0, pr: 0, prI: false, miss: [], n: 0, att: 0}); e.noms.add((a.emp || '—').trim() || '—');
    e.n++; if (N.zero) continue;
    const ii = impInfo(a); if (!ii) e.prI = true; else if (ii.prel) e.pr += ii.amt; // V24.61 retenue à la source, pour le PDF ; prI : pas encore connue pour tous les contrats
    e.v += N.netimp; if (!has(a.netimp)) { if (bulDu(a)) e.miss.push(a); else e.att++; } // att : bulletin attendu le mois suivant, estimé mais pas réclamé
  }
  const rows = Object.values(E).map(e => ({...taxNom(e), v: r2(e.v), pr: r2(e.pr), prI: e.prI, miss: e.miss, n: e.n, att: e.att}));
  const cs = csNetYear(yr); if (cs) rows.push({k: 'cs', emp: 'Congés Spectacles', siret: CS_SIREN, fixe: true, v: r2(cs), pr: r2(csBuls().reduce((s, x) => { const k = String(x.d).slice(0, 4) === String(yr) ? csAp(x) : null; return s + (k == null ? 0 : Math.max(0, num(x.net) - k)); }, 0)), prI: csBuls().some(x => String(x.d).slice(0, 4) === String(yr) && csAp(x) == null), miss: [], n: 0});
  // V22.45 indemnités d'un arrêt ou d'un congé, par organisme : mêmes cases que les salaires. est : toujours « ~ », le montant exact est sur l'attestation fiscale
  const EI = {}; for (const [ym, q] of Object.entries(calc().ij)) if (ym.slice(0, 4) === String(yr) && ym <= CURYM) for (const [n, x] of Object.entries(q.qui)) EI[n] = (EI[n] || 0) + x.ni;
  const EP = {}; for (const a of S.acts) if (isArret(a)) for (const v of ijVers(a)) if (v.ym.slice(0, 4) === String(yr) && v.ym <= CURYM) EP[ijQui(a)] = (EP[ijQui(a)] || 0) + (v.pas || 0);
  for (const [n, v] of Object.entries(EI)) if (r2(v)) rows.push({k: 'ij:' + n, emp: n, v: r2(v), pr: r2(EP[n] || 0), miss: [], n: 0, est: true, fixe: true});
  return rows.sort(taxTri);
}
// #212 heures sup. défiscalisées (case 1GH, exonérées jusqu'à 7 500 € par an) et heures de dépassement (brut, pour information), par employeur, année de paiement
const HS_PLAF = 7500;
function taxHS(yr) {
  const E = {};
  for (const a of S.acts) {
    if (a.type !== 'emploi' || !a.start || payYear(a) !== yr || isAE(a) || isPaidElsewhere(a) || D(a.start) > TODAY) continue;
    const hs = num(a.hsex), dp = depassOf(a); if (!hs && !dp) continue;
    const g = taxCle(a), e = E[g.id] || (E[g.id] = {g, noms: new Set(), hs: 0, dp: 0}); e.noms.add((a.emp || '—').trim() || '—'); e.hs += hs; e.dp += dp;
  }
  const rows = Object.values(E).map(e => { const n = taxNom(e); return {...n, k: n.k.slice(2), v: r2(e.hs), hs: r2(e.hs), dp: r2(e.dp)}; }).sort(taxTri);
  return {hs: rows.filter(r => r.hs), dp: rows.filter(r => r.dp), tHs: r2(rows.reduce((s, r) => s + r.hs, 0)), tDp: r2(rows.reduce((s, r) => s + r.dp, 0))};
}
// #129 auto-entrepreneur (régime micro, sans versement libératoire) : chiffre d'affaires encaissé dans l'année, par nature (2042-C-PRO)
const AE_CASE = {vente: ['5KO', 'Ventes de marchandises'], bic: ['5KP', 'Prestations de services (BIC)'], bnc: ['5HQ', 'Activités libérales (BNC)']};
const AE_CASE_VL = {vente: '5TA', bic: '5TB', bnc: '5TE'}; // avec versement libératoire
function taxAE(yr, vu) { // vu : seulement les factures déjà encaissées à ce jour
  const T = {};
  for (const a of S.acts) { if (!isAE(a) || !a.start || payYear(a) !== yr || (vu && D(aeDate(a)) > TODAY)) continue; const N = nets(a), n = aeNatOf(a) + (N.vlOn ? ':vl' : ''), t = T[n] || (T[n] = {ca: 0, ni: 0}); t.ca += num(a.brut); t.ni += N.netimp; }
  const rows = [];
  for (const n of Object.keys(AE_CASE)) for (const vl of [false, true]) { const t = T[n + (vl ? ':vl' : '')]; if (t) rows.push({k: 'ae:' + n + (vl ? ':vl' : ''), nat: n, vl, box: vl ? AE_CASE_VL[n] : AE_CASE[n][0], lbl: AE_CASE[n][1] + (vl ? ', versement libératoire' : ''), ca: r2(t.ca), ni: vl ? 0 : r2(t.ni)}); }
  return {rows, ca: r2(rows.reduce((s, r) => s + r.ca, 0)), ni: r2(rows.reduce((s, r) => s + r.ni, 0)), vl: rows.some(r => r.vl)};
}
// ARE versées dans l'année : décembre N-1 à novembre N (payées le mois suivant)
function taxAre(yr) { const sim = calc().sim; let are = 0; for (let k = 0; k < 12; k++) { const m = ymAdd(yr + '-01', k - 1); if (ymAdd(m, 1) > CURYM) break; are += (sim[m] || {}).areNetImp || 0; } return r2(are - taxTrop(yr)); }
// V22.43 trop-perçus que tu as remboursés dans l'année : retirés des allocations imposables de cette année-là
const taxTrop = yr => Object.entries(calc().sim).reduce((s, [m, x]) => s + (m.slice(0, 4) === String(yr) && m <= CURYM ? x.tpNI || 0 : 0), 0);
// retenue à la source de ces mêmes allocations
function taxArePas(yr) { const sim = calc().sim; let t = 0; for (let k = 0; k < 12; k++) { const m = ymAdd(yr + '-01', k - 1); if (ymAdd(m, 1) > CURYM) break; t += (sim[m] || {}).arePas || 0; } return r2(t); }
// V24.61 PDF de la page, rangé comme la déclaration en ligne : une rubrique par case, puis chaque collecteur avec son revenu imposable et sa retenue à la source
function taxPdfR(yr) {
  const rows = taxRows(yr), HS = taxHS(yr), are = taxAre(yr), areP = taxArePas(yr), AE = taxAE(yr, true), cours = taxCours(yr), som = (l, k) => r2(l.reduce((s, r) => s + (r[k] || 0), 0));
  const ap = r => !!(r.miss.length || r.est || r.att), e = (v, t) => (t ? '~' : '') + fE(v), sir = r => r.siret ? siretFmt(r.siret) : r.fixe ? '—' : 'à saisir', col = (...n) => [{t: 'SIRET', g: 1, min: 88}, {t: 'Collecteur (employeur ou organisme)', g: 1, libre: 1}, ...n.map(t => ({t, min: 92}))];
  const RI = 'Revenu imposable', RS = 'Retenue à la source', tb = [], tot = som(rows, 'v'), pr = som(rows, 'pr'), a1 = rows.some(ap), p1 = rows.some(r => r.prI || r.est), tu = [];
  const oh = HS.hs.length > 0, hs = r => { const h = HS.hs.find(x => x.k === String(r.k).slice(2)); return h ? fE(h.hs) : ''; }; // V24.66 heures sup. exonérées (1GH) en colonne du premier tableau
  if (rows.length) {
    tb.push({titre: '1AJ · Traitements et salaires', po: 1, cols: oh ? col(RI, 'Heures sup. exonérées (1GH)', RS) : col(RI, RS), rows: rows.map(r => [sir(r), r.emp, e(r.v, ap(r)), ...(oh ? [hs(r)] : []), r.prI && !r.pr ? '—' : e(r.pr, r.prI || r.est)]), total: ['Total', '', e(tot, a1), ...(oh ? [fE(HS.tHs)] : []), e(pr, p1)],
      note: 'Classé par SIRET, du plus petit au plus grand.' + (a1 || p1 ? ' « ~ » : bulletin pas encore saisi ou montant estimé, à vérifier. « — » : pas encore connu.' : '') + (oh ? ' Heures sup. à déclarer en case 1GH : exonérées jusqu\'à ' + fE(HS_PLAF) + ' par an' + (HS.tHs > HS_PLAF ? ', la part au-dessus (' + fE(r2(HS.tHs - HS_PLAF)) + ') est imposable.' : '.') : '')});
    tu.push(['Salaires · 1AJ', e(tot, a1)]);
  }
  if (oh) tu.push(['Heures sup. · 1GH', fE(HS.tHs)]);
  if (are > 0) { tb.push({titre: '1AP · Autres revenus imposables (chômage)', po: 1, cols: col(RI, RS), rows: [['—', 'France Travail', e(are, 1), e(areP, 1)]], total: ['Total 1AP', '', e(are, 1), e(areP, 1)], note: 'Allocations estimées par 507 : vérifie avec l\'attestation fiscale de France Travail.'}); tu.push(['Chômage · 1AP', e(are, 1)]); }
  if (AE.rows.length) tb.push({titre: 'Auto-entrepreneur · déclaration complémentaire', po: 1, cols: [{t: 'Case', g: 1, min: 88}, {t: 'Activité', g: 1, libre: 1}, {t: 'Chiffre d\'affaires', min: 92}], rows: AE.rows.map(r => [r.box, r.lbl, fE(r.ca)]), note: 'Montant encaissé, avant abattement : les impôts l\'appliquent eux-mêmes.'});
  if (rows.length || are > 0) {
    const p = r2(pr + Math.max(0, areP)), t = p1 || are > 0;
    tb.push({titre: '8HV · Retenue à la source déjà payée', po: 1, cols: [{t: 'Origine', g: 1, libre: 1}, {t: 'Montant'}], rows: [...(rows.length ? [['Salaires (1AJ)', e(pr, p1)]] : []), ...(are > 0 ? [['Chômage (1AP)', e(areP, 1)]] : [])], total: ['Total 8HV', e(p, t)], note: 'Cases du déclarant 1. Pour le déclarant 2 : 1BJ, 1HH, 1BP et 8IV.'});
    tu.push(['Retenue · 8HV', e(p, t)]);
  }
  return {titre: 'Ma déclaration · revenus de ' + yr, po: 1, tuiles: tu, tables: tb, pied: 'Document personnel établi avec l\'appli 507, sans lien avec l\'administration fiscale.',
    sous: (has(S.p.prenom) ? S.p.prenom.trim() + ' · ' : '') + 'édité le ' + fD(DS(TODAY)) + ' · ' + (cours ? 'année en cours, revenus arrêtés à cette date' : 'à comparer avec la déclaration pré-remplie')};
}
const taxPdf = yr => saveFile('507-declaration-revenus-' + yr + '.pdf', recapPdf(taxPdfR(yr)), 'application/pdf', true).then(ok => { if (ok && !instState().ios) toast('PDF téléchargé, dans tes téléchargements'); });
function openTax(yr) {
  let flash = null, showMiss = false;
  const L = {html: () => taxH(yr, flash, showMiss), act: async (n, el) => {
    if (n === 'cp') { const ok = await copyText(el.dataset.v); flash = el.dataset.id; drawLayer(L); toast(ok ? 'Copié : ' + el.dataset.v : 'Copie impossible'); setTimeout(() => { flash = null; if (LAYERS.includes(L)) drawLayer(L); }, 700); return; }
    if (n === 'chk') { const c = S.p.taxChk = S.p.taxChk || {}, y = c[yr] = c[yr] || {}; if (y[el.dataset.k]) delete y[el.dataset.k]; else y[el.dataset.k] = 1; changed(true); drawLayer(L); return; }
    if (n === 'gris') return toast('Tu pourras cocher à partir du 1er janvier ' + (+yr + 1) + '. L\'année n\'est pas finie : un nouveau bulletin peut encore changer ce montant.', 6000);
    if (n === 'miss') { showMiss = !showMiss; drawLayer(L); return; }
    if (n === 'openAct') { const a = S.acts.find(x => x.id === el.dataset.id); if (a) openFiche(a); return; }
    if (n === 'taxSir') return openSiret(el.dataset.e.split('\n'), el.dataset.v || '', () => { if (LAYERS.includes(L)) drawLayer(L); });
    if (n === 'taxPdf') return taxPdf(yr);
    if (n === 'help') return openHelp('taxp');
  }, input: () => {}};
  openLayer(L);
}
function taxH(yr, flash, showMiss) {
  const rows = taxRows(yr), chk = (S.p.taxChk || {})[yr] || {}, miss = rows.flatMap(r => r.miss.map(a => ({a, emp: r.emp})));
  const tot = r2(rows.reduce((s, r) => s + r.v, 0)), ij = rows.some(r => r.est), approx = miss.length > 0 || rows.some(r => r.att), cours = taxCours(yr);
  const amt = v => String(Math.round(v)), cv = (id, v, txt) => '<button class="cv' + (flash === id ? ' fl' : '') + '" data-a="cp" data-id="' + esc(id) + '" data-v="' + v + '">' + txt + '</button>';
  const rnd = (on, k) => cours ? '<button class="rd sm dis" data-a="gris" aria-label="À cocher à partir de janvier"></button>' : '<button class="rd sm' + (on ? ' on' : '') + '" data-a="chk" data-k="' + esc(k) + '" aria-label="Vérifié">' + (on ? '<svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>' : '') + '</button>';
  let b = cours ? '<div class="sub tx-c"><b>Année en cours</b> : tes revenus au ' + fD(DS(TODAY)) + '. Les montants se complètent au fil de tes bulletins ; tu les déclareras au printemps ' + (+yr + 1) + '.</div>' : '';
  if (miss.length) {
    const emps = [...new Set(miss.map(m => m.emp))];
    b += '<div class="tx-w"><span class="ic-w">⚠</span><div class="sp"><b>Total incomplet</b> : ' + plural(miss.length, 'bulletin') + ' à remplir (' + esc(emps.join(', ')) + '). <a data-a="miss" class="lnk" style="margin:0;display:inline;white-space:nowrap">' + (showMiss ? 'Masquer ‹' : 'Voir ›') + '</a>';
    if (showMiss) b += '<div style="margin-top:6px">' + miss.map(m => '<a class="tx-m" data-a="openAct" data-id="' + esc(m.a.id) + '"><span>' + esc(m.emp) + ' · ' + datesPhrase(dayList(m.a), ymOf(m.a.start), true, true) + '</span><b>Remplir ›</b></a>').join('') + '</div>';
    b += '</div></div>';
  }
  const sm = rows.filter(r => !r.siret && !r.fixe).length;
  if (rows.length) b += '<div class="sub tx-c">Classé par numéro SIRET, du plus petit au plus grand.' + (sm ? ' ' + (sm > 1 ? sm + ' employeurs n\'ont pas encore le leur : ils sont' : 'Un employeur n\'a pas encore le sien : il est') + ' en bas de la liste.' : '') + '</div>';
  const AE = taxAE(yr, true);
  if (!rows.length) b += '<div class="card sub">Aucun salaire payé en ' + yr + (cours ? ' pour le moment' : '') + '.</div>';
  else {
    b += '<div class="card tx-t"><div class="tx-r tx-h"><span></span>' + taxTete + '<span>Net imposable</span></div>';
    for (const r of rows) b += '<div class="tx-r">' + rnd(!!chk[r.k], r.k) + taxEmpH(r, r.miss.length ? ' <span style="color:var(--amb-t)" title="bulletin manquant">⚠</span>' : '') + cv(r.k, amt(r.v), (r.miss.length || r.est || r.att ? '~' : '') + fE(r.v)) + '</div>';
    b += '<div class="tx-r tx-tot"><span></span><span>Total salaires' + (ij ? ' et indemnités' : '') + ' · case 1AJ</span>' + cv('tot', amt(tot), (approx || ij ? '~' : '') + fE(tot)) + '</div>' + (ij ? '<div class="sub" style="margin:2px 0 4px">Indemnités d\'arrêt ou de congé : montant imposable estimé par l\'appli, à vérifier avec l\'attestation fiscale de ton compte ameli.</div>' : '');
  }
  // #212 heures sup. défiscalisées et heures de dépassement, par employeur
  const HS = taxHS(yr);
  if (HS.hs.length || HS.dp.length) {
    if (!rows.length) b += '<div class="card tx-t">';
    if (HS.hs.length) {
      b += '<div class="tx-r tx-h" style="margin-top:14px"><span></span><span>Heures sup. défiscalisées</span><span>Net exonéré</span></div>';
      for (const r of HS.hs) b += '<div class="tx-r">' + rnd(!!chk['hs:' + r.k], 'hs:' + r.k) + taxEmpH(r) + cv('hs:' + r.k, amt(r.hs), fE(r.hs)) + '</div>';
      b += '<div class="tx-r tx-tot"><span></span><span>Total · case 1GH</span>' + cv('hs', amt(HS.tHs), fE(HS.tHs)) + '</div>';
      b += HS.tHs > HS_PLAF ? '<div class="tx-w" style="margin:6px 0 4px"><span class="ic-w">⚠</span><div class="sp"><b>Plus de ' + fE(HS_PLAF) + '</b> : les heures sup. ne sont exonérées que jusqu\'à ' + fE(HS_PLAF) + ' par an, la part au-dessus (' + fE(r2(HS.tHs - HS_PLAF)) + ') est imposable. Vérifie la case 1GH de ta déclaration pré-remplie.</div></div>'
        : '<div class="sub" style="margin:2px 0 4px">Montants saisis dans tes bulletins. Exonérés d\'impôt jusqu\'à ' + fE(HS_PLAF) + ' par an.</div>';
    }
    if (HS.dp.length) {
      b += '<div class="tx-r tx-h" style="margin-top:14px"><span></span><span>Heures de dépassement</span><span>Brut</span></div>';
      for (const r of HS.dp) b += '<div class="tx-r"><span></span>' + taxEmpH(r) + cv('dp:' + r.k, amt(r.dp), fE(r.dp)) + '</div>';
      if (HS.dp.length > 1) b += '<div class="tx-r tx-tot"><span></span><span>Total</span>' + cv('dp', amt(HS.tDp), fE(HS.tDp)) + '</div>';
      b += '<div class="sub" style="margin:2px 0 4px">Montants bruts saisis dans tes bulletins, pour information.</div>';
    }
    if (!rows.length) b += '</div>';
  }
  // allocations chômage (ARE) payées dans l'année : mois de décembre N-1 à novembre N (versées début du mois suivant)
  const are = taxAre(yr);
  if (are > 0) {
    if (!rows.length) b += '<div class="card tx-t">';
    b += '<div class="tx-r tx-h" style="margin-top:14px"><span></span><span>Allocations France Travail</span><span>Montant</span></div>';
    b += '<div class="tx-r">' + rnd(!!chk.are, 'are') + '<span class="tx-e">ARE · case 1AP</span>' + cv('are', amt(are), '~' + fE(are)) + '</div>';
    b += '<div class="sub" style="margin:2px 0 4px">ARE estimées par l\'appli (versées ' + (cours ? 'depuis janv. ' : 'de janv. à déc. ') + yr + ')' + (taxTrop(yr) ? ', trop-perçu remboursé déjà retiré (' + fE(taxTrop(yr)) + ')' : '') + ' : vérifie avec l\'attestation fiscale France Travail.</div>';
    if (!rows.length) b += '</div>';
  }
  // #129 auto-entrepreneur : chiffre d'affaires encaissé, par nature, à reporter sur la déclaration complémentaire
  if (AE.rows.length) {
    if (!rows.length) b += '<div class="card tx-t">';
    b += '<div class="tx-r tx-h" style="margin-top:14px"><span></span><span>Auto-entrepreneur</span><span>Chiffre d\'affaires</span></div>';
    for (const r of AE.rows) b += '<div class="tx-r">' + rnd(!!chk[r.k], r.k) + '<span class="tx-e ca">' + r.lbl + '<b>case ' + r.box + '</b></span>' + cv(r.k, amt(r.ca), fE(r.ca)) + '</div>';
    b += '<div class="sub" style="margin:2px 0 4px">Montant facturé encaissé en ' + yr + ', avant abattement : les impôts appliquent eux-mêmes l\'abattement (' + AE.rows.map(r => Math.round(AE_AB[r.nat] * 100) + ' %').join(', ') + '). ' + (AE.ni ? 'Imposable après abattement : ~' + fE(AE.ni) + '. ' : '') + (AE.vl ? 'Avec le versement libératoire, l\'impôt est déjà payé avec tes cotisations : ce montant sert seulement à calculer le taux de tes autres revenus.' : 'Avec le versement libératoire, les cases sont 5TA, 5TB et 5TE.') + '</div>';
    if (!rows.length) b += '</div>';
  }
  if (rows.length) {
    const all = rows.length + (are > 0 ? 1 : 0) + AE.rows.length + HS.hs.length, nc = rows.filter(r => chk[r.k]).length + (are > 0 && chk.are ? 1 : 0) + AE.rows.filter(r => chk[r.k]).length + HS.hs.filter(r => chk['hs:' + r.k]).length, gt = tot + are + AE.ni;
    if (are > 0 || AE.rows.length) b += '<div class="tx-r tx-tot" style="border-top:1.5px solid var(--ink);margin-top:6px"><span></span><span>Total imposable</span>' + cv('all', amt(gt), '~' + fE(gt)) + '</div>';
    b += '<div class="sub" style="margin-top:8px">' + (cours ? 'Touche un montant pour le copier. Les ronds se cochent à partir de janvier, une fois l\'année finie.' : nc + ' sur ' + all + ' vérifié' + (all > 1 ? 's' : '') + ' avec la déclaration pré-remplie · touche un montant pour le copier') + '</div></div>';
  }
  return sheet({title: 'Impôts sur les revenus de ' + yr + ' <button class="qbtn" data-a="help" data-k="taxp" aria-label="Explications">?</button>', sub: 'salaires et allocations perçus en ' + yr, back: true, body: b, foot: rows.length || are > 0 || AE.rows.length ? '<button class="btn p" data-a="taxPdf">Télécharger le PDF</button>' : ''});
}
function openDeclare(ym) {
  let flash = null;
  const L = {html: () => declareH(ym, flash), act: async (n, el) => {
    if (n === 'cp') { const ok = await copyText(el.dataset.v); flash = el.dataset.id; drawLayer(L); toast(ok ? 'Copié : ' + el.dataset.v : 'Copie impossible'); setTimeout(() => { flash = null; if (LAYERS.includes(L)) drawLayer(L); }, 700); return; }
    if (n === 'chk') { toggleChk(ym, el.dataset.k); changed(true); drawLayer(L); return; }
    if (n === 'declOk') { // V22.46 (#6) jamais avant l'ouverture ; « Annuler » juste après, puis par « Revoir ma déclaration »
      const i = L.el.querySelector('[data-f="dd"]'), d = (i && i.value) || DS(TODAY), lo = declWindow(ym).lo, old = S.actu[ym];
      if (TODAY < lo || D(d) < lo) return toast('La déclaration de ' + monthName(ym) + ' ouvre le ' + fDM(DS(lo)) + ' : elle ne peut pas être faite avant', 4000);
      S.actu[ym] = d; U.car = null; changed(); closeLayer(L);
      return undoToast(monthCap(ym) + ' actualisé le ' + fD(d), () => { if (old) S.actu[ym] = old; else delete S.actu[ym]; U.car = null; changed(); });
    }
    if (n === 'undecl') { delete S.actu[ym]; changed(true); drawLayer(L); return; }
    if (n === 'pdfImp') return pdfPick({ym});
  }, input: () => {}};
  openLayer(L);
}
