'use strict'; // 507 · Interface : aide par champ (#171), bulles du premier passage, lexique (voir CARTE.md)
// ===================================================================
// #171 AIDE PAR CHAMP (« ? » gris), BULLES DU PREMIER PASSAGE, LEXIQUE
// ===================================================================
const FH = {
  'Employeur': 'La société qui te paie, telle qu\'elle apparaît sur ton bulletin. Garde toujours le même nom pour un même employeur : l\'appli regroupe tes contrats avec.',
  'Tournage / production': 'Facultatif. Le nom du film, de l\'émission ou du spectacle, pour t\'y retrouver.',
  'Dates du contrat': 'Touche chaque jour travaillé. Les jours n\'ont pas besoin de se suivre. Les heures et le brut estimés suivent à chaque jour touché.',
  'Heures': 'L\'appli les calcule avec les heures de base de l\'employeur multipliées par le nombre de jours. Corrige-les si ton bulletin indique autre chose : ce sont ces heures qui comptent pour tes 507 h.',
  'Tu es payé': 'Au cachet : un prix fixe pour une représentation ou une journée. À l\'heure : un taux horaire, souvent pour des répétitions. C\'est écrit sur ton contrat. Ton dernier choix est repris au prochain contrat chez cet employeur.',
  'Cachets': 'Le nombre de cachets de ton contrat, un par jour au départ. France Travail compte 12 h par cachet. Deux représentations le même jour : saisis 2.',
  'Heures en plus des cachets': 'Seulement si le même contrat paie aussi des heures, pour des répétitions par exemple. Elles s\'ajoutent aux 12 h de chaque cachet. Sinon, laisse vide.',
  'Brut estimé': 'Calculé par l\'appli avec le salaire de base et les majorations de l\'employeur, au moment où tu crées le contrat. Il sert tant que tu n\'as pas saisi le brut du bulletin. Tu peux le corriger.',
  'Heures du bulletin': 'Les heures écrites sur ton bulletin. Dès qu\'elles sont saisies, elles remplacent les heures estimées dans tous les calculs, y compris tes 507 h. En orange : l\'estimation, à remplacer par la vraie valeur.',
  'Rémunération estimée': 'Ce que l\'appli prévoit pour ce contrat, avant d\'avoir ton bulletin : heures, brut et primes. Le bulletin, quand tu le saisis, remplace ces estimations.',
  'Brut du bulletin': 'Le salaire brut écrit sur ton bulletin, avant toutes les retenues. Dès qu\'il est saisi, il remplace le brut estimé partout dans l\'appli.',
  'Type de production': 'En fiction et en documentaire, la nuit commence plus tôt que sur un plateau. Ton choix est gardé pour les prochains contrats de cet employeur.',
  'Prime de voyage': 'Les primes en plus du salaire, si ton bulletin en affiche. Sinon, laisse « aucune ».',
  'Fiche de paie': 'Choisis « Payé avec un autre contrat » si ce contrat est sur le même bulletin qu\'un autre. Le bulletin se saisit sur l\'autre contrat, avec ses totaux : 507 donne à chaque contrat sa part des heures et du brut.',
  'Net avant impôt': 'Ce que tu touches avant le prélèvement de l\'impôt. Sur ton bulletin : « Net à payer avant impôt sur le revenu ».',
  'Net imposable': 'Le montant sur lequel ton impôt est calculé. Sur ton bulletin : « Net imposable » ou « Montant net imposable ».',
  'Net payé': 'Ce qui arrive vraiment sur ton compte, en bas de ton bulletin. La différence avec le net avant impôt, c\'est ton impôt prélevé.',
  'HS défiscalisées': 'Les heures supplémentaires non imposées. Sur ton bulletin : « Montant net des heures supplémentaires exonérées ». Ce montant n\'est pas imposé, jusqu\'à 7 500 € par an. Le total par employeur est dans « Préparer ma déclaration » (case 1GH).',
  'Dépassement': 'Le montant brut des heures de dépassement écrit sur ton bulletin. Le total par employeur est dans « Préparer ma déclaration » et dans le tableau des revenus par employeur.',
  'Mois de rattachement': 'Le mois où tu déclares ce contrat à France Travail. En général, le mois où il commence.',
  'Date de règlement': 'Le jour où le salaire est arrivé sur ton compte. Il sert à ranger tes revenus au bon mois.',
  'Documents reçus': 'Coche ce que tu as reçu. L\'AEM est l\'attestation de ton employeur pour France Travail ; le GUSO est le guichet des employeurs occasionnels. Tu en as besoin pour ton dossier.',
  'Coffre-fort numérique': 'Le site où ton employeur dépose tes bulletins (Digiposte, PeopleDoc…), pour te rappeler où les chercher.',
  'Indemnisé par': 'Qui te paie pendant cet arrêt : la Sécurité sociale dans presque tous les cas. Audiens verse une allocation maternité quand la Sécurité sociale ne t\'indemnise pas. « Personne » : les jours hors contrat ne comptent alors pas pour tes droits.',
  'Jours de carence': 'Les premiers jours d\'un arrêt maladie, que la Sécurité sociale ne paie pas. Pendant un contrat, ils comptent quand même 5 h par jour. Hors contrat, ils n\'allongent pas ta période de 12 mois.',
  'Ce que ça change pour tes droits': 'Pendant un contrat, chaque jour d\'arrêt compte 5 h. Hors contrat, un congé maternité ou d\'adoption, un accident du travail ou une ALD compte aussi 5 h par jour ; un arrêt maladie ou un congé paternité allonge ta période de 12 mois. Pour un congé maternité ou d\'adoption et une ALD hors contrat, ton salaire de référence est recalculé sans ces jours, pour que ton allocation ne baisse pas.',
  'Indemnités': 'L\'estimation se base sur les salaires bruts de tes contrats des 12 mois d\'avant. Le montant exact est dans tes relevés de paiement, sur ton compte ameli.',
  'Versements reçus': 'Un versement par ligne de ton relevé ameli : sa date et le montant arrivé sur ton compte. Il compte dans tes revenus au mois de cette date.',
  'Impôt déjà retenu (€)': 'L\'impôt que l\'Assurance Maladie a prélevé avant de te payer. Il est sur ton relevé ; laisse vide s\'il n\'y en a pas.',
  'Montant facturé (chiffre d\'affaires, €)': 'Le montant de ta facture, avant toute déduction. L\'appli le convertit en heures avec le SMIC, comme France Travail. Ces heures ne comptent pas pour tes 507 h.',
  'Nature de l\'activité': 'Vente, services ou profession libérale : c\'est indiqué sur ton inscription à l\'URSSAF. Cela change tes cotisations et ton impôt.',
  'Début d\'indemnisation': 'Le premier jour où France Travail te paie, indiqué sur ta notification.',
  'Fin de contrat de travail retenue': 'Le dernier contrat pris en compte pour ouvrir ton droit. Ta date anniversaire tombe un an après : c\'est la date où tes droits sont réexaminés.',
  'Annexe': 'Annexe 8 pour les techniciens, annexe 10 pour les artistes. C\'est écrit sur ta notification.',
  'Allocation nette (€ / jour)': 'Ce que France Travail te verse par jour indemnisé, après retenues.',
  'Salaire de référence (€)': 'Le total des salaires bruts retenus pour calculer ton allocation.',
  'Nombre d\'heures': 'Les heures retenues pour ouvrir ton droit, au moins 507.',
  'CSG': 'Le taux de CSG retenu sur ton allocation. Il dépend de ton revenu fiscal. Si tu ne sais pas, laisse « taux plein ».',
  'Délai d\'attente de 7 jours': 'Les 7 premiers jours de ton droit ne sont pas payés. Choisis « non » seulement si ta notification le dit.',
  'Franchise congés (jours)': 'Des jours non payés au début de ton droit, liés à tes congés. Le nombre est sur ta notification.',
  'Franchise salaires (jours)': 'Des jours non payés au début de ton droit, calculés selon tes salaires. Le nombre est sur ta notification.',
  'Franchise spécifique (jours)': 'Des jours non payés en plus, s\'il y en a. Le nombre est sur ta notification.',
  'Nouveau droit concerné': 'Le droit qui venait de commencer quand France Travail t\'a demandé de rembourser.',
  'Montant à rendre (€)': 'Ce que France Travail te demande de rendre quand un nouveau droit commence : les jours de franchise que ton ancien droit n\'a pas eu le temps de prendre, et ce qui a été versé en trop en cas d\'examen anticipé. Le montant est sur le courrier « trop-perçu ».',
  'Remboursement du trop-perçu': '« Retenu sur mes allocations » : France Travail en garde une partie chaque mois. « Je le rembourse moi-même » : par prélèvement, virement ou chèque, en une ou plusieurs fois.',
  'Retenue par mois (€)': 'Ce que France Travail garde chaque mois sur ton allocation. Le montant est sur le courrier « trop-perçu » ou sur ton avis de paiement.',
  'Premier remboursement le': 'La date de ton paiement, ou du premier si tu rembourses en plusieurs fois. Le montant est retiré de tes revenus et de tes impôts à partir de ce mois.',
  'Nombre de remboursements': 'Le nombre de paiements, un par mois. France Travail accepte jusqu\'à 24 prélèvements.',
  'Régime local Alsace-Moselle': 'Oui seulement si tu habites dans le Bas-Rhin, le Haut-Rhin ou la Moselle.',
  'Convention collective': 'Le texte qui fixe les salaires de ton métier, indiqué sur ton contrat ou ton bulletin. Si tu ne sais pas, laisse « Aucune ».',
  'Heures par jour': 'Le nombre d\'heures payées pour une journée normale, souvent 8 ou 10. Au-delà, les heures sont comptées en heures supplémentaires.',
  'Salaire par jour (€)': 'Le brut d\'une journée normale. L\'appli s\'en sert pour estimer ton brut tant que tu n\'as pas ton bulletin.',
  'ou taux horaire (€), si payé à l\'heure': 'Si tu es payé à l\'heure plutôt qu\'à la journée. Laisse vide sinon.',
  '1re tranche dès la (h)': 'L\'heure de la journée à partir de laquelle la première majoration s\'applique. Par exemple 9 : la 9e heure et les suivantes sont majorées.',
  'Majoration (%)': 'Pour la nuit : le pourcentage ajouté aux heures travaillées entre les deux horaires de nuit. L\'appli le calcule si tu as saisi tes horaires.',
  'Férié réduit (%)': 'Pour les jours fériés que ta convention paie moins : lundi de Pâques, 8 mai et Ascension. Laisse la valeur grisée si tu ne sais pas.',
  '1er janvier, 25 décembre (%)': 'Certaines conventions paient ces deux jours plus que les autres fériés. Vide : comme un jour férié.',
  'Lundi de Pentecôte (%)': 'Souvent la journée de solidarité, payée sans majoration. Vide : comme un férié réduit.',
  'Cumuler dimanche et jour férié': 'Quand un jour férié tombe un dimanche. « oui » : les deux majorations s\'ajoutent. « non » : seule la plus forte compte. C\'est « non » le plus souvent.',
  'Cumuler les autres majorations': 'Heures sup., nuit, dimanche ou férié le même jour. « oui » : elles s\'ajoutent, c\'est le cas le plus courant. « non » : chaque jour ne garde que la plus forte.',
  'AJ minimale (€)': 'Le plus petit montant d\'allocation par jour fixé par les règles de l\'assurance chômage. L\'appli le connaît déjà : ne le change que si les règles évoluent.',
  'Plafond mensuel Sécu (€)': 'Le plafond de la Sécurité sociale. Il sert à savoir combien de jours France Travail ne te paie pas quand tu travailles beaucoup dans le mois.',
  'Seuil exonération CSG (€/j)': 'En dessous de ce montant par jour, ton allocation n\'a pas de CSG. Valeur officielle déjà remplie.',
  'SMIC horaire brut': 'Sert à convertir tes factures d\'auto-entrepreneur en heures. Les montants officiels sont déjà connus.',
  'Modèles de conventions': 'Un modèle contient les règles d\'une convention : salaire de base, heures sup., nuit, dimanche… Le changer change tous les employeurs qui suivent ce modèle, mais pas leurs contrats déjà enregistrés.',
  'Employeurs': 'Les réglages propres à un employeur. Ils ne changent que lui, et seulement pour ses nouveaux contrats.',
  'Transmis à mes employeurs et à France Travail': 'Ce que tu as choisi sur impots.gouv.fr. Tu le vois aussi sur ton bulletin, à la ligne « Impôt sur le revenu prélevé à la source ».',
};
// V25.6 « après impôt » : deux bulles posées à la main (qfDe), sous le revenu net de l'Accueil et dans le résumé de Finances
FH['Après impôt, Accueil'] = 'C\'est l\'argent qui arrive sur ton compte. Si ton employeur n\'a pas prélevé d\'impôt, il n\'est pas déduit ici : tu le paieras plus tard.';
FH['Après impôt, Finances'] = 'Ici, l\'impôt est toujours déduit de tes salaires, même si ton employeur ne l\'a pas prélevé. L\'Accueil, lui, montre l\'argent qui arrive sur ton compte.';
const FHK = Object.keys(FH);
const qf = i => '<button type="button" class="qbtn qf" data-fh="' + i + '" aria-label="Aide">?</button>';
const qfDe = l => qf(FHK.indexOf(l));
function qInject(h) {
  if (!h || h.indexOf('qf"') >= 0) return h;
  FHK.forEach((l, i) => {
    const e = l.replace(/'/g, '&#39;'), Q = qf(i);
    for (const L0 of new Set([l, e])) {
      h = h.split('>' + L0 + '</label>').join('>' + L0 + Q + '</label>');
      h = h.split('>' + L0 + '</div>').join('>' + L0 + Q + '</div>');
      h = h.split('<h3>' + L0 + '</h3>').join('<h3>' + L0 + Q + '</h3>');
      h = h.split('<b>' + L0 + '</b>').join('<b>' + L0 + '</b>' + Q);
    }
  });
  return h.split('(facultatif)</span></label>').join('(facultatif)</span>' + qf(FHK.indexOf('Tournage / production')) + '</label>');
}
let FHB = null;
function fhClose() { if (FHB) { FHB.b.remove(); FHB.btn.classList.remove('on'); FHB = null; } }
document.addEventListener('click', e => { // phase de capture : le « ? » passe avant l'action de l'en-tête qui le contient
  const q = e.target.closest && e.target.closest('[data-fh],[data-av]');
  if (!q) { if (FHB && !e.target.closest('.fhb')) fhClose(); const lx = e.target.closest && e.target.closest('[data-lex]'); if (lx) { e.preventDefault(); e.stopPropagation(); fhClose(); openLex(); } return; }
  e.preventDefault(); e.stopPropagation();
  const same = FHB && FHB.btn === q; fhClose(); if (same) return;
  const av = q.dataset.av, b = document.createElement('div'); b.className = av ? 'fhb avb' : q.closest('.dark') ? 'fhb fhd' : 'fhb'; b.setAttribute('role', 'tooltip');
  b.innerHTML = '<span class="ar"></span>' + (av ? avisBulle(av) : FH[FHK[+q.dataset.fh]] + '<a data-lex="1">Les mots de l\'intermittence ›</a>');
  document.documentElement.appendChild(b); q.classList.add('on');
  const z = horsCorps(b), LE = innerWidth / z, r = rectK(q, z), W = Math.min(av ? 400 : 270, LE - 24), left = Math.max(12, Math.min(LE - W - 12, r.left - 18));
  b.style.width = W + 'px'; b.style.left = left + 'px'; b.querySelector('.ar').style.left = (r.left + r.width / 2 - left - 6) + 'px';
  const h = rectK(b, z).height;
  if (av ? r.top - 16 < h : r.bottom + 10 + h < innerHeight / z - 80) b.style.top = (r.bottom + 8) + 'px'; else { b.style.top = (r.top - 8 - h) + 'px'; b.classList.add('up'); }
  FHB = {b, btn: q};
}, true);
document.addEventListener('scroll', () => fhClose(), true);
// bulles du premier passage (une seule fois chacune)
const FIRST = {
  fiche: ['Ton premier contrat', 'Pour enregistrer, il faut trois choses : l\'employeur, les dates et le salaire (le brut estimé, ou le salaire de base de l\'employeur). Le reste se complète quand tu reçois ton bulletin de salaire. Touche un « ? » à côté d\'un champ pour savoir ce qu\'il veut dire.'],
  notif: ['Ta notification France Travail', 'Recopie ici le courrier de France Travail qui t\'ouvre tes droits. Tu le trouves dans ton espace personnel, rubrique Mes courriers. Si une valeur n\'y figure pas, laisse le champ vide.'],
  tile: ['Ton virement', 'Quand ton salaire arrive sur ton compte, note ici le montant reçu. L\'appli le compare avec ton bulletin et te prévient s\'il manque de l\'argent.'],
};
function firstSeen(k) { try { return !!localStorage.getItem('507-first-' + k); } catch (e) { return true; } }
function firstH(k) { return '<div class="first" data-first="' + k + '"><b>' + FIRST[k][0] + '</b>' + FIRST[k][1] + '<br><button type="button" class="ok" data-firstok="' + k + '">J\'ai compris</button></div>'; }
document.addEventListener('click', e => {
  const o = e.target.closest && e.target.closest('[data-firstok]'); if (!o) return;
  e.preventDefault(); e.stopPropagation();
  try { localStorage.setItem('507-first-' + o.dataset.firstok, '1'); } catch (x) {}
  const f = o.closest('.first'); if (f) f.remove();
}, true);
function firstInject(L) {
  const k = L.kind === 'fiche' ? (L.F.a.type === 'emploi' && !isAE(L.F.a) ? 'fiche' : null) : L.notif ? 'notif' : null; // V22.45 « Ton premier contrat » : pas sur un arrêt
  if (!k || firstSeen(k)) return;
  const inn = L.el.querySelector('.bd .in') || L.el.querySelector('.bd'); if (inn && !inn.querySelector('.first')) inn.insertAdjacentHTML('afterbegin', firstH(k));
}
function firstTile() {
  if (firstSeen('tile')) return;
  const t = document.querySelector('#payc .tile.big'); if (t && !t.querySelector('.first')) t.insertAdjacentHTML('afterbegin', firstH('tile'));
}
// lexique
const LEX = [
  ['507 heures', 'Le nombre d\'heures à faire en 12 mois pour avoir droit aux allocations d\'intermittent.'],
  ['ARE', 'L\'allocation chômage que France Travail te verse pour les jours où tu ne travailles pas.'],
  ['AJ', 'Allocation journalière : le montant de ton ARE pour un jour.'],
  ['Date anniversaire', 'Le jour où France Travail réexamine tes droits, un an après ta fin de contrat retenue.'],
  ['Actualisation', 'La déclaration que tu fais chaque mois sur France Travail, entre le 28 (le 26 en février) et le 15 du mois suivant.'],
  ['Jours indemnisés', 'Les jours du mois où France Travail te paie. Les jours travaillés en retirent une partie.'],
  ['Franchise', 'Des jours où tu as droit à l\'ARE mais où France Travail ne te paie pas, au début de ton droit.'],
  ['Trop-perçu', 'De l\'argent versé en trop que France Travail te demande de rendre. Au changement de droit, il vient surtout des jours de franchise pas encore pris.'],
  ['Brut / net', 'Le brut est le salaire avant retenues, le net ce qu\'il reste après.'],
  ['Prélèvement à la source', 'L\'impôt retiré directement de ton salaire et de ton ARE, chaque mois.'],
  ['Cachet', 'L\'unité de paie des artistes. France Travail le compte comme 12 heures.'],
];
const lexRows = L => L.map(([a, b]) => '<div class="lexr"><b>' + a + '</b><span>' + b + '</span></div>').join('');
function lexCardH() { return '<div class="card lex"><h3>' + titR('mots', 'Les mots de l\'intermittence') + '</h3>' + lexRows(LEX.slice(0, 4)) + '<a class="lnk" data-lex="1" style="margin:10px 0 0;display:inline-block">Voir les ' + LEX.length + ' mots ›</a><button class="btn s w" style="margin-top:10px" data-a="notice">Lire la notice d\'utilisation</button><button class="btn s w" style="margin-top:10px" data-a="tourAgain">Revoir la visite d\'accueil</button></div>'; }
function openLex() { const L = {html: () => sheet({title: 'Les mots de l\'intermittence', back: true, body: '<div class="card lex">' + lexRows(LEX) + '</div>'}), act: () => {}}; openLayer(L); }
