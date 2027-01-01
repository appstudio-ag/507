'use strict'; // 507 · Interface : fenêtres (LAYERS, sheet), PAGES, renderPage, navigation, petits morceaux d'affichage (voir CARTE.md)
// ---------- couches (fenêtres) ----------
const LAYERS = [];
function openLayer(L) { toastOff(); L.el = document.createElement('div'); L.el.dataset.layer = LAYERS.length; $('#layers').appendChild(L.el); LAYERS.push(L); if (FXFROM) { L.fxFrom = FXFROM; FXFROM = null; } drawLayer(L); document.body.style.overflow = 'hidden'; if (L.fxFrom) fxSheetIn(L); else if (L.fen) fxFenIn(L); else if (L.kind === 'plus') fxPlusIn(L); pvSync(); bkSync(); return L; }
function closeLayer(L) { L = L || LAYERS[LAYERS.length-1]; const i = LAYERS.indexOf(L); if (i < 0) return; brClose(L); /* V22.46 saisie en cours gardée */ LAYERS.splice(i, 1); if (L.fxFrom && !RM()) fxSheetOut(L); else if (L.fen) fxFenOut(L); else if (L.kind === 'plus') fxPlusOut(L); else L.el.remove(); if (!LAYERS.length) { document.body.style.overflow = ''; if (SY_DEFER) { SY_DEFER = null; setTimeout(cloudSync, 300); } } renderAll(); pvSync(); bkSync(); if (L.onClose) { const f = L.onClose; L.onClose = null; f(); } }
// un redessin déclenché pendant un appui (blur → change) est reporté au relâchement, sinon le toucher serait perdu
let PDOWN = false;
document.addEventListener('pointerdown', () => { PDOWN = true; }, true);
const releasePtr = () => { if (!PDOWN) return; PDOWN = false; setTimeout(() => { for (const L of LAYERS) if (L.pending) { L.pending = false; drawLayer(L); } }, 0); };
document.addEventListener('pointerup', releasePtr, true);
document.addEventListener('pointercancel', releasePtr, true);
// V22.43 au doigt, le navigateur envoie mousedown (et le « change » du champ quitté) APRÈS pointerup : on attend aussi mouseup,
// sinon la fenêtre est redessinée sous le doigt et l'appui sur « Enregistrer » ou sur le champ suivant est perdu
document.addEventListener('mousedown', () => { PDOWN = true; }, true);
document.addEventListener('mouseup', releasePtr, true);
function drawLayer(L, force) {
  if ((PDOWN && !force && L.el && L.el.innerHTML) || L.drawing) { L.pending = true; if (L.drawing) queueMicrotask(() => { if (L.pending && !L.drawing && !PDOWN) drawLayer(L); }); return; }
  L.pending = false; L.drawing = true;
  try { drawLayer0(L); } finally { L.drawing = false; }
}
// #205 hauteur du commentaire ajustée au texte (2 lignes au moins)
function taFit(t) { t.style.height = 'auto'; const cs = getComputedStyle(t), lh = parseFloat(cs.lineHeight) || 20, pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth); t.style.height = Math.max(t.scrollHeight + parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth), 2 * lh + pad) + 'px'; }
document.addEventListener('input', e => { if (e.target.matches && e.target.matches('textarea.ta-auto')) taFit(e.target); });
function drawLayer0(L) {
  const bd = L.el.querySelector('.bd'); const st = bd ? bd.scrollTop : 0;
  const ae = document.activeElement, fk = ae && L.el.contains(ae) ? ae.dataset.f : null, ss = fk && ae.selectionStart != null ? [ae.selectionStart, ae.selectionEnd] : null;
  L.el.innerHTML = qInject(L.html()); // #171 « ? » d'aide sur les champs
  firstInject(L);
  L.el.querySelectorAll('textarea.ta-auto').forEach(taFit);
  fxRun();
  const bd2 = L.el.querySelector('.bd'); if (bd2) bd2.scrollTop = st;
  if (fk) { const n = L.el.querySelector('[data-f="' + CSS.escape(fk) + '"]'); if (n) { n.focus({preventScroll:true}); if (ss) try { n.setSelectionRange(ss[0], ss[1]); } catch (e) {} } }
  if (L.after) L.after();
  if (PV && PV.L === L) { pvPose(); pvMark(); }
  bkSync(); // liste des heures ouverte ou fermée
  if (L.kind === 'fiche') brNote(L);
}
function sheet({title, sub='', body, foot='', back=false, cls='', croix=true}) {
  return '<div class="sheet ' + cls + '"><div class="hd">' + (croix ? '<button class="ib" data-a="close" aria-label="' + (back ? 'Retour' : 'Fermer') + '">' + (back ? I.left : I.x) + '</button>' : '') + '<div class="sp"><h2>' + title + '</h2>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div>' + (typeof headExtra === 'string' ? '' : '') + '</div>' +
    '<div class="bd"><div class="in">' + body + '</div></div>' + (foot ? '<div class="ft"><div class="in">' + foot + '</div></div>' : '') + '</div>';
}
function renderAll() { renderPage(); for (const L of LAYERS) drawLayer(L); if (typeof gateCheck === 'function') gateCheck(); fxRun(); }

