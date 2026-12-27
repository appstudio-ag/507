'use strict'; // 507 · Écran Revenus : colonnes, tableaux, carrousel, récapitulatif imprimable (voir CARTE.md)
// ===================================================================
// REVENUS
// ===================================================================
// #207 ordre et libellés des colonnes ; franchises regroupées ; #208 colonne « Autres revenus »
// colonnes du tableau, indépendantes du choix avant / après impôt du résumé ; congés spectacles inclus dans les salaires
// [clé, libellé, sous-titre de l'en-tête, groupe]
const REV_COLS = [['h','Heures','','act'],['hr','Heures retenues','','act'],['jours','Travail j','','act'],['areJ','ARE j','','act'],['fr','Franchises','','act'],
  ['brut','Salaire brut','','av'],['nav','Salaire net','avant impôt','av'],['netimp','Net imposable','','av'],['aav','ARE nette','avant impôt','av'],['iav','Indemnités','avant impôt','av'],['fbrut','Factures','hors taxe','av'],['autre','Factures nettes','de cotisations','av'],['rav','Revenu net','avant impôt','av'],
  ['nap','Salaire net','après impôt','ap'],['aap','ARE nette','après impôt','ap'],['iap','Indemnités','après impôt','ap'],['fnap','Factures nettes','après impôt','ap'],['rap','Revenu net','après impôt','ap'],
  ['impot','Impôt','prélevé','imp'],['solde','Impôt','non prélevé','imp'],['impE','Impôt estimé','sans bulletin','imp']];
const REV_GRP = [['act','Activité'],['av','Avant impôt'],['ap','Après impôt'],['imp','Impôt']];
const REV_DEF = ['h','hr','brut','nav','nap','aav','rav','solde'];
const REV_ORDER = ['h','hr','jours','areJ','fr','brut','nav','nap','netimp','aav','aap','iav','iap','fbrut','autre','fnap','rav','rap','impot','solde','impE']; // ordre des colonnes dans le tableau : avant et après impôt côte à côte
const revColsSel = () => {
  const c = new Set(S.p.revCols && S.p.revCols.length ? S.p.revCols : REV_DEF); if (c.has('fc') || c.has('fs')) { c.delete('fc'); c.delete('fs'); c.add('fr'); } if (!S.p.revHr && c.has('h')) c.add('hr'); /* nouvelle colonne : affichée une première fois à côté des heures */
  for (const [o, n] of [['net', 'nav'], ['are', 'aav'], ['rev', 'rav']]) if (c.has(o)) { c.delete(o); c.add(n); } c.delete('cs'); // anciennes colonnes (suivaient l'interrupteur) ; congés spect. désormais dans les salaires
  if (!S.p.revAp && c.has('nav')) c.add('nap'); /* salaire net après impôt : affiché une première fois */
  if (!S.p.revFac && (c.has('autre') || S.acts.some(isAE))) { c.add('fbrut'); c.add('autre'); c.add('fnap'); } /* colonnes des factures : affichées une première fois avec les factures nettes */
  if (!S.p.revIj && ijAny()) c.add('iav'); /* V22.45 indemnités (arrêts, congés) : affichées une première fois quand il y en a */
  if (!S.p.revEst) c.add('impE'); /* V23.30 impôt estimé : affiché une première fois */
  return c;
};
const autreOn = () => S.p.revAutre !== 'non';
const FAC_K = ['fbrut', 'autre', 'fnap', 'fht', 'fnet']; // colonnes des factures (auto-entrepreneur) : masquées si les autres revenus sont exclus
const colOn = k => FAC_K.includes(k) ? autreOn() : k === 'iav' || k === 'iap' ? ijAny() : true; // V22.45 indemnités : seulement s'il y en a
// V23.33 mêmes groupes et même ordre que le tableau par mois ; les colonnes propres aux employeurs (parts en %, brut par heure, dépassement, HS) suivent celle dont elles dépendent
const EMP_COLS = [['h','Heures','','act'],['hp','% heures','','act'],['j','Travail j','','act'],
  ['brut','Salaire brut','','av'],['bp','% brut','','av'],['bh','Brut €/h','','av'],['depass','Dépassement','brut','av'],['netai','Salaire net','avant impôt','av'],['netimp','Net imposable','','av'],['hsex','HS défiscalisées','','av'],['fht','Factures','hors taxe','av'],['fnet','Factures nettes','de cotisations','av'], // V22.18 factures à part, hors du salaire
  ['netap','Salaire net','après impôt','ap'],
  ['impot','Impôt','prélevé','imp'],['solde','Impôt','non prélevé','imp'],['impE','Impôt estimé','sans bulletin','imp']];
const EMP_ORDER = ['h','hp','j','brut','bp','bh','depass','netai','netap','netimp','hsex','fht','fnet','impot','solde','impE']; // dans le tableau : avant et après impôt côte à côte, comme REV_ORDER
const EMP_DEF = ['h','brut','netimp'];
// V22.46 (#20) montants du résumé : après impôt au départ, comme l'accueil (l'ancien réglage revAI, « avant » pour tous sans l'avoir choisi, n'est plus lu)
const revApres = () => S.p.revImp !== 'avant';
const impMot = () => revApres() ? 'après impôt' : 'avant impôt'; // écrit à côté de chaque revenu
// V23.30 reel : pour les tableaux, seulement ce qui est saisi (bulletins, ARE reçue, indemnités reçues) ; le résumé et le graphique gardent les estimations
function revRow(ym, sim, ms, reel) {
  let m = ms[ym] || {}, s = sim[ym] || {}, c = csMonth(ym), q = ijMois(ym); const t = persoRate(ym), after = revApres();
  if (reel) { m = {...m, ...m.reel}; c = csMonthReel(ym); q = ijReel(q); if (!s.areReal) s = {...s, are: 0, areNetImp: 0, arePas: 0}; }
  const aNI = s.areNetImp || 0, aPas = s.arePas || 0, tp = s.tpMoi || 0; // #118 ARE : net imposable et impôt prélevé par France Travail ; V22.43 tp : trop-perçu que tu as remboursé ce mois-là, retiré de l'ARE
  const netimp = (m.netimp || 0) + c.ni + aNI + q.ni - (s.tpNI || 0), impot = (m.impot || 0) + aPas + c.pas + q.pas; // #151 impôt prélevé sur les congés spectacles
  const sNI = (m.netimp || 0) - (m.autreNI || 0); // net imposable des seuls salaires (sans l'auto-entreprise)
  // V22.41 taux inconnu ce mois-là : l'impôt compté est celui vraiment retenu (ou estimé au taux neutre), sans solde
  const tk = tauxConnu(ym), sImp = tk ? sNI * t : (m.impot || 0) - (m.aeAc || 0), aImp = tk ? aNI * t : aPas;
  const sal = after ? (m.net || 0) - sImp : (m.net || 0);
  const cs = after ? c.ap : c.net; // #151 net après impôt saisi (ou virement reçu), sinon estimé
  const areAv = (s.are || 0) - tp, areAp = (s.areReal ? (s.areRecv || 0) : (s.are || 0) - aImp) - tp, are = after ? areAp : areAv; // #161 ARE reçue = montant réel
  const salTD = after ? (m.netToDate || 0) * (1 - (m.net ? sImp / m.net : 0)) : (m.netToDate || 0);
  // auto-entrepreneur : après cotisations URSSAF ; après impôt = moins l'impôt estimé à ton taux sur le revenu imposable (après abattement)
  const autreAv = autreOn() ? (m.autre || 0) : 0, autreAp = autreOn() ? (m.autre || 0) - (m.autreNI || 0) * t - (m.autreVL || 0) : 0, autre = after ? autreAp : autreAv;
  // V22.45 indemnités d'un arrêt ou d'un congé : versements reçus (montant réel), plus la part estimée, à ton taux s'il est connu
  const ijAv = q.net, ijAp = q.ap + q.estPas - (tk ? q.estNI * t : q.estPas), ij = after ? ijAp : ijAv;
  const salAv = (m.net || 0) + c.net, salAp = (m.net || 0) - sImp + c.ap;
  // V23.36 tableaux : net imposable et impôt comptés à la date du paiement, comme la carte Impôt ; factures et acomptes en plus
  let tx = null; if (reel) { const L = Object.values(impTabMois(ym)), X = k => L.reduce((s, e) => s + (e[k] || 0), 0), aeN = m.autreNI || 0, aeP = m.aeAc || 0; tx = {netimp: X('ni') + aeN, impot: X('pr') + aeP, impE: X('impE'), solde: tk ? X('solde') + aeN * t - aeP : null}; }
  const tab = {nav: salAv, nap: salAp, aav: areAv, aap: areAp, iav: ijAv, iap: ijAp, rav: salAv + areAv + autreAv + ijAv, rap: salAp + areAp + autreAp + ijAp, autre: autreAv, fbrut: autreOn() ? (m.autreCA || 0) : 0, fnap: autreAp};
  return {...tab, ym, h: m.heures || 0, hr: m.hret || 0, brut: (m.brut || 0) + c.brut, net: sal, netimp, cs, areJ: s.jours || 0, are, tp: s.tp || 0, tpMoi: tp, autreS: autre, ij, ijE: q.est > 0, rev: sal + cs + are + autre + ij, solde: tk ? t * netimp - impot : null, impot, impE: m.impE || 0, jours: m.jours || 0, fc: s.fc || 0, fs: s.fs || 0, fr: (s.fc || 0) + (s.fs || 0) + (s.fw || 0) + (s.fsp || 0), cap: !!s.cap, salTD, hTD: m.hToDate || 0, brutTD: m.brutToDate || 0, fut: ym > CURYM, cur: ym === CURYM, ...tx};
}
// années proposées : de la première à la dernière année qui contient des données
function dataYears(ms, sim) {
  const ys = new Set();
  for (const [k, m] of Object.entries(ms)) if (m.brut || m.heures || m.net || m.autre) ys.add(+k.slice(0,4));
  for (const [k, x] of Object.entries(sim)) if (x.are) ys.add(+k.slice(0,4));
  for (const c of csList()) ys.add(+String(c.dp).slice(0,4));
  for (const [k, q] of Object.entries(calc().ij)) if (q.net) ys.add(+k.slice(0,4));
  if (!ys.size) ys.add(+CURYM.slice(0,4));
  return [...ys].sort((a, b) => a - b);
}
const sumRows = (rows, k) => rows.reduce((s, r) => s + (r[k] || 0), 0);
function axisStep(mx) { for (const s of [500, 1000, 2000, 5000, 10000, 20000, 50000]) if (mx / s <= 4) return s; return 100000; }

