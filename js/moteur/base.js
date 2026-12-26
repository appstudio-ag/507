'use strict'; // 507 · Moteur : constantes, « Quoi de neuf », dates (jours UTC), nombres et formats, version (APP_V), données S, minima.json, paramètres datés, conventions (voir CARTE.md)
// ===================================================================
// Intermittence — moteur (données, stockage, calculs). Aucun accès DOM.
// ===================================================================
const LSKEY = 'intermittence2';
// V21 mode test : appli vide, rien n'est lu ni écrit dans les données de l'appareil, ni sur le Drive ; tout s'efface en quittant
const TEST = (() => { try { return sessionStorage.getItem('507-test') === '1'; } catch (e) { return false; } })();
// V21 « Quoi de neuf ? » (page de connexion, Réglages) : seulement ce qui change pour l'utilisateur, sans les corrections
const NEWS = {v: '24.42', items: [
  ['L\'Accueil montre d\'abord ce qu\'il te reste à faire', 'Dans le carrousel, les rappels passent devant : horaires, actualisation, arrêt, avis France Travail, impôts. Une fois faits ou hors délai, ils laissent la place au graphique de tes 507 heures. Pendant la déclaration des revenus, touche « C\'est déclaré » pour arrêter le rappel.'],
  ['Avis France Travail : un rappel', 'En début de mois, quand France Travail envoie les avis de paiement, une page du carrousel te rappelle de remplir le tien si 507 attend une ARE. Elle disparaît une fois l\'avis rempli.'],
  ['« Franchises restantes » au pluriel', 'Dans Admin › France Travail, le titre s\'accorde avec le nombre de jours : au singulier seulement s\'il n\'en reste qu\'un.'],
  ['Questions fréquentes plus légères', 'Les chemins à toucher restent en bleu, mais ne sont plus soulignés.'],
  ['Effacer tes données, sans risque d\'erreur', 'Dans Réglages › Compte, juste au-dessus de « Quoi de neuf ? », « Effacer mes données » est maintenant un vrai bouton rouge. 507 propose d\'abord une sauvegarde, puis il faut écrire le mot EFFACER. Pendant 7 jours, tu peux revenir en arrière sur le même appareil.'],
  ['Questions fréquentes', 'Une question sur l\'appli ? Sur l\'Accueil, le « ? » ouvre aussi les questions fréquentes, avec une recherche. Touche un chemin, comme « Réglages › Compte », pour y aller directement. Elles sont aussi dans Réglages › Compte.'],
  ['Bulletin plus grand sur téléphone', 'Quand le bulletin s\'affiche au-dessus de la fiche, la barre noire disparaît : il reste deux boutons ronds, plein écran et fermer.'],
  ['Virements : capsule plus simple', 'Sur l\'Accueil, la capsule du bloc Virements affiche le mois et l\'année dans la même écriture, par exemple « contrats déc. 2026 ».'],
  ['Deuxième page : plus de question inutile', 'Quand tu ajoutes une page à un bulletin, 507 ne te prévient que si elle vient clairement d\'un autre bulletin ou d\'un autre document.'],
  ['Deuxième page : 507 vérifie que c\'est la bonne', 'Quand tu ajoutes une page à un bulletin, 507 compare l\'employeur, les dates et les montants. Une page d\'un autre bulletin est refusée et ta fiche ne change pas. Et seule la nouvelle page est lue : c\'est plus rapide.'],
  ['Il manque une page au bulletin ? 507 te le dit', 'Quand tu importes la capture d\'un bulletin de plusieurs pages, 507 repère qu\'il en manque une (« Page 1/2 », net imposable et date absents…), même si ce n\'est pas écrit sur le bulletin, te dit ce qu\'il n\'a pas trouvé et te propose d\'ajouter la page. Tu peux aussi continuer sans.'],
  ['Captures lues plus vite', 'La lecture d\'une capture d\'écran prend nettement moins de temps, avec les mêmes vérifications et les mêmes montants qu\'avant. L\'écran de chargement est aussi plus fluide.'],
  ['Un écran de chargement pour les captures', 'Quand tu importes une capture d\'écran, l\'appli se floute et ta capture s\'affiche au centre : elle devient nette au fil de la lecture, avec une barre et un pourcentage. « Annuler » arrête la lecture. Pareil pour un PDF scanné.'],
  ['Captures de bulletins : mieux lues', 'Quand tu importes une capture d\'écran, 507 relit de près chaque ligne utile du bulletin : la date de règlement, le net avant impôt, le net imposable et le net payé se remplissent plus souvent, et au bon endroit. Si la case « Date de paiement » est vide sur le bulletin, la fiche te le dit. La lecture prend quelques secondes de plus.'],
  ['Les champs sous les yeux dès l\'ouverture', 'Sur téléphone, après la lecture d\'un PDF ou d\'une capture, la fiche s\'ouvre directement sur les champs à vérifier, plus serrés : tu n\'as plus à faire défiler.'],
  ['Un appui pour voir, deux pour modifier', 'Sur téléphone, touche un champ rempli avec le PDF : la visionneuse se place sur sa valeur, sans ouvrir le clavier. Touche-le encore pour le modifier. Un champ vide, ou dont la valeur n\'est pas dans le PDF, ouvre le clavier dès le premier appui.'],
  ['Le bulletin et la fiche en même temps', 'Sur téléphone, le PDF lu s\'affiche en haut et la fiche en bas. Touche un montant : le PDF va à sa valeur, en orange, même avec le clavier ouvert. Glisse la barre pour agrandir l\'un ou l\'autre ; la croix range le PDF, qui n\'est toujours pas enregistré. À l\'importation, « Fichier PDF » passe avant « Capture d\'écran ».'],
  ['Bulletins aux dates courtes : heures et dates lues', 'Sur les bulletins qui écrivent l\'année en deux chiffres (18/04/26), les jours du contrat, la date de règlement et les heures se remplissent maintenant tout seuls et sont repérés dans le PDF. Pour un contrat déjà enregistré, importe de nouveau son bulletin.'],
  ['Virements : l\'année des contrats', 'Sur l\'Accueil, le bloc Virements indique aussi l\'année à côté du mois, par exemple « contrats déc. 2026 ».'],
  ['Montants de plus de 1 000 € surlignés dans le PDF', 'Sur certains bulletins, un brut ou un net imposable de plus de 1 000 € était lu, mais pas surligné dans le PDF affiché avec la fiche. C\'est corrigé. Si ton net imposable est proche de 2 000 €, vérifie dans tes contrats déjà enregistrés qu\'il est entier (1 964 €, et pas 964 €).'],
  ['Heures supplémentaires : plus d\'avertissement', 'Quand un bulletin parle d\'heures supplémentaires et pas d\'heures de dépassement, la fiche n\'affiche plus d\'avertissement. Pour un contrat déjà enregistré, lis de nouveau son bulletin.'],
  ['Bulletins de deux pages et date de règlement', 'Un bulletin de deux pages est lu en entier : le net imposable et la date de règlement, écrits en page 2, se remplissent tout seuls, et la date est repérée dans le PDF. Quand tu touches le champ vide, la date qui s\'affiche est maintenant bien enregistrée avec la fiche. S\'il manque ces deux valeurs dans un contrat, importe de nouveau son bulletin.'],
  ['Virements : la saisie ne se coupe plus', 'Pendant que tu tapes un montant, la synchronisation avec Google Drive ne redessine plus la page : tu peux le saisir en entier, d\'un seul coup. Si tu as saisi des virements sur ordinateur, vérifie que les derniers montants sont complets.'],
  ['Réglages : « Tout effacer » retiré', 'Le bouton « Tout effacer » n\'est plus dans les Réglages, pour éviter de perdre tes données par erreur. La page de confidentialité explique comment effacer tes données toi-même.'],
  ['Employeurs d\'essai oubliés', 'Un employeur sans aucun contrat n\'est plus gardé en mémoire. Si tu annules ou supprimes son seul contrat, il redevient un nouvel employeur, et 507 te redemande son salaire de base la prochaine fois.'],
  ['Artistes : au cachet ou à l\'heure', 'Dans un contrat d\'artiste, choisis « au cachet » ou « à l\'heure ». Au cachet, 507 te demande le prix du cachet et compte un cachet par jour, que tu peux changer. Des horaires plus longs ne changent pas le prix du cachet, sauf pour un comédien de télévision dès la 10e heure. Ton choix est gardé pour l\'employeur. Dans tes anciens contrats d\'artiste, vérifie que le nombre de cachets est rempli.'],
  ['Avis France Travail : où lire les 3 valeurs', 'Dans l\'Agenda, touche la carte France Travail. Chaque champ a son « ? » : une image te montre où lire les jours, le net ou l\'impôt sur ton avis de paiement.'],
  ['Prestataires : deux branches', 'La convention des prestataires a maintenant deux choix : audiovisuel et cinéma, ou spectacle vivant et événement. Les majorations ne sont pas les mêmes. Si un employeur fait des concerts, du théâtre ou des événements, change sa convention avec le crayon, sous son nom, dans la fiche du contrat.'],
  ['Artistes de télévision', 'Le brut estimé d\'un artiste suit ses propres règles, et plus celles des techniciens. Dans la fiche, indique si tu es musicien, et si l\'émission est enregistrée, une fiction ou en direct.'],
  ['Un logo par sujet', 'Virements, Heures, France Travail, Impôts et Congés Spectacles ont chacun leur logo et leur couleur, les mêmes sur l\'Accueil et dans leurs pages. Dans les graphiques, les congés spectacles passent en bleu canard et les indemnités d\'arrêt en vert.'],
  ['Mode sombre', 'Plus agréable la nuit et sur un plateau. Dans Réglages › Compte, « Apparence » : clair, sombre, ou automatique, comme ton téléphone.'],
  ['Et si je n\'ai pas 507 h ?', 'Dans Admin › France Travail, sous « Prochain droit », 507 explique la clause de rattrapage (jusqu\'à 6 mois d\'allocation en plus) et vérifie si tu as les heures demandées. Les heures de plus de 12 mois sont comptées aussi, quand elles peuvent servir.'],
  ['Les cours que tu donnes', 'Dans un contrat au régime général, « J\'y donne des cours » fait compter ces heures pour tes 507 h : 70 h au plus, 120 h à partir de 50 ans.'],
  ['Avis de paiement et droit comparés', 'Si France Travail te verse au moins 0,50 € par jour de plus ou de moins que ta notification, 507 te le dit dans Droit en cours. Quelques centimes d\'écart ne déclenchent plus d\'alerte. La hausse du 1er juillet est appliquée quand il y en a une.'],
  ['Congés Spectacles : combien et quand', 'Dans Admin › Congés Spectacles, l\'estimation de tes congés de l\'année (avril à mars) et les dates pour les demander.'],
  ['Factures à l\'actualisation', 'Tes factures payées dans le mois sont prêtes à recopier pour France Travail : les dates, les heures et le montant, sur une ligne.'],
  ['Congé de naissance : la bonne date', 'L\'Accueil te rappelle de prévenir France Travail un mois avant le congé supplémentaire de naissance (15 jours s\'il suit un congé de paternité).'],
  ['Raccourcis sur l\'icône', 'Sur Android, garde le doigt appuyé sur l\'icône de 507 : nouveau contrat, horaires du jour ou virement, en un geste.'],
  ['Barèmes officiels datés', 'Dans Réglages › Calculs, chaque montant officiel utilisé par 507 est affiché avec sa date : SMIC, plafonds, CSG, impôt, conventions.'],
  ['Installer 507 : les bonnes étapes', 'Sur iPhone, les étapes suivent ta version d\'iOS, car le bouton Partager a changé de place. Sur ordinateur, 507 explique maintenant comment l\'installer avec Chrome, Edge ou Safari.'],
  ['Toute l\'aide d\'une page', 'Touche le « ? » d\'une page : la première bulle propose « Lire toute l\'aide de cette page ». La notice est à jour aussi.'],
  ['Revenus s\'ouvre plus vite', 'La page Revenus s\'ouvre bien plus vite, surtout quand tu as beaucoup de contrats.'],
  ['Sauvegarde : l\'état réel', 'Dans Réglages › Compte, la sauvegarde indique « Google Drive : à jour » quand c\'est le cas.'],
  ['Plus facile à lire et à toucher', 'Les gris sont un peu plus foncés, et les petits boutons (copier, quitter, fermer une tuile) ont une zone à toucher plus grande. Les dates longues d\'un virement passent sur plusieurs lignes.'],
  ['Accessibilité', 'Un lecteur d\'écran lit maintenant le nom de tous les champs. Avec le réglage « réduire les animations » de ton téléphone, l\'Accueil ne glisse plus.'],
  ['Prochain droit : d\'abord ce qui manque', 'Tant que tu n\'as pas 507 h, Admin › France Travail écrit « Il te manque X h ». Les montants sont en gris, comme une estimation.'],
  ['Prestataires techniques : jours fériés', 'Le brut estimé suit la convention en vigueur depuis avril 2025 : +25 % un jour férié, +100 % le 1er mai, à Noël et le 1er janvier.'],
  ['Télédiffusion : règles revues', 'Heures sup. à +50 % dès la 11e heure du jour ou la 44e de la semaine, nuit à +30 %, et prime de voyage de ½, 1 ou 1,5 journée. Le numéro affiché est le bon : IDCC 3241.'],
  ['Production : fiction, documentaire, décor', 'Dans un contrat, choisis « fiction, docu » si la nuit commence à 20 h ou 22 h, et « Décor, machinerie ou éclairage » pour les majorations de ces métiers. Le lundi de Pentecôte n\'est plus majoré.'],
  ['Actualisation de février', 'En février, l\'actualisation France Travail ouvre le 26. L\'Accueil suit cette date.'],
  ['Moyenne d\'heures la première année', 'Sur l\'Accueil, la moyenne est calculée depuis ton premier contrat, et non plus toujours sur 12 mois.'],
  ['Factures et impôt', 'L\'Accueil écrit « salaires et factures » quand il y en a. Dans Revenus, le tableau par employeur compte aussi l\'impôt des factures : ses totaux sont ceux du tableau par mois.'],
  ['Auto-entrepreneur artisan', 'Maquillage, coiffure, couture, décor : dans Admin › Taux d\'impôt, « Activité artisanale » applique la bonne cotisation formation, 0,3 %.'],
  ['Impôt estimé des longs contrats', 'Un contrat de plusieurs mois est maintenant estimé mois par mois, comme tes fiches de paie.'],
  ['Des copies de secours, jour après jour', 'Un bug, ou des données qui manquent ? Dans Réglages › Compte, « Copies de secours » te permet de revenir à un jour d\'avant le problème, ou de remettre seulement ce qui manque. 507 garde les 7 derniers jours où tu t\'en es servi, puis une copie par mois pendant 3 mois, sur ton appareil et dans ton Google Drive.'],
  ['Actualisation : les contrats sur deux mois', 'Un contrat du 30 novembre au 2 décembre apparaît maintenant dans les deux déclarations, avec sa part : les heures et les cachets faits dans le mois, et le brut au prorata des jours, comme le demande France Travail.'],
  ['Les heures dans le bon mois', 'Quand un contrat est à cheval sur deux mois, ses heures sont rangées d\'après les jours vraiment travaillés. L\'Agenda et l\'Accueil donnent les mêmes chiffres, et la suite du contrat apparaît dans l\'Agenda du mois suivant.'],
  ['507 s\'ouvre tout de suite', 'Même sans réseau ou avec un réseau très faible, l\'appli s\'ouvre avec la version gardée sur ton appareil. Une nouvelle version se prépare derrière et s\'affiche une fois prête. Si Google ne répond pas, tu restes dans 507.'],
  ['Des messages Google plus clairs', 'Google Drive plein, trop de demandes, accès refusé : 507 dit ce qui bloque et quoi faire, au lieu de te demander de te reconnecter.'],
  ['Un récapitulatif qui tombe juste', 'Dans Revenus, le récapitulatif de l\'année a une colonne « Factures », les montants estimés sont précédés d\'un « ~ », et les heures des factures sont comptées à part.'],
  ['Allocation : l\'avis de paiement à saisir', 'Si tu as noté le virement de France Travail sans l\'avis de paiement, la carte Impôt de l\'année te le dit : sans l\'avis, l\'impôt retenu sur ton allocation est compté comme « non prélevé ».'],
  ['Prochain droit : la bonne fin de contrat', 'Une facture ou un contrat au régime général ne change plus la « fin de contrat retenue » de ton prochain droit.'],
  ['Impôts : la date de paiement se lit', 'Dans Revenus › Impôts, la date d\'un contrat payé l\'année suivante a sa propre ligne : elle s\'écrivait par-dessus les montants.'],
  ['Un nouveau logo pour le contrat du jour', 'Sur l\'Accueil, le contrat du jour est maintenant annoncé par une feuille que l\'on signe, à la place du clap de cinéma : 507 s\'adresse à tous les métiers du spectacle.'],
  ['La page Impôts suit le mois', 'Sur l\'Accueil, la page Impôts passe au nouveau mois le 15, jour du prélèvement. Touche le mois pour en choisir un autre : le versement affiché est toujours celui de ce mois.'],
  ['Des boutons à la même hauteur', 'Sur l\'Accueil, dans la page Impôts, les boutons ont maintenant tous la même taille.'],
  ['Un Accueil plus léger', 'Dans le carrousel, touche l\'intitulé pour ouvrir sa page : « France Travail » ouvre tes droits, « Impôts » ouvre le détail de ton impôt. Les raccourcis écrits en bas des pages sont retirés.'],
  ['Versement mensuel : seulement si ton taux n\'est pas transmis', 'Dans Admin › Taux d\'impôt, tu peux programmer un versement mensuel quand ton taux est noté « neutre ». Si ton taux est transmis, tu peux toujours noter un versement libre, et un versement mensuel déjà programmé est mis en pause.'],
  ['Le mois se choisit dans un calendrier', 'Quand tu programmes ou changes ton versement mensuel, tu choisis le mois dans un calendrier, avec l\'année en haut.'],
  ['Suis tes versements libres d\'impôt', 'Tu verses toi-même de l\'impôt, en plus de ce qui est prélevé sur tes bulletins ? Dans Admin › Taux d\'impôt, programme ton versement mensuel ou note un versement. Sur l\'Accueil, page Impôts, le montant est déjà rempli : touche « C\'est prélevé » une fois qu\'il est passé sur ton compte. Dans Revenus › Impôts, 507 le déduit de ton reste à payer.'],
  ['Bulletin : ton taux d\'impôt ne change plus', 'Dans la fiche de paie, 507 garde le taux que tu as saisi dans Admin › Taux d\'impôt et te dit si l\'impôt prélevé sur le bulletin est le bon, s\'il en manque ou s\'il y en a trop. Et « Lire le bulletin PDF » est là dès la création du contrat.'],
  ['Virements : ouverture plus fluide', 'Sur l\'Accueil, « Saisir un virement » et « Replier » ouvrent et referment les tuiles d\'un seul mouvement, sans à-coup.'],
  ['Les vidéos d\'aide sont là', 'Sur l\'Accueil, le bouton « ? » ouvre maintenant toutes les vidéos, classées par thème : installer 507 sur ton téléphone, le démarrage rapide, puis tes contrats, tes droits, tes impôts et ton agenda. Touche une vidéo pour l\'ouvrir dans YouTube.'],
  ['Artiste ou technicien : ton choix est retenu', 'Un nouveau contrat s\'ouvre sur la dernière catégorie que tu as enregistrée. Si tu choisis un employeur que tu connais déjà, il prend celle de ton dernier contrat avec lui. Tu peux toujours la changer en haut de la fiche.'],
  ['La vraie miniature des vidéos', 'Dans les vidéos d\'aide, l\'image affichée reprend maintenant la miniature de YouTube, au format horizontal.'],
  ['« Saisir un virement »', 'Sur l\'Accueil, dans la partie des virements, un bouton « Saisir un virement » remplace « Voir le détail » : il ouvre les tuiles, touche celle de l\'employeur qui t\'a payé. À la même place, « Replier » les referme.'],
  ['Tes horaires du jour en un geste', 'Sur l\'Accueil, « Saisir mes horaires du jour » ouvre directement les horaires d\'aujourd\'hui, sans repasser par le calendrier du contrat. Le lien vers l\'Agenda, devenu inutile, est retiré.'],
  ['Rappel de tes horaires', 'Le rappel de saisie des horaires est maintenant activé pour tous, pour le jour même et pour la veille. Tu peux le désactiver dans Réglages.'],
  ['Vidéo de démarrage rapide', 'Sur l\'Accueil, le bouton « ? » ouvre une nouvelle vidéo qui présente l\'appli en 3 minutes.'],
  ['« dont 2025 » seulement quand il sert', 'Dans le tableau par employeur, cette ligne n\'apparaît que si une colonne affichée a un montant à préciser : net imposable, impôt prélevé ou impôt non prélevé.'],
  ['Contrats payés l\'année suivante', 'Dans le tableau par employeur, une petite ligne en italique (par exemple « dont 2025 ») montre la part du net imposable et de l\'impôt qui vient d\'un contrat travaillé l\'année d\'avant et payé cette année. Elle est déjà comptée dans le montant au-dessus. C\'est aussi écrit dans le contrat, sous la date de règlement.'],
  ['Les mêmes montants d\'impôt partout', 'Dans les tableaux de Revenus, le net imposable et l\'impôt sont maintenant comptés à la date où tu es payé, comme sur ta déclaration : les totaux de l\'année sont ceux de la carte Impôt. Un contrat de décembre payé en janvier compte l\'année suivante. L\'appli te signale aussi une date de règlement trop loin dans le futur.'],
  ['France Travail dans le tableau par employeur', 'Dans Revenus, le tableau par employeur a une ligne France Travail : allocation reçue, net imposable et impôt prélevé. Elle compte dans les totaux, sauf le brut, les heures et les jours. Seuls les montants que tu as saisis y sont.'],
  ['Colonnes par employeur', 'Dans Revenus, le bouton « Colonnes » du tableau par employeur est rangé comme celui du tableau par mois : Activité, Avant impôt, Après impôt, Impôt. Les colonnes du tableau suivent le même ordre. Les montants ne changent pas.'],
  ['Une seule ligne « Impôt non prélevé »', 'Dans Revenus › Impôts, la carte de l\'année réunit sur une seule ligne les bulletins sans prélèvement et ceux prélevés à un taux trop bas. Le reste à payer ne change pas.'],
  ['Le bloc Impôt plus clair', 'Dans Revenus › Impôts, la carte de l\'année montre d\'abord l\'impôt prélevé et le reste à payer estimé. Dessous, chaque ligne explique une partie de ce montant : l\'impôt non prélevé (aucun prélèvement, ou taux trop bas) et l\'impôt estimé. Les calculs ne changent pas.'],
  ['« Impôt prélevé »', 'Dans les tableaux de Revenus, la colonne « Impôt payé » s\'appelle maintenant « Impôt prélevé », à côté de « Impôt non prélevé ». Les montants ne changent pas.'],
  ['Le réel d\'un côté, l\'estimé de l\'autre', 'Dans les tableaux de Revenus, par mois, par année et par employeur, les montants viennent maintenant seulement de ce que tu as saisi : bulletins et allocation reçue. Les contrats sans bulletin ont leur impôt dans une nouvelle colonne, « Impôt estimé ». Le résumé et le graphique comptent toujours les estimations.'],
  ['« Impôt non prélevé »', 'Dans les tableaux de Revenus, la colonne « Solde impôt » s\'appelle maintenant « Impôt non prélevé ». En rouge : ce qu\'il te restera à payer. En vert avec un moins : ce qui a été prélevé en trop. Les calculs ne changent pas.'],
  ['« Voir le détail » de tes virements', 'Sur l\'Accueil, dans la partie des virements, « Voir les tuiles » devient « Voir le détail » : un appui ouvre les virements, « Réduire » les referme.'],
  ['Les centimes dans l\'Agenda', 'Chaque contrat de l\'Agenda affiche maintenant son salaire brut avec les centimes, et chaque facture son montant exact. Le signe « ~ » devant un brut veut dire qu\'il est estimé : il disparaît quand tu saisis le brut du bulletin de paie.'],
  ['Le salaire de base sous l\'employeur', 'Dans un contrat, sous le nom d\'un employeur déjà réglé, tu vois maintenant le salaire de base que tu as saisi et ses heures, par exemple « base 304 € / 8 h ».'],
  ['Salaire de base : la fenêtre revient', 'Tant que le salaire de base d\'un employeur n\'est pas saisi, sa fenêtre s\'ouvre à chaque nouveau contrat chez lui, même si son nom est déjà connu (par exemple après un import).'],
  ['Des pauses plus claires', 'Dans les horaires d\'un contrat, « midi » et « soir » deviennent « Déjeuner » et « Dîner », sous le titre « Pauses décomptées » : une pause cochée est retirée de tes heures. « Perso » reste, avec sa durée en minutes.'],
  ['Chaque compte garde ses données', 'Sur un appareil partagé, se connecter avec un autre compte Google ne reprend plus les employeurs, les contrats ni les montants de la personne précédente. Chacun retrouve les siens, et un nouveau compte commence avec une appli vide.'],
  ['Nouvel employeur, pas à pas', 'Quand tu saisis un employeur pour la première fois, une fenêtre t\'explique quoi remplir : son salaire de base, ses heures par jour et sa convention. Le crayon la rouvre quand tu veux. Les règles de la convention ont leur propre fenêtre.'],
  ['Une fiche sans croix', 'En haut d\'un contrat, d\'une facture ou d\'un arrêt, la croix disparaît : tu sors avec « Enregistrer » ou « Annuler ».'],
  ['Des bulles d\'information plus visibles', 'Les explications passent sur un bleu plus soutenu, entouré d\'un liseré foncé, pour ne plus se confondre avec le fond de l\'appli.'],
  ['France Travail ou impôts, en un coup d\'œil', 'Sur l\'Accueil, chaque page du carrousel porte maintenant une icône et un nom : France Travail, impôts ou contrat du jour.'],
  ['Un fond plus doux', 'Le fond de l\'appli passe du gris à un bleu très pâle, et une ombre légère détache les tuiles.'],
  ['Le menu d\'aide reste ouvert', 'Dans un navigateur, quand 507 n\'est pas installée, le menu du bouton « ? » pouvait se refermer tout seul. C\'est corrigé.'],
  ['Des vidéos d\'aide', 'Sur l\'Accueil, le bouton « ? » propose maintenant de courtes vidéos, classées par thème, en plus de la visite guidée. Touche une vidéo pour l\'ouvrir dans YouTube.'],
  ['Prime de voyage à jour', 'En production audiovisuelle, la prime de voyage suit maintenant la grille officielle : 64,06 € par trajet depuis le 1er juillet 2025, au lieu de 57,77 €. Chaque contrat prend le montant en vigueur à sa date. Tes contrats déjà enregistrés gardent leur brut : ouvre la fiche et touche « recalculer » pour le mettre à jour.'],
  ['La notice dans l\'appli', 'La notice d\'utilisation, avec ses captures d\'écran, s\'ouvre depuis la page de connexion et depuis Réglages › Compte. Une fois lue, elle reste disponible sans réseau.'],
  ['Exemple avec des noms inventés', 'Les données d\'exemple ne citent plus aucune vraie société : les employeurs et le prénom affichés sont tous fictifs.'],
  ['Nouvelle adresse de contact', 'Une question sur tes informations ? La page de confidentialité indique maintenant l\'adresse appstudio.ag@gmail.com.'],
  ['Fiche plus légère', 'Une fiche neuve n\'affiche plus d\'avance ce qu\'il faut remplir. Si une information manque, 507 te le dit quand tu touches Enregistrer.'],
  ['Moins de choix dans les fiches', 'En haut d\'une fiche neuve, chaque onglet ne montre plus que ses propres types : trois pour un contrat, aucun menu pour une facture, cinq pour un arrêt. La longue durée (ALD) est une case dans l\'arrêt maladie, et l\'adoption est réunie avec la maternité. Tes arrêts déjà saisis et leurs calculs ne changent pas.'],
  ['Contrat envoyé plus vite', 'Un contrat enregistré part tout de suite vers ton Google Agenda, avant la sauvegarde. Un message te dit quand Google l\'a reçu. Ton téléphone peut mettre plus de temps à l\'afficher.'],
  ['Synchronisation plus sûre', 'Quand Google ne répond pas, 507 n\'attend plus sans fin : elle réessaie toute seule, pour ta sauvegarde comme pour ton agenda.'],
  ['Couleur envoyée tout de suite', 'La couleur choisie dans la fiche d\'un contrat part aussitôt vers ton Google Agenda. Avant, elle attendait que tu fermes la fiche.'],
  ['Les couleurs dans la liste', 'Dans l\'Agenda de 507, un petit rond devant le nom de l\'employeur reprend la couleur que tu lui as choisie pour ton Google Agenda.'],
  ['Missions qui passent minuit', 'Dans ton Google Agenda, une mission de 15h à 1h du matin reste sur le jour où elle commence. La vraie heure de fin est dans la note de l\'événement. Tes heures dans 507 ne changent pas.'],
  ['Une couleur par employeur', 'Si tes contrats vont dans ton Google Agenda, une pastille apparaît à droite du champ Employeur. Touche-la pour choisir la couleur de tous ses événements, passés et à venir.'],
  ['Envoi vers Google Agenda', 'L\'envoi de tes contrats est beaucoup plus rapide et reprend tout seul s\'il est coupé. Les contrats à venir partent en premier, et les Réglages affichent ce qui reste à envoyer.'],
  ['Tes contrats dans ton agenda', 'Dans Réglages › Compte, active « Google Agenda » : tes contrats vont tout seuls dans ton Google Agenda, dans un calendrier « 507 » à part, et suivent tes modifications. Sur iPhone, ils s\'affichent aussi dans Calendrier une fois ton compte Google ajouté : l\'aide te montre comment. Aucun montant n\'est envoyé.'],
  ['Glisser depuis un bouton', 'Sur l\'accueil, dans l\'Agenda, dans Impôts et dans le calendrier d\'un contrat, tu passes au bloc ou au mois suivant même si ton doigt part d\'un bouton. Un simple appui marche comme avant.'],
  ['Rien ne se perd', 'Le bouton Retour du téléphone (ou la touche Échap sur ordinateur) ferme d\'abord la fenêtre ouverte, et un glissement vers la droite ne quitte plus l\'appli. Une fiche fermée sans enregistrer est gardée en brouillon et proposée à la réouverture. Après une suppression, « Annuler » reste affiché quelques secondes. « Tout effacer » propose d\'abord une sauvegarde. Une actualisation ne se note plus avant le 28, et tu peux revenir en arrière.'],
  ['Contrat saisi plus vite', 'Les heures et le brut estimés s\'affichent dès le premier jour touché. Après l\'heure de début, la liste passe toute seule à l\'heure de fin. Tes derniers employeurs sont en tête de liste. En haut d\'une fiche neuve, choisis : contrat, facture, arrêt ou congé.'],
  ['Avant ou après impôt', 'C\'est écrit à côté de chaque revenu, et la page Revenus s\'ouvre après impôt, comme l\'accueil. Dans Admin, l\'onglet Impôts s\'appelle maintenant « Taux d\'impôt ».'],
  ['Retrouver un contrat', 'La loupe, en haut de l\'Agenda, cherche par employeur, production, commentaire ou mois. Dans Revenus › Par employeur, touche un nom pour voir tous ses contrats.'],
  ['Moins d\'alertes', 'Les pastilles orange attendent le mois suivant. Dans Revenus › Par mois, « Tout est payé jusqu\'à… » solde les anciens mois d\'un coup. L\'accueil retient si les tuiles des virements sont ouvertes, et il est plus court : le détail de tes droits est dans Admin › France Travail.'],
  ['Plus facile à lire et à toucher', 'Textes plus grands, gris et orange plus foncés, zones à toucher plus larges. Téléphone tourné, l\'en-tête de l\'Agenda tient sur une ligne. Sur ordinateur, la touche Tab atteint toutes les cartes et tous les liens.'],
  ['Arrêts maladie, congés maternité et paternité', 'Touche le bouton + puis « Arrêt ou congé », et choisis le type en haut à droite de la fiche : maladie (avec une case pour la longue durée, ALD), accident du travail, maternité ou adoption, paternité, naissance. Deux dates suffisent. La fiche montre tout de suite l\'effet sur tes 507 h, ta période de 12 mois et ton allocation. L\'arrêt s\'affiche dans l\'Agenda et dans l\'actualisation chaque mois où il dure, et l\'accueil te rappelle de le déclarer à France Travail.'],
  ['Indemnités journalières', 'L\'appli estime ce que la Sécurité sociale te versera et te dit si tu remplis la condition d\'heures. Quand tu es payé, saisis la date et le montant dans la fiche de l\'arrêt : ils sont comptés dans Revenus, dans Impôts et dans ta déclaration.'],
  ['Arrêts : calculs corrigés', 'Un congé maternité ou d\'adoption, ou une ALD hors contrat, ne fait plus baisser ton allocation : le salaire de référence est recalculé, comme le prévoit la règle. Les jours de carence n\'allongent plus la période, deux arrêts en même temps ne comptent plus double, et un arrêt qui dépasse la fin de ton contrat est bien compté.'],
  ['Saisir un trop-perçu', 'Dans Admin › France Travail, le bouton « Saisir un trop-perçu » est maintenant juste sous « Saisir une notification à la main ». La carte Trop-perçu, avec les montants à rendre, suit juste après.'],
  ['Trop-perçu France Travail', 'Quand un nouveau droit commence, l\'appli estime ce que France Travail peut te demander de rendre : les jours de franchise que l\'ancien droit n\'a pas eu le temps de prendre et, après un examen anticipé, ce qui a été versé depuis le début du nouveau droit. Dans la nouvelle carte Trop-perçu (Admin › France Travail), saisis le montant demandé et choisis : retenu sur tes allocations, ou remboursé par toi en une ou plusieurs fois. Revenus, virements et impôts en tiennent compte.'],
  ['Droits qui se suivent', 'Quand un nouveau droit commence, les allocations de l\'ancien restent comptées dans Revenus, dans Impôts et dans les virements. Une allocation reçue compte aussi, même sans notification enregistrée pour cette période.'],
  ['Corrections', 'Au doigt, passer au champ suivant ou toucher « Enregistrer » marche du premier coup après une saisie. Une saisie faite pendant un envoi vers Google Drive part juste après. Dans l\'Agenda, la pastille verte affiche le net payé, et plus le net avant impôt. La fiche contrat te prévient si un montant est négatif, n\'est pas un nombre, ou si le net payé dépasse le net avant impôt. Après « Tout effacer », l\'appli ne recopie plus un brut estimé dans tes bulletins.'],
  ['Jours travaillés : un jour par contrat', 'Dans Revenus, chaque contrat compte ses jours, même si tu as travaillé pour un autre employeur le même jour. Tu vois ainsi le vrai nombre de jours faits chez chaque employeur.'],
  ['Impôts : taux de chaque année', 'Une année sans taux enregistré affiche « taux inconnu » au lieu d\'un calcul avec un autre taux : ajoute ton taux de l\'époque pour avoir le reste à payer. Avant 2019, plus d\'impôt à payer affiché. Si ton taux est noté « transmis » alors que tes bulletins n\'ont pas d\'impôt prélevé, l\'appli te le demande.'],
  ['Bulletins : bon employeur, montants vérifiés', 'Un bulletin M6 (Métropole Télévision) n\'est plus rattaché à un contrat France Télévision. Les montants lus sur une capture sont vérifiés entre eux ; quand la lecture reste incertaine, la fiche te dit quels montants comparer avec ton bulletin.'],
  ['Justificatif France Travail', 'Un contrat ajouté depuis le justificatif reprend ses heures et son brut. Un écart coché est vraiment corrigé dans le contrat (sauf si le bulletin est saisi : c\'est lui qui compte).'],
  ['Revenu net payé', 'Sur l\'accueil, le revenu net payé est après impôt prélevé et compte les Congés Spectacles.'],
  ['Corrections de calcul et d\'affichage', 'Le brut par heure ne mélange plus les Congés Spectacles ni les factures. Un montant écrit « 1.200,50 » est bien lu. Les taux, notifications et CSG vides ne s\'enregistrent plus. Les bulles d\'aide des colonnes restent dans l\'écran. Une saisie n\'est plus perdue si tu fermes l\'appli juste après.'],
  ['Coupure perso jour par jour', 'Dans les horaires d\'un contrat, la coupure perso se coche maintenant pour chaque jour, à côté des coupures midi et soir. Coche « perso » et saisis sa durée en minutes : elle est retirée des heures de ce jour, en plus des coupures repas cochées.'],
  ['Fiche contrat : champs obligatoires', 'Un contrat ne s\'enregistre plus sans employeur, date et salaire (salaire de base, brut estimé ou brut du bulletin : un seul suffit). Ce qui manque est indiqué au-dessus du bouton Enregistrer. Les arrêts maladie et maternité ne changent pas.'],
  ['Virements le 24', 'L\'accueil passe aux virements du mois en cours dès le 24. Le mois à déclarer à France Travail ne change pas : fenêtre du 28 au 15 du mois suivant.'],
  ['Contrat à la journée ou à la semaine', 'Le choix n\'apparaît dans la fiche que si l\'employeur te fait travailler au moins 5 jours dans la même semaine. Sinon c\'est un contrat à la journée, sans rien à choisir.'],
  ['Calculs France Travail revus avec le guide', 'Allocation plafonnée au maximum officiel par jour. Les heures de formation ne gonflent plus l\'allocation (le PTP compte comme du travail). Franchise congés : 3 jours par mois seulement au-delà de 24 jours. Franchise salaires : répartie sur les mois du droit (8 au plus), jours non pris reportés, salaires du régime général compris. Pas de 2e délai d\'attente dans les 12 mois. Arrêt maladie entre deux contrats : allonge la période de 12 mois au lieu de compter 5 h par jour ; suspension d\'un contrat : 5 h par jour. Contrat en cours à la date anniversaire : examen reporté à la fin du contrat. Régime Alsace-Moselle (1,5 %) pris en compte.'],
  ['Bulletins : nets, dates et jours', 'Quand le net avant impôt et le net à payer ne disent pas la même chose sans impôt prélevé, l\'appli garde celui qui colle avec le net imposable (un 9 lu comme un 0 ne passe plus). La date de paie est lue même écrite en gras serré, et les jours travaillés de la colonne « Dates » (M6) remplissent les jours du contrat. Récapitulatif Congés Spectacles en capture : brut, net avant impôt et net payé vérifiés entre eux (brut − cotisations = net), plus de brut à 29 ni de cotisations patronales prises pour le net.'],
  ['Dates tapées au clavier', 'Une date tapée à la main dans un champ avec calendrier n\'est plus validée au premier chiffre : elle l\'est en quittant le champ ou avec Entrée. Retaper par-dessus une date déjà saisie marche aussi. Une date choisie dans le calendrier est prise tout de suite.'],
  ['Bulletins : surlignage, brut et heures', 'Dans l\'aperçu d\'un bulletin, un montant n\'est plus surligné sur un autre qui finit pareil (8,00 ne tombe plus sur 48,00). Sur une capture, le « Montant brut » d\'un bandeau gris et les heures d\'une ligne de contrat « du … au … » (nombre × taux = montant) sont mieux lus.'],
  ['Dépassement et heures sup.', 'Quand un bulletin a des heures sup. défiscalisées et des heures de dépassement, le champ Dépassement reste vide à l\'import (ce sont les mêmes heures). Le message qui l\'explique reste, en orange, avec le montant lu sur le bulletin.'],
  ['Lecture des captures de bulletins', 'Mieux lus sur une capture : les heures du petit tableau « Brut | Heures » et celles d\'une ligne de contrat, le net imposable du tableau des cumuls, le brut mal lu (repris du montant qui sert de base aux cotisations), les heures supplémentaires dans le dépassement. Le montant « dont évolution de la rémunération » n\'est plus pris pour le net.'],
  ['ARE du mois d\'ouverture', 'Le mois où ton droit commence, seules les heures travaillées à partir de cette date retirent des jours d\'ARE (avant, celles qui ont ouvert le droit en retiraient aussi). Le salaire net non saisi est maintenant estimé à 78 % du brut, plus proche de tes bulletins.'],
  ['Contrat à la semaine', 'Un contrat de 5 jours ou plus dans la même semaine passe tout seul en contrat à la semaine. Tu peux le basculer en contrat à la journée dans la fiche (Rémunération estimée) : l\'appli garde ton dernier choix pour cet employeur et l\'applique à ses prochains contrats.'],
  ['Jauge de TVA', 'Sous la jauge de la franchise de TVA (Réglages › Auto-entreprise), l\'appli indique la somme qu\'il te reste avant le seuil, ou le montant du dépassement une fois le seuil franchi.'],
  ['Bulletins en plusieurs pages', 'Un bulletin sur 2 pages se lit en une fois : choisis ses captures ensemble, ou touche « Ajouter une page à ce bulletin » après la première. Sur téléphone, « Importer » ouvre la galerie (captures et scans) ou tes fichiers (PDF), plus l\'appareil photo.'],
  ['Semaine à forfait', 'Une semaine de 5 jours ou plus chez un employeur se calcule comme sur le bulletin : forfait de 35 h au taux horaire, puis chaque heure sup. à son taux majoré (+25 %, +50 %). Les jours d\'une semaine plus courte gardent le salaire à la journée.'],
  ['Dimanche et jour férié', 'Pour les 3 conventions, un dimanche férié ne cumule plus les deux majorations par défaut : seule la plus forte compte. Modifiable dans Réglages › Conventions.'],
  ['Conventions', 'Les valeurs d\'origine (grisées) des conventions montrent le barème officiel en vigueur, par exemple les nouveaux taux des prestataires techniques.'],
  ['Contrats à la semaine', 'Quand un employeur te fait travailler 5 jours ou plus dans la même semaine (lundi → dimanche), les heures sup. se comptent sur la semaine, dès la 36e heure, selon ta convention. En dessous, elles restent comptées jour par jour. La fiche indique le mode choisi et te laisse le forcer. Taux des prestataires techniques mis à jour (convention 3252).'],
  ['Bulletins d\'avant 2019', 'Pour un contrat d\'avant le prélèvement à la source, la fiche de paie montre « Net à payer » et « Net imposable », comme sur le bulletin de l\'époque. Le net payé prend la même valeur.'],
  ['Captures et PDF scannés', 'Tu peux importer une capture d\'écran ou un scan (bulletin, actualisation, attestation, notification), et un PDF scanné : le texte est lu sur ton appareil, sans rien envoyer. Une photo prise avec l\'appareil ne se lit pas bien. Vérifie chaque montant dans l\'aperçu.'],
  ['Import des actualisations', 'Plus besoin de choisir technicien ou artiste : un cachet sur le document suffit. Les heures et les cachets d\'un même contrat sont lus ensemble, et « effectué 1 cachet » est reconnu.'],
  ['Agenda', 'Le mois (pastille) passe sous la carte heures, jours et brut.'],
  ['Heures sup. comptées une fois', 'Quand un bulletin a des heures sup. défiscalisées, ses lignes de dépassement ne sont plus comptées en plus : ce sont les mêmes heures. Un avertissement le signale dans la fiche.'],
  ['Contrat du jour', 'Le jour où tu travailles, une carte de l\'accueil rappelle ton contrat, avec un bouton pour saisir tes horaires et un lien vers l\'Agenda. En option (Réglages) : un rappel des horaires d\'hier.'],
  ['Agenda plus clair', 'Un trait par contrat dans chaque jour du calendrier, tous les jours d\'un contrat marqués, calendrier plus compact, glisser sur l\'en-tête pour changer de mois.'],
  ['Tableaux de revenus', 'Lignes resserrées, colonnes plus étroites ; touche l\'en-tête d\'une colonne pour savoir ce qu\'elle contient. Les factures ont leurs colonnes à part (hors taxe, nettes de cotisations) et apparaissent dans le résumé.'],
  ['Et aussi', 'Admin : seule la dernière saisie s\'affiche, l\'historique se déplie. Horaires saisis = heures calculées. Estimations grisées quand le bulletin est saisi. Jauge de TVA framboise. Page remise à la bonne taille au retour dans l\'appli.'],
  ['Quoi de neuf dans Réglages', 'Les nouveautés et le numéro de version sont maintenant en bas des Réglages, et plus sur la page de connexion.'],
  ['Bonne taille à l\'ouverture', 'Sur téléphone, l\'appli s\'ouvre directement à la taille de l\'écran : plus de page dézoomée ni d\'affichage ordinateur, plus besoin de tirer vers le bas pour recharger.'],
  ['Affichage ordinateur', 'Une fenêtre en demi-écran garde l\'affichage ordinateur (menu en icônes). Page Impôts sur une colonne et tableaux des revenus moins étalés.'],
  ['Connexion qui dure', 'Plus besoin de te reconnecter à chaque ouverture : l\'appli renouvelle seule la connexion Google. Si ça échoue, elle te propose de te reconnecter ou de continuer hors ligne.'],
  ['Montants d\'une somme cliquables', 'Sous un champ qui additionne plusieurs montants du PDF, touche un montant : le PDF va droit dessus.'],
  ['Agenda en calendrier', 'Bascule entre liste et calendrier en haut de l\'Agenda.'],
  ['Admin en 3 onglets', 'France Travail, Impôts et Congés Spectacles.'],
  ['Zoom sur la valeur', 'En touchant un champ, le PDF grossit sa ligne : l\'intitulé et le montant restent visibles ensemble. Zoom plus doux, qui revient à la page entière quand tu quittes le champ.'],
  ['PDF déjà importé', 'Un bulletin, une attestation Congés Spectacles ou une notification déjà enregistrés sont signalés : ignorer, remplacer ou garder les deux.'],
  ['PDF à côté de la fiche', 'Les valeurs lues sont surlignées dans le document, sans cadre. Le PDF ne change plus les heures ni le brut estimés.'],
  ['Congés Spectacles d\'avant 2019', 'Un seul « Net à payer » dans le formulaire (pas de prélèvement à la source à l\'époque), rempli depuis l\'attestation.'],
  ['Notification France Travail en PDF', 'Importe-la : les champs se remplissent seuls.']]};
