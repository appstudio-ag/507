# Carte de l'appli 507 : où est quoi

À lire avant toute correction. Ensuite, ne lire QUE le ou les fichiers concernés (ou seulement les lignes utiles, trouvées avec grep).

## Rangement
- `index.html` : squelette de la page (environ 60 lignes), règles de sécurité (CSP) et liste ORDONNÉE des fichiers de code.
- `css/app.css` : tous les styles (un seul fichier, sections ci-dessous).
- `js/` : le code de l'appli, en scripts classiques (pas des modules) chargés dans l'ordre de `index.html`. Ils partagent les mêmes noms globaux : une fonction d'un fichier peut appeler celle d'un autre.
  - `js/moteur/` : calculs, sans accès à la page ; `js/donnees/` : stockage, synchro, Drive ; `js/ui/` : mécanique de l'interface ; `js/ecrans/` : un fichier par écran ou fenêtre.
- `pdf/` : lecteur de PDF isolé (Web Worker sans réseau, modules ES), indépendant du reste ; voir README. V22.21 : `pdf/ocr.js` + `pdf/lib/ocr/` (Tesseract.js) lisent les images et PDF scannés ; `lecteur.js` : `estImage`, `ocrLire`, `formats()`, `rendre()` reprend la place des mots lus par OCR. V24.26 : dates à l'année sur deux chiffres (`annees`, `court` dans `bulletin.js`, seulement si aucune date entière n'est trouvée), heures du tableau « Base | Période | Cumul » et des lignes « 8 Heures », « 1 Journée de 8h ». V22.27 : plusieurs captures = pages d'un même bulletin (`estLot`, `lire([f1, f2])`, `rendre([…])`) ; `ocrLire` relit la page entière (seuil plus clair) si des montants manquent ; `ocr.js` `nettoie` traite aussi les bandeaux gris et noirs, `milliers` recolle « 1 » « 412.50 » (V24.24 : même règle pour le texte d'un PDF, `milliers` dans `lecteur.js`, pour la lecture et pour la visionneuse) ; V22.41 : `coherence` (formats/bulletin.js) vérifie les montants entre eux et note les doutes dans `doc.doute` (affichés par `bulNote`, bulletins.js). V24.30, captures de bulletins : chaque ligne utile est relue de près (`bandes`, `ligneDePres`, `moteur().relire`, `fusion` dans `ocr.js` : découpée dans l'image d'origine, en gris, agrandie, traits effacés), puis `complete` (lecteur.js) garde la première lecture pour ce qui manque ; `bulletin.js`, paramètre `ocr` : `netImposable` (règle exacte : net social + CSG/CRDS non déductibles − heures sup. exonérées), `heuresDuBrut`, `dateEnTete` (date devinée, notée dans `doc.doute`), `sousCase` ; `doc.sansDate` : case « Date de paiement » vide (message de `bulNote`). V24.32, vitesse (résultat identique au pixel près) : `nettoie` et `bicubique` sautent ce qui est blanc et lisent la mémoire dans l'ordre ; `atelier` prépare l'image dans un processus à part pendant que le moteur démarre ; images données au moteur sans compression (`pgm`) ; `relire` se partage entre deux moteurs si l'appareil a 4 cœurs et 4 Go (`navigator.deviceMemory`, donc pas sur iPhone). V24.35 : pages et lignes déjà lues gardées par image (`LUES`, `relu`) : ajouter une page ne relit pas les autres.
- `sw.js` (hors ligne ; V24.5 : l'appli s'ouvre toujours avec la version gardée sur l'appareil, une nouvelle version n'est gardée que complète, puis `majInit` (demarrage.js) l'affiche ; le reste passe par le réseau, 2 s au plus), `manifest.webmanifest`, `minima.json` (montants officiels), `confidentialite.html`, `notice.html` + `notice/` (notice d'utilisation), `outils/version.py`.

## Règles pour ne rien casser
1. Au chargement, un fichier ne peut exécuter que ce qui est défini en lui-même ou dans un fichier chargé AVANT lui. Le code à l'intérieur des fonctions peut appeler n'importe quel fichier : tout est chargé avant `boot()`, lancé en dernier par `js/lancement.js`.
2. Pas de `import … from` dans `js/`. Pour charger `pdf/` : `import(new URL('./pdf/…?v=' + APP_V, document.baseURI).href)` (un chemin relatif seul partirait de `js/…`).
3. Nouveau fichier de code : l'ajouter à sa place dans `index.html`, puis `python3 outils/version.py <numéro>`.
4. Chaque mise en ligne : `python3 outils/version.py 22.1` met le même numéro dans APP_V, « Quoi de neuf » (NEWS.v, règle : toujours la version en ligne), sw.js et les `?v=` de index.html (sans numéro : vérifie seulement).
5. Aucun script dans `index.html` : la CSP n'autorise que les fichiers du site et la connexion Google.
6. Ne pas créer de nom global qui existe déjà dans le navigateur (`open`, `name`, `top`, `close`, `print`, `status`…).
7. Le dépôt est public : aucune donnée personnelle dans le code ni dans les commentaires.
- Couleurs (V24.9) : toujours une variable de :root, jamais une couleur en dur, sinon le mode sombre casse. Fond d'une carte --card (jamais #fff), onglet choisi --sel, surface toujours foncée --nuit, bouton ou rond sous un texte blanc --accf, --okf, --redf ; --acc, --ok, --red pour les textes et les traits. Contrôle : intermittence/v24.9/ecr.js (compare = clair inchangé, sombre = contrastes et images).

## Trouver vite
- Un bouton : son `data-a="xxx"` → `grep -n "case 'xxx'" js/ui/evenements.js` (fonction `globalAct`).
- Un onglet : `PAGES.home` (accueil.js), `PAGES.agenda` (agenda.js), `PAGES.revenus` (revenus.js), `PAGES.droits` = Admin (admin.js).
- Un texte affiché : `grep -rn "le texte" js/`. Une fonction : `grep -rn "function nom\|const nom " js/`.
- Un style : `grep -n "nom-de-classe" css/app.css`, puis lire ces lignes. Les sections de fin (V18, #nnn, V21) complètent ou remplacent celles du début.

## Fichiers de code (ordre de chargement)

### js/theme.js
V24.9 mode sombre : chargé avant les styles, sans « defer », pour éviter un éclair blanc. Choix gardé sur l'appareil ('507-theme' : clair, sombre ; absent = automatique, comme l'appareil), posé en data-theme sur <html>. noirTxt : les aides disent « en blanc » au lieu de « en noir ».
Noms : THEME_K, THEME_NUIT, themeLit, sombre, themePose, themeChoisit, noirTxt

### js/garde.js
En premier après theme.js : note si un fichier de code n'a pas pu être chargé ou contient une erreur (le message de secours reste alors affiché).

### js/moteur/base.js · 383 lignes, 78 Ko
Moteur : constantes, « Quoi de neuf », dates (jours UTC), nombres et formats, version (APP_V), données S, minima.json, paramètres datés, conventions.
Noms : LSKEY, TEST, NEWS, newsH, DAY, MOIS, MOISC, JOURS, TYPES, D, DS (V24.7 : résultats gardés dans DM et DSM), wd, ymOf, ymAdd, ymFirst, ymLast, ymDays, ymCmp, addYear, monthName, monthCap, monthYear, TODAY, CURYM, refreshToday, setToday, num, has, r2, NF, nf, thin, fN, fE, fC (V24.48 : grands montants, centimes plus petits, rend du HTML), fH, fD, fDn, fDM, jour1 (V25.6 : « 1er » dans une phrase), copyNum, copyMoney, APP_V, DEF_P, blankS, S, MINIMA_DEF, MINIMA, minimaOk, minimaApply, neutreFrom, minimaFetch, PARAMS, PLC, paramList, pAt, offAt, CONV_DEF, CONV_KEYS, convPose (V24.6 : « Jour férié » changé à la main vaut aussi pour ferN = 1er janvier et Noël, et pent = Pentecôte), convRules, convLabel, NEUTRE, sansMilliers

