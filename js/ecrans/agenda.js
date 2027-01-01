'use strict'; // 507 · Écran Agenda : liste et calendrier, cartes France Travail (voir CARTE.md)
// ===================================================================
// AGENDA
// ===================================================================
// #211 à l'ouverture d'un mois : le mois en cours se centre sur le prochain contrat, les autres mois s'ouvrent en haut
function agScroll() {
  const ym = U.agYm || CURYM; if (U.agSeen === ym) return; U.agSeen = ym;
  if (ym !== CURYM || agView() === 'cal') { window.scrollTo(0, 0); return; } // V22.18 vue calendrier : s'ouvre toujours en haut, sans se recentrer
  const ev = [...document.querySelectorAll('#agw .ev[data-de]')].find(e => +e.dataset.de >= TODAY); // prochaine tuile : contrat ou suite d'un contrat pas encore terminée
  if (ev) setTimeout(() => { if (!ev.isConnected) return; AGMV = Date.now(); const r = ev.getBoundingClientRect(), top = (document.querySelector('.agtop') || {offsetHeight: 0}).offsetHeight, nav = (document.querySelector('nav') || {offsetHeight: 0}).offsetHeight; window.scrollTo({top: Math.max(0, r.top + scrollY - top - Math.max(8, (innerHeight - top - nav - r.height) / 2)), behavior: 'smooth'}); }, 120); else window.scrollTo(0, 0); // V22.18 centré dans la partie visible, sous l'en-tête fixe
}
// #213 chiffres de l'en-tête (heures, jours, brut) : défilement de l'ancienne à la nouvelle valeur en 1,5 s
let agStatPrev = null, agStatRaf = 0;
function agStatAnim() {
  const st = U.agStat; if (!st) return;
  const prev = agStatPrev; agStatPrev = st;
  if (!prev || prev.ym === st.ym) return;
  const els = [...document.querySelectorAll('.stat3 b[data-sv]')]; if (!els.length) return;
  const fmt = [v => fN(v) + ' h', v => String(Math.round(v)), v => fE(v)];
  const from = prev.v, to = st.v, t0 = performance.now(), DUR = 600;
  cancelAnimationFrame(agStatRaf);
  const step = now => {
    const k = Math.min(1, (now - t0) / DUR), e = 1 - Math.pow(1 - k, 3);
    els.forEach(b => { const i = +b.dataset.sv; if (!b.isConnected) return; b.textContent = fmt[i](k < 1 ? from[i] + (to[i] - from[i]) * e : to[i]); });
    if (k < 1 && els[0].isConnected) agStatRaf = requestAnimationFrame(step);
  };
  agStatRaf = requestAnimationFrame(step);
}
PAGES.agenda = function () {
  const ym = U.agYm || CURYM;
  const lo = ymFirst(ym), hi = ymLast(ym);
  const items = [];
  let H = 0, B = 0; const WD = new Set(); /* #150 jours travaillés distincts du mois */
  for (const a of S.acts) {
    if (!a.start) continue;
    if (a.type === 'emploi' && !isAE(a)) for (const d of dayList(a)) if (d >= lo && d <= hi) WD.add(d);
    const s = D(a.start);
    if (isArret(a) && s < lo && arretFin(a) >= lo) items.push({d: lo, a, run: [lo, Math.min(hi, arretFin(a))]}); // V22.45 arrêt commencé avant : rappelé chaque mois
    if (s >= lo && s <= hi) items.push({d: s, a, main: true});
    if (a.type === 'emploi') for (const x of isAE(a) ? [{ym: aeYm(a), f: 1, h: 1}] : monthShares(a)) if (x.ym === ym) { H += heuresCumul(a) * x.h; B += brutOf(a) * x.f; } // V24.5 comme l'Accueil : contrat sur deux mois, chaque mois a sa part
    if (isAE(a) && num(a.brut) > 0 && aeYm(a) === ym && ymOf(a.start) !== ym) items.push({d: D(aeDate(a)), a, fac: true}); // facture comptée ce mois-ci, mission commencée un autre mois
    if (a.type === 'emploi' && !isAE(a)) groupRuns(dayList(a)).forEach((r, i) => { // jours suivants d'un contrat ; V24.5 et ceux d'une suite commencée le mois d'avant
      if (r[0] < lo && r[1] >= lo) items.push({d: lo, a, run: [lo, Math.min(hi, r[1])]});
      else if (i && r[0] >= lo && r[0] <= hi) items.push({d: r[0], a, run: r});
    });
  }
  items.sort((x, y) => x.d - y.d || (x.main ? -1 : 1) || String(x.a.start).localeCompare(y.a.start));
  let o = '<div class="agtop">' + '\u0001' + '<div class="agh" style="position:relative"><span class="mpc" data-a="mpick" data-w="ag" role="button" aria-label="Choisir le mois" style="display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 14px;border-radius:999px;cursor:pointer;font:600 16px var(--txt);background:var(--acc-l);color:var(--acc-h)">' + CAL_I + '<span class="mpt">' + monthYear(ym) + '</span></span><span class="sp"></span>' + agViewTogH() + '<button class="qbtn pg" data-a="rech" aria-label="Rechercher un contrat">' + LOUPE_I + '</button>' + pageInfo('agenda') + (U.mpick === 'ag' ? pickerH(ym) : '') + '</div>';
  U.agStat = {ym, v: [H, WD.size, B]}; // #213 valeurs de l'en-tête, pour l'animation au changement de mois
  const statH = '<div class="card stat3"><div><b data-sv="0">' + fN(H) + ' h</b><span>heures</span></div><div><b data-sv="1">' + WD.size + '</b><span>' + (WD.size > 1 ? 'jours<i class="lg"> travaillés</i>' : 'jour<i class="lg"> travaillé</i>') + '</span></div><div><b data-sv="2">' + fE(B) + '</b><span>brut</span></div></div>'; o = o.replace('\u0001', statH); o += '<div class="abelt">' + beltH('ag') + '</div></div>'; // V24.85 bascule liste / calendrier remontée sur la ligne du mois ; V22.20 (#5) pastille du mois sous la carte heures, jours, brut
  o += '<div id="agw" data-anim>';
  if (agView() === 'cal') return o + agCalH(ym, lo, hi) + '</div>'; // V21 vue Calendrier
  o += ftCardH(ym); // #162 carte France Travail du mois (avis de paiement)
  if (!items.length) o += '<div class="card sub" style="text-align:center;padding:28px">Aucune activité ce mois-ci.<br><a class="lnk" data-a="new">+ Ajouter une activité</a></div>';
  for (const it of items) o += it.main ? evH(it.a) : it.fac ? facH(it) : remH(it);
  o += '<div class="legend" style="margin:4px 4px 0"><span><i style="background:var(--acc);height:4px"></i>passé</span><span><i style="background:var(--pale);height:4px"></i>prévu</span><span><i style="background:repeating-linear-gradient(90deg,var(--pale) 0 3px,transparent 3px 6px);height:4px"></i>jour d\'un contrat</span></div>';
  return o + '</div>';
};
// V21 vue Liste / Calendrier (choix gardé sur l'appareil)
const agView = () => { try { return localStorage.getItem('507-agv') === 'cal' ? 'cal' : 'list'; } catch (e) { return 'list'; } };
const CLOCK_I = '<svg class="clk" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'; // V21 horloge bleue devant « Horaires »
const LOUPE_I = '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.8-4.8"/></svg>'; // V22.46 (#19)
const LIST_I = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/></svg>';
function agViewTogH() { const v = agView(); return '<span class="agvt" role="group" aria-label="Affichage"><button data-a="agView" data-v="list" class="' + (v === 'list' ? 'on' : '') + '" aria-label="Liste" aria-pressed="' + (v === 'list') + '">' + LIST_I + '</button><button data-a="agView" data-v="cal" class="' + (v === 'cal' ? 'on' : '') + '" aria-label="Calendrier" aria-pressed="' + (v === 'cal') + '">' + CAL_I + '</button></span>'; }
// V25.2 bascule liste / calendrier : la page est d'abord redessinée dans son état final, puis l'ancienne vue (gardée par-dessus) part pendant que la nouvelle arrive :
// le calendrier se déplie comme un volet, et se replie au retour. Seuls transform, opacity et clip-path bougent (left et width pour la pastille de l'interrupteur).
let AGVFX = null; // termine tout de suite l'animation en cours
function agViewGo(v) {
  if (AGVFX) AGVFX();
  if (v === agView()) { U.agSeen = null; renderPage(); return; }
  const cal = v === 'cal', old = document.getElementById('agw'), g0 = document.querySelector('.agvt'), calme = calmMotion() || !Element.prototype.animate;
  const r0 = old.getBoundingClientRect(), p0 = g0.querySelector('.on').getBoundingClientRect().left - g0.getBoundingClientRect().left;
  try { localStorage.setItem('507-agv', v); } catch (x) {}
  const ym = U.agYm || CURYM; U.agSeen = ym; renderPage();
  const w = document.getElementById('agw'), top = document.querySelector('.agtop'), pg = document.getElementById('page');
  // la liste s'ouvre tout de suite à la bonne place (prochain contrat du mois en cours), au lieu de défiler après coup
  const ev = !cal && ym === CURYM && [...w.querySelectorAll('.ev[data-de]')].find(e => +e.dataset.de >= TODAY), nav = (document.querySelector('nav') || {offsetHeight: 0}).offsetHeight;
  AGMV = Date.now(); window.scrollTo(0, 0);
  if (ev) { const r = ev.getBoundingClientRect(), h = top.offsetHeight; window.scrollTo(0, Math.max(0, r.top + scrollY - h - Math.max(8, (innerHeight - h - nav - r.height) / 2))); }
  if (calme) return;
  const an = [], add = [], ease = 'cubic-bezier(.3,.1,.2,1)', go = (e, k, o) => { if (e) an.push(e.animate(k, {duration: 340, easing: ease, fill: 'both', ...o})); };
  // interrupteur : la pastille glisse en s'étirant un peu, l'icône choisie rebondit
  const g = document.querySelector('.agvt'), on = g.querySelector('.on'), gr = g.getBoundingClientRect(), br = on.getBoundingClientRect(), k = parseFloat(getComputedStyle(g).width) / gr.width || 1;
  const pl = document.createElement('i'), L = on.offsetWidth, x1 = (br.left - gr.left) * k, x0 = p0 * k;
  pl.style.cssText = 'position:absolute;z-index:0;pointer-events:none;border-radius:999px;background:var(--sel);box-shadow:0 1px 3px rgba(21,32,43,.12);height:' + on.offsetHeight + 'px;top:' + (br.top - gr.top) * k + 'px;left:' + x1 + 'px;width:' + L + 'px';
  g.style.position = 'relative'; g.prepend(pl); add.push(pl); g.querySelectorAll('button').forEach(b => { b.style.zIndex = 1; b.style.transition = 'none'; }); on.style.background = 'none'; on.style.boxShadow = 'none';
  go(pl, [{left: x0 + 'px', width: L + 'px'}, {left: Math.min(x0, x1) + 'px', width: L * 1.55 + 'px', offset: .45}, {left: x1 + 'px', width: L + 'px'}], {duration: 320});
  if (x1 < x0) an[0].effect.setKeyframes([{left: x0 + 'px', width: L + 'px'}, {left: (x0 + L - L * 1.55) + 'px', width: L * 1.55 + 'px', offset: .45}, {left: x1 + 'px', width: L + 'px'}]);
  go(on.querySelector('svg'), [{transform: 'scale(.7)'}, {transform: 'scale(1.18)', offset: .65}, {transform: 'none'}], {duration: 380});
  // l'ancienne vue reste affichée exactement où elle était, coupée au ras de l'en-tête et du bas de l'écran
  pg.style.position = 'relative';
  const vue = document.createElement('div'); vue.setAttribute('aria-hidden', 'true'); vue.style.cssText = 'position:absolute;overflow:hidden;pointer-events:none;left:0;top:0;width:100%';
  old.style.cssText = 'position:absolute;margin:0;width:' + r0.width * k + 'px'; pg.appendChild(vue); add.push(vue);
  const v0 = vue.getBoundingClientRect(), hb = top.getBoundingClientRect().bottom; // tout part du ras de l'en-tête
  vue.style.top = (hb - v0.top) * k + 'px'; vue.style.left = -v0.left * k + 'px'; vue.style.width = document.documentElement.clientWidth * k + 'px'; vue.style.height = Math.max(0, innerHeight - hb) * k + 'px';
  old.style.top = (r0.top - hb) * k + 'px'; old.style.left = r0.left * k + 'px'; vue.appendChild(old);
  const c = (cal ? w : old).querySelector('.agcal'), h = c.offsetHeight, o = {duration: 420}, pli = [{clipPath: 'inset(-20px -20px 100% -20px)', transform: 'translateY(-14px)'}, {clipPath: 'inset(-20px -20px -20px -20px)', transform: 'none'}];
  const suite = [...(cal ? w : old).children].filter(e => e !== c), mv = 'translateY(' + h + 'px)';
  if (cal) { go(c, pli, o); go(old, [{transform: 'none', opacity: 1}, {opacity: 0, offset: .35}, {transform: mv, opacity: 0}], o); suite.forEach(e => go(e, [{transform: 'translateY(' + -h * .5 + 'px)', opacity: 0}, {opacity: 0, offset: .5}, {transform: 'none', opacity: 1}], o)); }
  else { go(c, [...pli].reverse(), o); suite.forEach(e => go(e, [{transform: 'none', opacity: 1}, {opacity: 0, offset: .4}, {transform: 'translateY(' + -h * .5 + 'px)', opacity: 0}], o)); go(w, [{transform: mv, opacity: 0}, {opacity: 0, offset: .25}, {transform: 'none', opacity: 1}], o); }
  const fin = AGVFX = () => { if (AGVFX === fin) AGVFX = null; clearTimeout(t); add.forEach(e => e.remove()); an.forEach(a => a.cancel()); pg.style.position = g.style.position = on.style.background = on.style.boxShadow = ''; g.querySelectorAll('button').forEach(b => { b.style.zIndex = b.style.transition = ''; }); };
  const t = setTimeout(fin, Math.max(...an.map(a => a.effect.getComputedTiming().endTime)) + 20);
}
// jours du mois : trait sous le numéro (passé, prévu, autre jour d'un contrat en pointillé, facture)
function agDayMap(lo, hi) {
  const M = {};
  for (const a of S.acts) {
    if (!a.start || (a.type !== 'emploi' && !isArret(a))) continue;
    if (isArret(a)) { for (let d = Math.max(lo, D(a.start)); d <= Math.min(hi, arretFin(a)); d++) (M[d] = M[d] || {acts: []}).acts.push(a); continue; } // V22.45
    if (isAE(a)) { for (let d = Math.max(lo, D(a.start)); d <= Math.min(hi, D(a.end || a.start)); d++) (M[d] = M[d] || {acts: []}).fac = true, M[d].acts.push(a); continue; }
    const runs = isDiscontinuous(a) ? groupRuns(dayList(a)) : [dayList(a)];
    runs.forEach((r, i) => { for (let d = Math.max(lo, r[0]); d <= Math.min(hi, r[r.length - 1]); d++) { const m = M[d] = M[d] || {acts: []}; m.acts.push(a); m.tr = m.tr || []; m.tr.push(i ? 'd' : ''); if (i) m.dot = true; else m.main = true; } }); // V22.18 tous les jours de chaque séquence (avant : seulement le 1er et le dernier) ; un trait par contrat
  }
  return M;
}
function agCalH(ym, lo, hi) {
  const M = agDayMap(lo, hi), dow = (new Date(lo * 864e5).getUTCDay() + 6) % 7;
  if (U.agDay == null || U.agDay < lo || U.agDay > hi) U.agDay = TODAY >= lo && TODAY <= hi ? TODAY : (Object.keys(M).map(Number).sort((a, b) => a - b)[0] || lo);
  let o = '<div class="card agcal"><div class="cal fin">' + ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(x => '<span class="wh">' + x + '</span>').join('');
  for (let i = 0; i < dow; i++) o += '<button class="oth" tabindex="-1" aria-hidden="true"></button>';
  for (let d = lo; d <= hi; d++) {
    const m = M[d], past = d < TODAY;
    const trs = !m ? [] : (m.tr || []).map(k => k + (past ? 'ps' : 'pv')).concat(m.acts.filter(isAE).map(() => 'fac'), m.acts.some(isArret) ? ['arr'] : []).slice(0, 4); // V22.18 un trait par contrat ce jour-là (4 au plus)
    o += '<button data-a="agDay" data-d="' + d + '" class="' + (d === U.agDay ? 'on ' : '') + (d === TODAY ? 'td' : '') + '">' + (d - lo + 1) + (trs.length ? '<span class="trs">' + trs.map(t => '<i class="' + t + '"></i>').join('') + '</span>' : '') + '</button>';
  }
  o += '</div><div class="calleg agleg"><span><i class="ps"></i>passé</span><span><i class="pv"></i>prévu</span><span><i class="dpv"></i>jour d\'un contrat</span><span><i class="fac"></i>facture</span>' + (Object.values(M).some(m => m.acts.some(isArret)) ? '<span><i class="arr"></i>arrêt ou congé</span>' : '') + '<span><span class="lg td"></span>aujourd\'hui</span><span><span class="lg on"></span>jour choisi</span></div></div>';
  const d = U.agDay, acts = [...new Set((M[d] || {acts: []}).acts)];
  o += '<h3 class="agdt">' + capF(longDate(d)) + '</h3>';
  if (acts.length) for (const a of acts) o += D(a.start) === d || isAE(a) || isArret(a) ? evH(a) : remH({d, a, run: groupRuns(dayList(a)).find(r => r.includes(d)) || [d]});
  else o += '<div class="card" style="text-align:center;padding:20px"><div class="sub" style="margin-bottom:10px">Aucun contrat ce jour-là.</div><button class="btn o" data-a="agNew" data-d="' + d + '">+ Ajouter un contrat ce jour-là</button></div>';
  return o + ftCardH(ym);
}
// #162 carte France Travail de l'Agenda : avis de paiement du mois indemnisé (jours, ARE nette versée, impôt prélevé)
function ftCardH(ym) {
  if (ym > CURYM) return '';
  const x = calc().sim[ym] || {}, pay = S.pay[ym + '|' + FT] || {}, on = (x.areEst0 || x.are || 0) > 0, avis = has(pay.avisN);
  const pill = (c, t) => '<span class="pill ' + c + '">' + t + '</span>';
  let r = '', ds, ch = '';
  if (avis) { r = fC(num(pay.avisN)); ds = 'ARE de ' + monthName(ym) + (has(pay.avisJ) ? ' · ' + plural(Math.round(num(pay.avisJ)), 'jour indemnisé', 'jours indemnisés') : ''); ch = pill('ok', 'avis saisi ✓') + (has(pay.avisP) ? pill('ok', 'impôt prélevé · ' + fE(num(pay.avisP), 2)) : ''); }
  else if (on) { const j = Math.round(x.joursEst || x.jours || 0); r = '~' + fE(x.areEstNet || 0); ds = 'ARE de ' + monthName(ym) + ' · ' + plural(j, 'jour indemnisé', 'jours indemnisés') + ' (estimé)'; ch = pill('', 'estimation') + (ym < CURYM ? pill('amb', 'avis à saisir') : ''); }
  else { ds = 'Aucune indemnité estimée ce mois-ci'; ch = '<span class="lnk" style="font-size:13px">Saisir un avis quand même ›</span>'; }
  return '<div class="card ev ftc' + (!on && !avis ? ' off' : '') + '" data-a="ftAvis" data-ym="' + ym + '" role="button"><div class="dc"><small>avis</small><b style="font-size:15px">FT</b></div><div class="vb" style="background:var(--vio)"></div><div style="min-width:0"><div class="tt"><span>France Travail</span>' + (r ? '<span class="n">' + r + ' <small style="font:500 12px var(--txt);color:var(--t2)">après impôt</small></span>' : '') + '</div><div class="ds">' + ds + '</div><div class="chips" style="gap:6px">' + ch + '</div></div></div>';
}
function evH(a) {
  const ar = isArret(a), s = D(a.start), plan = isPlanned(a), list = dayList(a);
  const hi = U.agHi && U.agHi.includes(a.id);
  let title = a.type === 'emploi' ? (a.emp || 'Employeur ?') : ar ? typeNom(a) : TYPES[a.type] + (a.emp ? ' · ' + a.emp : '');
  const parts = [];
  if (a.type === 'emploi') {
    parts.push(plural(list.length, 'jour'));
    parts.push(fH(heuresCumul(a)) + ' h');
    if (list.length > 1) parts.push(datesPhrase(list, ymOf(a.start)));
  } else if (ar) parts.push(arretPh(a), nJ(arretFin(a) - s + 1));
  else {
    parts.push(datesPhrase([s, D(a.end || a.start)].filter((v, i, x) => x.indexOf(v) === i).length === 1 ? [s] : rangeList(s, D(a.end || a.start)), ymOf(a.start)));
    if (a.type === 'formation' && num(a.heures)) parts.push(fH(num(a.heures)) + ' h');
  }
  const hors = isAE(a) && num(a.brut) > 0 && aeYm(a) !== ymOf(a.start); // facture comptée un autre mois : montant en gris italique
  const chips = ar ? arretChips(a) : [];
  if (a.type === 'emploi') {
    const N = nets(a), paye = payeNote(a) || payeJusqua(payPer(a)); // V22.46 (#18)
    if (a.cat === 'rg') chips.push('<span class="pill">régime général</span>');
    if (N.ae) ; else if (N.zero) chips.push('<span class="pill">net sur un autre bulletin</span>');
    else if (N.brut) chips.push(!plan && paye ? '<span class="pill ok">net payé ' + (N.estPaye && (N.est || !bulAvantPas(a)) ? '~' : '') + fE(N.netpaye) + ' ✓</span>' : '<span class="pill">net ' + (bulAvantPas(a) ? '' : 'avant impôt ') + (N.est ? '~' : '') + fE(N.netai) + '</span>'); // #166 payé : une seule pastille verte ; V22.43 avec le net vraiment payé (après impôt)
    { const ii = impInfo(a); if (ii) chips.push('<span class="pill ' + (ii.prel ? 'ok' : 'red') + '">impôt ' + (ii.prel ? 'prélevé' : 'non prélevé') + ' · ' + fE(ii.amt, 2) + '</span>'); } // #153
    if (!plan) {
      for (const al of alerts(a).filter(x => !x.startsWith('AEM'))) chips.push('<span class="pill ' + (/impayée?$/.test(al) ? 'red' : 'amb') + '">' + al + '</span>');
      if (paye && !(N.brut && !N.ae && !N.zero)) chips.push('<span class="pill ok">payé ✓</span>');
    }
    if (hors) chips.push('<span class="pill fac">comptée en ' + monthName(aeYm(a)) + (aeYm(a).slice(0, 4) !== a.start.slice(0, 4) ? ' ' + aeYm(a).slice(0, 4) : '') + '</span>'); // hors du total de ce mois-ci
  }
  const arm = U.delArm === a.id;
  return '<div class="card ev' + (plan ? ' plan' : '') + (isAE(a) ? ' fac' + (hors ? ' off' : '') : ar ? ' arr' : '') + (hi ? ' hi' : '') + '" data-a="open" data-id="' + esc(a.id) + '" data-de="' + (groupRuns(list)[0] || [0, D(a.end || a.start)])[1] + '">' + (() => { const r0 = groupRuns(list)[0]; return dcolH(r0[0], r0[1]); })() + '<div class="vb"></div><div style="min-width:0"><div class="tt"><span>' + gcPt(a) + esc(title) + (a.type === 'emploi' && has(a.prod) ? '<span class="prd"> · ' + esc(a.prod) + '</span>' : '') + '</span>' + (brutOf(a) ? '<span class="n' + (hors ? ' hors' : '') + '">' + (bulManquant(a) ? '~' : '') + fC(brutOf(a)) + ' <small style="font:500 12px var(--txt);color:var(--t2)">' + (isAE(a) ? 'facturé' : 'brut') + '</small></span>' : '') + '</div><div class="ds">' + esc(parts.join(' · ')) + '</div><div class="chips" style="gap:6px">' + chips.join('') + '</div>' +
    '<div class="acts"><button data-a="dup" data-id="' + esc(a.id) + '" aria-label="Dupliquer">' + I.copy + 'Dupliquer</button><button data-a="del" data-id="' + esc(a.id) + '" class="del' + (arm ? ' conf' : '') + '" aria-label="Supprimer">' + I.trash + (arm ? 'Confirmer' : '') + '</button></div></div></div>';
}
const rangeList = (s, e) => { const o = []; for (let d = s; d <= e; d++) o.push(d); return o; };
function dcolH(s, e) {
  const one = d => '<small>' + JOURS[wd(d)] + '</small><b>' + (+DS(d).slice(8,10)) + '</b>';
  return '<div class="dc">' + one(s) + (e > s ? '<div style="color:var(--t3);font-size:13px;line-height:1;margin:3px 0">↓</div>' + one(e) : '') + '</div>';
}
// V24.75 facture payée ce mois-ci pour une mission commencée un autre mois : même montant et mêmes heures que dans le total du haut
function facH(it) {
  const a = it.a, pd = has(a.reglement);
  return '<div class="card ev fac' + (it.d > TODAY ? ' plan' : '') + '" data-a="open" data-id="' + esc(a.id) + '" data-de="' + it.d + '">' + dcolH(it.d, it.d) + '<div class="vb"></div><div style="min-width:0"><div class="tt"><span>' + gcPt(a) + esc(a.emp || 'Client ?') + '</span><span class="n">' + fC(num(a.brut)) + ' <small style="font:500 12px var(--txt);color:var(--t2)">facturé</small></span></div><div class="ds">Mission du ' + (+a.start.slice(8, 10)) + ' ' + mShort(ymOf(a.start)) + ' · ' + fH(heuresCumul(a)) + ' h</div><div class="chips" style="gap:6px"><span class="pill fac">' + (pd ? 'facture payée ce mois-ci' : 'facture comptée ce mois-ci') + '</span></div></div></div>';
}
function remH(it) {
  const a = it.a, r = it.run, ar = isArret(a);
  return '<div class="card ev rm' + (ar ? ' arr' : '') + (r[ar ? 1 : 0] >= TODAY ? ' plan' : '') + '" data-a="open" data-id="' + esc(a.id) + '" data-de="' + r[1] + '">' + dcolH(r[0], r[1]) + '<div class="vb"></div><div class="tt"><span>' + (ar ? typeNom(a) : gcPt(a) + esc(a.emp) + (has(a.prod) ? ' · ' + esc(a.prod) : '')) + '</span><span>' + (ar ? 'depuis le ' : 'contrat du ') + (+a.start.slice(8,10)) + ' ' + mShort(ymOf(a.start)) + ' ›</span></div></div>';
}
