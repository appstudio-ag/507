'use strict'; // 507 · Fenêtre Réglages : onglets, historique des paramètres, formulaires, notification FT, employeurs, conventions (voir CARTE.md)
// ===================================================================
// RÉGLAGES (fenêtre plein écran)
// ===================================================================
function openSettings() {
  const L = {kind: 'settings', html: settingsH, act: (n, el) => settingsAct(L, n, el), input: (el, ev) => settingsInput(L, el, ev)};
  L.after = () => { regSeg(U.regFrom); U.regFrom = null; bindSwipe('#rw', d => regGo(L, d)); if (U.animW === 'reg' && U.anim) { runAnim(); U.anim = null; U.animW = null; } };
  openLayer(L);
}
function regGo(L, d, v) {
  const i = Math.max(0, RTABS.findIndex(x => x[0] === (U.regTab || 'compte'))), j = v ? RTABS.findIndex(x => x[0] === v) : Math.max(0, Math.min(RTABS.length - 1, i + d));
  if (j === i || j < 0) { const r = document.querySelector('#rw'); if (r) { r.style.transform = ''; r.style.opacity = ''; } return; }
  U.regFrom = i; U.regTab = RTABS[j][0]; U.anim = j > i ? 'R' : 'L'; U.animW = 'reg';
  drawLayer(L); const bd = L.el.querySelector('.bd'); if (bd) bd.scrollTop = 0;
}
const RTABS = [['compte', 'Compte'], ['calc', 'Calculs'], ['conv', 'Conventions']];
function regSeg(from) {
  const seg = document.querySelector('#rseg'); if (!seg) return; const ind = seg.querySelector('.ind'), bs = seg.querySelectorAll('button');
  const i = Math.max(0, RTABS.findIndex(x => x[0] === U.regTab));
  const place = k => { const b = bs[k]; if (b) { ind.style.width = b.offsetWidth + 'px'; ind.style.transform = 'translateX(' + (b.offsetLeft - 4) + 'px)'; } };
  ind.style.transition = 'none'; place(from == null ? i : from); void ind.offsetWidth; ind.style.transition = '';
  if (from != null && from !== i) requestAnimationFrame(() => place(i));
}
function settingsH() {
  const p = S.p, rt = RTABS.some(x => x[0] === U.regTab) ? U.regTab : 'compte';
  let b = '<div class="seg sego" id="rseg"><i class="ind"></i>' + RTABS.map(([v, l]) => '<button data-a="rtab" data-v="' + v + '" class="' + (v === rt ? 'on' : '') + '">' + l + '</button>').join('') + '</div><div style="height:12px"></div><div id="rw" data-anim>';
  if (rt === 'compte') {
  // Réglages › Compte : le compte d'abord, puis la sauvegarde, puis le reste
  b += '<div class="card"><h3>Compte</h3>' + cloudH();
  b += '<div class="fld" style="margin-top:10px"><label>Prénom (accueil)</label><input class="inp" data-p="prenom" value="' + esc(p.prenom) + '"></div>';
  b += '<div class="g2" style="margin-top:4px"><button class="btn s" data-a="orlaim">Importer CSV</button><button class="btn s d" data-a="wipe">' + (U.delArm === 'wipe' ? 'Toucher encore' : 'Tout effacer') + '</button></div>';
  if (!S.acts.length) b += '<button class="btn s w o" style="margin-top:10px" data-a="demo">Charger des données d\'exemple</button>';
  b += '<button class="li" data-a="instHow" style="margin-top:8px"><div class="sp"><b>Installer l\'appli sur mon téléphone</b><span>' + (instState().standalone ? 'déjà installée ✓' : 'en 3 gestes, depuis ton navigateur') + '</span></div>' + I.right + '</button>';
  b += '<button class="li" data-a="shareApp"><div class="sp"><b>Partager l\'appli</b><span>envoyer le lien à un ou une collègue</span></div>' + I.right + '</button>';
  b += '</div>';
  { const on = p.rappelVeille === 'oui'; b += '<div class="card"><h3>Rappel</h3><button class="swl" data-a="pset" data-k="rappelVeille" data-v="' + (on ? 'non' : 'oui') + '" role="switch" aria-checked="' + on + '"><span class="sw' + (on ? ' on' : '') + '"><i></i></span>Me rappeler les horaires d\'hier</button><div class="sub" style="margin-top:6px">Si tu ne saisis pas tes horaires chaque jour : une carte dans le carrousel de l\'accueil te rappelle ceux de la veille qui manquent.</div></div>'; } // V22.18 (#21) rappel facultatif
  // #145 sauvegarde en fichier
  const lf = p.lastFile, lfd = lf ? Math.round(TODAY - D(lf)) : null;
  b += '<div class="card"><div class="ct"><span>Sauvegarde</span>' + (lf ? '<span class="pill ' + (lfd > 30 ? 'amb' : 'ok') + '">' + (lfd < 1 ? 'faite aujourd\'hui' : 'il y a ' + plural(lfd, 'jour', 'jours')) + '</span>' : '<span class="pill amb">jamais faite</span>') + '</div><div class="sub" style="margin:-6px 0 10px">Un fichier avec toutes tes données : contrats, virements, droits et réglages.</div><button class="btn p w" data-a="bkFile">Télécharger la sauvegarde</button><div class="sub" style="text-align:center;margin:6px 0 8px;font-size:12px">' + bkName() + '</div><button class="btn o w" data-a="bkOpen">Restaurer depuis un fichier</button></div>';
  b += lexCardH(); // #171
  }
  if (rt === 'calc') {
  // #212 chaque paramètre affiche la valeur en vigueur aujourd'hui ; la modifier crée une nouvelle valeur datée du jour (Historique)
  const today = DS(TODAY);
  // valeurs figées : on ne les change que par « Ajouter un changement »
  const f = (k, l) => { const L = paramList(k), cur = [...L].reverse().find(e => e.d <= today) || L[0]; return '<div class="fld"><label>' + l + '</label><div class="inp ro">' + (cur ? fN(cur.v, PARAMS[k][2]) : '—') + '</div><span class="hint" style="margin-top:0">' + (cur ? (cur.d < '2001' ? 'valeur de départ' : 'depuis le ' + fD(cur.d)) + (cur.src === 'moi' ? ' · modifié' : ' · officiel') : '') + '</span></div>'; };
  b += '<button class="btn p w" data-a="histAdd" style="margin-bottom:12px">+ Ajouter un changement</button>';
  b += '<div class="card"><h3>Paramètres de calcul</h3><div class="g2">' + f('ajmin', 'AJ minimale (€)') + f('pmss', 'Plafond mensuel Sécu (€)') + f('seuil', 'Seuil exonération CSG (€/j)') + f('smic', 'SMIC horaire brut') + f('abat', 'Abattement contrats courts (€)') + '</div>';
  b += '<div class="sub" style="margin:-2px 0 10px">Pour changer un montant, utilise « Ajouter un changement » en haut : le nouveau montant s\'applique à partir de la date choisie, les mois d\'avant gardent l\'ancien. Le SMIC horaire sert à convertir tes factures en heures.</div>';
  b += '<div class="lbl" style="margin-bottom:6px">CSG sur l\'allocation</div>' + segH('csg', [['plein', 'Taux plein'], ['reduit', 'Réduit'], ['exo', 'Exonéré']], p.csg, 'data-a="pset"') + '</div>';
  // #131 cotisations URSSAF du micro-entrepreneur
  b += '<div class="card"><h3>Auto-entrepreneur</h3><div class="g2">' + f('aeTv', 'Vente (%)') + f('aeTb', 'Services BIC (%)') + f('aeTn', 'BNC (%)') + '</div><div class="sub">Pourcentage du montant facturé. Il est retiré de tes revenus pour afficher ce qu\'il te reste vraiment. S\'y ajoute la contribution à la formation professionnelle : ' + pcList(AE_FK) + '.</div>';
  // V20 versement libératoire (par année) et ACRE
  b += '<div class="sub" style="margin-top:6px">Le versement libératoire se règle dans Revenus › Impôts.</div>';
  const ae1 = acreEnd(), acOn = p.aeAcre === '1';
  b += '<hr class="sep"><div class="fld"><label for="s-crea">Date de création de l\'auto-entreprise</label><input id="s-crea" type="date" class="inp" data-p="aeCrea" value="' + esc(p.aeCrea || '') + '"></div>';
  b += '<button class="swl" data-a="pset" data-k="aeAcre" data-v="' + (acOn ? '' : '1') + '" role="switch" aria-checked="' + acOn + '"><span class="sw' + (acOn ? ' on' : '') + '"><i></i></span>J\'ai obtenu l\'ACRE</button>';
  b += '<div class="sub" style="margin-top:6px">' + (acOn && ae1 ? 'Cotisations URSSAF réduites de ' + Math.round(acreRed() * 100) + ' % sur les factures payées du ' + fD(p.aeCrea) + ' au ' + fD(ae1) + '.' : acOn ? 'Saisis la date de création pour appliquer la réduction.' : 'Réduction des cotisations la première année (' + acreTxt() + '), jusqu\'à la fin du 3e trimestre qui suit la création. À demander à l\'URSSAF dans les 60 jours.') + '</div></div>';
  const nMine = Object.values(S.hist || {}).reduce((t, l) => t + l.length, 0);
  b += '<button class="li" data-a="histOpen" style="margin-bottom:12px"><div class="sp"><b>Historique des paramètres</b><span>' + (nMine ? plural(nMine, 'changement saisi', 'changements saisis') + ' · ' : '') + 'chaque changement, sa date et sa valeur, modifiables</span></div>' + I.right + '</button>';
  b += '<div class="sub" style="margin:0 4px 12px">Minima officiels à jour du ' + fD(MINIMA.maj || '') + '.</div>';
  }
  if (rt === 'conv') {
  b += '<div class="card"><h3>Modèles de conventions</h3>';
  for (const k of Object.keys(CONV_DEF)) { const r = convRules(k, DS(TODAY)); b += '<button class="li" data-a="convEdit" data-k="' + k + '"><div class="sp"><b>' + CONV_DEF[k].name + '</b><span>IDCC ' + CONV_DEF[k].idcc + (has(r.baseS) ? ' · base ' + fE(num(r.baseS), 2) + ' / ' + fH(num(r.baseH) || 8) + ' h' : '') + ' · sup. dès la ' + r.t1h + 'e h +' + r.t1p + ' % · nuit ' + r.nDeb + '–' + r.nFin + ' +' + r.nP + ' %' + ((S.convV[k] || []).length ? ' · ' + plural(S.convV[k].length, 'barème daté', 'barèmes datés') : '') + '</span></div>' + I.right + '</button>'; }
  b += '<div class="sub">Un modèle sert à tous les employeurs qui suivent cette convention. Pour un seul employeur, ouvre-le dans la liste Employeurs.</div></div>';
  const ek = Object.keys(knownEmps()).sort((x, y) => x.localeCompare(y, 'fr'));
  if (ek.length) { const q = sugNorm(U.empQ || ''); b += '<div class="card"><h3>Employeurs</h3><div class="srch"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input class="inp" data-q="emp" autocomplete="off" placeholder="Rechercher un employeur" aria-label="Rechercher un employeur" value="' + esc(U.empQ || '') + '"></div>'; for (const e of ek) { const x = S.emps[e] || {}; b += '<button class="li" data-a="empEdit" data-n="' + esc(sugNorm(e)) + '" data-e="' + esc(e) + '"' + (q && !sugNorm(e).includes(q) ? ' hidden' : '') + '><div class="sp"><b>' + esc(e) + '</b><span>' + (x.conv ? CONV_DEF[x.conv].name : 'aucune convention') + ' · base ' + fH(num(x.baseH) || (x.conv && num(convRules(x.conv, DS(TODAY)).baseH)) || 8) + ' h' + (num(x.baseS) ? ' · ' + fE(num(x.baseS), 2) + '/j' : num(x.rate) ? ' · ' + fE(num(x.rate), 2) + '/h' : '') + '</span></div>' + I.right + '</button>'; } b += '<div class="sub" id="empNone"' + (q && !ek.some(e => sugNorm(e).includes(q)) ? '' : ' hidden') + '>Aucun employeur ne correspond.</div></div>'; }
  }
  b += '</div>';
  b += newsH(U.newsOpen); // « Quoi de neuf » en bas des Réglages (V22.17), dernière nouveauté visible, historique au clic
  b += '<div class="foot" style="margin:4px">⚠ ' + AVERT + '<br>507 · version V' + APP_V + '</div>';
  return sheet({title: 'Réglages', body: b, back: true});
}
function settingsInput(L, el, ev) {
  if (el.dataset.q === 'emp') { U.empQ = el.value; const q = sugNorm(el.value); let n = 0; L.el.querySelectorAll('[data-a=empEdit]').forEach(x => { const ok = !q || x.dataset.n.includes(q); x.hidden = !ok; if (ok) n++; }); const nn = L.el.querySelector('#empNone'); if (nn) nn.hidden = n > 0; return; }
  const k = el.dataset.p; if (!k) return;
  S.p[k] = el.value; changed(true); CACHE = CAPC = null;
  if (ev.type === 'change') { renderPage(); if (k === 'aeCrea') drawLayer(L); }
}
function settingsAct(L, n, el) {
  if (n === 'tourAgain') { closeLayer(L); go('home'); setTimeout(() => startTour('welcome'), 300); return; }
  if (n === 'bkFile') { saveFile(bkName(), JSON.stringify(serialize()), 'application/json').then(ok => { if (!ok) return; S.p.lastFile = DS(TODAY); changed(true); drawLayer(L); toast('Sauvegarde enregistrée (' + plural(S.acts.length, 'activité', 'activités') + ')'); }); return; }
  if (n === 'bkOpen') { pickFile('.json,application/json', txt => { let o; try { o = JSON.parse(txt); if (!o || !Array.isArray(o.acts)) throw 0; } catch (e) { return toast('Fichier non reconnu'); } restoreAsk(o); }); return; } // #214 restauration : remplace tout, partout, après confirmation
  if (n === 'instHow') return openInstall();
  if (n === 'bkCopy') { copyText(JSON.stringify(serialize())).then(ok => toast(ok ? 'Sauvegarde copiée (' + S.acts.length + ' activités)' : 'Copie impossible')); return; }
  if (n === 'bkRestore') { openTextDlg('Importer une sauvegarde', 'Colle ici le texte copié avec « Exporter ». Tes données actuelles seront remplacées.', 'Importer', txt => { try { const o = JSON.parse(txt); if (!o || !Array.isArray(o.acts)) throw 0; adopt(o); changed(); toast('Sauvegarde importée : ' + S.acts.length + ' activités'); return true; } catch (e) { toast('Texte non reconnu'); return false; } }); return; }
  if (n === 'orlaim') { openTextDlg('Importer CSV', 'Choisis un fichier CSV ou colle le tableau (colonnes séparées par des points-virgules, virgules ou tabulations ; première ligne = en-têtes « du, au, type, employeur, heures, brut, cachets, net… »). Les contrats déjà présents sont ignorés.', 'Importer', txt => { const l = parseOrlaim(txt); if (!l.length) { toast('Aucune ligne reconnue : la 1re ligne doit contenir les en-têtes (du, au, employeur…) et les dates être au format jj/mm/aaaa', 4500); return false; } const keys = new Set(S.acts.map(dupKey)); let n2 = 0; for (const a of l) { if (keys.has(dupKey(a))) continue; keys.add(dupKey(a)); S.acts.push(a); n2++; } changed(); toast(n2 + ' activité(s) importée(s), ' + (l.length - n2) + ' doublon(s) ignoré(s)', 3500); return true; }, true); return; }
  if (n === 'wipe') { if (U.delArm !== 'wipe') { U.delArm = 'wipe'; drawLayer(L); setTimeout(() => { if (U.delArm === 'wipe') { U.delArm = null; if (LAYERS.includes(L)) drawLayer(L); } }, 3500); return; } U.delArm = null; const pr = S.p.prenom; S = blankS(); S.p.prenom = pr; syncResetAll(); changed(); toast('Toutes les données ont été effacées' + (syncOn() ? ', ici et sur tes autres appareils' : '')); return; }
  if (n === 'demo') { loadDemo(); changed(); toast('Données d\'exemple chargées'); return; }
  if (n === 'rtab') return regGo(L, 0, el.dataset.v);
  if (n === 'histOpen') return openHist();
  if (n === 'histAdd') return histForm(null, null, L); // seule façon de changer un paramètre
  if (n === 'convEdit') return openConv(el.dataset.k);
  if (n === 'empEdit') return openEmp(el.dataset.e, () => drawLayer(L));
  if (n === 'pset') { S.p[el.dataset.k] = el.dataset.v; changed(); return; }
  if (n === 'login') return cloudLogin();
  if (n === 'logout') return cloudLogout();
  if (n === 'syncUndo') { closeLayer(L); return syncUndo(); }
  if (n === 'shareApp') return shareApp();
  if (n === 'newsMore') { U.newsOpen = !U.newsOpen; drawLayer(L); return; }
}
// partager l'appli : feuille de partage du téléphone, sinon lien copié
function shareApp() {
  const url = location.href.split('#')[0].split('?')[0].replace(/index\.html$/, '');
  const d = {title: '507', text: '507 · l\'appli pour suivre tes heures, tes droits et ton intermittence', url};
  if (navigator.share) return navigator.share(d).catch(() => {});
  copyText(url).then(ok => toast(ok ? 'Lien copié : ' + url : 'Copie impossible', 3500));
}
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch (e) {
    const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e2) {} ta.remove(); return ok;
  }
}
function openTextDlg(title, hint, okLbl, onOk, file) {
  let val = '';
  const L = {html: () => '<div class="sheet dlg"><div class="box">' + sheet({title, body: '<div class="sub" style="margin-bottom:10px">' + hint + '</div>' + (file ? '<label class="btn s" style="margin-bottom:10px;display:inline-flex;cursor:pointer">Choisir un fichier CSV<input type="file" accept=".csv,.txt,.tsv,text/csv,text/plain" data-file="1" style="display:none"></label>' : '') + '<textarea class="inp" rows="10" data-f="t" style="font-family:monospace;font-size:13px">' + esc(val) + '</textarea>', foot: '<button class="btn p" data-a="ok">' + okLbl + '</button><button class="btn" data-a="close">Annuler</button>'}).replace('class="sheet ', 'style="display:flex;flex-direction:column;min-height:0;flex:1" class="') + '</div></div>',
    input: el => { if (el.dataset.file) { const f = el.files && el.files[0]; if (f) f.arrayBuffer().then(buf => { let t = new TextDecoder('utf-8').decode(buf); if (t.includes('\ufffd')) t = new TextDecoder('windows-1252').decode(buf); val = t.replace(/^\ufeff/, ''); drawLayer(L); }); return; } /* CSV Excel : UTF-8 ou Windows-1252 */ val = el.value; }, act: n => { if (n === 'ok' && onOk(val)) closeLayer(L); }};
  openLayer(L);
}

