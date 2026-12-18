'use strict'; // 507 · Écran Admin (page interne « droits ») : onglets France Travail, Congés Spectacles, simulation (voir CARTE.md)
// ===================================================================
// DROITS
// ===================================================================
// V21 : Admin en 3 onglets ; la simulation est une page à part (ouverte par « Simuler un examen anticipé »)
const DTABS = [['ft', 'France Travail'], ['fisc', 'Impôts'], ['cs', 'Congés Spectacles']];
const DTAB_OLD = {statut: 'ft', admin: 'ft'};
PAGES.droits = function () {
  if (DTAB_OLD[U.droitsTab] || !U.droitsTab) U.droitsTab = 'ft';
  const t = U.droitsTab, {info, sim} = calc();
  if (t === 'simu') return '<div class="row" style="margin:4px 0 12px;gap:10px"><button class="ib" data-a="dtab" data-v="ft" aria-label="Retour">' + I.left + '</button><h1 class="pt sp" style="margin:0;font-size:22px">Simuler un examen anticipé</h1>' + pageInfo('simu') + '</div><div id="dw">' + droitsSimu(info) + '</div>';
  const i = Math.max(0, DTABS.findIndex(x => x[0] === t)), from = U.dtFrom == null ? i : U.dtFrom;
  let o = '<div class="row" style="margin:4px 0 12px"><h1 class="pt sp" style="margin:0">Admin</h1>' + pageInfo(t) + '</div><div class="seg sego" id="dseg"><i class="ind" data-from="' + from + '" data-to="' + i + '"></i>' + DTABS.map(([v, l]) => '<button data-a="dtab" data-v="' + v + '" class="' + (v === t ? 'on' : '') + '">' + l + '</button>').join('') + '</div><div style="height:12px"></div>';
  o += '<div id="dw" data-anim>' + (t === 'fisc' ? droitsFisc() : t === 'cs' ? droitsCs() : notifCardH() + droitsStatut(info, sim)) + '</div>';
  return o;
};
// bouton d'import en pointillé (V21)
const impBtnH = (a, sub) => '<button class="pimp" data-a="' + a + '">' + I.doc + '<span class="sp"><b>Importer un PDF ou une capture</b><span>' + sub + '</span></span>' + I.right + '</button>';
// V22.18 (#8) seule la dernière saisie s'affiche ; une ligne « Historique » déplie les précédentes
function histH(k, rows) {
  if (rows.length < 2) return rows.join('');
  const op = !!(U.histOpen || {})[k];
  return rows[0] + '<button class="li hrow" data-a="histTog" data-k="' + k + '" aria-expanded="' + op + '"><span class="sp">Historique · ' + plural(rows.length - 1, 'saisie précédente', 'saisies précédentes') + '</span>' + I.right.replace('<svg', '<svg style="transform:rotate(' + (op ? -90 : 90) + 'deg)"') + '</button>' + (op ? '<div class="hlist">' + rows.slice(1).join('') + '</div>' : '');
}
function notifCardH() {
  let o = '<div class="card"><h3>France Travail</h3>' + impBtnH('pdfNotif', 'Notification d\'admission ARE');
  o += histH('notif', rightsSorted().reverse().map(R => { const aj = rightAJ(R); return '<button class="li" data-a="rightEdit" data-id="' + R.id + '"><div class="sp"><b>Indemnisation du ' + fD(R.debut) + '</b><span>' + (R.cat || 'annexe non précisée') + (R.fct ? ' · anniversaire ' + fD(addYear(R.fct)) : '') + '</span></div><span class="v">' + (aj ? fE(aj.net, 2) : '—') + '</span></button>'; }));
  return o + '<button class="btn o w addb" data-a="rightEdit">+ Saisir une notification à la main</button></div>';
}
function droitsFisc() {
  let o = '<div class="card"><h3>Taux d\'imposition</h3>';
  // #176 un interrupteur « transmis » par ligne de taux
  o += histH('taux', [...S.taux].sort((a, b) => a.d < b.d ? 1 : -1).map(t => { const on = t.tr !== 'non'; return '<div class="li tli"><button class="sp tlb" data-a="tauxEdit" data-id="' + t.id + '"><b>' + fN(num(t.t), 1) + ' %</b><span>depuis le ' + fD(t.d) + '</span></button><button class="swl tsw" data-a="tauxTr" data-id="' + t.id + '" role="switch" aria-checked="' + on + '" aria-label="Taux transmis"><span class="sw' + (on ? ' on' : '') + '"><i></i></span>' + (on ? 'transmis' : 'neutre') + '</button></div>'; }));
  if (tauxDue()) o += '<div class="txdue" style="margin-top:8px"><span><b>Nouveau taux à saisir</b> · il s\'applique à partir du 1er septembre</span></div>';
  o += '<button class="btn o w addb" data-a="tauxEdit">+ Ajouter un taux d\'imposition</button>';
  o += '<div class="sub" style="margin-top:8px">Active « transmis » si ce taux est transmis à tes employeurs et à France Travail. Sinon, ils appliquent le taux neutre et la différence s\'ajoute au solde de ton impôt. Ce choix se fait sur <a href="https://www.impots.gouv.fr" target="_blank" rel="noopener">impots.gouv.fr</a>.</div></div>';
  o += '<div class="card"><h3>Taux de CSG</h3>';
  if (!S.csgs.length) o += '<div class="row sub"><span class="sp">Par défaut (Réglages)</span><span>taux ' + ({plein:'plein', reduit:'réduit', exo:'exonéré'}[S.p.csg] || 'plein') + '</span></div>';
  o += histH('csg', [...S.csgs].sort((a, b) => a.d < b.d ? 1 : -1).map(t => '<button class="li" data-a="csgEdit" data-id="' + t.id + '"><div class="sp">depuis le ' + fD(t.d) + '</div><span class="v" style="font-size:14px">' + ({plein:'taux plein', reduit:'taux réduit', exo:'exonéré'}[t.t] || t.t) + '</span></button>'));
  o += '<button class="btn o w addb" data-a="csgEdit">+ Ajouter un taux de CSG</button></div>';
  return o + aeAdminH();
}
function droitsCs() {
  let o = '<div class="card"><h3>Audiens · Congés Spectacles</h3>' + impBtnH('pdfCs', 'Attestation de paiement Audiens');
  o += histH('cs', csSorted().map(c => { const bs = c.bul || [], net = bs.reduce((x, y) => x + num(y.net), 0), nr = bs.filter(y => y.recv).length, pd = csPay(c); return '<button class="li" data-a="csEdit" data-id="' + c.id + '"><div class="sp"><b>' + (pd ? 'Session payée le ' + fD(pd) : 'Session sans date') + '</b><span>' + plural(bs.length, 'bulletin', 'bulletins') + ' · ' + (nr === bs.length ? 'virements reçus ✓' : plural(bs.length - nr, 'virement à saisir', 'virements à saisir')) + '</span></div><span class="v">' + fE(net) + '</span></button>'; })); /* #151 */
  return o + '<button class="btn o w addb" data-a="csEdit">+ Ajouter un relevé Audiens</button></div>';
}
function slideSeg() {
  const seg = document.querySelector('#dseg'); if (!seg) return; const ind = seg.querySelector('.ind'), bs = seg.querySelectorAll('button');
  const place = k => { const b = bs[k]; if (b) { ind.style.width = b.offsetWidth + 'px'; ind.style.transform = 'translateX(' + (b.offsetLeft - 4) + 'px)'; } };
  ind.style.transition = 'none'; place(+ind.dataset.from); void ind.offsetWidth; ind.style.transition = '';
  U.dtFrom = null; requestAnimationFrame(() => place(+ind.dataset.to));
}
function droitsGo(d, tab) {
  const i = DTABS.findIndex(x => x[0] === U.droitsTab), j = tab ? DTABS.findIndex(x => x[0] === tab) : Math.max(0, Math.min(2, i + d));
  if (j === i || j < 0 || i < 0) return;
  U.dtFrom = i; U.droitsTab = DTABS[j][0]; U.anim = j > i ? 'R' : 'L'; U.animW = 'droits';
  renderPage(); runAnim(); window.scrollTo(0, 0);
}
// carte « Heures retenues » (Admin › France Travail) et diapo Statut de l'accueil : même contenu
function hoursBodyH(ex) {
  let o = '<div><span class="n hbig">' + fN(ex.total) + ' h</span> <span class="sub">du ' + fDn(ex.lo === -Infinity ? ex.F - 364 : ex.lo) + ' au ' + fDn(ex.F) + '</span></div>' + hBarH(ex);
  if (ex.status !== 'acquis') o += '<div class="small" style="margin-top:8px;color:var(--amb-t)">' + (ex.total >= 507 ? 'Il manque ' + fN(507 - ex.done) + ' h effectuées : acquis si tes contrats prévus se réalisent.' : 'Pas encore : il manque ' + fN(507 - ex.total) + ' h' + (ex.cat === 'artiste' ? ', soit ' + plural(Math.ceil((507 - ex.total) / 12), 'cachet') : '') + '.') + '</div>';
  const pm = plafondMonth(ex);
  return o + '<div class="sub" style="margin-top:8px">' + (ex.cat === 'artiste' ? 'Artiste (annexe 10)' : 'Technicien (annexe 8)') + ' : 507 h demandées sur 365 jours.' + (pm ? ' Atteintes en ' + monthName(pm) + ' ' + pm.slice(0,4) + '.' : '') + '</div>';
}
// V21 rappel du nouveau taux d'imposition : d'août jusqu'à la saisie d'un taux daté à partir du 1er septembre de l'année
function tauxDue() { const y = +CURYM.slice(0, 4), m = +CURYM.slice(5, 7), r = m >= 8 ? y : y - 1; return !(S.taux || []).some(t => (t.d || '') >= r + '-09-01'); }
// V21 franchise restante (carte Droit en cours) : la partie orange restante est collée à droite et se vide depuis la gauche ; détail replié
function frRowH(R, F0, sim, lo, hi, left) {
  const past = Object.entries(sim).filter(([m]) => m < CURYM && ymFirst(m) >= lo && ymLast(m) <= hi).map(([, x]) => x);
  const used = k => past.reduce((s, x) => s + (x[k] || 0), 0);
  const FR = [['Congés payés', F0.fcp, used('fc')], ['Salaires', F0.fsal, used('fs')], ['Délai d\'attente', F0.wait, used('fw')], ['Spécifique', F0.fspe, used('fsp')]].filter(x => x[1] > 0);
  const T = FR.reduce((s, x) => s + x[1], 0), open = !!U.frOpen;
  let o = '<div class="frr"><button class="frh" data-a="frTog" aria-expanded="' + open + '"><span class="sp">Franchise restante</span><b>' + plural(left, 'jour') + '</b>' + (T ? (open ? I.up : I.down) : '') + '</button>';
  o += '<div class="frb"><b style="width:' + (T ? Math.min(100, left / T * 100) : 0) + '%"></b></div>';
  if (T) o += '<div class="sub" style="font-size:12px;margin-top:6px">' + plural(left, 'jour restant', 'jours restants') + ' sur ' + T + ' · la barre se vide à mesure que la franchise s\'écoule</div>';
  if (T && open) o += '<div class="frd bl">' + FR.map(([l, tot, u]) => { const r = tot - Math.min(tot, u); return '<div class="kv"><span>' + l + '</span><span>' + r + ' j restant' + (r > 1 ? 's' : '') + ' sur ' + tot + '</span></div>'; }).join('') + '</div>';
  return o + '</div>';
}
function plafondMonth(ex) {
  const M = hoursByMonth(ex.lo === -Infinity ? ex.F - 364 : ex.lo, ex.F); let c = 0;
  for (const m of Object.keys(M).sort()) { c += M[m].d + M[m].p; if (c >= 507) return m; }
  return null;
}
function droitsStatut(info, sim) {
  const N = info.next;
  let o = '';
  if (N) {
    const ex = N.ex, sc = Math.max(507, ex.total) || 507;
    o += '<div class="card"><div class="ct"><span>Heures retenues</span>' + hPill(ex) + '</div>' + hoursBodyH(ex) + '</div>';
    const a = N.aj, prevAJ = info.aj0 ? info.aj0.net : 0;
    o += '<div class="card"><h3>Prochain droit</h3><div class="g2"><div class="kt"><b>' + fE(a.net, 2) + '</b><span>nets par jour</span></div><div class="kt"><b>' + fD(N.debut) + '</b><span>début d\'indemnisation</span></div><div class="kt"><b>' + fD(N.end) + '</b><span>fin d\'indemnisation</span></div><div class="kt"><b>' + N.fr.total + ' j</b><span>franchises · ' + (N.fr.cpRate + N.fr.salRate) + ' j / mois</span></div></div>';
    o += '<div class="bl" style="margin-top:10px"><div class="kv"><span>Fin de contrat retenue</span><span>' + fD(N.fct) + '</span></div><div class="kv"><span>AJ brute avant cotisations</span><span>' + fE(a.brute, 2) + '</span></div><div class="kv"><span>Salaire de référence</span><span>' + fE(ex.sr) + '</span></div><div class="kv"><span>Heures retenues</span><span>' + fN(ex.total) + ' h</span></div>' + (prevAJ ? '<div class="kv"><span>Évolution vs droit actuel</span><span>' + (a.net / prevAJ - 1 >= 0 ? '+' : '−') + fN(Math.abs(a.net / prevAJ - 1) * 100, 1) + ' %</span></div>' : '') + '<div class="kv"><span>Franchise congés payés</span><span>' + N.fr.fcp + ' j (' + N.fr.cpRate + ' j/mois)</span></div><div class="kv"><span>Franchise salaires</span><span>' + N.fr.fsal + ' j (sur 8 mois)</span></div><div class="kv"><span>Délai d\'attente</span><span>7 j</span></div></div>';
    o += '<button class="btn s w o" style="margin-top:10px" data-a="dtab" data-v="simu">Simuler un examen anticipé ›</button></div>';
  }
  o += '<div class="card"><h3><span>Tes droits dans le temps' + infoBtn('frise') + '</span></h3>' + friseH(info) + '</div>';
  if (N && info.after) {
    const ex2 = info.after.ex, sc = Math.max(507, ex2.total);
    const after = S.acts.some(a => a.type === 'emploi' && a.start && D(a.start) > D(N.fct));
    o += '<div class="card"><div class="ct"><span>Réadmission</span><span class="pill ' + (ex2.total >= 507 ? 'ok' : 'amb') + '">' + (ex2.total >= 507 ? 'à venir' : 'incertaine') + '</span></div><div class="sub">Au ' + fD(N.end) + ', France Travail réexaminera tes heures depuis le ' + fDn(D(N.fct) + 1) + '. Il faudra de nouveau 507 h.</div>';
    o += '<div class="gauge" style="margin-top:10px;height:18px"><b style="width:' + (ex2.done / sc * 100) + '%;background:var(--ink)"></b><b style="width:' + (ex2.plan / sc * 100) + '%;background:var(--pale)"></b><i class="mk" style="left:' + (507 / sc * 100) + '%"></i></div><div class="sub" style="margin-top:4px">' + fN(ex2.total) + ' h sur 507 entre le ' + fDn(D(N.fct) + 1) + ' et le ' + fD(N.end) + '</div>';
    if (!after) o += '<div class="small" style="margin-top:8px;padding:8px 12px;border-radius:10px;background:var(--amb-l);color:var(--amb-t2)">Aucune activité saisie après le ' + fD(N.fct) + '</div>';
    o += '</div>';
  }
  if (info.R0) {
    const R = info.R0, aj = info.aj0, lo = D(R.debut), hi = info.ann || lo;
    let paid = 0, fut = 0; for (const [ym, s] of Object.entries(sim)) { if (ymFirst(ym) > hi || ymLast(ym) < lo) continue; if (ym < CURYM) paid += s.jours; else fut += s.jours; }
    const t = paid + fut || 1;
    const l2 = [ymAdd(CURYM, -2), ymAdd(CURYM, -1)].map(m => capF(monthName(m)) + ' : ' + ((sim[m] || {}).jours ? plural((sim[m] || {}).jours, 'jour indemnisé', 'jours indemnisés') : 'aucun jour indemnisé')).join(' · ');
    const F0 = rightFr(R), left = Math.max(0, F0.wait + F0.fcp + F0.fsal + F0.fspe - Object.entries(sim).filter(([m]) => m < CURYM && ymFirst(m) >= lo && ymLast(m) <= hi).reduce((s, [, x]) => s + x.fw + x.fc + x.fs + (x.fsp || 0), 0)), endFr = frLeftAt(hi);
    const jd = m => (sim[m] || {}).jours ? plural((sim[m] || {}).jours, 'jour') : 'aucun jour';
    o += '<div class="card"><div class="ct"><span>Droit en cours</span><b class="n" style="font-size:15px;white-space:nowrap">' + (aj ? fE(aj.net, 2) + ' / j' : 'sans allocation') + '</b></div>';
    o += '<div class="prog" style="height:12px;display:flex"><b style="position:static;width:' + (paid / t * 100) + '%;background:var(--ink);border-radius:6px 0 0 6px"></b><b style="position:static;width:' + (fut / t * 100) + '%;background:var(--pale);border-radius:0 6px 6px 0"></b></div>';
    o += '<div class="row tiny" style="margin:6px 0 10px;gap:12px;color:var(--t2)"><span style="display:inline-flex;align-items:center;gap:5px"><i style="width:10px;height:10px;border-radius:3px;background:var(--ink)"></i>versés</span><span style="display:inline-flex;align-items:center;gap:5px"><i style="width:10px;height:10px;border-radius:3px;background:var(--pale)"></i>à venir</span></div>';
    o += '<div class="bl"><div class="kv"><span>Versés depuis le ' + fDM(R.debut) + '</span><b>' + plural(paid, 'jour') + '</b></div><div class="kv"><span>À venir</span><b>' + plural(fut, 'jour') + '</b></div><div class="kv"><span>Fin du droit</span><b>' + fDn(hi) + '</b></div></div>' + frRowH(R, F0, sim, lo, hi, left) + '<div class="bl">' + (endFr && endFr.days ? '<div class="kv"><span>À rembourser en fin de droit</span><b style="color:var(--red)">~' + fE(endFr.amount, 2) + '</b></div>' : '') + '</div>';
    o += '</div>';
  }
  if (!info.R0 && !S.acts.length) o += '<div class="card sub">Saisis tes contrats et ta notification France Travail (en haut de cette page) pour voir tes droits.</div>';
  return o;
}
function droitsSimu(info) {
  const N = info.next;
  let o = '';
  o += '<div class="card"><h3>Comparer les examens</h3>';
  if (N) {
    const X = anticipatedNow(info);
    const frH = fr => '<div class="bl" style="margin-top:6px"><div class="kv"><span>Franchises</span><b>' + fr.total + ' j</b></div><div class="kv"><span>· congés payés</span><span>' + fr.fcp + ' j</span></div><div class="kv"><span>· salaires</span><span>' + fr.fsal + ' j</span></div><div class="kv"><span>· délai d\'attente</span><span>' + fr.wait + ' j</span></div></div>';
    const remb = day => { const r = frLeftAt(day); return '<div class="kv" style="margin-top:6px"><span>À rembourser à France Travail</span><b class="n"' + (r && r.amount ? ' style="color:var(--red)"' : '') + '>' + (r && r.amount ? '~' + fE(r.amount, 2) : '0 €') + '</b></div>'; };
    const box = (t, sub, aj, ok, fr, day) => '<div class="li" style="display:block;cursor:default"><div class="row" style="align-items:baseline"><b class="sp">' + t + '</b><b class="n" style="white-space:nowrap;font-size:17px">' + (ok ? fE(aj, 2) + '<span class="sub" style="font-weight:400"> /j</span>' : '—') + '</b></div><div class="sub" style="margin-top:3px;line-height:1.45">' + sub + '</div>' + (ok ? frH(fr) + remb(day) : '<div class="small" style="color:var(--amb-t);margin-top:6px">moins de 507 h : pas de droit à cette date</div>') + '</div>';
    o += '<div class="cmp1">' + box('À date anniversaire', 'Fin de contrat le ' + fD(N.fct) + ' · ' + fN(N.ex.total) + '\u00a0h<br>Indemnisé du ' + fD(N.debut) + ' au ' + fD(N.end), N.aj.net, N.ex.total >= 507, N.fr, D(N.debut) - 1);
    if (X) o += box('Examen anticipé', 'Arrêté au dernier contrat, le ' + fD(X.F) + ' · ' + fN(X.ex.total) + '\u00a0h<br>Indemnisé du ' + fD(X.debut) + ' au ' + fD(X.end), X.aj.net, X.ex.total >= 507, X.fr, D(X.debut) - 1);
    else o += '<div class="li" style="display:block;cursor:default"><b>Examen anticipé</b><div class="sub">Aucun contrat effectué depuis le début de la période.</div></div>';
    o += '</div>';
    if (X && X.ex.total >= 507 && N.ex.total >= 507) { const dlt = X.aj.net - N.aj.net; o += '<div class="sub" style="margin-top:4px">L\'examen anticipé démarre ' + plural(Math.max(0, D(N.debut) - D(X.debut)), 'jour') + ' plus tôt, avec une allocation ' + (dlt >= 0 ? 'supérieure de ' : 'inférieure de ') + fE(Math.abs(dlt), 2) + ' par jour.</div>'; }
  } else o += '<div class="sub">Pas encore de contrat.</div>';
  o += '</div>';
  // évolution de l'AJ
  const cat = U.simAnn || (N ? N.cat : 'technicien');
  if (U.simH == null) U.simH = Math.max(507, Math.min(2000, Math.round(N ? N.ex.total : 507)));
  if (U.simSR == null) U.simSR = Math.max(5000, Math.min(80000, Math.round(N && N.ex.sr ? N.ex.sr : 20000)));
  const c = ajCalc(U.simSR, U.simH, cat);
  const h0 = Math.max(507, Math.min(2000, Math.round(N ? N.ex.total : 507))), s0 = Math.max(5000, Math.min(80000, Math.round(N && N.ex.sr ? N.ex.sr : 20000))), c0 = N ? N.cat : 'technicien';
  const moved = U.simH !== h0 || U.simSR !== s0 || cat !== c0;
  o += '<div class="card"><h3><span>Simulation de l\'allocation</span>' + (moved ? '<button class="simrst" data-a="simReset"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>Valeurs actuelles</button>' : '') + '</h3><div style="max-width:260px">' + segH('simAnn', [['technicien', '8 · technicien'], ['artiste', '10 · artiste']], cat, 'data-a="useg"') + '</div>';
  o += '<div class="fld" style="margin-top:12px"><label>Heures · <b class="n" id="simHl" style="color:var(--ink);font-size:14px">' + fN(U.simH) + '</b></label><input type="range" min="507" max="2000" step="1" value="' + U.simH + '" data-a2="simH" aria-label="Heures"><div class="row tiny" style="color:var(--t3);margin-top:2px"><span class="sp">507 h</span><span>max 2000 h</span></div></div>';
  o += '<div class="fld"><label>Salaire de référence · <b class="n" id="simSRl" style="color:var(--ink);font-size:14px">' + fE(U.simSR) + '</b></label><input type="range" min="5000" max="80000" step="100" value="' + U.simSR + '" data-a2="simSR" aria-label="Salaire de référence"></div>';
  o += '<div class="g2"><div class="fld"><label for="simHn">Heures (saisie)</label><input id="simHn" class="inp" inputmode="decimal" data-a2="simHn" value="' + U.simH + '"></div><div class="fld"><label for="simSRn">Salaire de référence (€)</label><input id="simSRn" class="inp" inputmode="decimal" data-a2="simSRn" value="' + U.simSR + '"></div></div>';
  o += '<label class="chk"><input type="checkbox" data-a2="simKeep"' + (U.simKeep ? ' checked' : '') + '> Figer le taux horaire (' + fE(U.simKeep && U.simRate ? U.simRate : U.simSR / U.simH, 2) + '/h)</label>';
  o += '<div class="card dark" style="margin:10px 0 0"><div class="n" id="simNet" style="font-size:30px;font-weight:700">' + fE(c.net, 2) + '</div><div style="color:#C5CCD6;font-size:13px">nets par jour avant impôt</div><div style="margin-top:8px;font-size:17px;font-weight:600"><span id="simMo">~' + fE(c.net * 30) + '</span> par mois <span style="color:#C5CCD6;font-size:13px;font-weight:400">(× 30 jours)</span></div></div></div>';
  return o;
}

// #156 pastille calendrier qui ouvre un choix natif
function selPill(k, opts, val) {
  const cur = opts.find(x => String(x[0]) === String(val)) || opts[0] || ['', ''];
  return '<label class="selp">' + CAL_I + '<span>' + cur[1] + ' ▾</span><select data-a2="' + k + '" aria-label="Période">' + opts.map(([v, l]) => '<option value="' + v + '"' + (String(v) === String(cur[0]) ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></label>';
}
