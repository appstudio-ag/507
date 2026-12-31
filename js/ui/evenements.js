'use strict'; // 507 · Interface : TOUS les clics (globalAct : data-a → action), saisies, tuile virement (voir CARTE.md)
// ===================================================================
// FENÊTRE VIREMENT (4.10)
// ===================================================================
function findTile(key) {
  const ym = key.slice(0, 7);
  return tilesForMonth(ym).find(t => t.key === key) || (() => { for (let k = 1; k <= 6; k++) { const t = tilesForMonth(ymAdd(ym, k)).find(x => x.key === key); if (t) return t; } return null; })();
}

// V24.5 virement touché alors qu'il vient de disparaître (contrat supprimé ou changé, synchro d'un autre appareil)
function tilePerdue() { U.tileOpen = null; renderPage(); toast('Ce virement a changé entre-temps : regarde la liste à jour', 3500); }

// ===================================================================
// ÉVÉNEMENTS
// ===================================================================
function layerOf(el) { const h = el.closest('[data-layer]'); return h ? LAYERS.find(L => L.el === h) : null; }
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el) return;
  if (el.tagName === 'INPUT' && el.type === 'checkbox') { /* traité au change */ }
  const n = el.dataset.a, L = layerOf(el);
  if (n === 'close') { e.preventDefault(); U.delArm = null; if (L && el.dataset.drop) L.drop = true; return closeLayer(L); }
  if (L) {
    if (el.tagName === 'INPUT') return;
    if (['droitsTab', 'go', 'settings', 'faq'].includes(n)) return globalAct(n, el, e);
    e.preventDefault(); return L.act && L.act(n, el, e);
  }
  globalAct(n, el, e);
});
// V22.33 date tapée au clavier : chaque chiffre donne déjà une date valide (change), le redessin coupait la saisie.
// On attend la sortie du champ ou Entrée ; une date choisie dans le calendrier est prise tout de suite.
const dateLike = el => el && el.tagName === 'INPUT' && (el.type === 'date' || el.type === 'month');
document.addEventListener('keydown', e => {
  const el = e.target; if (!dateLike(el)) return;
  if (e.key === 'Enter') { if (el.dataset.dwait) { e.preventDefault(); dateCommit(el); } return; }
  if (e.key !== 'Tab' && e.key !== 'Escape') el.dataset.kb = '1';
}, true);
document.addEventListener('pointerdown', e => { const el = e.target; if (dateLike(el)) delete el.dataset.kb; }, true);
function dateCommit(el) {
  const w = el.dataset.dwait; delete el.dataset.kb; delete el.dataset.dwait;
  if (w) el.dispatchEvent(new Event('change', {bubbles: true}));
}
document.addEventListener('focusout', e => {
  const el = e.target, r = e.relatedTarget; if (!dateLike(el)) return;
  // V24.21 sortie avec Tab : la fiche redessinée perdait le curseur (retour tout en haut), il va à l'élément suivant
  const L = el.dataset.dwait && el.id && r && layerOf(r), T = () => [...L.el.querySelectorAll('a[href],button,input,select,textarea')], d = L ? T().indexOf(r) - T().indexOf(el) : 0;
  dateCommit(el);
  if (L && !r.isConnected) { const l = T(), n = l[l.findIndex(x => x.id === el.id) + d]; if (n) n.focus(); }
}, true);
document.addEventListener('change', e => {
  const el = e.target, L = layerOf(el);
  if (dateLike(el) && el.dataset.kb) { el.dataset.dwait = '1'; return; }
  if (el.dataset.a === 'recv' && L) { L.act('recv', el, e); return; }
  if (el.dataset.vs) return vsInput(el);
  if (el.dataset.a2) return pageInput(el, e);
  if (L && (el.dataset.f || el.dataset.p || el.dataset.hp || el.dataset.file) && L.input) return L.input(el, e); // data-file : fichier choisi (import CSV)
});
// #124 champ heure : redessiner à la sortie du champ (sauf si on touche un bouton, qui redessine lui-même)
document.addEventListener('focusout', e => {
  const el = e.target; if (!el.dataset || !el.dataset.dirty) return;
  delete el.dataset.dirty; const L = layerOf(el);
  const r = e.relatedTarget;
  if (r && r.matches && r.matches('input,select,textarea')) { r.dataset.dirty = '1'; return; } // on passe au champ suivant : on redessinera en le quittant
  if (L && !(r && r.closest && r.closest('button,[data-a]'))) drawLayer(L);
});
document.addEventListener('input', e => {
  const el = e.target, L = layerOf(el);
  if (el.type === 'date' || el.type === 'time' || el.type === 'month' || el.type === 'checkbox' || el.tagName === 'SELECT') return;
  if (el.dataset.vs) return vsInput(el);
  if (el.dataset.a2 && el.type === 'range') return pageInput(el, e);
  if (L && (el.dataset.f || el.dataset.p || el.dataset.q) && L.input) L.input(el, e);
});
// date de règlement vide : au clic, le dernier jour de l'activité est proposé (calendrier ouvert sur le bon mois, plus que le jour à taper)
// V24.21 ce qui est affiché est enregistré : la date proposée est prise en quittant le champ, avec Entrée ou Enregistrer (dwait, plus haut).
// Calendrier ouvert : le champ est vidé derrière lui, sinon valider le jour proposé n'envoie rien (même valeur) ; annuler le laisse vide.
// mousedown et pas pointerdown : le doigt qui fait défiler la fiche ne remplit rien. iPhone : la date doit être là avant le focus, et y rester.
document.addEventListener('mousedown', e => {
  const el = e.target.closest && e.target.closest('input[data-reg]'); if (!el || el.value || el.validity.badInput) return; // badInput : date en partie tapée
  const L = layerOf(el), d = L && L.F && (L.F.a.end || L.F.a.start); if (!d) return;
  const {ios, android} = instState();
  el.value = d; if (!android) el.dataset.dwait = '1';
  if (!ios) el.addEventListener('click', () => requestAnimationFrame(() => { if (el.value === d && (android || dateOuverte(el))) { el.value = ''; delete el.dataset.dwait; } }), {once: true});
}, true);
const dateOuverte = el => { try { return el.matches(':open'); } catch (e) { return false; } }; // navigateur plus ancien : la date reste affichée, prise à la sortie du champ
function pageInput(el, e) {
  const n = el.dataset.a2;
  if (n === 'agSel') { U.agYm = el.value; U.agHi = null; return renderPage(); }
  if (n === 'revYear') { S.p.revYear = el.value; changed(); return; }
  if (n === 'revYears') { S.p.revYears = el.value; changed(); return; }
  if (n === 'vlD' || n === 'vlF') { const P = vlPer().map(p => ({...p})), i = +el.dataset.i; if (!P[i]) return; P[i][n === 'vlD' ? 'd' : 'f'] = el.value; return vlSave(P); }
  // V21 curseurs : ils suivent le doigt ou la souris (pas de redessin pendant le glissé, seulement les chiffres)
  if (n === 'simH' || n === 'simSR') { if (n === 'simH') simSet(+el.value, null, true); else simSet(null, +el.value, true); return e && e.type === 'input' ? simLive() : softRender(); }
  if (n === 'simHn') { const h = num(el.value); if (h > 0) simSet(h, null, false); return renderPage(); }
  if (n === 'simSRn') { const v = num(el.value); if (v > 0) simSet(null, v, false); return renderPage(); }
  if (n === 'simKeep') { U.simKeep = el.checked; U.simRate = el.checked && U.simH ? U.simSR / U.simH : null; return renderPage(); }
  if (n === 'aeAc') { const ac = S.p.aeAc = {...(S.p.aeAc || {})}; if (has(el.value)) ac[el.dataset.y] = el.value.trim(); else delete ac[el.dataset.y]; return changed(); }
}
// simulateur : taux horaire figé → changer les heures ajuste le salaire de référence, et inversement (curseurs : dans leurs bornes)
function simSet(h, sr, bound) {
  const k = U.simKeep && U.simRate ? U.simRate : 0, cl = (v, a, b) => bound ? Math.max(a, Math.min(b, v)) : v;
  if (h != null) { if (k) h = cl(k * h, 5000, 80000) / k; else sr = U.simSR; }
  else { if (k) h = cl(sr / k, 507, 2000); else h = U.simH; }
  U.simH = Math.round(h); U.simSR = k ? Math.round(k * U.simH) : Math.round(sr);
}
function simLive() {
  const N = calc().info.next, cat = U.simAnn || (N ? N.cat : 'technicien'), c = ajCalc(U.simSR, U.simH, cat), set = (id, v) => { const x = document.getElementById(id); if (x) x.textContent = v; };
  set('simHl', fN(U.simH)); set('simSRl', fE(U.simSR)); { const e = document.getElementById('simNet'); if (e) e.innerHTML = fC(c.net); } set('simMo', '~' + fE(c.net * 30));
  const h = document.querySelector('[data-a2="simH"]'), r = document.querySelector('[data-a2="simSR"]'), hn = document.getElementById('simHn'), rn = document.getElementById('simSRn');
  if (h && document.activeElement !== h) h.value = U.simH; if (r && document.activeElement !== r) r.value = U.simSR; if (hn) hn.value = U.simH; if (rn) rn.value = U.simSR;
}
let softT = null;
function softRender() { cancelAnimationFrame(softT); softT = requestAnimationFrame(() => { const ae = document.activeElement, k = ae && ae.dataset.a2; renderPage(); if (k) { const n = document.querySelector('[data-a2="' + k + '"]'); if (n) n.focus({preventScroll:true}); } }); }
function globalAct(n, el, e) {
  const d = el.dataset;
  if (n.startsWith('vs')) return vsAct(n, el); // V24 versements libres (js/ecrans/versements.js)
  switch (n) {
    case 'go': return go(d.p);
    case 'new': return fxPlusOpen(el); // #196·1
    case 'settings': return openSettings();
    case 'homeYm': return monthGo('home', +d.d);
    case 'payYm': return monthGo('pay', +d.d);
    case 'payOpen': return payToggle();
    case 'mcTog': return mcToggle();
    case 'paidTo': return openPaidTo(); // V22.46 (#18)
    case 'rech': return openRech(); // V22.46 (#19)
    case 'empActs': return openRech(d.n, d.y);
    case 'instHow': return openInstall();
    case 'secours': return openSecours(); // V24.5
    case 'secFichier': return bkSave();
    case 'login': return cloudLogin(); // V24.79 bandeau de l'Accueil : le bouton n'avait aucun effet
    case 'majGo': el.disabled = true; el.textContent = 'Mise à jour…'; setTimeout(majOuvre, 50); return; // V24.60
    case 'testQuit': try { sessionStorage.removeItem('507-test'); } catch (e) {} location.reload(); return;
    case 'instHide': try { localStorage.setItem('507-inst-hide', '1'); } catch (e) {} return renderPage();
    case 'recap': return recapExport(d.y, d.f);
    case 'tile': { const t = findTile(d.k); if (!t) return; U.tileOpen = d.k; const ex = (t.pay.amts || []).filter(has); U.tileAmts = ex.length ? ex.slice() : ['']; flipRender(renderPage); if (t.status === 'saisir') setTimeout(() => { const i = document.querySelector('[data-amt="0"]'); if (i) i.focus({preventScroll:true}); }, 380); return; }
    case 'tileAct': { const a = S.acts.find(x => x.id === d.id); if (a) openFiche(a); return; }
    case 'tileClose': U.tileOpen = null; return flipRender(renderPage);
    case 'tileAdd': { U.tileAmts = [...(U.tileAmts || ['']), '']; renderPage(); const i = document.querySelector('[data-amt="' + (U.tileAmts.length - 1) + '"]'); if (i) i.focus({preventScroll:true}); return; }
    case 'tileDel': { U.tileAmts = (U.tileAmts || []).filter((x, i) => i !== +d.i); if (!U.tileAmts.length) U.tileAmts = ['']; return renderPage(); }
    case 'tileOk': { const t = findTile(d.k); if (!t) return tilePerdue(); const amts = (U.tileAmts || []).filter(has); if (!amts.length) return toast('Saisis le montant reçu'); const was = t.att || t.status; if (t.cs) { t.bul.recv = true; t.bul.amts = amts; U.tileOpen = null; changed(true); CACHE = CAPC = null; flipRender(renderPage); return toast(was === 'saisir' ? 'Virement enregistré' : 'Virement modifié'); } /* #151 virement Congés Spectacles = celui du bulletin */ setTileRecv(t, true); S.pay[d.k] = {...S.pay[d.k], recv: true, amts}; U.tileOpen = null; changed(true); CACHE = CAPC = null; flipRender(renderPage); return toast(was === 'saisir' ? 'Virement enregistré' : 'Virement modifié'); }
    case 'tileUnrecv': { const t = findTile(d.k); if (!t) return tilePerdue(); if (t.cs) { t.bul.recv = false; t.bul.amts = []; U.tileOpen = null; changed(true); CACHE = CAPC = null; flipRender(renderPage); return toast('Virement remis à saisir'); } setTileRecv(t, false); S.pay[d.k] = {...S.pay[d.k], recv: false, amts: []}; U.tileOpen = null; changed(true); CACHE = CAPC = null; flipRender(renderPage); return toast('Virement remis à saisir'); }
    case 'tileGo': { const t = findTile(d.k); if (!t) return tilePerdue(); return go('agenda', {agYm: ymOf(t.acts.slice().sort((a, b) => a.start < b.start ? -1 : 1)[0].start), agHi: t.acts.map(a => a.id)}); }
    case 'mpick': if (U.mpick === d.w) return fxPickClose(() => { U.mpick = null; U.mpY = null; renderPage(); }); U.mpick = d.w; U.mpY = null; fxAfter(fxPickOpen); return renderPage(); // #196·3
    case 'mpY': return mpYGo(+d.d);
    case 'mpM': if (!e.fxDone) return fxPickClose(() => { e.fxDone = true; globalAct(n, el, e); }); { const w = U.mpick, cur = pickCur(w); pillCap(w); U.mpick = null; if (w === 'tax') { U.taxYm = d.m; return renderPage(); } if (w === 'imp') U.impYm = d.m; else if (w === 'home') U.homeYm = d.m; else if (w === 'ag') { U.agYm = d.m; U.agHi = null; } else U.payYm = d.m; U.anim = d.m > cur ? 'R' : 'L'; U.animW = w; renderPage(); return runAnim(); }
    case 'help': return openHelp(d.k);
    case 'tour': aideClose(); return startTour(d.k);
    case 'aide': return aideOpen(); // V23.12
    case 'videos': aideClose(); return openVideos();
    case 'faq': aideClose(); return openFaq(); // V24.39
    case 'demoHome': loadDemo(); changed(); return toast('Données d\'exemple chargées');
    case 'taxOk': { // V24.42 déclaration annuelle faite : le rappel de la page Impôts s'arrête
      const y = d.y, met = v => { S.p.taxOk = {...(S.p.taxOk || {})}; if (v) S.p.taxOk[y] = true; else delete S.p.taxOk[y]; changed(); };
      met(!!d.v); return d.v ? undoToast('Revenus ' + y + ' déclarés', () => met(false)) : undefined;
    }
    case 'taxPrep': return openTax(String(d.y));
    case 'car': return setCar(+d.i);
    case 'pcArw': return monthGo(d.w, +d.d);
    case 'pcCar': { const n = document.querySelectorAll('#car .sl').length, i = Math.max(0, Math.min(n - 1, curCar() + (+d.d))); return setCar(i); }
    case 'declare': return openDeclare(d.m);
    case 'agYm': return monthGo('ag', +d.d);
    case 'ftAvis': openFtAvis(d.ym); return; // #162
    case 'open': { if (e.target.closest('.acts')) return; const a = S.acts.find(x => x.id === d.id); if (a) openFiche(a); return; }
    case 'arretOk': { const a = S.acts.find(x => x.id === d.id); if (!a) return; a[d.k] = true; U.car = null; changed(); return toast('C\'est noté'); } // V22.45 rappel d'un arrêt : fait
    case 'dup': e.stopPropagation(); return duplicate(d.id);
    case 'brGo': case 'brDel': return brAct(n, d.id); // V22.46 brouillon
    case 'del': {
      e.stopPropagation();
      if (U.delArm !== d.id) { U.delArm = d.id; armNow(); renderPage(); setTimeout(() => { if (U.delArm === d.id) { U.delArm = null; renderPage(); } }, 3500); return; }
      if (!armOk()) return;
      U.delArm = null; return delAct(d.id); // #196·11
    }
    case 'pset': S.p[d.k] = d.v; if (d.k === 'revView') U.revYSel = null; return changed();
    case 'aeNatSet': return aeNatForm(null, d.v);
    case 'aeNatEdit': return aeNatForm(d.id);
    case 'vlTog': return vlSave(vlPer().length ? [] : [{d: CURYM.slice(0, 4), f: ''}]);
    case 'vlAdd': { const P = vlPer().map(p => ({...p})), l = P[P.length - 1]; if (l && has(l.f)) P.push({d: String(+l.f + 1), f: ''}); return vlSave(P); }
    case 'vlDel': { const P0 = vlPer().map(p => ({...p})), P = P0.slice(); P.splice(+d.i, 1); vlSave(P); return supprime('Période supprimée', () => vlSave(P0)); }
    case 'dtab': if (d.v === 'simu' || U.droitsTab === 'simu') { U.droitsTab = d.v; renderPage(); window.scrollTo(0, 0); return; } return droitsGo(0, d.v);
    case 'jourHor': { const a = S.acts.find(x => x.id === d.id); if (!a) return; const L = openFiche(a, {hor: true}), i = dayList(a).indexOf(+d.d), x = (L.F.a.days || [])[i] || {}, k = i < 0 ? '' : !(x.hdeb || a.hdeb) ? 'hdeb' : !(x.hfin || a.hfin) ? 'hfin' : ''; L.F.horOpen = true; if (k) L.F.tp = {i, k}; /* V22.46 (#13) la liste s'ouvre toute seule */ drawLayer(L); setTimeout(() => { const r = L.el && L.el.querySelectorAll('.horb .hrow')[i]; if (r) r.scrollIntoView({block: 'center', behavior: 'smooth'}); }, 350); return; } // V22.18 (#10)
    case 'histTog': U.histOpen = U.histOpen || {}; U.histOpen[d.k] = !U.histOpen[d.k]; return renderPage();
    case 'colTip': return colTip(el);
    case 'agView': try { localStorage.setItem('507-agv', d.v); } catch (x) {} U.agSeen = null; renderPage(); return;
    case 'agDay': U.agDay = +d.d; return renderPage();
    case 'agNew': { const a = blankAct('emploi'); a.cat = catDefaut(); a.start = a.end = DS(+d.d); a.per = ymOf(a.start); return openFiche(a, {isNew: true}); }
    case 'frTog': return fxToggle($('#page'), '.frd', !U.frOpen, () => { U.frOpen = !U.frOpen; renderPage(); }, () => document.querySelector('[data-a="frTog"] > svg'));
    case 'ratTog': { const q = sansDroit(calc().info), op = !!q && ratOuvert(q); return fxToggle($('#page'), '.ratb', !op, () => { U.ratOpen = !op; renderPage(); }, () => document.querySelector('[data-a="ratTog"] > svg')); }
    case 'ftGo': return go('droits', {droitsTab: 'ft'});
    case 'taxSet': return go('droits', {droitsTab: 'fisc'});
    case 'droitsTab': return go('droits', {droitsTab: DTAB_OLD[d.t] || d.t});
    case 'useg': U[d.k] = d.v; return renderPage();
    case 'simReset': U.simH = null; U.simSR = null; U.simAnn = null; U.simKeep = false; U.simRate = null; return renderPage();
    case 'revBar': U.revSel = U.revSel === d.m ? null : d.m; return renderPage();
    case 'revMonth': return go('agenda', {agYm: d.k, agHi: null});
    case 'revGo': S.p.revTab = 'rev'; return go('revenus'); // « Voir les revenus » : toujours l'onglet Revenus
    case 'impGo': S.p.revTab = 'imp'; U.impYm = taxCur(); return go('revenus');
    case 'impTog': { const o = U.impOpen || (U.impOpen = new Set()); if (o.has(d.k)) o.delete(d.k); else o.add(d.k); return renderPage(); } // #168
    case 'impChkE': { const c = S.p.impChk = S.p.impChk || {}, ks = String(d.k).split('\u0001'), all = ks.every(k => c[k]); for (const k of ks) { if (all) delete c[k]; else c[k] = 1; } return changed(true), renderPage(); } // #169 case de l'employeur
    case 'impChk': { const c = S.p.impChk = S.p.impChk || {}; if (c[d.k]) delete c[d.k]; else c[d.k] = 1; return changed(true), renderPage(); }
    case 'impMiss': return openImpMiss(+(d.y || String(d.m || CURYM).slice(0, 4)));
    case 'revYearBar': { const y = +d.y; U.revYSel = U.revYSel === y ? null : y; return renderPage(); }
    case 'revYearRow': S.p.revView = 'm'; S.p.revYear = String(d.k); return changed();
    case 'empCols': U.empColsOpen = !U.empColsOpen; return renderPage();
    case 'empCol': { const c = new Set(S.p.empCols && S.p.empCols.length ? S.p.empCols : EMP_DEF); if (!S.p.empAp && c.has('netai')) c.add('netap'); if (!S.p.empFac && S.acts.some(isAE)) { c.add('fht'); c.add('fnet'); } if (!S.p.empEst) { c.add('solde'); c.add('impE'); } if (!S.p.empFt) c.add('impot'); if (c.has(d.k)) c.delete(d.k); else c.add(d.k); S.p.empCols = EMP_COLS.map(x => x[0]).filter(k => c.has(k)); S.p.empAp = '1'; S.p.empFac = '1'; S.p.empEst = '1'; S.p.empFt = '1'; return changed(); }
    case 'revCols': U.revColsOpen = !U.revColsOpen; return renderPage();
    case 'revSl': { const c = $('#rcar'), i = +d.i; if (!c) { U.revSl = i; return renderPage(); } return c.scrollTo({left: i * c.clientWidth, behavior: calmMotion() ? 'auto' : 'smooth'}); }
    case 'revCol': { const c = revColsSel(); if (c.has(d.k)) c.delete(d.k); else c.add(d.k); S.p.revCols = REV_COLS.map(x => x[0]).filter(k => c.has(k)); S.p.revHr = '1'; S.p.revAp = '1'; S.p.revFac = '1'; S.p.revEst = '1'; if (ijAny()) S.p.revIj = '1'; return changed(); }
    case 'tropEdit': return openTrop(d.id);
    case 'rightEdit': FORM_NOTIF = true; return editIn(S.rights, d.id, RIGHT_FIELDS, 'Notification France Travail', {cat:'technicien', csg:'plein', wait:'oui'}, 'Saisis les valeurs de ta notification. Si le salaire de référence et les heures sont connus, l\'AJ est recalculée ; sinon l\'AJ nette saisie est utilisée.', rightMiss);
    case 'csEdit': return openCs(d.id);
    case 'pdfNotif': return pdfPick({fmt: 'notification', titre: 'Importer mon ARE'}); // V21 notification d'admission France Travail
    case 'pdfCs': return pdfPick({fmt: 'audiens', titre: 'Importer mes congés spectacles'}); // V21 attestation de paiement Audiens
    case 'tauxEdit': return editIn(S.taux, d.id, [{k:'d', l:'Date d\'application', t:'date'}, {k:'t', l:'Taux (%)', t:'num'}, {k:'tr', l:'Transmis à mes employeurs et à France Travail', t:'select', o:[['oui', 'oui (taux transmis)'], ['non', 'non (taux neutre)']]}], 'Taux d\'imposition', {d: DS(TODAY), tr: 'oui'}, '', tauxMiss);
    case 'tauxNon': { const q = tauxDoute(); if (!q) return; for (const t of S.taux) if (q.ids.includes(t.id)) t.tr = 'non'; changed(); return toast('Taux noté « non transmis » : les prélèvements à venir sont estimés au taux neutre', 4500); } // V22.41
    case 'tauxOui': { const q = tauxDoute(); if (!q) return; S.p.trOk = [...new Set(String(S.p.trOk || '').split(',').filter(Boolean).concat(q.ids))].join(','); return changed(); }
    case 'tauxTr': { const t = S.taux.find(x => x.id === d.id); if (!t) return; t.tr = t.tr === 'non' ? 'oui' : 'non'; return changed(); }
    case 'csgEdit': return editIn(S.csgs, d.id, [{k:'d', l:'Date d\'application', t:'date'}, {k:'t', l:'Taux', t:'select', o:[['plein', 'taux plein'], ['reduit', 'taux réduit'], ['exo', 'exonéré']]}], 'Taux de CSG', {d: DS(TODAY), t:'plein'}, '', csgMiss);
    case 'empEdit': return openEmp(d.e);
  }
}
