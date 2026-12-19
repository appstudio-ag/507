'use strict'; // 507 · Fenêtre Fiche d'activité (contrat) : champs, calendrier, horaires, primes, enregistrement (voir CARTE.md)
// ===================================================================
// FICHE D'ACTIVITÉ (Fiche contrat)
// ===================================================================
const sNum = n => { n = r2(n); return Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ','); };
const clone = o => JSON.parse(JSON.stringify(o));
const TYPE_OPTS = [['emploi|technicien', 'Emploi · technicien'], ['emploi|artiste', 'Emploi · artiste'], ['emploi|rg', 'Emploi · régime général'], ['emploi|ae', 'Auto-entrepreneur'], ['formation', 'Formation'], ['maladie', 'Arrêt maladie / paternité'], ['at', 'Accident du travail'], ['maternite', 'Maternité / adoption'], ['suspension', 'Suspension']];

function syncAuto(a) {
  if (a.type !== 'emploi') return;
  if (a.hAuto) a.heures = dayList(a).length ? sNum(autoHeures(a)) : '';
  const c = calcBrut(a);
  if (c.ok) { a.brutc = sNum(c.total); if (a.auto) a.brut = sNum(c.total); }
}
// primes (voyage + autre) : les changer n'ajoute ou ne retire que leur montant au brut, sans toucher aux heures
function primesOf(a) { const e = empOf(a), R = convRules(e.conv, a.start, e.custom) || {}; return (a.voy === 'simple' ? num(R.vAS) : a.voy === 'ar' ? num(R.vAR) : 0) + num(a.prime); }
function syncPrime(a, p0) {
  if (a.type !== 'emploi') return;
  const c = calcBrut(a); if (!c.ok) return;
  a.brutc = sNum(c.total);
  if (a.auto) a.brut = has(a.brut) ? sNum(r2(num(a.brut) + primesOf(a) - p0)) : sNum(c.total);
}
function lastCoffre(emp, exceptId) {
  const l = S.acts.filter(b => b.id !== exceptId && b.type === 'emploi' && (b.emp||'').trim() === emp.trim() && has(b.coffre)).sort((x, y) => (x.start||'') < (y.start||'') ? -1 : 1);
  return l.length ? l[l.length-1].coffre : '';
}
function openFiche(a, opt={}) {
  const isNew = !a || opt.isNew;
  const d = a ? clone(a) : blankAct('emploi');
  if (!a) { d.per = ''; }
  const sel = dayList(d);
  // #204 à la création : estimation dépliée ; contrat déjà enregistré : estimation repliée, bulletin déplié
  const open = isNew ? {est: true, bul: false, com: false} : {est: false, bul: true, com: has(d.note)};
  const flou = !isNew && joursFlous(d); // jours à préciser : on part des deux bornes de la période
  const grp = isNew ? [] : bulGroupe(d); // ce contrat porte le bulletin d'autres contrats : sa fiche montre les totaux
  const F = {a: d, isNew, grp: grp.length ? {ids: grp.map(b => b.id), w: Object.fromEntries([d, ...grp].map(x => [x.id, {h: num(x.heuresb), b: num(x.brutb)}]))} : null, open, flou, calOpen: d.type === 'emploi' && (!sel.length || flou), calYm: d.start ? ymOf(d.start) : (U.page === 'agenda' && U.agYm ? U.agYm : CURYM), sel: flou ? [D(d.start), D(d.end)] : sel, horOpen: false, perDay: (d.days || []).some(x => x && (x.hdeb || x.hfin)), origPer: d.per, origStart: d.start};
  for (const f of ['heuresb', 'brutb']) if (grp.length && [d, ...grp].some(x => has(x[f]))) d[f] = sNum(r2([d, ...grp].reduce((t, x) => t + num(x[f]), 0)));
  const L = {kind: 'fiche', F, html: () => ficheH(F), act: (n, el, ev) => ficheAct(L, F, n, el, ev), input: (el, ev) => ficheInput(L, F, el, ev), after: () => tpAfter(L, F)};
  if (isNew && d.cat === 'ae' && !AE_AB[d.aeNat]) d.aeNat = lastAeNat();
  if (isNew) syncAuto(d); // #179 : un contrat déjà enregistré garde son brut et ses heures tant qu'on ne le modifie pas
  openLayer(L);
  return L;
}
function selPhrase(sel, cap) { if (!sel.length) return ''; return datesPhrase(sel, ymOf(DS(sel[sel.length-1])), cap, true); }
function selSummary(sel) {
  if (!sel.length) return '';
  const s = sel[0], e = sel[sel.length-1];
  const disc = e - s + 1 !== sel.length;
  const mo = n => MOISC[+DS(n).slice(5,7)-1];
  if (sel.length === 1) return 'le ' + shortDay(s) + ' ' + mo(s);
  return 'du ' + shortDay(s) + (mo(s) !== mo(e) ? ' ' + mo(s) : '') + ' au ' + shortDay(e) + ' ' + mo(e) + (disc ? ' · discontinu' : '');
}
function draftWithSel(a, sel) {
  const b = {...a, days: a.days};
  if (!sel.length) { b.start = ''; b.end = ''; b.jours = ''; b.days = []; return b; }
  const old = {}; for (const [i, d] of dayList(a).entries()) old[d] = a.days[i] || {};
  b.start = DS(sel[0]); b.end = DS(sel[sel.length-1]); b.jours = String(sel.length);
  b.days = sel.map(d => ({...(old[d] || {}), date: DS(d)}));
  return b;
}
function applySel(F) {
  const b = draftWithSel(F.a, F.sel);
  Object.assign(F.a, {start: b.start, end: b.end, jours: b.jours, days: b.days});
  if (F.isNew || !has(F.a.per) || F.a.per === ymOf(F.origStart || '')) F.a.per = F.a.start ? ymOf(F.a.start) : '';
  syncAuto(F.a);
}
function calTap(F, d) {
  let sel = F.sel.slice();
  if (!sel.length) sel = [d];
  else if (sel.length === 1) {
    if (d === sel[0]) sel = [];
    else { const s = Math.min(d, sel[0]), e = Math.max(d, sel[0]); sel = e - s + 1 <= 3 ? rangeList(s, e) : [s, e]; }
  } else {
    const s = sel[0], e = sel[sel.length-1];
    if (d < s || d > e) sel.push(d);
    else if (d === s || d === e) sel = sel.filter(x => x !== d);
    else sel = sel.includes(d) ? sel.filter(x => x !== d) : [...sel, d];
  }
  F.sel = [...new Set(sel)].sort((x, y) => x - y);
}
function calH(F) {
  const a = F.a, ym = F.calYm, sel = F.sel, s = sel[0], e = sel[sel.length-1];
  const tmp = draftWithSel(a, sel); if (a.hAuto) tmp.heures = '';
  const h = sel.length ? (a.hAuto ? autoHeures(tmp) : num(a.heures)) : 0;
  let o = '<div class="calh"><b>Dates du contrat</b><span class="sp"></span><button class="cna" data-a="calYm" data-d="-1" aria-label="Mois précédent">‹</button><b class="cm">' + mShort(ym) + ' ' + ym.slice(0, 4) + '</b><button class="cna" data-a="calYm" data-d="1" aria-label="Mois suivant">›</button></div>';
  const help = F.flou ? 'Période du ' + fDM(a.start) + ' au ' + fDM(a.end) + ' sans le détail des jours : touche les jours réellement travaillés, puis valide.' : !sel.length ? 'Touche le premier jour du contrat.' : sel.length === 1 ? 'Touche le dernier jour, ou valide pour un contrat d\'une journée.' : 'Touche un jour pour le cocher ou le décocher.';
  o += '<div class="sub" style="font-size:12px;margin-top:8px">' + help + '</div><div class="cal fin">' + ['L','M','M','J','V','S','D'].map(x => '<span class="wh">' + x + '</span>').join('');
  const f = ymFirst(ym), l = ymLast(ym), off = (wd(f) + 6) % 7;
  const busy = new Set(); for (const b of S.acts) if (b.id !== a.id && b.start) for (const d of dayList(b)) if (d >= f && d <= l) busy.add(d);
  const start = f - off, cells = Math.ceil((off + l - f + 1) / 7) * 7;
  for (let d = start; d < start + cells; d++) {
    const inM = d >= f && d <= l;
    let c = '';
    if (!inM) c = 'oth';
    else if (sel.length && (d === s || d === e)) c = 'se';
    else if (sel.includes(d)) c = 'wk';
    else if (sel.length >= 1 && (d < s || d > e) && sel.length > 1) c = 'out';
    else if (sel.length === 1) c = '';
    if (/se|wk/.test(c)) c += ' on';
    if (inM && busy.has(d) && !/se|wk/.test(c)) c += ' busy';
    if (d === TODAY && inM) c += ' td';
    o += '<button data-a="calDay" data-d="' + d + '" class="' + c + '"' + (inM ? '' : ' tabindex="-1"') + '>' + (+DS(d).slice(8,10)) + '</button>';
  }
  o += '</div><div class="calleg"><span><i class="lg on"></i>choisi</span>' + (busy.size ? '<span><i class="lg busy"></i>autre contrat</span>' : '') + '<span><i class="lg td"></i>aujourd\'hui</span></div>';
  o += '<button class="btn p w" style="height:44px;margin-top:12px" data-a="calOk"' + (sel.length ? '' : ' disabled') + '>Valider les dates</button>';
  return o;
}
function ficheH(F) {
  const a = F.a, t = a.type;
  const tv = t === 'emploi' ? 'emploi|' + (a.cat || 'technicien') : t;
  const tl = (TYPE_OPTS.find(x => x[0] === tv) || TYPE_OPTS[0])[1];
  // #132 libellé court dans la pastille (la liste garde les libellés complets)
  const TYPE_SHORT = {'emploi|technicien': 'Technicien', 'emploi|artiste': 'Artiste', 'emploi|rg': 'Régime général', 'emploi|ae': 'Auto-entrepreneur', maladie: 'Arrêt maladie'}, tls = TYPE_SHORT[tv] || tl;
  const title = t === 'emploi' ? 'Contrat' : TYPES[t];
  let hd = '<div class="sheet"><div class="hd fhd"><button class="ib" data-a="close" aria-label="Fermer">' + I.x + '</button><h2>' + title + '</h2>';
  if (!F.isNew) hd += '<span class="fnav"><button class="ib" data-a="ficheNav" data-d="-1" aria-label="Activité précédente">' + I.left + '</button><button class="ib" data-a="ficheNav" data-d="1" aria-label="Activité suivante">' + I.right + '</button></span>';
  hd += '<span class="typesel"><span class="pill acc" style="font-size:13px;padding:6px 12px;">' + tls + ' ▾</span><select data-f="__type" aria-label="Type d\'activité">' + TYPE_OPTS.filter(([v]) => v.startsWith('emploi|') || v === tv).map(([v, l]) => '<option value="' + v + '"' + (v === tv ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></span></div>';
  let b = '';
  if (t === 'emploi') {
    b = (F.isNew ? '<button class="pimp" data-a="pdfImp">' + I.doc + '<span class="sp"><b>Importer un PDF ou une capture</b><span>Bulletin de salaire, ou justificatif France Travail du mois</span></span>' + I.right + '</button>' : '') + ficheEmploi(F);
    // #144 contrat en double ou qui chevauche un autre contrat (jours en commun)
    const ov = overlaps(a, F.sel);
    if (ov.length) {
      const o0 = ov[0], w = '<div class="tx-w"><span class="ic-w">⚠</span><div class="sp"><b>' + (o0.same ? 'Contrat en double' : 'Contrat qui chevauche') + '</b> « ' + esc(o0.a.emp || '—') + ' · ' + datesPhrase(dayList(o0.a), ymOf(o0.a.start), false, true) + ' » : ' + plural(o0.n, 'jour', 'jours') + ' en commun. S\'il s\'agit du même contrat, ses heures seraient comptées deux fois.' + (ov.length > 1 ? ' (et ' + plural(ov.length - 1, 'autre contrat', 'autres contrats') + ')' : '') + ' <a class="lnk" data-a="ovOpen" data-id="' + o0.a.id + '" style="margin:0;display:inline;white-space:nowrap">Voir ›</a></div></div>';
      const i = b.indexOf('<div class="card', 5); b = i > 0 ? b.slice(0, i) + w + b.slice(i) : w + b;
    }
  }
  else b = ficheAutre(F);
  // #205 commentaire : hauteur automatique (2 lignes au moins), pas de poignée de redimensionnement
  const ta = () => '<textarea class="inp ta-auto" rows="2" data-f="note" aria-label="Commentaire">' + esc(a.note) + '</textarea>';
  b += t === 'emploi' ? colCard(F, 'com', 'Commentaire', has(a.note) ? esc(String(a.note).split('\n')[0].slice(0, 40)) + (String(a.note).length > 40 ? '…' : '') : 'aucun', ta) : '<div class="card"><h3>Commentaire</h3>' + ta() + '</div>';
  if (!F.isNew) b += '<button class="btn d w" data-a="ficheDel">' + I.trash + (U.delArm === 'fiche' ? 'Toucher encore pour supprimer' : 'Supprimer l\'activité') + '</button>';
  const ft = '<button class="btn p" data-a="ficheSave">Enregistrer</button><button class="btn" data-a="close">Annuler</button>';
  return hd + '<div class="bd"><div class="in">' + b + '</div></div><div class="ft"><div class="in">' + ft + '</div></div></div>';
}
// #198 écart à partir duquel le brut du bulletin est signalé (15 % du brut estimé, 30 € au moins)
const BRUT_ECART = .15;
// #203 bloc repliable de la fiche : en-tête touchable, résumé quand il est replié
function colCard(F, k, title, sum, body) {
  const op = !!(F.open && F.open[k]);
  return '<div class="card colc' + (op ? ' op' : '') + '"><div class="colh" data-a="colTog" data-k="' + k + '"><h3>' + title + '</h3>' + (op ? '' : '<span class="colsum">' + sum + '</span>') + (op ? I.up : I.down) + '</div>' + (op ? '<div class="colb">' + body() + '</div>' : '') + '</div>';
}
function ficheEmploi(F) {
  const a = F.a, emp = (a.emp || '').trim(), e = S.emps[emp] || {};
  const {bh, bs} = base(a);
  let o = '<div class="card"><div class="fld"><label for="f-emp">' + (isAE(a) ? 'Client' : 'Employeur') + '</label><input id="f-emp" class="inp big' + bulCls(F, 'emp') + '" data-f="emp" data-sug="emps" autocomplete="off" value="' + esc(a.emp) + '"></div>';
  o += '<div class="fld" style="margin-top:-4px"><label for="f-prod">' + (isAE(a) ? 'Projet' : 'Tournage / production') + ' <span class="mut" style="font-weight:400">(facultatif)</span></label><input id="f-prod" class="inp" data-f="prod" data-sug="prods" autocomplete="off" value="' + esc(a.prod || '') + '"></div>';
  SUGS.emps = Object.keys(knownEmps()).sort((x, y) => x.localeCompare(y, 'fr'));
  SUGS.prods = [...new Set(S.acts.map(x => (x.prod || '').trim()).filter(Boolean))].sort((x, y) => x.localeCompare(y, 'fr')); // #9 tournages déjà saisis
  if (emp && !isAE(a)) {
    const lbl = e.conv ? 'Convention : ' + convLabel(e.conv) + ' · base ' + fH(bh) + '\u00a0h' : 'Aucune convention (taux simple)' + (bs ? ' · base ' + fH(bh) + '\u00a0h' : '');
    o += '<div class="row" style="margin-top:-2px">' + I.bank.replace('class="ic"', 'class="ic" style="width:16px;height:16px;color:var(--t2);flex:none"') + '<span class="sub sp" style="font-size:13px">' + lbl + (bs ? '' : '<br><span style="color:var(--amb-t)">Salaire de base à renseigner pour calculer le brut</span>') + '</span><button class="ib" data-a="empEdit" data-e="' + esc(emp) + '" aria-label="Réglages de l\'employeur" style="color:var(--acc)">' + I.pen + '</button></div>';
  }
  o += '</div>';
  // dates
  o += '<div class="card">';
  if (F.calOpen) o += calH(F);
  else {
    const list = dayList(a);
    o += '<div class="dline">' + I.cal + '<div class="sp"><b>' + (list.length ? selPhrase(list, true) : 'Aucune date') + '</b><div class="sub">' + plural(list.length, 'jour') + ' · ' + fH(heuresOf(a)) + ' h</div></div><button class="btn mod" data-a="calEdit">' + I.pen.replace('class="ic"', 'class="ic" style="width:16px;height:16px"') + 'Modifier</button></div>';
  }
  if (!F.calOpen && dayList(a).length && !isAE(a)) o += horairesH(F);
  o += '</div>';
  if (isAE(a)) return o + aeH(a);
  // #200 heures et brut estimés intégrés au bloc « Rémunération estimée » ; #203 blocs repliables
  const n = dayList(a).length, cb = calcBrut(a), same = cb.ok && Math.abs(cb.total - num(a.brut)) < .01; // #179 brut figé : le détail n'est montré que s'il correspond
  const hE = heuresEst(a), N = nets(a);
  o += colCard(F, 'est', 'Rémunération estimée', (artCach(a) ? plural(num(a.cachets), 'cachet') + (hE ? ' + ' + fH(hE) + ' h' : '') : fH(hE) + ' h') + (num(a.brut) ? ' · ' + fE(num(a.brut)) : ''), () => {
    let c = (has(a.brutb) ? '<div class="sub gris-n">Le bulletin est saisi : ces estimations ne comptent plus dans les calculs.</div>' : '') /* V22.18 (#26) */ + '<div class="g2"><div class="fld" style="margin:0"><label for="f-h">Heures</label><span class="hint">' + (a.hAuto ? (artCach(a) ? 'payé au cachet · 0 h auto' : hasHoraires(a) ? 'calculé avec les horaires' : 'auto · modifiable') : 'saisie manuelle · vider = calcul') + '</span><input id="f-h" class="inp big' + (has(a.brutb) ? ' gris' : '') + '" inputmode="decimal" data-f="heures" value="' + esc(a.heures) + '"></div>';
    c += '<div class="fld" style="margin:0"><label for="f-b">Brut estimé</label><span class="hint">' + (a.auto ? (!cb.ok ? 'salaire de base inconnu' : same ? n + ' × ' + fE(base(a).bs) : 'calculé à la création · <a data-a="recalc">recalculer</a>') : 'saisi à la main · <a data-a="recalc">recalculer</a>') + '</span><input id="f-b" class="inp big' + (has(a.brutb) ? ' gris' : '') + '" inputmode="decimal" data-f="brut" value="' + esc(a.brut) + '"></div></div>';
    if (a.cat === 'artiste') c += '<div class="fld" style="margin-top:10px"><label for="f-c">Cachets (1 cachet = 12 h)</label><input id="f-c" class="inp" inputmode="decimal" data-f="cachets" value="' + esc(a.cachets) + '"></div>';
    { const e = empOf(a), R = convRules(e.conv, a.start, e.custom) || {}; // V22.23 (#19) heures sup. à la journée ou à la semaine
      const sM = semOf(a), mem = !a.sem && !!sM; // V22.29 : dernier choix gardé pour l'employeur
      if ((num(R.w1h) > 0 || sM) && !artCach(a)) { const nS = cb.ok ? cb.sem : 0, nT = dayList(a).length;
        c += '<hr class="sep"><div class="lbl" style="margin-bottom:6px">Heures sup. comptées</div>' + segH('sem', [['', 'auto'], ['jour', 'à la journée'], ['sem', 'à la semaine']], sM, 'data-a="fset"');
        c += '<div class="sub" style="margin-top:6px">' + (mem ? 'Ton dernier choix chez cet employeur. ' : '') + (sM === 'jour' ? 'À la journée, comme un contrat de moins de 5 jours.' : sM === 'sem' ? 'À la semaine : heures sup. dès la ' + num(R.w1h) + 'e heure de la semaine.' : nS ? (nS === nT ? 'À la semaine' : nS + ' jour' + (nS > 1 ? 's' : '') + ' sur ' + nT + ' à la semaine') + ' : contrat de 5 jours ou plus dans la même semaine (lundi → dimanche), heures sup. dès la ' + num(R.w1h) + 'e heure.' : 'À la journée : contrat de moins de 5 jours dans la semaine.') + ' Change-le seulement si ton bulletin dit autre chose.</div>'; } }
    c += '<hr class="sep"><div class="lbl" style="margin-bottom:6px">Prime de voyage</div>' + segH('voy', [['', 'aucune'], ['simple', 'aller simple'], ['ar', 'aller-retour']], a.voy || '', 'data-a="fset"');
    c += '<div class="fld" style="margin-top:10px"><label for="f-pr">Autre prime (€)</label><input id="f-pr" class="inp" inputmode="decimal" data-f="prime" value="' + esc(a.prime) + '"></div>';
    if (same) c += '<div class="bl"><div style="font-weight:600;color:var(--ink);margin-bottom:2px">Détail du brut calculé</div>' + cb.lines.map(l => '<div class="kv"><span>' + esc(l.l) + '</span><span class="n">' + fE(l.v, 2) + '</span></div>').join('') + '<div class="kv" style="border-top:1px solid var(--line);margin-top:4px;padding-top:4px"><span>Total</span><b class="n">' + fE(cb.total, 2) + '</b></div></div>';
    return c;
  });
  // fiche de paie
  const nb = String(a.nbul ?? '');
  const bulSum = nb === '0' ? 'payé avec un autre contrat' : has(a.netpaye) ? 'net payé ' + fE(num(a.netpaye), 2) : has(a.brutb) ? 'brut ' + fE(num(a.brutb), 2) : 'à saisir';
  o += colCard(F, 'bul', 'Fiche de paie', bulSum, () => {
    let c = '<div class="pcards"><button class="pc' + (nb === '1' ? ' on' : '') + '" data-a="nbul" data-v="1">' + I.doc + '<b>Sa propre fiche</b><span>net à suivre ici</span></button><button class="pc' + (nb === '0' ? ' on' : '') + '" data-a="nbul" data-v="0">' + I.link + '<b>Payé avec un autre contrat</b><span>aucun net ici</span></button></div>';
    if (nb === '0') { const po = bulPorteur(a); c += '<div class="sub" style="margin-top:10px">La paie de cet emploi est gérée dans un autre bulletin' + (po ? ', saisi sur le contrat ' + datesPhrase(dayList(po), ymOf(po.start), false, true) + ' (part de ce contrat : ' + [has(a.heuresb) ? fH(num(a.heuresb)) + ' h' : '', has(a.brutb) ? fE(num(a.brutb), 2) + ' brut' : ''].filter(Boolean).join(' · ') + ')' : '') + '.</div>'; }
    else {
      // #201 heures du bulletin ; #202 heures et brut estimés pré-remplis en ambre italique tant que la saisie reste à faire
      const pre = (k, est) => has(a[k]) ? '' : ' placeholder="' + esc(est) + '"';
      const anyTodo = !has(a.heuresb) || !has(a.brutb), todo = k => has(a[k]) ? (anyTodo ? '<span class="hint">&nbsp;</span>' : '') : '<span class="hint todo">estimé · à saisir</span>';
      if (!F.isNew) c += '<button class="pimp" style="margin:12px 0 0" data-a="bulImp">' + I.doc + '<span class="sp"><b>Lire le bulletin PDF</b><span>Remplit la fiche de paie à partir du bulletin de salaire</span></span>' + I.right + '</button>';
      c += bulNote(F);
      c += '<div class="g2" style="margin-top:12px"><div class="fld"><label for="f-hb">Heures du bulletin</label>' + todo('heuresb') + '<input id="f-hb" class="inp pre' + bulCls(F, 'heuresb') + '" inputmode="decimal" data-f="heuresb" value="' + esc(a.heuresb || '') + '"' + pre('heuresb', hE ? sNum(r2(hE)) : '') + '></div>';
      c += '<div class="fld"><label for="f-bb">Brut du bulletin</label>' + todo('brutb') + '<input id="f-bb" class="inp pre' + bulCls(F, 'brutb') + '" inputmode="decimal" data-f="brutb" value="' + esc(a.brutb || '') + '"' + pre('brutb', num(a.brut) ? sNum(r2(num(a.brut))) : '') + '>';
      // #198 brut du bulletin nettement différent du brut estimé
      const eb = F.grp ? [a, ...F.grp.ids.map(id => S.acts.find(x => x.id === id)).filter(Boolean)].reduce((t, x) => t + num(x.brut), 0) : num(a.brut), bb = num(a.brutb);
      if (has(a.brutb) && eb > 0 && Math.abs(bb - eb) > Math.max(30, eb * BRUT_ECART)) c += '<div class="fwarn">⚠ ' + (bb > eb ? '+' : '−') + fN(Math.abs(bb - eb) / eb * 100, 0) + ' % par rapport au brut estimé (' + fE(eb, 2) + '). Vérifie la saisie.</div>';
      c += '</div>';
      if (F.grp) { const gm = F.grp.ids.map(id => S.acts.find(x => x.id === id)).filter(Boolean); if (gm.length) c += '<div class="sub" style="grid-column:1/-1;margin:-4px 0 6px">ⓘ Totaux du bulletin, qui paie aussi ' + (gm.length > 1 ? 'les contrats ' : 'le contrat ') + gm.map(x => datesPhrase(dayList(x), ymOf(x.start), false, true)).join(', ') + ' : heures et brut sont répartis entre les contrats.</div>'; }
      const avP = bulAvantPas(a); // V22.22 (#11) avant 2019 : « Net à payer » (= net avant impôt = net payé) et « Net imposable »
      c += '<div class="fld"><label for="f-na">' + (avP ? 'Net à payer' : 'Net avant impôt') + '</label>' + (avP ? '<span class="hint">avant 2019, pas de prélèvement</span>' : '') + '<input id="f-na" class="inp' + bulCls(F, 'netai') + '" inputmode="decimal" data-f="netai" value="' + esc(a.netai) + '"></div><div class="fld"><label for="f-ni">Net imposable</label>' + (avP ? '<span class="hint">&nbsp;</span>' : '') + '<input id="f-ni" class="inp' + bulCls(F, 'netimp') + '" inputmode="decimal" data-f="netimp" value="' + esc(a.netimp) + '"></div>';
      if (!avP) c += '<div class="fld"><label for="f-np">Net payé</label><input id="f-np" class="inp' + bulCls(F, 'netpaye') + '" inputmode="decimal" data-f="netpaye" value="' + esc(a.netpaye) + '"></div>';
      c += '<div class="fld"><label for="f-rg">Date de règlement</label><input id="f-rg" type="date" class="inp' + bulCls(F, 'reglement') + '" data-f="reglement" data-reg="1" value="' + esc(a.reglement) + '">' + (a.regAuto && a.reglement ? '<span class="hint">automatique (virement)</span>' : '') + '</div></div>';
      if (!avP && !has(a.netpaye) && N.netpaye) c += '<div class="sub" style="margin:-2px 0 4px">ⓘ Estimé : net payé ~' + fE(N.netpaye, 2) + '</div>';
      // #155 / #199 : taux non transmis = seulement le montant non prélevé
      { const ii = !avP && impInfo(a); if (ii) c += '<div class="sub" style="margin:-2px 0 4px">ⓘ ' + (ii.prel ? 'Impôt prélevé : <b style="color:var(--ok)">' + fE(ii.amt, 2) + '</b> (taux ' + fN(ii.rate * 100, 1) + ' %)' : transmisAt(ymOf(a.end || a.start)) ? 'Impôt non prélevé : <b style="color:var(--red)">' + fE(ii.amt, 2) + '</b> auraient dû être prélevés (taux ' + fN(ii.rate * 100, 1) + ' %)' : 'Impôt non prélevé : <b style="color:var(--red)">' + fE(ii.amt, 2) + '</b>') + '</div>'; }
      // #212 heures sup. défiscalisées (montant net exonéré) et heures de dépassement (montant brut) : totaux par employeur dans « Préparer ta déclaration »
      c += '<div class="g2" style="margin-top:8px"><div class="fld"><label for="f-hx">HS défiscalisées</label><span class="hint">montant net exonéré</span><input id="f-hx" class="inp' + bulCls(F, 'hsex') + '" inputmode="decimal" data-f="hsex" value="' + esc(a.hsex || '') + '"></div><div class="fld"><label for="f-dp">Dépassement</label><span class="hint">heures de dépassement, brut</span><input id="f-dp" class="inp' + bulCls(F, 'depass') + '" inputmode="decimal" data-f="depass" value="' + esc(a.depass || '') + '"></div></div>';
      if (num(a.hsex) > 0 && (num(a.depass) > 0 || num(a.depassBul) > 0)) c += '<div class="fwarn" style="color:var(--amb-t)">⚠ Dépassement non compté' + (num(a.depass) > 0 ? '' : ' (' + fE(num(a.depassBul), 2) + ' sur le bulletin)') + ' : ce bulletin a des heures sup. défiscalisées, ce sont les mêmes heures. Seules les HS défiscalisées sont gardées.</div>'; // V22.19 (#2) ; V22.31 en orange, dépassement du bulletin laissé vide
    }
    // #206 heures retenues pour les 507 h, quand un plafond s'applique
    // bulletin de plusieurs contrats : la part enregistrée de ce contrat, pas le total affiché (rien avant l'enregistrement)
    const ra = F.grp ? (F.bul ? null : S.acts.find(x => x.id === a.id) || null) : a;
    const hr = ra ? heuresRet(ra) : 0, hb = ra ? heuresRetBrut(ra) : 0;
    if (hb - hr > .01) {
      const u = (capOf(ra).cut || new Map()).get(ra) || {}, why = [];
      const multi = {d: 12, w: 58, m: 250};
      for (const [ty, w] of [['d', 'dans la journée'], ['w', 'dans la semaine'], ['m', 'dans le mois']]) if (u[ty] && u[ty].h > .005) why.push(fH(r2(u[ty].h)) + ' h au-delà de ' + u[ty].L + ' h ' + w + (u[ty].L === multi[ty] ? ' (plusieurs employeurs)' : ''));
      if (u.c && u.c.h > .005) why.push(fN(r2(u.c.h)) + (u.c.h >= 2 ? ' cachets' : ' cachet') + ' au-delà de ' + u.c.L + ' dans le mois');
      c += '<div class="sub" style="margin:4px 0">ⓘ Retenues pour les 507 h : <b>' + fH(r2(hr)) + ' h</b> sur ' + fH(r2(hb)) + ' h. Non retenues (plafonds France Travail) : ' + (why.length ? why.join(', ') : 'heures en trop') + '.</div>';
    }
    c += '<hr class="sep"><div class="fld"><label for="f-cf" style="display:flex;align-items:center;gap:6px">' + I.safe.replace('class="ic"', 'class="ic" style="width:16px;height:16px;color:var(--acc);flex:none"') + 'Coffre-fort numérique</label><input id="f-cf" class="inp" data-f="coffre" data-sug="coffres" autocomplete="off" value="' + esc(a.coffre) + '" placeholder="Non spécifié"></div>';
    SUGS.coffres = [...new Set(S.acts.map(x => (x.coffre || '').trim()).filter(Boolean))].sort((x, y) => x.localeCompare(y, 'fr'));
    const chkI = on => '<span class="tck">' + (on ? '✓' : '') + '</span>';
    c += '<div class="lbl" style="margin:12px 0 6px">Documents reçus</div><div class="g2"><button class="tog dt' + (a.docs.bulletin ? ' on' : '') + '" data-a="doc" data-k="bulletin">' + chkI(a.docs.bulletin) + 'Bulletin</button><button class="tog dt' + (a.docs.aem ? ' on' : '') + '" data-a="doc" data-k="aem">' + chkI(a.docs.aem) + 'AEM/GUSO</button></div>';
    return c;
  });
  return o;
}
// #122 auto-entrepreneur : montant facturé, nature, heures retenues par France Travail
function aeH(a) {
  const h = aeHeures(a), N = nets(a);
  let o = '<div class="card"><h3>Facture</h3><div class="fld"><label for="f-b">Montant facturé (chiffre d\'affaires, €)</label><input id="f-b" class="inp big' + (has(a.brutb) ? ' gris' : '') + '" inputmode="decimal" data-f="brut" value="' + esc(a.brut) + '"></div>';
  const nat = aeNatOf(a);
  o += '<div class="lbl" style="margin:10px 0 6px">Nature de l\'activité</div><div class="natb"><b>' + AE_NL[nat] + '</b> · abattement ' + Math.round(AE_AB[nat] * 100) + ' %<a class="lnk" data-a="taxSet">Changer dans Admin › Impôts ›</a></div>';
  const d = aeDate(a), kv = (l, v) => '<div class="kv"><span>' + l + '</span><b class="n">' + v + '</b></div>';
  o += '<div class="bl" style="margin-top:12px"><div class="kv"><span>Heures déclarées à France Travail</span><b>' + fH(h) + ' h</b></div>';
  o += kv('Cotisations URSSAF (' + fPc(aeCotRate(nat, d) * acreF(d) * 100) + ' %' + (N.acre ? ', avec l\'ACRE' : '') + ')', '−' + fE(N.cot, 2));
  o += kv('Formation professionnelle (' + fPc(cfpRate(nat, d) * 100) + ' %)', '−' + fE(N.cfp, 2));
  o += kv('Revenu après cotisations', fE(N.netai, 2));
  if (N.vlOn) o += kv('Impôt, versement libératoire (' + fPc(vlRate(nat, d) * 100) + ' %)', '−' + fE(N.vl, 2)) + kv('Revenu après impôt', fE(r2(N.netai - N.vl), 2));
  else o += kv('Montant imposable (après abattement)', fE(N.netimp, 2));
  o += '</div>';
  o += '<div class="sub" style="margin-top:8px">La facture compte le mois où elle est payée (' + monthName(aeYm(a)) + ' ' + aeYm(a).slice(0, 4) + (has(a.reglement) ? '' : ', fin de la mission tant que la date de paiement n\'est pas saisie') + ') : c\'est ce mois-là que tu la déclares à l\'URSSAF et à l\'actualisation France Travail. France Travail divise le montant facturé par le SMIC horaire brut (' + fE(smicAt(d), 2) + ') pour trouver tes heures, qui réduisent tes jours payés. Elles ne comptent pas pour les 507 h.</div>';
  o += '<div class="fld" style="margin-top:12px"><label for="f-rg">Date de paiement de la facture</label><input id="f-rg" type="date" class="inp" data-f="reglement" data-reg="1" value="' + esc(a.reglement) + '"></div></div>';
  return o;
}
function horairesH(F) {
  const a = F.a, list = dayList(a), {bh} = base(a);
  const filled = list.filter((d, i) => dayInfo(a, i, bh)).length;
  const sum = !list.length ? 'aucun jour' : filled ? plural(list.length, 'jour') + ' · ' + (filled === list.length ? 'renseignés' : filled + ' renseigné' + (filled > 1 ? 's' : '')) : plural(list.length, 'jour') + ' · non renseignés';
  let o = '<hr class="sep"><button class="acc-h" data-a="horTog"><span class="hort">' + CLOCK_I + 'Horaires <span class="sub" style="font-weight:400">· ' + sum + '</span></span>' + (F.horOpen ? I.up : I.down) + '</button>';
  if (!F.horOpen || !list.length) return o;
  o += '<div class="horb">';
  const p = S.p;
  const pauseChk = (key, val, auto, lab, idx) => '<label class="chk" style="min-height:36px;font-size:13px"><input type="checkbox" data-f="d.' + idx + '.' + key + '"' + (val ? ' checked' : '') + '> ' + lab + (auto ? ' <span class="mut tiny">(auto)</span>' : '') + '</label>';
  list.forEach((d, i) => {
    const x = a.days[i] || {}, di = dayInfo(a, i, bh);
    // sélecteur en liste (heures, minutes par quart d'heure) à la place du cadran du navigateur ; saisie au clavier possible dans la liste
    const tb = (kk, l) => { const v = x[kk] || a[kk] || '', on = F.tp && F.tp.i === i && F.tp.k === kk; return '<button type="button" class="inp tpb' + (on ? ' on' : '') + '" data-a="tpOpen" data-i="' + i + '" data-k="' + kk + '" aria-label="' + l + '" aria-expanded="' + on + '">' + (v ? esc(v) : '<span class="mut">--:--</span>') + '</button>'; };
    o += '<div class="hrow"><b>' + capF(shortDay(d)) + ' ' + mShort(ymOf(DS(d))) + '</b>' + tb('hdeb', 'Début') + '<span class="mut">→</span>' + tb('hfin', 'Fin') + '<span class="sub hh">' + (di ? fH(r2(di.h)) + ' h' : '') + '</span></div>';
    if (F.tp && F.tp.i === i) o += tpopH(F, a, x, d);
    if (di) o += '<div class="row" style="margin:-4px 0 4px 64px">' + pauseChk('pmidi', di.pm, !x.mpmidi && a.pmidi === '', 'midi ' + fH(num(p.midiDur)) + ' h', i) + pauseChk('psoir', di.ps, !x.mpsoir && a.psoir === '', 'soir ' + fH(num(p.soirDur)) + ' h', i) + '</div>';
    if (i === 0 && list.length > 1 && di) o += '<a class="lnk" style="font-size:13px;margin:0 0 4px 64px" data-a="horAll">Appliquer ces horaires à tous les jours</a>';
  });
  return o + '</div>';
}
// heure saisie au clavier : « 9 », « 930 », « 9h30 », « 09:30 »… → HH:MM, minutes arrondies au quart d'heure supérieur
function parseHM(t) {
  t = String(t || '').trim(); if (!t) return '';
  const g = t.match(/\d+/g); if (!g) return null;
  let h, m = 0;
  if (g.length >= 2) { h = +g[0]; m = +g[1]; }
  else { const z = g[0]; if (z.length <= 2) h = +z; else if (z.length <= 4) { h = +z.slice(0, z.length - 2); m = +z.slice(-2); } else return null; }
  if (!(h >= 0 && h <= 24 && m >= 0 && m <= 59) || (h === 24 && m)) return null;
  m = Math.ceil(m / 15) * 15; if (m === 60) { m = 0; h++; }
  return String(h % 24).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}
function tpopH(F, a, x, d) {
  const kk = F.tp.k, v = x[kk] || a[kk] || '', hh = v ? v.slice(0, 2) : '', mm = v ? v.slice(3, 5) : '';
  let o = '<div class="tpop"><div class="tpt"><b>' + (kk === 'hdeb' ? 'Début' : 'Fin') + '</b><span>' + capF(shortDay(d)) + ' ' + mShort(ymOf(DS(d))) + '</span></div><div class="tpcols"><div><div class="tpl">Heure</div><div class="tpc tph">';
  for (let h = 0; h < 24; h++) { const t = String(h).padStart(2, '0'); o += '<button type="button" data-a="tpH" data-v="' + t + '" class="' + (t === hh ? 'on' : '') + '">' + t + ' h</button>'; }
  o += '</div></div><div><div class="tpl">Minutes</div><div class="tpc tpm">';
  for (const t of ['00', '15', '30', '45']) o += '<button type="button" data-a="tpM" data-v="' + t + '" class="' + (t === mm ? 'on' : '') + '">' + t + '</button>';
  o += '</div></div></div><div class="tpman"><input class="inp" data-f="tpm" inputmode="numeric" autocomplete="off" placeholder="ou saisir : 9h30, 1745…" aria-label="Saisir l\'heure"><button type="button" class="btn s o" data-a="tpOk">OK</button></div>';
  return o + '<div class="tpf">' + (v ? '<a class="lnk" style="margin:0" data-a="tpClr">Effacer</a>' : '') + '<span class="sp"></span><a class="lnk" style="margin:0" data-a="tpX">Fermer</a></div></div>';
}
// heure d'un jour (même chemin que l'ancien champ heure)
function horSet(F, i, kk, v) {
  const a = F.a, list = dayList(a); while (a.days.length < list.length) a.days.push({});
  const d = a.days[i] = a.days[i] || {}; if (!d.date) d.date = DS(list[i]);
  d[kk] = v; if (!artCach(a)) a.hAuto = true; syncAuto(a); // V22.18 (#28) des horaires saisis : leur total remplace la dernière saisie manuelle des heures
}
// liste des heures : garder sa position après un choix, sinon centrer l'heure choisie (8 h par défaut)
function tpAfter(L, F) {
  const c = F.tp && L.el.querySelector('.tpc.tph'); if (!c) return;
  if (F.tpScroll != null) { c.scrollTop = F.tpScroll; F.tpScroll = null; return; }
  const b = c.querySelector('button.on') || c.children[8]; if (b) c.scrollTop = b.offsetTop - c.clientHeight / 2 + b.offsetHeight / 2;
  const box = L.el.querySelector('.tpop'), bd = L.el.querySelector('.bd');
  if (box && bd) { const r = box.getBoundingClientRect(), rb = bd.getBoundingClientRect(); if (r.bottom > rb.bottom - 8) bd.scrollTop += (r.bottom - rb.bottom + 16) * ZK(bd); }
}
function ficheAutre(F) {
  const a = F.a, t = a.type;
  let o = '<div class="card">';
  if (t === 'formation') o += '<div class="fld"><label>Organisme</label><input class="inp" data-f="emp" value="' + esc(a.emp) + '"></div>';
  o += '<div class="g2"><div class="fld"><label>Premier jour</label><input type="date" class="inp" data-f="start" value="' + esc(a.start) + '"></div><div class="fld"><label>Dernier jour</label><input type="date" class="inp" data-f="end" value="' + esc(a.end) + '"></div></div>';
  o += '<div class="fld"><label>Mois de rattachement</label><input type="month" class="inp" data-f="per" value="' + esc(a.per) + '"></div>';
  if (t === 'formation') {
    o += '<div class="fld"><label>Heures du mois</label><input class="inp" inputmode="decimal" data-f="heures" value="' + esc(a.heures) + '"></div>';
    o += '<label class="chk"><input type="checkbox" data-f="remun"' + (a.remun ? ' checked' : '') + '> Formation rémunérée</label>';
    if (a.remun) o += '<div class="fld"><label>Brut du mois</label><input class="inp" inputmode="decimal" data-f="brut" value="' + esc(a.brut) + '"></div>';
    o += '<label class="chk"><input type="checkbox" data-f="susp"' + (a.susp ? ' checked' : '') + '> Suspend l\'indemnisation</label>';
    o += '<label class="chk"><input type="checkbox" data-f="ptp"' + (a.ptp ? ' checked' : '') + '> Projet de transition professionnelle (PTP)</label>';
    o += '<div class="sub">' + (a.ptp ? 'PTP : chaque heure compte comme une heure travaillée (pas de limite de 338 h), son brut entre dans le salaire de référence.' : 'Formations : 338 h au maximum pour les 507 h, sans compter dans le calcul de l\'allocation.') + '</div>';
  } else if (['maladie', 'at', 'maternite'].includes(t)) {
    o += '<div class="lbl" style="margin-bottom:6px">Métier</div>' + segH('metier', [['technicien', 'technicien'], ['artiste', 'artiste']], a.metier || 'technicien', 'data-a="fset"');
    o += '<div class="fld" style="margin-top:10px"><label>Jours de carence</label><input class="inp" inputmode="numeric" data-f="carence" value="' + esc(a.carence) + '"></div>';
    o += '<label class="chk"><input type="checkbox" data-f="fincontrat"' + (a.fincontrat ? ' checked' : '') + '> Fin de contrat pendant l\'arrêt</label>';
    o += '<label class="chk"><input type="checkbox" data-f="ald"' + (a.ald ? ' checked' : '') + '> Affection longue durée (ALD)</label>';
    o += '<div class="sub">' + (t === 'maladie' ? 'Pendant un contrat (ou ALD) : compté 5 heures par jour pour les 507 h. Entre deux contrats : pas d\'heures, la période de 12 mois est allongée d\'autant.' : 'Compté 5 heures par jour pour les 507 h.') + ' Pas d\'allocation ces jours-là.</div>';
  } else o += '<div class="sub">Suspension d\'un contrat : comptée 5 heures par jour pour les 507 h. Pas d\'allocation pendant la suspension.</div>';
  return o + '</div>';
}
function knownEmps() { const o = {}; for (const a of S.acts) if (a.type === 'emploi' && has(a.emp)) o[a.emp.trim()] = 1; return o; } // #93 : seulement les employeurs présents dans un contrat enregistré

function ficheInput(L, F, el, ev) {
  const a = F.a, k = el.dataset.f;
  const v = el.type === 'checkbox' ? el.checked : el.value;
  if (k === '__type') { const [t, c] = v.split('|'); a.type = t; if (c) a.cat = c; if (c === 'ae' && !AE_AB[a.aeNat]) a.aeNat = lastAeNat(); if (t === 'emploi') { F.calOpen = !dayList(a).length; F.sel = dayList(a); } syncAuto(a); return drawLayer(L); }
  if (k === 'tpm') { // saisie au clavier dans la liste : validée à la sortie du champ ou avec Entrée
    if (ev.type !== 'change' || !F.tp) return;
    const t = parseHM(v); if (t === null) return toast('Heure non reconnue (ex. 9h30)');
    if (t) horSet(F, F.tp.i, F.tp.k, t); F.tp = null; return drawLayer(L);
  }
  if (k.startsWith('d.')) {
    const [, i, kk] = k.split('.'); const list = dayList(a);
    while (a.days.length < list.length) a.days.push({});
    const d = a.days[+i] = a.days[+i] || {};
    if (!d.date) d.date = DS(list[+i]);
    d[kk] = v; if (kk === 'pmidi') d.mpmidi = true; if (kk === 'psoir') d.mpsoir = true;
    if (!artCach(a) && hasHoraires(a)) a.hAuto = true; syncAuto(a); // V22.18 (#28)
    // #124 heure tapée au clavier : on attend la sortie du champ pour redessiner (sinon la 2e chiffre des minutes est perdue)
    if (el.type === 'time' && ev.type === 'change' && document.activeElement === el) { el.dataset.dirty = '1'; return; }
    return drawLayer(L);
  }
  if (k === 'heures') { a.heures = v; a.hAuto = !has(v); syncAuto(a); }
  else if (k === 'brut') { a.brut = v; a.auto = !has(v); syncAuto(a); }
  else if (k === 'emp') {
    a.emp = v;
    if (ev.type === 'change' || knownEmps()[v.trim()]) { if (F.isNew && !has(a.coffre) && has(v)) a.coffre = lastCoffre(v, a.id); }
    syncAuto(a);
  }
  else if (['netpaye', 'netai', 'netimp', 'reglement', 'brutb', 'heuresb', 'hsex', 'depass'].includes(k)) {
    a[k] = v;
    if (k === 'netai' && bulAvantPas(a)) a.netpaye = v; // V22.22 (#11) avant 2019 : net payé = net à payer
    if (k === 'reglement') { a.regAuto = false; if (el.dataset.tmp && v === el.dataset.tmp && ev.type !== 'change') return; }
    if (has(v) && k !== 'reglement') a.docs.bulletin = true;
  }
  else if (k === 'start' || k === 'end') { a[k] = v; if (k === 'start' && (!a.end || a.end < v)) a.end = v; if (F.isNew || a.per === ymOf(F.origStart || '')) a.per = v ? ymOf(a.start) : ''; a.jours = ''; a.days = []; }
  else { const pk = k === 'prime' || k === 'voy', p0 = pk ? primesOf(a) : 0; a[k] = v; if (pk) syncPrime(a, p0); else if (['hdeb', 'hfin', 'pmidi', 'psoir', 'cachets', 'nuit'].includes(k)) syncAuto(a); }
  if (el.tagName === 'TEXTAREA' || (k === 'emp' && ev.type === 'input') || k === 'coffre' || k === 'prod') return; // pas de redessin pendant la frappe libre
  drawLayer(L);
}
function ficheAct(L, F, n, el, ev) {
  const a = F.a;
  if (n === 'pdfImp' || n === 'bulImp') return pdfPick({L, F}); // bulImp : le bulletin remplit cette fiche
  if (n === 'bulPage') return pdfPick({L, F, page: true}); // V22.27 page suivante d'un bulletin lu sur des captures
  if (n === 'calDay') { calTap(F, +el.dataset.d); F.flou = false; return drawLayer(L); }
  if (n === 'ovOpen') { const o = S.acts.find(x => x.id === el.dataset.id); if (o) openFiche(o); return; }
  if (n === 'calYm') { const k = +el.dataset.d; F.calYm = ymAdd(F.calYm, k); drawLayer(L); return fxSlide([L.el.querySelector('.calh .cm'), L.el.querySelector('.cal.fin')], k); } // V21 le mois glisse dans le sens du changement
  if (n === 'calOk') { applySel(F); F.calOpen = false; return drawLayer(L); }
  if (n === 'calEdit') { F.calOpen = true; F.sel = dayList(a); F.calYm = a.start ? ymOf(a.start) : F.calYm; return drawLayer(L); }
  if (n === 'tpOpen') { const i = +el.dataset.i, k = el.dataset.k; F.tp = F.tp && F.tp.i === i && F.tp.k === k ? null : {i, k}; return drawLayer(L); }
  if (n === 'tpX') { F.tp = null; return drawLayer(L); }
  if (F.tp && ['tpH', 'tpM', 'tpClr', 'tpOk'].includes(n)) {
    const {i, k} = F.tp, x = a.days[i] || {}, cur = x[k] || a[k] || '';
    if (n === 'tpH') { const c = el.closest('.tpc'); F.tpScroll = c ? c.scrollTop : null; horSet(F, i, k, el.dataset.v + ':' + (cur ? cur.slice(3, 5) : '00')); return drawLayer(L); }
    if (n === 'tpM') { horSet(F, i, k, (cur ? cur.slice(0, 2) : (k === 'hdeb' ? '09' : '18')) + ':' + el.dataset.v); F.tp = null; return drawLayer(L); }
    if (n === 'tpClr') { horSet(F, i, k, ''); F.tp = null; return drawLayer(L); }
    if (n === 'tpOk') { const inp = L.el.querySelector('[data-f="tpm"]'), v = parseHM(inp && inp.value); if (v === null) return toast('Heure non reconnue (ex. 9h30)'); if (v) horSet(F, i, k, v); F.tp = null; return drawLayer(L); }
  }
  if (n === 'horTog') return fxToggle(L.el, '.horb', !F.horOpen, () => { F.horOpen = !F.horOpen; drawLayer(L); }, () => L.el.querySelector('[data-a="horTog"] > svg'));
  if (n === 'horAll') { const list = dayList(a); while (a.days.length < list.length) a.days.push({}); const d0 = a.days[0] || {}; const hd = d0.hdeb || a.hdeb, hf = d0.hfin || a.hfin; a.hdeb = hd; a.hfin = hf; list.forEach((d, i) => { const x = a.days[i] = a.days[i] || {}; if (!x.date) x.date = DS(d); x.hdeb = hd; x.hfin = hf; if (d0.mpmidi) { x.pmidi = d0.pmidi; x.mpmidi = true; } if (d0.mpsoir) { x.psoir = d0.psoir; x.mpsoir = true; } }); if (!artCach(a)) a.hAuto = true; syncAuto(a); toast('Horaires appliqués à ' + plural(list.length, 'jour')); return drawLayer(L); }
  if (n === 'colTog') { F.open = F.open || {}; const k = el.dataset.k, sel = '.colh[data-k="' + k + '"]'; return fxToggle(L.el, '.colc:has(> ' + sel + ') > .colb', !F.open[k], () => { F.open[k] = !F.open[k]; drawLayer(L); }, () => L.el.querySelector(sel + ' > svg')); } // #196·7
  if (n === 'recalc') { a.auto = true; syncAuto(a); return drawLayer(L); }
  if (n === 'fset') { const k = el.dataset.k, p0 = k === 'voy' ? primesOf(a) : 0; a[k] = el.dataset.v; if (k === 'aeNat') S.p.aeNatLast = el.dataset.v; if (k === 'sem' && a.emp && S.emps[a.emp.trim()]) S.emps[a.emp.trim()].sem = el.dataset.v; /* V22.29 : mémoire par employeur */ if (k === 'voy') syncPrime(a, p0); else syncAuto(a); return drawLayer(L); }
  if (n === 'nbul') {
    const v = el.dataset.v;
    if (String(a.nbul) === v) { a.nbul = ''; a.docs.bulletin = false; }
    else { a.nbul = v; a.docs.bulletin = true; }
    return drawLayer(L);
  }
  if (n === 'doc') { a.docs[el.dataset.k] = !a.docs[el.dataset.k]; return drawLayer(L); }
  if (n === 'empEdit') { openEmp(el.dataset.e, () => { syncAuto(a); drawLayer(L); }); return; }
  if (n === 'ficheDel') {
    if (U.delArm !== 'fiche') { U.delArm = 'fiche'; drawLayer(L); setTimeout(() => { if (U.delArm === 'fiche') { U.delArm = null; if (LAYERS.includes(L)) drawLayer(L); } }, 3500); return; }
    U.delArm = null; closeLayer(L); fxCollapse(a.id, () => { S.acts = S.acts.filter(x => x.id !== a.id); changed(); toast('Activité supprimée'); }); return; // #196·11
  }
  if (n === 'ficheSave') { if (saveFiche(L, F)) { fxAfter(() => fxGlow(a.id)); closeLayer(L); } return; } // #196·11
  if (n === 'ficheNav') {
    if (!saveFiche(L, F, true)) return;
    const list = [...S.acts].filter(x => x.start).sort((x, y) => x.start < y.start ? -1 : x.start > y.start ? 1 : 0);
    const i = list.findIndex(x => x.id === a.id), j = i + (+el.dataset.d);
    if (j < 0 || j >= list.length) { toast('Pas d\'autre activité'); return; }
    closeLayer(L); openFiche(list[j]); return;
  }
}
function saveFiche(L, F, quiet) {
  const a = F.a;
  if (a.type === 'emploi') {
    if (F.calOpen && F.sel.length && !F.flou) { applySel(F); F.calOpen = false; } // jours à préciser non touchés : on garde le contrat tel quel
    if (!dayList(a).length) { toast('Choisis les dates du contrat'); return false; }
    a.emp = (a.emp || '').trim();
    if (F.isNew) syncAuto(a); // #179
    const mn = minHeures(a);
    if (!a.hAuto && has(a.heures) && num(a.heures) < mn && a.cat !== 'artiste' && a.cat !== 'ae') { a.heures = sNum(mn); toast('Heures remontées au minimum garanti : ' + fH(mn) + ' h (base × jours)', 3500); syncAuto(a); }
  } else {
    if (!a.start) { toast('Indique le premier jour'); return false; }
    if (!a.end) a.end = a.start;
    if (a.end < a.start) { toast('Le dernier jour précède le premier'); return false; }
    if (!a.per) a.per = ymOf(a.start);
  }
  if (!a.per) a.per = ymOf(a.start);
  if (F.grp) { bulRepartir(a, F.grp); F.grp = null; } // bulletin qui paie aussi d'autres contrats
  const i = S.acts.findIndex(x => x.id === a.id);
  const saved = clone(a);
  if (i >= 0) S.acts[i] = saved; else S.acts.push(saved);
  if (a.type === 'emploi' && a.emp && !S.emps[a.emp]) S.emps[a.emp] = {conv:'', baseH:'', baseS:'', rate:'', custom:{}};
  F.isNew = false;
  changed(true);
  if (!quiet) toast('Enregistré');
  return true;
}
function duplicate(id) {
  const s = S.acts.find(x => x.id === id); if (!s) return;
  const d = clone(s);
  d.id = newId();
  for (const k of ['netai', 'brutb', 'heuresb', 'netimp', 'netpaye', 'hsex', 'depass', 'depassBul', 'reglement', 'note', 'nbul', 'coffre']) d[k] = '';
  d.regAuto = false; d.docs = {bulletin:false, aem:false};
  d.coffre = s.coffre || '';
  // #8 contrat indépendant : sans dates (on choisit les jours), le reste est repris
  const h0 = (s.days || []).find(x => x && x.hdeb) || {};
  d.start = ''; d.end = ''; d.per = ''; d.jours = ''; d.days = []; if (!d.hdeb && h0.hdeb) { d.hdeb = h0.hdeb; d.hfin = h0.hfin; }
  openFiche(d, {isNew: true});
}
