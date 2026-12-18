'use strict'; // 507 · Moteur : activités (contrats) : identifiants, valeurs par défaut, durée, chevauchements, phrase des dates (voir CARTE.md)
// ---------- activités ----------
const newId = (p='a') => p + Date.now().toString(36) + Math.random().toString(36).slice(2,5);
function blankAct(type='emploi') {
  return {id:newId(), type, cat:'technicien', per:'', emp:'', start:'', end:'', jours:'', days:[], hdeb:'', hfin:'', pmidi:'', psoir:'',
    heures:'', cachets:'', hAuto:true, nuit:'', baseh:'', bases:'', taux:'', voy:'', prime:'', brut:'', brutc:'', brutb:'', heuresb:'', auto:true, nbul:'',
    netai:'', frais:'', netimp:'', netpaye:'', hsex:'', depass:'', depassBul:'', reglement:'', regAuto:false, km:'', docs:{bulletin:false, aem:false}, aem:'initiale', coffre:'', note:'',
    remun:false, susp:false, ptp:false, metier:'technicien', carence:'', ald:false, fincontrat:false, aeNat:'', prod:''};
}
const ACT_DEF = blankAct();
function compactAct(a) {
  const o = {};
  for (const [k, v] of Object.entries(a)) {
    if (k === 'nbul') { if (v !== '' && v != null) o.nbul = v; continue; }
    if (v === '' || v == null) continue;
    if (v === false && ACT_DEF[k] !== true) continue; // #121 garder hAuto/auto = false (saisie à la main)
    if (k === 'cat' && v === 'technicien') continue;
    if (k === 'metier' && v === 'technicien') continue;
    if (k === 'aem' && v === 'initiale') continue;
    if (k === 'type' && v === 'emploi') continue;
    if (k === 'hAuto' && v === true) continue;
    if (k === 'auto' && v === true) continue;
    if (k === 'brutc' && String(v) === String(a.brut)) continue;
    if (k === 'per' && v === ymOf(a.start)) continue;
    if (k === 'days') { if (!v.length) continue; const d = v.map(x => { const c = {}; for (const [kk, vv] of Object.entries(x||{})) if (vv !== '' && vv !== false && vv != null) c[kk] = vv; return Object.keys(c).length ? c : 0; }); if (d.every(x => x === 0)) continue; o.days = d; continue; }
    if (typeof v === 'object' && !Array.isArray(v)) { const c = {}; for (const [kk, vv] of Object.entries(v)) if (vv) c[kk] = vv; if (Object.keys(c).length) o[k] = c; continue; }
    o[k] = v;
  }
  return o;
}
function expandAct(o) {
  const a = {...blankAct(), ...o};
  a.docs = {bulletin:false, aem:false, ...(o.docs || {})};
  a.days = (o.days || []).map(x => x ? {...x} : {});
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
  const lbl = d => { const s = DS(d); return refYm && ymOf(s) !== refYm ? fDM(s) : String(+s.slice(8,10)); };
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