// ---------- formulaire générique ----------
let FORM_NOTIF = false;
// #212 nouvelle valeur d'un paramètre à partir d'aujourd'hui
// #212 page Historique : une tuile par changement (officiel ou saisi), modifiable
function openHist() {
  const L = {html: () => {
    const all = [];
    for (const k of Object.keys(PARAMS)) { const l = paramList(k); l.forEach((e, i) => all.push({k, e, prev: i ? l[i - 1] : null})); }
    all.sort((a, b) => a.e.d < b.e.d ? 1 : a.e.d > b.e.d ? -1 : 0);
    const fv = (k, v) => fN(v, PARAMS[k][2]) + ' ' + PARAMS[k][1];
    let b = '<div class="sub" style="margin:0 4px 12px">Chaque valeur s\'applique à partir de sa date, jusqu\'au changement suivant. Les calculs d\'une période utilisent toujours la valeur de cette période. Touche une tuile pour la corriger.</div>';
    for (const {k, e, prev} of all) b += '<button class="li htile" data-a="histEdit" data-k="' + k + '" data-d="' + e.d + '"><div class="sp"><b class="hn">' + PARAMS[k][0] + '</b><span>' + (e.d < '2001' ? 'valeur de départ' : 'à partir du ' + fD(e.d)) + (prev ? ' · avant : ' + fv(k, prev.v) : '') + '</span></div><div class="hv"><b class="n">' + fv(k, e.v) + '</b><span class="pill ' + (e.src === 'moi' ? 'amb' : 'ok') + '">' + (e.src === 'moi' ? 'modifié' : 'officiel') + '</span></div></button>';
    return sheet({title: 'Historique des paramètres', body: b, back: true});
  }, act: (n, el) => {
    if (n === 'histEdit') return histForm(el.dataset.k, el.dataset.d, L);
  }};
  openLayer(L);
}
function histForm(k, d, HL) {
  const e = k ? paramList(k).find(x => x.d === d) : null, mine = e && e.src === 'moi' ? (S.hist[k] || []).find(x => x.id === e.id) : null;
  const value = {k: k || 'smic', d: e ? e.d : DS(TODAY), v: e ? copyNum(e.v) : ''};
  const fields = [];
  if (!k) fields.push({k: 'k', l: 'Paramètre', t: 'select', o: Object.entries(PARAMS).map(([x, [l, u]]) => [x, l + ' (' + u + ')'])});
  fields.push({k: 'd', l: 'À partir du', t: 'date'}, {k: 'v', l: k ? PARAMS[k][0] + ' (' + PARAMS[k][1] + ')' : 'Valeur', t: 'num'});
  const hint = e && e.src === 'off' ? 'Valeur officielle. Si tu la corriges, ta valeur la remplace à cette date ; supprime-la ensuite pour revenir à la valeur officielle.' : mine && e.off ? 'Ta valeur remplace la valeur officielle (' + copyNum(e.off.v) + ') à cette date. Supprime-la pour revenir à la valeur officielle.' : '';
  openForm({title: k ? (e && e.d >= '2001' ? 'Changement du ' + fD(e.d) : PARAMS[k][0]) : 'Nouveau changement', fields, value, hint,
    onSave: v => {
      const kk = v.k || k;
      if (!/^\d{4}-\d\d-\d\d$/.test(v.d || '') || !has(v.v) || !(num(v.v) >= 0)) { toast('Indique une date et un montant'); return false; }
      const l = S.hist[kk] = S.hist[kk] || [];
      if (mine) { mine.d = v.d; mine.v = String(v.v); }
      else { const same = l.find(x => x.d === v.d); if (same) same.v = String(v.v); else l.push({id: newId('h'), d: v.d, v: String(v.v)}); }
      CACHE = CAPC = null; setTimeout(() => { if (LAYERS.includes(HL)) drawLayer(HL); }, 0);
    },
    onDelete: mine ? () => { S.hist[k].splice(S.hist[k].indexOf(mine), 1); CACHE = CAPC = null; setTimeout(() => { if (LAYERS.includes(HL)) drawLayer(HL); }, 0); } : null});
}
function openForm({title, fields, value, onSave, onDelete, hint, top}) { // top : encadré en tête (document importé, V21)
  const v = {...value}; let arm = false; const isNotif = FORM_NOTIF; FORM_NOTIF = false;
  const L = {notif: isNotif, html: () => {
    let b = top || '';
    for (const f of fields) {
      if (f.show && !f.show(v)) continue;
      const id = 'ff-' + f.k;
      if (f.t === 'select') b += '<div class="fld"><label for="' + id + '">' + f.l + '</label><select id="' + id + '" class="inp" data-f="' + f.k + '">' + f.o.map(([ov, ol]) => '<option value="' + ov + '"' + (String(v[f.k] ?? '') === ov ? ' selected' : '') + '>' + ol + '</option>').join('') + '</select></div>';
      else b += '<div class="fld"><label for="' + id + '">' + f.l + '</label><input id="' + id + '" class="inp" ' + (f.t === 'date' ? 'type="date"' : f.t === 'num' ? 'inputmode="decimal"' : '') + ' data-f="' + f.k + '" value="' + esc(v[f.k] ?? '') + '">' + (f.h ? '<span class="hint" style="margin-top:0">' + f.h(v) + '</span>' : '') + '</div>';
    }
    if (hint) b += '<div class="sub">' + hint + '</div>';
    if (onDelete) b += '<button class="btn d w s" style="margin-top:10px" data-a="del">' + (arm ? 'Toucher encore pour supprimer' : 'Supprimer') + '</button>';
    return '<div class="sheet dlg"><div class="box">' + sheet({title, body: b, foot: '<button class="btn p" data-a="ok">Enregistrer</button><button class="btn" data-a="close">Annuler</button>'}).replace('class="sheet ', 'style="display:flex;flex-direction:column;min-height:0;flex:1" class="') + '</div></div>';
  }, input: (el, ev) => { v[el.dataset.f] = el.value; if (ev.type === 'change' || el.tagName === 'SELECT') drawLayer(L); },
  act: n => {
    if (n === 'ok') { if (onSave(v) !== false) { closeLayer(L); changed(); } }
    if (n === 'del') { if (!arm) { arm = true; drawLayer(L); return; } onDelete(); closeLayer(L); changed(); }
  }};
  openLayer(L);
  return L;
}
// V21 notification France Travail lue dans un PDF : formulaire de la notification pré-rempli, PDF à côté
function notifLire(doc, cur) { // cur : notification déjà enregistrée à remplacer (V22.6 doublon)
  const v = cur ? {...cur} : {id: newId('r'), cat: '', csg: '', wait: 'non'}; // ce que le courrier ne précise pas reste vide ; délai d'attente non écrit = non
  for (const k of ['debut', 'fct', 'cat', 'csg', 'wait']) if (doc[k]) v[k] = doc[k];
  for (const k of ['ajn', 'sr', 'nh', 'fcp', 'fsal', 'fspe']) if (doc[k] != null) v[k] = sNum(doc[k]);
  const lab = {debut: 'début d\'indemnisation', fct: 'fin de contrat', cat: 'annexe', ajn: 'allocation nette', sr: 'salaire de référence', nh: 'nombre d\'heures'};
  const man = (doc.manque || []).map(k => lab[k]).filter(Boolean);
  FORM_NOTIF = true;
  const L = openForm({title: 'Notification France Travail', fields: RIGHT_FIELDS, value: v,
    top: '<div class="pfic" style="margin:0 0 6px">' + I.doc + '<span>' + esc(doc.fichier || 'PDF') + '</span></div><div class="sub" style="margin:0 0 12px"><b>Rempli avec la notification.</b> Vérifie chaque valeur avec le PDF, puis enregistre.' + (man.length ? ' <span style="color:var(--amb-t)">Pas trouvé : ' + man.join(', ') + '. À saisir.</span>' : '') + '</div>',
    onSave: x => { if (cur && S.rights.includes(cur)) Object.assign(cur, x); else S.rights.push({...x}); }});
  if (PDF_LAST) { L.pdf = PDF_LAST; setTimeout(pvSync, 0); }
}
function editIn(list, id, fields, title, defaults, hint) {
  const cur = list.find(x => x.id === id);
  return openForm({title, fields, hint, value: cur || {id: newId('r'), ...defaults}, onSave: v => { if (cur) Object.assign(cur, v); else list.push({...v}); }, onDelete: cur ? () => { list.splice(list.indexOf(cur), 1); } : null});
}
const RIGHT_FIELDS = [
  {k:'debut', l:'Début d\'indemnisation', t:'date'},
  {k:'fct', l:'Fin de contrat de travail retenue', t:'date', h: v => v.fct ? 'Date anniversaire : ' + fD(addYear(v.fct)) + ' inclus' : 'La date anniversaire en découle (fin de contrat + 1 an).'},
  {k:'cat', l:'Annexe', t:'select', o:[['', 'non précisée'], ['technicien', 'technicien (annexe 8)'], ['artiste', 'artiste (annexe 10)']]},
  {k:'ajn', l:'Allocation nette (€ / jour)', t:'num'},
  {k:'sr', l:'Salaire de référence (€)', t:'num'}, {k:'nh', l:'Nombre d\'heures', t:'num'},
  {k:'csg', l:'CSG', t:'select', o:[['', 'non précisée'], ['plein', 'taux plein'], ['reduit', 'taux réduit'], ['exo', 'exonéré']]},
  {k:'wait', l:'Délai d\'attente de 7 jours', t:'select', o:[['oui', 'oui'], ['non', 'non']]},
  {k:'fcp', l:'Franchise congés (jours)', t:'num'}, {k:'fsal', l:'Franchise salaires (jours)', t:'num'}, {k:'fspe', l:'Franchise spécifique (jours)', t:'num'},
  {k:'alsace', l:'Régime local Alsace-Moselle', t:'select', o:[['', 'non'], ['oui', 'oui']]},
];

