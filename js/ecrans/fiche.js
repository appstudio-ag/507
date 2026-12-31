'use strict'; // 507 · Fenêtre Fiche d'activité (contrat) : champs, calendrier, horaires, primes, enregistrement (voir CARTE.md)
// ===================================================================
// FICHE D'ACTIVITÉ (Fiche contrat)
// ===================================================================
const sNum = n => { n = r2(n); return Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ','); };
const clone = o => JSON.parse(JSON.stringify(o));
const TYPE_OPTS = [['emploi|technicien', 'Emploi · technicien'], ['emploi|artiste', 'Emploi · artiste'], ['emploi|rg', 'Emploi · régime général'], ['emploi|ae', 'Auto-entrepreneur'], ['formation', 'Formation'], ['suspension', 'Suspension']];
// V23.6 arrêts et congés, liste de l'onglet « Arrêt ou congé » (longue durée : case de la fiche maladie ; adoption : même entrée et mêmes calculs que maternité, le type d'un ancien arrêt est gardé) ; formation et suspension ne sont plus proposées, seulement gardées
const ARRET_OPTS = [['maladie', 'Arrêt maladie'], ['at', 'Accident du travail'], ['maternite', 'Congé maternité ou adoption'], ['paternite', 'Congé paternité'], ['naissance', 'Congé supplémentaire de naissance']];

