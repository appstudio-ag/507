# 507 — V20.7

Application web progressive (PWA) en un seul fichier `index.html`, sans framework ni étape de build, construite d'après le cahier des charges du 08/12/2026.

## Contenu du dossier

| Fichier | Rôle |
|---|---|
| `index.html` | Toute l'interface, les calculs et le stockage |
| `sw.js` | Service worker (cache `intermittence-v20.7`, même numéro que la version affichée) |
| `minima.json` | Minima officiels : SMIC, plafond Sécu, AJ minimale, seuil CSG, taux neutre, conventions, et pour l'auto-entreprise : cotisations, formation professionnelle, versement libératoire (taux et plafond de revenu fiscal), ACRE, seuils de franchise de TVA. **Seul fichier à modifier quand un montant officiel change** |
| `manifest.webmanifest` | « 507 · intermittents du spectacle », standalone, portrait, icônes 192/512 maskable |
| `outils/maj-csp.py` | Met à jour l'empreinte du script dans les règles de sécurité (voir « Sécurité ») |
| `confidentialite.html` | Page de confidentialité (données, sauvegarde Google Drive) |
| `icon-192.png`, `icon-512.png` | Logo « 507 » blanc sur carré encre, jauge ambre |
| `.nojekyll` | Pour que GitHub Pages serve les fichiers tels quels |

## Numérotation des versions

Forme `V<majeur>.<mineur>`, affichée dans Réglages et dans `CACHE` (`sw.js`).

- **Mineur** (`V19.1`, `V19.2`…) : chaque mise à jour publiée (correction, texte, ajustement d'écran, petite fonction). Le mineur passe à +1.
- **Majeur** (`V20`) : gros changement, c'est-à-dire une nouvelle grande partie de l'appli, une règle de calcul ou de stockage modifiée, une refonte visuelle, ou une modification qui oblige à migrer les données. Le mineur repart à zéro.
- Les mineurs se comparent comme des entiers : `V19.9` est suivi de `V19.10`.

## Mise en ligne sur GitHub Pages

1. Créer un dépôt et y déposer tous les fichiers de ce dossier à la racine (y compris `.nojekyll`).
2. Settings › Pages : source « Deploy from a branch », branche `main`, dossier `/ (root)`. Cocher « Enforce HTTPS ».
3. L'appli est servie sur `https://<compte>.github.io/<depot>/`. Tous les chemins sont relatifs.
4. À chaque nouvelle version : mettre le même numéro dans `CACHE` (`sw.js`) et dans le pied de page de Réglages (`index.html`), pour que les téléphones la récupèrent, puis lancer `python3 outils/maj-csp.py` (voir « Sécurité »).
5. Console Google Cloud › Identifiants › client OAuth : l'adresse de l'appli (`https://<compte>.github.io/<depot>/`) doit figurer dans les **origines JavaScript autorisées** et dans les **URI de redirection autorisés**. La redirection sert à la connexion sur iPhone quand l'appli est installée sur l'écran d'accueil.

## Sécurité

- **Règles de sécurité du navigateur (CSP)** : *désactivées temporairement depuis la V20.7 (mises en commentaire en tête de `index.html`) après un problème de connexion Google sur Android ; à réactiver une fois la cause trouvée.* Quand elles sont actives : le navigateur n'exécute que le script de la page, reconnu par son empreinte `sha256`, et la bibliothèque de connexion Google. L'appli ne peut contacter que son propre site, Google Drive, le service de révocation de Google et Google Fonts. Un code glissé dans un fichier importé (CSV, et plus tard PDF) ne peut donc ni s'exécuter ni envoyer de données ailleurs.
- **Après toute modification du script de `index.html`**, lancer `python3 outils/maj-csp.py` : sinon le navigateur bloque le script et l'appli affiche « 507 n'a pas pu démarrer ». Modifier `minima.json` ne demande rien.
- **Google Drive** : seule l'autorisation `drive.appdata` est demandée (dossier caché propre à l'appli). Le jeton dure une heure au plus et il est révoqué chez Google à la déconnexion, y compris sur iPhone. Le code anti-usurpation de la connexion par redirection est tiré avec le générateur aléatoire sûr du navigateur.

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
