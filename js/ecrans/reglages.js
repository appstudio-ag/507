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
// V24.86 titre de chaque bloc des Réglages avec son icône au trait (même grille que BD_ICO, accueil.js) : bleu, rouge pour l'effacement
const REG_ICO = {
  compte: svg('<circle cx="12" cy="8" r="4.2"/><path d="M4 20.500c.6-4.200 3.800-6.300 8-6.300s7.400 2.100 8 6.300"/>'),
  docs: svg('<path d="M3 18.500v-13A1.500 1.500 0 0 1 4.500 4h4.700l2.300 2.800h8A1.500 1.500 0 0 1 21 8.300v10.200a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 18.500z"/><path d="M12 16.800v-5.300M9.700 13.600 12 11.300l2.300 2.300"/>'),
  agenda: I.cal,
  rappel: svg('<path d="M6 10a6 6 0 0 1 12 0c0 4.500 1.200 6 2.200 7H3.800c1-1 2.200-2.500 2.200-7zM10 20.300a2.200 2.200 0 0 0 4 0"/>'),
  look: svg('<circle cx="12" cy="12" r="8.500"/><path d="M12 3.500v17M12 8l5.500-1.500M12 12h8.300M12 16l5.500 1.500"/>'),
  sauve: svg('<path d="M12 3v11.500M7.700 10.300 12 14.600l4.300-4.300M4 15.500v3.500a1.500 1.500 0 0 0 1.500 1.500h13a1.500 1.500 0 0 0 1.500-1.500v-3.500"/>'),
  aide: svg('<circle cx="12" cy="12" r="8.500"/><path d="M9.500 9.700a2.550 2.550 0 1 1 3.700 2.300c-.8.400-1.200.9-1.200 1.700M12 16.600v.1"/>'),
  mots: svg('<path d="M12 6.500C10 5 7 4.500 3.500 4.700v13.600C7 18.100 10 18.600 12 20.100c2-1.500 5-2 8.500-1.800V4.700C17 4.500 14 5 12 6.500zM12 6.500v13.600"/>'),
  efface: I.trash,
  calc: svg('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8.500 7h7M8.500 11.500v.1M12 11.500v.1M15.500 11.500v.1M8.500 14.500v.1M12 14.500v.1M15.500 14.500v3M8.500 17.500v.1M12 17.500v.1"/>'),
  ae: svg('<path d="M4.500 11v9h15v-9M3 8.500 5 4h14l2 4.500a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM10 20v-5.500h4V20"/>'),
  bareme: svg('<path d="M12 3.500v17M8 20.500h8M5 6.500h14M5 6.500l-2.500 7a2.700 2.700 0 0 0 5 0zM19 6.500l-2.500 7a2.700 2.700 0 0 0 5 0z"/>'),
  conv: svg('<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M8.500 14.700l2.300 2.300 4.700-4.700"/>'),
  emp: svg('<path d="M4.500 21V4.500A1.500 1.500 0 0 1 6 3h7a1.500 1.500 0 0 1 1.500 1.500V21M14.500 9.500H18a1.500 1.500 0 0 1 1.500 1.500v10M3 21h18M8 7.500h3M8 11.500h3M8 15.500h3"/>'),
};
const titR = (k, nom) => '<span class="bdh tit reg' + (k === 'efface' ? ' rg' : '') + '"><span class="bdi">' + REG_ICO[k] + '</span><b>' + nom + '</b></span>';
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
  b += '<div class="card"><h3>' + titR('compte', 'Compte') + '</h3>' + cloudH();
  b += '<div class="fld" style="margin-top:10px"><label>Prénom (accueil)</label><input class="inp" data-p="prenom" aria-label="Prénom" value="' + esc(p.prenom) + '"></div>';
  b += '<button class="btn s w" style="margin-top:4px" data-a="orlaim">Importer CSV</button><div class="sub" style="text-align:center;margin:6px 0 0">Reprendre des contrats depuis un tableur (Excel, Numbers…)</div>';
  if (!S.acts.length) b += '<button class="btn s w o" style="margin-top:10px" data-a="demo">Charger des données d\'exemple</button>';
  b += '<button class="li" data-a="instHow" style="margin-top:8px"><div class="sp"><b>Installer l\'appli sur ' + (instState().mobile ? 'mon téléphone' : 'mon ordinateur') + '</b><span>' + (instState().standalone ? 'déjà installée ✓' : 'en 3 gestes, depuis ton navigateur') + '</span></div>' + I.right + '</button>';
  b += '<button class="li" data-a="shareApp"><div class="sp"><b>Partager l\'appli</b><span>envoyer le lien à un ou une collègue</span></div>' + I.right + '</button>';
  b += '</div>';
  b += docH(); // V24.86 documents.js
  b += gcH(); // V22.48 Google Agenda
  { const on = rappelHor(); b += '<div class="card"><h3>' + titR('rappel', 'Rappel') + '</h3><button class="swl" data-a="pset" data-k="rappelVeille" data-v="' + (on ? 'non' : 'oui') + '" role="switch" aria-checked="' + on + '"><span class="sw' + (on ? ' on' : '') + '"><i></i></span>Me rappeler de saisir mes horaires</button><div class="sub" style="margin-top:6px">Une carte dans le carrousel de l\'accueil, les jours où tu travailles, et le lendemain s\'il manque les horaires de la veille.</div></div>'; } // V22.18 (#21) rappel facultatif
  { const v = themeLit(); b += '<div class="card"><h3>' + titR('look', 'Apparence') + '</h3><div class="seg" role="group" aria-label="Apparence">' + [['auto', 'Automatique'], ['clair', 'Clair'], ['sombre', 'Sombre']].map(([k, l]) => '<button data-a="theme" data-v="' + k + '" aria-pressed="' + (k === v) + '" class="' + (k === v ? 'on' : '') + '">' + l + '</button>').join('') + '</div><div class="sub" style="margin-top:8px">Automatique suit le réglage de ton appareil. Ce choix ne vaut que pour cet appareil.</div></div>'; } // V24.9 js/theme.js
  // #145 sauvegarde en fichier
  const lf = p.lastFile, lfd = lf ? Math.round(TODAY - D(lf)) : null, dv = driveAJour(), quand = lf ? (lfd < 1 ? 'aujourd\'hui' : 'il y a ' + plural(lfd, 'jour', 'jours')) : '';
  b += '<div class="card"><div class="ct">' + titR('sauve', 'Sauvegarde') + '' + (dv ? '<span class="pill ok">Google Drive : à jour</span>' : lf ? '<span class="pill ' + (lfd > 30 ? 'amb' : 'ok') + '">' + (lfd < 1 ? 'faite ' : '') + quand + '</span>' : '<span class="pill amb">jamais faite</span>') + '</div><div class="sub" style="margin:-6px 0 10px">Un fichier avec toutes tes données : contrats, virements, droits et réglages.' + (dv ? ' En plus de Google Drive, si tu veux.' + (lf ? ' Dernier fichier : ' + quand + '.' : '') : '') + '</div><button class="btn p w" data-a="bkFile">Télécharger la sauvegarde</button><div class="sub" style="text-align:center;margin:6px 0 8px;font-size:12px">' + bkName() + '</div><button class="btn o w" data-a="bkOpen">Restaurer depuis un fichier</button>' + secLigneH() + '</div>';
  b += '<div class="card"><h3>' + titR('aide', 'Aide') + '</h3><button class="li" data-a="faq"><div class="sp"><b>Questions fréquentes</b><span>' + faqN() + ' réponses rapides</span></div>' + I.right + '</button></div>'; // V24.39
  b += lexCardH() + effLigneH(); // #171 ; V24.39 effacer.js
  }
  if (rt === 'calc') {
  // #212 chaque paramètre affiche la valeur en vigueur aujourd'hui ; la modifier crée une nouvelle valeur datée du jour (Historique)
  const today = DS(TODAY);
  // valeurs figées : on ne les change que par « Ajouter un changement »
  const f = (k, l) => { const L = paramList(k), cur = [...L].reverse().find(e => e.d <= today) || L[0]; return '<div class="fld"><label>' + l + '</label><div class="inp ro">' + (cur ? fN(cur.v, PARAMS[k][2]) : '—') + '</div><span class="hint" style="margin-top:0">' + (cur ? (cur.d < '2001' ? 'valeur de départ' : 'depuis le ' + fD(cur.d)) + (cur.src === 'moi' ? ' · modifié' : ' · officiel') : '') + '</span></div>'; };
  b += '<button class="btn p w" data-a="histAdd" style="margin-bottom:12px">+ Ajouter un changement</button>';
  b += '<div class="card"><h3>' + titR('calc', 'Paramètres de calcul') + '</h3><div class="g2">' + f('ajmin', 'AJ minimale (€)') + f('pmss', 'Plafond mensuel Sécu (€)') + f('seuil', 'Seuil exonération CSG (€/j)') + f('smic', 'SMIC horaire brut') + f('abat', 'Abattement contrats courts (€)') + '</div>';
  b += '<div class="sub" style="margin-top:-2px">Pour changer un montant, utilise « Ajouter un changement » en haut : le nouveau montant s\'applique à partir de la date choisie, les mois d\'avant gardent l\'ancien. Le SMIC horaire sert à convertir tes factures en heures. Ton taux de CSG se règle dans Admin › Taux d\'impôt.</div></div>'; // V25.6 CSG : Admin et la notification seulement
  // #131 cotisations URSSAF du micro-entrepreneur
  b += '<div class="card"><h3>' + titR('ae', 'Auto-entrepreneur') + '</h3><div class="g2">' + f('aeTv', 'Vente (%)') + f('aeTb', 'Services BIC (%)') + f('aeTn', 'BNC (%)') + '</div><div class="sub">Pourcentage du montant facturé. Il est retiré de tes revenus pour afficher ce qu\'il te reste vraiment. S\'y ajoute la contribution à la formation professionnelle : ' + pcList(AE_FK) + '.</div>';
  // V20 versement libératoire (par année) et ACRE
  b += '<div class="sub" style="margin-top:6px">Le versement libératoire se règle dans Admin › Taux d\'impôt.</div>';
  const ae1 = acreEnd(), acOn = p.aeAcre === '1';
  b += '<hr class="sep"><div class="fld"><label for="s-crea">Date de création de l\'auto-entreprise</label><input id="s-crea" type="date" class="inp" data-p="aeCrea" value="' + esc(p.aeCrea || '') + '"></div>';
  b += '<button class="swl" data-a="pset" data-k="aeAcre" data-v="' + (acOn ? '' : '1') + '" role="switch" aria-checked="' + acOn + '"><span class="sw' + (acOn ? ' on' : '') + '"><i></i></span>J\'ai obtenu l\'ACRE</button>';
  b += '<div class="sub" style="margin-top:6px">' + (acOn && ae1 ? 'Cotisations URSSAF réduites de ' + Math.round(acreRed() * 100) + ' % sur les factures payées du ' + fD(p.aeCrea) + ' au ' + fD(ae1) + '.' : acOn ? 'Saisis la date de création pour appliquer la réduction.' : 'Réduction des cotisations la première année (' + acreTxt() + '), jusqu\'à la fin du 3e trimestre qui suit la création. À demander à l\'URSSAF dans les 60 jours.') + '</div></div>';
  const nMine = Object.values(S.hist || {}).reduce((t, l) => t + l.length, 0);
  b += '<button class="li" data-a="histOpen" style="margin-bottom:12px"><div class="sp"><b>Historique des paramètres</b><span>' + (nMine ? plural(nMine, 'changement saisi', 'changements saisis') + ' · ' : '') + 'chaque changement, sa date et sa valeur, modifiables</span></div>' + I.right + '</button>';
  b += baremesH();
  }
  if (rt === 'conv') {
  b += '<div class="card"><h3>' + titR('conv', 'Modèles de conventions') + '</h3>';
  for (const k of Object.keys(CONV_DEF)) { const r = convRules(k, DS(TODAY)); b += '<button class="li" data-a="convEdit" data-k="' + k + '"><div class="sp"><b>' + CONV_DEF[k].name + '</b><span>IDCC ' + CONV_DEF[k].idcc + (has(r.baseS) ? ' · base ' + fE(num(r.baseS), 2) + ' / ' + fH(num(r.baseH) || 8) + ' h' : '') + ' · sup. dès la ' + esc((r.hsem ? r.w1h + 'e h de la semaine +' + r.w1p : r.t1h + 'e h +' + r.t1p) + ' % · nuit ' + r.nDeb + '–' + r.nFin + ' +' + r.nP + ' %') + ((S.convV[k] || []).length ? ' · ' + plural(S.convV[k].length, 'barème daté', 'barèmes datés') : '') + '</span></div>' + I.right + '</button>'; }
  b += '<div class="sub">Un modèle sert à tous les employeurs qui suivent cette convention. Pour un seul employeur, ouvre-le dans la liste Employeurs.</div></div>';
  const ek = Object.keys(knownEmps()).sort((x, y) => x.localeCompare(y, 'fr'));
  if (ek.length) { const q = sugNorm(U.empQ || ''); b += '<div class="card"><h3>' + titR('emp', 'Employeurs') + '</h3><div class="srch"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input class="inp" data-q="emp" autocomplete="off" placeholder="Rechercher un employeur" aria-label="Rechercher un employeur" value="' + esc(U.empQ || '') + '"></div>'; for (const e of ek) { const x = S.emps[e] || {}; b += '<button class="li" data-a="empEdit" data-n="' + esc(sugNorm(e)) + '" data-e="' + esc(e) + '"' + (q && !sugNorm(e).includes(q) ? ' hidden' : '') + '><div class="sp"><b>' + esc(e) + '</b><span>' + (x.conv ? CONV_DEF[x.conv].name : 'aucune convention') + (num(x.baseC) ? ' · cachet ' + fE(num(x.baseC), 2) : '') + (num(x.baseC) && !num(x.baseS) ? '' : ' · base ' + fH(num(x.baseH) || (x.conv && num(convRules(x.conv, DS(TODAY)).baseH)) || 8) + ' h' + (num(x.baseS) ? ' · ' + fE(num(x.baseS), 2) + '/j' : num(x.rate) ? ' · ' + fE(num(x.rate), 2) + '/h' : '')) + '</span></div>' + I.right + '</button>'; } b += '<div class="sub" id="empNone"' + (q && !ek.some(e => sugNorm(e).includes(q)) ? '' : ' hidden') + '>Aucun employeur ne correspond.</div></div>'; }
  }
  b += '</div>';
  b += newsH(U.newsOpen); // « Quoi de neuf » en bas des Réglages (V22.17), dernière nouveauté visible, historique au clic
  b += '<div class="foot" style="margin:4px">⚠ ' + AVERT + '<br>507 · version V' + APP_V + '<br><a href="./confidentialite.html" target="_blank" rel="noopener" style="display:inline-block;padding:10px 0;color:var(--acc);font-weight:500">Confidentialité et mentions légales</a></div>';
  return sheet({title: 'Réglages', body: b, back: true});
}
// V24.8 date de chaque barème officiel utilisé par l'appli
function baremesH() {
  const t = DS(TODAY), der = l => l.filter(d => d && d <= t).sort().pop() || '', off = k => der(((MINIMA.params || {})[k] || []).map(x => x[0])), an = d => d.slice(5) === '01-01' && d > '2001' ? '1er janvier ' + d.slice(0, 4) : fD(d);
  const conv = k => der((CONV_DEF[k].versions || []).map(x => x.d)), rv = [...((MINIMA.params || {}).reval || [])].filter(x => x[0] <= t).pop();
  const li = (l, v, d) => '<div class="kv"><span>' + l + (v ? ' · ' + v : '') + '</span><b>' + (d > '2001' ? an(d) : 'en vigueur') + '</b></div>', T = [
    ['Travail', [li('SMIC horaire', fE(offAt('smic', t), 2), off('smic')), li('Plafond de la Sécu', fE(offAt('pmss', t)), off('pmss'))]],
    ['Allocation', [li('Allocation minimale', fE(offAt('ajmin', t), 2), off('ajmin')), li('Seuil sans CSG', fE(offAt('seuil', t), 2), off('seuil')), li('CSG', fN(offAt('csgrr', t), 1) + ' %', off('csgrr')), rv ? li('Hausse de juillet', rv[1] ? fN(rv[1], 1) + ' %' : 'aucune', rv[0]) : '']],
    ['Impôt', [li('Grille du taux neutre', '', der(NEUTRE.map(x => x.d))), li('Part saisissable (trop-perçu)', '', der(saisieL().map(x => x.d)))]],
    ['Conventions', Object.keys(CONV_DEF).filter(conv).map(k => li(CONV_DEF[k].name, '', conv(k)))]];
  return '<div class="card"><div class="ct">' + titR('bareme', 'Barèmes officiels') + '<span class="pill ok">à jour du ' + fD(MINIMA.maj || '') + '</span></div>' + T.map(([h, L], i) => '<div class="lbl" style="margin:' + (i ? 10 : -4) + 'px 0 2px">' + h + '</div>' + L.join('')).join('') + '<div class="sub" style="margin-top:8px">La date est celle où chaque montant a commencé à s\'appliquer. Les prochains sont ajoutés quand ils sont publiés.</div></div>';
}
function settingsInput(L, el, ev) {
  if (el.dataset.q === 'emp') { U.empQ = el.value; const q = sugNorm(el.value); let n = 0; L.el.querySelectorAll('[data-a=empEdit]').forEach(x => { const ok = !q || x.dataset.n.includes(q); x.hidden = !ok; if (ok) n++; }); const nn = L.el.querySelector('#empNone'); if (nn) nn.hidden = n > 0; return; }
  const k = el.dataset.p; if (!k) return;
  S.p[k] = el.value; changed(true); CACHE = CAPC = null;
  if (ev.type === 'change') { renderPage(); if (k === 'aeCrea') drawLayer(L); }
}
function settingsAct(L, n, el) {
  if (n === 'notice') return openNotice();
  if (n === 'effacer') return openEffacer();
  if (n === 'tourAgain') { closeLayer(L); go('home'); setTimeout(() => startTour('welcome'), 300); return; }
  if (n === 'bkFile') return bkSave(L);
  if (n === 'bkOpen') { pickFile('.json,application/json', txt => { let o; try { o = JSON.parse(txt); if (!o || !Array.isArray(o.acts)) throw 0; } catch (e) { return toast('Fichier non reconnu'); } restoreAsk(o); }); return; } // #214 restauration : remplace tout, partout, après confirmation
  if (n === 'instHow') return openInstall();
  if (n === 'theme') { themeChoisit(el.dataset.v); return drawLayer(L); }
  if (n === 'secours') return openSecours();
  if (n === 'bkCopy') { copyText(JSON.stringify(serialize())).then(ok => toast(ok ? 'Sauvegarde copiée (' + S.acts.length + ' activités)' : 'Copie impossible')); return; }
  if (n === 'bkRestore') { openTextDlg('Importer une sauvegarde', 'Colle ici le texte copié avec « Exporter ». Tes données actuelles seront remplacées.', 'Importer', txt => { try { const o = JSON.parse(txt); if (!o || !Array.isArray(o.acts)) throw 0; gcGarde(() => adopt(o)); changed(); toast('Sauvegarde importée : ' + S.acts.length + ' activités'); return true; } catch (e) { toast('Texte non reconnu'); return false; } }); return; }
  if (n === 'orlaim') { openTextDlg('Importer CSV', 'Choisis un fichier CSV ou colle le tableau (colonnes séparées par des points-virgules, virgules ou tabulations ; première ligne = en-têtes « du, au, type, employeur, heures, brut, cachets, net… »). Les contrats déjà présents sont ignorés.', 'Importer', txt => { const l = parseOrlaim(txt); const rej = l.rej ? plural(l.rej, 'ligne refusée', 'lignes refusées') + ' (date impossible, ou fin avant le début)' : ''; if (!l.length) { toast(rej ? capF(rej) + ' : corrige-les puis recommence' : 'Aucune ligne reconnue : la 1re ligne doit contenir les en-têtes (du, au, employeur…) et les dates être au format jj/mm/aaaa', 4500); return false; } const keys = new Set(S.acts.map(dupKey)); let n2 = 0; for (const a of l) { if (keys.has(dupKey(a))) continue; keys.add(dupKey(a)); S.acts.push(a); n2++; } changed(); toast(n2 + ' activité(s) importée(s), ' + (l.length - n2) + ' doublon(s) ignoré(s)' + (rej ? ', ' + rej : ''), rej ? 6000 : 3500); return true; }, true); return; }
  if (n === 'demo') { loadDemo(); changed(); toast('Données d\'exemple chargées'); return; }
  if (n === 'rtab') return regGo(L, 0, el.dataset.v);
  if (n === 'histOpen') return openHist();
  if (n === 'histAdd') return histForm(null, null, L); // seule façon de changer un paramètre
  if (n === 'convEdit') return openConv(el.dataset.k);
  if (n === 'empEdit') return openEmp(el.dataset.e, () => drawLayer(L));
  if (n === 'pset') { S.p[el.dataset.k] = el.dataset.v; changed(); return; }
  if (n.startsWith('gc')) return gcAct(n);
  if (/^doc(Tog|Type|Auth)$/.test(n)) return docAct(n, el);
  if (n === 'login') return cloudLogin();
  if (n === 'logout') return cloudLogout();
  if (n === 'retirer') return openRetirer();
  if (n === 'syncUndo') { closeLayer(L); return syncUndo(); }
  if (n === 'shareApp') return shareApp();
  if (n === 'newsMore') { U.newsOpen = !U.newsOpen; drawLayer(L); return; }
}
function bkSave(L) { saveFile(bkName(), JSON.stringify(serialize()), 'application/json').then(ok => { if (!ok) return; S.p.lastFile = DS(TODAY); changed(true); fondRender(); for (const x of LAYERS) drawLayer(x); toast('Sauvegarde enregistrée (' + plural(S.acts.length, 'activité', 'activités') + ')'); }); }
// V22.46 (#5) demande de confirmation avant un effacement ; body : fonction (redessinée), act : autres boutons de la fenêtre
function openAsk({title, body, ok, onOk, act}) {
  const L = {html: () => '<div class="sheet dlg"><div class="box">' + sheet({title, body: body(), foot: '<button class="btn p" style="background:var(--redf);border-color:var(--redf)" data-a="ok">' + ok + '</button><button class="btn" data-a="close">Annuler</button>'}).replace('class="sheet ', 'style="display:flex;flex-direction:column;min-height:0;flex:1" class="') + '</div></div>',
    act: n => { if (n !== 'ok') return act && act(n, L); if (!armOk()) return; closeLayer(L); onOk(); }};
  armNow(); openLayer(L);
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
  const L = {html: () => '<div class="sheet dlg"><div class="box">' + sheet({title, body: '<div class="sub" style="margin-bottom:10px">' + hint + '</div>' + (file ? '<label class="btn s" style="margin-bottom:10px;display:inline-flex;cursor:pointer">Choisir un fichier CSV<input type="file" accept=".csv,.txt,.tsv,text/csv,text/plain" data-file="1" style="display:none"></label>' : '') + '<textarea class="inp" rows="10" data-f="t" aria-label="' + esc(title) + '" style="font-family:monospace;font-size:13px">' + esc(val) + '</textarea>', foot: '<button class="btn p" data-a="ok">' + okLbl + '</button><button class="btn" data-a="close">Annuler</button>'}).replace('class="sheet ', 'style="display:flex;flex-direction:column;min-height:0;flex:1" class="') + '</div></div>',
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
    for (const {k, e, prev} of all) b += '<button class="li htile" data-a="histEdit" data-k="' + k + '" data-d="' + esc(e.d) + '"><div class="sp"><b class="hn">' + PARAMS[k][0] + '</b><span>' + (e.d < '2001' ? 'valeur de départ' : 'à partir du ' + fD(e.d)) + (prev ? ' · avant : ' + fv(k, prev.v) : '') + '</span></div><div class="hv"><b class="n">' + fv(k, e.v) + '</b><span class="pill ' + (e.src === 'moi' ? 'amb' : 'ok') + '">' + (e.src === 'moi' ? 'modifié' : 'officiel') + '</span></div></button>';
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
    onDelete: mine ? () => { const back = retire(() => S.hist[k] = S.hist[k] || [], mine); CACHE = CAPC = null; setTimeout(() => { if (LAYERS.includes(HL)) drawLayer(HL); }, 0); return back; } : null});
}
// V24.1 choix d'un mois (toujours le 15) : la date, puis le même calendrier que le sélecteur de mois, l'année en haut ; f.min, f.max : premier et dernier mois possibles, f.no(mois) : mois refusé ; op : ouvert, ou l'année affichée
function moisH(f, d, id, op) {
  const ym = d ? ymOf(d) : '', y = op > 1 ? op : +(ym || CURYM).slice(0, 4);
  let o = '<button id="' + id + '" class="inp mob" data-a="moTog" data-k="' + f.k + '" aria-expanded="' + !!op + '"><span' + (d ? '' : ' class="vide"') + '>' + (d ? +d.slice(8) + ' ' + monthName(ym) + ' ' + ym.slice(0, 4) : 'Choisis le mois') + '</span>' + CAL_I + '</button>';
  if (!op) return o;
  const nav = (k, ic, l) => '<button class="ib" style="width:36px;height:36px" data-a="moY" data-k="' + f.k + '" data-d="' + k + '" data-y="' + (y + k) + '" aria-label="' + l + '"' + ((k < 0 ? y <= +f.min.slice(0, 4) : y >= +f.max.slice(0, 4)) ? ' disabled' : '') + '>' + ic + '</button>';
  o += '<div class="mp mpf"><div class="row">' + nav(-1, I.left, 'Année précédente') + '<b class="sp" style="text-align:center">' + y + '</b>' + nav(1, I.right, 'Année suivante') + '</div><div class="mg">';
  for (let k = 1; k <= 12; k++) { const m = y + '-' + String(k).padStart(2, '0'); o += '<button data-a="moM" data-k="' + f.k + '" data-m="' + m + '" aria-label="' + monthName(m) + ' ' + y + '"' + (m === ym ? ' class="on"' : '') + (m < f.min || m > f.max || (f.no && f.no(m)) ? ' disabled' : '') + '>' + MOISC[k - 1] + '</button>'; }
  return o + '</div></div>';
}
function openForm({title, fields, value, onSave, onDelete, hint, top, del}) { // top : encadré en tête (document importé, V21) ; onDelete rend de quoi annuler (V22.46) ; del (V24) : autres mots que « Supprimer » {l: bouton, c: confirmation, t: message}
  const v = {...value}, mo = {}; let arm = false; for (const f of fields) if (f.t === 'mois' && !v[f.k]) mo[f.k] = true; const isNotif = FORM_NOTIF; FORM_NOTIF = false;
  const L = {notif: isNotif, html: () => {
    let b = top || '';
    for (const f of fields) {
      if (f.show && !f.show(v)) continue;
      const id = 'ff-' + f.k;
      if (f.t === 'mois') b += '<div class="fld"><label for="' + id + '">' + f.l + '</label>' + moisH(f, v[f.k], id, mo[f.k]) + '</div>';
      else if (f.t === 'select') b += '<div class="fld"><label for="' + id + '">' + f.l + '</label><select id="' + id + '" class="inp" data-f="' + f.k + '">' + f.o.map(([ov, ol]) => '<option value="' + ov + '"' + (String(v[f.k] ?? '') === ov ? ' selected' : '') + '>' + ol + '</option>').join('') + '</select></div>';
      else b += '<div class="fld"><label for="' + id + '">' + f.l + '</label><input id="' + id + '" class="inp" ' + (f.t === 'date' ? 'type="date"' : f.t === 'num' ? 'inputmode="decimal"' : '') + ' data-f="' + f.k + '" value="' + esc(v[f.k] ?? '') + '">' + (f.h ? '<span class="hint" style="margin-top:0">' + f.h(v) + '</span>' : '') + '</div>';
    }
    if (hint) b += '<div class="sub">' + hint + '</div>';
    if (onDelete) b += '<button class="btn d w s" style="margin-top:10px" data-a="del">' + (arm ? (del ? del.c : 'Toucher encore pour supprimer') : del ? del.l : 'Supprimer') + '</button>';
    return '<div class="sheet dlg"><div class="box">' + sheet({title, body: b, foot: '<button class="btn p" data-a="ok">Enregistrer</button><button class="btn" data-a="close">Annuler</button>'}).replace('class="sheet ', 'style="display:flex;flex-direction:column;min-height:0;flex:1" class="') + '</div></div>';
  }, input: (el, ev) => { v[el.dataset.f] = el.value; if (ev.type === 'change' || el.tagName === 'SELECT') drawLayer(L); },
  act: (n, el) => {
    // V24.1 champ « mois » : mo[k] = fermé (vide), ouvert (true) ou année affichée
    if (n === 'moTog') { const k = el.dataset.k; mo[k] = !mo[k]; return drawLayer(L); }
    if (n === 'moM') { v[el.dataset.k] = el.dataset.m + '-15'; mo[el.dataset.k] = false; return drawLayer(L); }
    if (n === 'moY') { const k = el.dataset.k, d = +el.dataset.d; mo[k] = +el.dataset.y; drawLayer(L); const m = L.el.querySelector('.mpf'); return m && fxSlide([m.querySelector('.row b'), m.querySelector('.mg')], d); }
    if (n === 'ok') { if (onSave(v) !== false) { closeLayer(L); changed(); } }
    if (n === 'del') { if (!arm) { arm = armNow(); drawLayer(L); return; } if (!armOk()) return; const back = onDelete(v); closeLayer(L); changed(); if (back) supprime(del ? del.t : 'Supprimé', back); }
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
  FORM_NOTIF = true; const D0 = PDF_LAST;
  const L = openForm({title: 'Notification France Travail', fields: RIGHT_FIELDS, value: v,
    top: '<div class="pfic" style="margin:0 0 6px">' + I.doc + '<span>' + esc(doc.fichier || 'PDF') + '</span></div><div class="sub" style="margin:0 0 12px"><b>Rempli avec la notification.</b> Vérifie chaque valeur avec le PDF, puis enregistre.' + (man.length ? ' <span style="color:var(--amb-t)">Pas trouvé : ' + man.join(', ') + '. À saisir.</span>' : '') + '</div>',
    onSave: x => { const m = rightMiss(x); if (m) { toast(m, 3500); return false; } if (cur && S.rights.includes(cur)) Object.assign(cur, x); else S.rights.push({...x}); docGarde('are', D0, {d: x.debut}); }});
  if (PDF_LAST) { L.pdf = PDF_LAST; setTimeout(pvSync, 0); }
}
// V22.41 champs obligatoires : message affiché si le formulaire n'est pas complet, sinon ''
const dateOk = d => /^\d{4}-\d\d-\d\d$/.test(d || ''), nbOk = x => has(x) && /\d/.test(String(x));
const tauxMiss = v => !dateOk(v.d) ? 'Indique la date d\'application' : !nbOk(v.t) ? 'Indique ton taux (0 si tu n\'es pas imposable)' : num(v.t) < 0 || num(v.t) > 60 ? 'Le taux doit être entre 0 et 60 %' : '';
const rightMiss = v => !dateOk(v.debut) ? 'Indique le début d\'indemnisation' : !(num(v.ajn) > 0) && !(num(v.sr) > 0 && num(v.nh) > 0) ? 'Indique l\'allocation nette, ou le salaire de référence et le nombre d\'heures' : '';
const csgMiss = v => !dateOk(v.d) ? 'Indique la date d\'application' : '';
function editIn(list, id, fields, title, defaults, hint, miss) {
  const cur = list.find(x => x.id === id);
  return openForm({title, fields, hint, value: cur || {id: newId('r'), ...defaults}, onSave: v => { const m = miss ? miss(v) : ''; if (m) { toast(m, 3500); return false; } if (cur) Object.assign(cur, v); else list.push({...v}); }, onDelete: cur ? () => { const K = Object.keys(S).find(k => S[k] === list); return retire(() => S[K] || list, cur); } : null});
}
const RIGHT_FIELDS = [
  {k:'debut', l:'Début d\'indemnisation', t:'date'},
  {k:'fct', l:'Fin de contrat de travail retenue', t:'date', h: v => v.fct ? 'Date anniversaire : ' + fD(addYear(v.fct)) + ' inclus' : 'La date anniversaire en découle (fin de contrat + 1 an).'},
  {k:'cat', l:'Annexe', t:'select', o:[['', 'non précisée'], ['technicien', 'technicien (annexe 8)'], ['artiste', 'artiste (annexe 10)']]},
  {k:'ajn', l:'Allocation nette (€ / jour)', t:'num'},
  // V24.8 après un 1er juillet compris dans ce droit : le nouveau montant, si France Travail l'a changé
  {k:'revn', l:'Allocation nette depuis le 1er juillet (€ / jour)', t:'num', show: v => dateOk(v.debut) && (!v.fct || dateOk(v.fct)) && !!juilletDe(v) && D(juilletDe(v)) <= TODAY, h: () => 'Seulement si France Travail l\'a changée ce jour-là. Vide : l\'appli applique la hausse officielle, s\'il y en a une.'},
  {k:'sr', l:'Salaire de référence (€)', t:'num'}, {k:'nh', l:'Nombre d\'heures', t:'num'},
  {k:'csg', l:'CSG', t:'select', o:[['', 'non précisée'], ['plein', 'taux plein'], ['reduit', 'taux réduit'], ['exo', 'exonéré']]},
  {k:'wait', l:'Délai d\'attente de 7 jours', t:'select', o:[['oui', 'oui'], ['non', 'non']]},
  {k:'fcp', l:'Franchise congés (jours)', t:'num'}, {k:'fsal', l:'Franchise salaires (jours)', t:'num'}, {k:'fspe', l:'Franchise spécifique (jours)', t:'num'},
  {k:'alsace', l:'Régime local Alsace-Moselle', t:'select', o:[['', 'non'], ['oui', 'oui']]},
];
// ---------- V22.43 trop-perçu d'une réadmission : fenêtre de la carte « Trop-perçu » (Admin › France Travail) ----------
// v : saisie en cours ({id du nouveau droit, tp, tpr, tpm, tpd, tpn}) ; tp vide : estimation de l'appli, 0 : aucun
const tropV = v => ({...S.rights.find(r => r.id === v.id), ...v}), tropDu = v => (has(v.tp) ? num(v.tp) : tropOf(tropV(v)).amount) > 0; // reste-t-il quelque chose à rendre ?
const TROP_FIELDS = [
  {k:'tp', l:'Montant à rendre (€)', t:'num', h: v => { const c = tropOf(tropV(v)), sw = S.rights.find(r => r.id === v.id).debut; return (c.amount ? 'L\'appli estime ~' + fE(c.amount, 2) + ' : ' + tropDet(c) + '. Laisse vide pour garder l\'estimation, ou 0 s\'il n\'y a rien à rendre.' : 'Le montant du courrier « trop-perçu » de France Travail.') + (c.dej ? ' Si France Travail avait déjà payé ' + monthName(ymOf(sw)) + ' avec ton ancien droit, compte ~' + fE(c.dej, 2) + ' de plus.' : ''); }},
  {k:'tpr', l:'Remboursement du trop-perçu', t:'select', o:[['', 'retenu sur mes allocations'], ['moi', 'je le rembourse moi-même']]},
  {k:'tpm', l:'Retenue par mois (€)', t:'num', show: v => v.tpr !== 'moi', h: () => 'Vide : l\'appli l\'estime avec le barème légal.'},
  {k:'tpd', l:'Premier remboursement le', t:'date', show: v => v.tpr === 'moi'},
  {k:'tpn', l:'Nombre de remboursements', t:'num', show: v => v.tpr === 'moi', h: () => 'Un par mois. Vide : en une seule fois.'},
];
const tropMiss = v => has(v.tp) && !(nbOk(v.tp) && num(v.tp) >= 0) ? 'Le trop-perçu doit être un montant (0 s\'il n\'y en a pas)' : !has(v.tp) && !tropDu(v) ? 'Indique le montant à rendre' : v.tpr === 'moi' && tropDu(v) && !dateOk(v.tpd) ? 'Indique la date de ton premier remboursement' : '';
function openTrop(id) { // sans id : nouveau trop-perçu, sur un droit qui n'en a pas encore
  const cur = S.rights.find(r => r.id === id), libres = tropRows().free, R0 = cur || libres[0]; if (!R0) return;
  const v = {id: R0.id}, K = TROP_FIELDS.map(f => f.k); for (const k of K) v[k] = cur ? R0[k] ?? '' : '';
  const poser = (R, x) => { for (const k of K) if (has(x[k]) || R[k] != null) R[k] = String(x[k] ?? '').trim(); };
  const choix = !cur && libres.length > 1 ? [{k: 'id', l: 'Nouveau droit concerné', t: 'select', o: libres.map(r => [r.id, 'droit du ' + fD(r.debut)])}] : [];
  return openForm({title: 'Trop-perçu France Travail', fields: [...choix, ...TROP_FIELDS], value: v, hint: choix.length ? '' : 'Demandé au début de ton droit du ' + fD(R0.debut) + '.',
    onSave: x => { const m = tropMiss(x); if (m) { toast(m, 3500); return false; } poser(S.rights.find(r => r.id === x.id), x); },
    onDelete: cur && has(cur.tp) && !tropOf(cur).amount ? () => { const v0 = Object.fromEntries(K.map(k => [k, cur[k]])); poser(cur, {}); return () => { const R = S.rights.find(r => r.id === cur.id); if (R) poser(R, v0); }; } : null});
}

// ---------- réglages employeur (4.11, #178) ----------
const empMods = c => Object.keys(c).filter(k => CONV_KEYS.includes(k) && has(c[k])).length;
// fenêtre par-dessus la page, sans croix, avec ses propres boutons ; ceux de la page en dessous sont cachés (css : #layers>div:has(+div) .ft)
const empFen = (title, sub, body) => '<div class="sheet dlg"><div class="box">' + sheet({title, sub, body, croix: false, foot: '<button class="btn p" data-a="ok">Enregistrer</button><button class="btn" data-a="close">Annuler</button>'}).replace('class="sheet ', 'style="display:flex;flex-direction:column;min-height:0;flex:1" class="') + '</div></div>';
// V24.15 art : ouverte depuis un contrat d'artiste (vrai) ou non (faux) ; cachF : son mode de paie. Depuis Réglages (art absent), les cartes suivent les contrats de l'employeur
function openEmp(name, cb, art, cachF) {
  const cur = S.emps[name] || {}, neuf = !knownEmps()[name], nm = esc(name), tech = empTech(name);
  const avA = art !== undefined ? art : has(cur.baseC) || S.acts.some(a => a.type === 'emploi' && a.cat === 'artiste' && (a.emp || '').trim() === name), avT = art !== undefined ? !art : tech || !avA;
  if (avA && !avT) art = true;
  const sans = !neuf && !base({emp: name, start: DS(TODAY), cat: art ? 'artiste' : 'technicien', cach: cachF || cachDef(cur)}).bs; // sans (V23.21) : déjà connu, mais salaire de base jamais saisi
  const v = clone({conv:'', baseH:'', baseS:'', rate:'', ...cur, custom: cur.custom || {}});
  // l'ancien écran avait heures et salaire de base en double : on garde une seule valeur
  for (const k of ['baseH', 'baseS']) { if (has(v.custom[k]) && !has(v[k])) v[k] = v.custom[k]; delete v.custom[k]; }
  if (avA) { v.cach = cachF || cachDef(v); if (!has(v.baseC) && !tech) v.baseC = v.baseS; } // employeur connu seulement comme artiste : son « salaire par jour » était le prix du cachet
  let mod = false; // règles de la convention déjà enregistrées depuis cette fenêtre
  const fini = () => { changed(); if (cb) cb(); };
  const L = {fen: '[data-a="empEdit"][data-e="' + CSS.escape(name) + '"]', html: () => {
    const R = v.conv ? convRules(v.conv, DS(TODAY)) : null, m = empMods(v.custom), ph = k => esc(R && has(R[k]) ? R[k] : k === 'baseH' ? '8' : '');
    let b = '<div class="eb">' + (art && neuf ? 'C\'est ton premier contrat chez <b>' + nm + '</b>. Indique ici <b>comment il te paie</b> : 507 s\'en sert pour estimer ton brut et tes heures. Tu ne le fais qu\'une fois, tes prochains contrats chez cet employeur le reprendront.'
      : art && sans ? '507 ne sait pas encore <b>combien te paie ' + nm + '</b>. Saisis-le ici : l\'appli s\'en sert pour estimer ton brut. Tes contrats déjà enregistrés ne changent pas.'
      : neuf ? 'C\'est ton premier contrat chez <b>' + nm + '</b>. Saisis ici son <b>salaire de base</b> et son <b>nombre d\'heures par jour</b> : 507 s\'en sert pour estimer ton brut et tes heures. Tu ne le fais qu\'une fois, tes prochains contrats chez cet employeur les reprendront.'
      : sans ? '507 ne connaît pas encore le <b>salaire de base</b> de <b>' + nm + '</b>. Saisis-le ici avec son <b>nombre d\'heures par jour</b> : l\'appli s\'en sert pour estimer ton brut et tes heures. Tes contrats déjà enregistrés ne changent pas.'
      : 'Ces réglages ne valent <b>que pour ' + nm + '</b> et serviront pour tous ses <b>nouveaux</b> contrats. Tes contrats déjà enregistrés ne changent pas.') + '</div>';
    if (avA) b += '<div class="card"><h3>' + (avT ? 'Artiste' : 'Tu es payé') + '</h3>' + segH('cach', [['oui', 'au cachet'], ['non', 'à l\'heure']], v.cach, 'data-a="cach"') + (v.cach === 'oui'
      ? '<div class="fld" style="margin:14px 0 0"><label>Prix du cachet (€ brut)</label><input class="inp" inputmode="decimal" data-f="baseC" aria-label="Prix du cachet, en euros brut" value="' + esc(v.baseC || '') + '"></div><div class="sub" style="margin-top:8px">1 cachet par jour travaillé, que tu peux changer dans chaque contrat. France Travail compte 12 h par cachet.</div>'
      : '<div class="g2" style="margin-top:14px"><div class="fld" style="margin:0"><label>Taux horaire (€)</label><input class="inp" inputmode="decimal" data-f="rate" aria-label="Taux horaire, en euros" value="' + esc(v.rate) + '"></div><div class="fld" style="margin:0"><label>Heures par jour</label><input class="inp" inputmode="decimal" data-f="baseH" aria-label="Heures par jour" value="' + esc(v.baseH) + '" placeholder="' + ph('baseH') + '"></div></div><div class="sub" style="margin-top:8px">Pour des répétitions, par exemple. Un service de 4 h : mets 4 h par jour.</div>') + '</div>';
    if (avT) b += '<div class="card"><h3>' + (avA ? 'Technicien : salaire de base' : 'Salaire de base') + '</h3><div class="g2"><div class="fld"><label>Heures par jour</label><input class="inp" inputmode="decimal" data-f="baseH" aria-label="Heures par jour" value="' + esc(v.baseH) + '" placeholder="' + ph('baseH') + '"></div><div class="fld"><label>Salaire par jour (€)</label><input class="inp" inputmode="decimal" data-f="baseS" aria-label="Salaire par jour, en euros" value="' + esc(v.baseS) + '" placeholder="' + ph('baseS') + '"></div></div><div class="fld" style="margin-bottom:0"><label>ou taux horaire (€), si payé à l\'heure</label><input class="inp" inputmode="decimal" data-f="rate" aria-label="Taux horaire, en euros" value="' + esc(v.rate) + '"></div></div>';
    b += '<div class="card"><div class="fld" style="margin:0"><label>Convention collective</label><select class="inp" data-f="conv" aria-label="Convention collective"><option value="">Aucune (taux simple)</option>' + Object.entries(CONV_DEF).map(([k, c]) => '<option value="' + k + '"' + (v.conv === k ? ' selected' : '') + '>' + c.name + ' (IDCC ' + c.idcc + ')</option>').join('') + '</select>' + (['presta', 'prestaSv'].includes(v.conv) ? '<div class="sub" style="margin-top:8px">Même convention, deux règles : « audiovisuel et cinéma » pour les plateaux et les tournages, « spectacle vivant et événement » pour les concerts, le théâtre et les événements.</div>' : '') + '</div>' +
      (R ? '<button class="mjh" data-a="regles" style="margin-top:14px"><div class="sp"><b>Règles de la convention</b><span>' + (m ? plural(m, 'changement', 'changements') + ' pour cet employeur' : 'Les modifier pour cet employeur seulement') + '</span></div>' + I.right + '</button>' : '') + '</div>';
    return empFen(nm, neuf ? 'Nouvel employeur' : sans ? (art ? 'Salaire à saisir' : 'Salaire de base à saisir') : 'Réglages de l\'employeur', b);
  }, input: (el, ev) => { v[el.dataset.f] = el.value; if (el.tagName === 'SELECT' || ev.type === 'change') drawLayer(L); },
  act: (n, el) => {
    if (n === 'cach') { v.cach = el.dataset.v; return drawLayer(L); }
    // enregistrées tout de suite, avec la convention choisie : « Annuler » ici n'abandonne ensuite que les heures et le salaire
    if (n === 'regles') openEmpRegles(name, v.conv, v.custom, c => { v.custom = c; S.emps[name] = {baseH:'', baseS:'', rate:'', ...S.emps[name], conv: v.conv, custom: clone(c)}; mod = true; changed(true); drawLayer(L); });
    if (n === 'ok') { mod = false; S.emps[name] = v; closeLayer(L); fini(); } // #179 : les contrats déjà enregistrés ne sont pas recalculés
  }, onClose: () => { if (mod) fini(); }};
  openLayer(L);
}
// V23.19 règles de la convention pour cet employeur seulement, dans leur propre fenêtre
function openEmpRegles(name, conv, custom, cb) {
  let c = clone(custom); const nm = esc(name), R = convRules(conv, DS(TODAY));
  const L = {fen: '[data-a="regles"]', html: () => {
    const b = '<div class="eb">Ces règles ne valent <b>que pour ' + nm + '</b> et ses <b>nouveaux</b> contrats. Le modèle de la convention, commun à tous tes employeurs, ne change pas.</div>' +
      '<div class="card"><h3>Majorations de ' + nm + '</h3><div class="sub" style="margin:-4px 0 12px">Laisse vide pour garder la valeur de la convention (grisée).</div>' + convFieldsH(c, R, 'c.', true) + (empMods(c) ? '<a class="rst" data-a="reset">↺ Tout remettre comme la convention</a>' : '') + '</div>';
    return empFen('Règles de la convention', nm + ' · ' + esc(CONV_DEF[conv].name), b);
  }, input: (el, ev) => { const k = el.dataset.f.slice(2); if (el.value === '') delete c[k]; else c[k] = el.value; if (el.tagName === 'SELECT' || ev.type === 'change') drawLayer(L); },
  act: n => {
    if (n === 'reset') { c = {}; drawLayer(L); }
    if (n === 'ok') { closeLayer(L); cb(c); }
  }};
  openLayer(L);
}
const CONV_LBL = {baseH:'Heures par jour', baseS:'Salaire par jour (€)', t1h:'1re tranche dès la (h)', t1p:'Majoration 1re tranche (%)', t2h:'2e tranche dès la (h)', t2p:'Majoration 2e tranche (%)', t3h:'3e tranche dès la (h)', t3p:'Majoration 3e tranche (%)', w1h:'1re tranche dès la (h de la semaine)', w1p:'Majoration 1re tranche (%)', w2h:'2e tranche dès la (h de la semaine)', w2p:'Majoration 2e tranche (%)', w3h:'3e tranche dès la (h de la semaine)', w3p:'Majoration 3e tranche (%)', nDeb:'De', nFin:'À', nP:'Majoration (%)', dim:'Dimanche (%)', fer:'Jour férié (%)', ferN:'1er janvier, 25 décembre (%)', mai:'1er mai (%)', ferR:'Férié réduit (%)', pent:'Lundi de Pentecôte (%)', vAS:'Aller simple (€)', vAR:'Aller-retour (€)', cumul:'Cumuler dimanche et jour férié', cumulA:'Cumuler les autres majorations'};
const CONV_GRP = [['Salaire de base', 'g2', ['baseH', 'baseS']], ['Contrat à la journée (moins de 5 jours dans la semaine) : heures sup.', 'g2', ['t1h', 't1p', 't2h', 't2p', 't3h', 't3p']], ['Contrat à la semaine (5 jours et plus chez le même employeur) : heures sup.', 'g2', ['w1h', 'w1p', 'w2h', 'w2p', 'w3h', 'w3p']], ['Nuit', 'g3', ['nDeb', 'nFin', 'nP']], ['Dimanche et jours fériés', 'g2', ['dim', 'fer', 'ferN', 'mai', 'ferR', 'pent']], ['Voyages', 'g2', ['vAS', 'vAR']], ['Cumul', '', ['cumul', 'cumulA']]];
const isNo = x => x === false || x === 'false';
function convFieldsH(vals, ref, pre, noBase) {
  const emp = pre === 'c.';
  return CONV_GRP.filter(g => !(noBase && g[0] === 'Salaire de base')).map(([t0, cls, ks]) => [ref.hsem && ks[0] === 't1h' ? 'Heures de la journée' : ref.hsem && ks[0] === 'w1h' ? 'Heures sup. de la semaine, dès le premier jour' : t0, cls, ks]).map(([t, cls, ks]) => '<div class="gh">' + t + '</div>' + (cls ? '<div class="' + cls + '">' : '') + ks.map(k => {
    const mod = emp && has(vals[k]), nom = ' aria-label="' + t.split(' (')[0].split(' :')[0] + ' : ' + CONV_LBL[k] + '"', lab = '<label>' + CONV_LBL[k] + (mod ? '<span class="mod">modifié</span>' : '') + '</label>';
    if (k === 'cumul' || k === 'cumulA') {
      const dno = k === 'cumul' ? isNo(ref.cumul) : isNo(ref.cumulA);
      const sub = k === 'cumul' ? 'Un dimanche férié : les deux majorations s\'ajoutent, ou seule la plus forte compte.' : 'Heures sup., nuit, dimanche ou férié : elles s\'ajoutent, ou chaque jour ne garde que la plus forte.';
      const opts = emp ? '<option value="">comme la convention (' + (dno ? 'non' : 'oui') + ')</option><option value="true"' + (vals[k] === true || vals[k] === 'true' ? ' selected' : '') + '>oui</option><option value="false"' + (isNo(vals[k]) ? ' selected' : '') + '>non</option>'
        : (no => '<option value="true"' + (no ? '' : ' selected') + '>oui</option><option value="false"' + (no ? ' selected' : '') + '>non</option>')(has(vals[k]) ? isNo(vals[k]) : dno);
      return '<div class="fld">' + lab + '<select class="inp' + (mod ? ' chg' : '') + '"' + nom + ' data-f="' + pre + k + '">' + opts + '</select><span class="hint">' + sub + '</span></div>';
    }
    const tm = k === 'nDeb' || k === 'nFin';
    return '<div class="fld">' + lab + '<input class="inp' + (mod ? ' chg' : '') + '" style="height:44px"' + nom + ' ' + (tm ? '' : 'inputmode="decimal"') + ' data-f="' + pre + k + '" value="' + esc(vals[k] ?? '') + '" placeholder="' + esc(ref[k] ?? (k === 'ferN' ? ref.fer : k === 'pent' ? ref.ferR : '') ?? '') + '"></div>';
  }).join('') + (cls ? '</div>' : '')).join('');
}
// ---------- modèles de conventions ----------
// V22.23 valeurs d'origine en vigueur aujourd'hui : modèle de base + barèmes officiels datés (minima.json), sans les saisies
const convOff = (k, date = DS(TODAY)) => { const r = {...CONV_DEF[k]}; for (const x of (CONV_DEF[k].versions || []).filter(x => x && x.d && x.vals && x.d <= date).sort((a, b) => a.d < b.d ? -1 : 1)) Object.assign(r, x.vals); delete r.versions; return r; };
function openConv(k) {
  const L = {html: () => {
    const base0 = {...convOff(k), ...(S.convs[k] || {})};
    let b = '<div class="sub" style="margin-bottom:10px">IDCC ' + CONV_DEF[k].idcc + ' · les valeurs grisées sont celles d\'origine.</div>';
    b += '<div style="font-weight:600;margin-bottom:8px">Modèle</div>' + convFieldsH(S.convs[k] || {}, convOff(k), 'm.');
    b += '<button class="btn s w" data-a="orig">Valeurs d\'origine</button><hr class="sep"><div class="row" style="margin-bottom:8px"><b class="sp">Barèmes datés</b><button class="btn s o" data-a="addV">+ Nouveau barème</button></div>';
    const vs = S.convV[k] || [];
    if (!vs.length) b += '<div class="sub">Aucun barème daté : le modèle s\'applique à tous les contrats.</div>';
    vs.forEach((x, i) => {
      b += '<div class="card" style="background:var(--gray-l)"><div class="row"><div class="fld sp" style="margin:0"><label>Date d\'effet</label><input type="date" class="inp" style="height:44px" data-f="v.' + i + '.d" aria-label="Date d\'effet" value="' + esc(x.d) + '"></div><button class="btn s d" data-a="delV" data-i="' + i + '">Supprimer</button></div><div style="margin-top:4px">' + convFieldsH(x.vals, base0, 'v.' + i + '.') + '</div></div>';
    });
    return sheet({title: CONV_DEF[k].name, sub: 'Modèle de convention', body: b, back: true});
  }, input: (el, ev) => {
    const f = el.dataset.f, val = el.value;
    if (f.startsWith('m.')) { const kk = f.slice(2); S.convs[k] = S.convs[k] || {}; if (val === '') delete S.convs[k][kk]; else S.convs[k][kk] = kk === 'cumul' || kk === 'cumulA' ? val === 'true' : val; }
    else { const [, i, kk] = f.split('.'); const x = S.convV[k][+i]; if (kk === 'd') x.d = val; else { const k2 = f.split('.').slice(2).join('.'); if (val === '') delete x.vals[k2]; else x.vals[k2] = k2 === 'cumul' || k2 === 'cumulA' ? val === 'true' : val; } }
    changed(true); if (ev.type === 'change') drawLayer(L);
  }, act: (n, el) => {
    if (n === 'orig') { // V22.46 (#5) confirmation : les changements du modèle seraient perdus
      const m = Object.keys(S.convs[k] || {}).filter(x => has(S.convs[k][x])).length; if (!m) return toast('Ce sont déjà les valeurs d\'origine');
      return openAsk({title: 'Remettre les valeurs d\'origine ?', ok: 'Remettre', body: () => '<div class="sub">' + (m > 1 ? 'Tes ' + m + ' changements' : 'Ton changement') + ' dans le modèle ' + CONV_DEF[k].name + ' ' + (m > 1 ? 'seront effacés' : 'sera effacé') + '. Les barèmes datés et tes contrats déjà enregistrés ne changent pas.</div>', onOk: () => { S.convs[k] = {}; changed(true); drawLayer(L); toast('Valeurs d\'origine remises'); }});
    }
    if (n === 'addV') { (S.convV[k] = S.convV[k] || []).push({d: DS(TODAY), vals: {}}); changed(true); drawLayer(L); }
    if (n === 'delV') { const i = +el.dataset.i, x = S.convV[k][i]; S.convV[k].splice(i, 1); changed(true); drawLayer(L); supprime('Barème supprimé', () => (S.convV[k] = S.convV[k] || []).splice(i, 0, x)); }
  }};
  openLayer(L);
}