// garde : les heures déjà remplies restent telles quelles (options de la fiche, brut, employeur d'un contrat enregistré) ; seuls les horaires, les jours et un champ vidé les recalculent
function syncAuto(a, garde) {
  if (a.type !== 'emploi') return;
  if (a.cat === 'artiste' && a.cach === 'oui' && a.cAuto) a.cachets = String(dayList(a).length || ''); // V24.15 un cachet par jour, tant que le nombre n'est pas saisi
  if (a.hAuto && !(garde && has(a.heures))) a.heures = dayList(a).length ? sNum(autoHeures(a)) : '';
  const c = calcBrut(a);
  if (c.ok) { a.brutc = sNum(c.total); if (a.auto) a.brut = sNum(c.total); }
}
// primes (voyage + autre) : les changer n'ajoute ou ne retire que leur montant au brut, sans toucher aux heures
function primesOf(a) { return voyDe(a, reglesDe(a)) + num(a.prime); }
// V23.11 primes comprises dans le brut enregistré : avant cette version, la prime de voyage valait 57,77 € ou 115,55 € à toute date
function primesDans(a) {
  const p = primesOf(a), v0 = a.voy === 'simple' ? 57.77 : a.voy === 'ar' ? 115.55 : 0; if (!v0 || !a.auto || !has(a.brut)) return p;
  const c = calcBrut(a), e = p - num(a.prime) - v0; return c.ok && e && Math.abs(c.total - e - num(a.brut)) < .02 ? p - e : p;
}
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
// V23.45 catégorie d'un nouveau contrat : la dernière enregistrée, puis celle du dernier contrat avec l'employeur choisi, sauf choix fait à la main (F.catMain)
const catDefaut = () => {
  if (S.p.catLast === 'artiste' || S.p.catLast === 'technicien') return S.p.catLast;
  let b = null; for (const a of S.acts) if (a.type === 'emploi' && (a.cat === 'artiste' || a.cat === 'technicien') && (!b || (a.start || '') > (b.start || ''))) b = a;
  return b ? b.cat : 'technicien';
};
const catEmp = (emp, exceptId) => { // même nom exact d'abord, sinon nom proche (lastCatOf)
  const n = (emp || '').trim(); if (!n) return '';
  let b = null; for (const a of S.acts) if (a.id !== exceptId && a.type === 'emploi' && !isAE(a) && (a.emp || '').trim() === n && (!b || (a.start || '') > (b.start || ''))) b = a;
  return b ? b.cat : lastCatOf(n);
};
// V24.15 artiste au cachet ou à l'heure. Nouveau contrat : le dernier choix chez cet employeur (au cachet par défaut), sauf choix fait dans la fiche (F.cachMain)
// ou nombres déjà remplis (copie, import). Contrat enregistré : seulement s'il vient de passer en artiste (neuf)
function cachSuit(F, neuf) {
  const a = F.a; if (a.type !== 'emploi') return;
  if (a.cat !== 'artiste') { if (a.cAuto) a.cachets = ''; a.cach = ''; a.cAuto = false; F.cachMain = false; if (a.hAuto && a.heures === '0') a.heures = ''; return; }
  if (!F.isNew && !neuf || F.cachMain) return;
  if (has(a.cachets) && !a.cAuto) a.cach = 'oui';
  else if (!a.hAuto && has(a.heures)) a.cach = 'non';
  else cachMode(a, cachDef(empOf(a)));
}
// nombre de cachets encore automatique et bulletin seul sur ce contrat : 12, 24, 36 h… = autant de cachets, plus sûr que « 1 par jour »
function cachBul(F) { const a = F.a, h = num(a.heuresb); if (F.grp || !artCach(a) || !a.cAuto || !(h > 0) || h % 12 || h / 12 === num(a.cachets)) return false; a.cachets = sNum(h / 12); a.cAuto = false; syncAuto(a); return true; }
function cachVide(L, F) { const c = L.el.querySelector('#f-c'), b = L.el.querySelector('#f-hb'), a = F.a; if (b) b.addEventListener('blur', () => { if (!L.drawing && cachBul(F)) { drawLayer(L); toast(plural(num(a.cachets), 'cachet') + ', d\'après les heures du bulletin'); } }); if (c) c.addEventListener('blur', () => { if (L.drawing || has(a.cachets) || a.cAuto || !artCach(a)) return; a.cAuto = true; syncAuto(a); drawLayer(L); }); }
// passer du cachet à l'heure (ou changer de type) puis revenir rend les heures et les cachets d'avant : saisis à la main toujours, calculés si ni les jours, ni les horaires, ni l'employeur n'ont bougé
const hCle = a => [a.type, a.cat, artCach(a)].join('|'), hSig = a => JSON.stringify([a.emp, a.start, a.end, a.jours, a.days, a.hdeb, a.hfin]);
function hRange(F) { const {heures, hAuto, cachets, cAuto} = F.a; (F.hM = F.hM || {})[hCle(F.a)] = {heures, hAuto, cachets, cAuto, sig: hSig(F.a)}; }
function hRend(F) {
  const a = F.a, m = (F.hM || {})[hCle(a)]; if (!m) return; const same = m.sig === hSig(a);
  if (!m.hAuto || same) { a.heures = m.heures; a.hAuto = m.hAuto; }
  if (artCach(a) && !m.cAuto && has(m.cachets)) { a.cachets = m.cachets; a.cAuto = false; }
}
function cachMode(a, v) { a.cach = v; a.cAuto = v === 'oui'; a.hAuto = true; a.heures = ''; if (v === 'non') a.cachets = ''; }
// prix du cachet jamais saisi : inconnu, ou l'employeur n'a que le salaire de technicien
const empTech = n => S.acts.some(b => b.type === 'emploi' && !isAE(b) && b.cat !== 'artiste' && (b.emp || '').trim() === n);
const baseManque = a => !base(a).bs || artCach(a) && !num(a.bases) && !num(empOf(a).baseC) && empTech((a.emp || '').trim());
const qteTxt = a => { const h = heuresOf(a); return artCach(a) ? plural(num(a.cachets), 'cachet') + (h ? ' + ' + fH(h) + '\u00a0h' : '') : fH(h) + '\u00a0h'; };
function openFiche(a, opt={}) {
  const isNew = !a || opt.isNew;
  if (isNew && !opt.brou) empMenage(); // V24.16
  const d = a ? clone(a) : blankAct('emploi');
  if (!a) { d.per = ''; d.cat = catDefaut(); }
  const sel = dayList(d);
  // #204 à la création : estimation dépliée ; contrat déjà enregistré : estimation repliée, bulletin déplié
  const open = isNew ? {est: true, bul: false, com: false} : {est: false, bul: true, com: has(d.note)};
  const flou = !isNew && !opt.hor && joursFlous(d); // jours à préciser : on part des deux bornes de la période et des jours déjà datés ; V23.40 opt.hor (horaires du jour depuis l'Accueil) : pas de calendrier, les horaires tout de suite
  const grp = isNew ? [] : bulGroupe(d); // ce contrat porte le bulletin d'autres contrats : sa fiche montre les totaux
  const F = {a: d, isNew, grp: grp.length ? {ids: grp.map(b => b.id), w: Object.fromEntries([d, ...grp].map(x => [x.id, {h: num(x.heuresb), b: num(x.brutb)}]))} : null, open, flou, calOpen: d.type === 'emploi' && (!sel.length || flou), calYm: d.start ? ymOf(d.start) : (U.page === 'agenda' && U.agYm ? U.agYm : CURYM), sel: flou ? [...new Set([D(d.start), D(d.end), ...(d.days || []).filter(x => x && x.date).map(x => D(x.date))])].sort((x, y) => x - y) : sel, horOpen: false, perDay: (d.days || []).some(x => x && (x.hdeb || x.hfin)), origPer: d.per, origStart: d.start, vide: !a, cat1: d.cat};
  for (const f of ['heuresb', 'brutb']) if (grp.length && [d, ...grp].some(x => has(x[f]))) d[f] = sNum(r2([d, ...grp].reduce((t, x) => t + num(x[f]), 0)));
  const L = {kind: 'fiche', F, html: () => ficheH(F), act: (n, el, ev) => ficheAct(L, F, n, el, ev), input: (el, ev) => ficheInput(L, F, el, ev), after: () => { tpAfter(L, F); cachVide(L, F); siretApres(L, F); }};
  if (isNew && d.cat === 'ae' && !AE_AB[d.aeNat]) d.aeNat = lastAeNat();
  if (isNew) { F.cachMain = d.cat === 'artiste' && !!d.cach; cachSuit(F); syncAuto(d); } // #179 : un contrat déjà enregistré garde son brut et ses heures tant qu'on ne le modifie pas
  F.s0 = brSig(F); // V22.46 ce qui est saisi ensuite est gardé en brouillon
  openLayer(L);
  return L;
}
function selPhrase(sel, cap) { if (!sel.length) return ''; return datesPhrase(sel, ymOf(DS(sel[sel.length-1])), cap, true); }
function draftWithSel(a, sel, M = {}) {
  const b = {...a, days: a.days};
  if (!sel.length) { b.start = ''; b.end = ''; b.jours = ''; b.days = []; return b; }
  const old = {}; for (const [i, d] of dayList(a).entries()) old[d] = a.days[i] || {};
  b.start = DS(sel[0]); b.end = DS(sel[sel.length-1]); b.jours = String(sel.length);
  b.days = sel.map(d => ({...(old[d] || M[d] || {}), date: DS(d)}));
  return b;
}
// V22.46 (#12) appelé à chaque jour touché ; F.dm : horaires des jours décochés, rendus si on les recoche ; F.perA : le mois de rattachement suit les dates
function applySel(F) {
  const a = F.a, M = F.dm = F.dm || {}; for (const [i, d] of dayList(a).entries()) M[d] = a.days[i] || {};
  if (F.perA == null) F.perA = F.isNew || !has(a.per) || a.per === ymOf(F.origStart || '');
  const b = draftWithSel(a, F.sel, M);
  if (F.mod) copieJours(F, b.days);
  Object.assign(a, {start: b.start, end: b.end, jours: b.jours, days: b.days});
  if (F.perA) a.per = a.start ? ymOf(a.start) : '';
  syncAuto(a);
  const m = F.mod; if (m && !m.e && a.hAuto && m.h && m.n === F.sel.length && m.cle === copieCle(a)) { a.heures = m.h; syncAuto(a, true); } // autant de jours, mêmes horaires : mêmes heures que l'original
}
// contrat dupliqué : F.mod.j = horaires et pauses de chaque jour de l'original, repris dans l'ordre (1er jour choisi = 1er jour de l'original) ; les jours en plus restent sans horaires.
// F.mod.e : horaires retouchés dans la copie ; seuls les jours ajoutés ensuite sont alors remplis
const copieCle = a => (a.emp || '').trim() + '|' + hCle(a);
function copieJours(F, days) {
  const m = F.mod; if (m.s != null && JSON.stringify(F.a.days) !== m.s) m.e = true;
  days.forEach((x, i) => { if (!m.e || !Object.keys(x).some(k => k !== 'date')) days[i] = {...m.j[i], date: x.date}; });
  m.s = JSON.stringify(days);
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
  const a = F.a, ym = F.calYm, sel = F.sel, s = sel[0], e = sel[sel.length-1], du = isAE(a) ? 'de la mission' : 'du contrat';
  let o = '<div class="calh"><b>Dates ' + du + '</b><span class="sp"></span><button class="cna" data-a="calYm" data-d="-1" aria-label="Mois précédent">‹</button><b class="cm">' + mShort(ym) + ' ' + ym.slice(0, 4) + '</b><button class="cna" data-a="calYm" data-d="1" aria-label="Mois suivant">›</button></div>';
  const help = F.flou ? 'Période du ' + fDM(a.start) + ' au ' + fDM(a.end) + ' sans le détail des jours : touche les jours réellement travaillés.' : !sel.length ? 'Touche le premier jour ' + du + '.' : sel.length === 1 ? 'Plus d\'une journée ? Touche aussi le dernier jour.' : 'Touche un jour pour le cocher ou le décocher.';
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
  o += '</div><div class="calleg"><span><i class="lg on"></i>choisi</span>' + (busy.size ? '<span><i class="lg busy"></i>autre contrat ou arrêt</span>' : '') + '<span><i class="lg td"></i>aujourd\'hui</span></div>';
  if (F.flou) o += '<button class="btn w" style="height:44px;margin-top:12px" data-a="calOk">Garder ces ' + sel.length + ' jours</button>'; // période sans le détail des jours : seul cas où il faut confirmer
  return o;
}
const ficheKind = a => a.type === 'emploi' ? (isAE(a) ? 'fac' : 'ctt') : isArret(a) ? 'arr' : '';
function ficheType(L, F, v) { // v : « emploi|catégorie », « maladie »…
  const a = F.a, [t, c] = v.split('|'), rien = F.isNew && !brDirty(F); if (a.type === 'emploi' && !isAE(a)) F.cat0 = a.cat;
  hRange(F); a.type = t; a.ald = false; if (c && t === 'emploi') a.cat = c; if (c === 'ae' && !AE_AB[a.aeNat]) a.aeNat = lastAeNat(); if (t === 'emploi') { F.calOpen = !dayList(a).length; F.sel = dayList(a); } F.tried = false; cachSuit(F, true); hRend(F); syncAuto(a, !F.isNew); cachBul(F);
  if (rien) F.s0 = brSig(F); // rien n'était saisi : changer de type seul ne fait pas un brouillon
  return drawLayer(L);
}
function ficheH(F) {
  const a = F.a, t = a.type;
  const ar = isArret(a), tv = t === 'emploi' ? 'emploi|' + (a.cat || 'technicien') : t === 'adoption' ? 'maternite' : t;
  const tl = (TYPE_OPTS.find(x => x[0] === tv) || TYPE_OPTS[0])[1];
  // #132 libellé court dans la pastille (la liste garde les libellés complets)
  const TYPE_SHORT = {'emploi|technicien': 'Technicien', 'emploi|artiste': 'Artiste', 'emploi|rg': 'Régime général', 'emploi|ae': 'Auto-entrepreneur', maladie: 'Maladie', at: 'Accident du travail', maternite: 'Maternité ou adoption', paternite: 'Paternité', naissance: 'Naissance'}, tls = TYPE_SHORT[tv] || tl;
  const title = t === 'emploi' ? (isAE(a) ? 'Facture' : 'Contrat') : t === 'maladie' || t === 'at' ? 'Arrêt' : ar ? 'Congé' : TYPES[t];
  // V23.6 la liste ne montre que les types de l'onglet choisi ; facture neuve : un seul type, pas de liste. Fiche enregistrée (sans onglets) : un contrat peut encore devenir une facture, et l'inverse
  const opts = (ar ? ARRET_OPTS : TYPE_OPTS.filter(([v]) => v === tv || (v.startsWith('emploi|') && (!F.isNew || v !== 'emploi|ae')))).map(([v, n]) => '<option value="' + v + '"' + (v === tv ? ' selected' : '') + '>' + n + '</option>').join('');
  // V23.19 pas de croix : on sort par « Enregistrer » ou « Annuler » (ou Retour du téléphone, qui garde un brouillon)
  let hd = '<div class="sheet"><div class="hd fhd"><h2>' + title + '</h2>';
  if (!F.isNew) hd += '<span class="fnav"><button class="ib" data-a="ficheNav" data-d="-1" aria-label="Activité précédente">' + I.left + '</button><button class="ib" data-a="ficheNav" data-d="1" aria-label="Activité suivante">' + I.right + '</button></span>';
  if (!F.isNew || !isAE(a)) hd += '<span class="typesel"><span class="pill acc" style="font-size:13px;padding:6px 12px;">' + tls + ' ▾</span><select data-f="__type" aria-label="Type d\'activité">' + opts + '</select></span>';
  hd += '</div>';
  let b = '';
  if (t === 'emploi') {
    b = (F.isNew && !isAE(a) ? '<button class="pimp" data-a="pdfImp">' + I.doc + '<span class="sp"><b>Importer un bulletin de paie</b><span>Ou le justificatif France Travail</span></span>' + I.right + '</button>' : '') + ficheEmploi(F);
    // #144 contrat en double ou qui chevauche un autre contrat (jours en commun)
    const ov = overlaps(a, F.sel);
    if (ov.length) {
      const o0 = ov[0], w = '<div class="tx-w"><span class="ic-w">⚠</span><div class="sp"><b>' + (o0.same ? 'Contrat en double' : 'Contrat qui chevauche') + '</b> « ' + esc(o0.a.emp || '—') + ' · ' + datesPhrase(dayList(o0.a), ymOf(o0.a.start), false, true) + ' » : ' + plural(o0.n, 'jour', 'jours') + ' en commun. S\'il s\'agit du même contrat, ses heures seraient comptées deux fois.' + (ov.length > 1 ? ' (et ' + plural(ov.length - 1, 'autre contrat', 'autres contrats') + ')' : '') + ' <a class="lnk" data-a="ovOpen" data-id="' + esc(o0.a.id) + '" style="margin:0;display:inline;white-space:nowrap">Voir ›</a></div></div>';
      const i = b.indexOf('<div class="card', 5); b = i > 0 ? b.slice(0, i) + w + b.slice(i) : w + b;
    }
  }
  else b = ar ? ficheArret(a) : ficheAutre(F);
  // #205 commentaire : hauteur automatique (2 lignes au moins), pas de poignée de redimensionnement
  const ta = () => '<textarea class="inp ta-auto" rows="2" data-f="note" aria-label="Commentaire">' + esc(a.note) + '</textarea>';
  b += t === 'emploi' ? colCard(F, 'com', 'Commentaire', has(a.note) ? esc(String(a.note).split('\n')[0].slice(0, 40)) + (String(a.note).length > 40 ? '…' : '') : 'aucun', ta) : '<div class="card"><h3>Commentaire</h3>' + ta() + '</div>';
  if (!F.isNew) b += '<button class="btn d w" data-a="ficheDel">' + I.trash + (U.delArm === 'fiche' ? 'Toucher encore pour supprimer' : 'Supprimer l\'activité') + '</button>';
  // V22.46 (#15) fiche neuve : contrat, facture ou arrêt, choisi en haut (la pastille de droite garde le type précis)
  if (F.isNew && !F.bul && ficheKind(a)) b = segH('fkind', [['ctt', 'Contrat'], ['fac', 'Facture'], ['arr', 'Arrêt ou congé']], ficheKind(a), 'data-a="fkind"').replace('class="seg"', 'class="seg segl fkind"') + b;
  return hd + '<div class="bd"><div class="in">' + brFicheH(F) + b + '</div></div><div class="ft">' + ficheFt(F) + '</div>' + siretFicheH(F) + '</div>';
}
// V22.36 (#33) champs obligatoires d'un contrat : employeur, dates, salaire (salaire de base, brut estimé OU brut du bulletin : un seul suffit).
// Arrêts et congés : premier et dernier jour (arretMiss). Formation et suspension gardent leurs règles.
function ficheMiss(F) {
  const a = F.a; if (a.type !== 'emploi') return isArret(a) ? arretMiss(a) : [];
  const m = [];
  if (!(a.emp || '').trim()) m.push(isAE(a) ? 'client' : 'employeur');
  if (!dayList(a).length) m.push(isAE(a) ? 'date de la mission' : 'date du contrat');
  if (!(num(a.brut) > 0 || num(a.brutb) > 0 || (!isAE(a) && base(a).bs > 0))) m.push(isAE(a) ? 'montant facturé' : 'salaire (salaire de base, brut estimé ou brut du bulletin)');
  return m;
}
function ficheFt(F) {
  const m = F.tried ? ficheMiss(F) : []; // V23.7 rien avant le premier appui sur « Enregistrer »
  return (m.length ? '<div class="fmiss">⚠ Impossible d\'enregistrer, il manque : ' + m.join(', ') + '</div>' : '') + '<div class="in"><button class="btn p" data-a="ficheSave">Enregistrer</button><button class="btn" data-a="close" data-drop="1">Annuler</button></div>';
}
function ficheFtSync(L, F) { brNote(L); const ft = L.el && L.el.querySelector('.sheet > .ft'), t = document.createElement('div'); t.innerHTML = ficheFt(F); if (ft && ft.innerHTML !== t.innerHTML) ft.innerHTML = t.innerHTML; } // V22.46 remplacé seulement s'il change : sinon l'appui sur « Enregistrer » qui quitte le champ était perdu
// #198 écart à partir duquel le brut du bulletin est signalé (15 % du brut estimé, 30 € au moins)
const BRUT_ECART = .15;
// #203 bloc repliable de la fiche : en-tête touchable, résumé quand il est replié
function colCard(F, k, title, sum, body) {
  const op = !!(F.open && F.open[k]);
  return '<div class="card colc' + (op ? ' op' : '') + '"><div class="colh" data-a="colTog" data-k="' + k + '"><h3>' + title + '</h3>' + (op ? '' : '<span class="colsum">' + sum + '</span>') + (op ? I.up : I.down) + '</div>' + (op ? '<div class="colb">' + body() + '</div>' : '') + '</div>';
}
// V22.46 (#11) noms déjà saisis : les 6 derniers utilisés d'abord (date du contrat le plus récent), puis les autres de A à Z
function sugNames(k, f) {
  const D0 = {}; for (const a of S.acts) { const n = a.type === 'emploi' ? (a[f] || '').trim() : '', d = a.end || a.start || ''; if (n && !(D0[n] >= d)) D0[n] = d; }
  const az = (x, y) => x.localeCompare(y, 'fr'), L = Object.keys(D0).sort((x, y) => D0[x] < D0[y] ? 1 : D0[x] > D0[y] ? -1 : az(x, y)), r = 6;
  SUGS[k] = [...L.slice(0, r), ...L.slice(r).sort(az)]; SUGS[k].rec = L.length > r ? r : 0;
}
function ficheEmploi(F) {
  const a = F.a, emp = (a.emp || '').trim(), e = S.emps[emp] || {};
  const {bh, bs} = base(a);
  let o = '<div class="card"><div class="fld"><label for="f-emp">' + (isAE(a) ? 'Client' : 'Employeur') + '</label><div class="gemp"><input id="f-emp" class="inp big' + bulCls(F, 'emp') + '" data-f="emp" data-sug="emps" autocomplete="off" value="' + esc(a.emp) + '">' + gcDotH(a) + '</div></div>'; // V23 pastille : couleur de l'employeur dans Google Agenda
  o += '<div class="fld" style="margin-top:-4px"><label for="f-prod">' + (isAE(a) ? 'Projet' : 'Tournage / production') + ' <span class="mut" style="font-weight:400">(facultatif)</span></label><input id="f-prod" class="inp" data-f="prod" data-sug="prods" autocomplete="off" value="' + esc(a.prod || '') + '"></div>';
  sugNames('emps', 'emp'); sugNames('prods', 'prod'); // #9 tournages déjà saisis
  if (emp && !isAE(a)) {
    // V23.25 base saisie pour cet employeur : « base 304 € / 8 h » ; payé à l'heure : « base 8 h · 28,50 €/h » ; salaire vide : « base 8 h »
    const hb = fH(bh) + '\u00a0h', eur = n => fE(n, Number.isInteger(r2(n)) ? 0 : 2), nb = t => ' · <span style="white-space:nowrap">' + t + '</span>';
    const bt = artCach(a) ? (bs ? nb('cachet ' + eur(bs)) : '') : artHor(a) ? (bs ? nb(eur(bs / bh) + '/h') : '') : num(e.baseS) ? nb('base ' + eur(num(e.baseS)) + ' / ' + hb) : nb('base ' + hb) + (num(e.rate) ? nb(eur(num(e.rate)) + '/h') : '');
    const lbl = e.conv ? 'Convention : ' + convLabel(e.conv) + bt : 'Aucune convention (taux simple)' + (bs ? bt : '');
    o += '<div class="row" style="margin-top:-2px">' + I.bank.replace('class="ic"', 'class="ic" style="width:16px;height:16px;color:var(--t2);flex:none"') + '<span class="sub sp" style="font-size:13px">' + lbl + (bs ? '' : '<br><span style="color:var(--amb-t)">' + (artCach(a) ? 'Prix du cachet' : artHor(a) ? 'Taux horaire' : 'Salaire de base') + ' à renseigner pour calculer le brut</span>') + '</span><button class="ib" data-a="empEdit" data-e="' + esc(emp) + '" aria-label="Réglages de l\'employeur" style="color:var(--acc)">' + I.pen + '</button></div>';
  }
  o += '</div>' + ensH(a);
  // dates
  o += '<div class="card">';
  if (F.calOpen) o += calH(F);
  { const list = dayList(a), op = F.calOpen; // V22.46 (#12) calendrier ouvert : jours, heures et brut estimé suivent chaque jour touché, juste dessous
    if (!op || (list.length && !F.flou)) o += '<div class="dline"' + (op ? ' style="margin-top:12px;border-top:1px solid var(--line);padding-top:12px"' : '') + '>' + I.cal + '<div class="sp"><b>' + (list.length ? selPhrase(list, true) : 'Aucune date') + '</b><div class="sub">' + plural(list.length, 'jour') + (isAE(a) && op ? '' : ' · ' + qteTxt(a)) + (op && !isAE(a) && num(a.brut) > 0 ? ' · ~' + fE(num(a.brut)) + '\u00a0brut' : '') + '</div></div>' + (op ? '<button class="btn mod" data-a="calOk">Replier</button>' : '<button class="btn mod" data-a="calEdit">' + I.pen.replace('class="ic"', 'class="ic" style="width:16px;height:16px"') + 'Modifier</button>') + '</div>';
    if (list.length && !F.flou && !isAE(a)) o += horairesH(F); }
  o += '</div>';
  if (isAE(a)) return o + aeH(a);
  // #200 heures et brut estimés intégrés au bloc « Rémunération estimée » ; #203 blocs repliables
  const n = dayList(a).length, cb = calcBrut(a), same = cb.ok && Math.abs(cb.total - num(a.brut)) < .01; // #179 brut figé : le détail n'est montré que s'il correspond
  const hE = heuresEst(a), N = nets(a);
  o += colCard(F, 'est', 'Rémunération estimée', (artCach(a) ? plural(num(a.cachets), 'cachet') + (hE ? ' + ' + fH(hE) + ' h' : '') : fH(hE) + ' h') + (num(a.brut) ? ' · ' + fE(num(a.brut)) : ''), () => {
    const gris = has(a.brutb) ? ' gris' : '', art = a.cat === 'artiste', auC = artCach(a), bA = base(a);
    let c = has(a.brutb) ? '<div class="sub gris-n">Le bulletin est saisi : ces estimations ne comptent plus dans les calculs.</div>' : ''; // V22.18 (#26)
    if (art) c += '<div class="lbl" style="margin-bottom:6px">Tu es payé</div>' + segH('cach', [['oui', 'au cachet'], ['non', 'à l\'heure']], auC ? 'oui' : 'non', 'data-a="fset"') + '<div style="height:14px"></div>'; // V24.15
    const champ = (id, k, lbl, hint, v, big) => '<div class="fld" style="margin:0"><label for="' + id + '">' + lbl + '</label><span class="hint">' + hint + '</span><input id="' + id + '" class="inp' + (big ? ' big' : '') + gris + '" inputmode="decimal" data-f="' + k + '" value="' + esc(v) + '">' + douteH(v) + '</div>';
    c += '<div class="g2">' + (auC ? champ('f-c', 'cachets', 'Cachets', a.cAuto ? '1 par jour · modifiable' : 'saisi · vider = 1 par jour', a.cachets, true)
      : champ('f-h', 'heures', 'Heures', a.hAuto ? (hasHoraires(a) ? 'calculé avec les horaires' : 'auto · modifiable') : 'saisie manuelle · vider = calcul', a.heures, true));
    c += champ('f-b', 'brut', 'Brut estimé', a.auto ? (!cb.ok ? (auC ? 'prix du cachet inconnu' : artHor(a) ? 'taux horaire inconnu' : 'salaire de base inconnu') : same ? (auC ? fN(num(a.cachets)) + ' × ' + fE(bA.bs) : artHor(a) ? fH(hE) + ' h × ' + fE(bA.rr, 2) : n + ' × ' + fE(bA.bs)) : 'calculé à la création · <a data-a="recalc">recalculer</a>') : 'saisi à la main · <a data-a="recalc">recalculer</a>', a.brut, true) + '</div>';
    if (auC) c += '<div class="sub" style="margin-top:8px">France Travail compte 12 h par cachet : ' + plural(num(a.cachets), 'cachet') + ' = ' + fH(12 * num(a.cachets)) + '\u00a0h.' + (hasHoraires(a) && !comedien(a) ? ' Tes horaires n\'ajoutent pas d\'heures sup. : le cachet est un forfait.' : '') + '</div><div style="height:12px"></div>' + champ('f-h', 'heures', 'Heures en plus des cachets', 'facultatif · répétitions payées à l\'heure', a.hAuto ? '' : a.heures) + (heuresEst(a) && !num(e.rate) ? '<div class="sub" style="margin-top:6px">Ces heures comptent pour tes 507 h, mais pas dans le brut estimé : 507 ne connaît pas ton taux horaire. Ajoute leur salaire au brut.</div>' : '');
    { const R = reglesDe(a); // V22.23 (#19) heures sup. à la journée ou à la semaine
      const sM = semOf(a), mem = !a.sem && !!sM; // V22.29 : dernier choix gardé pour l'employeur
      if ((num(R.w1h) > 0 || sM) && !R.hsem && !artCach(a) && !artHor(a) && sem5(semainesDe(a))) { /* V22.36 (#32) : le choix n'apparaît qu'avec 5 jours chez l'employeur dans une même semaine */ const nS = cb.ok ? cb.sem : 0, nT = dayList(a).length;
        c += '<hr class="sep"><div class="lbl" style="margin-bottom:6px">Contrat à la journée ou à la semaine</div>' + segH('sem', [['', 'auto'], ['jour', 'à la journée'], ['sem', 'à la semaine']], sM, 'data-a="fset"');
        c += '<div class="sub" style="margin-top:6px">' + (mem ? 'Ton dernier choix chez cet employeur. ' : '') + (sM === 'jour' ? 'Contrat à la journée, comme un contrat de moins de 5 jours.' : sM === 'sem' ? 'Contrat à la semaine : heures sup. dès la ' + num(R.w1h) + 'e heure de la semaine.' : nS ? (nS === nT ? 'Contrat à la semaine' : nS + ' jour' + (nS > 1 ? 's' : '') + ' sur ' + nT + ' en contrat à la semaine') + ' : 5 jours ou plus dans la même semaine (lundi → dimanche), heures sup. dès la ' + num(R.w1h) + 'e heure.' : 'Contrat à la journée : moins de 5 jours dans la semaine.') + ' Change-le seulement si ton bulletin dit autre chose.</div>'; } }
    if (artTv(a)) { const m = musOf(a), g = genOf(a), prod = empOf(a).conv === 'prod'; // V24.12 artistes de télévision : leurs majorations ne sont pas celles des techniciens
      c += '<hr class="sep"><div class="lbl" style="margin-bottom:6px">Ton métier</div>' + segH('mus', [['non', 'comédien, autre'], ['oui', 'musicien']], m ? 'oui' : 'non', 'data-a="fset"');
      if (!m || prod) c += '<div class="lbl" style="margin:12px 0 6px">Type d\'émission</div>' + segH('gen', [['flux', 'enregistrée'], ...(m ? [] : [['fic', 'fiction']]), ['dir', 'en direct']], m && g === 'fic' ? 'flux' : g, 'data-a="fset"')
        + '<div class="sub" style="margin-top:6px">' + (m ? (artCach(a) ? 'Ton cachet couvre un service ou une journée. ' : '') + (g === 'dir' ? 'En direct, seuls la nuit (+25 %) et le 1er mai (+100 %) sont majorés.' : 'Nuit à +25 %, dimanche à +50 %, jours fériés à +100 %.')
          : (artCach(a) ? 'Ton cachet couvre 9 h, maquillage compris. ' : '') + 'Heures sup. dès la 10e heure. ' + (g === 'dir' ? 'En direct, ni la nuit ni les jours fériés ne sont majorés, sauf le 1er mai.' : 'Jours fériés à +100 %. Nuit à +100 %, de ' + (g === 'fic' ? '20 h à 6 h du 21 décembre au 20 mars, de 22 h à 7 h le reste de l\'année' : 'minuit à 7 h') + (artCach(a) ? ' ; dès 6 h de nuit, ton cachet du jour est doublé.' : '.'))) + '</div>'; }
    else if (empOf(a).conv === 'prod' && !artCach(a)) { const g = genOf(a), dc = decoOf(a); // V24.6 production audiovisuelle : la nuit et les heures sup. dépendent du type de production et du métier
      c += '<hr class="sep"><div class="lbl" style="margin-bottom:6px">Type de production</div>' + segH('gen', [['flux', 'plateau, flux'], ['fic', 'fiction, docu']], g, 'data-a="fset"');
      c += '<button class="swl" style="margin-top:6px" data-a="fset" data-k="deco" data-v="' + (dc ? 'non' : 'oui') + '" role="switch" aria-checked="' + dc + '"><span class="sw' + (dc ? ' on' : '') + '"><i></i></span>Décor, machinerie ou éclairage</button>';
      if (g === 'fic' || dc) c += '<div class="sub" style="margin-top:6px">' + [g === 'fic' ? 'Nuit de 20 h à 6 h du 21 décembre au 20 mars, de 22 h à 7 h le reste de l\'année.' : '', dc ? 'Nuit à +50 %, et heures sup. à +100 % dès la 48e heure de la semaine.' : ''].filter(Boolean).join(' ') + '</div>'; }
    { const R = reglesDe(a); // V24.6 télédiffusion : le voyage hors horaires se paie en part de journée
      c += '<hr class="sep"><div class="lbl" style="margin-bottom:6px">Prime de voyage</div>' + segH('voy', voyJ(R) ? [['', 'aucune'], ['j05', '½ jour'], ['j1', '1 jour'], ['j15', '1,5 jour']] : [['', 'aucune'], ['simple', 'aller simple'], ['ar', 'aller-retour']], a.voy || '', 'data-a="fset"');
      if (voyJ(R)) c += '<div class="sub" style="margin-top:6px">Voyage en dehors de tes horaires : ½ journée de salaire jusqu\'à 4 h, 1 journée jusqu\'à 8 h, 1,5 journée au-delà.</div>'; }
    c += '<div class="fld" style="margin-top:10px"><label for="f-pr">Autre prime (€)</label><input id="f-pr" class="inp" inputmode="decimal" data-f="prime" value="' + esc(a.prime) + '">' + douteH(a.prime) + '</div>';
    if (same) c += '<div class="bl"><div style="font-weight:600;color:var(--ink);margin-bottom:2px">Détail du brut calculé</div>' + cb.lines.map(l => '<div class="kv"><span>' + esc(l.l) + '</span><span class="n">' + fE(l.v, 2) + '</span></div>').join('') + '<div class="kv" style="border-top:1px solid var(--line);margin-top:4px;padding-top:4px"><span>Total</span><b class="n">' + fE(cb.total, 2) + '</b></div></div>';
    return c;
  });
  // fiche de paie
  const nb = String(a.nbul ?? '');
  const bulSum = nb === '0' ? 'payé avec un autre contrat' : has(a.netpaye) ? 'net payé ' + fE(num(a.netpaye), 2) : has(a.brutb) ? 'brut ' + fE(num(a.brutb), 2) : 'à saisir';
  o += colCard(F, 'bul', 'Fiche de paie', bulSum, () => {
    let c = '<div class="pcards"><button class="pc' + (nb === '1' ? ' on' : '') + '" data-a="nbul" data-v="1">' + I.doc + '<b>Sa propre fiche</b><span>net à suivre ici</span></button><button class="pc' + (nb === '0' ? ' on' : '') + '" data-a="nbul" data-v="0">' + I.link + '<b>Payé avec un autre contrat</b><span>aucun net ici</span></button></div>';
    if (nb === '0') { const po = bulPorteur(a); c += '<div class="sub" style="margin-top:10px">La paie de cet emploi est gérée dans un autre bulletin' + (po ? ', saisi sur le contrat ' + datesPhrase(dayList(po), ymOf(po.start), false, true) + ' (part de ce contrat : ' + [has(a.heuresb) ? fH(num(a.heuresb)) + ' h' : '', has(a.brutb) ? fE(num(a.brutb), 2) + ' brut' : ''].filter(Boolean).join(' · ') + ')' : '') + '.</div>' + docBulH(F); }
    else {
      // #201 heures du bulletin ; #202 heures et brut estimés pré-remplis en ambre italique tant que la saisie reste à faire
      const pre = (k, est) => has(a[k]) ? '' : ' placeholder="' + esc(est) + '"';
      let cachN = ''; const anyTodo = !has(a.heuresb) || !has(a.brutb), todo = k => has(a[k]) ? (anyTodo ? '<span class="hint">&nbsp;</span>' : '') : '<span class="hint todo">estimé · à saisir</span>';
      c += docBulH(F) + '<button class="pimp" style="margin:12px 0 0" data-a="bulImp">' + I.doc + '<span class="sp"><b>Importer un bulletin de paie</b><span>Remplit les champs ci-dessous</span></span>' + I.right + '</button>';
      c += bulNote(F);
      c += '<div class="g2" style="margin-top:12px"><div class="fld"><label for="f-hb">Heures du bulletin</label>' + todo('heuresb') + '<input id="f-hb" class="inp pre' + bulCls(F, 'heuresb') + '" inputmode="decimal" data-f="heuresb" value="' + esc(a.heuresb || '') + '"' + pre('heuresb', hE ? sNum(r2(hE)) : '') + '>' + douteH(a.heuresb) + '</div>';
      if (artCach(a) && has(a.heuresb)) cachN = '<div class="sub" style="grid-column:1/-1;margin:-4px 0 8px">ⓘ Tes cachets comptent déjà 12 h chacun : ce contrat vaut ' + fH(heuresOf(a) + 12 * num(a.cachets)) + '\u00a0h pour tes 507 h (' + qteTxt(a) + ').</div>'; // V24.15
      c += '<div class="fld"><label for="f-bb">Brut du bulletin</label>' + todo('brutb') + '<input id="f-bb" class="inp pre' + bulCls(F, 'brutb') + '" inputmode="decimal" data-f="brutb" value="' + esc(a.brutb || '') + '"' + pre('brutb', num(a.brut) ? sNum(r2(num(a.brut))) : '') + '>' + douteH(a.brutb);
      // #198 brut du bulletin nettement différent du brut estimé
      const eb = F.grp ? [a, ...F.grp.ids.map(id => S.acts.find(x => x.id === id)).filter(Boolean)].reduce((t, x) => t + num(x.brut), 0) : num(a.brut), bb = num(a.brutb);
      if (has(a.brutb) && eb > 0 && Math.abs(bb - eb) > Math.max(30, eb * BRUT_ECART)) c += '<div class="fwarn">⚠ ' + (bb > eb ? '+' : '−') + fN(Math.abs(bb - eb) / eb * 100, 0) + ' % par rapport au brut estimé (' + fE(eb, 2) + '). Vérifie la saisie.</div>';
      c += '</div>';
      if (F.grp) { const gm = F.grp.ids.map(id => S.acts.find(x => x.id === id)).filter(Boolean); if (gm.length) c += '<div class="sub" style="grid-column:1/-1;margin:-4px 0 6px">ⓘ Totaux du bulletin, qui paie aussi ' + (gm.length > 1 ? 'les contrats ' : 'le contrat ') + gm.map(x => datesPhrase(dayList(x), ymOf(x.start), false, true)).join(', ') + ' : heures et brut sont répartis entre les contrats.</div>'; }
      c += cachN;
      const avP = bulAvantPas(a); // V22.22 (#11) avant 2019 : « Net à payer » (= net avant impôt = net payé) et « Net imposable »
      c += '<div class="fld"><label for="f-na">' + (avP ? 'Net à payer' : 'Net avant impôt') + '</label>' + (avP ? '<span class="hint">avant 2019, pas de prélèvement</span>' : '') + '<input id="f-na" class="inp' + bulCls(F, 'netai') + '" inputmode="decimal" data-f="netai" value="' + esc(a.netai) + '">' + douteH(a.netai) + '</div><div class="fld"><label for="f-ni">Net imposable</label>' + (avP ? '<span class="hint">&nbsp;</span>' : '') + '<input id="f-ni" class="inp' + bulCls(F, 'netimp') + '" inputmode="decimal" data-f="netimp" value="' + esc(a.netimp) + '">' + douteH(a.netimp) + '</div>';
      if (!avP) c += '<div class="fld"><label for="f-np">Net payé</label><input id="f-np" class="inp' + bulCls(F, 'netpaye') + '" inputmode="decimal" data-f="netpaye" value="' + esc(a.netpaye) + '">' + douteH(a.netpaye, has(a.netai) && has(a.netpaye) && num(a.netpaye) - num(a.netai) > .02 ? fE(num(a.netpaye) - num(a.netai), 2) + ' de plus que le net avant impôt : vérifie ces deux montants.' : '') + '</div>';
      c += '<div class="fld"><label for="f-rg">Date de règlement</label><input id="f-rg" type="date" class="inp' + bulCls(F, 'reglement') + '" data-f="reglement" data-reg="1" value="' + esc(a.reglement) + '">' + (a.regAuto && a.reglement ? '<span class="hint">automatique (virement)</span>' : '') + (reglLoin(a) ? '<div class="fwarn">⚠ Cette date est dans le futur : vérifie l\'année. L\'impôt du contrat est compté l\'année du règlement.</div>' : '')
        + (!reglLoin(a) && a.start && payYear(a) !== a.start.slice(0, 4) ? '<div class="sub" style="margin-top:4px">ⓘ Payé en ' + payYear(a) + ' : son impôt compte en ' + payYear(a) + ', pas en ' + a.start.slice(0, 4) + '.</div>' : '') + '</div></div>';
      if (!avP && !has(a.netpaye) && N.netpaye) c += '<div class="sub" style="margin:-2px 0 4px">ⓘ Estimé : net payé ~' + fE(N.netpaye, 2) + '</div>';
      // #155 / #199 : taux non transmis = seulement le montant non prélevé
      { const ii = !avP && impInfo(a); if (ii) c += '<div class="sub" style="margin:-2px 0 4px">ⓘ ' + (ii.prel ? prelTxt(a, ii) : ii.inc ? 'Aucun impôt prélevé sur ce bulletin' : transmisAt(ymOf(a.end || a.start)) ? 'Impôt non prélevé : <b style="color:var(--red)">' + fE(ii.amt, 2) + '</b> auraient dû être prélevés (taux ' + fN(ii.rate * 100, 1) + ' %)' : 'Impôt non prélevé : <b style="color:var(--red)">' + fE(ii.amt, 2) + '</b>') + '</div>'; }
      // #212 heures sup. défiscalisées (montant net exonéré) et heures de dépassement (montant brut) : totaux par employeur dans « Préparer ta déclaration »
      c += '<div class="g2" style="margin-top:8px"><div class="fld"><label for="f-hx">HS défiscalisées</label><span class="hint">montant net exonéré</span><input id="f-hx" class="inp' + bulCls(F, 'hsex') + '" inputmode="decimal" data-f="hsex" value="' + esc(a.hsex || '') + '">' + douteH(a.hsex) + '</div><div class="fld"><label for="f-dp">Dépassement</label><span class="hint">heures de dépassement, brut</span><input id="f-dp" class="inp' + bulCls(F, 'depass') + '" inputmode="decimal" data-f="depass" value="' + esc(a.depass || '') + '">' + douteH(a.depass) + '</div></div>';
      if (num(a.hsex) > 0 && (num(a.depass) > 0 || num(a.depassBul) > 0)) c += '<div class="fwarn" style="color:var(--amb-t)">⚠ Le bulletin mentionne ces heures comme des heures de dépassement' + (num(a.depass) > 0 ? '' : ' (' + fE(num(a.depassBul), 2) + ')') + ', mais elles sont défiscalisées.</div>'; // V22.19 (#2) ; V22.31 en orange, dépassement du bulletin laissé vide ; V24.21 texte plus simple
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
    c += '<div class="lbl" style="margin:12px 0 6px">Documents reçus</div><div class="g2"><button class="tog dt' + (a.docs.bulletin ? ' on' : '') + '" data-a="doc" data-k="bulletin">' + chkI(a.docs.bulletin) + 'Bulletin</button><button class="tog dt' + (a.docs.aem ? ' on' : '') + '" data-a="doc" data-k="aem">' + chkI(a.docs.aem) + 'AEM/GUSO</button></div>' + docCttH(F);
    return c;
  });
  return o;
}
// V24.8 régime général : heures d'enseignement comptées pour les 507 h (estEns, droits.js)
function ensH(a) {
  if (a.type !== 'emploi' || a.cat !== 'rg') return '';
  const sw = (k, on, l) => '<button class="swl" style="margin:0" data-a="' + k + '" role="switch" aria-checked="' + on + '"><span class="sw' + (on ? ' on' : '') + '"><i></i></span>' + l + '</button>';
  let o = '<div class="card">' + sw('ens', !!a.ens, 'J\'y donne des cours');
  if (a.ens) o += '<div style="height:16px"></div>' + sw('ens50', ensMax() > 70, 'J\'ai 50 ans ou plus');
  return o + '<div class="sub" style="margin-top:10px">' + (a.ens ? 'Ces heures comptent pour les 507 h : ' + ensMax() + ' h au plus sur la période' + (ensMax() > 70 ? '' : ', 120 h à partir de 50 ans') + '. L\'école ou le centre doit être agréé et les cours porter sur ton métier. Le salaire n\'entre pas dans le calcul de l\'allocation.' : 'Des heures d\'enseignement dans un établissement agréé peuvent compter pour les 507 h.') + '</div></div>';
}
// V22.43 valeur impossible sous son champ : pas un nombre, négative, ou sup (message du champ). Averti, jamais bloqué : une régularisation peut être négative
const pasNombre = v => has(v) && !/^-?\d[\d.,]*$/.test(String(v).replace(/[\s€]/g, ''));
function douteH(v, sup) { const m = pasNombre(v) ? 'Ce n\'est pas un nombre (exemple : 8,5).' : num(v) < 0 ? 'Valeur négative : à garder seulement pour une régularisation.' : sup; return m ? '<div class="fwarn">⚠ ' + m + '</div>' : ''; }
// #122 auto-entrepreneur : montant facturé, nature, heures retenues par France Travail
function aeH(a) {
  const h = aeHeures(a), N = nets(a);
  let o = '<div class="card"><h3>Facture</h3><div class="fld"><label for="f-b">Montant facturé (chiffre d\'affaires, €)</label><input id="f-b" class="inp big' + (has(a.brutb) ? ' gris' : '') + '" inputmode="decimal" data-f="brut" value="' + esc(a.brut) + '">' + douteH(a.brut) + '</div>';
  const nat = aeNatOf(a);
  o += '<div class="lbl" style="margin:10px 0 6px">Nature de l\'activité</div><div class="natb"><b>' + AE_NL[nat] + '</b> · abattement ' + Math.round(AE_AB[nat] * 100) + ' %<a class="lnk" data-a="taxSet">Changer dans Admin › Taux d\'impôt ›</a></div>';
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
  const pauseChk = (key, val, lab, idx) => '<label class="chk" style="min-height:36px;font-size:13px"><input type="checkbox" data-f="d.' + idx + '.' + key + '"' + (val ? ' checked' : '') + '> ' + lab + '</label>';
  list.forEach((d, i) => {
    const x = a.days[i] || {}, di = dayInfo(a, i, bh);
    // sélecteur en liste (heures, minutes par quart d'heure) à la place du cadran du navigateur ; saisie au clavier possible dans la liste
    const tb = (kk, l) => { const v = x[kk] || a[kk] || '', on = F.tp && F.tp.i === i && F.tp.k === kk; return '<button type="button" class="inp tpb' + (on ? ' on' : '') + '" data-a="tpOpen" data-i="' + i + '" data-k="' + kk + '" aria-label="' + l + '" aria-expanded="' + on + '">' + (v ? esc(v) : '<span class="mut">--:--</span>') + '</button>'; };
    o += '<div class="hrow"><b>' + capF(shortDay(d)) + ' ' + mShort(ymOf(DS(d))) + '</b>' + tb('hdeb', 'Début') + '<span class="mut">→</span>' + tb('hfin', 'Fin') + '<span class="sub hh">' + (di ? fH(r2(di.h)) + ' h' : '') + '</span></div>';
    if (F.tp && F.tp.i === i) o += tpopH(F, a, x, d);
    if (di) o += '<div class="sub" style="margin:0 0 2px 64px">Pauses décomptées' + (!x.mpmidi && a.pmidi === '' && !x.mpsoir && a.psoir === '' ? ' <span class="tiny">(auto)</span>' : '') + '</div><div style="margin:0 0 4px 64px"><div class="row" style="flex-wrap:wrap;gap:0 10px">' + pauseChk('pmidi', di.pm, 'Déjeuner ' + fH(num(p.midiDur)) + ' h', i) + pauseChk('psoir', di.ps, 'Dîner ' + fH(num(p.soirDur)) + ' h', i) + '</div><div class="row" style="gap:10px">' + pauseChk('pperso', x.pperso, 'Perso', i) + (x.pperso ? '<span class="row" style="gap:4px"><input class="inp" style="width:64px;min-height:32px" inputmode="numeric" data-f="d.' + i + '.pmin" aria-label="Durée de la pause perso en minutes" value="' + esc(x.pmin || '') + '"><span class="sub">min</span></span>' : '') + '</div></div>';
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
  d[kk] = v; if (!artCach(a) && hasHoraires(a)) a.hAuto = true; syncAuto(a); // V22.18 (#28) des horaires saisis : leur total remplace la dernière saisie manuelle des heures
}
// V22.46 (#13) début choisi : la liste passe toute seule à la fin si elle manque, puis se ferme
function tpNext(L, F) {
  const {i, k} = F.tp, x = F.a.days[i] || {}, go = k === 'hdeb' && !(x.hfin || F.a.hfin);
  F.tp = go ? {i, k: 'hfin'} : null; drawLayer(L); if (go) fxSlide([L.el.querySelector('.tpop')], 1);
}
// liste des heures : garder sa position après un choix, sinon centrer l'heure choisie (8 h par défaut ; pour la fin, 9 h après le début)
function tpAfter(L, F) {
  const c = F.tp && L.el.querySelector('.tpc.tph'); if (!c) return;
  if (F.tpScroll != null) { c.scrollTop = F.tpScroll; F.tpScroll = null; return; }
  const x = F.a.days[F.tp.i] || {}, hd = F.tp.k === 'hfin' && (x.hdeb || F.a.hdeb), b = c.querySelector('button.on') || c.children[hd ? Math.min(23, +hd.slice(0, 2) + 9) : 8]; if (b) c.scrollTop = b.offsetTop - c.clientHeight / 2 + b.offsetHeight / 2;
  const box = L.el.querySelector('.tpop'), bd = L.el.querySelector('.bd');
  if (box && bd) { const r = box.getBoundingClientRect(), rb = bd.getBoundingClientRect(); if (r.bottom > rb.bottom - 8) bd.scrollTop += (r.bottom - rb.bottom + 16) * ZK(bd); }
}
function ficheAutre(F) {
  const a = F.a, t = a.type;
  let o = '<div class="card">';
  if (t === 'formation') o += '<div class="fld"><label>Organisme</label><input class="inp" aria-label="Organisme" data-f="emp" value="' + esc(a.emp) + '"></div>';
  o += '<div class="g2"><div class="fld"><label>Premier jour</label><input type="date" aria-label="Premier jour" class="inp" data-f="start" value="' + esc(a.start) + '"></div><div class="fld"><label>Dernier jour</label><input type="date" aria-label="Dernier jour" class="inp" data-f="end" value="' + esc(a.end) + '"></div></div>';
  o += '<div class="fld"><label>Mois de rattachement</label><input type="month" aria-label="Mois de rattachement" class="inp" data-f="per" value="' + esc(a.per) + '"></div>';
  if (t === 'formation') {
    o += '<div class="fld"><label>Heures du mois</label><input class="inp" aria-label="Heures du mois" inputmode="decimal" data-f="heures" value="' + esc(a.heures) + '">' + douteH(a.heures) + '</div>';
    o += '<label class="chk"><input type="checkbox" data-f="remun"' + (a.remun ? ' checked' : '') + '> Formation rémunérée</label>';
    if (a.remun) o += '<div class="fld"><label>Brut du mois</label><input class="inp" aria-label="Brut du mois" inputmode="decimal" data-f="brut" value="' + esc(a.brut) + '">' + douteH(a.brut) + '</div>';
    o += '<label class="chk"><input type="checkbox" data-f="susp"' + (a.susp ? ' checked' : '') + '> Suspend l\'indemnisation</label>';
    o += '<label class="chk"><input type="checkbox" data-f="ptp"' + (a.ptp ? ' checked' : '') + '> Projet de transition professionnelle (PTP)</label>';
    o += '<div class="sub">' + (a.ptp ? 'PTP : chaque heure compte comme une heure travaillée (pas de limite de 338 h), son brut entre dans le salaire de référence.' : 'Formations : 338 h au maximum pour les 507 h, sans compter dans le calcul de l\'allocation.') + '</div>';
  } else o += '<div class="sub">Suspension d\'un contrat : comptée 5 heures par jour pour les 507 h. Pas d\'allocation pendant la suspension.</div>';
  return o + '</div>';
}
function knownEmps() { const o = {}; for (const a of S.acts) if (a.type === 'emploi' && has(a.emp)) o[a.emp.trim()] = 1; return o; } // #93 : seulement les employeurs présents dans un contrat enregistré
// V24.16 employeur sans aucun contrat (contrat annulé ou supprimé, essai) : ses réglages sont oubliés à la nouvelle fiche suivante, pour qu'il redevienne un nouvel employeur.
// Pas dès la fermeture : « Reprendre » et « Annuler la suppression » doivent retrouver ses réglages. Une saisie gardée en brouillon compte comme un contrat.
function empMenage() {
  const o = knownEmps(); let n = 0;
  for (const F of [...brAll().map(b => b.F), ...LAYERS.map(L => L.F)]) if (F && F.a && has(F.a.emp)) o[F.a.emp.trim()] = 1;
  for (const e of Object.keys(S.emps)) if (!o[e.trim()]) { delete S.emps[e]; n++; }
  if (n) changed(true);
}

// V23.18 employeur sans salaire de base : ses réglages s'ouvrent tout seuls, une seule fois par fiche ; le crayon reste pour la suite
// V23.21 aussi pour un employeur déjà connu (contrats importés…), à chaque nouvelle saisie de son nom tant que ce salaire manque
function empNouveau(L, F) {
  const a = F.a, nom = (a.emp || '').trim();
  if (!nom || a.type !== 'emploi' || isAE(a) || F.empVu === nom || !baseManque(a)) return;
  const ouvrir = () => {
    if (PDOWN) return setTimeout(ouvrir, 50); // l'appui qui a quitté le champ (Enregistrer, Fermer…) se termine d'abord
    if (LAYERS[LAYERS.length - 1] !== L || (a.emp || '').trim() !== nom || isAE(a) || !baseManque(a)) return;
    if (F.empVu !== nom) { // V23.19 la fenêtre sort du crayon : s'il est hors de l'écran, il remonte d'abord
      F.empVu = nom;
      if (document.activeElement) document.activeElement.blur(); // range le clavier du téléphone
      const c = L.el.querySelector('[data-a="empEdit"]'), bd = c && c.closest('.bd'), y = bd ? c.getBoundingClientRect().bottom - bd.getBoundingClientRect().bottom : 0;
      if (y > -12) { bd.scrollBy({top: y + bd.clientHeight / 3, behavior: RM() ? 'auto' : 'smooth'}); return setTimeout(ouvrir, RM() ? 0 : 380); }
    }
    empRegler(L, F, nom);
  };
  setTimeout(ouvrir, 60);
}
const empRegler = (L, F, nom) => openEmp(nom, () => { if (F.isNew && F.a.cat === 'artiste' && (F.a.cAuto || F.a.hAuto) && cachDef(empOf(F.a)) !== F.a.cach) { F.cachMain = false; cachMode(F.a, cachDef(empOf(F.a))); } syncAuto(F.a, !F.isNew); drawLayer(L); }, F.a.cat === 'artiste', F.a.cach);

function ficheInput(L, F, el, ev) {
  if (el.dataset.f === '__siret' || el.dataset.f === '__sirnom') { if (F.sir) F.sir[el.dataset.f === '__siret' ? 'txt' : 'nom'] = el.value; return; } // V24.58
  const a = F.a, k = el.dataset.f;
  const v = el.type === 'checkbox' ? el.checked : el.value;
  if (k === '__type') { if (v.startsWith('emploi|') && v !== 'emploi|ae') F.catMain = true; return ficheType(L, F, v); }
  if (k === 'tpm') { // saisie au clavier dans la liste : validée à la sortie du champ ou avec Entrée
    if (ev.type !== 'change' || !F.tp) return;
    const t = parseHM(v); if (t === null) return toast('Heure non reconnue (ex. 9h30)');
    if (t) { horSet(F, F.tp.i, F.tp.k, t); return tpNext(L, F); } F.tp = null; return drawLayer(L);
  }
  if (k.startsWith('ij.')) { arretInput(a, k, v); return drawLayer(L); } // V22.45 versement d'indemnités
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
  else if (k === 'brut') { a.brut = v; a.auto = !has(v); syncAuto(a, true); }
  else if (k === 'cachets') { a.cachets = v; a.cach = 'oui'; a.cAuto = false; syncAuto(a); } // vidé : 1 par jour seulement en quittant le champ (cachVide), pour pouvoir taper un autre nombre
  else if (k === 'emp') {
    a.emp = v;
    if (ev.type === 'change' || knownEmps()[v.trim()]) { if (F.isNew && !has(a.coffre) && has(v)) a.coffre = lastCoffre(v, a.id); }
    if (ev.type === 'change' && F.isNew && !F.catMain && !isAE(a) && (!has(a.cachets) || a.cAuto)) a.cat = catEmp(v, a.id) || F.cat1;
    if (ev.type === 'change') cachSuit(F);
    syncAuto(a, !F.isNew); gcDot(L, F);
    if (ev.type === 'change') empNouveau(L, F);
  }
  else if (['netpaye', 'netai', 'netimp', 'reglement', 'brutb', 'heuresb', 'hsex', 'depass'].includes(k)) {
    a[k] = v;
    if (k === 'netai' && bulAvantPas(a)) a.netpaye = v; // V22.22 (#11) avant 2019 : net payé = net à payer
    if (k === 'reglement') a.regAuto = false;
    if (has(v) && k !== 'reglement') a.docs.bulletin = true;
  }
  else if (k === 'start' || k === 'end') { a[k] = v; if (k === 'start' && !isArret(a) && (!a.end || a.end < v)) a.end = v; if (F.isNew || a.per === ymOf(F.origStart || '')) a.per = v ? ymOf(a.start) : ''; a.jours = ''; a.days = []; }
  else { const pk = k === 'prime' || k === 'voy', p0 = pk ? primesDans(a) : 0; a[k] = v; if (pk) syncPrime(a, p0); else if (['hdeb', 'hfin', 'pmidi', 'psoir', 'nuit'].includes(k)) syncAuto(a, k === 'nuit'); }
  if (el.tagName === 'TEXTAREA' || (k === 'emp' && ev.type === 'input') || k === 'coffre' || k === 'prod') return ficheFtSync(L, F); // pas de redessin pendant la frappe libre (V22.36 : le bouton Enregistrer suit)
  drawLayer(L);
}
// V23.49 impôt prélevé d'un bulletin comparé à ce que donne ton taux (Admin › Taux d'impôt) : le taux vient toujours de là, jamais du bulletin.
// Même mois que les tableaux de Revenus (impMois). Moins d'1 € d'écart : arrondis.
function prelTxt(a, ii) {
  const pr = 'Impôt prélevé : <b style="color:var(--ok)">' + fE(ii.amt, 2) + '</b>', ym = a.start ? impMois(a) : CURYM;
  if (!tauxConnu(ym)) return pr + '. Ajoute ton taux dans Admin › Taux d\'impôt pour savoir si c\'est assez.';
  const t = persoRate(ym), d = r2(ii.ni * t - ii.amt), env = has(a.netimp) ? '' : 'environ ', tx = 'à ton taux de ' + fN(t * 100, 1) + ' %';
  return pr + '. ' + (Math.abs(d) < 1 ? 'C\'est le bon montant ' + tx + '.' : d > 0 ? 'Pas assez prélevé ' + tx + ' : il manque ' + env + '<b style="color:var(--red)">' + fE(d, 2) + '</b>.' : 'Prélevé en trop ' + tx + ' : ' + env + '<b style="color:var(--ok)">' + fE(-d, 2) + '</b>.');
}
function ficheAct(L, F, n, el, ev) {
  const a = F.a;
  if (n === 'brGo' || n === 'brDel') return brAct(n, el.dataset.id, L);
  if (n === 'fkind') { const v = el.dataset.v; return v === ficheKind(a) ? undefined : ficheType(L, F, v === 'fac' ? 'emploi|ae' : v === 'arr' ? 'maladie' : 'emploi|' + (F.cat0 || catDefaut())); }
  if (n === 'taxSet') return globalAct(n, el, ev); // V22.46 « Changer dans Admin » (le lien ne faisait rien)
  if (n === 'pdfImp' || n === 'bulImp') return pdfPick({L, F, bul: n === 'bulImp', titre: 'Importer un bulletin de paie'}); // bulImp : le bulletin remplit cette fiche, même pas encore enregistrée (V23.49)
  if (n.startsWith('sir')) return siretAct(L, F, n); // V24.58
  if (n === 'docVoir' || n === 'docCtt') return docFicheAct(L, F, n, el); // V24.86
  if (n === 'bulPage') return pdfPick({L, F, page: true}); // V22.27 page suivante d'un bulletin lu sur des captures
  if (n === 'gcOpen' || n === 'gcCoul') return gcFicheAct(L, F, n, el);
  if (n === 'calDay') { calTap(F, +el.dataset.d); F.flou = false; F.tp = null; applySel(F); return drawLayer(L); } // V22.46 (#12)
  if (n === 'ovOpen') { const o = S.acts.find(x => x.id === el.dataset.id); if (o) openFiche(o); return; }
  if (n === 'calYm') { const k = +el.dataset.d; F.calYm = ymAdd(F.calYm, k); drawLayer(L); return fxSlide([L.el.querySelector('.calh .cm'), L.el.querySelector('.cal.fin')], k); } // V21 le mois glisse dans le sens du changement
  if (n === 'calOk') { if (F.flou) { F.flou = false; applySel(F); } F.calOpen = false; return drawLayer(L); }
  if (n === 'calEdit') { F.calOpen = true; F.sel = dayList(a); F.calYm = a.start ? ymOf(a.start) : F.calYm; return drawLayer(L); }
  if (n === 'tpOpen') { const i = +el.dataset.i, k = el.dataset.k; F.tp = F.tp && F.tp.i === i && F.tp.k === k ? null : {i, k}; return drawLayer(L); }
  if (n === 'tpX') { F.tp = null; return drawLayer(L); }
  if (F.tp && ['tpH', 'tpM', 'tpClr', 'tpOk'].includes(n)) {
    const {i, k} = F.tp, x = a.days[i] || {}, cur = x[k] || a[k] || '';
    if (n === 'tpH') { const c = el.closest('.tpc'); F.tpScroll = c ? c.scrollTop : null; horSet(F, i, k, el.dataset.v + ':' + (cur ? cur.slice(3, 5) : '00')); return drawLayer(L); }
    if (n === 'tpM') { horSet(F, i, k, (cur ? cur.slice(0, 2) : (k === 'hdeb' ? '09' : '18')) + ':' + el.dataset.v); return tpNext(L, F); }
    if (n === 'tpClr') { horSet(F, i, k, ''); F.tp = null; return drawLayer(L); }
    if (n === 'tpOk') { const inp = L.el.querySelector('[data-f="tpm"]'), v = parseHM(inp && inp.value); if (v === null) return toast('Heure non reconnue (ex. 9h30)'); if (v) { horSet(F, i, k, v); return tpNext(L, F); } F.tp = null; return drawLayer(L); }
  }
  if (n === 'horTog') return fxToggle(L.el, '.horb', !F.horOpen, () => { F.horOpen = !F.horOpen; drawLayer(L); }, () => L.el.querySelector('[data-a="horTog"] > svg'));
  if (n === 'horAll') { const list = dayList(a); while (a.days.length < list.length) a.days.push({}); const d0 = a.days[0] || {}; const hd = d0.hdeb || a.hdeb, hf = d0.hfin || a.hfin; a.hdeb = hd; a.hfin = hf; list.forEach((d, i) => { const x = a.days[i] = a.days[i] || {}; if (!x.date) x.date = DS(d); x.hdeb = hd; x.hfin = hf; if (d0.mpmidi) { x.pmidi = d0.pmidi; x.mpmidi = true; } if (d0.mpsoir) { x.psoir = d0.psoir; x.mpsoir = true; } if (d0.pperso) { x.pperso = true; x.pmin = d0.pmin; } else delete x.pperso; }); if (!artCach(a) && hasHoraires(a)) a.hAuto = true; syncAuto(a); toast('Horaires appliqués à ' + plural(list.length, 'jour')); return drawLayer(L); }
  if (n === 'colTog') { F.open = F.open || {}; const k = el.dataset.k, sel = '.colh[data-k="' + k + '"]'; return fxToggle(L.el, '.colc:has(> ' + sel + ') > .colb', !F.open[k], () => { F.open[k] = !F.open[k]; drawLayer(L); }, () => L.el.querySelector(sel + ' > svg')); } // #196·7
  if (n === 'ens') { a.ens = !a.ens; return drawLayer(L); }
  if (n === 'ens50') { S.p.ens50 = ensMax() > 70 ? '' : 'oui'; changed(true); return drawLayer(L); }
  if (n === 'recalc') { a.auto = true; syncAuto(a, true); return drawLayer(L); }
  if (n === 'fset') { const k = el.dataset.k, p0 = k === 'voy' ? primesDans(a) : 0; if (k === 'cach') { F.cachMain = true; if ((artCach(a) ? 'oui' : 'non') !== el.dataset.v) { hRange(F); cachMode(a, el.dataset.v); hRend(F); } } a[k] = el.dataset.v; if (k === 'aeNat') S.p.aeNatLast = el.dataset.v; if (['sem', 'gen', 'deco', 'mus', 'cach'].includes(k) && a.emp && S.emps[a.emp.trim()]) S.emps[a.emp.trim()][k] = el.dataset.v; /* V22.29 : mémoire par employeur */ if (k === 'voy') syncPrime(a, p0); else syncAuto(a, true); if (k === 'cach' && a.auto && !calcBrut(a).ok) a.brut = a.brutc = ''; drawLayer(L); if (k === 'cach') { F.empVu = ''; empNouveau(L, F); } return; } // V24.15 prix du cachet ou taux horaire jamais saisi : la fenêtre de l'employeur le demande
  if (n === 'nbul') {
    const v = el.dataset.v;
    if (String(a.nbul) === v) { a.nbul = ''; a.docs.bulletin = false; }
    else { a.nbul = v; a.docs.bulletin = true; }
    return drawLayer(L);
  }
  if (n === 'ijAdd') { a.ijs.push({id: newId('i'), d: '', net: '', pas: ''}); return drawLayer(L); }
  if (n === 'ijDel') { a.ijs.splice(+el.dataset.i, 1); return drawLayer(L); }
  if (n === 'doc') { a.docs[el.dataset.k] = !a.docs[el.dataset.k]; return drawLayer(L); }
  if (n === 'empEdit') return empRegler(L, F, el.dataset.e);
  if (n === 'ficheDel') {
    if (U.delArm !== 'fiche') { U.delArm = 'fiche'; armNow(); drawLayer(L); setTimeout(() => { if (U.delArm === 'fiche') { U.delArm = null; if (LAYERS.includes(L)) drawLayer(L); } }, 3500); return; }
    if (!armOk()) return;
    U.delArm = null; F.s0 = null; brDrop(a.id); closeLayer(L); delAct(a.id); return; // #196·11
  }
  if (n === 'ficheSave') { if (saveFiche(L, F)) { fxAfter(() => fxGlow(a.id)); closeLayer(L); } return; } // #196·11
  if (n === 'ficheNav') {
    const chg = brDirty(F), s0 = S.acts.find(x => x.id === a.id), same = !F.isNew && s0 && JSON.stringify(s0) === JSON.stringify(a); // V22.36 (#33) fiche incomplète mais non modifiée : on passe sans enregistrer
    if (!(same && ficheMiss(F).length) && !saveFiche(L, F, true)) return;
    const list = [...S.acts].filter(x => x.start).sort((x, y) => x.start < y.start ? -1 : x.start > y.start ? 1 : 0);
    const i = list.findIndex(x => x.id === a.id), j = i + (+el.dataset.d);
    if (j < 0 || j >= list.length) { F.s0 = brSig(F); toast('Pas d\'autre activité'); return; }
    closeLayer(L); openFiche(list[j]); if (chg) toast('Enregistré'); return; // V22.46 dit quand les flèches enregistrent
  }
}
function saveFiche(L, F, quiet) {
  const a = F.a;
  if (a.type === 'emploi') {
    a.emp = (a.emp || '').trim(); if (a.cat !== 'rg') a.ens = false;
    const m = ficheMiss(F); // V22.36 (#33) enregistrement bloqué tant qu'il manque un champ obligatoire
    if (m.length) { F.tried = true; if (m.some(x => x.startsWith('salaire') || x.startsWith('montant'))) { F.open = F.open || {}; F.open.est = true; } drawLayer(L); toast('Impossible d\'enregistrer, il manque : ' + m.map(x => x.replace(/ \(.*\)/, '')).join(', '), 3500); const f = L.el && L.el.querySelector(m[0] === 'employeur' || m[0] === 'client' ? '#f-emp' : m[0].startsWith('date') ? '.cal.fin,[data-a="calEdit"]' : '#f-b,#f-bb'); if (f && m[0].startsWith('date')) f.scrollIntoView({block: 'center'}); else if (f) f.focus(); return false; }
    if (F.isNew) syncAuto(a, !!F.mod); // #179
  } else if (isArret(a)) {
    const m = arretMiss(a); if (m.length) { F.tried = true; drawLayer(L); toast('Impossible d\'enregistrer, il manque : ' + m.join(', '), 3500); return false; }
    arretNet(a);
  } else {
    if (!a.start) { toast('Indique le premier jour'); return false; }
    if (!a.end) a.end = a.start;
    if (a.end < a.start) { toast('Le dernier jour précède le premier'); return false; }
    if (!a.per) a.per = ymOf(a.start);
  }
  if (!a.per) a.per = ymOf(a.start);
  if (F.grp) { bulRepartir(a, F.grp); F.grp = null; } // bulletin qui paie aussi d'autres contrats
  docFiche(F, a); // V24.86 copie des documents dans le Drive
  const i = S.acts.findIndex(x => x.id === a.id);
  const saved = clone(a);
  if (i >= 0) S.acts[i] = saved; else S.acts.push(saved);
  if (a.type === 'emploi' && a.emp && !S.emps[a.emp]) S.emps[a.emp] = {conv:'', baseH:'', baseS:'', rate:'', custom:{}};
  if (F.isNew && a.type === 'emploi' && a.cat === 'artiste' && a.cach && a.emp) S.emps[a.emp].cach = a.cach; // V24.15
  if ((F.isNew || F.catMain) && a.type === 'emploi' && (a.cat === 'artiste' || a.cat === 'technicien')) S.p.catLast = a.cat; // V23.45
  siretGarde(a, F); // V24.58
  F.isNew = false; F.catMain = false; F.s0 = null; brDrop(a.id); // V22.46 enregistré : plus de brouillon
  changed(true);
  if (!quiet) toast('Enregistré');
  gcVite(a.id); // V23.5 vers Google Agenda tout de suite, avant la sauvegarde Drive
  return true;
}
// V22.46 (#4) suppression d'une activité : elle se replie dans l'Agenda, puis « Annuler » reste quelques secondes
function delAct(id) { brDrop(id); fxCollapse(id, () => { const a = S.acts.find(x => x.id === id); if (!a) return; const back = retire(() => S.acts, a); changed(); supprime('Activité supprimée', back); }); }
function duplicate(id) {
  const s = S.acts.find(x => x.id === id); if (!s) return;
  const d = clone(s);
  d.id = newId();
  for (const k of ['netai', 'brutb', 'heuresb', 'netimp', 'netpaye', 'hsex', 'depass', 'depassBul', 'reglement', 'note', 'nbul', 'coffre', 'siret', 'dbul', 'dctt']) d[k] = '';
  d.regAuto = false; d.docs = {bulletin:false, aem:false};
  d.coffre = s.coffre || ''; d.ijs = []; d.decl = d.reins = false;
  // #8 contrat indépendant : sans dates (on choisit les jours), le reste est repris, horaires et pauses de chaque jour compris (copieJours)
  const n = dayList(s).length, j = Array.from({length: n}, (_, i) => { const x = {...(s.days || [])[i]}; delete x.date; for (const k of ['hdeb', 'hfin']) if (!x[k] && s[k]) x[k] = s[k]; return x; });
  d.start = ''; d.end = ''; d.per = ''; d.jours = ''; d.days = []; if (n) d.hdeb = d.hfin = ''; // horaires généraux passés dans chaque jour, pour ne pas remplir les jours en plus
  const L = openFiche(d, {isNew: true});
  if (d.type === 'emploi') L.F.mod = {j, n, h: s.heures, cle: copieCle(s), s: null, e: false};
}