function newsH(open) { const it = ([t, d]) => '<div class="ni"><b>' + esc(t) + '</b><span>' + esc(d) + '</span></div>', [a, ...r] = NEWS.items; return '<div class="news"><div class="nh"><b>Quoi de neuf ?</b><span>version ' + NEWS.v + '</span></div>' + it(a) + (r.length ? (open ? r.map(it).join('') : '') + '<button class="nmore" data-a="newsMore" aria-expanded="' + !!open + '">' + (open ? 'Masquer l\'historique' : 'Voir l\'historique (' + r.length + ')') + '</button>' : '') + '</div>'; }
const DAY = 864e5;
const MOIS = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const MOISC = ['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
const JOURS = ['dim.','lun.','mar.','mer.','jeu.','ven.','sam.'];
const TYPES = {emploi:'Emploi', formation:'Formation', maladie:'Arrêt maladie', paternite:'Congé paternité', maternite:'Congé maternité ou adoption', adoption:'Congé d\'adoption', at:'Accident du travail', naissance:'Congé supplémentaire de naissance', suspension:'Suspension'};

// ---------- dates (jours UTC depuis 1970) ----------
// V24.7 dates déjà converties gardées en mémoire (les mêmes reviennent des milliers de fois : la page Revenus s'ouvre bien plus vite)
const DM = new Map(), DSM = new Map();
const D = s => {
  if (!s) return NaN; const v = DM.get(s); if (v !== undefined) return v;
  const [y,m,d] = String(s).split('-').map(Number), n = Math.round(Date.UTC(y, m-1, d||1) / DAY);
  if (DM.size > 20000) DM.clear(); DM.set(s, n); return n;
};
const DS = n => { let s = DSM.get(n); if (s === undefined) { s = new Date(n * DAY).toISOString().slice(0, 10); if (DSM.size > 20000) DSM.clear(); DSM.set(n, s); } return s; };
const wd = n => new Date(n * DAY).getUTCDay();
const ymOf = s => String(s).slice(0, 7);
const ymAdd = (ym, k) => { let [y,m] = ym.split('-').map(Number); m += k; y += Math.floor((m-1)/12); m = ((m-1)%12+12)%12+1; return y + '-' + String(m).padStart(2,'0'); };
const ymFirst = ym => D(ym + '-01');
const ymLast = ym => D(ymAdd(ym, 1) + '-01') - 1;
const ymDays = ym => ymLast(ym) - ymFirst(ym) + 1;
const ymCmp = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const addYear = s => { const [y,m,d] = s.split('-'); const t = (+y+1)+'-'+m+'-'+d; return DS(D((+y+1)+'-'+m+'-01') + (+d) - 1) === t ? t : DS(D((+y+1)+'-03-01')-1); };
const monthName = ym => MOIS[+ym.slice(5,7)-1];
const monthCap = ym => { const n = monthName(ym); return n[0].toUpperCase() + n.slice(1); };
const monthYear = ym => monthCap(ym) + ' ' + ym.slice(0,4);

let TODAY = 0, CURYM = '';
function refreshToday() {
  const t = new Date();
  const s = t.getFullYear() + '-' + String(t.getMonth()+1).padStart(2,'0') + '-' + String(t.getDate()).padStart(2,'0');
  const changed = D(s) !== TODAY;
  TODAY = D(s); CURYM = s.slice(0,7);
  return changed;
}
function setToday(s) { TODAY = D(s); CURYM = s.slice(0,7); } // tests
refreshToday();

// ---------- nombres ----------
// V22.41 séparateurs de milliers : « 1.200,50 » et « 1,200.50 » = 1200,5 ; « 1.200.000 » = 1200000 (un seul séparateur reste une virgule décimale)
const sansMilliers = s => !/[.,].*[.,]/.test(s) ? s : /^[-+]?\d{1,3}(?:\.\d{3})+(?:,\d*)?$/.test(s) ? s.replace(/\./g, '') : /^[-+]?\d{1,3}(?:,\d{3})+(?:\.\d*)?$/.test(s) ? s.replace(/,/g, '') : s;
const num = v => { if (v == null || v === '') return 0; if (typeof v === 'number') return isFinite(v) ? v : 0; const n = parseFloat(sansMilliers(String(v).replace(/[\s  €]/g,'')).replace(',', '.')); return isFinite(n) ? n : 0; };
const has = v => v != null && String(v).trim() !== '';
const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;
const NF = {};
const nf = d => NF[d] || (NF[d] = new Intl.NumberFormat('fr-FR', {minimumFractionDigits:d, maximumFractionDigits:d}));
const thin = s => s.replace(/[   ]/g, ' ');
const fN = (n, d=0) => { const t = thin(nf(d).format(n || 0)); return /^[-\u2212]0(,0+)?$/.test(t) ? t.slice(1) : t; }; // pas de « -0 » pour un tout petit montant négatif arrondi
const fE = (n, d=0) => fN(n, d) + ' €';
const fH = n => { n = r2(n||0); return Number.isInteger(n) ? fN(n) : thin(new Intl.NumberFormat('fr-FR',{maximumFractionDigits:2}).format(n)); };
const fD = s => s ? s.slice(8,10) + '/' + s.slice(5,7) + '/' + s.slice(0,4) : '';
const fDn = n => fD(DS(n));
const fDM = s => s.slice(8,10) + '/' + s.slice(5,7);
const copyNum = n => { n = r2(n); return Number.isInteger(n) ? String(n) : String(n).replace('.', ','); };
const copyMoney = n => r2(n).toFixed(2).replace('.', ',');

// ---------- état ----------
const APP_V = '24.42'; // version affichée dans Réglages : même numéro que VERSION dans sw.js et que les ?v= de index.html (outils/version.py)
const DEF_P = {ajmin:'31,96', smic:'', smicD:'', aeTv:'12,3', aeTb:'21,2', aeTn:'25,6', pmss:'4005', seuil:'62', csg:'plein', midiDeb:'12:00', midiFin:'14:00', midiDur:'1', soirDeb:'19:00', soirFin:'21:00', soirDur:'1', revView:'m', revYears:'toutes', revImp:'apres', revYear:'', prenom:'', pas:'neutre', impCat:'technicien', paidTo:'', gcal:'', gcalId:''};
const blankS = () => ({acts:[], emps:{}, convs:{}, convV:{}, pay:{}, actu:{}, actuChk:{}, rights:[], cs:[], taux:[], csgs:[], aeNats:[], vers:[], versM:[], hist:{}, p:{...DEF_P}, updatedAt:0});
let S = blankS();

// #210 minima officiels (SMIC, plafond Sécu, AJ minimale, cotisations, taux neutre, conventions) : fichier minima.json du dépôt,
// relu à chaque ouverture ; la copie intégrée ci-dessous (ou la dernière copie téléchargée) sert hors ligne.
const MINIMA_DEF = {"_info":"Minima officiels de l'appli 507. C'est le seul fichier à mettre à jour quand un montant officiel change : ajouter une ligne [date de début, valeur] à la fin de la liste concernée (dates AAAA-MM-JJ). Les montants saisis à la main dans l'appli restent prioritaires.","_cles":{"smic":"SMIC horaire brut (€)","ajmin":"AJ minimale des annexes 8 et 10 (€)","pmss":"Plafond mensuel de la Sécurité sociale (€)","seuil":"Seuil d'exonération de CSG sur l'allocation (€ par jour)","csgrr":"CSG des allocations chômage, maladie et accident du travail, taux plein (%), à la date du versement. La part déductible est ce taux moins 2,4 points. Ajouter [\"2027-01-01\", 9.2] seulement une fois la loi de financement 2027 promulguée","aeTv":"Cotisations URSSAF micro-entrepreneur, vente (%)","aeTb":"Cotisations URSSAF micro-entrepreneur, services BIC (%)","aeTn":"Cotisations URSSAF micro-entrepreneur, BNC (%)","aeFv":"Formation professionnelle micro-entrepreneur, vente (% du chiffre d'affaires)","aeFb":"Formation professionnelle micro-entrepreneur, services BIC (%)","aeFn":"Formation professionnelle micro-entrepreneur, BNC (%)","aeVv":"Versement libératoire de l'impôt, vente (%)","aeVb":"Versement libératoire de l'impôt, services BIC (%)","aeVn":"Versement libératoire de l'impôt, BNC (%)","vlRfr":"Plafond de revenu fiscal de référence par part pour le versement libératoire (€), daté du 1er janvier de l'année d'application","acre":"Réduction ACRE des cotisations (%), selon la date de création de l'auto-entreprise","tvaS":"Franchise de TVA, services : seuil (€ de chiffre d'affaires annuel)","tvaST":"Franchise de TVA, services : seuil de tolérance (€)","tvaV":"Franchise de TVA, vente : seuil (€)","tvaVT":"Franchise de TVA, vente : seuil de tolérance (€)","neutre":"Grille du taux neutre de prélèvement à la source : [limite mensuelle en €, taux en %] ; null = au-delà","conventions":"Règles des conventions collectives ; « versions » = changements datés {\"d\": date, \"vals\": {...}}. ferN : 1er janvier et 25 décembre (vide = comme les autres fériés) ; pent : lundi de Pentecôte (vide = comme les fériés réduits) ; voyJ : voyage payé en journées de salaire ; dispo : heure de la journée à partir de laquelle le temps est « de disponibilité » (prestataires, art. 5.5.4 : majoré même dans une semaine complète, jamais compté dans les 35 h) ; hsem : heures sup. comptées sur la semaine quel que soit le nombre de jours","abat":"Abattement des contrats courts au taux neutre (€ par mois) : moitié du SMIC mensuel net imposable","actu02":"Jour d'ouverture de l'actualisation France Travail en février (les autres mois : le 28)","aeFa":"Formation professionnelle micro-entrepreneur, artisans (% du chiffre d'affaires)","reval":"Hausse annuelle des allocations chômage, décidée par l'Unédic (%), au 1er juillet : appliquée au salaire de référence quand il a plus de 6 mois. 0 = pas de hausse cette année-là"},"maj":"2026-12-25d","params":{"smic":[["2024-01-01",11.65],["2024-11-01",11.88],["2026-01-01",12.02],["2026-06-01",12.31],["2026-12-01",12.51]],"ajmin":[["2000-01-01",31.96]],"pmss":[["2024-01-01",3864],["2025-01-01",3925],["2026-01-01",4005],["2027-01-01",4075]],"seuil":[["2000-01-01",58],["2024-01-01",59],["2024-11-01",60],["2026-01-01",61],["2026-06-01",62],["2026-12-01",63]],"csgrr":[["2018-01-01",6.2]],"aeTv":[["2000-01-01",12.3]],"aeTb":[["2000-01-01",21.2]],"aeTn":[["2000-01-01",21.1],["2024-07-01",23.1],["2025-01-01",24.6],["2026-01-01",25.6]],"aeFv":[["2000-01-01",0.1]],"aeFb":[["2000-01-01",0.1]],"aeFn":[["2000-01-01",0.2]],"aeVv":[["2000-01-01",1]],"aeVb":[["2000-01-01",1.7]],"aeVn":[["2000-01-01",2.2]],"vlRfr":[["2026-01-01",29315],["2027-01-01",29579]],"acre":[["2020-01-01",50],["2026-07-01",25]],"tvaS":[["2000-01-01",37500]],"tvaST":[["2000-01-01",41250]],"tvaV":[["2000-01-01",85000]],"tvaVT":[["2000-01-01",93500]],"abat":[["2000-01-01",725],["2024-11-01",739],["2026-01-01",748],["2026-06-01",766],["2026-12-01",778]],"actu02":[["2000-01-01",26]],"aeFa":[["2000-01-01",0.3]],"reval":[["2023-07-01",1.9],["2024-07-01",1.2],["2025-07-01",0.5],["2026-07-01",0]]},"neutre":[{"d":"2024-01-01","g":[[1591,0],[1653,0.5],[1759,1.3],[1877,2.1],[2006,2.9],[2113,3.5],[2253,4.1],[2666,5.3],[3052,7.5],[3476,9.9],[3913,11.9],[4566,13.8],[5475,15.8],[6851,17.9],[8557,20],[11877,24],[16086,28],[25251,33],[54088,38],[null,43]]},{"d":"2025-05-01","g":[[1620,0],[1683,0.5],[1791,1.3],[1911,2.1],[2042,2.9],[2151,3.5],[2294,4.1],[2714,5.3],[3107,7.5],[3539,9.9],[3983,11.9],[4648,13.8],[5574,15.8],[6974,17.9],[8711,20],[12091,24],[16376,28],[25706,33],[55062,38],[null,43]]},{"d":"2026-05-01","g":[[1635,0],[1698,0.5],[1807,1.3],[1928,2.1],[2060,2.9],[2170,3.5],[2315,4.1],[2738,5.3],[3135,7.5],[3571,9.9],[4019,11.9],[4690,13.8],[5624,15.8],[7037,17.9],[8789,20],[12200,24],[16523,28],[25937,33],[55558,38],[null,43]]}],"conventions":{"prod":{"nom":"Production audiovisuelle","idcc":"2642","regles":{"t1h":9,"t1p":25,"t2h":12,"t2p":50,"t3h":"","t3p":"","nDeb":"00:00","nFin":"07:00","nP":25,"dim":50,"fer":100,"mai":200,"ferR":50,"vAS":"57,77","vAR":"115,55","cumul":false,"w1h":36,"w1p":25,"w2h":44,"w2p":50,"w3h":"","w3p":"","pent":0},"versions":[{"d":"2023-01-01","vals":{"vAS":"59,22","vAR":"118,43"}},{"d":"2023-07-01","vals":{"vAS":"59,81","vAR":"119,62"}},{"d":"2024-02-01","vals":{"vAS":"62,80","vAR":"125,60"}},{"d":"2024-07-01","vals":{"vAS":"63,43","vAR":"126,86"}},{"d":"2025-07-01","vals":{"vAS":"64,06","vAR":"128,12"}}]},"tele":{"nom":"Télédiffusion","idcc":"3241","regles":{"t1h":9,"t1p":25,"t2h":11,"t2p":50,"t3h":"","t3p":"","nDeb":"22:00","nFin":"06:00","nP":30,"dim":25,"fer":50,"mai":100,"ferR":50,"vAS":"","vAR":"","cumul":false,"w1h":36,"w1p":25,"w2h":44,"w2p":50,"w3h":"","w3p":"","voyJ":true},"versions":[]},"presta":{"nom":"Prestataires audiovisuel et cinéma","idcc":"3252","regles":{"t1h":9,"t1p":25,"t2h":11,"t2p":50,"t3h":13,"t3p":100,"nDeb":"00:00","nFin":"06:00","nP":25,"dim":25,"fer":100,"mai":100,"ferR":100,"vAS":"","vAR":"","cumul":false,"w1h":36,"w1p":25,"w2h":44,"w2p":50,"w3h":"","w3p":"","dispo":13},"versions":[{"d":"2025-04-01","vals":{"t1h":9,"t1p":10,"t2h":11,"t2p":25,"t3h":13,"t3p":75,"fer":25,"ferR":25}}]},"prestaSv":{"nom":"Prestataires spectacle vivant et événement","idcc":"3252","regles":{"t1h":13,"t1p":50,"t2h":"","t2p":"","t3h":"","t3p":"","nDeb":"00:00","nFin":"06:00","nP":25,"dim":0,"fer":0,"ferN":100,"mai":100,"ferR":0,"vAS":"","vAR":"","cumul":false,"w1h":36,"w1p":25,"w2h":44,"w2p":50,"w3h":"","w3p":"","dispo":13,"hsem":true},"versions":[]}}};
let MINIMA = MINIMA_DEF;
try { const c = JSON.parse(localStorage.getItem('507-minima') || 'null'); if (minimaOk(c) && (c.maj || '') >= (MINIMA_DEF.maj || '')) MINIMA = c; } catch (e) {}
function minimaOk(m) { return !!(m && typeof m === 'object' && m.params && typeof m.params === 'object' && Object.values(m.params).every(l => Array.isArray(l) && l.every(x => Array.isArray(x) && /^\d{4}-\d\d-\d\d$/.test(x[0]) && isFinite(+x[1])))); }
function minimaApply(m) {
  MINIMA = m;
  NEUTRE = neutreFrom(m);
  for (const [k, c] of Object.entries(m.conventions || {})) if (c && c.regles) CONV_DEF[k] = {...(CONV_DEF[k] || {}), name: c.nom || (CONV_DEF[k] || {}).name || k, idcc: c.idcc || (CONV_DEF[k] || {}).idcc || '', ...c.regles, versions: Array.isArray(c.versions) ? c.versions : []};
}
function neutreFrom(m) { const l = (m && Array.isArray(m.neutre) ? m.neutre : MINIMA_DEF.neutre).filter(x => x && x.d && Array.isArray(x.g)); return (l.length ? l : MINIMA_DEF.neutre).map(x => ({d: x.d, g: x.g.map(([lim, r]) => [lim == null ? Infinity : +lim, +r])})); }
async function minimaFetch() {
  if (location.protocol === 'file:') return;
  try {
    const r = await fetch('./minima.json', {cache: 'no-cache'}); if (!r.ok) return;
    const m = await r.json(); if (!minimaOk(m) || JSON.stringify(m) === JSON.stringify(MINIMA)) return;
    minimaApply(m); try { localStorage.setItem('507-minima', JSON.stringify(m)); } catch (e) {}
    CACHE = CAPC = null; fondRender();
  } catch (e) {}
}
// #212 paramètres de calcul datés : la valeur en vigueur à une date est la dernière (officielle ou saisie) dont la date est antérieure.
// Une valeur saisie ne change donc rien aux périodes précédentes ; à date égale, la saisie remplace la valeur officielle.
const PARAMS = {smic: ['SMIC horaire brut', '€', 2], ajmin: ['AJ minimale', '€', 2], pmss: ['Plafond mensuel Sécu', '€', 0], seuil: ['Seuil exonération CSG', '€/j', 2], csgrr: ['CSG des allocations, taux plein (à la date du versement)', '%', 1], aeTv: ['Cotisations auto-entrepreneur · vente', '%', 1], aeTb: ['Cotisations auto-entrepreneur · services BIC', '%', 1], aeTn: ['Cotisations auto-entrepreneur · BNC', '%', 1], aeFv: ['Formation professionnelle · vente', '%', 1], aeFb: ['Formation professionnelle · services BIC', '%', 1], aeFn: ['Formation professionnelle · BNC', '%', 1], aeFa: ['Formation professionnelle · artisan', '%', 1], aeVv: ['Versement libératoire · vente', '%', 1], aeVb: ['Versement libératoire · services BIC', '%', 1], aeVn: ['Versement libératoire · BNC', '%', 1], vlRfr: ['Versement libératoire · plafond de revenu fiscal par part', '€', 0], acre: ['Réduction ACRE (selon la date de création)', '%', 0], tvaS: ['Franchise de TVA · services', '€', 0], tvaST: ['Franchise de TVA · services, tolérance', '€', 0], tvaV: ['Franchise de TVA · vente', '€', 0], tvaVT: ['Franchise de TVA · vente, tolérance', '€', 0], abat: ['Abattement contrats courts (taux neutre)', '€', 0], reval: ['Hausse de l\'allocation au 1er juillet', '%', 1]};
let PLC = {};
function paramList(k) {
  if (PLC.s !== S || PLC.h !== S.hist || PLC.m !== MINIMA || PLC.t !== S.updatedAt) PLC = {s: S, h: S.hist, m: MINIMA, t: S.updatedAt, l: {}};
  if (PLC.l[k]) return PLC.l[k];
  const off = ((MINIMA.params || {})[k] || MINIMA_DEF.params[k] || []).map(([d, v]) => ({d, v: +v, src: 'off'}));
  const by = new Map(); for (const e of off) by.set(e.d, e);
  for (const x of ((S.hist || {})[k] || [])) if (x && x.d && has(x.v)) by.set(x.d, {d: x.d, v: num(x.v), src: 'moi', id: x.id, off: by.get(x.d) && by.get(x.d).src === 'off' ? by.get(x.d) : (by.get(x.d) || {}).off});
  return PLC.l[k] = [...by.values()].sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
}
function pAt(k, date) {
  const ds = typeof date === 'number' ? DS(date) : (date || DS(TODAY)), L = paramList(k);
  let v = L.length ? L[0].v : 0; for (const e of L) if (e.d <= ds) v = e.v; else break; return v;
}
function offAt(k, ds) { let v = null; for (const [d, x] of ((MINIMA.params || {})[k] || [])) if (d <= ds) v = +x; return v; }

// conventions (5.1) : valeurs de secours, remplacées par celles de minima.json
const CONV_DEF = {
  prod:   {name:'Production audiovisuelle', idcc:'2642', t1h:9, t1p:25, t2h:12, t2p:50, t3h:'', t3p:'', w1h:36, w1p:25, w2h:44, w2p:50, w3h:'', w3p:'', nDeb:'00:00', nFin:'07:00', nP:25, dim:50, fer:100, mai:200, ferR:50, pent:0, vAS:'57,77', vAR:'115,55', cumul:false},
  tele:   {name:'Télédiffusion', idcc:'3241', t1h:9, t1p:25, t2h:11, t2p:50, t3h:'', t3p:'', w1h:36, w1p:25, w2h:44, w2p:50, w3h:'', w3p:'', nDeb:'22:00', nFin:'06:00', nP:30, dim:25, fer:50, mai:100, ferR:50, vAS:'', vAR:'', voyJ:true, cumul:false},
  presta: {name:'Prestataires audiovisuel et cinéma', idcc:'3252', t1h:9, t1p:25, t2h:11, t2p:50, t3h:13, t3p:100, w1h:36, w1p:25, w2h:44, w2p:50, w3h:'', w3p:'', nDeb:'00:00', nFin:'06:00', nP:25, dim:25, fer:100, mai:100, ferR:100, vAS:'', vAR:'', cumul:false, dispo:13},
  // V24.12 même convention, autre branche : les règles à la journée, du dimanche et des fériés ordinaires sont propres à l'annexe I (audiovisuel, cinéma)
  prestaSv: {name:'Prestataires spectacle vivant et événement', idcc:'3252', t1h:13, t1p:50, t2h:'', t2p:'', t3h:'', t3p:'', w1h:36, w1p:25, w2h:44, w2p:50, w3h:'', w3p:'', nDeb:'00:00', nFin:'06:00', nP:25, dim:0, fer:0, ferN:100, mai:100, ferR:0, vAS:'', vAR:'', cumul:false, dispo:13, hsem:true},
};
var NEUTRE = neutreFrom(MINIMA); // grille du taux neutre : déclarée ici (et non dans brut-net.js) car minimaApply la remplit dès le chargement
minimaApply(MINIMA);
const CONV_KEYS = ['baseH','baseS','t1h','t1p','t2h','t2p','t3h','t3p','w1h','w1p','w2h','w2p','w3h','w3p','nDeb','nFin','nP','dim','fer','ferN','mai','ferR','pent','vAS','vAR','cumul','cumulA'];
// V24.6 règles posées par-dessus d'autres : « Jour férié » ou « Férié réduit » changés à la main valent aussi pour le 1er janvier, Noël (ferN) et la Pentecôte (pent), sauf si ceux-ci sont saisis à part
function convPose(r, v) { if (!v) return r; for (const [k, n] of [['fer', 'ferN'], ['ferR', 'pent']]) if (has(v[k]) && !has(v[n])) delete r[n]; return Object.assign(r, v); }
function convRules(k, date, custom) {
  if (!k || !CONV_DEF[k]) return custom && Object.keys(custom).length ? {...custom} : null;
  let r = {...CONV_DEF[k]}; delete r.versions;
  for (const x of (CONV_DEF[k].versions || []).filter(x => x && x.d && x.vals && (!date || x.d <= date)).sort((a, b) => a.d < b.d ? -1 : 1)) Object.assign(r, x.vals); // #210 barèmes officiels datés
  convPose(r, S.convs[k]);
  const v = (S.convV[k] || []).filter(x => x.d && (!date || x.d <= date)).sort((a,b) => a.d < b.d ? -1 : 1);
  for (const x of v) convPose(r, x.vals);
  convPose(r, custom);
  return r;
}
const convLabel = k => CONV_DEF[k] ? CONV_DEF[k].name + ' (IDCC ' + CONV_DEF[k].idcc + ')' : '';
