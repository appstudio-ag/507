'use strict'; // 507 · Moteur : versements libres d'impôt, notés par l'utilisateur (V24) (voir CARTE.md)
// ===================================================================
// VERSEMENTS LIBRES : ce que l'utilisateur verse lui-même aux impôts, en plus de ce qui est prélevé sur ses bulletins
// S.versM : versement mensuel, daté comme les taux : [{id, d: '2026-01-15' (premier 15 du mois concerné), m: montant ('0' = arrêté), c: jour de la saisie}]
//   c : les mois de d à c, déjà passés quand le versement a été programmé, sont comptés sans confirmation
// S.vers : versements notés ou confirmés : [{id, d, v, ym}] ; ym seulement pour le versement mensuel (id 'm-2026-09' : le même sur tous les appareils), v '0' = rien de prélevé ce mois-là
// Les impôts prélèvent le 15 ; un montant changé après le 22 passe un mois plus tard (https://impots.gouv.fr/node/12559)
// V24.1 le versement mensuel ne court que les mois où le taux n'est PAS transmis (transmisAt) ; ce qui est déjà compté ou confirmé le reste. Taux transmis : versements ponctuels seulement
// Règle : l'appli ne dit jamais quoi verser ni quand, et un prélèvement futur ne se confirme pas
// ===================================================================
const vsJour = ym => ym + '-15', vsPasse = d => D(d) <= TODAY;
const vsLignes = () => (S.versM || []).filter(x => /^\d{4}-\d\d-\d\d$/.test(x.d || '')).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
// montant programmé le 15 de ce mois (0 : rien), que le taux soit transmis ou non
function vsPrevu(ym) { let m = 0; for (const x of vsLignes()) if (x.d <= vsJour(ym)) m = num(x.m); return Math.max(0, r2(m)); }
const vsNote = ym => (S.vers || []).find(x => x.ym === ym);
// mois déjà passé quand le versement a été programmé : compté tout seul
const vsAuto = ym => vsLignes().some(x => x.c && x.d <= vsJour(ym) && vsJour(ym) <= x.c);
// versement mensuel d'un mois : {ym, d, v, st: 'ok' (compté), 'du' (à confirmer), 'futur'}, ou null
function vsMois(ym) {
  const n = vsNote(ym), d = vsJour(ym), v = n ? r2(num(n.v)) : vsPrevu(ym), fut = !vsPasse(d);
  if (n || (v > 0 && !fut && vsAuto(ym))) return {ym, d, v, st: 'ok'};
  return v > 0 && !transmisAt(ym) ? {ym, d, v, st: fut ? 'futur' : 'du'} : null;
}
// mois à confirmer, du plus ancien au plus récent
function vsDus() { const L = vsLignes(), out = []; if (L.length) for (let ym = ymOf(L[0].d); ym <= CURYM; ym = ymAdd(ym, 1)) { const x = vsMois(ym); if (x && x.st === 'du') out.push(x); } return out; }
// prochain versement mensuel (dans l'année qui vient), ou null
function vsProchain() { for (let k = 0; k <= 12; k++) { const x = vsMois(ymAdd(CURYM, k)); if (x && x.st === 'futur') return x; } return null; }
const VS_ANNEE = y => Array.from({length: 12}, (_, k) => vsMois(y + '-' + String(k + 1).padStart(2, '0'))).filter(Boolean);
// versements faits dans une année, du plus récent au plus ancien : [{d, v, ym ou id}]
const vsFaits = y => VS_ANNEE(String(y)).filter(x => x.st === 'ok' && x.v > 0).concat((S.vers || []).filter(x => !x.ym && String(x.d).slice(0, 4) === String(y) && num(x.v) > 0).map(x => ({d: x.d, v: r2(num(x.v)), id: x.id}))).sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : 0);
// versements mensuels d'une année pas encore comptés : à confirmer ou à venir
const vsReste = y => VS_ANNEE(String(y)).filter(x => x.st !== 'ok');
const vsSomme = L => r2(L.reduce((s, x) => s + x.v, 0));
// premier 15 du mois où un montant changé aujourd'hui est appliqué
const vsEffet = () => vsJour(ymAdd(CURYM, +DS(TODAY).slice(8) > 22 ? 2 : 1));
// dernier mois où un montant peut commencer ; premier mois de ym à fin où le taux n'est pas transmis ('' : aucun, rien à programmer)
const vsFin = () => ymAdd(ymOf(vsEffet()), 6);
function vsLibreDes(ym) { for (const fin = vsFin(); ym <= fin; ym = ymAdd(ym, 1)) if (!transmisAt(ym)) return ym; return ''; }
// de d à c, jusqu'où les mois passés sont comptés tout seuls : on s'arrête au premier mois où le taux est transmis
function vsCompte(d, c) { for (let ym = ymOf(d); vsJour(ym) <= c; ym = ymAdd(ym, 1)) if (transmisAt(ym)) return vsJour(ymAdd(ym, -1)); return c; }
// montant mensuel m à partir du 15 de d (une ligne par date) ; rend de quoi annuler
function vsProgramme(d, m) {
  const L = S.versM = S.versM || [], x = L.find(y => y.d === d), avant = vsPrevu(ymAdd(ymOf(d), -1));
  if (x) { const m0 = x.m; x.m = String(m).trim(); return () => { const y = S.versM.find(z => z.id === x.id); if (y) y.m = m0; }; }
  const n = {id: newId('v'), d, m: String(m).trim(), ...(avant > 0 ? {} : {c: vsCompte(d, DS(TODAY))})}; L.push(n);
  return () => { S.versM = S.versM.filter(z => z.id !== n.id); };
}
// versement mensuel d'un mois noté (confirmé ou corrigé)
function vsConfirme(ym, v) { const L = S.vers = S.vers || [], x = L.find(y => y.ym === ym); if (x) x.v = String(v).trim(); else L.push({id: 'm-' + ym, d: vsJour(ym), v: String(v).trim(), ym}); }
// remet dans une liste (versM ou vers) les fiches qui n'y sont plus : une synchro a pu la remplacer entre-temps
function vsRemet(k, L) { const T = S[k] = S[k] || []; for (const x of L) if (!T.some(y => y.id === x.id)) T.push(x); }
