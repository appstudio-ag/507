'use strict'; // 507 · Écran Revenus : colonnes, tableaux, carrousel, récapitulatif imprimable (voir CARTE.md)
// ===================================================================
// REVENUS
// ===================================================================
// #207 ordre et libellés des colonnes ; franchises regroupées ; #208 colonne « Autres revenus »
// colonnes du tableau, indépendantes du choix avant / après impôt du résumé ; congés spectacles inclus dans les salaires
// [clé, libellé, sous-titre de l'en-tête, groupe]
const REV_COLS = [['h','Heures','','act'],['hr','Heures retenues','','act'],['jours','Travail j','','act'],['areJ','ARE j','','act'],['fr','Franchises','','act'],
  ['brut','Salaire brut','','av'],['nav','Salaire net','avant impôt','av'],['netimp','Net imposable','','av'],['aav','ARE nette','avant impôt','av'],['fbrut','Factures','hors taxe','av'],['autre','Factures nettes','de cotisations','av'],['rav','Revenu net','avant impôt','av'],
  ['nap','Salaire net','après impôt','ap'],['aap','ARE nette','après impôt','ap'],['fnap','Factures nettes','après impôt','ap'],['rap','Revenu net','après impôt','ap'],
  ['impot','Impôt payé','ou estimé','imp'],['solde','Solde impôt','','imp']];