### js/moteur/activites.js · 94 lignes, 6 Ko
Moteur : activités (contrats) : identifiants, valeurs par défaut, durée, chevauchements, phrase des dates.
Noms : newId, blankAct, ACT_DEF, compactAct, expandAct, actDur, nJours, overlaps, dayList, isDiscontinuous, groupRuns, actRuns, datesPhrase

### js/moteur/heures.js · 55 lignes, 4 Ko
Moteur : heures d'un contrat (5.1) : base, pauses, horaires, cachets, heures minimum. partsJour : part des heures de chaque jour travaillé (V24.5).
Noms : partsJour, partEntre, hm, empOf, base, pauseAuto, dayInfo, hasHoraires, artCach, autoHeures, minHeures, coupPerso, artTv, musOf, comedien, CACHET_H (V24.12 artistes de télévision : cachet de 9 h), artHor, cachDef (V24.15 artiste : a.cach 'oui' au cachet / 'non' à l'heure / '' ancien contrat ; a.cAuto = 1 cachet par jour ; employeur : e.cach, e.baseC prix du cachet, e.rate taux horaire. Au cachet : brut = cachets × prix, sans heures sup. même avec des horaires (V24.17, sauf comedien), a.heures = heures en plus ; à l'heure : heures faites × taux, sans minimum par jour ; heuresBul : les heures du bulletin ne doublent pas les 12 h du cachet)

### js/moteur/micro-entreprise.js · 186 lignes, 18 Ko
Moteur : auto-entrepreneur (URSSAF, CFP, versement libératoire, TVA, ACRE), SMIC daté, heures retenues, plafonds.
Noms : isAE, AE_AB, AE_NL, AE_TK, aeNatList, natAt, aeNatOf, lastAeNat, aeCotRate, fPc, aeDate, aeYm, AE_FK, aeArt (V24.6 activité artisanale, S.p.aeArt : formation 0,3 %), cfpRate, AE_VK, vlRate, tvaSeuils, aeEmis, tvaState, vlPer, vlOn, vlSave, AE_NOPT, aeNatForm, aeAdminH, pcList, vlTxt, vlSecH, acreEnd, acreRed, acreTxt, acreF, smicAt, aeHeures, heuresEst, hasHb, heuresOf, CAT_ZERO, CAPS, CACHETS_MAX, CAPC, capHoursMap, capOf, heuresRet, heuresRetBrut, heuresCumul

