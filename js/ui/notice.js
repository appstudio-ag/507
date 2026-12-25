'use strict'; // 507 · Interface : notice d'utilisation (V23.10), page notice.html ouverte dans une fenêtre (voir CARTE.md)
// Le texte n'est chargé qu'à l'ouverture, et chaque capture (notice/) seulement quand on arrive dessus : rien de plus au démarrage de l'appli.
let NOTICE = null; // contenu de notice.html, gardé jusqu'à la fermeture de l'appli
async function noticeLoad(L) {
  L.err = false;
  try {
    const r = await fetch('./notice.html'); if (!r.ok) throw Error('notice ' + r.status);
    const d = new DOMParser().parseFromString(await r.text(), 'text/html'), n = d.querySelector('.notice'), s = d.getElementById('ns');
    if (!n || !s) throw Error('notice illisible');
    NOTICE = s.outerHTML + n.outerHTML;
  } catch (e) { L.err = true; }
  if (LAYERS.includes(L)) drawLayer(L);
}
function openNotice() {
  if (LAYERS.some(x => x.kind === 'notice')) return;
  const L = {kind: 'notice', err: false,
    html: () => sheet({title: 'Notice d\'utilisation', back: true, cls: 'ntc', body: NOTICE && noirTxt(NOTICE) || (L.err ? '<div class="card"><p style="margin:0 0 12px">La notice n\'a pas pu s\'afficher. Vérifie ta connexion à Internet, puis réessaie.</p><button class="btn p w" data-a="noticeRe">Réessayer</button></div>' : '<div class="card sub">Chargement de la notice…</div>')}),
    act: n => { if (n === 'noticeRe') { L.err = false; drawLayer(L); noticeLoad(L); } }};
  openLayer(L);
  if (!NOTICE) noticeLoad(L);
}
// sommaire : défile dans la fenêtre, sans toucher à l'adresse ni à l'historique (bouton Retour)
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('.ntc .notice a[href^="#"]'); if (!a) return;
  e.preventDefault(); const c = document.getElementById(a.getAttribute('href').slice(1)); if (!c) return;
  c.scrollIntoView({block: 'start'}); c.tabIndex = -1; c.focus({preventScroll: true});
});
