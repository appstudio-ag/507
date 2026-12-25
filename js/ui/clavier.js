'use strict'; // 507 · Interface : touche Tab sur ordinateur (V22.46) (voir CARTE.md)
// ===================================================================
// CLAVIER : cartes, lignes et liens de l'appli ne sont pas des boutons pour le navigateur, la touche Tab les sautait
// ===================================================================
// Rien ne change tant que Tab n'a pas servi (donc jamais au doigt). Ensuite : Tab atteint tout ce qui se touche, Entrée ou Espace l'ouvre,
// une fenêtre ouverte garde le clavier, et on retrouve sa place quand elle se ferme ou quand la page est redessinée.
const KB = {on: false, n: 0, back: []}; // back : dernier élément activé, pour la page puis pour chaque fenêtre
const KB_OK = 'button,input,select,textarea,a[href],[tabindex],.minis,.small[data-a="impTog"]'; // déjà atteints, ou doublons de la ligne juste au-dessus
const kbSel = e => [...e.attributes].filter(a => /^data-(?!layer)/.test(a.name) && a.value.length < 80).map(a => '[' + a.name + '="' + a.value.replace(/["\\]/g, '\\$&') + '"]').join('');
function kbSync() {
  for (const e of document.querySelectorAll('[data-a]')) if (!e.matches(KB_OK)) { e.tabIndex = 0; if (!e.hasAttribute('role') && !/^T[DH]$/.test(e.tagName)) e.setAttribute('role', 'button'); }
  const n = LAYERS.length, top = n ? LAYERS[n - 1].el : null, A = document.activeElement;
  $('#app').inert = $('#nav').inert = !!top; // ce qui est dessous ne prend plus le clavier
  LAYERS.forEach(L => { L.el.inert = L.el !== top; });
  if (top && n > KB.n && !top.contains(A)) kbIn(top);
  else if ((!A || A === document.body) && (top || KB.back[0])) { const e = KB.back[n] && (top || document).querySelector(KB.back[n]); if (e) e.focus({preventScroll: true}); else if (top) kbIn(top); }
  KB.n = n;
}
function kbIn(el) { const s = el.querySelector('.sheet') || el; s.tabIndex = -1; s.focus({preventScroll: true}); }
document.addEventListener('keydown', e => {
  if (e.key === 'Tab' && !KB.on) { KB.on = true; kbSync(); new MutationObserver(kbSync).observe(document.body, {childList: true, subtree: true}); }
  const t = e.target;
  if (!KB.on || (e.key !== 'Enter' && e.key !== ' ') || e.defaultPrevented || !t.matches || !t.matches('[data-a]')) return;
  KB.back[LAYERS.length] = kbSel(t); KB.back.length = LAYERS.length + 1;
  if (!t.matches('button,input,select,textarea,a[href]')) { e.preventDefault(); if (!e.repeat) t.click(); }
});