### js/moteur/brut-net.js · 285 lignes, 27 Ko
Moteur : jours fériés, nuit, brut (5.1), net et impôt à la source (5.2), alertes (5.5).
Noms : easter, HOL, CS_COL, IJ_COL, holidays, holidayOf, HOL_LBL, nightMinutes, lundiDe, joursH, semainesDe (V22.23 contrats à la semaine : 5 jours chez un employeur dans la semaine civile → paliers w1h… de la convention ; a.sem auto/jour/sem), genOf, decoOf (V24.6 choix de la fiche en production audiovisuelle, a.gen et a.deco, gardés pour l'employeur), reglesDe (convention, employeur, puis ces choix : à utiliser au lieu de convRules pour un contrat), nuitDe (nuit selon la saison en fiction), holTaux, voyJ, voyDe (prime de voyage ; télédiffusion : part de journée, a.voy j05, j1, j15), calcBrut, brutOf, neutreRate, pasNeutre (taux neutre : mois par mois au-delà d'un mois), isPaidElsewhere, bulManquant, nets, impInfo, tauxAt, persoRate, transmisAt, ftPeu, joursFlous, alerts, isPlanned, avantPas, tauxConnu, tauxDoute, semOf, sem5, depassOf, bulDu, heuresPay, reglEcart, reglLoin (date de règlement douteuse, signalée dans l'Agenda), reglMsg (V25.6 : phrase de la fiche)
V22.46 : S.p.revImp ('apres' au départ, 'avant') remplace revAI pour le résumé de Revenus ; impMot écrit « avant impôt » ou « après impôt » (V25.6 : « prélevé » et « à ton taux » essayés puis refusés, trop longs ; la différence est expliquée par une bulle « ? » sur l'Accueil et dans Finances, qfDe, aide.js, et par la FAQ). S.p.paidTo ('2025-07') : mois marqués payés, aucun montant changé (payeJusqua, tileSolde).
V24.12 conventions relues sur Légifrance (25/12/2026). Prestataires (IDCC 3252) en deux clés : `presta` (annexe I, audiovisuel et cinéma) et `prestaSv` (spectacle vivant et événement). Règles de minima.json : `dispo` (13 : temps de disponibilité, majoré aussi dans une semaine complète, jamais compté dans les 35 h) et `hsem` (heures sup. de la semaine dès le premier jour, pas de contrat « à la semaine »). Artistes en `prod` et `tele` : reglesDe pose les règles du comédien (IDCC 1734) ou du musicien (a.mus), a.gen 'dir' = en direct ; heuresPay : un cachet sans heures compte sa journée de base.

### js/moteur/mois.js · 81 lignes, 8 Ko
Moteur : répartition mensuelle, congés spectacles (Audiens). monthShares : pour chaque mois d'un contrat, f = part du calendrier (brut, net, impôt), h = part des heures d'après les jours travaillés (V24.5).
Noms : monthShares, monthStats, CSN, csBuls, csList, csPay, csSorted, csRecv, csAvantPas, csAp, csNI, csMonth, csKey, csTiles, bulAvantPas, csPeriode (V24.8 : bruts du 1er avril au 31 mars, 10 %)

### js/moteur/arrets.js · 149 lignes, 14 Ko
Moteur : arrêts et congés (V22.45) : jours comptés 5 h, jours qui allongent la période, jours retirés pour le salaire de référence ; indemnités journalières reçues et estimées ; rappels.
Champs d'un arrêt : type (ARRETS), start, end, ald, carence ('' = 3 pour une maladie), indem ('' Sécurité sociale, 'audiens' maternité seulement, 'non' personne), ijs [{id, d, net, pas}] versements, decl et reins (rappels faits). Pas de jours ni de days : un arrêt va du premier au dernier jour.
Règles : arretJours (h, n, x), sources en commentaire. arretsJours : tous les arrêts, un jour compté une seule fois (gardé dans CAPC.arrets). arretEffet : ce que la fiche affiche. ijBase (12 mois avant, condition 150 h / 600 h, plafonds), ijJour, ijEst (les versements remplacent l'estimation), ijTous par mois et par organisme → calc().ij, lu avec ijMois(ym) et ijAny(). À mettre à jour si la loi change : taux et plafonds dans ijBase et ijJour, IJ_AUDIENS, et la CSG (minima.json, csgrr). V25.6 ijPart(arrêt, date du versement) : part imposable, changée par la loi pour les revenus de 2026 (accident du travail : tout, ALD : la moitié).
Noms : ARRETS, isArret, isAld, isConge, typeNom, indemDe, carenceDe, arretFin, contratsSpan, arretJours, arretsJours, nbJours, arretEffet, ijCsg, ijNet, IJ_AUDIENS, ijPart, ijNI, ijQui, ijVers, ijBase, ijJour, ijEst, ijTous, ijMois, ijAny, arretDecl, arretRepr, arretRappels, naissLim (V24.8 : date limite pour prévenir d'un congé de naissance)

### js/moteur/droits.js · 344 lignes, 32 Ko
Moteur : droits ARE (5.4) : 507 h, AJ, franchises, CSG, examen anticipé, simulation.
V22.35 (guide France Travail) : AJ_MAX, ALSACE, cpRateOf (> 24 j → 3/mois), moisCivils, waitDue (1 délai d'attente par 12 mois), exam().nht (sans formation) et .srAll (tous régimes, franchise salaires), report d'examen si contrat en cours à la date anniversaire (info.report), simulateRight : franchises du mois puis reliquats CP et salaires.
V22.45 arrêts (jours calculés par arrets.js) : exam() compte 5 h par jour de la période une seule fois, allonge la période (r.neut), recalcule le salaire de référence après une maternité, une adoption ou une ALD hors contrat (r.sr ; r.srReel = salaires réels, r.conge = jours retirés) ; simulate() renvoie aussi ij.
V22.43 : simulate() compte tous les droits commencés (rightsRun : chacun jusqu'à la veille du suivant ; le prochain droit reste exclu, #86) et l'ARE reçue sans droit enregistré. Trop-perçu d'une réadmission : tropOf (estimation : franchises jamais appliquées + ce qui a été versé depuis le début du nouveau droit après un examen anticipé), remplacé par le montant demandé S.rights[].tp (bouton sous « Saisir une notification » : tropBtnH, V22.44 ; carte « Trop-perçu » d'Admin, juste après : tropCardH dans admin.js, fenêtre openTrop dans reglages.js) ; tpr '' = retenu (tpm par mois, sinon part saisissable saisie(mois, date) : tranches datées `saisie` de minima.json, V25.6), 'moi' = remboursé (tpd 1er jour, tpn nombre de mois). Résultat : info.trop et sim[ym].tp (retenu, déjà retiré de are), tpEst (même chose, mois où l'ARE reçue est saisie), tpMoi / tpNI / tpL (remboursé : à retirer de are et du net imposable) ; info.own = part du droit en cours dans un mois partagé.
V24.5 CSG des allocations datée (minima.json, csgrr), à la date du versement : ajMois(aj, ym) donne le net d'un jour pour un mois payé (aj.net = montant de la notification ou du premier versement). finsContrat : fins de contrat des annexes 8 et 10 seulement.
V24.8 (points 55 à 58 et 60 du rapport) : cours donnés (a.ens, régime général : 70 h au plus sur la période, 120 h avec S.p.ens50, 338 h avec les formations, jamais dans le salaire de référence ; r.ens, r.ensRet). Hausse du 1er juillet : hausseDe applique le taux daté `reval` de minima.json au salaire de référence, ou le montant noté S.rights[].revn ; aj.rev = {ym, net, brute}, lu par ajMois. sansDroit(info) = pas 507 h à la date anniversaire : clause de rattrapage (338 h, n10 ouvertures sur 5), heures de plus de 12 mois (examPlus : 42 h de plus par 30 jours). avisJour(ym) = montant par jour de l'avis de paiement, comparé au droit.
V25.6 franchise salaires : SMIC journalier de 5 h (35 h / 7 jours). areRate(ym, montant d'un jour) : au taux neutre, France Travail applique le taux du montant journalier × 26, pas celui du total du mois. Taux de CSG : la notification (S.rights[].csg) passe avant les taux datés d'Admin (S.csgs) ; le choix des Réglages a été retiré (S.p.csg repris par adopt, id csg-2000).
Noms : P, plafond, curCSG, csgPlein, CSG_ND, csgTaux, payeLe, csgJour, ajMois, finsContrat, areKde, ALSACE, ajCalc, franchises, cpRateOf, moisCivils, waitDue, nextAlsace, EXAM_FORM_MAX, subYear, exam, hoursByMonth, rightAJ, rightsSorted, currentRight, rightEnd, rightSet, rightsRun, rightBefore, rightsInfo, nextRight, anticipatedNow, simulateRight, rightFr, frLeftAt, tropCalc, tropOf, SAISIE_F, saisieL, saisie, areRecu, areImpK, areRate, areK, simulate, ajMax, moisPart, estEns, ensMax, juilletDe, hausseDe, ajBase, examPlus, sansDroit, avisJour

### js/moteur/virements.js · 143 lignes, 10 Ko
Moteur : virements attendus et reçus (tuiles), mois à déclarer.
Noms : payPer, subsetSum, tileKey, payOf, tileBase, tilesForMonth, tilesForMonthRaw, FT, ftTile, evalTile, setTileRecv (V25.6 : virement noté une autre année que celle du contrat, date vide et regAuto : payeNote, brut-net.js), monthPayColor, declJour (V24.6 : le 26 en février, minima.json actu02), declMonth, declOpen, declWindow, payDefYm, BASCULE, payeJusqua, tileSolde

### js/moteur/versements.js · 51 lignes, 5 Ko
Moteur (V24) : versements libres d'impôt. S.versM = versement mensuel daté (comme les taux), S.vers = versements notés ou confirmés. V24.1 : le versement mensuel ne court que les mois où le taux n'est pas transmis (transmisAt) ; vsFin, vsLibreDes (premier mois programmable, '' = aucun), vsCompte. Un mois est 'ok' (compté), 'du' (15 passé, à confirmer sur l'Accueil) ou 'futur' (jamais confirmable). impSolde (impots.js) déduit vs (faits) et vf (à confirmer ou à venir dans l'année). Règle : l'appli ne dit jamais quoi verser ni quand.
Noms : vsJour, vsPasse, vsLignes, vsPrevu, vsNote, vsAuto, vsMois, vsDus, vsProchain, VS_ANNEE, vsFaits, vsReste, vsSomme, vsEffet, vsProgramme, vsConfirme, vsRemet

### js/donnees/stockage.js · 117 lignes, 9 Ko
Données : sauvegarde (serialize), migration des anciennes données, adopt.
V24.5 : ecrit() = seule façon d'écrire les données et leurs marques de synchro, toujours ensemble ; mémoire pleine : PLEIN, rien n'est à moitié écrit.
V24.47 : propre() nettoie dans adopt les identifiants, dates et codes (CODES) d'une sauvegarde piégée ; textes libres inchangés. RÈGLE : tout ce qui vient des données passe par esc() à l'affichage, identifiants compris (data-id). Un nouveau champ « identifiant, date ou code » s'ajoute dans CODES.
Noms : serialize, migrate, adopt, ecrit, PLEIN, CODES, codeNet, propre

### js/donnees/secours.js · 198 lignes, 18 Ko
Données (V24.5) : copies de secours. Avant la première écriture du jour, d'une nouvelle version, ou d'une grosse perte (secPerte), `ecrit()` appelle secAvant() : l'état d'avant est gardé sur l'appareil (IndexedDB « 507 », stores infos et copies) et, une fois par jour, dans Google Drive (secDrive, fichiers 507-secours-….json). secTrop choisit celles à retirer (7 derniers jours, puis une par mois, 3 mois). Marques légères dans localStorage SECK. secOuvre() : au démarrage, données illisibles ou disparues → copie illisible gardée dans SECIL, rien n'est écrit dans Drive (secPd), reprise depuis Drive ou la dernière copie (secRetrouve). Fenêtres : openSecours (Réglages › Compte ; une copie par jour, les autres du jour repliées), secVoir (ce qui manque, à cocher).
Noms : SECK, SECIL, secM, secMSet, secJ, secPerte, secTrop, secDb, secInfos, secOte, secLocal, secAvant, secDriveListe, secDriveOte, secDrive, secEfface, secOuvre, secRetrouve, secPd, secRevenu, secAlerteH, secLigneH, openSecours, secManque, secVoir

### js/donnees/synchro.js · 179 lignes, 15 Ko
Données : synchronisation fusionnée fiche par fiche (#214), annulation.
Noms : SYK, TOMB_KEEP, SCHEMA, RS, RI, EX, WV, MIN_ST, B36, stMs, SY, syLoad, sySave, nowC, tick, observe, curSt, encT, decT, recsOf, buildS, syncStamp, syncResetAll, syMerge, sySig, syRemote, syLocal, SY_DEFER, syncApply, syncLinks, syncOn, syncDone, restoreAsk, syncUndo, prevKeep, prevGet

### js/donnees/import-orlaim.js · 47 lignes, 5 Ko
Données : import Orlaim (texte tabulé), clé de doublon.
Noms : parseOrlaim, dupKey

### js/ui/base.js · 57 lignes, 5 Ko
Interface : $, esc, icônes (I), état de l'interface (U), cache de calcul, changed (enregistrer), toast.
Noms : $, esc, SUGS, svg, I, U, CACHE, calc, GARDE, garde (V24.7 : garde(clé, calcul) retient un calcul par année jusqu'au prochain changed()), saveT, changed, saveLocal, saveLocal0, toastT, toast, saveNow, toastOff, undoToast, retire, supprime, armNow, armOk

### js/ui/animations.js · 209 lignes, 20 Ko
Interface : animations (#196).
Noms : RM, FXQ, FXFROM, fxAfter, fxRun, EASE_OUT, plusPt, fxPlusOpen, fxPlusDe, fxPlusIn et fxPlusOut (V24.73 : menu du « + »), fxSheetIn, fxSheetOut, fxFenIn et fxFenOut (V23.19 : fenêtres avec fen: 'sélecteur du bouton d\'où elles sortent'), fxPickParts, ZK, fxPickOrigin, fxPickOpen, fxPickClose, fxPageIn, EASE_ACC, fxToggle, FX_BOUNCE, fxFinder, fxLater, SEG_FX, segSlide, fxGlow, fxCollapse

### js/ui/couches.js · 148 lignes, 16 Ko
Interface : fenêtres (LAYERS, sheet), PAGES, renderPage, navigation, petits morceaux d'affichage.
Noms : LAYERS, openLayer, closeLayer, PDOWN, releasePtr, drawLayer, taFit, drawLayer0, sheet, renderAll, enSaisie, fondRender (V24.19 : redessin venu de la synchro, attend la fin de la saisie), PAGES, go, go0, renderNav, renderPage, afterPage, calmMotion, mcToggle (V24.44 : « Détail » de la carte du mois), payToggle, h507 et hMq (V25.6 : heures et heures manquantes, jamais arrondies à 507 avant le seuil), hPill, hBarH, capF, longDate, shortDay, plural, mShort, segH, AGMV, paySet

### js/ui/retour.js · 52 lignes, 3 Ko
Interface (V22.46) : bouton Retour du téléphone et touche Échap. bkList() liste ce qui est ouvert, du plus ancien au plus récent, avec la façon de le fermer ; bkSync() tient l'historique du navigateur au même nombre d'étapes. Toute nouvelle chose qui s'ouvre par-dessus la page (bulle, plein écran) s'ajoute dans bkList(), et appelle bkSync() quand elle s'ouvre ou se ferme.
Noms : BK, bkList, bkSync, bkDo

### js/ui/clavier.js · 26 lignes, 2 Ko
Interface (V22.46) : touche Tab sur ordinateur. Rien tant que Tab n'a pas servi ; ensuite tout élément data-a devient atteignable (tabindex, role), Entrée ou Espace l'ouvre, la page sous une fenêtre est inerte, le clavier revient au même endroit après un redessin.
Noms : KB, KB_OK, kbSel, kbSync, kbIn

### js/ui/aide-onglets.js · 60 lignes, 23 Ko
Interface : aide « i » de chaque onglet, avertissement.
Noms : pageInfo, AVERT, avertH, COL_HELP, EMP_HELP, colHelpH, HELP, openHelp

### js/ecrans/accueil.js · 331 lignes, 41 Ko
Écran Accueil : carrousel, bandeau des mois, tuiles virements, heures.
Noms : moisActifs (V24.6 mois de la moyenne d'heures), taxInfo, carRappels, carOrder (V24.42 : rappels à faire d'abord, puis 507 heures ; l'Accueil s'ouvre sur la première page), impFait, impRappel, taxDef, taxCur (V24.3 : mois de la page Impôts, il change le 15), BD_GO (V24.1 : l'intitulé d'une page du carrousel ouvre sa page), BD_ICO, titI (V24.11 : titre d'une carte avec son icône), bandH (icône et nom en haut d'une page du carrousel), jourH, curCar, carouselH (V25.5 : urg = actualisation pas faite à J-3, barre, pastille et bouton en rouge), fitCarousel, paysH, tileDirty, CAL_I, monthHdr, BELT_SW_W, BELT_N, BELT_S, BELT_SW, beltH, beltSet, beltTo, beltRecenter, pillOf, pillCap, pillAnim, beltOf, beltsInit, payHdr, tileOpenH, pickerH, tileH, hoursPeriod, hours12H, jourActs, rappelHor, veilleManque, jourH, areDebut, areRappel, areCarH (V24.42 : page du carrousel qui rappelle de remplir l'avis de paiement), offH (V24.79 : bandeau rouge sans Google Drive, « Vider le navigateur efface aussi 507 » ; une ligne calme pendant 7 jours après un fichier de sauvegarde, S.p.lastFile ; V25.6 efface7 : navigateur qui efface tout après 7 jours, le bandeau le dit)

### js/ecrans/agenda.js · 189 lignes, 22 Ko
Écran Agenda : liste et calendrier, cartes France Travail.
Noms : agScroll, agStatPrev, agStatRaf, agStatAnim, agView, AGVFX, agViewGo (V25.2 : bascule animée, seul endroit qui change la vue), CLOCK_I, LIST_I, agViewTogH, agDayMap, agCalH, ftCardH, evH, rangeList, dcolH, remH, LOUPE_I, facH (V24.75 : facture comptée ce mois-ci, mission commencée un autre mois ; dans le mois de la mission, evH met le montant en gris italique, .n.hors, et « comptée en … » ; V24.76 : tuile estompée, .ev.fac.off)

### js/ecrans/recherche.js · 37 lignes, 4 Ko
Fenêtre de recherche (loupe de l'Agenda) et contrats d'un employeur (Revenus › Par employeur) (V22.46) : openRech() ou openRech('Nom', '2025').
Noms : RC_PAS, rcNom, rcTexte, rcListe, rcLigne, openRech

### js/ecrans/fiche.js · 625 lignes, 69 Ko
Fenêtre Fiche d'activité (contrat) : champs, calendrier, horaires, primes, enregistrement.
V23.6 liste des types (ficheH) : seulement ceux de l'onglet choisi ; pas de liste pour une facture neuve ; ALD = case dans la fiche maladie (arret.js) ; un ancien type « adoption » est gardé et s'affiche sous « Maternité ou adoption ».
RÈGLE des heures : syncAuto(a, true) garde les heures déjà remplies (options, brut, employeur d'un contrat enregistré) ; seuls les horaires, les jours (heures automatiques) ou un champ vidé les recalculent. hRange et hRend : heures et cachets rendus quand on revient au mode de paie ou au type d'avant.
Noms : sNum, clone, TYPE_OPTS, ARRET_OPTS, syncAuto, copieJours et copieCle (V24.82 : contrat dupliqué, F.mod = horaires et pauses de chaque jour de l'original), hCle, hSig, hRange, hRend, primesOf, primesDans, syncPrime, lastCoffre, catDefaut et catEmp (V23.45 : catégorie d'un nouveau contrat ; S.p.catLast = dernière enregistrée, F.catMain = choisie à la main), cachSuit, cachMode, cachBul, cachVide, baseManque, qteTxt (V24.15 mode de paie d'un artiste ; F.cachMain = choisi à la main), openFiche, selPhrase, draftWithSel, applySel, calTap, calH, ficheH, BRUT_ECART, pasNombre, douteH, colCard, ficheEmploi, aeH, horairesH, parseHM, tpopH, horSet, tpAfter, ficheAutre, knownEmps, empMenage (V24.16 : oublie les réglages des employeurs sans contrat ni brouillon, à chaque nouvelle fiche), empNouveau (V23.18 : réglages d'un employeur ouverts tout seuls ; V23.21 : tant que son salaire de base manque), empRegler, ficheInput, prelTxt (V23.49 : impôt prélevé comparé au taux saisi), ficheAct, saveFiche, duplicate, ficheMiss, ficheFt, ficheFtSync, ficheKind, ficheType, sugNames, tpNext, delAct, ensH (V24.8 : « J'y donne des cours »)

### js/ecrans/arret.js · 102 lignes, 12 Ko
Fiche d'un arrêt ou d'un congé (appelée par ficheH de fiche.js), tuile de l'Agenda, rappels de l'accueil (V22.45).
Noms : akv, alH, nJ, motDe, arretMiss, ficheArret, arretDatesH, arretDroitsH, arretIjH, arretFaireH, arretInput, arretNet, arretPh, arretChips, arretCarH

### js/ecrans/brouillon.js · 79 lignes, 6 Ko
Brouillon d'une fiche contrat, facture ou arrêt fermée sans enregistrer (V22.46) : gardé sur l'appareil seulement ('507-brouillons'), jamais envoyé vers Drive ni dans la sauvegarde. brNote (à chaque saisie), brClose (fermeture), brOpen (reprise), brHomeH (bandeau de l'accueil).
Noms : BR_KEY, BR_MAX, BR_DUREE, BR, brSig, brBase, brPack, brDirty, brWrite, brAll, brDrop, brClear, brSave, brNote, brFlush, brClose, brGet, brOpen, brPut, brTxt, brFicheH, brHomeH, brAct

### js/ecrans/revenus.js · 434 lignes, 57 Ko
Écran Revenus (onglet « Finances » du menu, page 'revenus') : colonnes, tableaux, carrousel, récapitulatif de l'année (recapExport : tableur, ou PDF par recap-pdf.js).
Noms : REV_COLS, REV_GRP, REV_DEF, REV_ORDER, revColsSel, autreOn, FAC_K, colOn, EMP_COLS, EMP_ORDER, EMP_DEF, revRow, dataYears, sumRows, axisStep, revSlL, revCarH, revCarInit, recapData, recapExport (tableur), recapCt (option « détail des contrats »), recapContrats (détail des contrats du PDF), recapPdfExport (contenu du PDF), revSumHdr, revCur, revMonths, COLC, AP_K, colC, colTh, cellH, ST_L, colsPanel, revTable, empsData (données du tableau par employeur, écran et PDF), empFmt, empsH, revYearsH, colTip, revApres, impMot, openPaidTo

### js/ecrans/recap-pdf.js
Récapitulatif de l'année en vrai fichier PDF (V24.54), sans bibliothèque ni fenêtre d'impression : pdfDoc écrit le fichier (Helvetica, Windows-1252), recapPdf fait la mise en page (tuiles, tableaux sur plusieurs pages).
Noms : PDF_W, PDF_CP, pdfCodes, pdfLarg, pdfLignes, pdfDoc, recapPdf

### js/ecrans/admin.js · 249 lignes, 34 Ko
Écran Admin (page interne « droits ») : onglets France Travail, Congés Spectacles, simulation.
Noms : DTABS, DTAB_OLD, impBtnH, notifCardH, droitsFisc, droitsCs, slideSeg, droitsGo, hoursBodyH, tauxDue, frRowH, plafondMonth, tropDet, tropPer, tropTxt, tropRows, tropBtnH, tropCardH, droitsStatut, droitsSimu, selPill, histH, projH, friseH, sansDroitH (V24.8 : « Et si je n'ai pas 507 h ? », U.ratOpen), ratOuvert, avisDernier, avisLigneH, avisEcartTxt, csEstH (V24.8 : estimation des congés), avisGros (V24.10 : alerte de l'avis de paiement à partir de 0,50 € par jour)

### js/ecrans/impots.js · 218 lignes, 27 Ko
Écran Finances › Impôts : détail par bulletin, solde, éléments manquants.
Noms : declBlocH (V24.53 : bloc « Ma déclaration d'impôt », toute l'année), impData, impSolde (gardé par année, V24.7), impSolde0, impAlert, impMissList, openImpMiss, impMois, impTab, impTabMois, impDecal, impDetH, impPage, impMonthH, impIncH, tauxDouteH

### js/ecrans/versements.js · 149 lignes, 15 Ko
Versements libres (V24) : bloc de l'Accueil, page Impôts (vsHomeH(tm) : versement du mois affiché, taxCur dans accueil.js), carte d'Admin › Taux d'impôt (vsCardH), lignes de la carte Impôt (vsDetH), fenêtres. Toutes les actions `data-a="vs…"` passent par vsAct ; les champs du bloc (`data-vs`) par vsInput, sans redessin.
Noms : vsLe, vsLong, vsE, vsNb, vsMontant, VS_FUTUR, vsDans, vsHomeH, vsChange, vsInput, vsCardH, vsDetH, vsTete, vsLibreH, vsChamp, vsGris, VS_MIN, openVsMod, openVsLigne, openVs, vsMiss, vsAjoute, vsDit, VS_T, vsAct

### js/ecrans/reglages.js · 396 lignes, 52 Ko
Fenêtre Réglages : onglets, historique des paramètres, formulaires, notification FT, employeurs, conventions.
V24.86 titR(clé, titre) : titre d'un bloc des Réglages avec son icône (REG_ICO).
Noms : REG_ICO, titR, openSettings, regGo, RTABS, regSeg, settingsH, settingsInput, settingsAct, shareApp, copyText, openTextDlg, FORM_NOTIF, openHist, histForm, moisH (V24.1 : champ « mois » d'openForm, t: 'mois', min, max ; calendrier des mois, l'année en haut), openForm, notifLire, editIn, RIGHT_FIELDS, tropV, tropDu, TROP_FIELDS, tropMiss, openTrop, empMods, empFen, openEmp (fenêtre salaire de base et convention), openEmpRegles (V23.19 : fenêtre des règles de la convention), CONV_LBL, CONV_GRP, isNo, convFieldsH, openConv, csgMiss, dateOk, rightMiss, tauxMiss, convOff, bkSave, openAsk, nbOk, baremesH (V24.8 : carte « Barèmes officiels », Réglages › Calculs)

### js/ecrans/effacer.js · 39 lignes, 5 Ko
Fenêtre « Effacer mes données » (V24.39, bouton rouge dans son bloc V24.40 ; bouton `effacer`, tout en bas de Réglages › Compte, absent en mode test) : sauvegarde proposée, mot EFFACER à écrire, copie de 7 jours (prevKeep('efface'), « Revenir à avant l'effacement »), sinon rien n'est effacé. V24.69 : si le calendrier « 507 » part aussi (effCal), alerte dans la fenêtre et deuxième confirmation (effAgenda).
Noms : EFF_MOT, effOk, effLigneH, effCal, openEffacer, effAgenda, effGo

### js/ecrans/siret.js
SIRET des employeurs (V24.58) : validé une seule fois à la lecture d'un bulletin (F.sir, .sirv par-dessus la fiche, visionneuse zoomée dessus par pvSiret), saisi ou corrigé depuis « Préparer ma déclaration ». Gardé dans S.emps[nom].siret (liste) et a.siret (contrat). Lu par siretDe (pdf/formats/bulletin.js). Classement : taxCle, taxNom, taxTri (declarer.js ; V24.82 : du plus gros montant au plus petit, plus par SIRET). V24.59 : SIRET d'une autre entreprise (SIREN différent) sous un nom connu = invitation à donner un autre nom (sirNom : siretRenomme, ce contrat et ceux du même bulletin seulement) ; siretEmp retrouve ensuite l'employeur par son SIRET (bulNew, bulNeuf, bulMatch). Nom saisi différent de celui du bulletin (nomDiff) : renommer proposé une fois (S.emps[nom].nomVu), siretRenTout, tous les contrats à l'enregistrement (siretGarde).
Noms : CS_SIREN, siretNet, siretFmt, siretCle, siretOk, empSirets, siretDuContrat, siretErr, siretAjoute, siretLu, siretFicheH, siretApres, siretAct, siretGarde, siretEmp, siretNomErr, siretRenomme, siretRenTout, nomDiff, nomPris, memeBoite, openSiret (V24.62 : le document lu s'ouvre dans la visionneuse, L.sirVu ; V24.65 : nom différent signalé, renommer proposé), siretRenLigne, siretCoche, sirNumH, sirNomH, sirSwH, sirFtH, sirErr, sirVoir (V24.65 : morceaux communs des fenêtres du SIRET ; le numéro se corrige dans son champ, plus de fenêtre « Corriger »)

### js/ecrans/declarer.js · 225 lignes, 28 Ko
Fenêtres « Préparer ma déclaration d'impôt » et Déclarer (actualisation).
V24.70 RÈGLE de la page de déclaration (et de son PDF) : rien n'est calculé ni estimé, seulement des sommes de montants officiels saisis ; chômage et arrêts recopiés des attestations fiscales (S.p.taxOff). Les tableaux de Finances, eux, montrent le brut et le net estimés avec « ~ » (m.est, r.est, e.est).
Noms : payYear, taxRows, HS_PLAF, taxHS, AE_CASE, AE_CASE_VL, taxAE, taxOff, taxAre, taxCours (V24.53 : année en cours, arrêtée à aujourd'hui ; V24.55 : ronds grisés, un message explique pourquoi), taxArePas, taxPdfR, taxPdf (V24.61 : PDF de la page par recapPdf, V24.66 : 1GH en colonne du tableau 1AJ ; rubriques 1AJ, 1GH, 1AP, 8HV), taxDet (V24.83 : option « détail des bulletins » du PDF), openTax, taxH, openDeclare

### js/ecrans/chargement.js
V24.31 : écran de chargement (appli floutée, image qui devient nette, barre, Annuler) pendant la lecture d'une capture ou d'un PDF (V24.88 : PDF ordinaire aussi, feuille blanche, page floue par chargeImages, puis un seul balayage dans chargeFin, V24.89 ; les pages sont dessinées une seule fois, pour cet écran et la visionneuse : PVPRE, pvLarg). Ouvert et suivi par pdfLire (import-pdf.js) ; Annuler, Retour et Échap arrêtent le moteur (AbortSignal passé à lire(), pdf/lecteur.js).
Noms : CHARGE, chargeBarre, chargeOuvre, chargeVa, chargeImages, chargeFin, chargeStop

### js/ecrans/import-pdf.js · 320 lignes, 32 Ko
Import de documents PDF (appelle pdf/lecteur.js) et import de jours.
Noms : PDF_ERR, estImg, empKey, empSame, empKnown, lastCatOf, impH, impSpan, impFlou, impMatch, impQty, impJours, impQtyTxt, PDF_IN, PDF_LAST, PDF_DROP, pdfChoisir, pdfFichiers, pdfTactile, PDF_PHOTO, pdfSource (téléphone : galerie ou PDF), pdfOuvrir (V24.61 : à utiliser pour tout choix de document), pdfPick, pdfNom, ficH, pdfLire, lotNom, pdfRead, bulPage (V22.27 ajouter une page à un bulletin lu sur des captures), pageAutre (V24.35 : page clairement mauvaise refusée, d'après doc.lien = lien() de pdf/formats/bulletin.js), openImport, openImpDays, impApply, importH, EMP_ALIAS, EMP_COURANT, empDans, empMots, impCorr, pdfDup, csDup (V25.6 : compare aussi le net imposable), notifDup, PDF_ACC, pdfOk, dupV

### js/ecrans/bulletins.js · 339 lignes, 37 Ko
V24.72 : bulOpen demande le contrat quand bulMatch n'est pas certain (import-unique.js).
Bulletins de salaire lus dans un PDF ; contenu de la fenêtre Déclarer (declareH). V24.5 : declPart = la part d'un contrat dans un mois (heures et cachets faits, brut au calendrier).
V25.6 bulletin commun à plusieurs contrats : le contrat qui le porte garde les nets ; chaque contrat garde sa part d'heures et de brut (heuresb, brutb), et `bulde` = id du porteur pour ceux « payés avec un autre contrat » (nbul '0'). Les fiches montrent et saisissent les TOTAUX. bulPartage : reprise des anciennes saisies, une fois (S.p.bulPartV1).
Noms : bulSpan, bulFlou, bulMatch, bulParts, BUL_F, bulLire, bulOpen, bulFill, bulDates, bulNeuf (V23.49 : bulletin lu dans un contrat pas encore enregistré), pageTitre, bulVide, bulInvite (V24.33 : fenêtre « Il manque la deuxième page », d'après doc.autrePage = pageManque de pdf/formats/bulletin.js), bulNote, bulPart, parStart, bulCand, bulPorteur, bulAvecLui, bulServis, bulAttente, bulGroupe, bulEst, bulTotal, bulEntier, bulAvec, bulJours, bulQui, bulAutreH, bulAjoute, bulRejoint, bulDonne, bulPartage, bulRepartir, bulCls, aeActsOf, declPart, declIn, declActs, toggleChk, declareH

### js/ui/evenements.js · 220 lignes, 21 Ko
Interface : TOUS les clics (globalAct : data-a → action), saisies, tuile virement. Dates : tapée au clavier ou proposée au clic (date de règlement vide, data-reg : dernier jour de l'activité, V24.21), une date affichée est prise à la sortie du champ, avec Entrée ou Enregistrer (dataset.dwait, dateCommit).
Noms : findTile, layerOf, pageInput, simSet, simLive, softT, softRender, globalAct, dateCommit, dateLike, dateOuverte

### js/donnees/compte.js · 102 lignes, 9 Ko
Données (V23.20) : à quel compte Google appartiennent les données de l'appareil ('507-compte'). compteVu() avant toute synchro ; autre compte → compteChange (données mises de côté sous '507-compte-cote:<compte>', puis rechargement) ; données sans compte connu → compteAsk. gfetch et gcPret refusent un jeton non vérifié (CLOUD.vu). comptePerime() : page ouverte avant un changement, n'écrit plus rien. Toute nouvelle clé localStorage propre à une personne s'ajoute dans compteCles().
V24.47 : « Déconnecter et retirer mes données de cet appareil » (openRetirer, retirerIci) : ne touche jamais au Drive ; rien n'est retiré tant que driveComplet() n'a pas relu la sauvegarde du Drive et vérifié que chaque champ y est.
Noms : CPT, CPT_GEN, CPT_COTE, compteCles, GEN0, comptePerime, compteVide, compteVu, compteVoir, compteOk, compteChange, compteAsk, openRetirer, retirerIci, driveComplet

### js/donnees/drive.js · 241 lignes, 26 Ko
Données : Google Drive (connexion, jeton, envoi et réception), page de connexion.
V24.5 : googleLa() vérifie que Google répond avant de quitter l'appli (autoRenew, cloudLogin) ; driveRefus() dit pourquoi Google refuse (Drive plein, trop de demandes, accès).
Noms : googleLa, driveRefus, driveLit, driveEcrit, GCLIENT, GSCOPE, GFILE, DKEY, DTOK, CLOUD, driveOn, tokOk, undoH, cloudH, cloudH0, driveAJour (V24.7), agoTxt, gisLoad, redirApp, appUrl, oauthRedirect, oauthReturn, gisClient, cloudInit, googleOff, offMode, gateCheck, GLOGO, cloudLogin, cloudLogout, gfetch, driveFind, driveDone, driveErr, cloudPull, cloudSync, driveSync, syBase, syncRaw, driveUpload, cloudPush, autoRenew, gcSuite, GHINT, GAUTO

### js/donnees/agenda-google.js · 298 lignes, 28 Ko
Données (V22.48) : contrats envoyés dans le Google Agenda de l'utilisateur, sans serveur (calendrier « 507 » à part, autorisation calendar.app.created = seulement les calendriers créés par 507). Réglage (gcH, dans Réglages › Compte), aide iPhone / Android / ordinateur (openGcAide), couleur des événements par employeur : pastille à droite du champ Employeur (V23, gcDotH, seulement si l'envoi est activé), couleurs dessous avec animation (gcPalOpen, gcPalClose, .gpal ; Retour et Échap la ferment) ( S.emps[nom].coul = colorId Google « 1 » à « 11 », private.c = dernière couleur envoyée : une couleur changée à la main dans Google Agenda est gardée).
S.p.gcal = 'oui' et S.p.gcalId (synchronisés). gcEvts : événements voulus (emploi, facture, formation ; jamais arrêts, congés, suspensions ni montants). gcSync : après chaque synchro Drive réussie (cloudSync), compare avec le calendrier et n'écrit que les écarts ; identifiant fixe par contrat et par jour (gcIdEv), empreinte dans extendedProperties.private.h (changer le « 1| » de gcEvts si le format change, pour tout réécrire). V22.49 : envoi par paquets de 50 (gcPaquet, secours un par un gcUn), jours à venir d'abord, reprise automatique (gcReprend), GC.n = ce qui reste. gcFetch n'utilise pas gfetch : une erreur de l'agenda ne coupe jamais la sauvegarde Drive. Activation : gcActive → cloudLogin(true) → retour gcRetour → gcLance. CLOUD.sc = autorisations données.
Noms : GCSCOPE, GCAPI, GCID, GCSIG, GCASK, GC_JOURS, GC, gcOn, gcScope, gcPret, gcDraw, GC_COUL, gcCoul, gcTitre, gcHeure, gcNote (mission qui passe minuit : arrêtée à 23 h 59, vraies heures dans la note, V23.1), gcJours, gcHash, gcEmpr, gcIdEv, GC_MIEN, gcEvts, gcFuseau, gcCorps, gcMuet (V23.4 : délai maximal dépassé ou réseau), gcFetch, gcCal, gcListe, gcOp, gcPaquet, gcUn, gcEnvoi, gcErreur, gcCle, gcFini, gcReprend, gcSync, gcReste, gcVite, gcViteGo (envoi immédiat, sans attendre Drive : couleur choisie dans la fiche V23.3, contrat enregistré V23.5), gcActive, gcRetour, gcLance, gcArret, gcRetire, gcGarde, gcH, gcAct, GC_ETAPES, openGcAide, gcTeinte, gcRond, gcPt (rond de couleur dans la liste de l'Agenda, V23.2), gcDotH, gcDot, GCP, gcPal, gcPalClose, gcPalOpen, gcFicheAct

### js/ecrans/import-unique.js
Bouton « + » (V24.72) : menu (nouveau contrat / importer un document, `pdfPick({uni: true})`), document non reconnu, et choix du contrat payé par un bulletin quand ce n'est pas certain.
Noms : openPlus, impInconnu, bulDeja (même bulletin déjà lu sous un autre nom), bulEcart, bulProches (contrats sans bulletin possibles, classés), bulChoix

### js/donnees/documents.js
V24.86 : copie facultative des documents importés dans un dossier visible « 507 » du Google Drive de l'utilisateur (autorisation drive.file : seulement les fichiers créés par 507). S.p.docs = 'oui' ; S.p.docNo : types refusés. Types : DOC_T (bul, are, dsm, cs) : seulement ce que le lecteur reconnaît (V24.87 : contrats de travail retirés à la demande de l'utilisateur ; « dctt » reste dans CODES pour les données déjà enregistrées).
Import : pdfRead calcule l'empreinte (PDF_LAST.h) ; docGarde à l'enregistrement seulement (docFiche dans saveFiche, notifLire, openCs, openImport). Contrat : a.dbul = empreintes (une par page), écrites aussi en appProperties sur le fichier : retrouvé même renommé, jamais envoyé deux fois. File d'attente : IndexedDB « 507-docs », par compte Google. docFetch et non gfetch : un refus ici ne coupe pas la sauvegarde. Rien n'est jamais supprimé du Drive.
V25.0 : question « Garder tes documents dans Google Drive ? » après l'enregistrement d'un document importé, si Drive est connecté et la copie éteinte (docPeut, docLu, docAttend, docDemande, docOui). S.p.docAsk = 'non' ou date de la prochaine demande (7 jours). En attendant l'accord de Google, le document est en file avec att (docFile), oublié en cas de refus (docSansSuite).
Noms : DOCSCOPE, DOCASK, DOCDOS, DOC_T, DOC_LU, DOC, docOn, docScope, docVeut, docCles, docReste, docCle, docLit, docOte, docOublie, docGarde, docFetch, docCherche, docDossier, docEnvoie, docGo, docErreur, docOuvre, docPvTxt, docBul, docBulH, docFiche, docActive, docRetour, docLance, docH, docAct

### js/ecrans/visionneuse.js · 398 lignes, 38 Ko
Visionneuse du PDF importé (pdf/lecteur.js rendre), glisser-déposer. V24.27 téléphone : écran partagé (P.bas ; pvPose = hauteurs et vrai clavier par visualViewport, pvChamp, pvBarre, pvPlein, pvDebut (V24.29 : fiche ouverte sur les champs), V24.38 deux boutons ronds sans barre, .pvhb = en bas si la valeur est dessous ; V24.28 premier appui sur un champ repéré = P.sel, sans clavier, second = saisie ; classes .haut, .pvbas, .pvclav) ; à l'horizontale, côte à côte. V24.21 : date de règlement repérée au milieu d'une phrase (pvDans), seulement à côté d'un intitulé de paiement si elle est saisie à la main (F.bul.paye = date lue dans le PDF). V24.30 : même montant pour le mois et l'année = celui du mois (pvAn, pvTete) ; capture : montant sans sa virgule, date à l'année mal lue.
Noms : PV, pvPart (V24.65 : partage à la taille de la fenêtre du SIRET), pvWide, PV_KEYS, pvLab, pvSync, pvStart, pvEnd, pvLayout, pvNorm, pvCands, pvMark, pvGoTo, pvZoomOut, pvOpen, pvClose, pvBind, pvHide, DROP_A, dropZone, hasFiles, DROP_ON, dropOff, pvScore, pvAn, pvTete, pvTaken, pvDans, pvFind, pvChips, sumH, pvRow, pvZoomFor, PV_LBL, pvTxt, PV_ZMAX

### js/donnees/demo.js · 37 lignes, 4 Ko
Données d'exemple (démo).
Noms : loadDemo

### js/ui/demarrage.js · 390 lignes, 44 Ko
Interface : boot(), suggestions de saisie, écran PC/paysage, sélecteur de mois, glissés, fichiers, installer l'appli, Congés Spectacles et avis FT (formulaires). V24.5 : MAJ, majInit, majOuvre = nouvelle version prête (sw.js) : affichée seule si rien n'a été touché, sinon bandeau « Mettre à jour » sur l'Accueil (V24.60 : majH, majBande, action majGo) ; recherche toutes les 15 min appli ouverte.
V24.78 : fitZoom pose aussi --zp (zoom du body). Dans le body, 100vh / 100dvh est multiplié par ce zoom : écrire calc(100dvh / var(--zp,1)).
Noms : sugNorm, sugClose, sugShow, PCL, PCR, pcArrows, rotSide, telLarge, telTrop, fitZoom, vpNormal, boot, fxSlide, mpYGo, monthGo, runAnim, pickCur, swipeOk, swipeMin, bindSwipe, SWIPED, setCar, flipRender, bkName, saveFile, pickFile, INSTP, instState, instBanner, SHARE_I, DOTS_I, ADD_I, INST_STEPS (V24.7 : étapes selon la version d'iOS, et Chrome, Edge, Safari sur ordinateur), safariBtn, instStepsH, installH, openInstall, openCs, openFtAvis, reFit, PC_MQ, RACC, raccLit, raccourci (V24.8 : raccourcis de l'icône, ?go=contrat, horaires ou virement ; manifest.webmanifest, dossier raccourcis/)

### js/ui/avis-ft.js · 32 lignes, 4 Ko
Interface (V24.14) : un « ? » dans chaque champ de l'avis de paiement France Travail (openFtAvis, demarrage.js) ; la bulle (aide.js, data-av) montre l'image de la case à lire. Spécimen dessiné en SVG, montants inventés (jamais ceux d'un vrai avis). Styles : fin de app.css (.av…).
Noms : AVQ, avisQ, AVX1, AVX2, AVY, AVH, AVV, AVD, avisDoc, avisZoom, avisBulle

### js/ui/visites.js · 139 lignes, 17 Ko
Interface : visites guidées (#172), visite de bienvenue.
Noms : TOURS, TOUR, tourPlus (V24.7 : la première bulle ouvre l'aide écrite de la page, HELP), tourTarget, startTour, endTour, tourBlock, tourDraw, maybeWelcome

### js/ui/aide.js · 145 lignes, 18 Ko
Interface : aide par champ (#171), bulles du premier passage, lexique.
Noms : FH, FHK, qf, qInject, FHB, fhClose, FIRST, firstSeen, firstH, firstInject, firstTile, LEX, lexRows, lexCardH, openLex

### js/ui/notice.js · 27 lignes, 2 Ko
Interface (V23.10) : notice d'utilisation, ouverte depuis Réglages › Compte (bouton `notice`) et la page de connexion (`gateNotice`). Le texte est dans `notice.html` (page autonome ; l'appli reprend son bloc .notice et ses styles #ns), les captures dans `notice/` (webp, chargées à l'affichage, cache CAPTURES de sw.js : +1 quand une capture change).
Noms : NOTICE, noticeLoad, openNotice

### js/ui/videos.js · 55 lignes, 5 Ko
Interface (V23.12) : bouton d'aide de l'Accueil (`aide` : menu Vidéos d'aide / Visite guidée) et page des vidéos (`videos`). VIDEOS : thèmes, numéro, `yt` (identifiant YouTube ; vide = vidéo cachée ; n° 0 = démarrage rapide, n° 11 = installation, affichée en premier depuis V23.46), durée, titre. Aucune vidéo : l'Accueil reprend son « ? » d'origine. Vignettes dans `videos/` (depuis V23.44 : la miniature YouTube en 16/9, 432 × 243), chargées à l'ouverture de la page.
Noms : VIDEOS, vidN, vidSub, YT_I, aideBtn, AIM, aideM, aideClose, aideOpen, aideKeep, openVideos

### js/ui/faq.js · 121 lignes, 25 Ko
Interface (V24.39) : questions fréquentes (`faq` : menu « ? » de l'Accueil, Réglages › Compte). FAQ : thèmes et [question, réponse, autres mots pour la recherche] ; reprises de la notice, à corriger aux deux endroits.
FAQ_VA : chemins cliquables (texte en gras → page, onglet, bloc) ; un bouton ou un titre renommé se corrige aussi là.
Noms : FAQ, FAQ_VA, faqLiens, faqVa, faqMontre, faqN, openFaq, faqFiltre

### js/lancement.js
En dernier : retire le message de secours « 507 n'a pas pu démarrer » (sauf si js/garde.js a vu une erreur) puis lance `boot()`.

## Styles : sections de css/app.css (n° de ligne)
- 73 : nav
- 80 : sheets
- 99 : accueil
- 139 : agenda
- 159 : fiche
- 179 : revenus
- 198 : #A tableaux de revenus : titre de la couleur de ses chiffres, après impôt sur fond …
- 203 : carrousel de la page Revenus : onglets, puis les trois pages côte à côte (défilement …
- 212 : droits
- 223 : déclarer
- 237 : téléphone tourné (paysage) : navigation sur le côté ; page Revenus sur toute la largeur, …
- 272 : 507 · V18
- 279 : V18b
- 340 : #83 tuiles virement, option A « liseré »
- 356 : #80 barre 507 h commune
- 362 : #81 pastilles jamais coupées : elles passent à la ligne
- 365 : #132 pastille de type sur une ligne : si la place manque, toute la pastille passe dessous
- 367 : #82
- 376 : #110
- 385 : #136 bannière d'installation + étapes
- 394 : #135 l'Agenda capte le swipe sur toute la hauteur, même sous les cartes
- 397 : #103 version PC : menu à gauche + 2 colonnes (seuil : 1000 px, ou 840 px si la fenêtre fait au moins 521 px de haut ; même seuil dans PC_MQ, js/ui/demarrage.js ; V24.69 jamais si le petit côté de l'écran fait moins de 521 px ; page trop large sur téléphone : telTrop, telLarge, reFit ; V24.70 toute règle @media de largeur porte aussi min-device-width ou max-device-width, et ce qui est posé hors du body passe par horsCorps / rectK ou zoom:var(--tl))
- 417 : V22.15 ordinateur : page Impôts sur une colonne, Revenus limité à 1000 px ; 840–1199 px : menu réduit en icônes
- 450 : #172 « ? » d'aide + visites guidées
- 471 : #171 aide par champ, premier passage, lexique
- 477 : #203 blocs repliables de la fiche, #202 cases pré-remplies, #198 alerte, #205 commentaire
- 485 : V21 agenda : bascule liste / calendrier, vue calendrier à traits
- 498 : V21 visionneuse du PDF importé
- 538 : V21 quoi de neuf, mode test
- 558 : #209 page de connexion Google, bandeau hors ligne
- 580 : V22.45 arrêts et congés : versements de la fiche, ligne de rappel de l'Agenda (couleur --c-ij ; V24.11 : vert, --cs = congés spectacles, --cs-n et --ij-n sur la carte foncée du mois)
- 704 : V24.9 mode sombre : variables de :root[data-theme=dark], puis les couleurs écrites en dur
- fin du fichier : V24.85 Agenda resserré sur téléphone (en portrait), pour voir le premier contrat en entier sous le calendrier
