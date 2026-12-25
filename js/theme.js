'use strict'; // 507 · thème clair ou sombre (V24.9), chargé AVANT les styles et sans « defer » : la page a tout de suite la bonne couleur (voir CARTE.md)
// Choix gardé sur l'appareil seulement (Réglages › Compte › Apparence) : 'auto' suit le réglage de l'appareil, 'clair' ou 'sombre' l'emporte.
// Les couleurs sont dans css/app.css : :root, puis :root[data-theme=dark].
const THEME_K = '507-theme', THEME_NUIT = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : {matches: false};
const themeLit = () => { try { const v = localStorage.getItem(THEME_K); return v === 'clair' || v === 'sombre' ? v : 'auto'; } catch (e) { return 'auto'; } };
const sombre = () => document.documentElement.dataset.theme === 'dark';
function themePose() {
  const v = themeLit(), n = v === 'sombre' || v === 'auto' && THEME_NUIT.matches, m = document.querySelector('meta[name="theme-color"]');
  document.documentElement.dataset.theme = n ? 'dark' : 'light'; if (m) m.content = n ? '#0E151D' : '#15202B'; // barre du haut du téléphone
}
function themeChoisit(v) { try { v === 'auto' ? localStorage.removeItem(THEME_K) : localStorage.setItem(THEME_K, v); } catch (e) {} themePose(); }
// aides et notice : en mode sombre, les barres « en noir » sont blanches, et le trait vif d'un contrat passé est plus clair que celui d'un contrat à venir
const noirTxt = s => sombre() ? s.replace(/([Ee])n noir/g, '$1n blanc').replace(/((?:[Bb]leu|[Tt]rait) )(clair|foncé)/g, (m, a, b) => a + (b === 'clair' ? 'foncé' : 'clair')) : s;
themePose();
if (THEME_NUIT.addEventListener) THEME_NUIT.addEventListener('change', themePose);