// V24.19 redessin venu de l'arrière-plan (synchro, nouveau jour…) : il attend la fin de la saisie dans la page, sinon le champ est recréé et perd le curseur
let FOND = false;
const enSaisie = () => { const a = document.activeElement; return !!a && $('#page').contains(a) && (a.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]),select,textarea') || !!a.closest('.tile.big')); };
function fondRender() { if (enSaisie()) FOND = true; else { FOND = false; renderAll(); } }
const fondSuite = () => { if (FOND) setTimeout(() => { if (FOND && !PDOWN) fondRender(); }, 500); }; // 0,5 s : l'appui en cours (« Valider ») passe avant
for (const t of ['focusout', 'pointerup', 'pointercancel', 'mouseup']) document.addEventListener(t, fondSuite, true);

// ---------- navigation ----------
const PAGES = {};
// changement de page : la nouvelle page remplace l'ancienne tout de suite (remontée comprise, dans la même image), puis un fondu très court
const go = (p, extra) => go0(p, extra);
let AGMV = 0; // dernier défilement animé de l'Agenda
function go0(p, extra) { if (p === 'agenda' && !(extra && extra.agYm)) U.agYm = null; /* #6 retour sur l'Agenda : mois en cours */ if (p !== U.page) fxAfter(fxPageIn); if (!(extra && extra.agHi)) U.agHi = null; U.agHiDone = false; U.agSeen = null; if (p !== 'agenda') agStatPrev = null; U.mpick = null; U.page = p; Object.assign(U, extra || {}); while (LAYERS.length) { const L = LAYERS[LAYERS.length - 1]; brClose(L); LAYERS.pop(); L.el.remove(); } pvSync(); document.body.style.overflow = ''; renderPage(); window.scrollTo(0, 0); if (p !== 'agenda' && Date.now() - AGMV < 1500) for (const t of [30, 90, 180]) setTimeout(() => { if (U.page === p) window.scrollTo(0, 0); }, t); /* V22.46 (#25) l'Agenda défilait encore : son élan finissait sur la page suivante */ }
function renderNav() {
  const N = $('#nav'); if (N.querySelector('.plus')) return N.querySelectorAll('[data-p]').forEach(b => b.classList.toggle('on', b.dataset.p === U.page)); // V24.74 mêmes boutons gardés : le signe du « + » peut tourner aussi à la fermeture
  const it = (p, ic, l) => '<button data-a="go" data-p="' + p + '" class="' + (U.page === p ? 'on' : '') + '">' + ic + '<span>' + l + '</span></button>';
  N.innerHTML = '<div class="pclogo" aria-hidden="true">507</div><div class="in">' + it('home', I.home, 'Accueil') + it('agenda', I.cal, 'Agenda') + '<button class="plus" data-a="new" aria-label="Ajouter un contrat ou importer un document">' + I.plus + '<span class="pcl">Ajouter</span></button>' + it('revenus', I.bars, 'Finances') + it('droits', I.folder, 'Admin') + '</div>';
}
function renderPage() { renderNav(); $('#page').dataset.p = U.page; document.body.dataset.p = U.page; const am = aideM(); $('#page').innerHTML = (PAGES[U.page] || PAGES.home)() + avertH(); aideKeep(am); beltsInit(); afterPage();  fxRun(); bkSync(); }
function afterPage() {
  setTimeout(pcArrows, 0);
  if (U.page === 'home') { firstTile(); fitCarousel(); bindSwipe('#mc', d => monthGo('home', d)); bindSwipe('#payc', d => monthGo('pay', d)); }
  if (U.page === 'agenda') {
    bindSwipe('#agw', d => monthGo('ag', d));
    bindSwipe('.agtop', d => monthGo('ag', d), '#agw'); // V21 glisser sur l'en-tête fixe : seul le contenu dessous part, l'en-tête reste en place
    if (U.agHi && !U.agHiDone) { U.agHiDone = true; U.agSeen = U.agYm || CURYM; setTimeout(() => { const e = document.querySelector('.ev.hi'); if (e) { AGMV = Date.now(); e.scrollIntoView({behavior:'smooth', block:'center'}); } }, 250); }
    else agScroll();
    agStatAnim();
  }
  if (U.page === 'revenus' && S.p.revTab === 'imp') { bindSwipe('#impw', d => monthGo('imp', d)); bindSwipe('#imph', d => monthGo('imp', d), '#impw'); } // #165 ; V22.47 aussi depuis la ligne du mois
  if (U.page === 'revenus' && S.p.revTab !== 'imp') revCarInit();
  if (U.page === 'droits') { bindSwipe('#dw', d => droitsGo(d)); slideSeg(); }
}

