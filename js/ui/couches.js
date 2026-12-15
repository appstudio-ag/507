'use strict'; // 507 · Interface : fenêtres (LAYERS, sheet), PAGES, renderPage, navigation, petits morceaux d'affichage (voir CARTE.md)
// ---------- couches (fenêtres) ----------
const LAYERS = [];
function openLayer(L) { L.el = document.createElement('div'); L.el.dataset.layer = LAYERS.length; $('#layers').appendChild(L.el); LAYERS.push(L); if (FXFROM) { L.fxFrom = FXFROM; FXFROM = null; } drawLayer(L); document.body.style.overflow = 'hidden'; if (L.fxFrom) fxSheetIn(L); pvSync(); return L; }
function closeLayer(L) { L = L || LAYERS[LAYERS.length-1]; const i = LAYERS.indexOf(L); if (i < 0) return; LAYERS.splice(i, 1); if (L.fxFrom && !RM()) fxSheetOut(L); else L.el.remove(); if (!LAYERS.length) { document.body.style.overflow = ''; if (SY_DEFER) { SY_DEFER = null; setTimeout(cloudSync, 300); } } renderAll(); pvSync(); if (L.onClose) { const f = L.onClose; L.onClose = null; f(); } }
// un redessin déclenché pendant un appui (blur → change) est reporté au relâchement, sinon le toucher serait perdu
let PDOWN = false;
document.addEventListener('pointerdown', () => { PDOWN = true; }, true);
const releasePtr = () => { if (!PDOWN) return; PDOWN = false; setTimeout(() => { for (const L of LAYERS) if (L.pending) { L.pending = false; drawLayer(L); } }, 0); };
document.addEventListener('pointerup', releasePtr, true);
document.addEventListener('pointercancel', releasePtr, true);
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
  if (PV && PV.L === L) pvMark();
}
function sheet({title, sub='', body, foot='', back=false, cls=''}) {
  return '<div class="sheet ' + cls + '"><div class="hd"><button class="ib" data-a="close" aria-label="' + (back ? 'Retour' : 'Fermer') + '">' + (back ? I.left : I.x) + '</button><div class="sp"><h2>' + title + '</h2>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div>' + (typeof headExtra === 'string' ? '' : '') + '</div>' +
    '<div class="bd"><div class="in">' + body + '</div></div>' + (foot ? '<div class="ft"><div class="in">' + foot + '</div></div>' : '') + '</div>';
}
function renderAll() { renderPage(); for (const L of LAYERS) drawLayer(L); if (typeof gateCheck === 'function') gateCheck(); fxRun(); }

// ---------- navigation ----------
const PAGES = {};
// changement de page : la nouvelle page remplace l'ancienne tout de suite (remontée comprise, dans la même image), puis un fondu très court
const go = (p, extra) => go0(p, extra);
function go0(p, extra) { if (p === 'agenda' && !(extra && extra.agYm)) U.agYm = null; /* #6 retour sur l'Agenda : mois en cours */ if (p !== U.page) fxAfter(fxPageIn); if (!(extra && extra.agHi)) U.agHi = null; U.agHiDone = false; U.agSeen = null; if (p !== 'agenda') agStatPrev = null; U.mpick = null; U.page = p; Object.assign(U, extra || {}); while (LAYERS.length) { const L = LAYERS.pop(); L.el.remove(); } pvSync(); document.body.style.overflow = ''; renderPage(); window.scrollTo(0, 0); }
function renderNav() {
  const it = (p, ic, l) => '<button data-a="go" data-p="' + p + '" class="' + (U.page === p ? 'on' : '') + '">' + ic + '<span>' + l + '</span></button>';
  $('#nav').innerHTML = '<div class="pclogo" aria-hidden="true">507</div><div class="in">' + it('home', I.home, 'Accueil') + it('agenda', I.cal, 'Agenda') + '<button class="plus" data-a="new" aria-label="Nouvelle activité">' + I.plus + '<span class="pcl">Nouveau contrat</span></button>' + it('revenus', I.bars, 'Revenus') + it('droits', I.folder, 'Admin') + '</div>';
}
function renderPage() { renderNav(); $('#page').dataset.p = U.page; document.body.dataset.p = U.page; $('#page').innerHTML = (PAGES[U.page] || PAGES.home)() + avertH(); beltsInit(); afterPage();  fxRun(); }
function afterPage() {
  setTimeout(pcArrows, 0);
  if (U.page === 'home') { firstTile(); fitCarousel(); bindSwipe('#mc', d => monthGo('home', d)); bindSwipe('#payc', d => monthGo('pay', d)); }
  if (U.page === 'agenda') {
    bindSwipe('#agw', d => monthGo('ag', d));
    bindSwipe('.agtop', d => monthGo('ag', d), '#agw'); // V21 glisser sur l'en-tête fixe : seul le contenu dessous part, l'en-tête reste en place
    if (U.agHi && !U.agHiDone) { U.agHiDone = true; U.agSeen = U.agYm || CURYM; setTimeout(() => { const e = document.querySelector('.ev.hi'); if (e) e.scrollIntoView({behavior:'smooth', block:'center'}); }, 250); }
    else agScroll();
    agStatAnim();
  }
  if (U.page === 'revenus' && S.p.revTab === 'imp') bindSwipe('#impw', d => monthGo('imp', d)); // #165
  if (U.page === 'revenus' && S.p.revTab !== 'imp') revCarInit();
  if (U.page === 'droits') { bindSwipe('#dw', d => droitsGo(d)); slideSeg(); }
}

