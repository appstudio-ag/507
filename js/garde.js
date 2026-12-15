'use strict'; // 507 · garde de démarrage, chargé EN PREMIER : note si un fichier de code n'a pas pu être chargé ou contient une erreur (voir CARTE.md)
var DEMARRAGE_KO = false; // lu par js/lancement.js : s'il vaut true, le message de secours « 507 n'a pas pu démarrer » reste affiché
window.addEventListener('error', e => { if (e instanceof ErrorEvent || e.target instanceof HTMLScriptElement) DEMARRAGE_KO = true; }, true);
