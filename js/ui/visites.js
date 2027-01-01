'use strict'; // 507 · Interface : visites guidées (#172), visite de bienvenue (voir CARTE.md)
// ===================================================================
// #172 VISITES GUIDÉES : le « ? » de chaque page lance la visite de la page
// ===================================================================
const TOURS = {
  welcome: [
    {sel: '.hello .logo', t: 'Bienvenue dans 507', x: 'L\'appli suit tes contrats d\'intermittent, tes heures pour les 507 h, tes allocations France Travail et tes impôts. Tes données restent sur cet appareil et dans ton Google Drive si tu actives la sauvegarde : personne d\'autre, pas même le développeur, n\'y a accès.'},
    {sel: '#nav [data-p="droits"]', t: 'Commence ici', x: 'Dans Admin, ajoute ta dernière notification de droits France Travail (le courrier qui t\'indique ton allocation par jour). Sans elle, l\'appli ne peut pas calculer tes droits. Tu peux la remplir plus tard.'},
    {sel: '#nav [data-a="new"]', t: 'Ajoute tes contrats', x: 'Un contrat, c\'est un employeur et des dates. Le brut et les heures suffisent au début. Tu compléteras avec ton bulletin de salaire quand tu le recevras.'},
    {sel: '#mc', t: 'Suis ton mois', x: 'Ici, ce que tu as gagné, tes jours payés par France Travail et tes heures. Touche le « ? » en haut d\'une page quand tu veux qu\'on te la présente.'},
  ],
  home: [
    {sel: '#mc', t: 'Ton mois', x: 'Ce que tu as gagné ce mois-ci, après impôt (salaires et allocation), tes jours payés par France Travail et tes heures. Glisse à gauche ou à droite pour changer de mois.'},
    {sel: '#car', top: 24, t: 'Tes rendez-vous', x: 'Des cartes qui défilent : ton contrat du jour quand tu travailles, ta déclaration mensuelle à France Travail, tes 507 heures et tes impôts. Glisse pour passer de l\'une à l\'autre.', more: 'decl', moreL: 'La déclaration mensuelle'},
    {sel: '#payc', t: 'Virements', x: 'Une tuile par employeur. Quand ton salaire arrive, touche la tuile et note le montant reçu. Gris : à saisir. Orange : bulletin à compléter. Rouge : montant différent. Vert : tout est bon.'},
    {card: 'Heures', t: 'Tes heures', x: 'Tes heures mois par mois depuis le début de ton droit. En noir celles déjà faites, en bleu clair celles prévues.'},
    // V22.18 (#27) la barre du bas, icône par icône
    {sel: '#nav [data-p="home"]', t: 'Accueil', x: 'Cette page : ton mois en cours, tes rendez-vous (déclaration, 507 heures, impôts) et tes virements reçus.'},
    {sel: '#nav [data-p="agenda"]', t: 'Agenda', x: 'Tous tes contrats, mois par mois, en liste ou en calendrier. Touche un contrat pour l\'ouvrir, saisir tes horaires ou ton bulletin.'},
    {sel: '#nav [data-a="new"]', t: 'Le bouton +', x: 'Ajoute un contrat, une facture, un arrêt, un congé… ou importe un document (bulletin, France Travail, Congés Spectacles) : 507 le reconnaît et le range.'},
    {sel: '#nav [data-p="revenus"]', t: 'Finances', x: 'Tes revenus et tes impôts : résumé et graphique, tableaux par mois, par année et par employeur, et le détail de ton impôt prélevé à la source.'},
    {sel: '#nav [data-p="droits"]', t: 'Admin', x: 'Tes papiers : notifications France Travail et heures pour tes 507 h, taux d\'impôt et auto-entreprise, relevés des Congés Spectacles.'},
  ],
  agenda: [
    {sel: '.agtop', t: 'Ton mois de travail', x: 'Tes heures, tes jours travaillés et ton salaire brut du mois. Glisse à gauche ou à droite pour changer de mois, ou touche le mois pour en choisir un.', top: 0},
    {sel: '.agh [data-a="rech"]', t: 'Rechercher', x: 'Retrouve un contrat par son employeur, la production, un mot de ton commentaire ou le mois.'},
    {sel: '#agw .ftc', t: 'France Travail', x: 'L\'allocation que l\'appli estime pour ce mois. Quand tu reçois ton avis de paiement, touche la carte et recopie les jours, le montant et l\'impôt : ils remplacent l\'estimation.'},
    {sel: '#agw .ev:not(.ftc):not(.rm)', t: 'Un contrat', x: 'Touche-le pour l\'ouvrir ou le modifier. « Dupliquer » crée le même contrat, pratique pour un employeur régulier. Trait foncé : contrat passé. Trait clair : à venir. Tant que le bulletin n\'est pas saisi, le brut est estimé.'},
    {sel: '#agw .ev.rm', t: 'Les autres jours d\'un contrat', x: 'Quand un contrat a des jours séparés, chaque jour s\'affiche à sa date pour te le rappeler. Touche-le pour ouvrir le contrat.'},
  ],
  revenus: [
    {sel: '.revh .seg', t: 'Revenus ou impôts', x: 'Choisis ce que tu veux voir : ce que tu as gagné, ou le détail de ton impôt prélevé à la source.'},
    {sel: '.revh', t: 'Période et affichage', x: 'Choisis l\'année, puis le détail mois par mois ou année par année. Ces choix valent pour les trois pages en dessous.', top: 12},
    {sel: '.rtabs', t: 'Trois pages', x: 'Le résumé, tes revenus par mois (ou par année) et tes revenus par employeur (pratique pour ta déclaration d\'impôts). Glisse vers la gauche ou la droite, ou touche un titre. Dans chaque tableau, « Colonnes » choisit les infos affichées. Tourne ton téléphone pour lire les tableaux en grand.'},
    {sel: '#rcar .rsl:first-child > .card', t: 'Ton année en un coup d\'œil', x: 'Le total de tes revenus et le graphique mois par mois. Les congés spectacles sont inclus dans tes salaires. Les montants sont après impôt, calculé à ton taux ; touche « Avant impôt » pour les voir sans l\'impôt retiré. Touche une barre pour voir le détail du mois.'},
    {card: 'Récapitulatif', t: 'Récapitulatif', x: 'Télécharge toute ton année (contrats, heures, revenus, allocations) en PDF ou en tableur.'},
  ],
  impots: [
    {sel: '#page .card.wide', t: 'Ton impôt de l\'année', x: '<b>Impôt prélevé</b> (vert) : l\'impôt déjà retenu sur tes bulletins cette année.<br><b>Reste à payer estimé</b> : ce que les impôts te réclameront l\'an prochain, après ta déclaration. Les lignes dessous montrent de quoi il est fait, par exemple l\'impôt non prélevé sur les congés spectacles.'},
    {sel: '#impw', t: 'Le détail du mois', x: 'Employeur par employeur, l\'impôt de chaque bulletin. Glisse pour changer de mois, ou touche le mois au-dessus pour en choisir un. Touche une date pour ouvrir le contrat.'},
    {sel: '#impw .ieh > .rd', t: 'Vérifié', x: 'Coche la case une fois le bulletin comparé avec ton bulletin papier. Une case grise veut dire que le bulletin n\'est pas encore saisi.'},
    {sel: '#impw .itot', t: 'Total du mois', x: 'L\'impôt prélevé et non prélevé du mois. Seuls les bulletins saisis comptent.'},
  ],
  ft: [
    {sel: '#dseg', t: 'Trois onglets', x: 'France Travail : tes droits. Taux d\'impôt : tes taux et ton auto-entreprise. Congés Spectacles : tes relevés Audiens.'},
    {card: 'France Travail', t: 'Tes notifications France Travail', x: 'Importe le PDF de ta notification d\'admission (dans ton espace France Travail, rubrique Mes courriers), ou recopie-la à la main. Juste en dessous, « Saisir un trop-perçu » sert si France Travail te demande de rendre de l\'argent.'},
    {card: 'Trop-perçu', t: 'Trop-perçu', x: 'Ce que France Travail te demande de rendre quand un nouveau droit commence, retenu sur tes allocations ou remboursé par toi.'},
    {card: 'Heures retenues', t: 'Tes 507 heures', x: 'Les heures qui comptent pour renouveler tes droits. En noir celles déjà faites, en bleu clair celles prévues, et en hachuré celles qui ne comptent pas à cause des plafonds. Le trait orange marque les 507 h.'},
    {card: 'Prochain droit', t: 'Ton prochain droit', x: 'Ce que tu toucherais par jour à ton prochain droit, et à partir de quand. « Simuler un examen anticipé » compare avec une demande faite maintenant. En bas, ce que tu peux faire s\'il te manque des heures.'},
    {card: 'Tes droits dans le temps', t: 'Tes droits dans le temps', x: 'Ton droit actuel, le jour où France Travail réexaminera tes droits (ta date anniversaire) et l\'examen suivant.', more: 'frise', moreL: 'Comment ces dates sont calculées'},
    {card: 'Droit en cours', t: 'Droit en cours', x: 'Les jours déjà versés et ceux à venir. La barre orange montre la franchise qu\'il reste : touche-la pour le détail.'},
  ],
  simu: [
    {card: 'Comparer les examens', t: 'Attendre ou demander maintenant ?', x: 'Compare deux choix : attendre ta date anniversaire, ou demander un examen anticipé avec les heures déjà faites. Pour chacun, le montant par jour et la date de début.'},
    {card: 'Simulation de l\'allocation', t: 'Teste d\'autres chiffres', x: 'Change le nombre d\'heures ou le salaire pour voir l\'effet sur ton allocation. « Valeurs actuelles » remet tes vrais chiffres.'},
  ],
  fisc: [
    {card: 'Taux d\'imposition', t: 'Ton taux d\'impôt', x: 'Ajoute chaque nouveau taux avec sa date. L\'interrupteur « transmis » dit si ce taux est transmis à tes employeurs et à France Travail ; sinon, ils appliquent le taux neutre.'},
    {card: 'Taux de CSG', t: 'Taux de CSG', x: 'Le taux de CSG retenu sur ton allocation, indiqué sur ta notification. Si tu ne sais pas, n\'ajoute rien : l\'appli compte le taux plein.'},
    {card: 'Mes versements libres', t: 'Mes versements libres', x: 'L\'impôt que tu verses toi-même, en plus de ce qui est prélevé sur tes bulletins. Note chaque versement : il est retiré de ton reste à payer.'},
    {card: 'Auto-entreprise', t: 'Auto-entreprise', x: 'La nature de ton activité et le versement libératoire. Un changement de nature vaut à partir de sa date.'},
  ],
  cs: [
    {card: 'Audiens', t: 'Congés Spectacles', x: 'La caisse qui te paie tes congés une fois par an. Importe son attestation de paiement ou ajoute chaque relevé, avec sa date.'},
  ],
};
let TOUR = null;
// lien d'une bulle vers une aide écrite ; V24.7 la première bulle ouvre toute l'aide de la page (sans elle, ces textes n'étaient presque jamais vus)
const tourPlus = () => { const s = TOUR.steps[TOUR.i]; return s.more ? [s.more, s.moreL || 'En savoir plus'] : !TOUR.i && HELP[TOUR.k] ? [TOUR.k, 'Lire toute l\'aide de cette page'] : null; };
function tourTarget(s) {
  if (s.sel) { const e = document.querySelector(s.sel); return e && e.getClientRects().length ? e : null; }
  return [...document.querySelectorAll('#page .card')].find(c => c.innerText.trim().startsWith(s.card)) || null;
}
function startTour(k) {
  const steps = (TOURS[k] || []).filter(s => tourTarget(s));
  if (!steps.length) return openHelp(k);
  if (k === 'welcome') try { localStorage.setItem('507-tour-w', '1'); } catch (e) {}
  endTour();
  const ov = document.createElement('div'); ov.className = 'tov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
  document.documentElement.appendChild(ov); // hors du body : pas touché par le zoom de fitZoom
  TOUR = {k, steps, i: 0, ov}; document.documentElement.classList.add('tlock'); // l'écran ne défile pas pendant la visite
  ov.addEventListener('click', e => {
    const a = e.target.closest('[data-t]');
    if (!a) { if (!e.target.closest('.tbub')) endTour(); return; } // toucher le fond = quitter
    const t = a.dataset.t;
    if (t === 'x') return endTour();
    if (t === 'n') { if (TOUR.i < TOUR.steps.length - 1) { TOUR.i++; tourDraw(); } else endTour(); return; }
    if (t === 'p') { if (TOUR.i > 0) { TOUR.i--; tourDraw(); } return; }
    if (t === 'm') { const m = tourPlus()[0]; endTour(); return openHelp(m); }
  });
  tourDraw(); bkSync();
}
function endTour() { if (TOUR) { TOUR.ov.remove(); TOUR = null; document.documentElement.classList.remove('tlock'); bkSync(); } }
// visite guidée : aucun défilement à la main (doigt, molette, clavier) ; seule la visite déplace l'écran
const tourBlock = e => { if (TOUR) e.preventDefault(); };
document.addEventListener('touchmove', tourBlock, {passive: false, capture: true});
document.addEventListener('wheel', tourBlock, {passive: false, capture: true});
document.addEventListener('keydown', e => { if (TOUR && [' ', 'PageDown', 'PageUp', 'Home', 'End', 'ArrowDown', 'ArrowUp'].includes(e.key)) e.preventDefault(); }, true);
window.addEventListener('scroll', () => { if (TOUR && TOUR.y != null && Math.abs(scrollY - TOUR.y) > 1) window.scrollTo(0, TOUR.y); }, {passive: true});
function tourDraw() {
  if (!TOUR) return;
  const s = TOUR.steps[TOUR.i], n = TOUR.i + 1, N = TOUR.steps.length, ov = TOUR.ov, plus = tourPlus();
  const e = tourTarget(s); if (!e) return endTour();
  const z = horsCorps(ov), LE = innerWidth / z, HE = innerHeight / z; // V24.70 toutes les mesures sont divisées par z
  const nav = document.getElementById('nav'), navR = nav ? rectK(nav, z) : null;
  const side = navR && navR.height > HE * .6; // PC : barre latérale
  const room = side || !navR ? HE : navR.top;
  const sticky = U.page === 'agenda' && !e.closest('.agtop') ? (document.querySelector('.agtop') || {offsetHeight: 0}).getBoundingClientRect().height : 0;
  if (!e.closest('#nav')) { const r0 = e.getBoundingClientRect(); window.scrollTo(0, Math.max(0, r0.top + scrollY - (s.top != null ? s.top : 70) * z - sticky)); }
  TOUR.y = scrollY;
  const r = rectK(e, z), pad = 6, top = Math.max(4, r.top - pad), bot = Math.min(e.closest('#nav') ? HE : room, r.bottom + pad);
  /* zone glissable (carrousel, mois…) du bloc en surbrillance : laissée accessible au doigt */
  const sw = [...(e.matches('[data-sw]') ? [e] : []), ...e.querySelectorAll('[data-sw]')].map(q => rectK(q, z)).filter(q => q.width && q.height);
  let hole = '';
  if (sw.length) {
    const L = Math.max(r.left - pad, Math.min(...sw.map(q => q.left))), R = Math.min(r.right + pad, Math.max(...sw.map(q => q.right))), T = Math.max(top, Math.min(...sw.map(q => q.top))), B = Math.min(bot, Math.max(...sw.map(q => q.bottom)));
    if (R > L && B > T) hole = ';clip-path:polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,' + L + 'px ' + T + 'px,' + R + 'px ' + T + 'px,' + R + 'px ' + B + 'px,' + L + 'px ' + B + 'px,' + L + 'px ' + T + 'px)';
  }
  ov.innerHTML = '<div class="tbg" style="' + hole.slice(1) + '"></div><div class="tspot" style="left:' + (r.left - pad) + 'px;top:' + top + 'px;width:' + (r.width + 2 * pad) + 'px;height:' + Math.max(0, bot - top) + 'px"></div>'
    + '<div class="tbub"><button class="tx" data-t="x" aria-label="Quitter la visite">×</button><b class="tt">' + s.t + '</b><div class="tb">' + noirTxt(s.x) + '</div>'
    + (plus ? '<a class="lnk tm" data-t="m">' + plus[1] + ' ›</a>' : '')
    + '<div class="tf"><span class="tn">' + n + ' / ' + N + '</span>' + (n > 1 ? '<button class="tq" data-t="p">Retour</button>' : '<button class="tq" data-t="x">Quitter</button>') + '<button class="tnx" data-t="n">' + (n === N ? 'Terminer' : 'Suivant') + '</button></div><span class="tar"></span></div>';
  const b = ov.querySelector('.tbub'), ar = ov.querySelector('.tar');
  const W = Math.min(320, LE - 24), cx = Math.max(24, Math.min(LE - 24, r.left + r.width / 2)), left = Math.max(12, Math.min(LE - W - 12, cx - W / 2));
  b.style.width = W + 'px'; b.style.left = left + 'px';
  const th = rectK(b, z).height;
  if (bot + 12 + th < room) { b.style.top = (bot + 12) + 'px'; ar.style.top = '-7px'; ar.style.left = (cx - left - 7) + 'px'; }
  else if (top - 12 - th > 0) { b.style.top = (top - 12 - th) + 'px'; ar.style.bottom = '-7px'; ar.style.left = (cx - left - 7) + 'px'; }
  else { b.style.top = Math.max(12, room - th - 16) + 'px'; ar.remove(); }
  const f = ov.querySelector('.tnx'); if (f) f.focus({preventScroll: true});
}
window.addEventListener('resize', () => { if (TOUR) tourDraw(); });
// pendant la visite : on peut glisser dans le bloc en surbrillance, mais pas toucher ses boutons ; après un glissement, la surbrillance suit le bloc
window.addEventListener('click', e => { if (TOUR && !TOUR.ov.contains(e.target) && !(e.target.closest && e.target.closest('#gate'))) { e.preventDefault(); e.stopPropagation(); } }, true);
window.addEventListener('pointerdown', e => { if (TOUR && !TOUR.ov.contains(e.target) && e.target.closest && e.target.closest('input,select,textarea')) e.preventDefault(); }, true);
window.addEventListener('pointerup', e => { if (TOUR && !TOUR.ov.contains(e.target)) setTimeout(() => { if (TOUR) tourDraw(); }, 420); }, true);
document.addEventListener('keydown', e => { if (!TOUR) return; if (e.key === 'Escape') endTour(); else if (e.key === 'ArrowRight') { e.preventDefault(); TOUR.ov.querySelector('.tnx').click(); } else if (e.key === 'ArrowLeft' && TOUR.i > 0) { TOUR.i--; tourDraw(); } }, true);
// 1er lancement : visite d'accueil (une seule fois)
function maybeWelcome() { try { if (localStorage.getItem('507-tour-w')) return; } catch (e) { return; } if (U.page !== 'home' || LAYERS.length || document.getElementById('gate')) return; setTimeout(() => { if (!TOUR && !LAYERS.length && U.page === 'home' && !document.getElementById('gate')) startTour('welcome'); }, 600); } // V21 jamais derrière la page de connexion : elle bloquait ses boutons
