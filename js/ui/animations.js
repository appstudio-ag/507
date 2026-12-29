'use strict'; // 507 · Interface : animations (#196) (voir CARTE.md)
// ---------- #196 animations ----------
const RM = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
let FXQ = [], FXFROM = null;
const fxAfter = f => { FXQ.push(f); };
function fxRun() { if (!FXQ.length) return; const q = FXQ; FXQ = []; requestAnimationFrame(() => q.forEach(f => { try { f(); } catch (e) { console.warn(e); } })); }
const EASE_OUT = 'cubic-bezier(.2,.8,.2,1)';
const plusPt = () => { const b = document.querySelector('#nav [data-a="new"]'); if (!b) return {x: innerWidth / 2, y: innerHeight - 40}; const r = b.getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2}; };
// 1 · le + s'enfonce puis grandit en fiche
function fxPlusOpen(btn) {
  const M = LAYERS.find(L => L.kind === 'plus'); if (M) { if (btn && !RM()) btn.animate([{transform: 'scale(1)'}, {transform: 'scale(.88)'}, {transform: 'scale(1)'}], {duration: 180, easing: 'ease-out'}); return closeLayer(M); } // V24.72 menu ouvert : la croix le referme
  if (btn && btn.closest('#nav')) { if (!RM()) btn.animate([{transform: 'scale(1)'}, {transform: 'scale(.82)'}, {transform: 'scale(1)'}], {duration: 150, easing: 'ease-out'}); return openPlus(); }
  if (RM() || !btn) return openFiche(null); // « Ajouter une activité » (Agenda) : la fiche directement
  FXFROM = plusPt();
  setTimeout(() => openFiche(null), 70);
}
// V24.72 menu du « + » : il sort du bouton et y retourne (V24.73 : fermeture animée)
function fxPlusDe(L) { // position du « + » vue du cadre
  const t = L.el.querySelector('.plb'), r = t.getBoundingClientRect(), k = ZK(t), {x, y} = plusPt();
  return {t, de: 'translate(' + (x - r.left - r.width / 2) * k + 'px,' + (y - r.top - r.height / 2) * k + 'px) scale(.08)'};
}
function fxPlusIn(L) {
  if (RM()) return;
  L.el.querySelector('.plf').animate([{opacity: 0}, {opacity: 1}], {duration: 200, easing: 'ease-out'});
  const {t, de} = fxPlusDe(L);
  t.animate([{transform: de, opacity: 0}, {opacity: 1, offset: .35}, {transform: 'translate(0,-5px) scale(1.02)', offset: .75}, {transform: 'none', opacity: 1}], {duration: 330, easing: EASE_OUT});
  [...t.children].forEach((b, i) => b.animate([{opacity: 0, transform: 'translateY(14px)'}, {opacity: 1, transform: 'none'}], {duration: 230, delay: 110 + i * 60, easing: EASE_OUT, fill: 'backwards'}));
}
function fxPlusOut(L) {
  const el = L.el; if (RM() || !el.querySelector('.plb')) return el.remove();
  el.inert = true; el.style.pointerEvents = 'none'; delete el.dataset.layer; el.querySelector('.plm').classList.add('fini'); // la croix redevient « + » tout de suite
  if (!L.vers) el.querySelector('.plf').animate([{opacity: 1}, {opacity: 0}], {duration: 200, easing: 'ease-in', fill: 'forwards'});
  if (L.vers) { el.querySelector('.plb').animate([{opacity: 1}, {opacity: 0}], {duration: 80, delay: 110, fill: 'forwards'}); return void setTimeout(() => el.remove(), 700); } // le menu devient la fenêtre : son voile reste seul jusqu'au bout, puis fxFenIn l'échange contre celui de la fenêtre
  const {t, de} = fxPlusDe(L);
  t.animate([{transform: 'none', opacity: 1}, {opacity: 1, offset: .55}, {transform: de, opacity: 0}], {duration: 200, easing: 'cubic-bezier(.5,0,.75,.2)', fill: 'forwards'});
  setTimeout(() => el.remove(), 250);
}
function fxSheetIn(L) {
  const el = L.el, sh = el.querySelector('.sheet'); if (!sh) return;
  const {x, y} = L.fxFrom;
  Object.assign(el.style, {position: 'fixed', inset: '0', zIndex: '19', backgroundColor: 'rgba(35,70,217,.16)'});
  el.animate([{backgroundColor: 'rgba(35,70,217,0)'}, {backgroundColor: 'rgba(35,70,217,.16)'}], {duration: 70, easing: 'linear'});
  { const r = sh.getBoundingClientRect(), k = ZK(sh); sh.style.transformOrigin = (x - r.left) * k + 'px ' + (y - r.top) * k + 'px'; }
  sh.animate([{transform: 'scale(.06)', borderRadius: '60px', backgroundColor: 'var(--accf)'}, {backgroundColor: 'var(--bg)', offset: .45}, {transform: 'scale(1.025)', borderRadius: '18px', offset: .72}, {transform: 'scale(.995)', borderRadius: '0', offset: .88}, {transform: 'scale(1)', borderRadius: '0', backgroundColor: 'var(--bg)'}], {duration: 320, easing: 'cubic-bezier(.3,.7,.4,1)'});
  const parts = [sh.querySelector('.hd'), ...sh.querySelectorAll('.bd .in > *'), sh.querySelector('.ft')].filter(Boolean).slice(0, 10);
  parts.forEach((p, i) => p.animate([{opacity: 0, transform: 'translateY(14px)'}, {opacity: 1, transform: 'none'}], {duration: 200, delay: 130 + i * 30, easing: EASE_OUT, fill: 'backwards'}));
}
function fxSheetOut(L) {
  const el = L.el, sh = el.querySelector('.sheet'); if (!sh) return el.remove();
  el.style.pointerEvents = 'none';
  const {x, y} = plusPt();
  { const r = sh.getBoundingClientRect(), k = ZK(sh); sh.style.transformOrigin = (x - r.left) * k + 'px ' + (y - r.top) * k + 'px'; }
  [...sh.querySelectorAll('.hd, .bd .in > *, .ft')].slice(0, 10).forEach(p => p.animate([{opacity: 1}, {opacity: 0}], {duration: 120, fill: 'forwards'}));
  const a = sh.animate([{transform: 'scale(1)', borderRadius: '0', backgroundColor: 'var(--bg)'}, {backgroundColor: 'var(--bg)', offset: .55}, {transform: 'scale(.06)', borderRadius: '60px', backgroundColor: 'var(--accf)'}], {duration: 250, delay: 30, easing: 'cubic-bezier(.5,0,.75,.2)', fill: 'forwards'});
  a.onfinish = () => { sh.style.visibility = 'hidden'; const b = el.animate([{backgroundColor: 'rgba(35,70,217,.16)'}, {backgroundColor: 'rgba(35,70,217,0)'}], {duration: 120, fill: 'forwards'}); b.onfinish = () => el.remove(); };
  const pb = document.querySelector('#nav [data-a="new"]'); if (pb) setTimeout(() => pb.animate([{transform: 'scale(1)'}, {transform: 'scale(1.12)'}, {transform: 'scale(1)'}], {duration: 220, easing: 'ease-out'}), 270);
}
// V23.19 fenêtre pop-up (L.fen = sélecteur du bouton qui l'ouvre, dans la fenêtre du dessous) : elle sort de ce bouton (le crayon) et y retourne
const FEN_V = [{backgroundColor: 'rgba(21,32,43,0)'}, {backgroundColor: 'rgba(21,32,43,.35)'}];
const fenBtn = L => { const B = LAYERS.filter(x => x !== L).pop(), b = (B ? B.el : document).querySelector(L.fen); return b && (b.querySelector('.ic') || b); };
function fenOrigine(L, bx) { // centre du bouton, ramené dans l'écran s'il en est sorti
  const b = fenBtn(L), r = bx.getBoundingClientRect(), k = ZK(bx), c = b && b.getBoundingClientRect(), min = (v, m) => Math.max(20, Math.min(m - 20, v));
  const x = c ? min(c.left + c.width / 2, innerWidth) : r.left + r.width / 2, y = c ? min(c.top + c.height / 2, innerHeight) : r.top + r.height / 2;
  bx.style.transformOrigin = (x - r.left) * k + 'px ' + (y - r.top) * k + 'px';
}
function fxFenIn(L) {
  const sh = L.el.querySelector('.sheet.dlg'), bx = sh && sh.querySelector('.box'); if (!bx || RM()) return;
  if (L.de) { // V24.74 le cadre du menu grandit jusqu'à devenir la fenêtre, puis son contenu apparaît
    const r = bx.getBoundingClientRect(), k = ZK(bx), d = L.de; bx.style.transformOrigin = '0 0';
    sh.animate([FEN_V[0], FEN_V[0]], {duration: 280}).onfinish = () => { const m = document.querySelector('.plm.fini'); if (m) m.parentElement.remove(); }; // jamais deux voiles l'un sur l'autre : le fond garde la même couleur
    bx.animate([{transform: 'translate(' + (d.left - r.left) * k + 'px,' + (d.top - r.top) * k + 'px) scale(' + d.width / r.width + ',' + d.height / r.height + ')', borderRadius: '20px'}, {transform: 'none', borderRadius: '20px 20px 0 0'}], {duration: 280, easing: 'cubic-bezier(.3,.1,.2,1)'});
    bx.animate([{opacity: 0}, {opacity: 1}], {duration: 100, easing: 'ease-out'});
    return [...bx.querySelectorAll('.hd, .bd .in > *, .ft')].slice(0, 8).forEach((p, n) => p.animate([{opacity: 0, transform: 'translateY(8px)'}, {opacity: 1, transform: 'none'}], {duration: 200, delay: 90 + n * 35, easing: 'ease-out', fill: 'backwards'}));
  }
  fenOrigine(L, bx);
  sh.animate(FEN_V, {duration: 280, easing: 'ease-out'});
  bx.animate([{transform: 'scale(.05)', borderRadius: '60px', opacity: 0}, {opacity: 1, offset: .12}, {transform: 'none', borderRadius: '20px 20px 0 0', opacity: 1}], {duration: 360, easing: 'cubic-bezier(.3,.7,.2,1)'});
  [...bx.querySelectorAll('.hd, .bd .in > *, .ft')].slice(0, 8).forEach((p, n) => p.animate([{opacity: 0}, {opacity: 1}], {duration: 160, delay: 40 + n * 15, easing: 'ease-out', fill: 'backwards'}));
}
function fxFenOut(L) {
  const el = L.el, sh = el.querySelector('.sheet.dlg'), bx = sh && sh.querySelector('.box'); if (!bx || RM()) return el.remove();
  el.inert = true; el.style.pointerEvents = 'none'; delete el.dataset.layer; // déjà fermée pour l'appli : elle ne fait plus que rentrer dans son bouton
  requestAnimationFrame(() => { // la fenêtre du dessous vient d'être redessinée : le bouton est à sa place
    fenOrigine(L, bx);
    sh.animate([FEN_V[1], FEN_V[0]], {duration: 270, easing: 'ease-in', fill: 'forwards'});
    bx.animate([{transform: 'none', opacity: 1}, {opacity: 1, offset: .8}, {transform: 'scale(.05)', borderRadius: '60px', opacity: 0}], {duration: 270, easing: 'cubic-bezier(.5,0,.75,.2)', fill: 'forwards'}).onfinish = () => {
      el.remove(); const b = fenBtn(L); if (b) b.animate([{transform: 'scale(1)'}, {transform: 'scale(1.2)'}, {transform: 'scale(1)'}], {duration: 220, easing: 'ease-out'});
    };
  });
}
// 3 · le sélecteur de mois sort de sa pastille et y retourne
function fxPickParts() { const mp = document.querySelector('#page .mp'); const pill = U.mpick && document.querySelector('#page [data-a="mpick"][data-w="' + U.mpick + '"]'); return {mp, pill}; }
// zoom de la page (fitZoom) : les rectangles mesurés sont zoomés, les styles posés sont en px CSS
const ZK = el => { const w = el.getBoundingClientRect().width; return w ? (parseFloat(getComputedStyle(el).width) || w) / w : 1; };
function fxPickOrigin(mp, pill) { const a = mp.getBoundingClientRect(), b = pill.getBoundingClientRect(), k = ZK(mp); return (b.left + b.width / 2 - a.left) * k + 'px ' + (b.top + b.height / 2 - a.top) * k + 'px'; }
function fxPickOpen() {
  const {mp, pill} = fxPickParts(); if (!mp || !pill || RM()) return;
  mp.style.animation = 'none'; mp.style.transformOrigin = fxPickOrigin(mp, pill);
  mp.animate([{transform: 'scale(.12)', opacity: 0}, {transform: 'scale(1.03)', opacity: 1, offset: .7}, {transform: 'scale(1)', opacity: 1}], {duration: 340, easing: EASE_OUT});
}
function fxPickClose(cb) {
  const {mp, pill} = fxPickParts(); if (!mp || !pill || RM()) return cb();
  mp.style.pointerEvents = 'none'; mp.style.transformOrigin = fxPickOrigin(mp, pill);
  const a = mp.animate([{transform: 'scale(1)', opacity: 1}, {transform: 'scale(.12)', opacity: 0}], {duration: 220, easing: 'cubic-bezier(.5,0,.75,.2)', fill: 'forwards'});
  a.onfinish = cb;
}
// 4 · changement de page : fondu + léger glissé, rebond de l'icône active
function fxPageIn() {
  if (RM()) return;
  $('#page').animate([{opacity: .35}, {opacity: 1}], {duration: 120, easing: 'ease-out'});
  const ic = document.querySelector('#nav [data-p="' + U.page + '"] svg');
  if (ic) ic.animate([{transform: 'scale(1)'}, {transform: 'scale(1.14) translateY(-1px)'}, {transform: 'scale(1)'}], {duration: 220, easing: 'ease-in-out'});
}
// 7 · dépliage en douceur : hauteur, marge de l'en-tête, flèche et résumé suivent la même courbe, sans saut à la fin
const EASE_ACC = 'cubic-bezier(.4,0,.2,1)';
function fxToggle(root, sel, opening, apply, chev) {
  if (RM()) return apply();
  const spin = (c, from, to, d) => { if (c) c.animate([{transform: 'rotate(' + from + 'deg)'}, {transform: 'rotate(' + to + 'deg)'}], {duration: d, easing: EASE_ACC}); };
  const dur = h => Math.round(Math.min(420, Math.max(240, 190 + h * .35)));
  const hdrOf = el => { const h = el && el.previousElementSibling; return h && h.classList.contains('colh') ? h : null; };
  if (!opening) {
    const el = root.querySelector(sel); if (!el) return apply();
    const hd = hdrOf(el), mb = hd ? parseFloat(getComputedStyle(hd).marginBottom) || 0 : 0, h = el.offsetHeight, d = dur(h + mb);
    spin(chev(), 0, 180, d);
    el.style.overflow = 'hidden';
    if (mb) hd.animate([{marginBottom: mb + 'px'}, {marginBottom: '0px'}], {duration: d, easing: EASE_ACC, fill: 'forwards'});
    el.animate([{opacity: 1}, {opacity: 0, offset: .55}, {opacity: 0}], {duration: d, easing: 'linear', fill: 'forwards'});
    const a = el.animate([{height: h + 'px'}, {height: '0px'}], {duration: d, easing: EASE_ACC, fill: 'forwards'});
    a.onfinish = () => {
      apply();
      const nh = root.querySelector(sel.replace(/ > \.colb$/, '') + ' .colsum') || null; // résumé qui revient
      if (nh) nh.animate([{opacity: 0}, {opacity: 1}], {duration: 180, easing: 'ease-out'});
    };
    return;
  }
  // résumé de l'en-tête : il s'efface en fondu au lieu de disparaître d'un coup
  const el0 = root.querySelector(sel.replace(/ > \.colb$/, '') + ' .colsum'), ghost = el0 && el0.cloneNode(true), gr = el0 && el0.getBoundingClientRect();
  apply();
  const el = root.querySelector(sel); if (!el) return;
  const hd = hdrOf(el), mb = hd ? parseFloat(getComputedStyle(hd).marginBottom) || 0 : 0, h = el.offsetHeight, d = dur(h + mb);
  spin(chev(), 180, 0, d);
  if (ghost && hd) { const hr = hd.getBoundingClientRect(); hd.style.position = 'relative'; const k = ZK(hd); Object.assign(ghost.style, {position: 'absolute', left: (gr.left - hr.left) * k + 'px', top: (gr.top - hr.top) * k + 'px', pointerEvents: 'none', margin: 0}); hd.appendChild(ghost); ghost.animate([{opacity: 1}, {opacity: 0}], {duration: 160, easing: 'ease-out', fill: 'forwards'}).onfinish = () => ghost.remove(); }
  el.style.overflow = 'hidden';
  if (mb) hd.animate([{marginBottom: '0px'}, {marginBottom: mb + 'px'}], {duration: d, easing: EASE_ACC});
  el.animate([{opacity: 0, transform: 'translateY(-6px)'}, {opacity: 0, transform: 'translateY(-6px)', offset: .15}, {opacity: 1, transform: 'none'}], {duration: d, easing: EASE_ACC});
  const a = el.animate([{height: '0px'}, {height: h + 'px'}], {duration: d, easing: EASE_ACC});
  a.onfinish = () => { el.style.overflow = ''; };
}
// 8 · petit rebond des cases ; interrupteurs : seul le bouton glisse ; choix .seg : la pastille glisse (après re-rendu)
const FX_BOUNCE = '.tog, .chk, .pc, input[type=checkbox], input[type=radio]';
const fxFinder = box => {
  const keys = ['a', 'k', 'v', 'f', 'p', 'w', 'd', 'i', 'id'].filter(k => box.dataset[k] != null);
  const path = []; for (let n = box; n && n !== document.body && path.length < 30; n = n.parentElement) path.unshift([...n.parentElement.children].indexOf(n));
  return () => { if (keys.length) { const q = box.tagName.toLowerCase() + keys.map(k => '[data-' + k.replace(/[A-Z]/g, c => '-' + c.toLowerCase()) + '="' + CSS.escape(box.dataset[k]) + '"]').join(''); const m = document.querySelector(q); if (m) return m; } let n = document.body; for (const i of path) { n = n && n.children[i]; } return n; };
};
const fxLater = f => setTimeout(() => requestAnimationFrame(f), 0);
document.addEventListener('click', e => {
  if (RM() || !e.target.closest || e.target.closest('.qbtn')) return;
  const sw = e.target.closest('.swl');
  if (sw) { // #11 : le fond garde sa forme, seul le rond glisse
    const s0 = sw.querySelector('.sw'); if (!s0) return;
    const was = s0.classList.contains('on'), find = fxFinder(sw);
    return fxLater(() => { const m = find(), s = m && m.querySelector('.sw'); if (!s) return; const on = s.classList.contains('on'); if (on === was) return; const i = s.querySelector('i'); if (i) i.animate([{transform: 'translateX(' + (was ? 16 : 0) + 'px)'}, {transform: 'translateX(' + (on ? 16 : 0) + 'px)'}], {duration: 220, easing: EASE_OUT}); s.animate([{backgroundColor: was ? 'var(--accf)' : 'var(--swo)'}, {backgroundColor: on ? 'var(--accf)' : 'var(--swo)'}], {duration: 220, easing: 'ease-out'}); });
  }
  const sb = e.target.closest('.seg:not(.sego) button');
  if (sb) { // #12 : on note la position de l'ancien choix ; le glissement part juste après le re-rendu, avant l'affichage
    const g = sb.parentElement, o = g.querySelector('button.on'); if (!o || o === sb) return;
    const gr = g.getBoundingClientRect(), r0 = o.getBoundingClientRect();
    const F = SEG_FX = {find: fxFinder(g), x: r0.left - gr.left, w: r0.width, gw: gr.width};
    setTimeout(() => { if (SEG_FX === F) segSlide(); }, 0); // si le clic a été arrêté en route
    return;
  }
  const t = e.target.closest(FX_BOUNCE); if (!t) return;
  const box = t.closest('.chk') || t, find = fxFinder(box);
  fxLater(() => { const m = find(); if (!m) return; const tg = m.querySelector('.tck') || (m.matches('.chk') && m.querySelector('input')) || m; tg.animate([{transform: 'scale(1)'}, {transform: 'scale(1.14)'}, {transform: 'scale(.96)'}, {transform: 'scale(1)'}], {duration: 320, easing: 'ease-out'}); }); /* case à cocher : seule la case rebondit, pas le texte */
}, true);
let SEG_FX = null;
function segSlide() {
  const F = SEG_FX; SEG_FX = null; if (!F) return;
  const g = F.find(); if (!g || !g.classList.contains('seg')) return;
  const n = g.querySelector('button.on'); if (!n) return;
  const gr = g.getBoundingClientRect(), r1 = n.getBoundingClientRect();
  if (Math.abs(gr.width - F.gw) > 2) return;
  const k = gr.width ? parseFloat(getComputedStyle(g).width) / gr.width : 1; // zoom de la page (fitZoom) : rectangles mesurés zoomés → px CSS
  F.x *= k; F.w *= k;
  const x1 = (r1.left - gr.left) * k; const w1 = r1.width * k; if (Math.abs(x1 - F.x) < 1 && Math.abs(w1 - F.w) < 1) return;
  g.querySelectorAll('.segp').forEach(x => x.remove());
  const pl = document.createElement('i'); pl.className = 'segp';
  const cs = getComputedStyle(n), gb = parseFloat(getComputedStyle(g).borderLeftWidth) || 0, gt = parseFloat(getComputedStyle(g).borderTopWidth) || 0;
  Object.assign(pl.style, {top: ((r1.top - gr.top) * k - gt) + 'px', height: r1.height * k + 'px', left: (x1 - gb) + 'px', width: w1 + 'px', borderRadius: cs.borderRadius}); // même forme et même hauteur que le bouton : seules la position et la largeur changent
  g.classList.add('segs'); g.prepend(pl);
  // left / width (pas de transform ni de calque séparé) : la pastille est peinte comme le vrai bouton, rien ne change de rendu à la fin
  const a = pl.animate([{left: (F.x - gb) + 'px', width: F.w + 'px'}, {left: (x1 - gb) + 'px', width: w1 + 'px'}], {duration: 300, easing: 'cubic-bezier(.3,.7,.2,1)'});
  const end = () => { g.classList.remove('segs'); pl.remove(); }; a.onfinish = end; a.oncancel = end;
}
window.addEventListener('click', () => { if (SEG_FX) segSlide(); }); // après les actions de l'appli (re-rendu synchrone)
// 11 · contrat enregistré qui s'illumine, contrat supprimé qui se replie
function fxGlow(id) {
  if (RM()) return;
  const c = document.querySelector('#agw .ev[data-id="' + id + '"]'); if (!c) return;
  const r = c.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) c.scrollIntoView({block: 'center'});
  c.animate([{boxShadow: '0 0 0 0 rgba(35,70,217,0)', backgroundColor: 'var(--card)'}, {boxShadow: '0 0 0 4px rgba(35,70,217,.45), 0 0 22px rgba(35,70,217,.35)', backgroundColor: 'var(--acc-l)', offset: .3}, {boxShadow: '0 0 0 0 rgba(35,70,217,0)', backgroundColor: 'var(--card)'}], {duration: 1400, easing: 'ease-out'});
}
function fxCollapse(id, cb) {
  const cs = [...document.querySelectorAll('#agw .ev[data-id="' + id + '"]')];
  if (!cs.length || RM()) return cb();
  let n = cs.length;
  cs.forEach(c => { c.style.overflow = 'hidden'; c.style.pointerEvents = 'none'; const a = c.animate([{height: c.offsetHeight + 'px', opacity: 1, transform: 'scale(1)'}, {height: c.offsetHeight + 'px', opacity: 0, transform: 'scale(.96)', offset: .45}, {height: '0px', opacity: 0, transform: 'scale(.96)', paddingTop: '0px', paddingBottom: '0px', marginTop: '0px', marginBottom: '0px', borderWidth: '0px'}], {duration: 380, easing: EASE_OUT, fill: 'forwards'}); a.onfinish = () => { if (!--n) cb(); }; });
}
