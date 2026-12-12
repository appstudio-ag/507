# 507 — V19.7

Application web progressive (PWA) en un seul fichier `index.html`, sans framework ni étape de build, construite d'après le cahier des charges du 08/12/2026.

## Contenu du dossier

| Fichier | Rôle |
|---|---|
| `index.html` | Toute l'interface, les calculs et le stockage |
| `sw.js` | Service worker (cache `intermittence-v19.7`, même numéro que la version affichée) |
| `minima.json` | Minima officiels : SMIC, plafond Sécu, AJ minimale, seuil CSG, cotisations auto-entrepreneur, taux neutre, conventions. **Seul fichier à modifier quand un montant officiel change** |
| `manifest.webmanifest` | « 507 · intermittents du spectacle », standalone, portrait, icônes 192/512 maskable |
| `firebase-config.js` | Identifiants Firebase ; objet vide = cloud désactivé |
| `firestore.rules` | Accès à `users/{uid}/**` réservé au propriétaire |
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
4. À chaque nouvelle version : mettre le même numéro dans `CACHE` (`sw.js`) et dans le pied de page de Réglages (`index.html`), pour que les téléphones la récupèrent.
5. Console Google Cloud › Identifiants › client OAuth : l'adresse de l'appli (`https://<compte>.github.io/<depot>/`) doit figurer dans les **origines JavaScript autorisées** et dans les **URI de redirection autorisés**. La redirection sert à la connexion sur iPhone quand l'appli est installée sur l'écran d'accueil.

## Mettre à jour les minima officiels

1. Ouvrir `minima.json` sur GitHub (crayon « Edit »).
2. Ajouter une ligne `["AAAA-MM-JJ", valeur]` à la fin de la liste concernée (par exemple `"smic"`), avec la date d'entrée en vigueur.
3. Changer `"maj"` (date de la mise à jour), puis enregistrer (« Commit changes »).

L'appli relit ce fichier à chaque ouverture. Les nouveaux montants ne s'appliquent qu'à partir de leur date : les mois passés gardent les anciens. Pas besoin de changer `sw.js` pour une simple mise à jour des minima.

## Synchronisation cloud (facultative)

1. Créer un projet Firebase, activer Authentication › Google et Firestore.
2. Copier les identifiants web dans `firebase-config.js`.
3. Publier `firestore.rules` dans Firestore › Règles.
4. Ajouter `<compte>.github.io` aux domaines autorisés de Firebase Auth.

## Pour essayer sans données

Réglages (bouton en haut à droite de l'accueil) › onglet Compte › « Charger des données d'exemple ». Le bouton n'apparaît que si l'appli est vide.

Outil indicatif, non lié à France Travail : seule ta notification fait foi.
