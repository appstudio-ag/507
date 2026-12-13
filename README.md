# 507 — V20.24

Application web progressive (PWA) en un seul fichier `index.html`, sans framework ni étape de build, construite d'après le cahier des charges du 08/12/2026. Seule exception : le lecteur de PDF (`pdf/`), un module facultatif chargé uniquement quand on importe un document.

## Contenu du dossier

| Fichier | Rôle |
|---|---|
| `index.html` | Toute l'interface, les calculs et le stockage |
| `sw.js` | Service worker (cache `intermittence-v20.24`, même numéro que la version affichée) |
| `minima.json` | Minima officiels : SMIC, plafond Sécu, AJ minimale, seuil CSG, taux neutre, conventions, et pour l'auto-entreprise : cotisations, formation professionnelle, versement libératoire (taux et plafond de revenu fiscal), ACRE, seuils de franchise de TVA. **Seul fichier à modifier quand un montant officiel change** |
| `manifest.webmanifest` | « 507 · intermittents du spectacle », standalone, portrait et paysage, icônes 192/512 maskable |
| `pdf/lecteur.js` | Lecteur de PDF : lit le texte sur l'appareil, reconnaît le document et rend seulement les champs utiles (voir « Import de PDF ») |
| `pdf/formats/` | Un fichier par type de document : `france-travail.js` (justificatif de déclaration mensuelle) |
| `pdf/lib/` | PDF.js de Mozilla, version 6.5.438 (build « legacy », pour les téléphones plus anciens), non modifié, licence Apache 2.0 (`LICENSE`) |
| `outils/maj-csp.py` | Met à jour l'empreinte du script dans les règles de sécurité (voir « Sécurité ») |
| `confidentialite.html` | Page de confidentialité (données, sauvegarde Google Drive) |
| `icon-192.png`, `icon-512.png` | Logo « 507 » blanc sur carré encre, jauge ambre |
| `.nojekyll` | Pour que GitHub Pages serve les fichiers tels quels |

## Numérotation des versions

Forme `V<majeur>.<mineur>`, dans `APP_V` (`index.html`, affichée dans Réglages et utilisée pour charger le lecteur de PDF) et dans `CACHE` (`sw.js`).

- **Mineur** (`V19.1`, `V19.2`…) : chaque mise à jour publiée (correction, texte, ajustement d'écran, petite fonction). Le mineur passe à +1.
- **Majeur** (`V20`) : gros changement, c'est-à-dire une nouvelle grande partie de l'appli, une règle de calcul ou de stockage modifiée, une refonte visuelle, ou une modification qui oblige à migrer les données. Le mineur repart à zéro.
- Les mineurs se comparent comme des entiers : `V19.9` est suivi de `V19.10`.

## Mise en ligne sur GitHub Pages

1. Créer un dépôt et y déposer tous les fichiers de ce dossier à la racine (y compris `.nojekyll`).
2. Settings › Pages : source « Deploy from a branch », branche `main`, dossier `/ (root)`. Cocher « Enforce HTTPS ».
3. L'appli est servie sur `https://<compte>.github.io/<depot>/`. Tous les chemins sont relatifs.
4. À chaque nouvelle version : mettre le même numéro dans `CACHE` (`sw.js`) et dans `APP_V` (`index.html`), pour que les téléphones la récupèrent, puis lancer `python3 outils/maj-csp.py` (voir « Sécurité »).
5. Console Google Cloud › Identifiants › client OAuth : l'adresse de l'appli (`https://<compte>.github.io/<depot>/`) doit figurer dans les **origines JavaScript autorisées** et dans les **URI de redirection autorisés**. La redirection sert à la connexion quand l'appli est installée sur l'écran d'accueil (iPhone et Android) ; dans un navigateur, la connexion passe par une fenêtre Google.

## Sécurité

- **Règles de sécurité du navigateur (CSP)**, en tête de `index.html` : le navigateur n'exécute que le script de la page, reconnu par son empreinte `sha256`, et la bibliothèque de connexion Google. L'appli ne peut contacter que son propre site, Google Drive, le service de révocation de Google et Google Fonts. Un code glissé dans un fichier importé (CSV, PDF) ne peut donc ni s'exécuter ni envoyer de données ailleurs.
- **Après toute modification du script de `index.html`**, lancer `python3 outils/maj-csp.py` : sinon le navigateur bloque le script et l'appli affiche « 507 n'a pas pu démarrer ». Modifier `minima.json` ne demande rien.
- **Google Drive** : seule l'autorisation `drive.appdata` est demandée (dossier caché propre à l'appli). Le jeton dure une heure au plus et il est révoqué chez Google à la déconnexion, y compris dans l'appli installée. Le code anti-usurpation de la connexion par redirection est tiré avec le générateur aléatoire sûr du navigateur.

## Import de PDF

