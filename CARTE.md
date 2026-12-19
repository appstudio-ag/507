# Carte de l'appli 507 : où est quoi

À lire avant toute correction. Ensuite, ne lire QUE le ou les fichiers concernés (ou seulement les lignes utiles, trouvées avec grep).

## Rangement
- `index.html` : squelette de la page (environ 60 lignes), règles de sécurité (CSP) et liste ORDONNÉE des fichiers de code.
- `css/app.css` : tous les styles (un seul fichier, sections ci-dessous).
- `js/` : le code de l'appli, en scripts classiques (pas des modules) chargés dans l'ordre de `index.html`. Ils partagent les mêmes noms globaux : une fonction d'un fichier peut appeler celle d'un autre.
  - `js/moteur/` : calculs, sans accès à la page ; `js/donnees/` : stockage, synchro, Drive ; `js/ui/` : mécanique de l'interface ; `js/ecrans/` : un fichier par écran ou fenêtre.
- `pdf/` : lecteur de PDF isolé (Web Worker sans réseau, modules ES), indépendant du reste ; voir README. V22.21 : `pdf/ocr.js` + `pdf/lib/ocr/` (Tesseract.js) lisent les images et PDF scannés ; `lecteur.js` : `estImage`, `parOcr`, `formats()`, `rendre()` reprend la place des mots lus par OCR. V22.27 : plusieurs captures = pages d'un même bulletin (`estLot`, `lire([f1, f2])`, `rendre([…])`) ; `ocrLire` relit une 2e fois (seuil plus clair) si des montants manquent ; `ocr.js` `nettoie` traite aussi les bandeaux gris et noirs, `milliers` recolle « 1 » « 412.50 ».
- `sw.js` (hors ligne), `manifest.webmanifest`, `minima.json` (montants officiels), `confidentialite.html`, `outils/version.py`.

## Règles pour ne rien casser
1. Au chargement, un fichier ne peut exécuter que ce qui est défini en lui-même ou dans un fichier chargé AVANT lui. Le code à l'intérieur des fonctions peut appeler n'importe quel fichier : tout est chargé avant `boot()`, lancé en dernier par `js/lancement.js`.
2. Pas de `import … from` dans `js/`. Pour charger `pdf/` : `import(new URL('./pdf/…?v=' + APP_V, document.baseURI).href)` (un chemin relatif seul partirait de `js/…`).
3. Nouveau fichier de code : l'ajouter à sa place dans `index.html`, puis `python3 outils/version.py <numéro>`.
4. Chaque mise en ligne : `python3 outils/version.py 22.1` met le même numéro dans APP_V, « Quoi de neuf » (NEWS.v, règle : toujours la version en ligne), sw.js et les `?v=` de index.html (sans numéro : vérifie seulement).
5. Aucun script dans `index.html` : la CSP n'autorise que les fichiers du site et la connexion Google.
6. Ne pas créer de nom global qui existe déjà dans le navigateur (`open`, `name`, `top`, `close`, `print`, `status`…).
7. Le dépôt est public : aucune donnée personnelle dans le code ni dans les commentaires.