PAGES.revenus = function () {
  const {sim, ms, info} = calc();
  const view = S.p.revView === 'a' ? 'a' : 'm', tab = S.p.revTab === 'imp' ? 'imp' : 'rev';
  // #156 option E : titre, onglets Revenus / Impôts, puis réglages de l'onglet
  let o = '<div class="revh"><div class="row" style="margin:4px 0 12px"><h1 class="pt sp" style="margin:0">Revenus</h1>' + pageInfo(tab === 'imp' ? 'impots' : 'revenus') + '</div>';
  o += '<div style="margin-bottom:12px">' + segH('revTab', [['rev', 'Revenus'], ['imp', 'Impôts']], tab, 'data-a="pset"') + '</div>';
  const years = dataYears(ms, sim);
  if (tab === 'imp') { const ym = U.impYm || ymAdd(CURYM, -1), P = impPage(+ym.slice(0, 4), sim, ym); return o + '</div>' + P.year + '<div id="imph" style="position:relative;margin:4px 0 12px">' + monthHdr('imp', ym) + (U.mpick === 'imp' ? pickerH(ym) : '') + '</div><div id="impw" data-anim>' + P.month + '</div>'; } // #165/#167 carte de l'année fixe, mois en dessous, seul le mois glisse
  let sel;
  if (view === 'm') { const cur = revCur(years, info); sel = selPill('revYear', (info.R0 ? [['droit', 'Période du droit']] : []).concat(years.slice().reverse().map(y => [String(y), 'Année ' + y])), cur); }
  else sel = selPill('revYears', [['toutes', 'Toutes les années'], ['10', '10 dernières années'], ['5', '5 dernières années']], S.p.revYears || 'toutes');
  o += '<div class="row" style="gap:8px;margin-bottom:10px">' + sel + '<span class="sp"></span><div class="seg segsm">' + [['m', 'Mois'], ['a', 'Années']].map(([v, l]) => '<button data-a="pset" data-k="revView" data-v="' + v + '" class="' + (view === v ? 'on' : '') + '">' + l + '</button>').join('') + '</div></div>';
  // #208 filtre des autres revenus (auto-entrepreneur), seulement s'il y en a
  if (S.acts.some(isAE)) o += '<button class="swl" data-a="pset" data-k="revAutre" data-v="' + (autreOn() ? 'non' : 'oui') + '" role="switch" aria-checked="' + autreOn() + '"><span class="sw' + (autreOn() ? ' on' : '') + '"><i></i></span>Inclure les autres revenus (auto-entrepreneur)</button>';
  o += '</div>';
  // #142 récapitulatif annuel (PDF / tableur) en bas de la page
  const ry = view === 'm' ? (/^\d{4}$/.test(revCur(years, info)) ? revCur(years, info) : CURYM.slice(0, 4)) : CURYM.slice(0, 4);
  const rc = '<div class="card"><div class="ct"><span>Récapitulatif ' + ry + '</span><span class="pill acc">PDF · tableur</span></div><div class="sub" style="margin:-6px 0 10px">Tes tableaux par mois et par employeur, avec toutes leurs colonnes, pour un comptable, une banque ou un dossier de logement.</div><button class="swl" style="margin:0 0 14px" data-a="pset" data-k="recapCt" data-v="' + (recapCt() ? 'non' : 'oui') + '" role="switch" aria-checked="' + recapCt() + '"><span class="sw' + (recapCt() ? ' on' : '') + '"><i></i></span>Ajouter le détail des contrats au PDF</button><div class="g2" style="grid-template-columns:1.3fr 1fr"><button class="btn s p" style="padding:0 6px" data-a="recap" data-y="' + ry + '" data-f="pdf">Télécharger le PDF</button><button class="btn s" data-a="recap" data-y="' + ry + '" data-f="csv">Tableur (CSV)</button></div></div>';
  return o + revCarH(view === 'm' ? revMonths(sim, ms, info, years) : revYearsH(sim, ms, years)) + rc;
};
// carrousel : résumé (graphique), tableau des revenus, tableau par employeur ; l'année et Mois / Années restent au-dessus, hors du carrousel
// les deux tableaux sont des revenus : l'un classé par période (mois ou année, selon Mois / Années), l'autre par employeur
const revSlL = () => ['Résumé', S.p.revView === 'a' ? 'Par année' : 'Par mois', 'Par employeur'];
function revCarH(T) {
  const i = U.revSl || 0, REV_SL = revSlL();
  return '<div class="rcw"><div class="rtabs" role="tablist" aria-label="Pages des revenus">' + REV_SL.map((l, k) => '<button role="tab" data-a="revSl" data-i="' + k + '" aria-selected="' + (k === i) + '" class="' + (k === i ? 'on' : '') + '">' + l + '</button>').join('') + '<i class="ind" style="transform:translateX(' + i * 100 + '%)"></i></div>'
    + '<div class="rcar" id="rcar">' + T.map((t, k) => '<div class="rsl" role="tabpanel" aria-label="' + REV_SL[k] + '">' + t + '</div>').join('') + '</div></div>';
}
// la page suit le doigt (défilement natif) : l'onglet et la hauteur suivent ; une fois la page posée, on remonte au début si on était plus bas
function revCarInit() {
  const c = $('#rcar'); if (!c) return;
  const P = [...c.children], tabs = [...document.querySelectorAll('.rtabs button')], ind = document.querySelector('.rtabs .ind'), W = () => c.clientWidth || 1;
  const paint = p => {
    p = Math.max(0, Math.min(P.length - 1, p)); const i = Math.floor(p), j = Math.min(P.length - 1, i + 1), f = p - i, a = P[i].offsetHeight, b = P[j].offsetHeight;
    c.style.height = Math.round(a + (b - a) * f) + 'px'; ind.style.transform = 'translateX(' + p * 100 + '%)';
    const k = Math.round(p); tabs.forEach((t, n) => { t.classList.toggle('on', n === k); t.setAttribute('aria-selected', String(n === k)); });
  };
  c.scrollLeft = (U.revSl || 0) * W(); paint(U.revSl || 0);
  let tm;
  c.addEventListener('scroll', () => {
    paint(c.scrollLeft / W()); clearTimeout(tm);
    tm = setTimeout(() => { const k = Math.round(c.scrollLeft / W()); if (k === (U.revSl || 0)) return; U.revSl = k; const t = document.querySelector('.rtabs'), r = t && t.getBoundingClientRect(); if (r && r.top < 0) window.scrollBy({top: r.top - 8, behavior: calmMotion() ? 'auto' : 'smooth'}); }, 120);
  }, {passive: true});
  if (window.ResizeObserver) { const ro = new ResizeObserver(() => { if (!c.isConnected) return ro.disconnect(); paint(c.scrollLeft / W()); }); P.forEach(x => ro.observe(x)); ro.observe(c); }
}
// données du récapitulatif : 12 mois (avant impôt) + liste des contrats de l'année
function recapData(y) {
  const {sim, ms} = calc(), keep = S.p.revImp; S.p.revImp = 'avant';
  const rows = Array.from({length: 12}, (_, k) => revRow(y + '-' + String(k + 1).padStart(2, '0'), sim, ms));
  S.p.revImp = keep;
  const acts = S.acts.filter(a => a.type === 'emploi' && a.start && a.start.slice(0, 4) === String(y)).sort((a, b) => a.start < b.start ? -1 : 1);
  // V24.5 ~ : ce qui est estimé dans le mois (bulletin ou allocation pas encore saisis) ; hf : heures des factures (chiffre d'affaires converti), à part des heures travaillées
  for (const r of rows) {
    const m = ms[r.ym] || {}, s = sim[r.ym] || {}, R = m.reel || {}, c = csMonth(r.ym), cr = csMonthReel(r.ym), d = (a, b) => Math.abs((a || 0) - (b || 0)) > .005, are = s.are > .005 && !s.areReal;
    r.hf = S.acts.reduce((t, a) => t + (isAE(a) && a.start && aeYm(a) === r.ym ? heuresCumul(a) : 0), 0); r.hs = r2(r.h - r.hf);
    r.e = {are, ij: r.ijE, brut: d(m.brut, R.brut), net: d(m.net, R.net), netimp: d(m.netimp, R.netimp) || d(c.ni, cr.ni) || are || r.ijE, impot: d(m.impot, R.impot) || d(c.pas, cr.pas) || are || r.ijE};
    r.e.rev = r.e.net || r.e.are || r.e.ij;
  }
  const E = {}; for (const r of rows) for (const k of Object.keys(r.e)) if (r.e[k]) E[k] = true;
  return {rows, acts, E};
}
function recapExport(y, f) {
  if (f !== 'csv') return recapPdfExport(y);
  const {rows, acts, E} = recapData(y), ij = rows.some(r => r.ij), fac = rows.some(r => r.autreS || r.hf), T = k => r2(sumRows(rows, k)), n2 = v => (Math.round((v || 0) * 100) / 100).toFixed(2).replace('.', ',');
  const catL = a => a.cat === 'artiste' ? 'Artiste' : a.cat === 'rg' ? 'Régime général' : a.cat === 'ae' ? 'Auto-entrepreneur' : 'Technicien';
  const aEst = a => { const N = nets(a); return {b: !N.ae && !brutReel(a) && N.brut > 0, n: !N.ae && !has(a.netpaye) && N.netpaye > 0}; }; // contrat : brut et net estimés
  // tableur : les montants restent des nombres, une colonne dit lesquels sont estimés
  const eL = [['brut', 'brut'], ['net', 'net'], ['netimp', 'net imposable'], ['impot', 'impôt'], ['are', 'ARE'], ['ij', 'indemnités']], eT = e => eL.filter(([k]) => e[k]).map(([, l]) => l).join(', ');
  const q = v => { const t = String(v == null ? '' : v); return /[;"\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
  const L = [['507 · Récapitulatif ' + y], [], ['Mois', 'Heures', ...(fac ? ['Heures des factures (converties)'] : []), 'Brut', 'Net salaires avant impôt', 'Congés Spectacles avant impôt', ...(fac ? ['Factures nettes de cotisations'] : []), 'Net imposable', 'Impôt prélevé ou estimé', 'Jours ARE', 'ARE nette avant impôt', ...(ij ? ['Indemnités (arrêts et congés) avant impôt'] : []), 'Revenu net avant impôt', 'Montants estimés']];
  for (const r of rows) L.push([monthCap(r.ym), n2(r.hs), ...(fac ? [n2(r.hf)] : []), n2(r.brut), n2(r.net), n2(r.cs), ...(fac ? [n2(r.autreS)] : []), n2(r.netimp), n2(r.impot), Math.round(r.areJ), n2(r.are), ...(ij ? [n2(r.ij)] : []), n2(r.rev), eT(r.e)]);
  L.push(['Total', n2(T('hs')), ...(fac ? [n2(T('hf'))] : []), n2(T('brut')), n2(T('net')), n2(T('cs')), ...(fac ? [n2(T('autreS'))] : []), n2(T('netimp')), n2(T('impot')), Math.round(T('areJ')), n2(T('are')), ...(ij ? [n2(T('ij'))] : []), n2(T('rev')), eT(E)]);
  L.push([], ['Contrats'], ['Du', 'Au', 'Jours', 'Employeur', 'Production', 'Statut', 'Heures', 'Brut', 'Net payé', 'Montants estimés']);
  for (const a of acts) { const N = nets(a); L.push([fD(a.start), fD(a.end || a.start), dayList(a).length, a.emp || '', a.prod || '', catL(a), isAE(a) ? '' : n2(heuresCumul(a)), n2(N.brut), n2(N.netpaye), [aEst(a).b ? 'brut' : '', aEst(a).n ? 'net payé' : ''].filter(Boolean).join(', ')]); }
  return saveFile('507-recapitulatif-' + y + '.csv', '\ufeff' + L.map(r => r.map(q).join(';')).join('\r\n'), 'text/csv');
}
const recapCt = () => S.p.recapCt === 'oui'; // détail des contrats dans le PDF : au choix, absent au départ
// détail des contrats du PDF. Net imposable et impôt : bulletins saisis seulement et à l'année du paiement, comme impTab, donc les mêmes totaux que les tableaux ;
// un contrat d'une autre année payé en y a sa ligne grise, avec ces seuls montants
function recapContrats(y) {
  y = String(y); const an = a => a.start.slice(0, 4), fisc = a => isAE(a) ? aeYm(a).slice(0, 4) : payYear(a), m2 = v => v == null ? '—' : fE(v, 2);
  const L = S.acts.filter(a => a.type === 'emploi' && a.start && (!isAE(a) || autreOn())).map(a => {
    const N = nets(a), z = isPaidElsewhere(a), ii = D(a.start) <= TODAY ? impInfo(a) : null, d = {a, N, z, ici: an(a) === y, ni: null, pr: null, so: null};
    if (fisc(a) !== y) return d;
    if (isAE(a)) { if (!N.vlOn) { d.ni = N.netimp; if (tauxConnu(aeYm(a))) d.so = N.netimp * persoRate(aeYm(a)); } } // comme empsData
    else if (ii) { const ym = impMois(a); d.ni = ii.ni; d.pr = ii.prel ? ii.amt : 0; if (tauxConnu(ym)) d.so = ii.ni * persoRate(ym) - d.pr; }
    return d;
  }).filter(d => d.ici || d.ni != null).sort((p, q) => p.a.start < q.a.start ? -1 : p.a.start > q.a.start ? 1 : 0);
  const T = {h: 0, b: 0, n: 0, ni: 0, pr: 0, so: null}; let eb = false, en = false, tard = false;
  const rows = L.map(({a, N, z, ici, ni, pr, so}) => {
    const eB = !N.ae && !brutReel(a) && N.brut > 0, eN = !N.ae && !has(a.netpaye) && N.netpaye > 0, h = isAE(a) ? null : heuresCumul(a);
    if (ici) { T.h += h || 0; if (!z) { T.b += N.brut; T.n += N.netpaye; eb = eb || eB; en = en || eN; } if (fisc(a) > y && bulSaisi(a)) tard = true; }
    T.ni += ni || 0; T.pr += pr || 0; if (so != null) T.so = (T.so || 0) + so;
    const c = [datesPhrase(dayList(a), ymOf(a.start), false, true) + (ici ? '' : ' ' + an(a)), (a.emp || '—') + (has(a.prod) ? ' · ' + a.prod : '') + (a.cat === 'ae' ? ' (Auto-entrepreneur)' : a.cat === 'rg' ? ' (Régime général)' : ''),
      ici ? h == null ? '—' : fN(h) : '', ici ? z ? '—' : (eB ? '~' : '') + fE(N.brut, 2) : '', m2(ni), m2(pr), m2(so), ici ? z ? '—' : (eN ? '~' : '') + fE(N.netpaye, 2) : ''];
    return ici ? c : {sous: 1, c};
  });
  return {titre: 'Détail des contrats · année fiscale ' + y, cols: [{t: 'Dates', g: 1, max: 160}, {t: 'Employeur', g: 1, libre: 1}, ...['Heures', 'Brut', 'Net imposable', 'Impôt prélevé', 'Impôt non prélevé', 'Net payé'].map(t => ({t}))], rows,
    total: ['Total', '', fN(T.h), (eb ? '~' : '') + fE(T.b, 2), m2(T.ni), m2(T.pr), m2(T.so), (en ? '~' : '') + fE(T.n, 2)],
    note: 'Net imposable et impôt : bulletins saisis, année fiscale ' + y + ' (date du paiement) ; « — » : bulletin pas encore saisi, commun à plusieurs contrats, ou taux inconnu.' + (eb || en ? ' « ~ » : montant estimé.' : '') + (L.some(d => !d.ici) ? ' En gris : travaillé une autre année, payé en ' + y + ', donc compté dans l\'année fiscale ' + y + '.' : '') + (tard ? ' Un contrat payé en ' + (+y + 1) + ' compte dans l\'année fiscale ' + (+y + 1) + '.' : '')};
}
// PDF : les deux tableaux de l'écran (montants saisis seulement) avec toutes leurs colonnes, quel que soit le choix du bouton « Colonnes »
function recapPdfExport(y) {
  const {sim, ms} = calc(), months = Array.from({length: 12}, (_, k) => y + '-' + String(k + 1).padStart(2, '0')), rows = months.map(m => revRow(m, sim, ms, true)), M = empsData(months);
  const fac = autreOn() && S.acts.some(isAE), ok = k => colOn(k) && (fac || !FAC_K.includes(k)), T = k => k === 'solde' && !rows.some(r => r.solde != null) ? null : sumRows(rows, k);
  const cel = (k, v, fmt) => { const t = v == null ? '—' : fmt(k, v); return v != null && k !== 'solde' && /^-?0(,0+)?$/.test(t) ? '–' : t; }, fm = (k, v) => fN(v); // mêmes écritures que cellH
  const cols = (C, O, t) => [{t, g: 1}, ...O.map(k => { const c = C.find(x => x[0] === k); return {t: c[1] + (c[2] ? ' ' + c[2] : ''), ap: AP_K.has(k)}; })], rk = REV_ORDER.filter(ok), ek = EMP_ORDER.filter(ok), dc = impDecal(y);
  const dcR = n => Object.entries(dc[n] || {}).filter(([, x]) => ek.some(k => k in x && Math.abs(x[k]) >= .5)).map(([a, x]) => ({sous: 1, c: ['dont ' + a, ...ek.map(k => k in x ? Math.abs(x[k]) >= .5 ? fN(x[k]) : '–' : '')]}));
  const eR = M.list.flatMap(([n, e]) => [[n, ...ek.map(k => cel(k, e[k], empFmt))], ...dcR(n)]), ann = eR.some(r => r.sous);
  const acts = S.acts.filter(a => a.type === 'emploi' && a.start && a.start.slice(0, 4) === String(y)).sort((a, b) => a.start < b.start ? -1 : 1), si = (c, v) => c ? [v] : [];
  const tables = [
    {titre: 'Revenus par mois', cols: cols(REV_COLS, rk, 'Mois'), rows: rows.map(r => [monthCap(r.ym), ...rk.map(k => cel(k, r[k], fm))]), total: ['Total', ...rk.map(k => cel(k, T(k), fm))],
      note: 'Congés spectacles inclus dans les salaires. Net imposable et impôt : comptés à la date du paiement.'},
    ...si(M.list.length, {titre: 'Revenus par employeur', cols: cols(EMP_COLS, ek, 'Employeur'), rows: eR, total: ['Total', ...ek.map(k => cel(k, M.tot[k], empFmt))],
      note: 'Les contrats sans bulletin gardent leurs heures et leurs jours.' + (ann ? ' « dont » : travaillé une autre année, payé en ' + y + ', déjà compté au-dessus.' : '')})];
  if (recapCt()) { const t = recapContrats(y); if (t.rows.length) tables.push(t); }
  const R = {titre: '507 · Récapitulatif ' + y, pied: 'Document indicatif établi avec l\'appli 507, non lié à France Travail.', tables,
    sous: (has(S.p.prenom) ? S.p.prenom.trim() + ' · ' : '') + 'édité le ' + fD(DS(TODAY)) + ' · montants en euros, saisis seulement (bulletins, allocation reçue)',
    tuiles: [['Revenu net avant impôt', fE(T('rav'))], ['Revenu net après impôt', fE(T('rap'))], ['Salaires nets avant impôt', fE(T('nav'))], ['ARE nette avant impôt', fE(T('aav'))], ...si(T('iav'), ['Indemnités avant impôt', fE(T('iav'))]), ...si(fac, ['Factures nettes', fE(T('autre'))]), ['Heures', fN(T('h')) + ' h'], ['Contrats', String(acts.length)]]};
  return saveFile('507-recapitulatif-' + y + '.pdf', recapPdf(R), 'application/pdf', true).then(ok => { if (ok && !instState().ios) toast('PDF téléchargé, dans tes téléchargements'); });
}
// #A le choix avant / après impôt est dans la carte : il ne pilote que le résumé et le graphique
function revSumHdr() {
  const ap = revApres(), t = persoRate(CURYM);
  let o = '<div class="row" style="margin-bottom:10px;gap:8px"><b class="sp" style="font-size:15px;line-height:1.2">Résumé et graphique</b><div class="seg segsm">' + [['avant', 'Avant impôt'], ['apres', 'Après impôt']].map(([v, l]) => '<button data-a="pset" data-k="revImp" data-v="' + v + '" class="' + (ap === (v === 'apres') ? 'on' : '') + '">' + l + '</button>').join('') + '</div></div>';
  if (ap) o += '<div class="sub" style="margin:-4px 0 10px">' + (tauxConnu(CURYM) ? 'Impôt compté à ton taux de chaque mois (' + fN(t * 100, 1) + ' % ce mois-ci). L\'accueil compte l\'impôt vraiment prélevé.' : 'Aucun taux saisi (Admin › Taux d\'impôt) : l\'impôt compté est celui vraiment prélevé.') + '</div>';
  return o;
}
function revCur(years, info) { const c = S.p.revYear || CURYM.slice(0,4); if (c === 'droit' && info.R0) return 'droit'; return years.includes(+c) ? String(c) : String(years.includes(+CURYM.slice(0,4)) ? CURYM.slice(0,4) : years[years.length - 1]); }
function revMonths(sim, ms, info, years) {
  const cur = revCur(years, info);
  let months;
  if (cur === 'droit' && info.R0) { const lo = ymOf(info.R0.debut), hi = ymOf(DS(info.ann || D(addYear(info.R0.debut)))); months = []; for (let m = lo; m <= hi; m = ymAdd(m, 1)) months.push(m); }
  else months = Array.from({length:12}, (_, k) => cur + '-' + String(k + 1).padStart(2, '0'));
  const rows = months.map(m => revRow(m, sim, ms));
  const T = k => sumRows(rows, k);
  const prevRows = months.map(m => revRow(ymAdd(m, -12), sim, ms));
  // comparaison seulement si la période précédente est complète (données dès son premier mois)
  const first = S.acts.filter(a => a.start).reduce((m, a) => a.start < m ? a.start : m, '9999'), prevOk = first.slice(0, 7) <= ymAdd(months[0], -12);
  const pr = sumRows(prevRows, 'rev'), ev = pr && prevOk ? T('rev') / pr - 1 : null;
  let o = '<div class="card">' + revSumHdr() + '<div class="g2">';
  o += '<div class="kf"><b class="n">' + fE(T('rev')) + '</b><span>revenu net ' + impMot() + (ev != null ? ' · ' + (ev >= 0 ? '+' : '−') + fN(Math.abs(ev) * 100) + ' % vs ' + (cur === 'droit' ? 'période précédente' : (+cur - 1)) : '') + '</span></div>';
  o += '<div class="kf"><b class="n">' + fE(T('net') + T('cs')) + '</b><span>salaires nets ' + impMot() + (T('cs') ? ', congés spect. inclus (' + fE(T('cs')) + ')' : '') + ' · ' + fE(T('brut')) + ' bruts</span></div>';
  o += '<div class="kf"><b class="n" style="color:var(--vio-t)">' + fE(T('are')) + '</b><span>allocations nettes ' + impMot() + ' · ' + plural(Math.round(T('areJ')), 'jour') + '</span></div>';
  if (T('ij')) o += '<div class="kf"><b class="n" style="color:var(--c-ij)">' + (rows.some(x => x.ijE) ? '~' : '') + fE(T('ij')) + '</b><span>indemnités (arrêts et congés) ' + impMot() + '</span></div>'; // V22.45
  if (T('autreS') || T('fbrut')) o += '<div class="kf"><b class="n" style="color:var(--c-fac)">' + fE(T('autreS')) + '</b><span>factures nettes de cotisations, ' + impMot() + ' · ' + fE(T('fbrut')) + ' hors taxe</span></div>'; // V22.18 (#20) factures dans le résumé
  { const sd = cur === 'droit' ? T('solde') : impSolde(cur, sim).solde; /* année civile : même reste à payer que l'onglet Impôts */
    o += '<div class="kf"><b class="n" style="color:' + (sd == null ? 'var(--t2)' : sd > 0 ? 'var(--red)' : 'var(--ok)') + '">' + (sd == null ? '—' : fE(sd)) + '</b><span>' + (cur !== 'droit' && avantPas(cur) ? 'pas de prélèvement à la source en ' + cur : sd == null ? 'reste à payer inconnu : taux de ' + cur + ' non saisi (Admin › Taux d\'impôt)' : cur === 'droit' ? 'impôt non prélevé, à prévoir · prélevé ou à prélever ' + fE(T('impot')) : 'reste à payer sur l\'impôt ' + cur + ' (détail dans l\'onglet Impôts)') + '</span></div></div>'; }
  // carte de détail du mois (mois touché, sinon mois en cours)
  const selYm = months.includes(U.revSel) ? U.revSel : (months.includes(CURYM) ? CURYM : months[months.length-1]);
  const r = rows[months.indexOf(selYm)];
  o += '<div class="det"><div class="row"><b class="sp" style="font-size:15px">' + monthCap(selYm) + (selYm.slice(0,4) !== CURYM.slice(0,4) ? ' ' + selYm.slice(0,4) : '') + '</b><span class="sub">' + fN(r.h) + ' h · ' + fE(r.brut) + ' brut</span></div>';
  o += '<div class="sub" style="margin-top:8px">Revenu net du mois ' + impMot() + (r.fut || r.cur ? ' (prévu)' : '') + '</div><div class="n" style="font-size:28px;font-weight:700;line-height:1.15">' + fE(r.rev) + '</div>';
  o += '<hr class="sep" style="margin:10px 0 8px"><div class="small" style="color:var(--t2)">Salaire net <b class="n" style="color:var(--ink)">' + fE(r.net + r.cs) + '</b>' + (r.cs ? ' (dont congés spect. ' + fE(r.cs) + ')' : '') + ' + ARE nette <b class="n" style="color:var(--vio-t)">' + fE(r.are) + '</b>' + (r.ij ? ' + indemnités <b class="n" style="color:var(--c-ij)">' + (r.ijE ? '~' : '') + fE(r.ij) + '</b>' : '') + (r.autreS ? ' + factures <b class="n" style="color:var(--c-fac)">' + fE(r.autreS) + '</b>' : '') + (r.tp ? '<br>Trop-perçu retenu par France Travail, déjà retiré de l\'ARE : ' + fE(r.tp) : '') + (r.tpMoi ? '<br>Trop-perçu remboursé à France Travail, déjà retiré de l\'ARE : ' + fE(r.tpMoi) : '') + '</div></div>';
  // graphique
  const bars = rows.map(x => { if (x.are >= 0) return x; const net = Math.max(0, x.net + x.are); return {...x, net, are: 0, salTD: Math.min(x.salTD, net)}; }); // V22.43 trop-perçu remboursé plus grand que l'ARE du mois : la barre baisse d'autant
  const barT = x => x.net + x.cs + x.are + x.autreS + x.ij, tops = bars.map(barT), mx = Math.max(1, ...tops) * 1.06, st = axisStep(mx / 1.06);
  let ax = ''; for (let v = st; v <= mx; v += st) ax += '<div class="ax" style="bottom:' + (v / mx * 100) + '%"><span>' + (v >= 1000 ? fN(v / 1000) + 'k' : fN(v)) + '</span></div>';
  const hasSel = months.includes(U.revSel);
  o += '<div class="chart"><div style="position:relative;height:190px">' + ax + '<div class="bars">';
  bars.forEach(x => {
    const isSel = x.ym === U.revSel;
    const seg = (v, c) => v > 0 ? '<div style="height:' + (v / (barT(x) || 1) * 100) + '%;background:' + c + '"></div>' : '';
    const tot = barT(x);
    let inner;
    if (x.fut) inner = seg(tot, 'var(--pale2)');
    else if (x.cur) { const rest = Math.max(0, x.net - x.salTD); inner = seg(rest, 'var(--pale2)') + seg(x.autreS, 'var(--c-fac)') + seg(x.ij, IJ_COL) + seg(x.are, 'var(--vio)') + seg(x.cs, CS_COL) + seg(x.salTD, 'var(--acc)'); }
    else inner = seg(x.autreS, 'var(--c-fac)') + seg(x.ij, IJ_COL) + seg(x.are, 'var(--vio)') + seg(x.cs, CS_COL) + seg(x.net, 'var(--acc)');
    o += '<div class="bc' + (isSel ? ' sel' : hasSel ? ' dim' : '') + '" data-a="revBar" data-m="' + x.ym + '" role="button" aria-label="' + monthYear(x.ym) + ' : ' + fE(x.rev) + '"><div class="stk" style="height:' + (tot / mx * 100) + '%">' + inner + '</div>' + '' + '</div>';
  });
  o += '</div></div><div class="xl">' + rows.map(x => '<span class="' + (x.ym === U.revSel ? 'on' : '') + '">' + monthName(x.ym)[0].toUpperCase() + '</span>').join('') + '</div></div>';
  o += '<div class="legend"><span><i style="background:var(--acc)"></i>salaires</span>' + (T('cs') ? '<span><i style="background:' + CS_COL + '"></i>congés spectacles</span>' : '') + '<span><i style="background:var(--vio)"></i>ARE</span>' + (T('ij') ? '<span><i style="background:' + IJ_COL + '"></i>indemnités</span>' : '') + (T('autre') ? '<span><i style="background:var(--c-fac)"></i>factures</span>' : '') + '<span><i style="background:var(--pale2)"></i>reste prévu du mois</span></div><div class="sub" style="margin-top:8px">touche une barre pour le détail, touche-la encore pour l\'effacer</div></div>';
  const vrais = months.map(m => revRow(m, sim, ms, true)), TR = k => sumRows(vrais, k);
  const R = vrais.map(x => ({...x, label: monthCap(x.ym), cls: x.fut ? 'bleu' : monthPayColor(x.ym), act: 'revMonth', key: x.ym})), pt = S.p.paidTo;
  // V22.46 (#18) anciens mois jamais soldés : une seule marque au lieu d'un virement à la fois
  const note = R.some(r => r.cls === 'ambre' && r.ym < CURYM) || (pt && months[0] <= pt) ? '<a class="lnk" style="margin:-2px 0 6px" data-a="paidTo">' + (pt ? 'Payé jusqu\'à ' + monthName(pt) + ' ' + pt.slice(0, 4) + ' · modifier ›' : 'Tout est payé jusqu\'à… ›') + '</a>' : '';
  return [o, revTable('Revenus par mois', R, [], TR, false, note), empsH(months)];
}
function openPaidTo() {
  const first = S.acts.filter(a => a.type === 'emploi' && a.start).reduce((m, a) => payPer(a) < m ? payPer(a) : m, CURYM), M = []; for (let m = ymAdd(CURYM, -1); m >= first; m = ymAdd(m, -1)) M.push(m);
  if (!M.length) return toast('Aucun mois passé');
  const old = S.p.paidTo || '', C = {}; S.p.paidTo = ''; for (const m of M) C[m] = monthPayColor(m); S.p.paidTo = old; // couleurs sans la marque
  let to = M.includes(old) ? old : M[1] || M[0];
  const set = v => { S.p.paidTo = v; changed(true); CACHE = CAPC = null; renderPage(); };
  const L = {html: () => {
    const n = M.filter(m => m <= to && C[m] === 'ambre').length, e = M.filter(m => m <= to && C[m] === 'rouge').length, Y = [...new Set(M.map(m => m.slice(0, 4)))];
    const b = '<div class="fld"><label for="pt-m">Dernier mois où tu as tout reçu</label><select id="pt-m" class="inp" data-f="to">' + Y.map(y => '<optgroup label="' + y + '">' + M.filter(m => m.slice(0, 4) === y).map(m => '<option value="' + m + '"' + (m === to ? ' selected' : '') + '>' + monthName(m) + ' ' + y + '</option>').join('') + '</optgroup>').join('') + '</select></div>'
      + '<div class="sub" style="font-size:13px;line-height:1.45">' + (n ? (n > 1 ? n + ' mois à compléter passent' : '1 mois à compléter passe') + ' en vert.' : 'Rien à compléter jusqu\'à ce mois-là.') + (e ? ' ' + plural(e, 'mois', 'mois') + ' avec un écart noté ' + (e > 1 ? 'restent' : 'reste') + ' en rouge.' : '') + ' Aucun montant n\'est inventé : tu peux toujours noter un virement de ces mois-là.</div>'
      + (old ? '<button class="btn w" style="margin-top:14px" data-a="ptOff">Ne plus marquer ces mois comme payés</button>' : '');
    return '<div class="sheet dlg"><div class="box">' + sheet({title: 'Tout est payé jusqu\'à…', body: b, foot: '<button class="btn p" data-a="ptOk">Marquer payé</button><button class="btn" data-a="close">Annuler</button>'}).replace('class="sheet ', 'style="display:flex;flex-direction:column;min-height:0;flex:1" class="') + '</div></div>';
  }, act: n => {
    if (n !== 'ptOk' && n !== 'ptOff') return;
    closeLayer(L); set(n === 'ptOk' ? to : ''); undoToast(n === 'ptOk' ? 'Payé jusqu\'à ' + monthName(to) + ' ' + to.slice(0, 4) : 'Marque retirée', () => { set(old); toast('C\'est remis'); });
  }, input: el => { if (el.dataset.f === 'to') { to = el.value; drawLayer(L); } }};
  openLayer(L);
}
// #A couleur d'une colonne (titre et chiffres) : sa famille ; après impôt : ton plus foncé sur fond gris-bleu
const COLC = {h: 'act', hr: 'act', jours: 'act', hp: 'act', j: 'act', areJ: 'are', fr: 'are', aav: 'are', aap: 'are2', iav: 'ij', iap: 'ij2', brut: 'brut', bh: 'brut', bp: 'brut', nav: 'sal', netai: 'sal', nap: 'sal2', netap: 'sal2', netimp: 'imp', fbrut: 'fac', autre: 'fac', fnap: 'fac2', fht: 'fac', fnet: 'fac', rav: 'rev', rap: 'rev', impot: 'imp', solde: 'imp', hsex: 'imp', depass: 'brut'};
const AP_K = new Set(['nap', 'aap', 'iap', 'fnap', 'rap', 'netap']);
const colC = k => 'var(--c-' + (COLC[k] || 'act') + ')';
const colTh = (k, l, sub) => '<th data-a="colTip" data-k="' + k + '"' + (AP_K.has(k) ? ' class="ap"' : '') + '><span class="cth" style="color:' + colC(k) + '">' + l + '</span>' + (sub ? '<small class="ths' + (AP_K.has(k) ? ' ap' : '') + '">' + sub + '</small>' : '') + '</th>';
// une case : couleur de sa colonne ; impôt prélevé en vert (prélevé), solde en rouge s'il reste à payer, vert sinon ; zéro → « – »
function cellH(k, v, fmt) {
  const cl = [AP_K.has(k) ? 'ap' : '', k === 'rav' || k === 'rap' ? 'b' : ''].filter(Boolean), t = v == null ? '—' : fmt(k, v);
  if (v == null || (k !== 'solde' && /^-?0(,0+)?$/.test(t))) return '<td class="' + cl.concat('z').join(' ') + '">' + (v == null ? '—' : '–') + '</td>';
  const c = k === 'solde' ? (v > .5 ? 'var(--red)' : 'var(--ok)') : k === 'impot' ? 'var(--ok)' : colC(k);
  return '<td' + (cl.length ? ' class="' + cl.join(' ') + '"' : '') + ' style="color:' + c + '">' + t + '</td>';
}
const ST_L = {vert: 'concordant', // « payé » s'il y a des mois marqués payés (#18)
  ambre: 'à compléter', rouge: 'écart', bleu: 'à venir'};
// panneau du bouton « Colonnes », le même pour les tableaux par mois, par année et par employeur
function colsPanel(COLS, cols, act) {
  let o = '<div class="colsp">';
  for (const [g, gl] of REV_GRP) {
    const L = COLS.filter(c => c[3] === g && colOn(c[0])); if (!L.length) continue;
    o += '<div class="colsg">' + gl + '</div><div class="chips">' + L.map(([k, l, sub]) => '<button class="tog' + (cols.includes(k) ? ' on' : '') + '" style="height:32px;font-size:12px" data-a="' + act + '" data-k="' + k + '">' + l + (g === 'imp' && sub ? ' ' + sub : '') + '</button>').join('') + '</div>';
  }
  return o + '</div>';
}
function revTable(title, rows, extra, T, yearly, note) {
  const sel = revColsSel(), cols = REV_ORDER.filter(k => sel.has(k) && colOn(k));
  const fmt = (k, v) => fN(v);
  let o = '<div class="card wide"><div class="ct"><span>' + title + '<button class="qbtn" data-a="help" data-k="revCols" aria-label="Explication des colonnes">?</button></span><button class="btn s" data-a="revCols">' + I.sliders.replace('class="ic"', 'class="ic" style="width:16px;height:16px"') + 'Colonnes</button></div>';
  if (U.revColsOpen) o += colsPanel(REV_COLS, cols, 'revCol');
  // statuts présents : un point devant le mois (rond vide : à venir), légende courte au-dessus
  const st = ['vert', 'ambre', 'rouge', 'bleu'].filter(c => rows.some(r => r.cls === c)), cap = rows.some(r => r.cap);
  if (st.length || cap) o += '<div class="rleg">' + st.map(c => '<span><i class="mdot ' + c + '"></i>' + (c === 'vert' && S.p.paidTo ? 'payé' : ST_L[c]) + '</span>').join('') + (cap ? '<span>▲ plafond de cumul atteint</span>' : '') + '</div>';
  o += note || '';
  o += '<div class="tbl"><table class="t"><thead><tr><th>' + (yearly ? 'Année' : 'Mois') + '</th>' + cols.map(k => { const c = REV_COLS.find(x => x[0] === k); return colTh(k, c[1], c[2]); }).join('') + '</tr></thead><tbody>';
  for (const r of rows) o += '<tr><td class="mo" data-a="' + r.act + '" data-k="' + r.key + '">' + (st.length ? '<i class="mdot ' + (r.cls || '') + '"></i>' : '') + r.label + (r.cap ? ' ▲' : '') + '</td>' + cols.map(k => cellH(k, r[k], fmt)).join('') + '</tr>';
  for (const r of extra) o += '<tr class="avg"><td>' + r.label + '</td>' + cols.map(k => { const t = fmt(k, r[k]), z = k !== 'solde' && /^-?0(,0+)?$/.test(t), cl = [AP_K.has(k) ? 'ap' : '', z ? 'z' : ''].filter(Boolean).join(' '); return '<td' + (cl ? ' class="' + cl + '"' : '') + '>' + (z ? '–' : t) + '</td>'; }).join('') + '</tr>';
  o += '<tr class="tot"><td>Total</td>' + cols.map(k => cellH(k, T(k), fmt)).join('') + '</tr></tbody></table></div>';
  o += '<div class="foot">Glisse le tableau, ou tourne ton téléphone, pour voir toutes les colonnes. Congés spectacles inclus dans les salaires.' + (cap ? '<br>▲ plafond de cumul atteint : ' + fE(plafond()) + ' bruts par mois.' : '') + '<br>Montants saisis seulement (bulletins, allocation reçue) : le résumé et le graphique comptent aussi les estimations. Impôt non prélevé = impôt dû sur le net imposable (ton taux) − impôt prélevé : en rouge, ce qu\'il te restera à payer ; en vert avec un moins, ce qui a été prélevé en trop.<br>Net imposable et impôt : comptés à la date où tu es payé, comme sur ta déclaration et dans Impôts. Un contrat de décembre payé en janvier compte l\'année suivante.</div></div>';
  return o;
}
// données du tableau par employeur (écran et PDF du récapitulatif)
function empsData(months) {
  const set = new Set(months), E = {}, AE = {};
  const jours = (e, a) => { e.j += dayList(a).filter(d => set.has(ymOf(DS(d)))).length; }; // V22.42 chaque contrat compte ses jours, même le même jour qu'un autre
  for (const a of S.acts) {
    if (a.type !== 'emploi' || !a.start || (isAE(a) && !autreOn())) continue;
    const sh = (isAE(a) ? [{ym: aeYm(a), f: 1, h: 1}] : monthShares(a)).filter(s => set.has(s.ym)); if (!sh.length) continue;
    const f = sh.reduce((s, x) => s + x.f, 0), H = heuresCumul(a) * sh.reduce((s, x) => s + x.h, 0), N = nets(a), name = (a.emp || '—').trim() || '—';
    const e = E[name] || (E[name] = {brut:0, h:0, hs:0, j:0, netai:0, netap:0, netimp:0, impot:0, solde:null, impE:0, hsex:0, depass:0, fht:0, fnet:0});
    if (N.ae) { e.fht += N.brut * f; e.fnet += N.netai * f; e.h += H; jours(e, a); // V22.18 facture : colonnes à part, pas dans le salaire brut ni net
      if (!N.vlOn) { const ym = aeYm(a), x = N.netimp * f; e.netimp += x; AE[name] = (AE[name] || 0) + x; if (tauxConnu(ym)) e.solde = (e.solde || 0) + x * persoRate(ym); } // V24.6 leur impôt aussi, comme le tableau par mois (versement libératoire : déjà payé à l'URSSAF)
      continue; }
    // V23.30 sans bulletin saisi : ni net ni impôt, seulement l'impôt estimé dans sa colonne ; heures et jours restent comptés
    e.h += H; jours(e, a); if (brutReel(a)) e.brut += N.brut * f; if (brutReel(a) || N.zero) e.hs += H; // bulletin commun à plusieurs contrats : son brut couvre aussi leurs heures
    if (!N.zero) { e.hsex += num(a.hsex) * f; e.depass += depassOf(a) * f; }
    if (!bulSaisi(a)) continue;
    const imp = N.impot;
    for (const x of sh) { const du = tauxConnu(x.ym) ? N.netimp * persoRate(x.ym) : imp; e.netap += (N.netai - du) * x.f; } // après impôt à ton taux, comme le tableau des revenus (V22.41 : taux inconnu → impôt vraiment prélevé)
    e.netai += N.netai * f;
  }
  // V24.6 acomptes d'impôt de l'auto-entreprise : partagés entre les clients selon leur part imposable
  { const ms = calc().ms, L = Object.entries(AE), T0 = L.reduce((s, [, x]) => s + x, 0); let ac = 0, acS = 0; for (const ym of set) { const x = (ms[ym] || {}).aeAc || 0; ac += x; if (tauxConnu(ym)) acS += x; }
    if (ac && autreOn()) for (const [n, x] of T0 ? L : [['Auto-entreprise', 1]]) { const e = E[n] || (E[n] = {brut:0, h:0, hs:0, j:0, netai:0, netap:0, netimp:0, impot:0, solde:null, impE:0, hsex:0, depass:0, fht:0, fnet:0}), q = T0 ? x / T0 : 1; e.impot += ac * q; if (acS) e.solde = (e.solde || 0) - acS * q; } }
  const nEmp = Object.keys(E).length;
  // congés spectacles : une ligne comme un employeur (net imposable = net, impôt = prélevé sur le bulletin)
  { const e = {brut:0, h:null, j:null, netai:0, netap:0, netimp:0, impot:0, solde:null}; let any = false; // ni heures ni jours : « — »
    for (const ym of set) { if (!csBuls().some(b => ymOf(b.d) === ym)) continue; const c = csMonthReel(ym); any = true; /* dès qu un bulletin existe, même sans brut ni net saisis (virement reçu seul) */ e.brut += c.brut; e.netai += c.net; e.netap += c.ap; }
    if (any) E[CSN] = e; }
  // V22.45 indemnités d'un arrêt ou d'un congé : une ligne par organisme (Assurance Maladie, Audiens)
  const EI = {};
  for (const ym of set) for (const [n, q0] of Object.entries(ijMois(ym).qui)) { const q = ijReel(q0); if (!q.net) continue; const e = EI[n] || (EI[n] = {brut:0, h:null, j:null, netai:0, netap:0, netimp:0, impot:0, solde:null}), tk = tauxConnu(ym), t = persoRate(ym); e.netai += q.net; e.netap += q.ap + q.estPas - (tk ? q.estNI * t : q.estPas); }
  // V23.35 France Travail : l'allocation reçue, mêmes montants que le tableau par mois (ARE saisie seulement, trop-perçu remboursé déduit) ; ni salaire brut, ni heures, ni jours travaillés
  let eFT = null; const sim = calc().sim;
  for (const ym of set) {
    const s = sim[ym], tp = s && s.tpMoi || 0; if (!s || !(s.areReal || tp || (s.are > 0 && ym < CURYM))) continue; // mois passé pas encore saisi : la ligne existe, sans montant
    const re = !!s.areReal, e = eFT || (eFT = {brut:0, h:null, j:null, netai:0, netap:0, netimp:0, impot:0, solde:null});
    e.netai += (re ? s.are : 0) - tp; e.netap += (re ? s.areRecv : 0) - tp;
  }
  // V23.36 net imposable et impôt : à la date du paiement, comme la carte Impôt (un employeur payé cette année pour un contrat de l'an dernier a donc sa ligne)
  const orgs = new Set(S.acts.filter(isArret).map(ijQui)), vide = x => ({brut:0, h:null, j:null, netai:0, netap:0, netimp:0, impot:0, solde:null, ...x});
  for (const ym of set) for (const [n, x] of Object.entries(impTabMois(ym))) {
    const e = n === FT ? eFT || (eFT = vide()) : n === CSN ? E[CSN] || (E[CSN] = vide()) : orgs.has(n) ? EI[n] || (EI[n] = vide()) : E[n] || (E[n] = vide({h:0, hs:0, j:0, impE:0, hsex:0, depass:0, fht:0, fnet:0}));
    e.netimp += x.ni; e.impot += x.pr; if (x.impE) e.impE = (e.impE || 0) + x.impE; if (x.solde != null) e.solde = (e.solde || 0) + x.solde;
  }
  const list = Object.entries(E).filter(([n]) => n !== CSN).sort((x, y) => y[1].brut - x[1].brut); if (E[CSN]) list.push([CSN, E[CSN]]); if (eFT) list.push([FT, eFT]); list.push(...Object.entries(EI)); // congés spectacles, France Travail et indemnités en dernier, avant le total
  const tb = list.reduce((s, [, e]) => s + e.brut, 0), th = list.reduce((s, [, e]) => s + e.h, 0), tj = list.reduce((s, [, e]) => s + e.j, 0);
  const T = k => list.reduce((s, [, e]) => s + (e[k] || 0), 0);
  const hb = T('hs'), bb = list.reduce((s, [, e]) => s + (e.hs ? e.brut : 0), 0); // V22.41 brut par heure : seulement les salaires qui ont des heures (sans Congés Spectacles ni factures)
  for (const [, e] of list) { e.hp = e.h == null ? null : th ? e.h / th * 100 : 0; e.bp = tb ? e.brut / tb * 100 : 0; e.bh = e.hs ? e.brut / e.hs : null; }
  const tot = {fht: T('fht'), fnet: T('fnet'), h: th, hp: 100, bh: hb ? bb / hb : null, brut: tb, bp: 100, netai: T('netai'), netap: T('netap'), netimp: T('netimp'), solde: list.some(([, e]) => e.solde != null) ? T('solde') : null, impot: T('impot'), impE: T('impE'), hsex: T('hsex'), depass: T('depass'), j: tj};
  return {list, tot, nEmp, th, tj, EI, eFT};
}
const empFmt = (k, v) => v == null ? '—' : k === 'hp' || k === 'bp' || k === 'bh' ? fN(v, 1) : k === 'j' ? String(v) : fN(v);
function empsH(months, title) {
  const {list, tot, nEmp, th, tj, EI, eFT} = empsData(months);
  const cs0 = new Set(S.p.empCols && S.p.empCols.length ? S.p.empCols : EMP_DEF); if (!S.p.empAp && cs0.has('netai')) cs0.add('netap'); if (!S.p.empFac && S.acts.some(isAE)) { cs0.add('fht'); cs0.add('fnet'); } if (!S.p.empEst) { cs0.add('solde'); cs0.add('impE'); } if (!S.p.empFt) cs0.add('impot'); /* nouvelle colonne : affichée une première fois à côté du net */
  const cols = EMP_ORDER.filter(k => cs0.has(k) && colOn(k));
  const fmt = empFmt;
  // V23.37 sous un employeur : la part de son net imposable et de son impôt qui vient d'un travail d'une autre année, payé cette année (en italique : déjà comptée au-dessus)
  const an = months.length === 12 && months[0].slice(5) === '01' ? months[0].slice(0, 4) : '', DC = {};
  // V23.38 seulement si une colonne affichée a un montant à préciser
  for (const [n, d] of Object.entries(an ? impDecal(an) : {})) { const L = Object.entries(d).filter(([, x]) => cols.some(k => k in x && Math.abs(x[k]) >= .5)); if (L.length) DC[n] = Object.fromEntries(L); }
  const dcL = n => Object.entries(DC[n] || {}).map(([a, x]) => '<tr class="dcs"><td>dont ' + a + '</td>' + cols.map(k => '<td>' + (k in x ? Math.abs(x[k]) >= .5 ? fN(x[k]) : '–' : '') + '</td>').join('') + '</tr>').join('');
  let o = '<div class="card wide" id="emps"><div class="ct"><span>Revenus par employeur' + (title ? ' · ' + title : '') + '<button class="qbtn" data-a="help" data-k="empCols" aria-label="Explication des colonnes">?</button></span><button class="btn s" data-a="empCols">' + I.sliders.replace('class="ic"', 'class="ic" style="width:16px;height:16px"') + 'Colonnes</button></div>';
  o += '<div class="sub" style="margin:-4px 0 8px">' + plural(nEmp, 'employeur') + ' · ' + tj + ' j · ' + fN(th) + ' h</div>';
  if (!list.length) return o + '<div class="sub">Aucun emploi sur la période.</div></div>';
  if (U.empColsOpen) o += colsPanel(EMP_COLS, cols, 'empCol');
  o += '<div class="tbl"><table class="t te"><thead><tr><th>Employeur</th>' + cols.map(k => { const c = EMP_COLS.find(x => x[0] === k); return colTh(k, c[1], c[2]); }).join('') + '</tr></thead><tbody>';
  for (const [n, e] of list) o += '<tr' + (n === CSN || e === eFT || EI[n] === e ? ' class="csr' + (DC[n] ? ' dcp' : '') + '"><td>' + esc(n) : (DC[n] ? ' class="dcp"' : '') + '><td class="mo emn" data-a="empActs" data-n="' + esc(n) + '" data-y="' + months[0].slice(0, 4) + '">' + esc(n) + '\u00a0›') + '</td>' + cols.map(k => cellH(k, e[k], fmt)).join('') + '</tr>' + dcL(n);
  o += '<tr class="tot"><td>Total</td>' + cols.map(k => cellH(k, tot[k], fmt)).join('') + '</tr></tbody></table></div><div class="foot">Glisse le tableau, ou tourne ton téléphone, pour voir toutes les colonnes.<br>Montants des bulletins saisis seulement. Les contrats sans bulletin gardent leurs heures et leurs jours, et leur impôt est dans « Impôt estimé ».' + (eFT ? '<br>France Travail : l\'allocation reçue que tu as saisie, rangée au mois indemnisé (son impôt, au mois du versement). Elle compte dans les totaux, sauf le brut, les heures et les jours.' : '') + '<br>Net imposable et impôt : comptés à la date où tu es payé, comme sur ta déclaration et dans Impôts. Un contrat de décembre payé en janvier compte l\'année suivante.' + (Object.keys(DC).length ? '<br><i>« dont ' + Math.max(...Object.values(DC).flatMap(x => Object.keys(x).map(Number))) + ' », en italique</i> : travaillé cette année-là, payé en ' + an + '. Pour information, déjà compté au-dessus.' : '') + '<br>Une fois tous tes bulletins saisis, le net imposable par employeur se reporte sur ta déclaration de revenus.</div></div>';
  return o;
}
function revYearsH(sim, ms, years) {
  const f = S.p.revYears; let ys = years.slice(); if (f === '10') ys = ys.slice(-10); if (f === '5') ys = ys.slice(-5);
  const Y = ys.map(y => garde('an' + y + revApres() + autreOn(), () => { // V24.7 gardé tant que rien ne change
    const rows = Array.from({length:12}, (_, k) => revRow(y + '-' + String(k + 1).padStart(2, '0'), sim, ms));
    const vrais = rows.map(r => revRow(r.ym, sim, ms, true)), V = {}; // V23.30 tableau : montants saisis seulement
    for (const [k] of REV_COLS) V[k] = sumRows(vrais, k); if (!vrais.some(r => r.solde != null)) V.solde = null;
    const o = {y, rows, V, complete: !rows.some(r => r.fut || r.cur), futRev: rows.filter(r => r.fut).reduce((s, r) => s + r.rev, 0) + rows.filter(r => r.cur).reduce((s, r) => s + r.rev - r.salTD - r.are - r.ij, 0), ijD: rows.filter(r => !r.fut).reduce((s, r) => s + r.ij, 0)};
    for (const k of new Set([...REV_COLS.map(c => c[0]), 'net', 'cs', 'are', 'rev', 'autreS', 'ij'])) o[k] = sumRows(rows, k);
    o.cap = rows.some(r => r.cap);
    o.solde = impSolde(y, sim).solde; // reste à payer de l'année (revenus payés dans l'année)
    return o;
  }));
  const cy = +CURYM.slice(0,4), C = Y.find(x => x.y === cy) || Y[Y.length-1], P0 = Y.find(x => x.y === C.y - 1);
  const comp = Y.filter(x => x.complete), avg = comp.length ? comp.reduce((s, x) => s + x.rev, 0) / comp.length : 0;
  const best = Y.slice().sort((a, b) => b.rev - a.rev)[0];
  let o = '<div class="card">' + revSumHdr() + '<div class="g2">';
  o += '<div class="kf"><b class="n">' + fE(C.rev) + '</b><span>revenu net ' + C.y + ' ' + impMot() + (P0 && P0.rev ? ' · ' + (C.rev / P0.rev - 1 >= 0 ? '+' : '−') + fN(Math.abs(C.rev / P0.rev - 1) * 100) + ' %' : '') + '</span></div>';
  o += '<div class="kf"><b class="n">' + fE(avg) + '</b><span>moyenne par an ' + impMot() + ' (' + plural(comp.length, 'année complète', 'années complètes') + ')</span></div>';
  o += '<div class="kf"><b class="n">' + (best ? best.y : '—') + '</b><span>meilleure année · ' + fE(best ? best.rev : 0) + ' ' + impMot() + '</span></div>';
  o += '<div class="kf"><b class="n">' + Y.length + ' an' + (Y.length > 1 ? 's' : '') + '</b><span>période couverte · ' + Y[0].y + '–' + Y[Y.length-1].y + '</span></div></div>';
  const sel = Y.find(x => x.y === U.revYSel) || null;
  if (sel) { const pv = Y.find(x => x.y === sel.y - 1); o += '<div class="det"><div class="row"><b class="sp">' + sel.y + '</b><span class="sub">' + impMot() + '</span><b class="n">' + fE(sel.rev) + '</b></div><div class="sub" style="margin-top:4px">salaire net ' + fE(sel.net + sel.cs) + (sel.cs ? ' (dont congés spect. ' + fE(sel.cs) + ')' : '') + ' · allocation nette ' + fE(sel.are) + (sel.ij ? ' · indemnités ' + fE(sel.ij) : '') + (sel.futRev > 0 ? ' · dont prévision ' + fE(sel.futRev) : '') + (pv && pv.rev ? ' · ' + (sel.rev / pv.rev - 1 >= 0 ? '+' : '−') + fN(Math.abs(sel.rev / pv.rev - 1) * 100) + ' % vs ' + pv.y : '') + '</div></div>'; }
  const mx = Math.max(1, ...Y.map(x => x.rev)) / .84, T0 = k => Y.reduce((s, x) => s + (x[k] || 0), 0);
  o += '<div class="chart" style="padding-left:0"><div style="position:relative;height:190px"><div class="bars">';
  for (const x of Y) {
    const fut = Math.max(0, x.futRev), done = x.rev - fut, are = Math.max(0, x.are), cs = Math.max(0, Math.min(x.cs || 0, done - are)), au = Math.max(0, Math.min(x.autreS || 0, done - are - cs)), ij = Math.max(0, Math.min(x.ijD, done - are - cs - au)), doneSal = Math.max(0, done - are - cs - au - ij), tot = Math.max(0, x.rev) || 1;
    const sg = (v, c) => v > 0 ? '<div style="height:' + (v / tot * 100) + '%;background:' + c + '"></div>' : '';
    o += '<div class="bc' + (sel && sel.y === x.y ? ' sel' : sel ? ' dim' : '') + '" data-a="revYearBar" data-y="' + x.y + '" role="button" aria-label="' + x.y + ' : ' + fE(x.rev) + '"><span class="tp" style="bottom:calc(' + (x.rev / mx * 100) + '% + 2px)">' + fN(x.rev / 1000, x.rev < 10000 ? 1 : 0) + '</span><div class="stk" style="height:' + (Math.max(0, x.rev) / mx * 100) + '%">' + sg(fut, 'var(--pale2)') + sg(au, 'var(--c-fac)') + sg(ij, IJ_COL) + sg(are, 'var(--vio)') + sg(cs, CS_COL) + sg(doneSal, 'var(--acc)') + '</div></div>';
  }
  o += '</div></div><div class="xl">' + Y.map(x => '<span class="' + (sel && sel.y === x.y ? 'on' : '') + '">' + (Y.length > 8 ? '\'' + String(x.y).slice(2) : x.y) + '</span>').join('') + '</div></div>';
  o += '<div class="legend"><span><i style="background:var(--acc)"></i>salaires</span>' + (T0('cs') ? '<span><i style="background:' + CS_COL + '"></i>congés spectacles</span>' : '') + '<span><i style="background:var(--vio)"></i>ARE</span>' + (T0('ij') ? '<span><i style="background:' + IJ_COL + '"></i>indemnités</span>' : '') + (T0('autreS') ? '<span><i style="background:var(--c-fac)"></i>factures</span>' : '') + '<span><i style="background:var(--pale2)"></i>à venir</span><span>montants en milliers d\'euros</span></div></div>';
  const T = k => Y.reduce((s, x) => s + (x.V[k] || 0), 0);
  const avgRow = {label: 'Moyenne / an'}; for (const [k] of REV_COLS) avgRow[k] = comp.length ? comp.reduce((s, x) => s + (x.V[k] || 0), 0) / comp.length : 0;
  const tb = revTable('Revenus par année', Y.map(x => ({...x, ...x.V, label: String(x.y), cls: x.y > cy ? 'bleu' : '', act: 'revYearRow', key: x.y})), [avgRow], T, true);
  // tableau Employeurs : cumul sur toute la période choisie ; une barre touchée le limite à son année
  const eYs = sel ? [sel.y] : ys, eMonths = [];
  for (const y of eYs) for (let k = 1; k <= 12; k++) eMonths.push(y + '-' + String(k).padStart(2, '0'));
  return [o, tb, empsH(eMonths, sel ? String(sel.y) : (ys.length > 1 ? ys[0] + '–' + ys[ys.length - 1] : String(ys[0])))];
}

// V22.18 (#25) bulle d'explication d'une colonne : toucher son en-tête l'ouvre, toucher ailleurs la ferme
function colTip(th) {
  const old = document.getElementById('ctip'), k = th.dataset.k; if (old) { old.remove(); if (old.dataset.k === k && old._th === th) return; }
  const emp = !!th.closest('#emps'), txt = (emp ? EMP_HELP : COL_HELP)[k] || COL_HELP[k] || EMP_HELP[k]; if (!txt) return;
  const L = (emp ? EMP_COLS : REV_COLS).find(c => c[0] === k) || [k, k, ''];
  const t = document.createElement('div'); t.id = 'ctip'; t.dataset.k = k; t._th = th; t.setAttribute('role', 'tooltip');
  t.innerHTML = '<b>' + esc(L[1] + (L[2] ? ' ' + L[2] : '')) + '</b><div>' + txt + '</div>';
  document.documentElement.appendChild(t); // V22.41 hors du body, comme les autres bulles : pas décalée par le zoom de la page (fitZoom)
  const r = th.getBoundingClientRect(), w = Math.min(280, innerWidth - 24), x = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2));
  t.style.width = w + 'px'; t.style.left = x + 'px'; t.style.top = (r.bottom + scrollY + 6) + 'px';
  setTimeout(() => document.addEventListener('pointerdown', function cl(e) { if (e.target.closest('#ctip')) return; document.removeEventListener('pointerdown', cl, true); if (!e.target.closest('[data-a="colTip"]')) t.remove(); }, true), 0);
}