// affichage / masquage animé des tuiles virement (#84)
const calmMotion = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const paySet = v => { U.payOpen = v; try { localStorage.setItem('507-tuiles', v ? '1' : '0'); } catch (e) {} }; // V22.46 (#17) retenu pour la prochaine ouverture
// V23.48 : la page est d'abord redessinée dans son état final, puis tout glisse de l'ancienne place à la nouvelle. Seuls transform et opacity
// bougent (aucune mise en page pendant l'animation) : les tuiles sont une copie dans un tiroir qui sort de sous le bouton ou y rentre.
let PAYFX = null; // termine tout de suite l'animation en cours
// V24.44 carte du mois : « Détail » / « Réduire ». Rien n'est redessiné : une classe change, et seuls transform, opacity et clip-path bougent
function mcToggle() {
  const c = document.getElementById('mc'); if (!c || c._anim) return;
  const open = U.mcOpen = !U.mcOpen, b = c.querySelector('.mcb'); b.innerHTML = mcBtnH(); b.setAttribute('aria-expanded', open);
  const els = [...c.querySelectorAll('.mcf,.pbelt'), ...[...c.parentNode.children].filter(e => e !== c && c.compareDocumentPosition(e) & 4)], pos = () => els.map(e => e.getBoundingClientRect().top), h = () => c.offsetHeight;
  c.classList.remove('op'); const F = pos(), hf = h(); c.classList.add('op'); const O = pos(), d = h() - hf;
  const fin = () => { c._anim = false; c.classList.toggle('op', !!U.mcOpen); };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !c.animate) return fin();
  c._anim = true; const op = {duration: 240, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both', direction: open ? 'normal' : 'reverse'}, A = [];
  els.forEach((e, i) => { const y = F[i] - O[i]; if (y) A.push(e.animate([{transform: 'translateY(' + y + 'px)'}, {transform: 'none'}], op)); });
  c.querySelectorAll('.mcd').forEach(e => A.push(e.animate([{opacity: 0}, {opacity: 1}], op)));
  const g = c.animate([{clipPath: 'inset(0 0 ' + d + 'px 0 round 16px)'}, {clipPath: 'inset(0 0 0 0 round 16px)'}], op); A.push(g);
  g.onfinish = g.oncancel = () => { g.onfinish = g.oncancel = null; fin(); A.forEach(a => a.cancel()); };
}
function payToggle() {
  if (PAYFX) PAYFX();
  const pg = $('#page'), pos = () => {
    const c = pg.querySelector('#payc'); if (!c) return null;
    const r = c.getBoundingClientRect(), y = q => { const e = c.querySelector(q); return e ? e.getBoundingClientRect().top - r.top : 0; };
    return {c, r, h: r.height, btn: y('.paygo'), belt: y('.pbelt'), t: c.querySelector('.tiles'), ty: y('.tiles'), k: [...pg.children].map(e => e.getBoundingClientRect())};
  };
  const open = !U.payOpen, A = pos(); paySet(open); renderPage();
  pcArrows(); const B = pos(); // les flèches de la version PC changent les hauteurs
  if (!A || !B || calmMotion() || !Element.prototype.animate) return;
  const O = open ? B : A, C = open ? A : B, d = O.h - C.h, c = B.c, btn = c.querySelector('.paygo'); // O : ouvert, C : fermé
  if (!O.t || !btn || d <= 0 || Math.abs(A.r.left - B.r.left) > 1) return;
  const opt = {duration: Math.min(380, 260 + d / 8), easing: 'cubic-bezier(.3,.1,.2,1)', fill: 'both'}, an = [], add = [];
  const mv = (e, y) => { if (e && Math.abs(y) > .5) an.push(e.animate([{transform: 'translateY(' + y + 'px)'}, {transform: 'none'}], opt)); };
  const div = (up, css) => { const e = document.createElement('div'); e.style.cssText = 'position:absolute;pointer-events:none;' + css; e.setAttribute('aria-hidden', 'true'); up.appendChild(e); return e; };
  const top = O.btn + btn.offsetHeight, H = O.h - top, cs = getComputedStyle(c), fond = cs.backgroundColor, ombre = cs.boxShadow, bas = 'border-radius:0 0 16px 16px;';
  const cp = O.t.cloneNode(true);
  // tiroir : fond blanc, ombre du bas et copie des tuiles, coupé au ras du bouton
  const w = div(c, 'z-index:-1;overflow:hidden;left:-25px;right:-25px;top:' + (top - 1) + 'px;height:' + (H + 40) + 'px'), t = div(w, 'left:24px;right:24px;top:0;height:' + H + 'px');
  const om = div(t, 'inset:0;' + bas + 'box-shadow:' + ombre); div(t, 'inset:0;' + bas + 'background:' + fond);
  const v = div(t, 'left:17px;right:17px;top:' + (O.ty - top) + 'px'); cp.style.margin = '0'; v.appendChild(cp); add.push(w);
  if (open) { add.push(div(c, 'z-index:-2;left:-1px;right:-1px;top:-1px;height:' + A.h + 'px;border-radius:16px;background:' + fond + ';box-shadow:' + ombre)); c.style.background = 'none'; c.style.boxShadow = 'none'; B.t.style.visibility = 'hidden'; }
  c.style.isolation = 'isolate'; c.style.overflow = 'visible';
  const F = {transform: 'translateY(' + -d + 'px)'}, N = {transform: 'none'}, dir = f => open ? f : f.reverse();
  an.push(t.animate(dir([F, N]), opt), om.animate(dir([{opacity: 0}, {opacity: 1}]), opt), v.animate(dir([{opacity: 0}, {opacity: 1}]), {...opt, easing: 'linear'}));
  mv(btn, A.btn - B.btn); mv(c.querySelector('.pbelt'), A.belt - B.belt);
  const lg = c.querySelector('.pleg'); if (lg) an.push(lg.animate([{opacity: 0}, {opacity: 1}], opt));
  [...pg.children].forEach((e, i) => { const a = A.k[i], b = B.k[i]; if (a && b && Math.abs(a.left - b.left) < 1 && (Math.min(a.top, b.top) < innerHeight && Math.max(a.bottom, b.bottom) > 0)) mv(e, a.top - b.top); });
  const fin = PAYFX = () => { if (PAYFX === fin) PAYFX = null; add.forEach(e => e.remove()); an.forEach(a => a.cancel()); c.style.isolation = c.style.overflow = c.style.background = c.style.boxShadow = ''; if (open) B.t.style.visibility = ''; };
  an[0].onfinish = fin;
}