- **Où** : bouton « Importer un PDF » en haut de la fiche ouverte par « + » (un document à la fois : bulletin ou justificatif), « Lire le bulletin PDF » dans la partie Fiche de paie d'un contrat enregistré, et « Importer le justificatif France Travail » dans la fiche Actualisation. Le nom du fichier lu est affiché pendant la lecture (et dans le message d'erreur), puis en tête de l'encadré de la fiche ou de l'écran « Vérifier avant d'ajouter ».
- **Documents reconnus** : le justificatif de déclaration de situation mensuelle de France Travail (activités salariées : employeur, dates, heures ou cachets, brut ; date de validation ; le total du document sert de contrôle), et les bulletins de salaire (`pdf/formats/bulletin.js`).
- **Écran « Vérifier avant d'ajouter »** : chaque activité est rapprochée des contrats déjà saisis (même employeur, jours en commun) : nouveau, déjà saisi, écart (correction proposée, décochée), doublon possible sous un autre nom (décoché). « Ce document concerne : Technicien / Artiste / Les deux » est mémorisé (`S.p.impCat`) ; avec « Les deux », chaque contrat a son choix, proposé d'après l'employeur. Artiste : 12 h déclarées = 1 cachet. **Jours à préciser** : le justificatif ne donne pas le nombre de jours, et les heures ne permettent pas de le déduire (heures sup, déclaration globale de l'employeur). Au moins 8 h (ou un cachet) par jour de la période : tous les jours sont travaillés. Moins : forcément moins de jours que la période, l'écran propose « Choisir les jours » (calendrier de la période, bornes pré-cochées, jours des autres contrats grisés). Sans choix, le contrat (identifiant `f…`) porte la pastille « jours à préciser » dans l'agenda et sa fiche s'ouvre sur le calendrier, jusqu'à ce que ses jours soient choisis. Rien n'est enregistré avant « Ajouter ».
- **Bulletins de salaire** : pas de modèle par logiciel de paie. Le lecteur cherche les intitulés communs (« Net à payer avant impôt sur le revenu », « Montant net imposable », « Salaire brut », « Net payé », « Date de paiement »…) et le nombre qui suit, ou celui de la même colonne d'un tableau (`colonne()`, grâce à la position des textes). Il lit l'employeur (en haut à gauche, au-dessus du SIRET ; un nom écrit en morceaux collés ou en lettres espacées est recollé, `segs()`), la période, les jours travaillés quand ils sont datés (colonne « Dates », plages de travail, sous-périodes, ligne « Du … au … (N° objet) »), les jours, les heures, le brut, les nets, la date de paiement, les heures sup. exonérées et le total des lignes « dépassement ». **Intitulés illisibles** : certains logiciels dessinent les intitulés fixes du bas (net à payer avant impôt, net imposable, impôt prélevé, heures exonérées, « Brut | Heures », net payé) dans le fond de page, seuls les montants étant du texte ; le lecteur les reconnaît alors à leur ordre (bulletin clarifié) et à leurs rapports (`secours()`), seulement quand l'intitulé est absent du texte. **Mots troués** : certains logiciels placent chaque lettre avec des largeurs de police fausses, le texte lu a des espaces au milieu des mots (« Mont ant net im posable », « sourc e ») ; `recolleur()` recolle les mots des intitulés cherchés (`MOTS`), puis le nom de l'employeur après les mêmes lettres (sauf devant « et », « de »…). Une ligne cachée « IDS|siret|employeur|… », quand elle existe, donne l'employeur (le reste de la ligne n'est pas lu) ; chiffrée (suite de lettres et chiffres, souvent en tout petit en haut à gauche), elle n'est jamais prise pour le nom de l'employeur : le lecteur écarte le texte minuscule, les « | » et les suites de plus de 25 signes sans espace. **Valeur sous l'intitulé** (case « Date de paie », panneau de droite « Net imposable ») : `dessous()` prend le texte juste en dessous, au droit de l'intitulé. **En-têtes de tableau coupés ou dessinés** (« Net » / « imposable ») : les morceaux voisins sont réunis (`segs()`, qui coupe aussi les lignes d'un seul tenant des polices à chasse fixe) ; à défaut, le net imposable est pris dans la ligne de montants qui commence par le brut (« Mensuel … »), le montant proche du net avant impôt + CSG/CRDS non déductibles. Dates avec des barres ou des points (« 14.09.2026 »), milliers avec un point (« 1.147,25 »), « avant l'impôt », « heures déclarées » ; « montant net imposable des heures exonérées » n'est pas le net imposable. Mises en page testées sur de faux bulletins : logiciels à codes de rubrique (bandeau rose), « Spectacles » (bandeau bleu, tableau Mensuel), bulletin mensuel sur deux pages avec colonne Dates, police à chasse fixe avec « Situation fiscale », police à chasse fixe sur deux pages avec panneau de droite et dates à points, « Jours travaillés intermittent », vieux formulaire à mois en lettres (incertain : la virgule y est souvent un trait du cadre).
- **Bulletin → fiche du contrat** : le bulletin ouvre la fiche du contrat qu'il paie (même employeur, jours en commun ; sinon mêmes dates et même brut sous un autre nom, ou un seul contrat exactement aux mêmes dates, signalé), partie Fiche de paie remplie : heures et brut du bulletin, nets, date de règlement, HS défiscalisées, dépassement. Champs lus en vert, champs que le bulletin n'a pas donnés en orange, listés dans un encadré (« Pas trouvé sur le bulletin : … ») : à saisir tout de suite ou plus tard (« estimé · à saisir », pastille « impôt inconnu », virement « bulletin à saisir »). Rien n'est enregistré avant « Enregistrer » ; fermer sans enregistrer garde les montants d'avant (l'encadré prévient quand le bulletin les remplace). Sans contrat à ces dates : une nouvelle fiche déjà remplie (employeur, dates, heures, brut, nets). Un bulletin qui paie plusieurs contrats (même employeur, plusieurs jours ou plusieurs contrats saisis) va sur le dernier, dont la fiche montre les totaux du bulletin ; à l'enregistrement, les autres passent en « payé avec un autre contrat » et chacun garde sa part des heures et du brut (heures datées du bulletin, sinon heures des contrats), pour les 507 h et les plafonds par jour. Plus tard, la fiche du dernier contrat montre toujours les totaux (modifiables, répartis de nouveau à l'enregistrement), celle d'un autre contrat sa part. Depuis la fiche d'un autre contrat, le bulletin s'ouvre sur le dernier. Jours datés sur le bulletin : ils remplacent des « jours à préciser ». Depuis la fiche d'un contrat, un bulletin d'une autre période est refusé. **Plusieurs bulletins dans un PDF** (`extraitTous()`) : le PDF est coupé en bulletins : un bulletin finit à la page où le net à payer a un montant (une case « Net à payer » vide, en page 1 d'un bulletin de deux pages, ne finit rien) ; après une fin, une page qui porte le titre « Bulletin de paie » en commence un autre, une page sans titre reste avec le précédent ; « Page 1/… » ou une autre période commencent aussi un bulletin. Colonne « Dates » : un jour du mois d'avant, payé avec cette période, est gardé (jusqu'à 3 mois avant). Depuis « + », les fiches s'ouvrent l'une après l'autre : celle du suivant quand la fiche est enregistrée ou fermée (`L.onClose`), l'encadré indique « fichier.pdf · bulletin 1 sur 2 ». Depuis la fiche d'un contrat, seul le bulletin de ce contrat est lu.
- **Sécurité** : le PDF est lu sur l'appareil, jamais envoyé ni gardé. PDF.js tourne dans un Web Worker créé depuis un blob (il hérite de la CSP de la page, `worker-src 'self' blob:`), privé d'accès réseau avant le chargement de PDF.js et arrêté après la lecture. Texte seulement (pas de rendu, de polices, de scripts ni de formulaires du PDF). Limites : 10 Mo, 20 pages, 20 secondes. Nom, identifiant et adresse ne sortent jamais du lecteur.
- **Ajouter un type de document** : écrire `pdf/formats/<nom>.js` (fonctions `reconnait(texte)` et `extrait(lignes, pos)`, `pos` donnant la position de chaque texte), puis l'ajouter à `FORMATS` dans `pdf/lecteur.js`, du plus précis au plus général. Le justificatif rend une liste de contrats `{emp, du, au, heures, cachets, brut}` (écran « Vérifier avant d'ajouter »), le bulletin un seul contrat avec ses montants (fiche du contrat, remplie).
- **Mettre à jour PDF.js** : `npm pack pdfjs-dist@<version>`, copier `legacy/build/pdf.min.mjs`, `legacy/build/pdf.worker.min.mjs` et `LICENSE` dans `pdf/lib/`, noter la version ci-dessus. Modifier `pdf/` ne demande pas de relancer `maj-csp.py`.
- **Ne jamais mettre de vrais documents dans le dépôt** (bulletins, justificatifs), même pour des tests : le dépôt est public.

## Mettre à jour les minima officiels

1. Ouvrir `minima.json` sur GitHub (crayon « Edit »).
2. Ajouter une ligne `["AAAA-MM-JJ", valeur]` à la fin de la liste concernée (par exemple `"smic"`), avec la date d'entrée en vigueur.
3. Changer `"maj"` (date de la mise à jour), puis enregistrer (« Commit changes »).

Le plafond de revenu fiscal du versement libératoire (`vlRfr`) change chaque année : ajouter la ligne de l'année suivante, datée du 1er janvier, dès qu'il est publié. L'ACRE (`acre`) est datée par la date de création de l'auto-entreprise.

L'appli relit ce fichier à chaque ouverture. Les nouveaux montants ne s'appliquent qu'à partir de leur date : les mois passés gardent les anciens. Pas besoin de changer `sw.js` pour une simple mise à jour des minima.

## Sauvegarde Google Drive (facultative)

La sauvegarde et la synchronisation entre appareils passent par le Google Drive de chaque utilisateur, dans un dossier caché réservé à l'appli (`drive.appdata`). Aucun serveur. Seul le client OAuth de l'étape 5 ci-dessus est à configurer.

## Pour essayer sans données

Réglages (bouton en haut à droite de l'accueil) › onglet Compte › « Charger des données d'exemple ». Le bouton n'apparaît que si l'appli est vide.

507 est un outil d'aide : il ne fait en aucun cas foi. Seules les données des organismes officiels font foi et sont reconnues : celles des impôts, de France Travail et de tes employeurs.