const REV_GRP = [['act','Activité'],['av','Avant impôt'],['ap','Après impôt'],['imp','Impôt']];
const REV_DEF = ['h','hr','brut','nav','nap','aav','rav','solde'];
const REV_ORDER = ['h','hr','jours','areJ','fr','brut','nav','nap','netimp','aav','aap','fbrut','autre','fnap','rav','rap','impot','solde']; // ordre des colonnes dans le tableau : avant et après impôt côte à côte
const revColsSel = () => {
  const c = new Set(S.p.revCols && S.p.revCols.length ? S.p.revCols : REV_DEF); if (c.has('fc') || c.has('fs')) { c.delete('fc'); c.delete('fs'); c.add('fr'); } if (!S.p.revHr && c.has('h')) c.add('hr'); /* nouvelle colonne : affichée une première fois à côté des heures */
  for (const [o, n] of [['net', 'nav'], ['are', 'aav'], ['rev', 'rav']]) if (c.has(o)) { c.delete(o); c.add(n); } c.delete('cs'); // anciennes colonnes (suivaient l'interrupteur) ; congés spect. désormais dans les salaires
  if (!S.p.revAp && c.has('nav')) c.add('nap'); /* salaire net après impôt : affiché une première fois */
  if (!S.p.revFac && (c.has('autre') || S.acts.some(isAE))) { c.add('fbrut'); c.add('autre'); c.add('fnap'); } /* colonnes des factures : affichées une première fois avec les factures nettes */
  return c;
};
const autreOn = () => S.p.revAutre !== 'non';
const FAC_K = ['fbrut', 'autre', 'fnap']; // colonnes des factures (auto-entrepreneur) : masquées si les autres revenus sont exclus
const colOn = k => !FAC_K.includes(k) || autreOn();
const EMP_COLS = [['h','Heures'],['hp','% heures'],['bh','Brut €/h'],['brut','Salaire brut'],['bp','% brut'],['netai','Salaire net','avant impôt'],['netap','Salaire net','après impôt'],['netimp','Net imposable'],['solde','Solde impôt'],['impot','Impôt payé','ou estimé'],['hsex','HS défiscalisées'],['depass','Dépassement','brut'],['j','Travail j'],['fht','Factures','hors taxe'],['fnet','Factures nettes','de cotisations']]; // V22.18 factures à part, hors du salaire
const EMP_DEF = ['h','brut','netimp'];
function revRow(ym, sim, ms) {
  const m = ms[ym] || {}, s = sim[ym] || {}, t = persoRate(ym), after = S.p.revAI === 'apres', c = csMonth(ym);
  const aNI = s.areNetImp || 0, aPas = s.arePas || 0; // #118 ARE : net imposable et impôt prélevé par France Travail
  const netimp = (m.netimp || 0) + c.ni + aNI, impot = (m.impot || 0) + aPas + c.pas; // #151 impôt prélevé sur les congés spectacles
  const sNI = (m.netimp || 0) - (m.autreNI || 0); // net imposable des seuls salaires (sans l'auto-entreprise)
  const sal = after ? (m.net || 0) - sNI * t : (m.net || 0);
  const cs = after ? c.ap : c.net; // #151 net après impôt saisi (ou virement reçu), sinon estimé
  const are = s.areReal ? (after ? s.areRecv : s.are) : after ? (s.are || 0) - aNI * t : (s.are || 0); // #161 ARE reçue = montant réel
  const salTD = after ? (m.netToDate || 0) * (1 - (m.net ? sNI * t / m.net : 0)) : (m.netToDate || 0);
  // auto-entrepreneur : après cotisations URSSAF ; après impôt = moins l'impôt estimé à ton taux sur le revenu imposable (après abattement)
  const autreAv = autreOn() ? (m.autre || 0) : 0, autreAp = autreOn() ? (m.autre || 0) - (m.autreNI || 0) * t - (m.autreVL || 0) : 0, autre = after ? autreAp : autreAv;
  const salAv = (m.net || 0) + c.net, salAp = (m.net || 0) - sNI * t + c.ap;
  const areAv = s.are || 0, areAp = s.areReal ? (s.areRecv || 0) : (s.are || 0) - aNI * t;
  const tab = {nav: salAv, nap: salAp, aav: areAv, aap: areAp, rav: salAv + areAv + autreAv, rap: salAp + areAp + autreAp, autre: autreAv, fbrut: autreOn() ? (m.autreCA || 0) : 0, fnap: autreAp};
  return {...tab, ym, h: m.heures || 0, hr: m.hret || 0, brut: (m.brut || 0) + c.brut, net: sal, netimp, cs, areJ: s.jours || 0, are, autreS: autre, rev: sal + cs + are + autre, solde: t * netimp - impot, impot, jours: m.jours || 0, fc: s.fc || 0, fs: s.fs || 0, fr: (s.fc || 0) + (s.fs || 0) + (s.fw || 0) + (s.fsp || 0), cap: !!s.cap, salTD, hTD: m.hToDate || 0, brutTD: m.brutToDate || 0, fut: ym > CURYM, cur: ym === CURYM};
}
// années proposées : de la première à la dernière année qui contient des données
function dataYears(ms, sim) {
  const ys = new Set();
  for (const [k, m] of Object.entries(ms)) if (m.brut || m.heures || m.net || m.autre) ys.add(+k.slice(0,4));
  for (const [k, x] of Object.entries(sim)) if (x.are) ys.add(+k.slice(0,4));
  for (const c of csList()) ys.add(+String(c.dp).slice(0,4));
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
  if (tab === 'imp') { const ym = U.impYm || ymAdd(CURYM, -1), P = impPage(+ym.slice(0, 4), sim, ym); return o + '</div>' + P.year + '<div style="position:relative;margin:4px 0 12px">' + monthHdr('imp', ym) + (U.mpick === 'imp' ? pickerH(ym) : '') + '</div><div id="impw" data-anim>' + P.month + '</div>'; } // #165/#167 carte de l'année fixe, mois en dessous, seul le mois glisse
  const ai = S.p.revAI === 'apres' ? 'apres' : 'avant';
  let sel;
  if (view === 'm') { const cur = revCur(years, info); sel = selPill('revYear', (info.R0 ? [['droit', 'Période du droit']] : []).concat(years.slice().reverse().map(y => [String(y), 'Année ' + y])), cur); }
  else sel = selPill('revYears', [['toutes', 'Toutes les années'], ['10', '10 dernières années'], ['5', '5 dernières années']], S.p.revYears || 'toutes');
  o += '<div class="row" style="gap:8px;margin-bottom:10px">' + sel + '<span class="sp"></span><div class="seg segsm">' + [['m', 'Mois'], ['a', 'Années']].map(([v, l]) => '<button data-a="pset" data-k="revView" data-v="' + v + '" class="' + (view === v ? 'on' : '') + '">' + l + '</button>').join('') + '</div></div>';
  // #208 filtre des autres revenus (auto-entrepreneur), seulement s'il y en a
  if (S.acts.some(isAE)) o += '<button class="swl" data-a="pset" data-k="revAutre" data-v="' + (autreOn() ? 'non' : 'oui') + '" role="switch" aria-checked="' + autreOn() + '"><span class="sw' + (autreOn() ? ' on' : '') + '"><i></i></span>Inclure les autres revenus (auto-entrepreneur)</button>';
  o += '</div>';
  // #142 récapitulatif annuel (PDF / tableur) en bas de la page
  const ry = view === 'm' ? (/^\d{4}$/.test(revCur(years, info)) ? revCur(years, info) : CURYM.slice(0, 4)) : CURYM.slice(0, 4);
  const rc = '<div class="card"><div class="ct"><span>Récapitulatif ' + ry + '</span><span class="pill acc">PDF · tableur</span></div><div class="sub" style="margin:-6px 0 10px">Contrats, heures, revenus et ARE de l\'année, pour un comptable, une banque ou un dossier de logement.</div><div class="g2"><button class="btn s p" data-a="recap" data-y="' + ry + '" data-f="pdf">Télécharger le PDF</button><button class="btn s" data-a="recap" data-y="' + ry + '" data-f="csv">Tableur (CSV)</button></div></div>';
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
  const {sim, ms} = calc(), keep = S.p.revAI; S.p.revAI = 'avant';
  const rows = Array.from({length: 12}, (_, k) => revRow(y + '-' + String(k + 1).padStart(2, '0'), sim, ms));
  S.p.revAI = keep;
  const acts = S.acts.filter(a => a.type === 'emploi' && a.start && a.start.slice(0, 4) === String(y)).sort((a, b) => a.start < b.start ? -1 : 1);
  return {rows, acts};
}
function recapExport(y, f) {
  const {rows, acts} = recapData(y), T = k => r2(sumRows(rows, k)), n2 = v => (Math.round((v || 0) * 100) / 100).toFixed(2).replace('.', ',');
  const catL = a => a.cat === 'artiste' ? 'Artiste' : a.cat === 'rg' ? 'Régime général' : a.cat === 'ae' ? 'Auto-entrepreneur' : 'Technicien';
  if (f === 'csv') {
    const q = v => { const t = String(v == null ? '' : v); return /[;"\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
    const L = [['507 · Récapitulatif ' + y], [], ['Mois', 'Heures', 'Brut', 'Net salaires', 'Congés Spectacles', 'Net imposable', 'Impôt prélevé ou estimé', 'Jours ARE', 'ARE nette', 'Revenu net']];
    for (const r of rows) L.push([monthCap(r.ym), n2(r.h), n2(r.brut), n2(r.net), n2(r.cs), n2(r.netimp), n2(r.impot), Math.round(r.areJ), n2(r.are), n2(r.rev)]);
    L.push(['Total', n2(T('h')), n2(T('brut')), n2(T('net')), n2(T('cs')), n2(T('netimp')), n2(T('impot')), Math.round(T('areJ')), n2(T('are')), n2(T('rev'))]);
    L.push([], ['Contrats'], ['Du', 'Au', 'Jours', 'Employeur', 'Production', 'Statut', 'Heures', 'Brut', 'Net payé']);
    for (const a of acts) { const N = nets(a); L.push([fD(a.start), fD(a.end || a.start), dayList(a).length, a.emp || '', a.prod || '', catL(a), n2(heuresCumul(a)), n2(N.brut), n2(N.netpaye)]); }
    return saveFile('507-recapitulatif-' + y + '.csv', '\ufeff' + L.map(r => r.map(q).join(';')).join('\r\n'), 'text/csv');
  }
  const td = (v, b) => '<td' + (b ? ' class="b"' : '') + '>' + v + '</td>';
  let h = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>507 · Récapitulatif ' + y + '</title><style>body{font:11px/1.4 -apple-system,Segoe UI,Roboto,Inter,sans-serif;color:#15202B;margin:24px}h1{font-size:20px;margin:0 0 2px}h2{font-size:13px;margin:18px 0 6px}.s{color:#5B6675;margin-bottom:12px}.k{display:flex;gap:18px;margin:10px 0 4px}.k div{background:#F3F4F7;border-radius:8px;padding:8px 12px}.k b{display:block;font-size:15px}table{width:100%;border-collapse:collapse}th,td{padding:4px 6px;border-bottom:1px solid #E6E9EF;text-align:right;white-space:nowrap}th{color:#5B6675;font-weight:600}th:first-child,td:first-child{text-align:left}td.l{text-align:left;white-space:normal}tr.t td{font-weight:700;border-top:1.5px solid #15202B}@page{margin:14mm}</style></head><body>';
  h += '<h1>507 · Récapitulatif ' + y + '</h1><div class="s">' + esc((S.p.prenom || '').trim()) + (S.p.prenom ? ' · ' : '') + 'édité le ' + fD(DS(TODAY)) + ' · montants avant impôt</div>';
  h += '<div class="k"><div>Revenu net<b>' + fE(T('rev')) + '</b></div><div>Salaires<b>' + fE(T('net') + T('cs')) + '</b></div><div>ARE<b>' + fE(T('are')) + '</b></div><div>Heures<b>' + fN(T('h')) + ' h</b></div><div>Contrats<b>' + acts.length + '</b></div></div>';
  h += '<h2>Mois par mois</h2><table><tr><th>Mois</th><th>Heures</th><th>Brut</th><th>Net salaires</th><th>Net imposable</th><th>Impôt prélevé ou estimé</th><th>Jours ARE</th><th>ARE</th><th>Revenu net</th></tr>';
  for (const r of rows) h += '<tr>' + td(monthCap(r.ym)) + td(fN(r.h)) + td(fE(r.brut)) + td(fE(r.net + r.cs)) + td(fE(r.netimp)) + td(fE(r.impot)) + td(Math.round(r.areJ)) + td(fE(r.are)) + td(fE(r.rev)) + '</tr>';
  h += '<tr class="t">' + td('Total') + td(fN(T('h'))) + td(fE(T('brut'))) + td(fE(T('net') + T('cs'))) + td(fE(T('netimp'))) + td(fE(T('impot'))) + td(Math.round(T('areJ'))) + td(fE(T('are'))) + td(fE(T('rev'))) + '</tr></table>';
  h += '<h2>Contrats</h2><table><tr><th>Dates</th><th style="text-align:left">Employeur</th><th>Heures</th><th>Brut</th><th>Net payé</th></tr>';
  for (const a of acts) { const N = nets(a); h += '<tr>' + td(datesPhrase(dayList(a), ymOf(a.start), false, true)) + '<td class="l">' + esc(a.emp || '—') + (has(a.prod) ? ' · ' + esc(a.prod) : '') + (a.cat === 'ae' || a.cat === 'rg' ? ' (' + catL(a) + ')' : '') + '</td>' + td(fN(heuresCumul(a))) + td(fE(N.brut, 2)) + td((has(a.netpaye) || N.ae ? '' : '~') + fE(N.netpaye, 2)) + '</tr>'; }
  h += '</table><div class="s" style="margin-top:14px">Document indicatif établi avec l\'appli 507, non lié à France Travail.</div></body></html>';
  // impression → « Enregistrer en PDF »
  const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(fr);
  const dd = fr.contentWindow.document; dd.open(); dd.write(h); dd.close();
  setTimeout(() => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { toast('Impression impossible'); } setTimeout(() => fr.remove(), 60000); }, 300);
  toast('Choisis « Enregistrer en PDF » dans la fenêtre d\'impression');
}
// #A le choix avant / après impôt est dans la carte : il ne pilote que le résumé et le graphique
function revSumHdr() {
  const ai = S.p.revAI === 'apres' ? 'apres' : 'avant', t = persoRate(CURYM);
  let o = '<div class="row" style="margin-bottom:10px;gap:8px"><b class="sp" style="font-size:15px;line-height:1.2">Résumé et graphique</b><div class="seg segsm">' + [['avant', 'Avant impôt'], ['apres', 'Après impôt']].map(([v, l]) => '<button data-a="pset" data-k="revAI" data-v="' + v + '" class="' + (ai === v ? 'on' : '') + '">' + l + '</button>').join('') + '</div></div>';
  if (ai === 'apres') o += '<div class="sub" style="margin:-4px 0 10px">Taux utilisé : ' + (t ? fN(t * 100, 1) + ' % (ton taux personnel, mois par mois)' : 'aucun taux saisi (Admin › Impôts)') + '</div>';
  return o;
}
function revCur(years, info) { const c = S.p.revYear || CURYM.slice(0,4); if (c === 'droit' && info.R0) return 'droit'; return years.includes(+c) ? String(c) : String(years.includes(+CURYM.slice(0,4)) ? CURYM.slice(0,4) : years[years.length - 1]); }
function barTip(x) { return '<div class="tip"><b>' + monthYear(x.ym) + '</b><div class="kv" style="color:#fff"><span style="color:#C5CCD6">revenu net</span><b>' + fE(x.rev) + '</b></div><div class="kv"><span style="color:#C5CCD6">salaires</span><span>' + fE(x.net + x.cs) + '</span></div>' + (x.cs ? '<div class="kv"><span style="color:#C5CCD6">dont congés spect.</span><span>' + fE(x.cs) + '</span></div>' : '') + '<div class="kv"><span style="color:#C5CCD6">ARE</span><span>' + fE(x.are) + '</span></div>' + (x.autreS ? '<div class="kv"><span style="color:#C5CCD6">factures</span><span>' + fE(x.autreS) + '</span></div>' : '') + '<div class="kv"><span style="color:#C5CCD6">heures</span><span>' + fN(x.h) + ' h</span></div></div>'; }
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
  o += '<div class="kf"><b class="n">' + fE(T('rev')) + '</b><span>revenu net' + (ev != null ? ' · ' + (ev >= 0 ? '+' : '−') + fN(Math.abs(ev) * 100) + ' % vs ' + (cur === 'droit' ? 'période précédente' : (+cur - 1)) : '') + '</span></div>';
  o += '<div class="kf"><b class="n">' + fE(T('net') + T('cs')) + '</b><span>salaires nets' + (T('cs') ? ', congés spect. inclus (' + fE(T('cs')) + ')' : '') + ' · ' + fE(T('brut')) + ' bruts</span></div>';
  o += '<div class="kf"><b class="n" style="color:var(--vio-t)">' + fE(T('are')) + '</b><span>allocations nettes · ' + plural(Math.round(T('areJ')), 'jour') + '</span></div>';
  if (T('autreS') || T('fbrut')) o += '<div class="kf"><b class="n" style="color:var(--c-fac)">' + fE(T('autreS')) + '</b><span>factures nettes de cotisations' + (S.p.revAI === 'apres' ? ', après impôt' : '') + ' · ' + fE(T('fbrut')) + ' hors taxe</span></div>'; // V22.18 (#20) factures dans le résumé
  { const sd = cur === 'droit' ? T('solde') : impSolde(cur, sim).solde; /* année civile : même reste à payer que l'onglet Impôts */
    o += '<div class="kf"><b class="n" style="color:' + (sd > 0 ? 'var(--red)' : 'var(--ok)') + '">' + fE(sd) + '</b><span>' + (cur === 'droit' ? 'solde d\'impôt à prévoir · prélevé ou à prélever ' + fE(T('impot')) : 'reste à payer sur l\'impôt ' + cur + ' (détail dans l\'onglet Impôts)') + '</span></div></div>'; }
  // carte de détail du mois (mois touché, sinon mois en cours)
  const selYm = months.includes(U.revSel) ? U.revSel : (months.includes(CURYM) ? CURYM : months[months.length-1]);
  const r = rows[months.indexOf(selYm)];
  o += '<div class="det"><div class="row"><b class="sp" style="font-size:15px">' + monthCap(selYm) + (selYm.slice(0,4) !== CURYM.slice(0,4) ? ' ' + selYm.slice(0,4) : '') + '</b><span class="sub">' + fN(r.h) + ' h · ' + fE(r.brut) + ' brut</span></div>';
  o += '<div class="sub" style="margin-top:8px">Revenu net du mois' + (r.fut || r.cur ? ' (prévu)' : '') + '</div><div class="n" style="font-size:28px;font-weight:700;line-height:1.15">' + fE(r.rev) + '</div>';
  o += '<hr class="sep" style="margin:10px 0 8px"><div class="small" style="color:var(--t2)">Salaire net <b class="n" style="color:var(--ink)">' + fE(r.net + r.cs) + '</b>' + (r.cs ? ' (dont congés spect. ' + fE(r.cs) + ')' : '') + ' + ARE nette <b class="n" style="color:var(--vio-t)">' + fE(r.are) + '</b>' + (r.autreS ? ' + factures <b class="n" style="color:var(--c-fac)">' + fE(r.autreS) + '</b>' : '') + '</div></div>';
  // graphique
  const tops = rows.map(x => x.net + x.cs + x.are + x.autreS), mx = Math.max(1, ...tops) * 1.06, st = axisStep(mx / 1.06);
  let ax = ''; for (let v = st; v <= mx; v += st) ax += '<div class="ax" style="bottom:' + (v / mx * 100) + '%"><span>' + (v >= 1000 ? fN(v / 1000) + 'k' : fN(v)) + '</span></div>';
  const hasSel = months.includes(U.revSel);
  o += '<div class="chart"><div style="position:relative;height:190px">' + ax + '<div class="bars">';
  rows.forEach((x, k) => {
    const isSel = x.ym === U.revSel;
    const seg = (v, c) => v > 0 ? '<div style="height:' + (v / (x.net + x.cs + x.are + x.autreS || 1) * 100) + '%;background:' + c + '"></div>' : '';
    const tot = x.net + x.cs + x.are + x.autreS;
    let inner;
    if (x.fut) inner = seg(tot, 'var(--pale2)');
    else if (x.cur) { const rest = Math.max(0, x.net - x.salTD); inner = seg(rest, 'var(--pale2)') + seg(x.autreS, 'var(--c-fac)') + seg(x.are, 'var(--vio)') + seg(x.cs, CS_COL) + seg(x.salTD, 'var(--acc)'); }
    else inner = seg(x.autreS, 'var(--c-fac)') + seg(x.are, 'var(--vio)') + seg(x.cs, CS_COL) + seg(x.net, 'var(--acc)');
    o += '<div class="bc' + (isSel ? ' sel' : hasSel ? ' dim' : '') + '" data-a="revBar" data-m="' + x.ym + '" role="button" aria-label="' + monthYear(x.ym) + ' : ' + fE(tot) + '"><div class="stk" style="height:' + (tot / mx * 100) + '%">' + inner + '</div>' + '' + '</div>';
  });
  o += '</div></div><div class="xl">' + rows.map(x => '<span class="' + (x.ym === U.revSel ? 'on' : '') + '">' + monthName(x.ym)[0].toUpperCase() + '</span>').join('') + '</div></div>';
  o += '<div class="legend"><span><i style="background:var(--acc)"></i>salaires</span>' + (T('cs') ? '<span><i style="background:' + CS_COL + '"></i>congés spectacles</span>' : '') + '<span><i style="background:var(--vio)"></i>ARE</span>' + (T('autre') ? '<span><i style="background:var(--c-fac)"></i>factures</span>' : '') + '<span><i style="background:var(--pale2)"></i>reste prévu du mois</span></div><div class="sub" style="margin-top:8px">touche une barre pour le détail, touche-la encore pour l\'effacer</div></div>';
  return [o, revTable('Revenus par mois', rows.map(x => ({...x, label: monthCap(x.ym), cls: x.fut ? 'bleu' : monthPayColor(x.ym), act: 'revMonth', key: x.ym})), [], T, false), empsH(months)];
}
// #A couleur d'une colonne (titre et chiffres) : sa famille ; après impôt : ton plus foncé sur fond gris-bleu
const COLC = {h: 'act', hr: 'act', jours: 'act', hp: 'act', j: 'act', areJ: 'are', fr: 'are', aav: 'are', aap: 'are2', brut: 'brut', bh: 'brut', bp: 'brut', nav: 'sal', netai: 'sal', nap: 'sal2', netap: 'sal2', netimp: 'imp', fbrut: 'fac', autre: 'fac', fnap: 'fac2', fht: 'fac', fnet: 'fac', rav: 'rev', rap: 'rev', impot: 'imp', solde: 'imp', hsex: 'imp', depass: 'brut'};
const AP_K = new Set(['nap', 'aap', 'fnap', 'rap', 'netap']);
const colC = k => 'var(--c-' + (COLC[k] || 'act') + ')';
const colTh = (k, l, sub) => '<th data-a="colTip" data-k="' + k + '"' + (AP_K.has(k) ? ' class="ap"' : '') + '><span class="cth" style="color:' + colC(k) + '">' + l + '</span>' + (sub ? '<small class="ths' + (AP_K.has(k) ? ' ap' : '') + '">' + sub + '</small>' : '') + '</th>';
// une case : couleur de sa colonne ; impôt payé en vert (prélevé), solde en rouge s'il reste à payer, vert sinon ; zéro → « – »
function cellH(k, v, fmt) {
  const cl = [AP_K.has(k) ? 'ap' : '', k === 'rav' || k === 'rap' ? 'b' : ''].filter(Boolean), t = v == null ? '—' : fmt(k, v);
  if (v == null || (k !== 'solde' && /^-?0(,0+)?$/.test(t))) return '<td class="' + cl.concat('z').join(' ') + '">' + (v == null ? '—' : '–') + '</td>';
  const c = k === 'solde' ? (v > .5 ? 'var(--red)' : 'var(--ok)') : k === 'impot' ? 'var(--ok)' : colC(k);
  return '<td' + (cl.length ? ' class="' + cl.join(' ') + '"' : '') + ' style="color:' + c + '">' + t + '</td>';
}
const ST_L = {vert: 'concordant', ambre: 'à compléter', rouge: 'écart', bleu: 'à venir'};
function revTable(title, rows, extra, T, yearly) {
  const sel = revColsSel(), cols = REV_ORDER.filter(k => sel.has(k) && colOn(k));
  const fmt = (k, v) => fN(v);
  let o = '<div class="card wide"><div class="ct"><span>' + title + '<button class="qbtn" data-a="help" data-k="revCols" aria-label="Explication des colonnes">?</button></span><button class="btn s" data-a="revCols">' + I.sliders.replace('class="ic"', 'class="ic" style="width:16px;height:16px"') + 'Colonnes</button></div>';
  if (U.revColsOpen) { o += '<div class="colsp">'; for (const [g, gl] of REV_GRP) { const L = REV_COLS.filter(c => c[3] === g && colOn(c[0])); if (!L.length) continue; o += '<div class="colsg">' + gl + '</div><div class="chips">' + L.map(([k, l]) => '<button class="tog' + (cols.includes(k) ? ' on' : '') + '" style="height:32px;font-size:12px" data-a="revCol" data-k="' + k + '">' + l + '</button>').join('') + '</div>'; } o += '</div>'; }
  // statuts présents : un point devant le mois (rond vide : à venir), légende courte au-dessus
  const st = ['vert', 'ambre', 'rouge', 'bleu'].filter(c => rows.some(r => r.cls === c)), cap = rows.some(r => r.cap);
  if (st.length || cap) o += '<div class="rleg">' + st.map(c => '<span><i class="mdot ' + c + '"></i>' + ST_L[c] + '</span>').join('') + (cap ? '<span>▲ plafond de cumul atteint</span>' : '') + '</div>';
  o += '<div class="tbl"><table class="t"><thead><tr><th>' + (yearly ? 'Année' : 'Mois') + '</th>' + cols.map(k => { const c = REV_COLS.find(x => x[0] === k); return colTh(k, c[1], c[2]); }).join('') + '</tr></thead><tbody>';
  for (const r of rows) o += '<tr><td class="mo" data-a="' + r.act + '" data-k="' + r.key + '">' + (st.length ? '<i class="mdot ' + (r.cls || '') + '"></i>' : '') + r.label + (r.cap ? ' ▲' : '') + '</td>' + cols.map(k => cellH(k, r[k], fmt)).join('') + '</tr>';
  for (const r of extra) o += '<tr class="avg"><td>' + r.label + '</td>' + cols.map(k => { const t = fmt(k, r[k]), z = k !== 'solde' && /^-?0(,0+)?$/.test(t), cl = [AP_K.has(k) ? 'ap' : '', z ? 'z' : ''].filter(Boolean).join(' '); return '<td' + (cl ? ' class="' + cl + '"' : '') + '>' + (z ? '–' : t) + '</td>'; }).join('') + '</tr>';
  o += '<tr class="tot"><td>Total</td>' + cols.map(k => cellH(k, T(k), fmt)).join('') + '</tr></tbody></table></div>';
  o += '<div class="foot">Glisse le tableau, ou tourne ton téléphone, pour voir toutes les colonnes. Congés spectacles inclus dans les salaires.' + (cap ? '<br>▲ plafond de cumul atteint : ' + fE(plafond()) + ' bruts par mois.' : '') + '<br>Net avant impôt non saisi : estimé à 77 % du brut. Solde d\'impôt = impôt dû sur le net imposable (ton taux) − impôt prélevé : en rouge, ce qu\'il te restera à payer.</div></div>';
  return o;
}
function empsH(months, title) {
  const set = new Set(months), E = {};
  for (const a of S.acts) {
    if (a.type !== 'emploi' || !a.start || (isAE(a) && !autreOn())) continue;
    const sh = (isAE(a) ? [{ym: aeYm(a), f: 1}] : monthShares(a)).filter(s => set.has(s.ym)); if (!sh.length) continue;
    const f = sh.reduce((s, x) => s + x.f, 0), N = nets(a), name = (a.emp || '—').trim() || '—';
    const e = E[name] || (E[name] = {brut:0, h:0, j:0, netai:0, netap:0, netimp:0, impot:0, solde:0, hsex:0, depass:0, fht:0, fnet:0});
    if (N.ae) { e.fht += N.brut * f; e.fnet += N.netai * f; e.netimp += N.netimp * f; e.h += heuresCumul(a) * f; e.j += dayList(a).filter(d => set.has(ymOf(DS(d)))).length; continue; } // V22.18 facture : colonnes à part, pas dans le salaire brut ni net
    for (const x of sh) e.netap += (N.netai - (N.vlOn ? N.vl : N.netimp * persoRate(x.ym))) * x.f; // après impôt à ton taux, comme le tableau des revenus
    const imp = N.ae || N.zero ? 0 : has(a.netai) && has(a.netpaye) ? N.impot : N.prelev; // bulletin pas saisi : prélèvement estimé
    e.brut += N.brut * f; e.h += heuresCumul(a) * f; e.netai += N.netai * f; e.netimp += N.netimp * f; e.impot += imp * f;
    if (!N.zero) { e.hsex += num(a.hsex) * f; e.depass += num(a.depass) * f; }
    if (!N.vlOn) e.solde += (N.netimp * persoRate(sh[0].ym) - imp) * f;
    e.j += dayList(a).filter(d => set.has(ymOf(DS(d)))).length;
  }
  const nEmp = Object.keys(E).length;
  // congés spectacles : une ligne comme un employeur (net imposable = net, impôt = prélevé sur le bulletin)
  { const e = {brut:0, h:null, j:null, netai:0, netap:0, netimp:0, impot:0, solde:0}; let any = false; // ni heures ni jours : « — »
    for (const ym of set) { if (!csBuls().some(b => ymOf(b.d) === ym)) continue; const c = csMonth(ym); any = true; /* dès qu un bulletin existe, même sans brut ni net saisis (virement reçu seul) */ e.brut += c.brut; e.netai += c.net; e.netimp += c.ni; e.netap += c.ap; e.impot += c.pas; e.solde += c.ni * persoRate(ym) - c.pas; }
    if (any) E[CSN] = e; }
  const list = Object.entries(E).filter(([n]) => n !== CSN).sort((x, y) => y[1].brut - x[1].brut); if (E[CSN]) list.push([CSN, E[CSN]]); // congés spectacles en dernier, avant le total
  const tb = list.reduce((s, [, e]) => s + e.brut, 0), th = list.reduce((s, [, e]) => s + e.h, 0), tj = list.reduce((s, [, e]) => s + e.j, 0);
  const T = k => list.reduce((s, [, e]) => s + (e[k] || 0), 0);
  for (const [, e] of list) { e.hp = e.h == null ? null : th ? e.h / th * 100 : 0; e.bp = tb ? e.brut / tb * 100 : 0; e.bh = e.h ? e.brut / e.h : null; }
  const tot = {fht: T('fht'), fnet: T('fnet'), h: th, hp: 100, bh: th ? tb / th : null, brut: tb, bp: 100, netai: T('netai'), netap: T('netap'), netimp: T('netimp'), solde: T('solde'), impot: T('impot'), hsex: T('hsex'), depass: T('depass'), j: tj};
  const cs0 = new Set(S.p.empCols && S.p.empCols.length ? S.p.empCols : EMP_DEF); if (!S.p.empAp && cs0.has('netai')) cs0.add('netap'); if (!S.p.empFac && S.acts.some(isAE)) { cs0.add('fht'); cs0.add('fnet'); } /* nouvelle colonne : affichée une première fois à côté du net */
  const cols = EMP_COLS.map(c => c[0]).filter(k => cs0.has(k));
  const fmt = (k, v) => v == null ? '—' : k === 'hp' || k === 'bp' || k === 'bh' ? fN(v, 1) : k === 'j' ? String(v) : fN(v);
  let o = '<div class="card wide" id="emps"><div class="ct"><span>Revenus par employeur' + (title ? ' · ' + title : '') + '<button class="qbtn" data-a="help" data-k="empCols" aria-label="Explication des colonnes">?</button></span><button class="btn s" data-a="empCols">' + I.sliders.replace('class="ic"', 'class="ic" style="width:16px;height:16px"') + 'Colonnes</button></div>';
  o += '<div class="sub" style="margin:-4px 0 8px">' + plural(nEmp, 'employeur') + ' · ' + tj + ' j · ' + fN(th) + ' h</div>';
  if (!list.length) return o + '<div class="sub">Aucun emploi sur la période.</div></div>';
  if (U.empColsOpen) o += '<div class="chips" style="margin-bottom:10px">' + EMP_COLS.map(([k, l, sub]) => '<button class="tog' + (cols.includes(k) ? ' on' : '') + '" style="height:34px;font-size:12px" data-a="empCol" data-k="' + k + '">' + l + (sub ? ' ' + sub : '') + '</button>').join('') + '</div>';
  o += '<div class="tbl"><table class="t te"><thead><tr><th>Employeur</th>' + cols.map(k => { const c = EMP_COLS.find(x => x[0] === k); return colTh(k, c[1], c[2]); }).join('') + '</tr></thead><tbody>';
  for (const [n, e] of list) o += '<tr' + (n === CSN ? ' class="csr"' : '') + '><td>' + esc(n) + '</td>' + cols.map(k => cellH(k, e[k], fmt)).join('') + '</tr>';
  o += '<tr class="tot"><td>Total</td>' + cols.map(k => cellH(k, tot[k], fmt)).join('') + '</tr></tbody></table></div><div class="foot">Glisse le tableau, ou tourne ton téléphone, pour voir toutes les colonnes.<br>Le net imposable par employeur se reporte sur ta déclaration de revenus.</div></div>';
  return o;
}
function revYearsH(sim, ms, years) {
  const f = S.p.revYears; let ys = years.slice(); if (f === '10') ys = ys.slice(-10); if (f === '5') ys = ys.slice(-5);
  const Y = ys.map(y => {
    const rows = Array.from({length:12}, (_, k) => revRow(y + '-' + String(k + 1).padStart(2, '0'), sim, ms));
    const o = {y, rows, complete: !rows.some(r => r.fut || r.cur), futRev: rows.filter(r => r.fut).reduce((s, r) => s + r.rev, 0) + rows.filter(r => r.cur).reduce((s, r) => s + r.rev - r.salTD - r.are, 0)};
    for (const k of new Set([...REV_COLS.map(c => c[0]), 'net', 'cs', 'are', 'rev', 'autreS'])) o[k] = sumRows(rows, k);
    o.cap = rows.some(r => r.cap);
    o.solde = impSolde(y, sim).solde; // reste à payer de l'année (revenus payés dans l'année)
    return o;
  });
  const cy = +CURYM.slice(0,4), C = Y.find(x => x.y === cy) || Y[Y.length-1], P0 = Y.find(x => x.y === C.y - 1);
  const comp = Y.filter(x => x.complete), avg = comp.length ? comp.reduce((s, x) => s + x.rev, 0) / comp.length : 0;
  const best = Y.slice().sort((a, b) => b.rev - a.rev)[0];
  let o = '<div class="card">' + revSumHdr() + '<div class="g2">';
  o += '<div class="kf"><b class="n">' + fE(C.rev) + '</b><span>revenu net ' + C.y + (P0 && P0.rev ? ' · ' + (C.rev / P0.rev - 1 >= 0 ? '+' : '−') + fN(Math.abs(C.rev / P0.rev - 1) * 100) + ' %' : '') + '</span></div>';
  o += '<div class="kf"><b class="n">' + fE(avg) + '</b><span>moyenne par an (' + plural(comp.length, 'année complète', 'années complètes') + ')</span></div>';
  o += '<div class="kf"><b class="n">' + (best ? best.y : '—') + '</b><span>meilleure année · ' + fE(best ? best.rev : 0) + '</span></div>';
  o += '<div class="kf"><b class="n">' + Y.length + ' an' + (Y.length > 1 ? 's' : '') + '</b><span>période couverte · ' + Y[0].y + '–' + Y[Y.length-1].y + '</span></div></div>';
  const sel = Y.find(x => x.y === U.revYSel) || null;
  if (sel) { const pv = Y.find(x => x.y === sel.y - 1); o += '<div class="det"><div class="row"><b class="sp">' + sel.y + '</b><b class="n">' + fE(sel.rev) + '</b></div><div class="sub" style="margin-top:4px">salaire net ' + fE(sel.net + sel.cs) + (sel.cs ? ' (dont congés spect. ' + fE(sel.cs) + ')' : '') + ' · allocation nette ' + fE(sel.are) + (sel.futRev > 0 ? ' · dont prévision ' + fE(sel.futRev) : '') + (pv && pv.rev ? ' · ' + (sel.rev / pv.rev - 1 >= 0 ? '+' : '−') + fN(Math.abs(sel.rev / pv.rev - 1) * 100) + ' % vs ' + pv.y : '') + '</div></div>'; }
  const mx = Math.max(1, ...Y.map(x => x.rev)) / .84, T0 = k => Y.reduce((s, x) => s + (x[k] || 0), 0);
  o += '<div class="chart" style="padding-left:0"><div style="position:relative;height:190px"><div class="bars">';
  for (const x of Y) {
    const fut = Math.max(0, x.futRev), done = x.rev - fut, cs = Math.max(0, Math.min(x.cs || 0, done - x.are)), au = Math.max(0, Math.min(x.autreS || 0, done - x.are - cs)), doneSal = Math.max(0, done - x.are - cs - au), tot = Math.max(0, x.rev) || 1;
    const sg = (v, c) => v > 0 ? '<div style="height:' + (v / tot * 100) + '%;background:' + c + '"></div>' : '';
    o += '<div class="bc' + (sel && sel.y === x.y ? ' sel' : sel ? ' dim' : '') + '" data-a="revYearBar" data-y="' + x.y + '" role="button" aria-label="' + x.y + ' : ' + fE(x.rev) + '"><span class="tp" style="bottom:calc(' + (x.rev / mx * 100) + '% + 2px)">' + fN(x.rev / 1000, x.rev < 10000 ? 1 : 0) + '</span><div class="stk" style="height:' + (Math.max(0, x.rev) / mx * 100) + '%">' + sg(fut, 'var(--pale2)') + sg(au, 'var(--c-fac)') + sg(x.are, 'var(--vio)') + sg(cs, CS_COL) + sg(doneSal, 'var(--acc)') + '</div></div>';
  }
  o += '</div></div><div class="xl">' + Y.map(x => '<span class="' + (sel && sel.y === x.y ? 'on' : '') + '">' + (Y.length > 8 ? '\'' + String(x.y).slice(2) : x.y) + '</span>').join('') + '</div></div>';
  o += '<div class="legend"><span><i style="background:var(--acc)"></i>salaires</span>' + (T0('cs') ? '<span><i style="background:' + CS_COL + '"></i>congés spectacles</span>' : '') + '<span><i style="background:var(--vio)"></i>ARE</span>' + (T0('autreS') ? '<span><i style="background:var(--c-fac)"></i>factures</span>' : '') + '<span><i style="background:var(--pale2)"></i>à venir</span><span>montants en milliers d\'euros</span></div></div>';
  const T = k => Y.reduce((s, x) => s + x[k], 0);
  const avgRow = {label: 'Moyenne / an'}; for (const [k] of REV_COLS) avgRow[k] = comp.length ? comp.reduce((s, x) => s + x[k], 0) / comp.length : 0;
  const tb = revTable('Revenus par année', Y.map(x => ({...x, label: String(x.y), cls: x.y > cy ? 'bleu' : '', act: 'revYearRow', key: x.y})), [avgRow], T, true);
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
  document.body.appendChild(t);
  const r = th.getBoundingClientRect(), w = Math.min(280, innerWidth - 24), x = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2));
  t.style.width = w + 'px'; t.style.left = x + 'px'; t.style.top = (r.bottom + scrollY + 6) + 'px';
  setTimeout(() => document.addEventListener('pointerdown', function cl(e) { if (e.target.closest('#ctip')) return; document.removeEventListener('pointerdown', cl, true); if (!e.target.closest('[data-a="colTip"]')) t.remove(); }, true), 0);
}