## Trouver vite
- Un bouton : son `data-a="xxx"` → `grep -n "case 'xxx'" js/ui/evenements.js` (fonction `globalAct`).
- Un onglet : `PAGES.home` (accueil.js), `PAGES.agenda` (agenda.js), `PAGES.revenus` (revenus.js), `PAGES.droits` = Admin (admin.js).
- Un texte affiché : `grep -rn "le texte" js/`. Une fonction : `grep -rn "function nom\|const nom " js/`.
- Un style : `grep -n "nom-de-classe" css/app.css`, puis lire ces lignes. Les sections de fin (V18, #nnn, V21) complètent ou remplacent celles du début.

## Fichiers de code (ordre de chargement)

### js/garde.js
En premier : note si un fichier de code n'a pas pu être chargé ou contient une erreur (le message de secours reste alors affiché).

### js/moteur/base.js · 130 lignes, 15 Ko
Moteur : constantes, « Quoi de neuf », dates (jours UTC), nombres et formats, version (APP_V), données S, minima.json, paramètres datés, conventions.
Noms : LSKEY, TEST, NEWS, newsH, DAY, MOIS, MOISC, JOURS, TYPES, D, DS, wd, ymOf, ymAdd, ymFirst, ymLast, ymDays, ymCmp, addYear, minusOneDayYear, monthName, monthCap, monthYear, TODAY, CURYM, refreshToday, setToday, num, has, r2, NF, nf, thin, fN, fE, fH, fD, fDn, fDM, copyNum, copyMoney, pct, APP_V, DEF_P, blankS, S, setS, MINIMA_DEF, MINIMA, minimaOk, minimaApply, neutreFrom, minimaFetch, PARAMS, PLC, paramList, pAt, offAt, CONV_DEF, CONV_KEYS, convRules, convLabel, NEUTRE

### js/moteur/activites.js · 87 lignes, 5 Ko
Moteur : activités (contrats) : identifiants, valeurs par défaut, durée, chevauchements, phrase des dates.
Noms : newId, blankAct, ACT_DEF, compactAct, expandAct, actDur, nJours, overlaps, dayList, isDiscontinuous, groupRuns, actRuns, datesPhrase

### js/moteur/heures.js · 37 lignes, 2 Ko
Moteur : heures d'un contrat (5.1) : base, pauses, horaires, cachets, heures minimum.
Noms : hm, empOf, base, pauseAuto, dayInfo, hasHoraires, artCach, autoHeures, minHeures

### js/moteur/micro-entreprise.js · 184 lignes, 17 Ko
Moteur : auto-entrepreneur (URSSAF, CFP, versement libératoire, TVA, ACRE), SMIC daté, heures retenues, plafonds.
Noms : isAE, AE_AB, AE_NL, AE_TK, AE_TD, aeNatList, natAt, aeNatOf, lastAeNat, aeCotRate, fPc, aeDate, aeYm, AE_FK, cfpRate, AE_VK, vlRate, tvaSeuils, aeEmis, tvaState, vlPer, vlOn, vlSave, AE_NOPT, aeNatForm, aeAdminH, pcList, vlTxt, vlSecH, acreEnd, acreRed, acreTxt, acreF, smicList, smicAt, aeHeures, heuresEst, hasHb, heuresOf, CAT_ZERO, CAPS, CACHETS_MAX, CAPC, capHoursMap, capOf, heuresRet, heuresRetBrut, heuresCumul

### js/moteur/brut-net.js · 159 lignes, 11 Ko
Moteur : jours fériés, nuit, brut (5.1), net et impôt à la source (5.2), alertes (5.5).
Noms : easter, HOL, CS_COL, holidays, holidayOf, HOL_LBL, nightMinutes, lundiDe, joursH, semainesDe (V22.23 contrats à la semaine : 5 jours chez un employeur dans la semaine civile → paliers w1h… de la convention ; a.sem auto/jour/sem), calcBrut, brutOf, neutreRate, isPaidElsewhere, bulManquant, nets, impInfo, tauxAt, persoRate, transmisAt, ftPeu, joursFlous, alerts, isPlanned

### js/moteur/mois.js · 69 lignes, 6 Ko
Moteur : répartition mensuelle, congés spectacles (Audiens).
Noms : monthShares, monthStats, CSN, csBuls, csList, csPay, csSorted, csRecv, csAvantPas, csAp, csNI, csMonth, csNetYear, csKey, csTiles

### js/moteur/droits.js · 203 lignes, 14 Ko
Moteur : droits ARE (5.4) : 507 h, AJ, franchises, CSG, examen anticipé, simulation.
V22.35 (guide France Travail) : AJ_MAX, ALSACE, cpRateOf (> 24 j → 3/mois), moisCivils, waitDue (1 délai d'attente par 12 mois), ASSIM/assimJours (5 h/j ; maladie hors contrat neutralisée → allonge la période), exam().nht (sans formation) et .srAll (tous régimes, franchise salaires), report d'examen si contrat en cours à la date anniversaire (info.report), simulateRight : franchises du mois puis reliquats CP et salaires.
Noms : P, plafond, curCSG, CSG_T, AJ_MAX, ALSACE, ajCalc, franchises, cpRateOf, moisCivils, waitDue, ASSIM, contratsSpan, assimJours, nextAlsace, EXAM_FORM_MAX, subYear, exam, hoursByMonth, rightAJ, rightsSorted, currentRight, rightAnniv, rightsInfo, nextRight, anticipated, anticipatedNow, simulateRight, rightFr, frLeftAt, areImpK, areRate, simulate

### js/moteur/virements.js · 126 lignes, 7 Ko
Moteur : virements attendus et reçus (tuiles), mois à déclarer.
Noms : payPer, subsetSum, tileKey, payOf, tileBase, tilesForMonth, RAW, tilesForMonthRaw, FT, ftTile, evalTile, setTileRecv, monthPayColor, declMonth, declOpen, declWindow

### js/donnees/stockage.js · 78 lignes, 5 Ko
Données : sauvegarde (serialize), migration des anciennes données, adopt.
Noms : serialize, migrate, adopt, packS

### js/donnees/synchro.js · 163 lignes, 13 Ko
Données : synchronisation fusionnée fiche par fiche (#214), annulation.
Noms : SYK, TOMB_KEEP, SCHEMA, RS, RI, EX, WV, MIN_ST, B36, stMs, SY, syLoad, sySave, nowC, tick, observe, curSt, encT, decT, recsOf, buildS, syncStamp, syncResetAll, syMerge, sySig, syRemote, syLocal, SY_DEFER, syncApply, syncLinks, syncOn, syncDone, restoreAsk, syncUndo

### js/donnees/import-orlaim.js · 44 lignes, 4 Ko
Données : import Orlaim (texte tabulé), clé de doublon.
Noms : parseOrlaim, dupKey

### js/ui/base.js · 46 lignes, 3 Ko
Interface : $, esc, icônes (I), état de l'interface (U), cache de calcul, changed (enregistrer), toast.
Noms : $, esc, SUGS, svg, I, U, CACHE, calc, saveT, changed, saveLocal, saveLocal0, toastT, toast

### js/ui/animations.js · 154 lignes, 14 Ko
Interface : animations (#196).
Noms : RM, FXQ, FXFROM, fxAfter, fxRun, EASE_OUT, EASE_BOUNCE, plusPt, fxPlusOpen, fxSheetIn, fxSheetOut, fxPickParts, ZK, fxPickOrigin, fxPickOpen, fxPickClose, fxPageIn, EASE_ACC, fxToggle, FX_BOUNCE, fxFinder, fxLater, SEG_FX, segSlide, fxGlow, fxCollapse

### js/ui/couches.js · 100 lignes, 9 Ko
Interface : fenêtres (LAYERS, sheet), PAGES, renderPage, navigation, petits morceaux d'affichage.
Noms : LAYERS, openLayer, closeLayer, PDOWN, releasePtr, drawLayer, taFit, drawLayer0, sheet, renderAll, PAGES, go, go0, renderNav, renderPage, afterPage, calmMotion, payToggle, hPill, hBarH, capF, longDate, shortDay, plural, mShort, segH

### js/ui/aide-onglets.js · 59 lignes, 13 Ko
Interface : aide « i » de chaque onglet, avertissement.
Noms : pageInfo, infoBtn, AVERT, avertH, COL_HELP, EMP_HELP, colHelpH, HELP, openHelp

### js/ecrans/accueil.js · 285 lignes, 34 Ko
Écran Accueil : carrousel, bandeau des mois, tuiles virements, heures, projection, carte AJ.
Noms : taxInfo, carOrder, carouselDefault, curCar, carouselH, fitCarousel, paysH, CAL_I, monthHdr, BELT_SW_W, BELT_N, BELT_S, BELT_SW, beltH, beltSet, beltTo, beltRecenter, pillOf, pillCap, pillAnim, beltOf, beltsInit, swDots0, payHdr, tileOpenH, pickerH, tileH, hoursPeriod, hours12H, projH, friseH, ajCardH

### js/ecrans/agenda.js · 142 lignes, 13 Ko
Écran Agenda : liste et calendrier, cartes France Travail.
Noms : agScroll, agStatPrev, agStatRaf, agStatAnim, agendaMonths, agView, CLOCK_I, LIST_I, agViewTogH, agDayMap, agCalH, ftCardH, evH, rangeList, dcolH, remH

### js/ecrans/fiche.js · 437 lignes, 42 Ko
Fenêtre Fiche d'activité (contrat) : champs, calendrier, horaires, primes, enregistrement.
Noms : sNum, clone, TYPE_OPTS, syncAuto, primesOf, syncPrime, lastCoffre, openFiche, selPhrase, selSummary, draftWithSel, applySel, calTap, calH, ficheH, BRUT_ECART, colCard, ficheEmploi, aeH, horairesH, parseHM, tpopH, horSet, tpAfter, ficheAutre, knownEmps, ficheInput, ficheAct, saveFiche, duplicate

### js/ecrans/revenus.js · 288 lignes, 37 Ko
Écran Revenus : colonnes, tableaux, carrousel, récapitulatif imprimable.
Noms : REV_COLS, REV_GRP, REV_DEF, REV_ORDER, revColsSel, autreOn, FAC_K, colOn, EMP_COLS, EMP_DEF, revRow, dataYears, sumRows, axisStep, revSlL, revCarH, revCarInit, recapData, recapExport, revSumHdr, revCur, barTip, revMonths, COLC, AP_K, colC, colTh, cellH, ST_L, revTable, empsH, revYearsH

### js/ecrans/admin.js · 152 lignes, 20 Ko
Écran Admin (page interne « droits ») : onglets France Travail, Congés Spectacles, simulation.
Noms : DTABS, DTAB_OLD, impBtnH, notifCardH, droitsFisc, droitsCs, slideSeg, droitsGo, hoursBodyH, tauxDue, frRowH, plafondMonth, droitsStatut, droitsSimu, selPill

### js/ecrans/impots.js · 130 lignes, 14 Ko
Écran Admin › Impôts : détail par bulletin, solde, éléments manquants.
Noms : impYear, impData, impSolde, impAlert, impMissList, openImpMiss, impPage, impMonthH

### js/ecrans/reglages.js · 277 lignes, 32 Ko
Fenêtre Réglages : onglets, historique des paramètres, formulaires, notification FT, employeurs, conventions.
Noms : openSettings, regGo, RTABS, regSeg, settingsH, settingsInput, settingsAct, shareApp, copyText, openTextDlg, FORM_NOTIF, openHist, histForm, openForm, notifLire, editIn, RIGHT_FIELDS, openEmp, CONV_LBL, CONV_GRP, isNo, convFieldsH, openConv

### js/ecrans/declarer.js · 132 lignes, 12 Ko
Fenêtres « Préparer ma déclaration d'impôt » et Déclarer (actualisation).
Noms : payYear, taxRows, HS_PLAF, taxHS, AE_CASE, AE_CASE_VL, taxAE, taxAre, taxTotals, openTax, taxH, openDeclare

### js/ecrans/import-pdf.js · 183 lignes, 19 Ko
Import de documents PDF (appelle pdf/lecteur.js) et import de jours.
Noms : IMP_CAT, PDF_ERR, estImg, empKey, empSame, empKnown, lastCatOf, impH, impSpan, impFlou, impMatch, impQty, impJours, impQtyTxt, PDF_IN, PDF_LAST, PDF_DROP, pdfChoisir, pdfFichiers, pdfTactile, PDF_PHOTO, pdfSource (téléphone : galerie ou PDF), pdfPick, pdfNom, ficH, pdfLire, lotNom, pdfRead, bulPage (V22.27 ajouter une page à un bulletin lu sur des captures), openImport, openImpDays, impApply, importH

### js/ecrans/bulletins.js · 209 lignes, 19 Ko
Bulletins de salaire lus dans un PDF ; contenu de la fenêtre Déclarer (declareH).
Noms : bulSpan, bulFlou, bulMatch, bulParts, BUL_F, bulLire, bulOpen, bulFill, bulNote, bulGroupe, bulPorteur, bulRepartir, bulCls, aeActsOf, declActs, toggleChk, declareH

### js/ui/evenements.js · 166 lignes, 15 Ko
Interface : TOUS les clics (globalAct : data-a → action), saisies, tuile virement.
Noms : findTile, layerOf, pageInput, simSet, simLive, softT, softRender, globalAct

### js/donnees/drive.js · 202 lignes, 19 Ko
Données : Google Drive (connexion, jeton, envoi et réception), page de connexion.
Noms : GCLIENT, GSCOPE, GFILE, DKEY, DTOK, CLOUD, driveOn, tokOk, undoH, cloudH, cloudH0, agoTxt, gisLoad, redirApp, appUrl, oauthRedirect, oauthReturn, gisClient, cloudInit, googleOff, offMode, gateCheck, GLOGO, cloudLogin, cloudLogout, gfetch, driveFind, driveDone, driveErr, cloudPull, cloudSync, driveSync, syBase, syncRaw, driveUpload, claudeSync, cloudWrite, cloudPush

### js/ecrans/visionneuse.js · 159 lignes, 13 Ko
Visionneuse du PDF importé (pdf/lecteur.js rendre), glisser-déposer.
Noms : PV, pvWide, PV_KEYS, pvLab, pvSync, pvStart, pvEnd, pvLayout, pvNorm, pvCands, pvMark, pvGoTo, pvZoomOut, pvOpen, pvClose, pvBind, pvHide, DROP_A, dropZone, hasFiles, DROP_ON, dropOff

### js/donnees/demo.js · 34 lignes, 3 Ko
Données d'exemple (démo).
Noms : loadDemo

### js/ui/demarrage.js · 282 lignes, 29 Ko
Interface : boot(), suggestions de saisie, écran PC/paysage, sélecteur de mois, glissés, fichiers, installer l'appli, Congés Spectacles et avis FT (formulaires).
Noms : sugNorm, sugClose, sugShow, PCL, PCR, pcArrows, rotSide, fitZoom, boot, fxSlide, mpYGo, monthGo, runAnim, pickCur, bindSwipe, SWIPED, setCar, flipRender, bkName, saveFile, pickFile, INSTP, instState, instBanner, SHARE_I, DOTS_I, ADD_I, INST_STEPS, instStepsH, installH, openInstall, openCs, openFtAvis

### js/ui/visites.js · 127 lignes, 14 Ko
Interface : visites guidées (#172), visite de bienvenue.
Noms : TOURS, TOUR, tourTarget, startTour, endTour, tourBlock, tourDraw, maybeWelcome

### js/ui/aide.js · 128 lignes, 14 Ko
Interface : aide par champ (#171), bulles du premier passage, lexique.
Noms : FH, FHK, qf, qInject, FHB, fhClose, FIRST, firstSeen, firstH, firstInject, firstTile, LEX, lexRows, lexCardH, openLex

### js/lancement.js
En dernier : retire le message de secours « 507 n'a pas pu démarrer » (sauf si js/garde.js a vu une erreur) puis lance `boot()`.

## Styles : sections de css/app.css (n° de ligne)
- 63 : nav
- 70 : sheets
- 80 : accueil
- 127 : agenda
- 148 : fiche
- 168 : revenus
- 188 : #A tableaux de revenus : titre de la couleur de ses chiffres, après impôt sur fond …
- 193 : carrousel de la page Revenus : onglets, puis les trois pages côte à côte (défilement …
- 202 : droits
- 212 : déclarer
- 229 : téléphone tourné (paysage) : navigation sur le côté ; page Revenus sur toute la largeur, …
- 263 : 507 · V18
- 274 : V18b
- 337 : #83 tuiles virement, option A « liseré »
- 353 : #80 barre 507 h commune
- 359 : #81 pastilles jamais coupées : elles passent à la ligne
- 362 : #132 pastille de type sur une ligne : si la place manque, toute la pastille passe dessous
- 364 : #82
- 373 : #110
- 382 : #136 bannière d'installation + étapes
- 391 : #135 l'Agenda capte le swipe sur toute la hauteur, même sous les cartes
- 393 : #103 version PC : menu à gauche + 2 colonnes (seuil : 1000 px, ou 840 px si la fenêtre fait au moins 521 px de haut ; même seuil dans PC_MQ, js/ui/demarrage.js)
- 428 : V22.15 ordinateur : page Impôts sur une colonne, Revenus limité à 1000 px ; 840–1199 px : menu réduit en icônes
- 444 : #172 « ? » d'aide + visites guidées
- 465 : #171 aide par champ, premier passage, lexique
- 471 : #203 blocs repliables de la fiche, #202 cases pré-remplies, #198 alerte, #205 commentaire
- 479 : V21 agenda : bascule liste / calendrier, vue calendrier à traits
- 492 : V21 visionneuse du PDF importé
- 516 : V21 quoi de neuf, mode test
- 535 : #209 page de connexion Google, bandeau hors ligne
