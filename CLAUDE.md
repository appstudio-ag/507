# 507 : consignes pour Claude

- Avant toute correction, lire `CARTE.md` (où est quoi, règles), puis ne lire que le ou les fichiers concernés, ou seulement les lignes utiles trouvées avec grep. Ne jamais relire tout le code pour une petite correction.
- Ne rien ajouter, retirer ou changer dans l'appli sans le feu vert de l'utilisateur.
- Après une modification : `python3 outils/version.py <nouveau numéro>` (numérotation : README, « Numérotation des versions »).
- Dépôt public : aucune donnée personnelle (vrais documents, montants, noms) dans le code, les commentaires ou les tests.
- Code en scripts classiques partagés (pas de modules) dans l'ordre de `index.html` ; le lecteur PDF (`pdf/`) reste isolé et sans réseau : ne pas affaiblir ses protections ni la CSP.
- Règle du projet : la version affichée dans « Quoi de neuf » (page de connexion, Réglages) est toujours celle en ligne ; `outils/version.py` s'en charge et le vérifie.
