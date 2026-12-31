'use strict'; // 507 · Fenêtres « Préparer ma déclaration d'impôt » et Déclarer (actualisation) (voir CARTE.md)
// ===================================================================
// DÉCLARER (fenêtre Actualiser)
// ===================================================================
// ---------- page « Préparer ma déclaration d'impôt » (#58, option C : tableau à cocher) ----------
// année de paiement = date de règlement si saisie, sinon mois du contrat
const payYear = a => String(isAE(a) ? aeDate(a) : has(a.reglement) ? a.reglement : (payPer(a) + '-01')).slice(0, 4);
// V24.53 page ouverte toute l'année : pour l'année en cours, seulement ce qui est déjà commencé ou reçu, rien de l'avenir
const taxCours = yr => String(yr) === CURYM.slice(0, 4);
// V24.58 une ligne par SIRET (deux noms saisis pour le même SIRET se rejoignent, deux établissements d'un employeur se séparent) ;
// dans chaque tableau, du plus gros montant au plus petit (Congés Spectacles compris), avec ou sans SIRET ; en bas, les organismes qui versent des indemnités
const taxCle = a => { const s = siretDuContrat(a), n = (a.emp || '—').trim() || '—'; return {id: s ? 's:' + s : 'e:' + n, s}; };
function taxNom(e) {
  const V = {}; for (const n of [...e.noms].sort((x, y) => x.localeCompare(y, 'fr'))) { const c = empKey(n) || n; if (!V[c]) V[c] = n; }
  const noms = [...e.noms].sort((x, y) => x.localeCompare(y, 'fr')), n0 = noms[0], s = e.g.s, p = empSirets(n0)[0];
  return {k: 'e:' + n0 + (s && p && p !== s ? ':' + s : ''), emp: Object.values(V).join(', '), noms, siret: s};
}
const taxTri = (x, y, k = 'v') => !x.att !== !y.att ? (x.att ? 1 : -1) : y[k] - x[k] || x.emp.localeCompare(y.emp, 'fr');
const taxTete = '<span class="tx-e2"><span>SIRET</span><span><i class="tx-pt"> · </i>Employeur</span></span>';
// SIRET puis employeur ; toucher le SIRET le corrige, ou le saisit s'il manque
const taxEmpH = (r, plus = '', avant = '', sous = '') => '<span class="tx-e2">' + (r.fixe ? '<span class="tx-s">' + (r.siret ? siretFmt(r.siret) : '') + '</span>' : '<button class="tx-s' + (r.siret ? '' : ' no') + '" data-a="taxSir" data-e="' + esc(r.noms.join('\n')) + '" data-v="' + esc(r.siret) + '" aria-label="' + (r.siret ? 'Modifier le SIRET ' : 'Saisir le SIRET de ') + esc(r.siret ? siretFmt(r.siret) : r.emp) + '">' + (r.siret ? siretFmt(r.siret) : 'SIRET à saisir') + '</button>') + '<span class="tx-e">' + avant + esc(r.emp) + plus + '</span>' + sous + '</span>';
// V24.70 RÈGLE : ici, rien n'est calculé ni estimé. Seulement des sommes de montants officiels saisis : net imposable des bulletins, montants recopiés des attestations fiscales (S.p.taxOff[année] : are, ij:organisme).
// nb : bulletins attendus ; abs : ceux dont le net imposable manque ; inc : ligne incomplète, jamais copiable ni cochable
const taxOff = yr => (S.p.taxOff || {})[yr] || {};
function taxRows(yr) {
  const off = taxOff(yr);
  const E = {};
  for (const a of S.acts) {
    if (a.type !== 'emploi' || !a.start || payYear(a) !== yr || isAE(a) || D(a.start) > TODAY) continue; // #129 factures AE : bloc à part
    const N = nets(a), g = taxCle(a), e = E[g.id] || (E[g.id] = {g, noms: new Set(), v: 0, pr: 0, prI: false, nb: 0, abs: [], acts: []}); e.noms.add((a.emp || '—').trim() || '—'); e.acts.push(a);
    if (N.zero) continue; e.nb++;
    const ii = impInfo(a); if (!ii) e.prI = true; else if (ii.prel) e.pr += ii.amt; // V24.61 retenue à la source, pour le PDF ; prI : pas encore connue pour tous les contrats
    if (has(a.netimp)) e.v += num(a.netimp); else e.abs.push(a);
  }
  const rows = Object.values(E).map(e => ({...taxNom(e), v: r2(e.v), pr: r2(e.pr), prI: e.prI, nb: e.nb, abs: e.abs, acts: e.acts, inc: e.abs.length > 0}));
  { const L = csBuls().filter(x => String(x.d).slice(0, 4) === String(yr)), ok = L.filter(x => has(x.nimp)), ap = L.map(x => [x, csAp(x)]);
    if (L.length) rows.push({k: 'cs', emp: 'Congés Spectacles', siret: CS_SIREN, fixe: true, v: r2(ok.reduce((s, x) => s + num(x.nimp), 0)), pr: r2(ap.reduce((s, [x, k]) => s + (k == null ? 0 : Math.max(0, num(x.net) - k)), 0)), prI: ap.some(([, k]) => k == null), nb: L.length, abs: L.filter(x => !has(x.nimp)), inc: ok.length < L.length}); }
  // V22.45 indemnités d'un arrêt ou d'un congé, par organisme : mêmes cases que les salaires. V24.70 att : montant recopié de l'attestation fiscale, jamais estimé
  const EI = {}; for (const [ym, q] of Object.entries(calc().ij)) if (ym.slice(0, 4) === String(yr) && ym <= CURYM) for (const [n, x] of Object.entries(q.qui)) EI[n] = (EI[n] || 0) + x.ni;
  const EP = {}; for (const a of S.acts) if (isArret(a)) for (const v of ijVers(a)) if (v.ym.slice(0, 4) === String(yr) && v.ym <= CURYM) EP[ijQui(a)] = (EP[ijQui(a)] || 0) + (v.pas || 0);
  for (const [n, v] of Object.entries(EI)) if (r2(v)) { const k = 'ij:' + n; rows.push({k, emp: n, v: num(off[k]), pr: r2(EP[n] || 0), nb: 0, abs: [], att: true, inc: !has(off[k]), fixe: true}); }
  return rows.sort((x, y) => taxTri(x, y));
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
  const rows = Object.values(E).map(e => { const n = taxNom(e); return {...n, k: n.k.slice(2), v: r2(e.hs), hs: r2(e.hs), dp: r2(e.dp)}; }).sort((x, y) => taxTri(x, y));
  return {hs: rows.filter(r => r.hs), dp: rows.filter(r => r.dp).sort((x, y) => taxTri(x, y, 'dp')), tHs: r2(rows.reduce((s, r) => s + r.hs, 0)), tDp: r2(rows.reduce((s, r) => s + r.dp, 0))};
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
// allocations versées dans l'année : décembre N-1 à novembre N (payées le mois suivant). V24.70 v : montant recopié de l'attestation fiscale (les avis de paiement n'indiquent pas le net imposable) ; pr : somme des retenues des avis saisis, prI : il en manque
function taxAre(yr) {
  const sim = calc().sim, v = taxOff(yr).are, o = {on: has(v), v: num(v), inc: !has(v), pr: 0, prI: false, mois: []};
  for (let k = 0; k < 12; k++) { const m = ymAdd(yr + '-01', k - 1); if (ymAdd(m, 1) > CURYM) break; if (!((sim[m] || {}).are > 0)) continue; o.on = true; const p = S.pay[m + '|' + FT]; const ok = p && has(p.avisP); if (ok) o.pr += num(p.avisP); else o.prI = true; o.mois.push([m, ok ? num(p.avisP) : null]); }
  o.pr = r2(o.pr); return o;
}
// V24.71 dernière partie du PDF, sur sa propre page, pour pointer sur papier : chaque bulletin, par employeur. Pas de total général : il mélangerait les cases. « manque » : pas encore saisi.
// Impôt non prélevé : même calcul que Finances (taux personnel du mois × net imposable saisi, moins l'impôt prélevé), le seul montant calculé, marqué « ~ »
function taxDetail(yr, rows, ARE) {
  const M = 'manque', m2 = v => fE(v, 2), z = v => v ? m2(v) : '–', R = [], dt = d => fD(d), est = v => v ? '~' + m2(v) : m2(0);
  let mq = false, eS = false, org = false;
  const bloc = (nom, L, o = {}) => { // L : [dates, net imposable, prélevé, non prélevé, heures sup., dépassement], null : manque ; o.ni : montant de l'année (attestation), sinon somme des lignes
    if (!L.length) return;
    const s = i => r2(L.reduce((t, l) => t + (typeof l[i] === 'number' ? l[i] : 0), 0)), trou = i => L.some(l => l[i] === null), an = 'ni' in o, ni = an ? o.ni : s(1), niI = an ? ni == null : trou(1), so = L.some(l => typeof l[3] === 'number') ? s(3) : null;
    mq = mq || niI || trou(2); eS = eS || so != null;
    const v = x => x === null ? M : typeof x === 'number' ? m2(x) : x, t = (x, inc) => inc && !x ? M : m2(x) + (inc ? ' *' : '');
    R.push({gr: nom}, ...L.map(l => [l[0], v(l[1]), v(l[2]), typeof l[3] === 'number' ? est(l[3]) : '–', z(l[4]), z(l[5])]),
      {st: 1, c: ['Sous-total', t(ni, niI), t(s(2), trou(2)), so == null ? '–' : est(so), z(s(4)), z(s(5))]});
  };
  for (const r of rows) {
    const nom = r.emp + (r.siret ? ' · ' + siretFmt(r.siret) : r.fixe ? '' : ' · SIRET à saisir');
    if (r.acts) bloc(nom, [...r.acts].sort((p, q) => p.start < q.start ? -1 : p.start > q.start ? 1 : 0).map(a => {
      const d = datesPhrase(dayList(a), ymOf(a.start), true, true) + ' ' + (a.end || a.start).slice(0, 4); // l'année à chaque ligne
      if (isPaidElsewhere(a)) return [d + ' (sur un autre bulletin)', '–', '–', '–', 0, 0];
      const ii = impInfo(a), ni = has(a.netimp) ? num(a.netimp) : null, pr = ii ? ii.prel ? ii.amt : 0 : null, ym = impMois(a);
      return [d, ni, pr, ni != null && pr != null && tauxConnu(ym) ? r2(ni * persoRate(ym) - pr) : '–', num(a.hsex), depassOf(a)];
    }));
    else if (r.k === 'cs') bloc(nom, csBuls().filter(x => String(x.d).slice(0, 4) === String(yr)).sort((p, q) => p.d < q.d ? -1 : 1).map(x => { const k = csAp(x); return ['Bulletin du ' + dt(x.d), has(x.nimp) ? num(x.nimp) : null, k == null ? null : r2(Math.max(0, num(x.net) - k)), '–', 0, 0]; }));
    else { org = true; bloc(nom, S.acts.filter(a => isArret(a) && ijQui(a) === r.emp).flatMap(ijVers).filter(v => v.ym.slice(0, 4) === String(yr) && v.ym <= CURYM).sort((p, q) => p.d < q.d ? -1 : 1).map(v => ['Versement du ' + dt(v.d), '–', v.pas, '–', 0, 0]), {ni: r.inc ? null : r.v}); }
  }
  if (ARE.mois.length) { org = true; bloc('France Travail', ARE.mois.map(([m, p]) => ['Allocations, ' + MOIS[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4), '–', p, '–', 0, 0]), {ni: ARE.inc ? null : ARE.v}); }
  if (!R.length) return null;
  return {titre: 'Détail par employeur, bulletin par bulletin', po: 1, saut: 1, court: 1, rows: R, cols: [{t: 'Dates des contrats', g: 1, libre: 1, min: 130, max: 175}, ...['Net imposable', 'Prélevé à la source', 'Impôt non prélevé', 'Heures sup. exonérées', 'Dépassement non défiscalisé (brut)'].map(t => ({t, min: 58}))],
    note: (mq ? '« manque » : pas encore saisi dans 507. « * » : sous-total incomplet. ' : '') + 'Contrats payés en ' + yr + '.' + (eS ? ' « ~ » Impôt non prélevé : estimé avec ton taux personnel, pour information, à ne pas déclarer ; en négatif, il a été prélevé plus que ton taux.' : '') + (org ? ' Allocations et indemnités : le net imposable est donné pour l\'année entière, sur l\'attestation fiscale.' : '')};
}
// V24.61 PDF de la page, rangé comme la déclaration en ligne : une rubrique par case, puis chaque collecteur. V24.71 à déclarer : net imposable et, juste à droite, heures sup. exonérées ; le prélèvement à la source a son tableau à part, dessous
function taxPdfR(yr) {
  const rows = taxRows(yr), HS = taxHS(yr), ARE = taxAre(yr), AE = taxAE(yr, true), cours = taxCours(yr), som = (l, k) => r2(l.reduce((s, r) => s + (r[k] || 0), 0));
  const e = (v, inc) => inc && !v ? '—' : fE(v) + (inc ? ' *' : ''), nom = r => r.emp + (r.abs.length ? ' (' + (r.nb - r.abs.length) + ' bulletin' + (r.nb - r.abs.length > 1 ? 's' : '') + ' sur ' + r.nb + ')' : ''), sir = r => r.siret ? siretFmt(r.siret) : r.fixe ? '—' : 'à saisir', lib = 6 + Math.min(260, Math.max(130, ...rows.map(r => pdfLarg(nom(r), 8.5)), ...AE.rows.map(r => pdfLarg(r.lbl, 8.5)))), col = (...n) => [{t: 'SIRET', g: 1, min: 88}, {t: 'Collecteur (employeur ou organisme)', g: 1, libre: 1, min: lib, max: 260}, ...[0, 1].map(i => ({t: n[i] || '', min: 80}))]; // même grille partout (4 colonnes, la dernière parfois vide) : les montants des tableaux sont l'un sous l'autre
  const RI = 'Revenu imposable', RS = 'Retenue à la source', tb = [], tot = som(rows, 'v'), pr = som(rows, 'pr'), a1 = rows.some(r => r.inc), p1 = rows.some(r => r.prI), tu = [];
  const hs = r => { const h = HS.hs.find(x => x.k === String(r.k).slice(2)); return h ? e(h.hs, r.inc) : r.inc ? '—' : '–'; }; // V24.66 heures sup. exonérées (1GH) en colonne du premier tableau ; V24.71 toujours là, même sans montant
  if (rows.length) {
    tb.push({titre: '1AJ · Traitements et salaires', po: 1, court: 1, cols: col(RI, 'Heures sup. exonérées (1GH)'), rows: rows.map(r => [sir(r), nom(r), e(r.v, r.inc), hs(r)]), total: [a1 ? 'Total provisoire' : 'Total', '', e(tot, a1), a1 ? e(HS.tHs, 1) : fE(HS.tHs)],
      note: (a1 ? '« * » : incomplet, à ne pas déclarer. « — » : pas encore saisi. ' : '') + 'Heures sup. exonérées jusqu\'à ' + fE(HS_PLAF) + ' par an' + (HS.tHs > HS_PLAF ? ', la part au-dessus est imposable' : '') + '. Déclarant 2 : cases 1BJ et 1HH.'});
    tu.push(['Salaires · 1AJ', e(tot, a1)]);
  }
  if (HS.tHs) tu.push(['Heures sup. · 1GH', e(HS.tHs, a1)]);
  if (ARE.on) { tb.push({titre: '1AP · Autres revenus imposables (chômage)', po: 1, court: 1, cols: col(RI), rows: [['—', 'France Travail', e(ARE.v, ARE.inc), '']], note: (ARE.inc ? 'À recopier de l\'attestation fiscale de France Travail.' : 'Recopié de l\'attestation fiscale de France Travail.') + ' Déclarant 2 : case 1BP.'}); tu.push(['Chômage · 1AP', e(ARE.v, ARE.inc)]); }
  if (AE.rows.length) tb.push({titre: 'Auto-entrepreneur · déclaration complémentaire', po: 1, court: 1, cols: [{t: 'Case', g: 1, min: 88}, {t: 'Activité', g: 1, libre: 1, min: lib, max: 260}, {t: 'Chiffre d\'affaires', min: 80}, {t: '', min: 80}], rows: AE.rows.map(r => [r.box, r.lbl, fE(r.ca), '']), note: 'Montant encaissé, avant abattement : les impôts l\'appliquent eux-mêmes.'});
  if (rows.length || ARE.on) {
    const p = r2(pr + ARE.pr), t = p1 || ARE.on && ARE.prI;
    tb.push({titre: '8HV · Prélèvement à la source', po: 1, court: 1, cols: col(RS), rows: [...[...rows].sort((x, y) => taxTri(x, y, 'pr')).map(r => [sir(r), nom(r), e(r.pr, r.prI), '']), ...(ARE.on ? [['—', 'France Travail', e(ARE.pr, ARE.prI), '']] : [])], total: [t ? 'Total provisoire' : 'Total 8HV', '', e(p, t), ''],
      note: (t ? '« * » : incomplet, il manque des bulletins ou des avis de paiement. « — » : pas encore saisi. ' : '') + 'À comparer avec la retenue déjà inscrite dans ta déclaration. Déclarant 2 : case 8IV.'});
  }
  if (taxDet()) { const t = taxDetail(yr, rows, ARE); if (t) tb.push(t); }
  return {titre: 'Ma déclaration · revenus de ' + yr, po: 1, large: 1, logo: 1, tuiles: tu, tables: tb, pied: 'Document personnel établi avec l\'appli 507, sans lien avec l\'administration fiscale.',
    sous: (has(S.p.prenom) ? S.p.prenom.trim() + ' · ' : '') + 'édité le ' + fD(DS(TODAY)) + ' · ' + (cours ? 'année en cours, revenus arrêtés à cette date' : 'à comparer avec la déclaration pré-remplie')};
}
const taxDet = () => S.p.taxDet !== 'non'; // V24.83 détail bulletin par bulletin dans le PDF : au choix, présent au départ
const taxPdf = yr => saveFile('507-declaration-revenus-' + yr + '.pdf', recapPdf(taxPdfR(yr)), 'application/pdf', true).then(ok => { if (ok && !instState().ios) toast('PDF téléchargé, dans tes téléchargements'); });
function openTax(yr) {
  let flash = null, showMiss = false, ouvert = '';
  const saisir = (k, l, x) => { const old = taxOff(yr)[k], set = v => { const T = S.p.taxOff = S.p.taxOff || {}, y = T[yr] = T[yr] || {}, c = ((S.p.taxChk || {})[yr] || {}); if (has(v)) y[k] = v; else delete y[k]; delete c[k]; changed(true); if (LAYERS.includes(L)) drawLayer(L); };
    openForm({title: l, fields: [{k: 'v', l: 'Montant imposable ' + yr, t: 'num'}], value: {v: old || ''}, hint: x, onSave: v => { set(has(v.v) ? String(num(v.v)) : ''); }, ...(has(old) ? {onDelete: () => { set(''); return () => set(old); }} : {})}); };
  const L = {html: () => taxH(yr, flash, showMiss, ouvert), act: async (n, el) => {
    if (n === 'cp') { const ok = await copyText(el.dataset.v); flash = el.dataset.id; drawLayer(L); toast(ok ? 'Copié : ' + el.dataset.v : 'Copie impossible'); setTimeout(() => { flash = null; if (LAYERS.includes(L)) drawLayer(L); }, 700); return; }
    if (n === 'chk') { const c = S.p.taxChk = S.p.taxChk || {}, y = c[yr] = c[yr] || {}; if (y[el.dataset.k]) delete y[el.dataset.k]; else y[el.dataset.k] = 1; changed(true); drawLayer(L); return; }
    if (n === 'gris') return toast('Tu pourras cocher à partir du 1er janvier ' + (+yr + 1) + '. L\'année n\'est pas finie : un nouveau bulletin peut encore changer ce montant.', 6000);
    if (n === 'miss') { showMiss = !showMiss; drawLayer(L); return; }
    if (n === 'missE') { const r = taxRows(yr).find(x => x.k === el.dataset.k); if (!r) return; if (r.k === 'cs') { const c = (S.cs || []).find(c => (c.bul || []).includes(r.abs[0])); return c && openCs(c.id); } if (r.abs.length === 1) return openFiche(r.abs[0]); ouvert = ouvert === r.k ? '' : r.k; drawLayer(L); return; } // un seul bulletin manque : sa fiche ; plusieurs : leur liste sous l'employeur
    if (n === 'offi') { const k = el.dataset.k; return saisir(k, k === 'are' ? 'Chômage · case 1AP' : k.slice(3), k === 'are' ? 'Recopie le montant imposable de l\'attestation fiscale de France Travail. Tes avis de paiement ne l\'indiquent pas.' : 'Recopie le montant imposable de l\'attestation fiscale' + (/Assurance/.test(k) ? ' de ton compte ameli.' : '.')); }
    if (n === 'openAct') { const a = S.acts.find(x => x.id === el.dataset.id); if (a) openFiche(a); return; }
    if (n === 'taxSir') return openSiret(el.dataset.e.split('\n'), el.dataset.v || '', () => { if (LAYERS.includes(L)) drawLayer(L); });
    if (n === 'taxDet') { S.p.taxDet = taxDet() ? 'non' : 'oui'; changed(true); drawLayer(L); return; }
    if (n === 'taxPdf') return taxPdf(yr);
    if (n === 'help') return openHelp('taxp');
  }, input: () => {}};
  openLayer(L);
}
// panneau orange devant le nom d'un employeur dont un bulletin manque
const TX_PAN = '<svg class="tx-pan" viewBox="0 0 24 24" role="img" aria-label="Bulletin manquant"><path d="M12 3.2 22 20.5H2Z"/><path class="t" d="M12 9.6v5M12 17.4v.1"/></svg>';
// une rubrique = un bloc blanc, sa note dedans
function taxH(yr, flash, showMiss, ouvert) {
  const rows = taxRows(yr), chk = (S.p.taxChk || {})[yr] || {}, mE = r => r.k === 'cs' ? [] : r.abs, miss = rows.flatMap(r => mE(r).map(a => ({a, emp: r.emp}))), nM = rows.reduce((s, r) => s + r.abs.length, 0);
  const tot = r2(rows.reduce((s, r) => s + r.v, 0)), pv = rows.some(r => r.inc), cours = taxCours(yr);
  const amt = v => String(Math.round(v)), cv = (id, v, txt) => '<button class="cv' + (flash === id ? ' fl' : '') + '" data-a="cp" data-id="' + esc(id) + '" data-v="' + v + '">' + txt + '</button>';
  const rnd = (on, k) => cours ? '<button class="rd sm dis" data-a="gris" aria-label="À cocher à partir de janvier"></button>' : '<button class="rd sm' + (on ? ' on' : '') + '" data-a="chk" data-k="' + esc(k) + '" aria-label="Vérifié">' + (on ? '<svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>' : '') + '</button>';
  const mL = L => '<div style="margin-top:6px">' + L.map(m => '<a class="tx-m" data-a="openAct" data-id="' + esc(m.a.id) + '"><span>' + esc(m.emp) + ' · ' + datesPhrase(dayList(m.a), ymOf(m.a.start), true, true) + '</span><b>Remplir ›</b></a>').join('') + '</div>';
  const gris = (v, inc) => '<span class="tx-g">' + (inc && !v ? '—' : fE(v)) + '</span>', sai = k => '<button class="btn s tx-sai" data-a="offi" data-k="' + esc(k) + '">Saisir</button>'; // montant incomplet : du texte, ni bouton ni copie
  const attN = (k, inc) => '<span class="tx-n">' + (inc ? 'à recopier de ton attestation fiscale' : 'recopié de ton attestation fiscale · <a class="lnk" data-a="offi" data-k="' + esc(k) + '">Modifier ›</a>') + '</span>';
  let b = '';
  if (nM) {
    b += '<div class="tx-w" role="status">' + TX_PAN + '<div class="sp"><b>Infos incomplètes</b> : il manque ' + plural(nM, 'bulletin') + '. Les montants en gris sont incomplets : ne les déclare pas.' + (miss.length ? ' <a data-a="miss" class="lnk" style="margin:0;display:inline;white-space:nowrap">' + (showMiss ? 'Masquer ‹' : 'Voir ›') + '</a>' : '');
    if (showMiss && miss.length) b += mL(miss);
    b += '</div></div>';
  }
  if (cours) b += '<div class="sub tx-c"><b>Année en cours</b> : tes revenus au ' + fD(DS(TODAY)) + ', à déclarer au printemps ' + (+yr + 1) + '.</div>';
  const AE = taxAE(yr, true);
  if (!rows.length) b += '<div class="card sub">Aucun salaire payé en ' + yr + (cours ? ' pour le moment' : '') + '.</div>';
  else {
    b += '<div class="card tx-t"><div class="tx-r tx-h"><span></span>' + taxTete + '<span>Net imposable</span></div>';
    for (const r of rows) {
      const m = r.abs.length, ok = r.nb - m;
      b += '<div class="tx-r">' + (r.inc ? '<span></span>' : rnd(!!chk[r.k], r.k)) + taxEmpH(r, '', m ? TX_PAN : '', m ? '<span class="tx-n">' + ok + ' bulletin' + (ok > 1 ? 's' : '') + ' sur ' + r.nb + ' · <a class="lnk" data-a="missE" data-k="' + esc(r.k) + '">' + (ouvert === r.k ? 'Masquer ‹' : r.k === 'cs' ? 'Compléter ›' : 'Ajouter ›') + '</a></span>' : r.att ? attN(r.k, r.inc) : '')
        + (r.att && r.inc ? sai(r.k) : r.inc ? gris(ok ? r.v : 0, 1) : cv(r.k, amt(r.v), fE(r.v))) + (ouvert === r.k && m > 1 ? '<div class="tx-l">' + mL(mE(r).map(a => ({a, emp: r.emp}))) + '</div>' : '') + '</div>';
    }
    b += '<div class="tx-r tx-tot"><span></span><span>' + (pv ? 'Total provisoire' : 'Total') + ' · case 1AJ' + (pv ? '<span class="tx-n">incomplet, à ne pas déclarer</span>' : '') + '</span>' + (pv ? gris(tot, 1) : cv('tot', amt(tot), fE(tot))) + '</div></div>';
  }
  // #212 heures sup. défiscalisées et heures de dépassement, par employeur
  const HS = taxHS(yr);
  if (HS.hs.length || HS.dp.length) {
    if (HS.hs.length) {
      b += '<div class="card tx-t"><div class="tx-r tx-h"><span></span><span>Heures sup. défiscalisées</span><span>Net exonéré</span></div>';
      for (const r of HS.hs) b += '<div class="tx-r">' + rnd(!!chk['hs:' + r.k], 'hs:' + r.k) + taxEmpH(r) + cv('hs:' + r.k, amt(r.hs), fE(r.hs)) + '</div>';
      b += '<div class="tx-r tx-tot"><span></span><span>Total · case 1GH</span>' + cv('hs', amt(HS.tHs), fE(HS.tHs)) + '</div>';
      b += HS.tHs > HS_PLAF ? '<div class="tx-w" style="margin:6px 0 4px"><span class="ic-w">⚠</span><div class="sp"><b>Plus de ' + fE(HS_PLAF) + '</b> : les heures sup. ne sont exonérées que jusqu\'à ' + fE(HS_PLAF) + ' par an, la part au-dessus est imposable. Vérifie la case 1GH de ta déclaration pré-remplie.</div></div>'
        : '<div class="sub" style="margin:2px 0 4px">Montants saisis dans tes bulletins. Exonérés d\'impôt jusqu\'à ' + fE(HS_PLAF) + ' par an.</div>';
      b += '</div>';
    }
    if (HS.dp.length) {
      b += '<div class="card tx-t"><div class="tx-r tx-h"><span></span><span>Heures de dépassement non défiscalisées</span><span>Brut</span></div>';
      for (const r of HS.dp) b += '<div class="tx-r"><span></span>' + taxEmpH(r) + cv('dp:' + r.k, amt(r.dp), fE(r.dp)) + '</div>';
      if (HS.dp.length > 1) b += '<div class="tx-r tx-tot"><span></span><span>Total</span>' + cv('dp', amt(HS.tDp), fE(HS.tDp)) + '</div>';
      b += '<div class="sub" style="margin:2px 0 4px">Montants bruts saisis dans tes bulletins, pour information.</div></div>';
    }
  }
  // allocations chômage : le montant imposable de l'attestation fiscale, recopié
  const ARE = taxAre(yr);
  if (ARE.on) b += '<div class="card tx-t"><div class="tx-r tx-h"><span></span><span>Allocations France Travail</span><span>Montant</span></div>'
    + '<div class="tx-r">' + (ARE.inc ? '<span></span>' : rnd(!!chk.are, 'are')) + '<span class="tx-e2"><span class="tx-e">Chômage · case 1AP</span>' + attN('are', ARE.inc) + '</span>' + (ARE.inc ? sai('are') : cv('are', amt(ARE.v), fE(ARE.v))) + '</div>'
    + '<div class="sub" style="margin:2px 0 4px">Tes avis de paiement n\'indiquent pas le net imposable : 507 ne le calcule pas.</div></div>';
  // #129 auto-entrepreneur : chiffre d'affaires encaissé, par nature, à reporter sur la déclaration complémentaire
  if (AE.rows.length) {
    b += '<div class="card tx-t"><div class="tx-r tx-h"><span></span><span>Auto-entrepreneur</span><span>Chiffre d\'affaires</span></div>';
    for (const r of AE.rows) b += '<div class="tx-r">' + rnd(!!chk[r.k], r.k) + '<span class="tx-e ca">' + r.lbl + '<b>case ' + r.box + '</b></span>' + cv(r.k, amt(r.ca), fE(r.ca)) + '</div>';
    b += '<div class="sub" style="margin:2px 0 4px">Montant facturé encaissé en ' + yr + ', avant abattement : les impôts appliquent eux-mêmes l\'abattement (' + AE.rows.map(r => Math.round(AE_AB[r.nat] * 100) + ' %').join(', ') + '). ' + (AE.vl ? 'Avec le versement libératoire, l\'impôt est déjà payé avec tes cotisations : ce montant sert seulement à calculer le taux de tes autres revenus.' : 'Avec le versement libératoire, les cases sont 5TA, 5TB et 5TE.') + '</div>';
    b += '</div>';
  }
  if (rows.length) {
    const all = rows.length + (ARE.on ? 1 : 0) + AE.rows.length + HS.hs.length, nc = rows.filter(r => !r.inc && chk[r.k]).length + (ARE.on && !ARE.inc && chk.are ? 1 : 0) + AE.rows.filter(r => chk[r.k]).length + HS.hs.filter(r => chk['hs:' + r.k]).length;
    b += '<div class="sub" style="margin:0 4px 12px">' + (cours ? 'Touche un montant pour le copier. Les ronds se cochent à partir de janvier, une fois l\'année finie.' : nc + ' sur ' + all + ' vérifié' + (all > 1 ? 's' : '') + ' avec la déclaration pré-remplie · touche un montant pour le copier') + '</div>';
  }
  return sheet({title: 'Impôts sur les revenus de ' + yr + ' <button class="qbtn" data-a="help" data-k="taxp" aria-label="Explications">?</button>', sub: 'salaires et allocations perçus en ' + yr, back: true, body: b, foot: rows.length || ARE.on || AE.rows.length ? (rows.length || ARE.mois.length ? '<button class="swl txdet" data-a="taxDet" role="switch" aria-checked="' + taxDet() + '"><span class="sw' + (taxDet() ? ' on' : '') + '"><i></i></span>Ajouter le détail des bulletins au PDF</button>' : '') + '<button class="btn p" data-a="taxPdf">Télécharger le PDF</button>' : ''});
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
    if (n === 'pdfImp') return pdfPick({ym, titre: 'Importer le justificatif France Travail'});
  }, input: () => {}};
  openLayer(L);
}
