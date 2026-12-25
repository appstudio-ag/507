'use strict'; // 507 · Moteur : heures d'un contrat (5.1) : base, pauses, horaires, cachets, heures minimum (voir CARTE.md)
// ---------- heures (5.1) ----------
const hm = s => { if (!s) return NaN; const m = String(s).match(/^(\d{1,2})[:h]?(\d{2})?$/); return m ? (+m[1]) * 60 + (+(m[2]||0)) : NaN; };
function empOf(a) { return S.emps[(a.emp||'').trim()] || {}; }
// V24.12 artiste de télévision (production audiovisuelle, télédiffusion) : comédien et autres artistes-interprètes (IDCC 1734, repris en annexe VI de la 2642), ou musicien (accord du 16/09/2015).
// Choix de la fiche (a.mus), gardé pour l'employeur
const artTv = a => a.cat === 'artiste' && ['prod', 'tele'].includes(empOf(a).conv), musOf = a => (a.mus || empOf(a).mus) === 'oui', comedien = a => artTv(a) && !musOf(a);
const CACHET_H = 9; // art. 5.5.1 : le cachet du comédien couvre 9 h, maquillage et habillage compris
function base(a) {
  const e = empOf(a);
  const C = e.conv ? convRules(e.conv, a.start, e.custom) || {} : {};
  const bh = num(a.baseh) || Math.max(num(e.baseH) || num(C.baseH) || 8, comedien(a) ? CACHET_H : 0);
  const rate = num(a.taux) || num(e.rate);
  const bs = num(a.bases) || num(e.baseS) || (rate ? rate * bh : 0) || num(C.baseS);
  const r = bs ? bs / bh : 0;
  return {bh, bs, r, rr: r2(r)};
}
function pauseAuto(s, e, deb, fin) { const d = hm(deb), f = hm(fin); for (const o of [0, 1440]) if (s <= d + o && e >= f + o) return true; return false; }
// V22.37 (#36) coupure perso d'un jour, à côté des coupures midi et soir : d.pperso coché + d.pmin (minutes) → heures, sinon 0
const coupPerso = d => d && d.pperso && has(d.pmin) && num(d.pmin) > 0 ? num(d.pmin) / 60 : 0;
function dayInfo(a, i, bh) {
  const d = a.days[i] || {};
  const hd = d.hdeb || a.hdeb, hf = d.hfin || a.hfin;
  const s = hm(hd), e0 = hm(hf);
  if (isNaN(s) || isNaN(e0)) return null;
  const e = e0 <= s ? e0 + 1440 : e0;
  const p = S.p;
  const aM = pauseAuto(s, e, p.midiDeb, p.midiFin), aS = pauseAuto(s, e, p.soirDeb, p.soirFin);
  const pm = d.mpmidi ? !!d.pmidi : (a.pmidi === '' || a.pmidi == null ? aM : !!a.pmidi);
  const ps = d.mpsoir ? !!d.psoir : (a.psoir === '' || a.psoir == null ? aS : !!a.psoir);
  const cp = coupPerso(d); // V22.37 (#36) coupure perso du jour, en plus des coupures repas
  let h = (e - s) / 60 - (pm ? num(p.midiDur) : 0) - (ps ? num(p.soirDur) : 0) - cp;
  return {s, e, pm, ps, aM, aS, cp, raw: h, h: Math.max(h, bh)};
}
const hasHoraires = a => { const n = dayList(a).length; for (let i = 0; i < n; i++) if (dayInfo(a, i, 0)) return true; return false; };
// artiste payé au cachet : le cachet vaut 12 h, pas d'heures automatiques en plus (les heures restent saisissables à la main)
const artCach = a => a.cat === 'artiste' && num(a.cachets) > 0;
function autoHeures(a) {
  const n = dayList(a).length; if (!n || artCach(a)) return 0;
  const {bh} = base(a);
  if (hasHoraires(a)) { let t = 0; for (let i = 0; i < n; i++) { const di = dayInfo(a, i, bh); t += di ? di.h : bh; } return r2(t); }
  return r2(bh * n);
}
// V24.5 part des heures de chaque jour travaillé d'un contrat (total 1) : ses horaires s'ils sont saisis, sinon parts égales
function partsJour(a) {
  const L = dayList(a), {bh} = base(a), W = hasHoraires(a) ? L.map((d, i) => { const x = dayInfo(a, i, bh); return x ? x.h : bh; }) : L.map(() => 1), t = W.reduce((s, x) => s + x, 0);
  return L.map((d, i) => ({d, p: t > 0 ? W[i] / t : 1 / L.length}));
}
const partEntre = (J, lo, hi) => J.reduce((t, x) => t + (x.d >= lo && x.d <= hi ? x.p : 0), 0); // J : partsJour(a)
const minHeures = a => base(a).bh * dayList(a).length;