// ---------- réglages employeur (4.11, #178) ----------
function openEmp(name, cb) {
  const cur = S.emps[name] || {conv:'', baseH:'', baseS:'', rate:'', custom:{}};
  const v = clone({conv:'', baseH:'', baseS:'', rate:'', ...cur, custom: cur.custom || {}});
  // l'ancien écran avait heures et salaire de base en double : on garde une seule valeur
  for (const k of ['baseH', 'baseS']) { if (has(v.custom[k]) && !has(v[k])) v[k] = v.custom[k]; delete v.custom[k]; }
  let open = false;
  const nMod = () => Object.keys(v.custom).filter(k => CONV_KEYS.includes(k) && has(v.custom[k])).length;
  const L = {html: () => {
    const R = v.conv ? convRules(v.conv, DS(TODAY)) : null, nm = esc(name);
    let b = '<div class="eb">Ces réglages ne valent <b>que pour ' + nm + '</b> et serviront pour tous ses <b>nouveaux</b> contrats. Tes contrats déjà enregistrés ne changent pas, et le modèle de la convention, commun à tous tes employeurs, non plus.</div>';
    b += '<div class="card"><div class="fld" style="margin:0"><label>Convention collective</label><select class="inp" data-f="conv"><option value="">Aucune (taux simple)</option>' + Object.entries(CONV_DEF).map(([k, c]) => '<option value="' + k + '"' + (v.conv === k ? ' selected' : '') + '>' + c.name + ' (IDCC ' + c.idcc + ')</option>').join('') + '</select></div></div>';
    b += '<div class="card"><h3>Salaire de base</h3><div class="sub" style="margin:-4px 0 10px">Sert à estimer le brut de chaque contrat chez ' + nm + '.</div><div class="g2"><div class="fld"><label>Heures par jour</label><input class="inp" inputmode="decimal" data-f="baseH" value="' + esc(v.baseH) + '" placeholder="' + esc(R && has(R.baseH) ? R.baseH : '8') + '"></div><div class="fld"><label>Salaire par jour (€)</label><input class="inp" inputmode="decimal" data-f="baseS" value="' + esc(v.baseS) + '" placeholder="' + esc(R && has(R.baseS) ? R.baseS : '') + '"></div></div><div class="fld" style="margin-bottom:0"><label>ou taux horaire (€), si payé à l\'heure</label><input class="inp" inputmode="decimal" data-f="rate" value="' + esc(v.rate) + '"></div></div>';
    if (R) {
      const m = nMod();
      b += '<div class="card"><button class="mjh' + (open ? ' open' : '') + '" data-a="mjTog" aria-expanded="' + open + '"><div class="sp"><b>Majorations de ' + nm + '</b><span>' + (open ? 'Laisse vide pour garder la valeur de la convention (grisée).' : m ? 'Comme la convention · ' + plural(m, 'changement', 'changements') : 'Comme la convention') + '</span></div>' + I.down + '</button>';
      if (open) b += '<div style="margin-top:12px">' + convFieldsH(v.custom, R, 'c.', true) + (m ? '<a class="rst" data-a="reset">↺ Tout remettre comme la convention</a>' : '') + '</div>';
      b += '</div>';
    }
    return '<div class="sheet dlg"><div class="box">' + sheet({title: nm, sub: 'Réglages de l\'employeur', body: b, foot: '<button class="btn p" data-a="ok">Enregistrer</button><button class="btn" data-a="close">Annuler</button>'}).replace('class="sheet ', 'style="display:flex;flex-direction:column;min-height:0;flex:1" class="') + '</div></div>';
  }, input: (el, ev) => { const k = el.dataset.f; if (k.startsWith('c.')) { const kk = k.slice(2); const val = el.value; if (val === '') delete v.custom[kk]; else v.custom[kk] = val; } else v[k] = el.value; if (el.tagName === 'SELECT' || ev.type === 'change') drawLayer(L); },
  act: n => {
    if (n === 'mjTog') { open = !open; drawLayer(L); }
    if (n === 'reset') { v.custom = {}; drawLayer(L); }
    if (n === 'ok') { S.emps[name] = v; closeLayer(L); changed(); if (cb) cb(); } // #179 : les contrats déjà enregistrés ne sont pas recalculés
  }};
  openLayer(L);
}
const CONV_LBL = {baseH:'Heures par jour', baseS:'Salaire par jour (€)', t1h:'1re tranche dès la (h)', t1p:'Majoration 1re tranche (%)', t2h:'2e tranche dès la (h)', t2p:'Majoration 2e tranche (%)', t3h:'3e tranche dès la (h)', t3p:'Majoration 3e tranche (%)', w1h:'1re tranche dès la (h de la semaine)', w1p:'Majoration 1re tranche (%)', w2h:'2e tranche dès la (h de la semaine)', w2p:'Majoration 2e tranche (%)', w3h:'3e tranche dès la (h de la semaine)', w3p:'Majoration 3e tranche (%)', nDeb:'De', nFin:'À', nP:'Majoration (%)', dim:'Dimanche (%)', fer:'Jour férié (%)', mai:'1er mai (%)', ferR:'Férié réduit (%)', vAS:'Aller simple (€)', vAR:'Aller-retour (€)', cumul:'Cumuler dimanche et jour férié', cumulA:'Cumuler les autres majorations'};
const CONV_GRP = [['Salaire de base', 'g2', ['baseH', 'baseS']], ['Heures sup. à la journée (moins de 5 jours dans la semaine)', 'g2', ['t1h', 't1p', 't2h', 't2p', 't3h', 't3p']], ['Heures sup. à la semaine (5 jours et plus chez le même employeur)', 'g2', ['w1h', 'w1p', 'w2h', 'w2p', 'w3h', 'w3p']], ['Nuit', 'g3', ['nDeb', 'nFin', 'nP']], ['Dimanche et jours fériés', 'g2', ['dim', 'fer', 'mai', 'ferR']], ['Voyages', 'g2', ['vAS', 'vAR']], ['Cumul', '', ['cumul', 'cumulA']]];
const isNo = x => x === false || x === 'false';
function convFieldsH(vals, ref, pre, noBase) {
  const emp = pre === 'c.';
  return CONV_GRP.filter(g => !(noBase && g[0] === 'Salaire de base')).map(([t, cls, ks]) => '<div class="gh">' + t + '</div>' + (cls ? '<div class="' + cls + '">' : '') + ks.map(k => {
    const mod = emp && has(vals[k]), lab = '<label>' + CONV_LBL[k] + (mod ? '<span class="mod">modifié</span>' : '') + '</label>';
    if (k === 'cumul' || k === 'cumulA') {
      const dno = k === 'cumul' ? isNo(ref.cumul) : isNo(ref.cumulA);
      const sub = k === 'cumul' ? 'Un dimanche férié : les deux majorations s\'ajoutent, ou seule la plus forte compte.' : 'Heures sup., nuit, dimanche ou férié : elles s\'ajoutent, ou chaque jour ne garde que la plus forte.';
      const opts = emp ? '<option value="">comme la convention (' + (dno ? 'non' : 'oui') + ')</option><option value="true"' + (vals[k] === true || vals[k] === 'true' ? ' selected' : '') + '>oui</option><option value="false"' + (isNo(vals[k]) ? ' selected' : '') + '>non</option>'
        : (no => '<option value="true"' + (no ? '' : ' selected') + '>oui</option><option value="false"' + (no ? ' selected' : '') + '>non</option>')(has(vals[k]) ? isNo(vals[k]) : dno);
      return '<div class="fld">' + lab + '<select class="inp' + (mod ? ' chg' : '') + '" data-f="' + pre + k + '">' + opts + '</select><span class="hint">' + sub + '</span></div>';
    }
    const tm = k === 'nDeb' || k === 'nFin';
    return '<div class="fld">' + lab + '<input class="inp' + (mod ? ' chg' : '') + '" style="height:44px" ' + (tm ? '' : 'inputmode="decimal"') + ' data-f="' + pre + k + '" value="' + esc(vals[k] ?? '') + '" placeholder="' + esc(ref[k] ?? '') + '"></div>';
  }).join('') + (cls ? '</div>' : '')).join('');
}
// ---------- modèles de conventions ----------
// V22.23 valeurs d'origine en vigueur aujourd'hui : modèle de base + barèmes officiels datés (minima.json), sans les saisies
const convOff = (k, date = DS(TODAY)) => { const r = {...CONV_DEF[k]}; for (const x of (CONV_DEF[k].versions || []).filter(x => x && x.d && x.vals && x.d <= date).sort((a, b) => a.d < b.d ? -1 : 1)) Object.assign(r, x.vals); delete r.versions; return r; };
function openConv(k) {
  let editing = null; // index du barème daté en cours, -1 = modèle de base
  const L = {html: () => {
    const base0 = {...convOff(k), ...(S.convs[k] || {})};
    let b = '<div class="sub" style="margin-bottom:10px">IDCC ' + CONV_DEF[k].idcc + ' · les valeurs grisées sont celles d\'origine.</div>';
    b += '<div style="font-weight:600;margin-bottom:8px">Modèle</div>' + convFieldsH(S.convs[k] || {}, convOff(k), 'm.');
    b += '<button class="btn s w" data-a="orig">Valeurs d\'origine</button><hr class="sep"><div class="row" style="margin-bottom:8px"><b class="sp">Barèmes datés</b><button class="btn s o" data-a="addV">+ Nouveau barème</button></div>';
    const vs = S.convV[k] || [];
    if (!vs.length) b += '<div class="sub">Aucun barème daté : le modèle s\'applique à tous les contrats.</div>';
    vs.forEach((x, i) => {
      b += '<div class="card" style="background:var(--gray-l)"><div class="row"><div class="fld sp" style="margin:0"><label>Date d\'effet</label><input type="date" class="inp" style="height:44px" data-f="v.' + i + '.d" value="' + esc(x.d) + '"></div><button class="btn s d" data-a="delV" data-i="' + i + '">Supprimer</button></div><div style="margin-top:4px">' + convFieldsH(x.vals, base0, 'v.' + i + '.') + '</div></div>';
    });
    return sheet({title: CONV_DEF[k].name, sub: 'Modèle de convention', body: b, back: true});
  }, input: (el, ev) => {
    const f = el.dataset.f, val = el.value;
    if (f.startsWith('m.')) { const kk = f.slice(2); S.convs[k] = S.convs[k] || {}; if (val === '') delete S.convs[k][kk]; else S.convs[k][kk] = kk === 'cumul' || kk === 'cumulA' ? val === 'true' : val; }
    else { const [, i, kk] = f.split('.'); const x = S.convV[k][+i]; if (kk === 'd') x.d = val; else { const k2 = f.split('.').slice(2).join('.'); if (val === '') delete x.vals[k2]; else x.vals[k2] = k2 === 'cumul' || k2 === 'cumulA' ? val === 'true' : val; } }
    changed(true); if (ev.type === 'change') drawLayer(L);
  }, act: (n, el) => {
    if (n === 'orig') { S.convs[k] = {}; changed(true); drawLayer(L); }
    if (n === 'addV') { (S.convV[k] = S.convV[k] || []).push({d: DS(TODAY), vals: {}}); changed(true); drawLayer(L); }
    if (n === 'delV') { S.convV[k].splice(+el.dataset.i, 1); changed(true); drawLayer(L); }
  }};
  openLayer(L);
}
