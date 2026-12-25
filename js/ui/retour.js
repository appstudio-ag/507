'use strict'; // 507 · Interface : bouton Retour du téléphone et touche Échap (V22.46) (voir CARTE.md)
// ===================================================================
// RETOUR ET ÉCHAP : ferment ce qui est ouvert, du dessus vers le dessous ; puis retour à l'Accueil ; puis seulement l'appli se quitte
// ===================================================================
// Une chose ouverte = une étape dans l'historique du navigateur. Retour enlève une étape : on ferme alors la chose du dessus.
// L'étape est ajoutée à l'appui qui ouvre (sans appui, Chrome la sauterait) et rendue si on ferme avec un bouton de l'appli.
const BK = {n: (history.state && history.state.bk) || 0, wait: 0, t: 0};
try { history.scrollRestoration = 'manual'; } catch (e) {} // l'appli place elle-même la page
// ce qui est ouvert, du plus ancien au plus récent ; x : comment le fermer ; page : une autre page que l'Accueil
function bkList() {
  const P = [];
  if (U.page !== 'home') P.push({page: true, x: () => go('home')});
  if (U.page === 'droits' && U.droitsTab === 'simu') P.push({page: true, x: () => { U.droitsTab = 'ft'; renderPage(); window.scrollTo(0, 0); }});
  if (U.page === 'home' && U.tileOpen && document.querySelector('#payc .tile.big')) P.push({x: () => { U.tileOpen = null; flipRender(renderPage); }});
  if (U.mpick) P.push({x: () => { U.mpick = null; U.mpY = null; renderPage(); }});
  for (const L of LAYERS) {
    P.push({x: () => closeLayer(L)});
    if (L.F && L.F.tp) P.push({x: () => { L.F.tp = null; drawLayer(L, true); }}); // liste des heures
    for (let i = 0; i < (L.pas || 0); i++) P.push({x: () => { L.pas--; drawLayer(L, true); }}); // guide par étapes (avis-ft.js)
  }
  if (aideM()) P.push({x: aideClose}); // menu du bouton d'aide (Accueil)
  if (gcPal()) P.push({x: gcPalClose}); // couleurs de l'employeur
  if (PV && PV.full && !PV.split && !PV.out) P.push({x: pvClose}); // PDF en plein écran
  if (TOUR) P.push({x: endTour});
  return P;
}
// après chaque ouverture ou fermeture : l'historique suit (plusieurs changements de suite = un seul passage)
function bkSync() { if (!BK.t) BK.t = setTimeout(bkDo, 0); }
function bkDo() {
  BK.t = 0; if (BK.wait) return; // un retour est en route : on recompte à son arrivée
  const n = bkList().length;
  try {
    while (BK.n < n) { history.pushState({bk: BK.n + 1}, ''); BK.n++; }
    if (BK.n > n) {
      history.go(n - BK.n);
      BK.wait = setTimeout(() => { BK.wait = 0; BK.n = (history.state && history.state.bk) || 0; }, 1500); // pas de réponse : on repart de l'état réel
    }
  } catch (e) {}
}
window.addEventListener('popstate', e => {
  const n = (e.state && e.state.bk) || 0; BK.n = n;
  if (BK.wait) { clearTimeout(BK.wait); BK.wait = 0; return bkSync(); } // étape rendue par l'appli
  fhClose(); sugClose();
  const P = bkList(); for (let i = P.length - 1; i >= n; i--) P[i].x();
  bkSync();
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing || document.querySelector('.sug')) return; // la liste de suggestions se ferme d'abord (demarrage.js)
  if (FHB) return fhClose();
  const P = bkList(), p = P[P.length - 1];
  if (p && !p.page) { e.preventDefault(); p.x(); }
});