// barre d'heures 507 h commune à l'accueil et à Droits (#80)
// V25.6 heures comparées à un seuil : tant qu'il n'est pas atteint, jamais « 507 h » ni « il manque 0 h » (506,5 h s'arrondissait à 507)
const h507 = (v, but = 507) => fN(v < but ? Math.min(but - 1, Math.round(v)) : v), hMq = (v, but = 507) => fN(v < but ? Math.max(1, Math.round(but - v)) : 0);
function hPill(ex) { const tot = ex.done + ex.plan; return ex.done >= 507 ? '<span class="pill ok">atteint ✓</span>' : tot >= 507 ? '<span class="pill pale">atteint si prévu</span>' : '<span class="pill amb">il manque ' + hMq(tot) + ' h</span>'; }
function hBarH(ex) {
  const tot = ex.done + ex.plan, sc = Math.max(507, tot) || 507, p = v => (v / sc * 100) + '%';
  let o = '<div class="hbar"><div class="hb"><b style="width:' + p(ex.done) + ';background:var(--ink)"></b><b style="width:' + p(ex.plan) + ';background:var(--pale)"></b></div><i class="hm" style="left:' + p(507) + '"></i></div>';
  o += '<div class="hsc"><span>0</span>' + (sc > 507 ? '<span class="h5" style="left:' + p(507) + '">507</span>' : '') + '<span class="sp"></span><span' + (sc > 507 ? '' : ' class="h5x"') + '>' + fN(sc) + '</span></div>';
  o += '<div class="hlg"><span><i style="background:var(--ink)"></i>' + h507(ex.done) + ' h effectuées</span>' + (ex.plan ? '<span><i style="background:var(--pale)"></i>' + fN(ex.plan) + ' h prévues</span>' : '') + '</div>';
  return o;
}

// ---------- utilitaires d'affichage ----------
const capF = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const longDate = n => { const d = new Date(n * DAY); return capF(['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'][d.getUTCDay()]) + ' ' + jour1(d.getUTCDate()) + ' ' + MOIS[d.getUTCMonth()]; };
const shortDay = n => JOURS[wd(n)] + ' ' + (+DS(n).slice(8,10));
const plural = (n, s, p) => n + ' ' + (Math.abs(n) >= 2 ? (p || s + 's') : s);
const mShort = ym => MOISC[+ym.slice(5,7)-1];
const segH = (key, opts, val, attr='data-a="seg"') => '<div class="seg">' + opts.map(([v, l]) => '<button ' + attr + ' data-k="' + key + '" data-v="' + v + '" class="' + (String(val) === String(v) ? 'on' : '') + '">' + l + '</button>').join('') + '</div>';
