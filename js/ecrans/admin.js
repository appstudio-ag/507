'use strict'; // 507 · Écran Admin (page interne « droits ») : onglets France Travail, Congés Spectacles, simulation (voir CARTE.md)
// ===================================================================
// DROITS
// ===================================================================
// V21 : Admin en 3 onglets ; la simulation est une page à part (ouverte par « Simuler un examen anticipé »)
const DTABS = [['ft', 'France Travail'], ['fisc', 'Taux d\'impôt'], ['cs', 'Congés Spectacles']];
const DTAB_OLD = {statut: 'ft', admin: 'ft'};
PAGES.droits = function () {
  if (DTAB_OLD[U.droitsTab] || !U.droitsTab) U.droitsTab = 'ft';
  const t = U.droitsTab, {info, sim} = calc();
  if (t === 'simu') return '<div class="row" style="margin:4px 0 12px;gap:10px"><button class="ib" data-a="dtab" data-v="ft" aria-label="Retour">' + I.left + '</button><h1 class="pt sp" style="margin:0;font-size:22px">Simuler un examen anticipé</h1>' + pageInfo('simu') + '</div><div id="dw">' + droitsSimu(info) + '</div>';
  const i = Math.max(0, DTABS.findIndex(x => x[0] === t)), from = U.dtFrom == null ? i : U.dtFrom;
  let o = '<div class="row" style="margin:4px 0 12px"><h1 class="pt sp" style="margin:0">Admin</h1>' + pageInfo(t) + '</div><div class="seg sego" id="dseg"><i class="ind" data-from="' + from + '" data-to="' + i + '"></i>' + DTABS.map(([v, l]) => '<button data-a="dtab" data-v="' + v + '" class="' + (v === t ? 'on' : '') + '">' + l + '</button>').join('') + '</div><div style="height:12px"></div>';
  o += '<div id="dw" data-anim>' + (t === 'fisc' ? droitsFisc() : t === 'cs' ? droitsCs() : notifCardH(info) + tropCardH(info) + droitsStatut(info, sim)) + '</div>';
  return o;
};
// bouton d'import en pointillé (V21)
const impBtnH = (a, t, sub) => '<button class="pimp" data-a="' + a + '">' + I.doc + '<span class="sp"><b>' + t + '</b><span>' + sub + '</span></span>' + I.right + '</button>';
// V22.18 (#8) seule la dernière saisie s'affiche ; une ligne « Historique » déplie les précédentes
function histH(k, rows) {
  if (rows.length < 2) return rows.join('');
  const op = !!(U.histOpen || {})[k];
  return rows[0] + '<button class="li hrow" data-a="histTog" data-k="' + k + '" aria-expanded="' + op + '"><span class="sp">Historique · ' + plural(rows.length - 1, 'saisie précédente', 'saisies précédentes') + '</span>' + I.right.replace('<svg', '<svg style="transform:rotate(' + (op ? -90 : 90) + 'deg)"') + '</button>' + (op ? '<div class="hlist">' + rows.slice(1).join('') + '</div>' : '');
}
function notifCardH(info) {
  let o = '<div class="card"><h3>' + titI('ft', 'France Travail') + '</h3>' + impBtnH('pdfNotif', 'Importer mon ARE', 'Notification d\'admission France Travail');
  o += histH('notif', rightsSorted().reverse().map(R => { const aj = rightAJ(R); return '<button class="li" data-a="rightEdit" data-id="' + esc(R.id) + '"><div class="sp"><b>Indemnisation du ' + fD(R.debut) + '</b><span>' + esc(R.cat || 'annexe non précisée') + (R.fct ? ' · anniversaire ' + fD(addYear(R.fct)) : '') + '</span></div><span class="v">' + (aj ? fC(aj.net) + '<small>par jour<br>avant impôt</small>' : '—') + '</span></button>'; }));
  return o + '<button class="btn o w addb" data-a="rightEdit">+ Saisir une notification à la main</button>' + tropBtnH(info) + '</div>';
}
function droitsFisc() {
  let o = '<div class="card"><h3>' + titI('imp', 'Taux d\'imposition') + '</h3>';
  // #176 un interrupteur « transmis » par ligne de taux
  o += histH('taux', [...S.taux].sort((a, b) => a.d < b.d ? 1 : -1).map(t => { const on = t.tr !== 'non'; return '<div class="li tli"><button class="sp tlb" data-a="tauxEdit" data-id="' + esc(t.id) + '"><b>' + fN(num(t.t), 1) + ' %</b><span>depuis le ' + fD(t.d) + '</span></button><button class="swl tsw" data-a="tauxTr" data-id="' + esc(t.id) + '" role="switch" aria-checked="' + on + '" aria-label="Taux transmis"><span class="sw' + (on ? ' on' : '') + '"><i></i></span>' + (on ? 'transmis' : 'neutre') + '</button></div>'; }));
  o += tauxDouteH();
  if (tauxDue()) o += '<div class="txdue" style="margin-top:8px"><span><b>Nouveau taux à saisir</b> · il s\'applique à partir du 1er septembre</span></div>';
  o += '<button class="btn o w addb" data-a="tauxEdit">+ Ajouter un taux d\'imposition</button>';
  o += '<div class="sub" style="margin-top:8px">Active « transmis » si ce taux est transmis à tes employeurs et à France Travail. Sinon, ils appliquent le taux neutre et la différence s\'ajoute au solde de ton impôt. Ce choix se fait sur <a href="https://www.impots.gouv.fr" target="_blank" rel="noopener">impots.gouv.fr</a>.</div></div>';
  o += vsCardH(); // V24 versements libres
  o += '<div class="card"><h3>Taux de CSG</h3>';
  const csgN = {plein: 'taux plein', reduit: 'taux réduit', exo: 'exonéré'}, Rc = calc().info.R0, cD = Rc && csgN[Rc.csg] && Rc.csg !== curCSG();
  if (!S.csgs.length) o += '<div class="row sub"><span class="sp">Sans autre indication</span><span>taux plein</span></div>';
  o += histH('csg', [...S.csgs].sort((a, b) => a.d < b.d ? 1 : -1).map(t => '<button class="li" data-a="csgEdit" data-id="' + esc(t.id) + '"><div class="sp">' + (t.d < '2001' ? 'au départ' : 'depuis le ' + fD(t.d)) + '</div><span class="v" style="font-size:14px">' + (csgN[t.t] || esc(t.t)) + '</span></button>'));
  if (cD) o += '<div class="sub" style="margin:8px 0">Ta notification du droit du ' + fD(Rc.debut) + ' indique « ' + csgN[Rc.csg] + ' » : c\'est elle qui compte pour ce droit.</div>'; // V25.6 le dire : la notification passe avant ce réglage
  o += '<button class="btn o w addb" data-a="csgEdit">+ Ajouter un taux de CSG</button></div>';
  return o + aeAdminH();
}
function droitsCs() {
  let o = '<div class="card"><h3>' + titI('cs', 'Audiens · Congés Spectacles') + '</h3>' + impBtnH('pdfCs', 'Importer mes congés spectacles', 'Attestation de paiement Audiens');
  o += histH('cs', csSorted().map(c => { const bs = c.bul || [], net = bs.reduce((x, y) => x + num(y.net), 0), nr = bs.filter(y => y.recv).length, pd = csPay(c); return '<button class="li" data-a="csEdit" data-id="' + esc(c.id) + '"><div class="sp"><b>' + (pd ? 'Session payée le ' + fD(pd) : 'Session sans date') + '</b><span>' + plural(bs.length, 'bulletin', 'bulletins') + ' · ' + (nr === bs.length ? 'virements reçus ✓' : plural(bs.length - nr, 'virement à saisir', 'virements à saisir')) + '</span></div><span class="v">' + fE(net) + '<small>avant impôt</small></span></button>'; })); /* #151 */
  return o + '<button class="btn o w addb" data-a="csEdit">+ Ajouter un relevé Audiens</button></div>' + csEstH();
}
// V24.8 estimation des congés : 10 % des bruts, d'avril à mars (csPeriode, mois.js)
function csEstH() {
  const y = +CURYM.slice(0, 4) - (CURYM.slice(5) < '04' ? 1 : 0), an = k => 'Avril ' + k + ' à mars ' + (k + 1), L = [csPeriode(y - 1), csPeriode(y)]; if (!L.some(p => p.brut)) return '';
  const [p, q] = L, avr = D(y + '-04-15'), lim = '31/03/' + (y + 1), li = (t, v, s, g) => '<div class="li" style="cursor:default"><div class="sp"><b>' + t + '</b><span>' + s + '</span></div><span class="v" style="white-space:nowrap">' + v + '<small>brut</small></span></div>';
  let o = '<div class="card"><h3>Estimation de tes congés</h3>';
  if (p.brut || p.recu) o += li(an(y - 1), p.recu ? fE(p.recu) : '~' + fE(p.est), p.recu ? 'reçu ✓' + (p.est ? ' · estimé à ~' + fE(p.est) : '') : TODAY < avr ? 'À demander à partir de mi-avril.' : 'À demander à Audiens avant le ' + lim + '.');
  if (q.brut) o += li(an(y), '~' + fE(q.est), 'En cours, d\'après tes contrats saisis. À demander à partir de mi-avril ' + (y + 1) + '.');
  return o + '<div class="sub" style="margin-top:8px">Environ 10 % de tes bruts d\'intermittent, avant cotisations et impôt. Ne compte que si tes employeurs cotisent aux Congés Spectacles : c\'est écrit sur ton bulletin.</div></div>';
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
  let o = '<div><span class="n hbig">' + h507(ex.total) + ' h</span> <span class="sub">du ' + fDn(ex.lo === -Infinity ? ex.F - 364 : ex.lo) + ' au ' + fDn(ex.F) + '</span></div>' + hBarH(ex);
  if (ex.status !== 'acquis') o += '<div class="small" style="margin-top:8px;color:var(--amb-t)">' + (ex.total >= 507 ? 'Il manque ' + hMq(ex.done) + ' h effectuées : acquis si tes contrats prévus se réalisent.' : 'Pas encore : il manque ' + hMq(ex.total) + ' h' + (ex.cat === 'artiste' ? ', soit ' + plural(Math.ceil((507 - ex.total) / 12), 'cachet') : '') + '.') + '</div>';
  const pm = plafondMonth(ex);
  return o + '<div class="sub" style="margin-top:8px">' + (ex.cat === 'artiste' ? 'Artiste (annexe 10)' : 'Technicien (annexe 8)') + ' : 507 h demandées sur 365 jours.' + (pm ? ' Atteintes en ' + monthName(pm) + ' ' + pm.slice(0,4) + '.' : '') + '</div>';
}
// V21 rappel du nouveau taux d'imposition : d'août jusqu'à la saisie d'un taux daté à partir du 1er septembre de l'année
function tauxDue() { const y = +CURYM.slice(0, 4), m = +CURYM.slice(5, 7), r = m >= 8 ? y : y - 1; return !(S.taux || []).some(t => (t.d || '') >= r + '-09-01'); }
// V21 franchise restante (carte Droit en cours) : la partie orange restante est collée à droite et se vide depuis la gauche ; détail replié
function frRowH(R, F0, sim, lo, hi, left) {
  const past = Object.entries(sim).filter(([m]) => m < CURYM && ymLast(m) >= lo && ymFirst(m) <= hi).map(([, x]) => x);
  const used = k => past.reduce((s, x) => s + (x[k] || 0), 0);
  const FR = [['Congés payés', F0.fcp, used('fc')], ['Salaires', F0.fsal, used('fs')], ['Délai d\'attente', F0.wait, used('fw')], ['Spécifique', F0.fspe, used('fsp')]].filter(x => x[1] > 0);
  const T = FR.reduce((s, x) => s + x[1], 0), open = !!U.frOpen;
  let o = '<div class="frr"><button class="frh" data-a="frTog" aria-expanded="' + open + '"><span class="sp">' + (left > 1 ? 'Franchises restantes' : 'Franchise restante') + '</span><b>' + plural(left, 'jour') + '</b>' + (T ? (open ? I.up : I.down) : '') + '</button>';
  o += '<div class="frb"><b style="width:' + (T ? Math.min(100, left / T * 100) : 0) + '%"></b></div>';
  if (T) o += '<div class="sub" style="font-size:12px;margin-top:6px">' + plural(left, 'jour restant', 'jours restants') + ' sur ' + T + ' · la barre se vide à mesure que ' + (left > 1 ? 'les franchises s\'écoulent' : 'la franchise s\'écoule') + '</div>';
  if (T && open) o += '<div class="frd bl">' + FR.map(([l, tot, u]) => { const r = tot - Math.min(tot, u); return '<div class="kv"><span>' + l + '</span><span>' + r + ' j restant' + (r > 1 ? 's' : '') + ' sur ' + tot + '</span></div>'; }).join('') + '</div>';
  return o + '</div>';
}
function plafondMonth(ex) {
  const M = hoursByMonth(ex.lo === -Infinity ? ex.F - 364 : ex.lo, ex.F); let c = 0;
  for (const m of Object.keys(M).sort()) { c += M[m].d + M[m].p; if (c >= 507) return m; }
  return null;
}
// V22.43 trop-perçu d'une réadmission : d'où vient le montant, et comment il est rendu
const tropDet = c => [c.days ? plural(c.days, 'jour de franchise jamais appliqué', 'jours de franchise jamais appliqués') : '', c.re ? (c.days ? fE(c.re, 2) + ' d\'allocations versées' : 'allocations versées') + ' avec l\'ancien droit après le début du nouveau' : ''].filter(Boolean).join(' et ');
const tropPer = L => { const a = L[0].ym, z = L[L.length - 1].ym; return (a === z ? '' : (a.slice(0, 4) === z.slice(0, 4) ? monthName(a) : monthName(a) + ' ' + a.slice(0, 4)) + (L.length === 2 ? ' et ' : ' à ')) + monthName(z) + ' ' + z.slice(0, 4); };
const tropTxt = t => (t.moi ? (t.L[0].ym > CURYM ? 'À rembourser' : 'Remboursé') + ' par toi ' + (t.L.length > 1 ? 'en ' + t.L.length + ' fois (' + tropPer(t.L) + ')' : 'le ' + fD(t.moi)) : 'Retenu sur tes allocations' + (t.L.length ? ' (' + tropPer(t.L) + (num(t.B.tpm) ? '' : ', durée estimée') + ')' : '')) + '.';
// droits avec un trop-perçu (demandé, sinon estimé), du plus récent au plus ancien ; free : ceux sans rien à rendre
function tropRows(info = calc().info) {
  const L = rightsSorted().reverse().map(R => { const t = info.trop.find(t => t.B === R); return t || {B: R, real: has(R.tp), amt: has(R.tp) ? num(R.tp) : tropOf(R).amount, L: []}; });
  return {rows: L.filter(t => t.amt > 0), free: L.filter(t => !(t.amt > 0)).map(t => t.B)};
}
// V22.44 bouton « Saisir un trop-perçu », juste sous la saisie d'une notification ; si le dernier est une estimation, il sert à la remplacer
function tropBtnH(info) {
  if (!S.rights.some(R => R.debut)) return '';
  const {rows, free} = tropRows(info), e = rows.length && !rows[0].real ? rows[0] : null;
  return e || free.length ? '<button class="btn o w addb" data-a="tropEdit"' + (e ? ' data-id="' + esc(e.B.id) + '"' : '') + '>+ Saisir un trop-perçu</button>' : '';
}
// carte « Trop-perçu », sous la carte des notifications (V22.44), seulement s'il y a un montant : montant et façon de le rendre ; touche la ligne pour corriger
function tropCardH(info) {
  if (!S.rights.some(R => R.debut)) return '';
  const {rows} = tropRows(info);
  if (!rows.length) return '';
  let o = '<div class="card"><h3>Trop-perçu</h3>';
  o += histH('trop', rows.map(t => '<button class="li" data-a="tropEdit" data-id="' + esc(t.B.id) + '"><div class="sp"><b>Droit du ' + fD(t.B.debut) + '</b><span>' + (D(t.B.debut) > TODAY ? 'Compté à partir du début de ce droit.' : tropTxt(t)) + '</span></div><span class="v" style="white-space:nowrap">' + (t.real ? '' : '~') + fC(t.amt) + '</span></button>'));
  const e = rows.length && !rows[0].real ? rows[0] : null; // le dernier est une estimation
  if (e) o += '<div class="sub">Montant estimé\u00a0: ' + tropDet(e) + '.</div>';
  return o + '</div>';
}
// #139 projection : date à laquelle les 507 h seront réunies au rythme des 12 derniers mois
function projH(have, from, end) {
  const need = 507 - have;
  if (need <= 0) return '<div style="margin-top:6px"><span class="pill ok">507 h réunies ✓</span></div>';
  const rate = exam(TODAY).done / 12;
  if (rate < 1) return '<div class="sub" style="font-size:12px;margin-top:4px">Pas assez de contrats sur les 12 derniers mois pour estimer quand tu atteindras 507 h.</div>';
  const base = Math.max(TODAY, from), at = Math.round(base + need / rate * 30.44), ym = ymOf(DS(at)), r = '~' + fN(Math.round(rate)) + ' h par mois';
  if (at <= end) return '<div style="margin-top:6px"><span class="pill ok">507 h vers ' + (monthName(ym) + ' ' + ym.slice(0, 4)) + ' ✓</span></div><div class="sub" style="font-size:12px;margin-top:4px">à ton rythme (' + r + '), avant ton examen.</div>';
  const miss = Math.ceil(need - rate * Math.max(0, end - base) / 30.44);
  return '<div style="margin-top:6px"><span class="pill amb">il manquerait ~' + fN(miss) + ' h</span></div><div class="sub" style="font-size:12px;margin-top:4px">à ton rythme (' + r + '), 507 h vers ' + monthName(ym) + ' ' + ym.slice(0, 4) + ', après ton examen. Il te faudrait environ ' + fN(Math.ceil(miss / 12)) + ' cachets ou ' + fN(miss) + ' h de plus d\'ici là.</div>';
}
function friseH(info) {
  const R0 = info.R0, N = info.next;
  let o = '<div class="tl">';
  o += '<div class="st"><span class="dot" style="background:var(--ink)"></span><span class="ln" style="background:var(--ink)"></span><div class="t"><span>Droit actuel</span><span>' + (R0 ? 'depuis le ' + fD(R0.debut) : '') + '</span></div><div class="x">' + (R0 ? (info.aj0 ? fE(info.aj0.net, 2) + ' nets par jour avant impôt' : 'sans allocation') + (info.ann ? ' · jusqu\'au ' + fDn(info.ann) : '') : 'Aucun droit saisi · <a data-a="droitsTab" data-t="admin">ajouter une notification</a>') + '</div></div>';
  if (N) {
    const ex = N.ex, st = ex.status;
    const dot = st === 'acquis' ? '<span class="dot" style="background:var(--okf);color:#fff">' + I.check.replace('class="ic"', 'class="ic" style="width:11px;height:11px;stroke-width:3.5"') + '</span>' : st === 'prevu' ? '<span class="dot" style="background:var(--pale)"></span>' : '<span class="dot" style="border:2px solid var(--amb);background:var(--card)"></span>';
    const txt = st === 'acquis' ? '<span style="color:var(--ok)">acquis · ' + fN(ex.total) + ' h retenues pour 507 demandées</span>' : st === 'prevu' ? '<span style="color:var(--acc)">acquis si tes prévisions se réalisent · ' + fN(ex.total) + ' h sur 507</span>' : '<span style="color:var(--amb-t)">pas encore : il manque ' + hMq(ex.total) + ' h</span>';
    o += '<div class="st">' + dot + '<span class="ln" style="background:repeating-linear-gradient(to bottom,#C5CCD6 0 4px,transparent 4px 8px)"></span><div class="t"><span>Renouvellement</span><span>le ' + fD(N.debut) + '</span></div><div class="x">' + txt + '</div></div>';
    const af = info.after;
    o += '<div class="st"><span class="dot" style="border:2px solid #C5CCD6;background:var(--card)"></span><div class="t"><span>Examen suivant</span><span>le ' + fD(N.end) + '</span></div><div class="x">' + fN(af ? af.ex.total : 0) + ' h sur 507 à réunir à partir du ' + fDn(D(N.fct) + 1) + ((info.ann ? info.ann : D(N.debut) - 1) >= TODAY ? '<br><span style="color:var(--t3)">date provisoire</span>' : '') + projH(af ? af.ex.total : 0, D(N.fct) + 1, D(N.end)) + '</div></div>';
  }
  return o + '</div>';
}
// V24.8 pas 507 h à la date anniversaire : clause de rattrapage et heures plus anciennes (sansDroit, droits.js). Replié tant que la date est loin ; ouvert 60 jours avant, ou si un contrat déjà saisi ouvre un droit plus tard
const ratOuvert = q => U.ratOpen == null ? !!q.tard || TODAY >= q.ann - 60 : U.ratOpen;
function sansDroitH(info) {
  const q = sansDroit(info); if (!q) return '';
  const open = ratOuvert(q), pas = TODAY > q.ann, m38 = 338 - q.h, ok = m38 <= 0 && q.ok10, h3 = (t, p) => '<div class="row" style="margin-top:14px"><b class="sp" style="font-size:14px;color:var(--ink)">' + t + '</b>' + p + '</div>', pill = (c, t) => '<span class="pill ' + c + '" style="white-space:nowrap">' + t + '</span>';
  let o = '<div class="frr"><button class="frh" data-a="ratTog" aria-expanded="' + open + '"><span class="sp">' + (pas ? 'Tu n\'avais pas 507 h le ' + fDn(q.ann) + ' : que faire ?' : 'Et si je n\'ai pas 507 h le ' + fDn(q.ann) + ' ?') + '</span>' + (open ? I.up : I.down) + '</button>';
  if (!open) return o + '</div>';
  o += '<div class="ratb">' + h3('Clause de rattrapage', ok ? pill('ok', 'possible') : m38 > 0 ? pill('amb', 'il manque ' + fN(Math.ceil(m38)) + ' h') : pill('', 'à vérifier'));
  o += '<div class="sub" style="margin:4px 0 6px">Jusqu\'à 6 mois d\'allocation en plus, au même montant, le temps de retrouver 507 h. Elle se demande par écrit à France Travail.</div>';
  o += '<div class="bl"><div class="kv"><span>338 h dans les 12 mois avant cette date</span><b>' + h507(q.h, 338) + ' h' + (m38 > 0 ? '' : ' ✓') + '</b></div><div class="kv"><span>5 fois 507 h dans les 10 ans avant ton droit</span><b>' + (q.ok10 ? 'oui ✓' : 'à vérifier') + '</b></div></div>';
  o += h3('Heures de plus de 12 mois', q.tard ? pill('ok', 'droit possible') : '');
  o += '<div class="sub" style="margin-top:4px">Après cette date, France Travail refait le calcul à chaque fin de contrat, en remontant jusqu\'au ' + fDn(q.from) + '. Il demande 42 h de plus par période de 30 jours : 549 h sur 395 jours, 591 h sur 425 jours.</div>';
  if (q.tard) o += '<div class="bl" style="margin-top:6px"><div class="kv"><span>D\'après tes contrats, droit à partir du</span><b>' + fDn(q.tard.F + 1) + '</b></div><div class="kv"><span>Heures sur ' + (365 + 30 * q.tard.k) + ' jours</span><b>' + h507(q.tard.ex.total, q.tard.need) + ' h pour ' + q.tard.need + '</b></div></div>';
  else if (q.now) o += '<div class="bl" style="margin-top:6px"><div class="kv"><span>Aujourd\'hui, sur ' + (365 + 30 * q.now.k) + ' jours</span><b>' + h507(q.now.ex.total, q.now.need) + ' h pour ' + q.now.need + '</b></div></div>';
  return o + '</div></div>';
}
// V24.8 dernier avis de paiement du droit en cours : montant par jour vraiment versé, quand il diffère de celui du droit
const avisDernier = R => { for (let k = 1; k <= 12; k++) { const x = avisJour(ymAdd(CURYM, -k)); if (x) return x.R === R ? x : null; } return null; };
const avisLigneH = R => { const x = avisDernier(R); return x && avisGros(x) ? '<div class="kv"><span>Avis de paiement d' + (/^[ao]/.test(monthName(x.ym)) ? '\'' : 'e ') + monthName(x.ym) + '</span><b>' + fE(x.par, 2) + ' par jour</b></div><div class="impal" style="margin:4px 0 8px">' + avisEcartTxt(x) + '</div>' : ''; };
// V24.10 l'alerte ne s'affiche qu'à partir de 0,50 € d'écart par jour ; en dessous, ce sont des centimes
const avisGros = x => Math.abs(x.d) >= .5;
const avisEcartTxt = x => x.sansP && x.d < 0 ? 'L\'avis donne ' + fE(-x.d, 2) + ' de moins par jour que le montant noté, mais l\'impôt prélevé n\'est pas saisi. S\'il y en a un sur ton avis, ajoute-le : l\'écart vient sûrement de là.' : 'France Travail te verse ' + fE(Math.abs(x.d), 2) + (x.d < 0 ? ' de moins' : ' de plus') + ' par jour que le montant noté. Vérifie le montant net de ta notification. S\'il est bien recopié, demande à France Travail.';
function droitsStatut(info, sim) {
  const N = info.next;
  let o = '';
  if (N) {
    const ex = N.ex;
    o += '<div class="card"><div class="ct"><span>Heures retenues</span>' + hPill(ex) + '</div>' + hoursBodyH(ex) + '</div>';
    const a = N.aj, prevAJ = info.aj0 ? info.aj0.net : 0;
    // V24.6 tant que les 507 h ne sont pas réunies ni prévues : ce qui manque d'abord, puis les montants en gris, comme une simulation
    const mq = ex.total < 507;
    o += '<div class="card"><h3>Prochain droit</h3>' + (mq ? '<div style="font-weight:600;color:var(--amb-t)">Il te manque ' + hMq(ex.total) + ' h</div><div class="sub" style="margin:2px 0 ' + (ex.total ? 10 : 0) + 'px">' + (ex.total ? 'Estimation avec tes contrats déjà saisis, si tu atteins 507 h :' : 'Ajoute tes contrats pour voir le montant de ta prochaine allocation.') + '</div>' : '');
    if (ex.total || !mq) { o += '<div' + (mq ? ' class="simu"' : '') + '><div class="g2"><div class="kt"><b>' + fC(a.net) + '</b><span>nets par jour avant impôt</span></div><div class="kt"><b>' + fD(N.debut) + '</b><span>début d\'indemnisation</span></div><div class="kt"><b>' + fD(N.end) + '</b><span>fin d\'indemnisation</span></div><div class="kt"><b>' + N.fr.total + ' j</b><span>franchises · ' + (N.fr.cpRate + N.fr.salRate) + ' j / mois</span></div></div>';
    o += '<div class="bl" style="margin-top:10px"><div class="kv"><span>Fin de contrat retenue</span><span>' + fD(N.fct) + '</span></div><div class="kv"><span>AJ brute avant cotisations</span><span>' + fE(a.brute, 2) + '</span></div><div class="kv"><span>Salaire de référence' + (ex.conge ? ' recalculé' : '') + '</span><span>' + fE(ex.sr) + '</span></div><div class="kv"><span>Heures retenues</span><span>' + h507(ex.total) + ' h</span></div>' + (ex.arr.d + ex.arr.p ? '<div class="kv"><span>· dont arrêts et congés</span><span>' + fN(ex.arr.d + ex.arr.p) + ' h</span></div>' : '') + (ex.ensRet ? '<div class="kv"><span>· dont enseignement</span><span>' + fN(ex.ensRet) + ' h</span></div>' : '') + (ex.neut ? '<div class="kv"><span>Période allongée par un arrêt</span><span>' + ex.neut + ' j</span></div>' : '') + (prevAJ ? '<div class="kv"><span>Évolution vs droit actuel</span><span>' + (a.net / prevAJ - 1 >= 0 ? '+' : '−') + fN(Math.abs(a.net / prevAJ - 1) * 100, 1) + ' %</span></div>' : '') + '<div class="kv"><span>Franchise congés payés</span><span>' + N.fr.fcp + ' j (' + N.fr.cpRate + ' j/mois)</span></div><div class="kv"><span>Franchise salaires</span><span>' + N.fr.fsal + ' j' + (N.fr.fsal ? ' (sur ' + N.fr.mois + ' mois)' : '') + '</span></div><div class="kv"><span>Délai d\'attente</span><span>' + (N.fr.wait ? N.fr.wait + ' j' : '0 j (déjà appliqué)') + '</span></div></div>';
    o += '</div>'; }
    o += sansDroitH(info);
    o += '<button class="btn s w o" style="margin-top:10px" data-a="dtab" data-v="simu">Simuler un examen anticipé ›</button></div>';
  }
  o += '<div class="card"><h3><span>Tes droits dans le temps</span></h3>' + friseH(info) + '</div>';
  if (N && info.after) {
    const ex2 = info.after.ex, sc = Math.max(507, ex2.total);
    const after = S.acts.some(a => a.type === 'emploi' && a.start && D(a.start) > D(N.fct));
    o += '<div class="card"><div class="ct"><span>Réadmission</span><span class="pill ' + (ex2.total >= 507 ? 'ok' : 'amb') + '">' + (ex2.total >= 507 ? 'à venir' : 'incertaine') + '</span></div><div class="sub">Au ' + fD(N.end) + ', France Travail réexaminera tes heures depuis le ' + fDn(D(N.fct) + 1) + '. Il faudra de nouveau 507 h.</div>';
    o += '<div class="gauge" style="margin-top:10px;height:18px"><b style="width:' + (ex2.done / sc * 100) + '%;background:var(--ink)"></b><b style="width:' + (ex2.plan / sc * 100) + '%;background:var(--pale)"></b><i class="mk" style="left:' + (507 / sc * 100) + '%"></i></div><div class="sub" style="margin-top:4px">' + h507(ex2.total) + ' h sur 507 entre le ' + fDn(D(N.fct) + 1) + ' et le ' + fD(N.end) + '</div>';
    if (!after) o += '<div class="small" style="margin-top:8px;padding:8px 12px;border-radius:10px;background:var(--amb-l);color:var(--amb-t2)">Aucune activité saisie après le ' + fD(N.fct) + '</div>';
    o += '</div>';
  }
  if (info.R0) {
    const R = info.R0, aj = info.aj0, lo = D(R.debut), hi = info.ann || lo;
    if (info.own) sim = {...sim, ...info.own}; // V22.43 mois partagé avec le droit précédent : seulement la part de ce droit
    let paid = 0, fut = 0; for (const [ym, s] of Object.entries(sim)) { if (ymFirst(ym) > hi || ymLast(ym) < lo) continue; if (ym < CURYM) paid += s.jours; else fut += s.jours; }
    const t = paid + fut || 1;
    const F0 = rightFr(R), left = Math.max(0, F0.wait + F0.fcp + F0.fsal + F0.fspe - Object.entries(sim).filter(([m]) => m < CURYM && ymLast(m) >= lo && ymFirst(m) <= hi).reduce((s, [, x]) => s + x.fw + x.fc + x.fs + (x.fsp || 0), 0)), endFr = frLeftAt(hi);
    o += '<div class="card"><div class="ct"><span>Droit en cours</span><b class="n" style="font-size:15px;white-space:nowrap">' + (aj ? fC(aj.net) + ' / j<small style="font-weight:400;color:var(--t2)"> avant impôt</small>' : 'sans allocation') + '</b></div>';
    o += '<div class="prog" style="height:12px;display:flex"><b style="position:static;width:' + (paid / t * 100) + '%;background:var(--ink);border-radius:6px 0 0 6px"></b><b style="position:static;width:' + (fut / t * 100) + '%;background:var(--pale);border-radius:0 6px 6px 0"></b></div>';
    o += '<div class="row tiny" style="margin:6px 0 10px;gap:12px;color:var(--t2)"><span style="display:inline-flex;align-items:center;gap:5px"><i style="width:10px;height:10px;border-radius:3px;background:var(--ink)"></i>versés</span><span style="display:inline-flex;align-items:center;gap:5px"><i style="width:10px;height:10px;border-radius:3px;background:var(--pale)"></i>à venir</span></div>';
    o += '<div class="bl"><div class="kv"><span>Versés depuis le ' + fDM(R.debut) + '</span><b>' + plural(paid, 'jour') + '</b></div><div class="kv"><span>À venir</span><b>' + plural(fut, 'jour') + '</b></div><div class="kv"><span>Fin du droit</span><b>' + fDn(hi) + '</b></div>' + (aj && aj.rev && CURYM >= aj.rev.ym ? '<div class="kv"><span>Hausse du 1er juillet ' + aj.rev.ym.slice(0, 4) + '</span><b>' + (has(R.revn) ? '' : '~') + '+' + fE(aj.rev.net - aj.net0, 2) + ' par jour</b></div>' : '') + avisLigneH(R) + '</div>' + frRowH(R, F0, sim, lo, hi, left) + '<div class="bl">' + (endFr && endFr.days ? '<div class="kv"><span>À rembourser en fin de droit</span><b style="color:var(--red)">~' + fE(endFr.amount, 2) + '</b></div>' : '') + '</div>';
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
    // V22.43 examen anticipé : en plus des franchises, ce que le droit en cours a versé depuis le début du nouveau (mois déjà payés)
    const remb = r => '<div class="kv" style="margin-top:6px"><span>À rembourser à France Travail</span><b class="n"' + (r && r.amount ? ' style="color:var(--red)"' : '') + '>' + (r && r.amount ? '~' + fE(r.amount, 2) : '0 €') + '</b></div>' + (r && r.re ? '<div class="bl"><div class="kv"><span>· franchises jamais appliquées</span><span>' + fE(r2(r.amount - r.re), 2) + '</span></div><div class="kv"><span>· versé après le début du nouveau droit</span><span>' + fE(r.re, 2) + '</span></div></div>' : '');
    const box = (t, sub, aj, ok, fr, r) => '<div class="li" style="display:block;cursor:default"><div class="row" style="align-items:baseline"><b class="sp">' + t + '</b><b class="n" style="white-space:nowrap;font-size:17px">' + (ok ? fC(aj) + '<span class="sub" style="font-weight:400"> /j</span>' : '—') + '</b></div><div class="sub" style="margin-top:3px;line-height:1.45">' + sub + '</div>' + (ok ? frH(fr) + remb(r) : '<div class="small" style="color:var(--amb-t);margin-top:6px">moins de 507 h : pas de droit à cette date</div>') + '</div>';
    o += '<div class="sub" style="margin:-6px 0 8px">Montants nets par jour, avant impôt.</div><div class="cmp1">' + box('À date anniversaire', 'Fin de contrat le ' + fD(N.fct) + ' · ' + h507(N.ex.total) + '\u00a0h<br>Indemnisé du ' + fD(N.debut) + ' au ' + fD(N.end), N.aj.net, N.ex.total >= 507, N.fr, frLeftAt(D(N.debut) - 1));
    if (X) o += box('Examen anticipé', 'Arrêté au dernier contrat, le ' + fD(X.F) + ' · ' + h507(X.ex.total) + '\u00a0h<br>Indemnisé du ' + fD(X.debut) + ' au ' + fD(X.end), X.aj.net, X.ex.total >= 507, X.fr, info.R0 && tropCalc(info.R0, D(X.debut), {aj: X.aj, cat: X.ex.cat, fr: X.fr}, ymLast(ymAdd(CURYM, -1))));
    else o += '<div class="li" style="display:block;cursor:default"><b>Examen anticipé</b><div class="sub">Aucun contrat effectué depuis le début de la période.</div></div>';
    o += '</div>';
    if (X && X.ex.total >= 507 && N.ex.total >= 507) { const dlt = X.aj.net - N.aj.net; o += '<div class="sub" style="margin-top:4px">L\'examen anticipé démarre ' + plural(Math.max(0, D(N.debut) - D(X.debut)), 'jour') + ' plus tôt, avec ' + (Math.abs(dlt) < .005 ? 'la même allocation' : 'une allocation ' + (dlt > 0 ? 'supérieure de ' : 'inférieure de ') + fE(Math.abs(dlt), 2)) + ' par jour.</div>'; }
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
  o += '<div class="card dark" style="margin:10px 0 0"><div class="n" id="simNet" style="font-size:30px;font-weight:700">' + fC(c.net) + '</div><div style="color:#C5CCD6;font-size:13px">nets par jour avant impôt</div><div style="margin-top:8px;font-size:17px;font-weight:600"><span id="simMo">~' + fE(c.net * 30) + '</span> par mois <span style="color:#C5CCD6;font-size:13px;font-weight:400">(× 30 jours)</span></div></div></div>';
  return o;
}

// #156 pastille calendrier qui ouvre un choix natif
function selPill(k, opts, val) {
  const cur = opts.find(x => String(x[0]) === String(val)) || opts[0] || ['', ''];
  return '<label class="selp">' + CAL_I + '<span>' + cur[1] + ' ▾</span><select data-a2="' + k + '" aria-label="Période">' + opts.map(([v, l]) => '<option value="' + v + '"' + (String(v) === String(cur[0]) ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></label>';
}
