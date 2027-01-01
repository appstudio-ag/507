'use strict'; // 507 · Moteur : activités (contrats) : identifiants, valeurs par défaut, durée, chevauchements, phrase des dates (voir CARTE.md)
// ---------- activités ----------
// identifiant : heure en millisecondes et 3 caractères au hasard ; V24.5 jamais deux fois la même heure : à l'import de nombreux contrats d'un coup, deux pouvaient avoir le même identifiant et la synchro n'en gardait qu'un
let ID_T = 0;
const newId = (p='a') => { ID_T = Math.max(Date.now(), ID_T + 1); return p + ID_T.toString(36) + Math.random().toString(36).slice(2,5); };
function blankAct(type='emploi') {
  // V25.6 bulde : contrat qui porte le bulletin, pour un contrat « payé avec un autre contrat » (nbul '0')
  // V24.15 artiste : cach 'oui' (au cachet) ou 'non' (à l'heure), '' = contrat d'avant ; cAuto : nombre de cachets calculé (1 par jour)
  return {id:newId(), type, cat:'technicien', per:'', emp:'', start:'', end:'', jours:'', days:[], hdeb:'', hfin:'', pmidi:'', psoir:'',
    heures:'', cachets:'', cach:'', cAuto:false, hAuto:true, nuit:'', baseh:'', bases:'', taux:'', voy:'', prime:'', brut:'', brutc:'', brutb:'', heuresb:'', auto:true, nbul:'', bulde:'',
    netai:'', frais:'', netimp:'', netpaye:'', hsex:'', depass:'', depassBul:'', reglement:'', regAuto:false, km:'', docs:{bulletin:false, aem:false}, aem:'initiale', coffre:'', note:'', siret:'', dbul:'',
    remun:false, susp:false, ptp:false, ens:false, carence:'', ald:false, indem:'', ijs:[], decl:false, reins:false, aeNat:'', prod:''}; // V22.45 arrêts : ald, carence, indem (indemnisé par), ijs (versements), decl et reins (rappels faits)
}
const ACT_DEF = blankAct();
function compactAct(a) {
  const o = {};
  for (const [k, v] of Object.entries(a)) {
    if (k === 'nbul') { if (v !== '' && v != null) o.nbul = v; continue; }
    if (v === '' || v == null) continue;
    if (v === false && ACT_DEF[k] !== true) continue; // #121 garder hAuto/auto = false (saisie à la main)
    if (k === 'cat' && v === 'technicien') continue;
    if (k === 'metier' || k === 'fincontrat') continue; // V22.45 anciens champs des arrêts, sans effet
    if (k === 'aem' && v === 'initiale') continue;
    if (k === 'type' && v === 'emploi') continue;
    if (k === 'hAuto' && v === true) continue;
    if (k === 'auto' && v === true) continue;
    if (k === 'brutc' && String(v) === String(a.brut)) continue;
    if (k === 'per' && v === ymOf(a.start)) continue;
    if (k === 'days') { if (!v.length) continue; const d = v.map(x => { const c = {}; for (const [kk, vv] of Object.entries(x||{})) if (vv !== '' && vv !== false && vv != null) c[kk] = vv; return Object.keys(c).length ? c : 0; }); if (d.every(x => x === 0)) continue; o.days = d; continue; }
    if (Array.isArray(v) && !v.length) continue;
    if (typeof v === 'object' && !Array.isArray(v)) { const c = {}; for (const [kk, vv] of Object.entries(v)) if (vv) c[kk] = vv; if (Object.keys(c).length) o[k] = c; continue; }
    o[k] = v;
  }
  return o;
}
function expandAct(o) {
  const a = {...blankAct(), ...o};
  a.docs = {bulletin:false, aem:false, ...(o.docs || {})};
  a.days = (o.days || []).map(x => x ? {...x} : {});
  a.ijs = (o.ijs || []).map(x => ({...x}));
  if (isArret(a)) { a.jours = ''; a.days = []; } // un arrêt va du premier au dernier jour
  if (!has(a.per) && a.start) a.per = ymOf(a.start);
  if (!has(o.brutc) && has(o.brut)) a.brutc = a.brut;
  return a;
}
const actDur = a => a.start && a.end ? D(a.end) - D(a.start) + 1 : (a.start ? 1 : 0);
const nJours = a => num(a.jours) || actDur(a);
// #144 autres contrats (emploi) qui ont au moins un jour en commun avec ce contrat
function overlaps(a, sel) {
  if (a.type !== 'emploi' || !sel || !sel.length) return [];
  const set = new Set(sel), out = [];
  for (const o of S.acts) {
    if (o.id === a.id || o.type !== 'emploi' || !o.start) continue;
    const n = dayList(o).filter(d => set.has(d)).length; if (!n) continue;
    out.push({a: o, n, same: (o.emp || '').trim().toLowerCase() === (a.emp || '').trim().toLowerCase() && n === sel.length && n === dayList(o).length});
  }
  return out.sort((x, y) => y.n - x.n);
}
function dayList(a) {
  if (!a.start) return [];
  const s = D(a.start), e = D(a.end || a.start), n = Math.max(1, Math.min(nJours(a), e - s + 1));
  const out = [];
  for (let i = 0; i < n; i++) {
    if (i === 0) out.push(s);
    else if (i === n - 1) out.push(e);
    else { const dd = a.days[i] && a.days[i].date; out.push(dd ? D(dd) : s + i); }
  }
  return out;
}
const isDiscontinuous = a => { const l = dayList(a); return l.length > 1 && l[l.length-1] - l[0] + 1 !== l.length; };
// regroupe des jours triés en séquences consécutives
function groupRuns(list) { const g = []; for (const d of list) { const last = g[g.length-1]; if (last && d === last[1] + 1) last[1] = d; else g.push([d, d]); } return g; }
// groupes d'un contrat : continu → un seul groupe ; discontinu → premier jour seul, jours intermédiaires regroupés, dernier jour seul
function actRuns(list) {
  if (list.length <= 1) return list.length ? [[list[0], list[0]]] : [];
  if (list[list.length-1] - list[0] + 1 === list.length) return [[list[0], list[list.length-1]]];
  return [[list[0], list[0]], ...groupRuns(list.slice(1, -1)), [list[list.length-1], list[list.length-1]]];
}
// « les 2, 7, du 15 au 16 et le 25 »
function datesPhrase(list, refYm, cap=false, withMonth=false) {
  if (!list.length) return '';
  const lbl = d => { const s = DS(d); return refYm && ymOf(s) !== refYm ? fDM(s) : jour1(+s.slice(8,10)); };
  const runs = actRuns(list);
  const tail = withMonth ? ' ' + MOISC[+DS(list[list.length-1]).slice(5,7)-1] : '';
  let t;
  if (runs.length === 1) t = runs[0][0] === runs[0][1] ? 'le ' + lbl(runs[0][0]) : 'du ' + lbl(runs[0][0]) + ' au ' + lbl(runs[0][1]);
  else {
    const parts = runs.map(r => r[0] === r[1] ? lbl(r[0]) : 'du ' + lbl(r[0]) + ' au ' + lbl(r[1]));
    const last = runs[runs.length-1]; const lastTxt = last[0] === last[1] ? 'le ' + lbl(last[0]) : parts[parts.length-1];
    t = 'les ' + parts.slice(0, -1).join(', ') + ' et ' + lastTxt;
  }
  t += tail;
  return cap ? t[0].toUpperCase() + t.slice(1) : t;
}
