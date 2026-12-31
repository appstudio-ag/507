'use strict'; // 507 · Interface : questions fréquentes (V24.39), ouvertes depuis le menu « ? » de l'Accueil et Réglages › Compte (voir CARTE.md)
// Réponses tirées de la notice : si une règle ou un nom de bouton change, corriger ici ET dans notice.html. Ajouter une question = une ligne [question, réponse, autres mots pour la recherche (facultatif)].
const FAQ = [
 ['Bien démarrer', [
  ['Comment installer 507 sur mon téléphone ?', 'Va dans <b>Réglages › Compte › Installer l’appli</b> et suis les étapes affichées. 507 s’ouvre ensuite comme tes autres applis, même sans réseau.'],
  ['Faut-il un compte Google ?', 'Non. Avec <b>Continuer hors ligne</b>, tout reste sur ton appareil. Le compte Google sert à sauvegarder tes données toutes seules et à les retrouver sur tes autres appareils.'],
  ['Puis-je essayer 507 sans rien saisir ?', 'Oui. Sur la page de connexion, choisis <b>Essayer l’appli en mode test</b>, puis touche <b>Données d’exemple</b> sur l’Accueil. Tout s’efface quand tu quittes.'],
  ['Par quoi commencer ?', 'Ajoute ta notification de droits dans <b>Admin › France Travail</b>, ton taux d’impôt dans <b>Admin › Taux d’impôt</b>, puis tes contrats avec le <b>bouton +</b>.'],
  ['507 marche-t-elle sans Internet ?', 'Oui, une fois installée. La sauvegarde Google et l’envoi vers ton agenda demandent une connexion.'],
  ['Les chiffres de 507 sont-ils officiels ?', 'Non. 507 est un outil d’aide, sans lien avec France Travail. Seuls comptent les documents de France Travail, des impôts et de tes employeurs.'],
 ]],
 ['Tes données', [
  ['Qui peut voir mes données ?', 'Toi seul. Elles restent sur ton appareil et, si tu te connectes avec Google, dans ton propre Google Drive. Même le développeur de l’application n’y a pas accès.', 'confidentialité sécurité rgpd vie privée'],
  ['Où est ma sauvegarde dans Google Drive ?', 'Dans un dossier caché de ton Google Drive, réservé à 507. Tu ne peux pas l’ouvrir ni le voir parmi tes fichiers : seule l’appli y a accès.</p><p><b>Tu veux une copie à toi ?</b> Va dans <b>Réglages › Compte › Télécharger la sauvegarde</b>. Tu ranges le fichier où tu veux, et tu peux le remettre dans 507 avec <b>Réglages › Compte › Restaurer depuis un fichier</b>.</p><p><b>Tu veux tout supprimer ?</b> Va dans <b>Réglages › Compte › Effacer mes données</b> : si tu es connecté à Google, la sauvegarde du Drive est effacée aussi.', 'dossier caché invisible introuvable accès fichier télécharger copie supprimer effacer backup cloud'],
  ['Je change de téléphone, comment tout retrouver ?', 'Tu as deux façons de faire, au choix.</p><p><b>Avec Google :</b> connecte-toi avec le même compte sur les deux téléphones, tes données te suivent toutes seules.</p><p><b>Avec un fichier, sans compte Google :</b> sur l’ancien téléphone, va dans <b>Réglages › Compte › Télécharger la sauvegarde</b> et envoie-toi le fichier, par mail par exemple. Sur le nouveau, va dans <b>Réglages › Compte › Restaurer depuis un fichier</b>. Le fichier remplace ce qui est déjà saisi sur le nouveau téléphone.', 'exporter importer transférer restaurer nouveau portable iphone android'],
  ['Puis-je utiliser 507 sur mon téléphone et mon ordinateur ?', 'Oui. Connecte-toi avec le même compte Google sur les deux : ce que tu saisis sur l’un arrive sur l’autre.'],
  ['Si je vide mon navigateur, je perds tout ?', 'Si tu effaces les données du site et que tu utilises 507 hors ligne, oui. Télécharge de temps en temps un fichier avec <b>Réglages › Compte › Télécharger la sauvegarde</b>, ou connecte-toi avec Google.', 'exporter cache cookies effacé perdu backup'],
  ['Il manque un contrat, ou un montant a changé. Que faire ?', 'Ouvre <b>Réglages › Compte › Copies de secours</b> et choisis une copie d’avant le problème. 507 te montre ce qui manque et tu remets seulement ce que tu coches.', 'disparu perdu restaurer'],
  ['Mes bulletins sont-ils envoyés ou gardés ?', 'Non, sauf si tu le demandes. Les PDF et les captures sont lus sur ton appareil. 507 en reprend seulement l’employeur, les dates, les heures et les montants, après ta validation. Tu peux choisir d’en garder une copie dans ton propre Google Drive.', 'fiche de paie confidentialité sécurité rgpd'],
  ['Comment garder mes documents dans Google Drive ?', 'Connecte-toi avec Google, puis active « Garder une copie de mes documents » dans <b>Réglages › Compte › Mes documents</b>. Tu choisis lesquels : bulletins de paie, notifications ARE, déclarations mensuelles, congés spectacles.</p><p>507 crée un dossier « 507 » dans ton Drive, rangé par année. Un bulletin gardé se rouvre depuis la fiche de son contrat. Seuls les documents importés après l’activation sont copiés.</p><p>507 ne voit que les fichiers qu’elle a créés, pas le reste de ton Drive.', 'sauvegarder conserver archiver pdf bulletin contrat are rouvrir revoir dossier cloud'],
  ['Où retrouver mon dossier « 507 » dans Google Drive ?', 'Dans <b>Réglages › Compte › Mes documents</b>, touche « Ouvrir mon dossier « 507 » ». Le lien apparaît après la première copie faite depuis cet appareil. Tu peux aussi chercher « 507 » directement dans ton Google Drive.', 'lien retrouver ouvrir documents bulletins copie sauvegardés rangés où'],
  ['Comment garder dans Drive un bulletin déjà importé ?', 'Active d’abord la copie dans <b>Réglages › Compte › Mes documents</b>. Importe ensuite le bulletin de nouveau avec le <b>bouton +</b>, puis touche « Garder juste une copie dans mon Drive ». Ton contrat ne change pas.', 'ancien anciens documents réimporter copie sauvegarder google'],
  ['Si je supprime un contrat, son bulletin disparaît-il de mon Drive ?', 'Non. 507 ne supprime jamais rien dans ton dossier « 507 », même si tu effaces tes données dans l’appli. Pour enlever un document, supprime-le toi-même dans Google Drive.', 'effacer supprimé document dossier copie google'],
  ['Puis-je déplacer ou renommer mes documents dans Drive ?', 'Oui, 507 les retrouve quand même. Si tu supprimes un bulletin, 507 ne peut plus l’ouvrir. Pour le remettre, importe-le de nouveau, touche « Ouvrir quand même », puis enregistre.', 'ranger classer dossier supprimer bulletin introuvable google'],
  ['Comment arrêter la copie de mes documents ?', 'Dans <b>Réglages › Compte › Mes documents</b>, éteins « Garder une copie de mes documents », ou seulement un type de document. Ce qui est déjà copié reste dans ton Drive.', 'désactiver couper enlever google drive sauvegarde'],
  ['Je vends ou je prête mon téléphone, comment retirer mes données ?', 'Connecté à Google : dans <b>Réglages › Compte</b>, touche <b>Déconnecter et retirer mes données de cet appareil</b>. 507 vérifie d’abord que tout est dans ton Google Drive. Rien n’y est effacé : reconnecte-toi pour tout retrouver.</p><p>Sans compte Google : garde un fichier avec <b>Réglages › Compte › Télécharger la sauvegarde</b>, puis <b>Réglages › Compte › Effacer mes données</b>. Attention, le bouton <b>Déconnecter</b> seul laisse tes données sur l’appareil.', 'se déconnecter vendre donner prêter partager ordinateur sécurité vie privée'],
  ['Comment effacer mes données ?', 'Va dans <b>Réglages › Compte › Effacer mes données</b> : le bouton rouge en bas de la page, juste au-dessus de « Quoi de neuf ? ». 507 te propose d’abord de télécharger une sauvegarde, puis te demande d’écrire le mot EFFACER : rien ne peut partir par erreur. Si tes contrats sont dans Google Agenda, le calendrier « 507 » est supprimé aussi, après une deuxième confirmation. Pendant 7 jours, <b>Revenir à avant l’effacement</b> remet tes données, sur le même appareil, mais pas ce calendrier. Pour tout enlever aussi de ton compte Google, suis la <a href="./confidentialite.html" target="_blank" rel="noopener">page de confidentialité</a>.', 'supprimer tout effacer réinitialiser remettre à zéro rgpd'],
 ]],
 ['Contrats et heures', [
  ['Quand faut-il ajouter un contrat ?', 'Dès que le travail est prévu, même s’il n’est pas encore fait. 507 s’en sert pour prévoir tes heures, tes revenus et tes droits.'],
  ['Pourquoi toutes mes heures ne sont pas comptées ?', 'France Travail applique des plafonds : 10 h par jour, 48 h par semaine et 208 h par mois. Dans <b>Admin › France Travail</b>, les heures au-delà sont en hachuré. Les factures et les contrats au régime général ne comptent pas, sauf les cours donnés.'],
  ['Combien d’heures vaut un cachet ?', 'Un cachet compte pour 12 h. 507 compte un cachet par jour : pour deux représentations le même jour, mets 2 dans « Cachets ».', 'artiste musicien comédien'],
  ['J’ai des cachets et des répétitions payées à l’heure. Comment les noter ?', 'Dans le même contrat, indique tes cachets, puis ajoute les répétitions dans <b>Heures en plus des cachets</b>.'],
  ['Les cours que je donne comptent-ils ?', 'Oui, dans une école agréée : 70 h au plus sur 12 mois, 120 h à partir de 50 ans. Dans la fiche, choisis « régime général », puis active <b>J’y donne des cours</b>.'],
  ['Comment 507 calcule les heures sup., la nuit et le dimanche ?', 'Avec la convention de l’employeur et tes horaires jour par jour. Le <b>Détail du brut calculé</b> montre chaque ligne. Sans horaires, ton total d’heures est réparti à parts égales sur les jours.', 'supplémentaires majoration férié dimanche'],
  ['Comment changer le salaire de base ou la convention ?', 'Dans le contrat, touche le <b>crayon</b> à côté de « Convention », sous le nom de l’employeur. Ces réglages servent ensuite à tes prochains contrats chez lui.'],
  ['Comment saisir vite un contrat qui revient souvent ?', 'Dans l’<b>Agenda</b>, touche <b>Dupliquer</b> sur le contrat, puis change les dates.', 'copier recopier'],
  ['J’ai supprimé un contrat par erreur. Comment le retrouver ?', 'Touche <b>Annuler</b> dans le message qui s’affiche juste après. S’il a disparu, passe par <b>Réglages › Compte › Copies de secours</b>.'],
 ]],
 ['Fiches de paie et virements', [
  ['Le brut estimé est différent de ma fiche de paie. Pourquoi ?', 'Tant que tu n’as pas ta fiche de paie, 507 calcule un brut approximatif, avec le salaire de base et la convention de l’employeur. Un petit écart est normal.</p><p><b>L’écart est grand ?</b> Vérifie ces deux réglages : dans le contrat, touche le <b>crayon</b> à côté de « Convention ».</p><p><b>Tu as reçu ta fiche de paie ?</b> Ouvre le contrat, puis le bloc <b>Fiche de paie</b>. Touche <b>Importer un bulletin de paie</b> ou recopie les montants. 507 utilise alors les vrais montants dans tes revenus et tes impôts, à la place du calcul approximatif.'],
  ['Quels documents puis-je importer, et où ?', 'Touche le <b>+</b>, puis « Importer un document ». 507 reconnaît un bulletin de salaire, le justificatif de déclaration mensuelle ou la notification de droits France Travail, et l’attestation de paiement Congés Spectacles, en PDF ou en capture d’écran. Pour un bulletin, il retrouve le contrat ; s’il n’est pas certain, il te demande lequel c’est.', 'importer pdf capture screenshot document bulletin attestation notification bouton plus contrat doublon'],
  ['Mon bulletin est mal lu. Que faire ?', 'Prends le <b>PDF</b> plutôt qu’une capture d’écran si tu l’as : il est plus sûr à lire. Tu peux aussi corriger chaque montant à la main avant d’enregistrer.', 'fiche de paie import photo'],
  ['J’ai une seule fiche de paie pour plusieurs contrats. Comment faire ?', 'Ouvre un des contrats et remplis sa fiche de paie avec les montants du bulletin. Ensuite, ouvre chacun des autres contrats et choisis <b>Payé avec un autre contrat</b> dans le bloc Fiche de paie. La paie n’est comptée qu’une fois.', 'fiche de paie'],
  ['Que veulent dire les couleurs des virements ?', '<b>Gris</b> : virement à saisir. <b>Orange</b> : bulletin à compléter. <b>Rouge</b> : le montant reçu ne correspond pas. <b>Vert</b> : tout est bon.'],
  ['Comment noter mes congés spectacles ?', 'Dans <b>Admin › Congés Spectacles</b>, importe l’attestation de paiement Audiens ou ajoute le relevé à la main. 507 estime aussi tes prochains congés : environ 10 % de tes bruts d’avril à mars.', 'audiens vacances'],
 ]],
 ['France Travail et tes droits', [
  ['Pourquoi mes droits ne s’affichent pas ?', 'Il manque ta notification de droits. Importe son PDF ou recopie-la dans <b>Admin › France Travail</b>. Tu la trouves dans ton espace France Travail, rubrique Mes courriers.', 'notification admission are allocation'],
  ['Quand dois-je m’actualiser ?', 'Du 28 du mois (26 en février) au 15 du mois suivant, sur le site de France Travail. <b>Accueil › Déclarer</b> te donne chaque montant prêt à copier. 507 n’envoie rien à ta place.', 'actualisation déclaration mensuelle pôle emploi chômage'],
  ['France Travail m’a versé un autre montant que prévu. Que faire ?', 'Recopie ton avis de paiement dans la carte France Travail, en haut du mois dans l’<b>Agenda</b>. 507 utilise alors les vrais montants à la place de son calcul, et te dit si le montant par jour est différent de celui de ton droit.', 'are allocation chômage pôle emploi avis de paiement'],
  ['C’est quoi, la date anniversaire ?', 'Le jour où France Travail regarde si ton droit peut être renouvelé. C’est un an après la fin du dernier contrat pris en compte pour ton droit actuel. Il te faut 507 heures à cette date.', 'renouvellement réadmission'],
  ['Pourquoi certains jours ne sont pas payés ?', 'France Travail retire des jours chaque mois où tu travailles. Il retire aussi, au début d’un droit, quelques jours d’attente et les jours de <b>franchise</b> : des jours sans allocation, calculés d’après tes salaires et tes congés payés.</p><p><b>Admin › France Travail</b> montre la franchise qu’il te reste.', 'carence are allocation chômage'],
  ['Dois-je demander un examen anticipé ?', 'L’examen anticipé, c’est demander à France Travail de renouveler tes droits avant ta date anniversaire, dès que tu as refait 507 heures.</p><p><b>L’avantage :</b> un nouveau droit démarre plus tôt. C’est surtout intéressant si ton montant par jour augmente.</p><p><b>Le risque :</b> France Travail peut te demander de rembourser une partie de ce qu’il t’a déjà versé.</p><p><b>Pour choisir :</b> <b>Admin › France Travail › Simuler un examen anticipé</b> compare « attendre » et « demander maintenant », avec le montant par jour, la date de début et la somme à rembourser.', 'renouvellement réadmission'],
  ['France Travail me réclame un trop-perçu. Que faire ?', 'C’est de l’argent versé en trop, que tu dois rembourser. Ça arrive surtout au renouvellement de tes droits : ton ancien droit prévoyait des jours non payés (la franchise), et ceux qui n’ont pas encore été retirés sont à rembourser.</p><p>Note le montant demandé dans <b>Admin › France Travail › Saisir un trop-perçu</b> : 507 en tient compte dans tes allocations.'],
  ['Et si je n’ai pas 507 heures ?', 'Dans <b>Admin › France Travail › Prochain droit</b>, touche la question du bas. La clause de rattrapage peut, sous conditions, prolonger ton allocation de 6 mois au plus.'],
  ['Maladie, maternité : que faire dans 507 ?', 'Touche <b>+ › Arrêt ou congé</b>. 507 montre ce que l’arrêt change pour tes 507 heures : selon le cas, il ajoute 5 h par jour ou allonge ta période de 12 mois. Préviens aussi France Travail.', 'arrêt accident paternité congé naissance'],
 ]],
 ['Impôts et auto-entreprise', [
  ['Où changer mon taux d’impôt ?', 'Dans <b>Admin › Taux d’impôt</b>. Ajoute chaque nouveau taux avec sa date : les mois d’avant gardent l’ancien.', 'prélèvement à la source'],
  ['C’est quoi, l’impôt « non prélevé » ?', 'Chaque mois, une partie de ton impôt est retirée de tes paies et de tes allocations : c’est l’impôt prélevé. Si ces retraits ne suffisent pas à payer tout l’impôt de l’année, il reste une somme à payer : c’est l’impôt non prélevé.</p><p><b>Quand la payer ?</b> L’année suivante. Tu fais ta déclaration au printemps, les impôts calculent ce qu’il reste, puis le prélèvent sur ton compte bancaire à partir de septembre.</p><p><b>Exemple :</b> ton impôt 2026 est de 1 000 €, et 800 € ont déjà été retirés. Il te reste 200 € à payer en 2027.'],
  ['Je verse moi-même de l’impôt en plus. Où le noter ?', 'Note-le dans <b>Admin › Taux d’impôt › Mes versements libres</b>. Il est déduit de ton reste à payer.'],
  ['507 m’aide-t-elle pour ma déclaration d’impôt ?', 'Oui, toute l’année. Dans <b>Finances › Impôts</b>, « Préparer ma déclaration » te donne le salaire imposable de chaque employeur, à comparer avec ta déclaration pré-remplie, et tes allocations.'],
  ['Que veut dire le panneau orange dans ma déclaration ?', 'Il manque un bulletin de cet employeur. Le montant en gris additionne seulement les bulletins déjà saisis : ne le déclare pas. Touche « Ajouter » pour remplir ceux qui manquent.', 'alerte triangle incomplet bulletin manquant gris provisoire'],
  ['Pourquoi une paie de décembre est comptée l’année suivante ?', 'Pour l’impôt, c’est la date de paiement qui compte. Un contrat de décembre payé en janvier se déclare avec l’année de janvier.'],
  ['Je suis aussi auto-entrepreneur. Où noter mes factures ?', 'Touche <b>+ › Facture</b>. 507 retire tes cotisations et compte la facture dans tes revenus. Ses heures ne comptent pas pour tes 507 heures.', 'micro-entreprise facture urssaf'],
  ['Pourquoi ma facture n’est pas dans le total du mois ?', 'Une facture compte dans le mois où elle est payée, pas dans celui de la mission. Dans l’<b>Agenda</b>, sa tuile est donc pâlie dans le mois de la mission, et normale dans celui du paiement. Sans date de paiement, 507 la compte à la fin de la mission.', 'auto-entrepreneur micro-entreprise brut heures grisée estompée pâle différent faux erreur'],
  ['Comment envoyer mon année à un comptable ?', '<b>Finances › Récapitulatif</b> télécharge toute ton année en PDF ou en tableur.', 'export excel csv bilan'],
  ['Comment exporter mon année en PDF ?', 'Dans l’onglet <b>Finances</b>, choisis l’année en haut, puis va tout en bas, dans <b>Finances › Récapitulatif</b>, et touche <b>Télécharger le PDF</b>.', 'exporter export enregistrer imprimer récapitulatif bilan banque logement dossier fichier'],
 ]],
 ['Agenda et réglages', [
  ['Comment voir mes contrats dans l’agenda du téléphone ?', 'Connecte-toi avec Google, puis active l’envoi dans <b>Réglages › Compte › Google Agenda</b>. Tes contrats arrivent dans un calendrier « 507 » à part, sans aucun montant.', 'calendrier synchronisation iphone google agenda'],
  ['Mes contrats n’arrivent pas dans mon agenda. Que faire ?', 'Vérifie que l’envoi est activé dans <b>Réglages › Compte › Google Agenda</b>. Ton téléphone se met ensuite à jour à son rythme : attends quelques minutes.', 'calendrier synchronisation iphone'],
  ['Comment passer en mode sombre ?', 'Dans <b>Réglages › Compte › Apparence</b>, choisis Clair, Sombre ou Automatique.', 'noir nuit thème couleur apparence'],
  ['Pourquoi 507 me demande de me reconnecter à Google ?', 'La reconnexion automatique n’a pas marché. Touche <b>Se connecter avec Google</b> pour reprendre la sauvegarde. Hors ligne, tes saisies restent sur ton appareil.', 'connexion déconnecté drive'],
 ]],
];
// Chemins cliquables : un texte en gras égal à une clé devient un lien. [où, onglet, bloc à montrer (sélecteur, ou « = » et son titre)]
// où : 'r' Réglages, 'n' nouvelle fiche, sinon le nom de la page. Un bouton ou un titre renommé : corriger aussi ici.
const FAQ_VA = {
  'Réglages › Compte': ['r', 'compte'],
  'bouton +': ['n', 'ctt'], '+ › Arrêt ou congé': ['n', 'arr'], '+ › Facture': ['n', 'fac'],
  'Accueil': ['home'], 'Accueil › Déclarer': ['home', '', '#car'], 'Agenda': ['agenda'], 'Finances › Récapitulatif': ['revenus', '', '=Récapitulatif'],
  'Admin › France Travail': ['droits', 'ft'], 'Admin › France Travail › Prochain droit': ['droits', 'ft', '=Prochain droit'], 'Admin › France Travail › Saisir un trop-perçu': ['droits', 'ft', '[data-a=tropEdit]'],
  'Admin › France Travail › Simuler un examen anticipé': ['droits', 'simu'], 'Admin › Taux d’impôt': ['droits', 'fisc'], 'Admin › Taux d’impôt › Mes versements libres': ['droits', 'fisc', '=Mes versements libres'], 'Admin › Congés Spectacles': ['droits', 'cs'],
  'Réglages › Compte › Installer l’appli': ['r', 'compte', '[data-a=instHow]'], 'Réglages › Compte › Télécharger la sauvegarde': ['r', 'compte', '[data-a=bkFile]'], 'Réglages › Compte › Restaurer depuis un fichier': ['r', 'compte', '[data-a=bkOpen]'],
  'Réglages › Compte › Copies de secours': ['r', 'compte', '[data-a=secours]'], 'Réglages › Compte › Google Agenda': ['r', 'compte', '=Google Agenda'], 'Réglages › Compte › Mes documents': ['r', 'compte', '=Mes documents'], 'Réglages › Compte › Effacer mes données': ['r', 'compte', '[data-a=effacer]'], 'Réglages › Compte › Apparence': ['r', 'compte', '=Apparence'],
};
const faqLiens = h => h.replace(/<b>([^<]+)<\/b>/g, (m, t) => FAQ_VA[t] ? '<a role="button" data-a="faqVa" data-va="' + esc(t) + '">' + t + '</a>' : m);
function faqVa(L, t) {
  const [ou, tab, bloc] = FAQ_VA[t] || []; if (!ou) return;
  if (ou === 'n') { const N = openFiche(null); if (tab !== 'ctt') { N.act('fkind', {dataset: {v: tab}}); N.F.s0 = brSig(N.F); } return; } // s0 : une fiche ouverte puis fermée ne laisse pas de brouillon
  let R = null;
  if (ou === 'r') { U.regTab = tab; R = LAYERS.find(x => x.kind === 'settings'); if (R) { closeLayer(L); drawLayer(R, true); } else { openSettings(); R = LAYERS[LAYERS.length - 1]; } } // Retour ramène à la question
  else { if (ou === 'revenus') { S.p.revTab = 'rev'; changed(true); CACHE = CAPC = null; } go(ou, tab ? {droitsTab: tab} : {}); }
  if (bloc) setTimeout(faqMontre, 350, R, bloc); // une fois la page en place
}
// fait défiler jusqu'au bloc et l'entoure un instant
function faqMontre(R, bloc) {
  const z = R ? R.el : $('#page'), e = !z ? null : bloc[0] === '=' ? [...z.querySelectorAll('.card')].find(c => { const h = c.querySelector('h3,.ct>span'); return h && h.textContent.startsWith(bloc.slice(1)); }) : z.querySelector(bloc);
  if (!e || !e.isConnected) return;
  e.classList.add('fqm'); e.scrollIntoView({block: e.offsetHeight > innerHeight * .6 ? 'start' : 'center'}); setTimeout(() => e.classList.remove('fqm'), 2200);
}
const faqN = () => FAQ.reduce((s, [, l]) => s + l.length, 0);
function openFaq() {
  if (LAYERS.some(x => x.kind === 'faq')) return;
  const L = {kind: 'faq', q: '', op: new Set(), // op : questions dépliées, gardées si la fenêtre est redessinée (synchro)
    html: () => { let i = 0; return sheet({title: 'Questions fréquentes', back: true, cls: 'faq', body: '<div class="srch">' + LOUPE_I + '<input class="inp" data-f="q" autocomplete="off" placeholder="Chercher un mot" aria-label="Chercher dans les questions" value="' + esc(L.q) + '"></div><p class="sub" data-vide hidden>Aucune question ne contient ces mots. Essaie un autre mot, ou lis la notice : Réglages › Compte › Lire la notice d’utilisation.</p>' +
      FAQ.map(([g, l]) => '<section><h3 class="vh">' + g + '</h3><div class="card">' + l.map(([q, r, m]) => '<details data-i="' + i + '" data-m="' + (m || '') + '"' + (L.op.has(i++) ? ' open' : '') + '><summary>' + q + '</summary><p>' + faqLiens(r) + '</p></details>').join('') + '</div></section>').join('')}); },
    after: () => faqFiltre(L),
    act: (n, el) => { if (n === 'faqVa') faqVa(L, el.dataset.va); },
    input: el => { L.q = el.value; faqFiltre(L); }};
  openLayer(L);
}
// chaque mot tapé doit se trouver dans la question, la réponse ou les autres mots ; le pluriel ne compte pas (cachets = cachet)
function faqFiltre(L) {
  const M = sugNorm(L.q).replace(/’/g, "'").split(/\s+/).filter(Boolean).map(m => m.length > 3 ? m.replace(/[sx]$/, '') : m); let n = 0;
  L.el.querySelectorAll('section').forEach(s => { let k = 0; s.querySelectorAll('details').forEach(d => { const t = sugNorm(d.textContent + ' ' + d.dataset.m).replace(/’/g, "'"), ok = M.every(m => t.includes(m)); d.hidden = !ok; if (ok) k++; }); s.hidden = !k; n += k; });
  L.el.querySelector('[data-vide]').hidden = n > 0;
}
document.addEventListener('toggle', e => { const d = e.target, L = d.matches && d.matches('.faq details') && layerOf(d); if (L) L.op[d.open ? 'add' : 'delete'](+d.dataset.i); }, true);
