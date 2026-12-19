'use strict'; // 507 · Moteur : constantes, « Quoi de neuf », dates (jours UTC), nombres et formats, version (APP_V), données S, minima.json, paramètres datés, conventions (voir CARTE.md)
// ===================================================================
// Intermittence — moteur (données, stockage, calculs). Aucun accès DOM.
// ===================================================================
const LSKEY = 'intermittence2';
// V21 mode test : appli vide, rien n'est lu ni écrit dans les données de l'appareil, ni sur le Drive ; tout s'efface en quittant
const TEST = (() => { try { return sessionStorage.getItem('507-test') === '1'; } catch (e) { return false; } })();
// V21 « Quoi de neuf ? » (page de connexion, Réglages) : seulement ce qui change pour l'utilisateur, sans les corrections
const NEWS = {v: '22.35', items: [
  ['Calculs France Travail revus avec le guide', 'Allocation plafonnée à 174,80 € par jour. Les heures de formation ne gonflent plus l\'allocation (le PTP compte comme du travail). Franchise congés : 3 jours par mois seulement au-delà de 24 jours. Franchise salaires : répartie sur les mois du droit (8 au plus), jours non pris reportés, salaires du régime général compris. Pas de 2e délai d\'attente dans les 12 mois. Arrêt maladie entre deux contrats : allonge la période de 12 mois au lieu de compter 5 h par jour ; suspension d\'un contrat : 5 h par jour. Contrat en cours à la date anniversaire : examen reporté à la fin du contrat. Régime Alsace-Moselle (1,5 %) pris en compte.'],
  ['Bulletins : nets, dates et jours', 'Quand le net avant impôt et le net à payer ne disent pas la même chose sans impôt prélevé, l\'appli garde celui qui colle avec le net imposable (un 9 lu comme un 0 ne passe plus). La date de paie est lue même écrite en gras serré, et les jours travaillés de la colonne « Dates » (M6) remplissent les jours du contrat. Récapitulatif Congés Spectacles en capture : brut, net avant impôt et net payé vérifiés entre eux (brut − cotisations = net), plus de brut à 29 ni de cotisations patronales prises pour le net.'],
  ['Dates tapées au clavier', 'Une date tapée à la main dans un champ avec calendrier n\'est plus validée au premier chiffre : elle l\'est en quittant le champ ou avec Entrée. Retaper par-dessus une date déjà saisie marche aussi. Une date choisie dans le calendrier est prise tout de suite.'],
  ['Bulletins : surlignage, brut et heures', 'Dans l\'aperçu d\'un bulletin, un montant n\'est plus surligné sur un autre qui finit pareil (8,00 ne tombe plus sur 48,00). Sur une capture, le « Montant brut » d\'un bandeau gris et les heures d\'une ligne de contrat « du … au … » (nombre × taux = montant) sont mieux lus.'],
  ['Dépassement et heures sup.', 'Quand un bulletin a des heures sup. défiscalisées et des heures de dépassement, le champ Dépassement reste vide à l\'import (ce sont les mêmes heures). Le message qui l\'explique reste, en orange, avec le montant lu sur le bulletin.'],
  ['Lecture des captures de bulletins', 'Mieux lus sur une capture : les heures du petit tableau « Brut | Heures » et celles d\'une ligne de contrat, le net imposable du tableau des cumuls, le brut mal lu (repris du montant qui sert de base aux cotisations), les heures supplémentaires dans le dépassement. Le montant « dont évolution de la rémunération » n\'est plus pris pour le net.'],
  ['ARE du mois d\'ouverture', 'Le mois où ton droit commence, seules les heures travaillées à partir de cette date retirent des jours d\'ARE (avant, celles qui ont ouvert le droit en retiraient aussi). Le salaire net non saisi est maintenant estimé à 78 % du brut, plus proche de tes bulletins.'],
  ['Heures sup. à la semaine', 'Un contrat de 5 jours ou plus dans la même semaine passe tout seul en heures sup. à la semaine. Tu peux le basculer à la journée dans la fiche (Rémunération estimée) : l\'appli garde ton dernier choix pour cet employeur et l\'applique à ses prochains contrats.'],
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
const TYPES = {emploi:'Emploi', formation:'Formation', maladie:'Arrêt maladie / paternité', at:'Accident du travail', maternite:'Maternité / adoption', suspension:'Suspension'};

// ---------- dates (jours UTC depuis 1970) ----------
const D = s => { if (!s) return NaN; const [y,m,d] = String(s).split('-').map(Number); return Math.round(Date.UTC(y, m-1, d||1) / DAY); };
const DS = n => new Date(n * DAY).toISOString().slice(0, 10);
const wd = n => new Date(n * DAY).getUTCDay();
const ymOf = s => String(s).slice(0, 7);
const ymAdd = (ym, k) => { let [y,m] = ym.split('-').map(Number); m += k; y += Math.floor((m-1)/12); m = ((m-1)%12+12)%12+1; return y + '-' + String(m).padStart(2,'0'); };
const ymFirst = ym => D(ym + '-01');
const ymLast = ym => D(ymAdd(ym, 1) + '-01') - 1;
const ymDays = ym => ymLast(ym) - ymFirst(ym) + 1;
const ymCmp = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const addYear = s => { const [y,m,d] = s.split('-'); const t = (+y+1)+'-'+m+'-'+d; return DS(D((+y+1)+'-'+m+'-01') + (+d) - 1) === t ? t : DS(D((+y+1)+'-03-01')-1); };
const minusOneDayYear = s => DS(D(addYear(s)) - 1);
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
const num = v => { if (v == null || v === '') return 0; if (typeof v === 'number') return isFinite(v) ? v : 0; const n = parseFloat(String(v).replace(/[\s  €]/g,'').replace(',', '.')); return isFinite(n) ? n : 0; };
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
const pct = (n, d=0) => fN(n * 100, d) + ' %';

// ---------- état ----------
const APP_V = '22.35'; // version affichée dans Réglages : même numéro que VERSION dans sw.js et que les ?v= de index.html (outils/version.py)
const DEF_P = {ajmin:'31,96', smic:'', smicD:'', aeTv:'12,3', aeTb:'21,2', aeTn:'25,6', pmss:'4005', seuil:'62', csg:'plein', midiDeb:'12:00', midiFin:'14:00', midiDur:'1', soirDeb:'19:00', soirFin:'21:00', soirDur:'1', revView:'m', revYears:'toutes', revAI:'avant', revYear:'', prenom:'', pas:'neutre', impCat:'technicien'};
const blankS = () => ({acts:[], emps:{}, convs:{}, convV:{}, pay:{}, actu:{}, actuChk:{}, rights:[], cs:[], taux:[], csgs:[], aeNats:[], hist:{}, p:{...DEF_P}, updatedAt:0});
let S = blankS();
const setS = x => { S = x; };

// #210 minima officiels (SMIC, plafond Sécu, AJ minimale, cotisations, taux neutre, conventions) : fichier minima.json du dépôt,
// relu à chaque ouverture ; la copie intégrée ci-dessous (ou la dernière copie téléchargée) sert hors ligne.
const MINIMA_DEF = {"_info":"Minima officiels de l'appli 507. C'est le seul fichier à mettre à jour quand un montant officiel change : ajouter une ligne [date de début, valeur] à la fin de la liste concernée (dates AAAA-MM-JJ). Les montants saisis à la main dans l'appli restent prioritaires.","_cles":{"smic":"SMIC horaire brut (€)","ajmin":"AJ minimale des annexes 8 et 10 (€)","pmss":"Plafond mensuel de la Sécurité sociale (€)","seuil":"Seuil d'exonération de CSG sur l'allocation (€ par jour)","aeTv":"Cotisations URSSAF micro-entrepreneur, vente (%)","aeTb":"Cotisations URSSAF micro-entrepreneur, services BIC (%)","aeTn":"Cotisations URSSAF micro-entrepreneur, BNC (%)","aeFv":"Formation professionnelle micro-entrepreneur, vente (% du chiffre d'affaires)","aeFb":"Formation professionnelle micro-entrepreneur, services BIC (%)","aeFn":"Formation professionnelle micro-entrepreneur, BNC (%)","aeVv":"Versement libératoire de l'impôt, vente (%)","aeVb":"Versement libératoire de l'impôt, services BIC (%)","aeVn":"Versement libératoire de l'impôt, BNC (%)","vlRfr":"Plafond de revenu fiscal de référence par part pour le versement libératoire (€), daté du 1er janvier de l'année d'application","acre":"Réduction ACRE des cotisations (%), selon la date de création de l'auto-entreprise","tvaS":"Franchise de TVA, services : seuil (€ de chiffre d'affaires annuel)","tvaST":"Franchise de TVA, services : seuil de tolérance (€)","tvaV":"Franchise de TVA, vente : seuil (€)","tvaVT":"Franchise de TVA, vente : seuil de tolérance (€)","neutre":"Grille du taux neutre de prélèvement à la source : [limite mensuelle en €, taux en %] ; null = au-delà","conventions":"Règles des conventions collectives ; « versions » = changements datés {\"d\": date, \"vals\": {...}}","abat":"Abattement des contrats courts au taux neutre (€ par mois) : moitié du SMIC mensuel net imposable"},"maj":"2026-12-19","params":{"smic":[["2024-01-01",11.65],["2024-11-01",11.88],["2026-01-01",12.02],["2026-06-01",12.31],["2026-12-01",12.51]],"ajmin":[["2000-01-01",31.96]],"pmss":[["2024-01-01",3864],["2025-01-01",3925],["2026-01-01",4005]],"seuil":[["2000-01-01",58],["2024-01-01",59],["2024-11-01",60],["2026-01-01",61],["2026-06-01",62],["2026-12-01",63]],"aeTv":[["2000-01-01",12.3]],"aeTb":[["2000-01-01",21.2]],"aeTn":[["2000-01-01",21.1],["2024-07-01",23.1],["2025-01-01",24.6],["2026-01-01",25.6]],"aeFv":[["2000-01-01",0.1]],"aeFb":[["2000-01-01",0.1]],"aeFn":[["2000-01-01",0.2]],"aeVv":[["2000-01-01",1]],"aeVb":[["2000-01-01",1.7]],"aeVn":[["2000-01-01",2.2]],"vlRfr":[["2026-01-01",29315],["2027-01-01",29579]],"acre":[["2020-01-01",50],["2026-07-01",25]],"tvaS":[["2000-01-01",37500]],"tvaST":[["2000-01-01",41250]],"tvaV":[["2000-01-01",85000]],"tvaVT":[["2000-01-01",93500]],"abat":[["2000-01-01",725],["2024-11-01",739],["2026-01-01",748],["2026-06-01",766],["2026-12-01",778]]},"neutre":[{"d":"2024-01-01","g":[[1591,0],[1653,0.5],[1759,1.3],[1877,2.1],[2006,2.9],[2113,3.5],[2253,4.1],[2666,5.3],[3052,7.5],[3476,9.9],[3913,11.9],[4566,13.8],[5475,15.8],[6851,17.9],[8557,20],[11877,24],[16086,28],[25251,33],[54088,38],[null,43]]},{"d":"2025-01-01","g":[[1620,0],[1683,0.5],[1791,1.3],[1911,2.1],[2042,2.9],[2151,3.5],[2294,4.1],[2714,5.3],[3107,7.5],[3539,9.9],[3983,11.9],[4648,13.8],[5574,15.8],[6974,17.9],[8711,20],[12091,24],[16376,28],[25706,33],[55062,38],[null,43]]},{"d":"2026-05-01","g":[[1635,0],[1698,0.5],[1807,1.3],[1928,2.1],[2060,2.9],[2170,3.5],[2315,4.1],[2738,5.3],[3135,7.5],[3571,9.9],[4019,11.9],[4690,13.8],[5624,15.8],[7037,17.9],[8789,20],[12200,24],[16523,28],[25937,33],[55558,38],[null,43]]}],"conventions":{"prod":{"nom":"Production audiovisuelle","idcc":"2642","regles":{"t1h":9,"t1p":25,"t2h":12,"t2p":50,"t3h":"","t3p":"","nDeb":"00:00","nFin":"07:00","nP":25,"dim":50,"fer":100,"mai":200,"ferR":50,"vAS":"57,77","vAR":"115,55","cumul":false,"w1h":36,"w1p":25,"w2h":44,"w2p":50,"w3h":"","w3p":""},"versions":[]},"tele":{"nom":"Télédiffusion","idcc":"2411","regles":{"t1h":9,"t1p":25,"t2h":17,"t2p":50,"t3h":"","t3p":"","nDeb":"22:00","nFin":"06:00","nP":25,"dim":25,"fer":50,"mai":100,"ferR":50,"vAS":"","vAR":"","cumul":false,"w1h":36,"w1p":25,"w2h":43,"w2p":50,"w3h":"","w3p":""},"versions":[]},"presta":{"nom":"Prestataires techniques","idcc":"3252","regles":{"t1h":9,"t1p":25,"t2h":11,"t2p":50,"t3h":13,"t3p":100,"nDeb":"00:00","nFin":"06:00","nP":25,"dim":25,"fer":100,"mai":100,"ferR":100,"vAS":"","vAR":"","cumul":false,"w1h":36,"w1p":25,"w2h":44,"w2p":50,"w3h":"","w3p":""},"versions":[{"d":"2025-04-01","vals":{"t1h":9,"t1p":10,"t2h":11,"t2p":25,"t3h":13,"t3p":75}}]}}};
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
    CACHE = CAPC = null; renderAll();
  } catch (e) {}
}
// #212 paramètres de calcul datés : la valeur en vigueur à une date est la dernière (officielle ou saisie) dont la date est antérieure.
// Une valeur saisie ne change donc rien aux périodes précédentes ; à date égale, la saisie remplace la valeur officielle.
const PARAMS = {smic: ['SMIC horaire brut', '€', 2], ajmin: ['AJ minimale', '€', 2], pmss: ['Plafond mensuel Sécu', '€', 0], seuil: ['Seuil exonération CSG', '€/j', 2], aeTv: ['Cotisations auto-entrepreneur · vente', '%', 1], aeTb: ['Cotisations auto-entrepreneur · services BIC', '%', 1], aeTn: ['Cotisations auto-entrepreneur · BNC', '%', 1], aeFv: ['Formation professionnelle · vente', '%', 1], aeFb: ['Formation professionnelle · services BIC', '%', 1], aeFn: ['Formation professionnelle · BNC', '%', 1], aeVv: ['Versement libératoire · vente', '%', 1], aeVb: ['Versement libératoire · services BIC', '%', 1], aeVn: ['Versement libératoire · BNC', '%', 1], vlRfr: ['Versement libératoire · plafond de revenu fiscal par part', '€', 0], acre: ['Réduction ACRE (selon la date de création)', '%', 0], tvaS: ['Franchise de TVA · services', '€', 0], tvaST: ['Franchise de TVA · services, tolérance', '€', 0], tvaV: ['Franchise de TVA · vente', '€', 0], tvaVT: ['Franchise de TVA · vente, tolérance', '€', 0], abat: ['Abattement contrats courts (taux neutre)', '€', 0]};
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
  prod:   {name:'Production audiovisuelle', idcc:'2642', t1h:9, t1p:25, t2h:12, t2p:50, t3h:'', t3p:'', w1h:36, w1p:25, w2h:44, w2p:50, w3h:'', w3p:'', nDeb:'00:00', nFin:'07:00', nP:25, dim:50, fer:100, mai:200, ferR:50, vAS:'57,77', vAR:'115,55', cumul:false},
  tele:   {name:'Télédiffusion', idcc:'2411', t1h:9, t1p:25, t2h:17, t2p:50, t3h:'', t3p:'', w1h:36, w1p:25, w2h:43, w2p:50, w3h:'', w3p:'', nDeb:'22:00', nFin:'06:00', nP:25, dim:25, fer:50, mai:100, ferR:50, vAS:'', vAR:'', cumul:false},
  presta: {name:'Prestataires techniques', idcc:'3252', t1h:9, t1p:25, t2h:11, t2p:50, t3h:13, t3p:100, w1h:36, w1p:25, w2h:44, w2p:50, w3h:'', w3p:'', nDeb:'00:00', nFin:'06:00', nP:25, dim:25, fer:100, mai:100, ferR:100, vAS:'', vAR:'', cumul:false},
};
var NEUTRE = neutreFrom(MINIMA); // grille du taux neutre : déclarée ici (et non dans brut-net.js) car minimaApply la remplit dès le chargement
minimaApply(MINIMA);
const CONV_KEYS = ['baseH','baseS','t1h','t1p','t2h','t2p','t3h','t3p','w1h','w1p','w2h','w2p','w3h','w3p','nDeb','nFin','nP','dim','fer','mai','ferR','vAS','vAR','cumul','cumulA'];
function convRules(k, date, custom) {
  if (!k || !CONV_DEF[k]) return custom && Object.keys(custom).length ? {...custom} : null;
  let r = {...CONV_DEF[k]}; delete r.versions;
  for (const x of (CONV_DEF[k].versions || []).filter(x => x && x.d && x.vals && (!date || x.d <= date)).sort((a, b) => a.d < b.d ? -1 : 1)) Object.assign(r, x.vals); // #210 barèmes officiels datés
  Object.assign(r, S.convs[k] || {});
  const v = (S.convV[k] || []).filter(x => x.d && (!date || x.d <= date)).sort((a,b) => a.d < b.d ? -1 : 1);
  for (const x of v) Object.assign(r, x.vals);
  if (custom) Object.assign(r, custom);
  return r;
}
const convLabel = k => CONV_DEF[k] ? CONV_DEF[k].name + ' (IDCC ' + CONV_DEF[k].idcc + ')' : '';