// affichage / masquage animé des tuiles virement (#84)
const calmMotion = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
function payToggle() {
  const g = document.querySelector('#payc .tiles');
  if (calmMotion() || !document.querySelector('#payc') || !Element.prototype.animate) { U.payOpen = !U.payOpen; return renderPage(); }
  if (!U.payOpen) {
    U.payOpen = true; renderPage();
    const t = document.querySelector('#payc .tiles'); if (!t) return;
    const h = t.offsetHeight;
    t.animate([{height: '0px', marginTop: '0px', opacity: 0}, {height: h + 'px', marginTop: '10px', opacity: 1}], {duration: 260, easing: 'cubic-bezier(.2,.7,.2,1)'});
    [...t.children].forEach((c, i) => c.animate([{opacity: 0, transform: 'translateY(-8px) scale(.97)'}, {opacity: 1, transform: 'none'}], {duration: 220, delay: 40 + i * 35, easing: 'ease-out', fill: 'backwards'}));
    return;
  }
  if (!g || U.payAnim) { U.payOpen = false; return renderPage(); }
  U.payAnim = true;
  const h = g.offsetHeight, n = g.children.length;
  [...g.children].forEach((c, i) => c.animate([{opacity: 1, transform: 'none'}, {opacity: 0, transform: 'translateY(-6px) scale(.97)'}], {duration: 160, delay: (n - 1 - i) * 25, easing: 'ease-in', fill: 'forwards'}));
  const a = g.animate([{height: h + 'px', marginTop: '10px', opacity: 1}, {height: '0px', marginTop: '0px', opacity: 0}], {duration: 240, delay: 60, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards'});
  a.onfinish = () => { U.payAnim = false; U.payOpen = false; renderPage(); };
}

// barre d'heures 507 h commune à l'accueil et à Droits (#80)
function hPill(ex) { const tot = ex.done + ex.plan; return ex.done >= 507 ? '<span class="pill ok">atteint ✓</span>' : tot >= 507 ? '<span class="pill pale">atteint si prévu</span>' : '<span class="pill amb">il manque ' + fN(507 - tot) + ' h</span>'; }
function hBarH(ex) {
  const tot = ex.done + ex.plan, sc = Math.max(507, tot) || 507, p = v => (v / sc * 100) + '%';
  let o = '<div class="hbar"><div class="hb"><b style="width:' + p(ex.done) + ';background:var(--ink)"></b><b style="width:' + p(ex.plan) + ';background:var(--pale)"></b></div><i class="hm" style="left:' + p(507) + '"></i></div>';
  o += '<div class="hsc"><span>0</span>' + (sc > 507 ? '<span class="h5" style="left:' + p(507) + '">507</span>' : '') + '<span class="sp"></span><span' + (sc > 507 ? '' : ' class="h5x"') + '>' + fN(sc) + '</span></div>';
  o += '<div class="hlg"><span><i style="background:var(--ink)"></i>' + fN(ex.done) + ' h effectuées</span>' + (ex.plan ? '<span><i style="background:var(--pale)"></i>' + fN(ex.plan) + ' h prévues</span>' : '') + '</div>';
  return o;
}

// ---------- utilitaires d'affichage ----------
const capF = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const longDate = n => { const d = new Date(n * DAY); return capF(['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'][d.getUTCDay()]) + ' ' + d.getUTCDate() + ' ' + MOIS[d.getUTCMonth()]; };
const shortDay = n => JOURS[wd(n)] + ' ' + (+DS(n).slice(8,10));
const plural = (n, s, p) => n + ' ' + (Math.abs(n) >= 2 ? (p || s + 's') : s);
const mShort = ym => MOISC[+ym.slice(5,7)-1];
const segH = (key, opts, val, attr='data-a="seg"') => '<div class="seg">' + opts.map(([v, l]) => '<button ' + attr + ' data-k="' + key + '" data-v="' + v + '" class="' + (String(val) === String(v) ? 'on' : '') + '">' + l + '</button>').join('') + '</div>';
