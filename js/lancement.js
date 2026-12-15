'use strict'; // 507 · lancement : chargé EN DERNIER, quand tous les autres fichiers sont prêts (voir CARTE.md)
if (typeof DEMARRAGE_KO !== 'undefined' && !DEMARRAGE_KO) document.getElementById('booterr')?.remove(); // tous les fichiers ont été lus sans erreur (js/garde.js) : le message de secours « 507 n'a pas pu démarrer » n'a plus lieu d'être
// démarrage (en dernier : toutes les constantes sont définies)
boot();
