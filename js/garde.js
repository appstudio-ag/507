'use strict'; // 507 · garde de démarrage, chargé EN PREMIER : note si un fichier de code n'a pas pu être chargé ou contient une erreur (voir CARTE.md)
var DEMARRAGE_KO = false; // lu par js/lancement.js : s'il vaut true, le message de secours « 507 n'a pas pu démarrer » reste affiché
const demarrageKo = () => {
  DEMARRAGE_KO = true; const b = document.getElementById('booterr');
  if (b) { b.textContent = '507 n\'a pas pu démarrer. Ferme puis rouvre l\'appli. Si le problème continue, mets à jour ton navigateur.'; b.style.animation = 'none'; b.style.opacity = 1; } // V24.5 sans erreur, le message dit seulement que ça charge (index.html, au bout de 6 s)
};
window.addEventListener('error', e => { if (!DEMARRAGE_KO && (e instanceof ErrorEvent || e.target instanceof HTMLScriptElement)) demarrageKo(); }, true);
if (typeof themePose !== 'function') demarrageKo(); // js/theme.js est chargé avant ce fichier
