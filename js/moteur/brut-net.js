'use strict'; // 507 · Moteur : jours fériés, nuit, brut (5.1), net et impôt à la source (5.2), alertes (5.5) (voir CARTE.md)
// ---------- jours fériés ----------
function easter(y) { const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),da=((h+l-7*m+114)%31)+1; return D(y+'-'+String(mo).padStart(2,'0')+'-'+String(da).padStart(2,'0')); }
const HOL = {};
const CS_COL = 'var(--cs)'; // congés spectacles dans les graphiques (V24.11 : couleur de la charte, comme leur logo)
const IJ_COL = 'var(--ij-n)'; // indemnités (arrêts et congés) dans les graphiques
function holidays(y) {
  if (HOL[y]) return HOL[y];
  const e = easter(y), h = {};
  for (const md of ['07-14','08-15','11-01','11-11']) h[D(y+'-'+md)] = 'fer';
  h[D(y+'-01-01')] = h[D(y+'-12-25')] = 'ferN'; // V24.6 à part : une convention peut les payer plus que les autres fériés
  h[D(y+'-05-01')] = 'mai';
  h[D(y+'-05-08')] = 'ferR'; h[e+1] = 'ferR'; h[e+39] = 'ferR'; h[e+50] = 'pent'; // V24.6 lundi de Pentecôte : journée de solidarité, sans majoration en production audiovisuelle (art. VII.2.4)
  return HOL[y] = h;
}
const holidayOf = n => holidays(+DS(n).slice(0,4))[n] || '';
const HOL_LBL = {fer:'Jour férié', ferN:'Jour férié', mai:'1er mai', ferR:'Férié réduit', pent:'Lundi de Pentecôte', dim:'Dimanche'};
// majoration d'un jour : 1er janvier et 25 décembre comme les autres fériés, Pentecôte comme les fériés réduits, si la convention ne dit rien de plus
const holTaux = (R, k) => num(k === 'ferN' && !has(R.ferN) ? R.fer : k === 'pent' && !has(R.pent) ? R.ferR : R[k]);

// ---------- brut (5.1) ----------
function nightMinutes(s, e, nd, nfn) {
  const a = hm(nd), b = hm(nfn); if (isNaN(a) || isNaN(b) || a === b) return 0;
  let t = 0;
  for (const o of [-1440, 0, 1440]) { const ws = o + a, we = o + (b > a ? b : b + 1440); t += Math.max(0, Math.min(e, we) - Math.max(s, ws)); }
  return t;
}
// V22.23 (#19) contrats à la semaine : quand un employeur fait travailler 5 jours ou plus dans la même semaine civile (lundi → dimanche),
// les heures sup. se comptent sur la semaine (paliers w1h… de la convention, dès la 36e heure) et non plus jour par jour
// (les paliers t1h… sont ceux des CDD d'usage de moins de 5 jours dans la semaine : production audiovisuelle art. VI.8,
// prestataires audiovisuels CCN 3252 annexe 1 art. 3.1). a.sem : '' automatique, 'jour' ou 'sem' (choix forcé sur la fiche, gardé pour l'employeur : emp.sem). V22.29 : auto = semaine seulement si le contrat a 5 jours ou plus dans la semaine.
const lundiDe = d => d - ((wd(d) + 6) % 7);
// heures payées d'un contrat ; V24.12 artiste au cachet sans heures saisies : sa journée de base (il restait à 0 h : pas de majoration, et un brut de 0 € pour 5 jours dans la semaine)
// V24.15 au cachet, les heures saisies sont en plus (répétitions) : elles ne changent pas la journée du cachet
const heuresPay = a => artCach(a) && a.cach === 'oui' ? minHeures(a) : heuresEst(a) || (artCach(a) ? minHeures(a) : 0);
function joursH(x) { // [[jour, heures]] d'un contrat
  const list = dayList(x), n = list.length; if (!n) return [];
  const {bh} = base(x), hor = hasHoraires(x), H = heuresPay(x);
  return list.map((d, i) => { if (!hor) return [d, H / n]; const di = dayInfo(x, i, bh); return [d, di ? di.raw : bh]; });
}
// jour du contrat → {sem : 5 jours ou plus chez l'employeur cette semaine-là, avant : heures déjà faites chez lui plus tôt dans la semaine, n : jours}
function semainesDe(a, mine = joursH(a), cap = Infinity) { // mine : heures du contrat par jour, si déjà connues ; cap : heures du jour au-delà desquelles le temps n'est plus du travail effectif (V24.12, R.dispo)
  const out = new Map(); if (!mine.length) return out;
  const k = (a.emp || '').trim().toLowerCase(), lo = DS(lundiDe(mine[0][0])), hi = DS(lundiDe(mine[mine.length - 1][0]) + 6);
  const h = new Map(); // jour → heures chez l'employeur (tous ses contrats)
  const ajoute = l => { for (const [d, x] of l) h.set(d, (h.get(d) || 0) + Math.min(x, cap)); };
  ajoute(mine);
  if (k) for (const x of S.acts) if (x.id !== a.id && x.type === 'emploi' && !isAE(x) && (x.emp || '').trim().toLowerCase() === k && x.start && x.start <= hi && (x.end || x.start) >= lo) ajoute(joursH(x));
  const moi = new Set(mine.map(x => x[0])); // V22.29 : la semaine ne compte que si CE contrat a 5 jours ou plus dans la semaine
  for (const [d] of mine) {
    const l = lundiDe(d); let n = 0, nMoi = 0, avant = 0, tot = 0;
    for (let j = l; j < l + 7; j++) { if (moi.has(j)) nMoi++; if (h.has(j)) { n++; tot += h.get(j); if (j < d) avant += h.get(j); } }
    out.set(d, {sem: nMoi >= 5, avant, n, nMoi, tot, lundi: l});
  }
  return out;
}
// V22.29 : mode des heures sup. d'un contrat : choix de la fiche, sinon dernier choix fait chez cet employeur, sinon auto ('')
const semOf = a => a.sem || empOf(a).sem || '';
// V22.36 (#32) : l'employeur a-t-il 5 jours ou plus dans une même semaine (tous ses contrats) ? Sinon rien à choisir : contrat à la journée
const sem5 = (SW) => { for (const x of SW.values()) if (x.n >= 5) return true; return false; };
// V24.6 production audiovisuelle : deux choix de la fiche, gardés pour l'employeur comme « à la semaine » ('' = dernier choix, sinon plateau ou flux et autre métier)
// V24.12 'dir' (émission en direct) n'existe que pour les artistes ; un technicien chez le même employeur reste en plateau, flux
const genOf = a => { const g = a.gen || empOf(a).gen || 'flux'; return g === 'dir' && !artTv(a) ? 'flux' : g; }, decoOf = a => (a.deco || empOf(a).deco) === 'oui';
// règles d'un contrat : convention et changements de l'employeur, puis fiction ou documentaire (art. VI.10 : nuit de 20 h à 6 h du 21 décembre au 20 mars, sinon de 22 h à 7 h)
// et décor, machinerie, éclairage (nuit à +50 %, +100 % dès la 48e heure de la semaine, soit la 13e heure sup.). Une règle changée pour l'employeur garde la main
function reglesDe(a) {
  const e = empOf(a), R = convRules(e.conv, a.start, e.custom) || {}; if (e.conv !== 'prod' && !artTv(a)) return R;
  const c = e.custom || {}, pose = o => { for (const [k, v] of Object.entries(o)) if (!has(c[k])) R[k] = v; };
  if (artTv(a)) { // V24.12 un artiste n'a pas les majorations des techniciens
    const dir = genOf(a) === 'dir', f = dir ? 0 : 100;
    if (!musOf(a)) { // IDCC 1734 : art. 5.7 (dès la 10e heure du jour, ou la 46e de la semaine), 5.8 (nuit, sauf direct), 5.9 (fériés, sauf direct ; Pentecôte sans majoration) ; rien de prévu pour le dimanche
      pose({t1h: 10, t1p: 25, t2h: '', t2p: '', t3h: '', t3p: '', w1h: 46, w1p: 25, w2h: 48, w2p: 50, w3h: '', w3p: '', nP: f, dim: 0, fer: f, ferN: f, ferR: f, mai: 100, pent: 0});
      if (!has(c.nDeb) && !has(c.nFin)) { R.nDeb = '00:00'; R.nFin = '07:00'; if (genOf(a) === 'fic') R.fic = true; }
      if (num(R.nP)) R.nJ = 6; // art. 5.8.2 : dès 6 h de nuit, le cachet du jour est doublé
    } else if (e.conv === 'prod') // accord musiciens, titre III art. 3 : payé au service ou à la journée, pas d'heures sup. en % ; le 1er mai est majoré même en direct
      pose({t1h: '', t1p: '', t2h: '', t2p: '', t3h: '', t3p: '', w1h: '', w1p: '', w2h: '', w2p: '', w3h: '', w3p: '', nP: 25, dim: dir ? 0 : 50, fer: f, ferN: f, ferR: f, mai: 100});
    return R;
  }
  if (decoOf(a)) pose({nP: 50, w3h: 48, w3p: 100});
  if (genOf(a) === 'fic' && !has(c.nDeb) && !has(c.nFin)) R.fic = true;
  return R;
}
const nuitDe = (R, d) => { if (!R.fic) return [R.nDeb, R.nFin]; const j = DS(d).slice(5); return j >= '12-21' || j <= '03-20' ? ['20:00', '06:00'] : ['22:00', '07:00']; };
// prime de voyage : montant fixe de la convention, ou part d'une journée de salaire en télédiffusion (accord du 22/12/2006, art. VI.3.3 : ½ journée jusqu'à 4 h, 1 jusqu'à 8 h, 1,5 au-delà)
const VOY_J = {j05: .5, j1: 1, j15: 1.5}, voyJ = R => !!R.voyJ && !num(R.vAS) && !num(R.vAR);
const voyDe = (a, R) => a.voy === 'simple' ? num(R.vAS) : a.voy === 'ar' ? num(R.vAR) : VOY_J[a.voy] && voyJ(R) ? r2(base(a).bs * VOY_J[a.voy]) : 0;
function calcBrut(a) {
  const out = {total:0, lines:[], ok:false};
  if (a.type !== 'emploi' || isAE(a)) return out;
  const list = dayList(a), n = list.length; if (!n) return out;
  const {bh, bs, r, rr} = base(a); if (!bs) return out;
  const R = reglesDe(a);
  out.ok = true;
  const add = (l, v) => { v = r2(v); if (v) out.lines.push({l, v}); };
  const hor = hasHoraires(a);
  const H = heuresPay(a);
  // V24.15 artiste au cachet : nC cachets au prix du cachet ; sans horaires ni heures saisies (forfait), aucune heure sup. V24.17 avec des horaires non plus, sauf le comédien de télévision (IDCC 1734, dès la 10e heure) ; nuit, dimanche et fériés suivent la convention. À l'heure (horA) : heures faites × taux horaire
  const auC = artCach(a), nC = num(a.cachets), forf = auC && (!comedien(a) || !hor && (a.cach === 'oui' || !heuresEst(a))), horA = artHor(a);
  const dispo = num(R.dispo), hsem = !!R.hsem && !forf; // V24.12 prestataires (CCN 3252) : dispo, temps de disponibilité après la 12e heure (art. 5.5.4, annexe I art. 3.2) ; hsem, heures sup. de la semaine quel que soit le nombre de jours (art. 5.6.2)
  const paliers = (l, w) => l.filter(x => has(x[0]) && num(x[0]) > 0).map(x => ({t: num(x[0]) - 1, p: num(x[1]) / 100, w, dis: !w && !!dispo && num(x[0]) === dispo})).sort((x, y) => x.t - y.t);
  const sM = semOf(a), lvW = forf || (sM === 'jour' || horA || auC && nC !== n) && !hsem ? [] : paliers([[R.w1h, R.w1p], [R.w2h, R.w2p], [R.w3h, R.w3p]], true);
  const lvJ = forf ? [] : paliers([[R.t1h, R.t1p], [R.t2h, R.t2p], [R.t3h, R.t3p]], false), lv = [...lvJ.filter(l => !l.dis), ...lvW, ...lvJ.filter(l => l.dis)]; // paliers du jour, puis de la semaine, puis temps de disponibilité (il l'emporte)
  const cap = lv.some(l => l.dis) ? dispo - 1 : Infinity;
  const SW = lvW.length && !hsem ? semainesDe(a) : null;
  const ok5 = !!SW && sem5(SW); // V22.36 (#32) : sans 5 jours chez l'employeur dans une même semaine, c'est un contrat à la journée (choix « semaine » ignoré)
  const enSem = list.map(d => !!SW && !!SW.get(d) && (sM === 'sem' && ok5 || SW.get(d).sem));
  out.sem = enSem.filter(Boolean).length; // jours comptés à la semaine (affiché dans la fiche)
  // heures du jour : à la journée, au moins la base du jour (salaire journalier) ; à la semaine, les heures faites (salaire à l'heure, cf. bulletin à forfait 35 h)
  const nJ = n - out.sem, hSemSans = nJ && out.sem && H - nJ * bh > 0 ? (H - nJ * bh) / out.sem : 0; // sans horaires : les jours à la journée gardent leur base, le reste va à la semaine
  const dh = list.map((d, i) => { if (hor) { const di = dayInfo(a, i, bh); return di ? (enSem[i] ? di.raw : di.h) : bh; } return hSemSans ? (enSem[i] ? hSemSans : bh) : H / n; });
  const eh = !hsem ? null : list.map((d, i) => { const di = hor ? dayInfo(a, i, bh) : null; return di ? di.raw : dh[i]; }); // heures vraiment faites : un jour payé 8 h pour 5 h de travail n'en compte que 5 dans la semaine
  const SWh = out.sem || hsem ? semainesDe(a, list.map((d, i) => [d, (eh || dh)[i]]), cap) : null; // heures de la semaine recalculées avec celles retenues ici
  if (auC && !out.sem) add('Cachets : ' + fN(nC) + ' × ' + fE(bs, 2), nC * bs);
  else if (horA) { const hb = dh.reduce((t, h) => t + Math.min(h, bh), 0); add('Base : ' + fH(r2(hb)) + ' h × ' + fE(rr, 2), hb * r); }
  else if (nJ) add('Base : ' + nJ + ' × ' + fE(bs, 2), nJ * bs);
  if (out.sem) { // semaine à forfait : heures × taux horaire, au moins le forfait de la semaine (35 h) partagé entre les contrats de l'employeur
    const hS = dh.reduce((t, h, i) => t + (enSem[i] ? h : 0), 0), F0 = (num(R.w1h) || 36) - 1, vu = new Set(); let comp = 0;
    list.forEach((d, i) => { const sw = SWh.get(d); if (!enSem[i] || vu.has(sw.lundi)) return; vu.add(sw.lundi); if (sw.tot > 0 && sw.tot < F0) { const mien = dh.reduce((t, h, j) => t + (enSem[j] && SWh.get(list[j]).lundi === sw.lundi ? h : 0), 0); comp += (F0 - sw.tot) * mien / sw.tot; } });
    out.semBase = {hS, comp, F0}; // lignes ajoutées après le calcul des heures sup. (heures du forfait = heures faites − heures sup.)
  }
  // majorations calculées jour par jour (#181 : sans cumul, chaque jour ne garde que la plus forte)
  const cumA = !(R.cumulA === false || R.cumulA === 'false');
  const days = list.map(() => ({sup: lv.map(() => ({x:0, p:0, plus:0})), supP:0, plain:0, nh:0, nP:0, sp:{}, spP:0}));
  dh.forEach((h, i) => {
    const D = days[i], w = enSem[i], o = w || hsem ? SWh.get(list[i]).avant : 0; // à la semaine : heures comptées depuis lundi
    const vu = l => l.dis || l.w === w || l.w && hsem, t0 = l => l.w ? l.t - o : l.t;
    const cuts = [0, h, bh, ...(eh ? [eh[i]] : []), ...lv.filter(vu).map(t0)].filter(c => c >= 0 && c <= h).sort((x, y) => x - y);
    for (let k = 0; k < cuts.length - 1; k++) {
      const s0 = cuts[k], s1 = cuts[k+1], len = s1 - s0; if (len <= 0) continue;
      let li = -1; lv.forEach((l, q) => { if (vu(l) && s0 >= t0(l) - 1e-9 && (!eh || s0 < eh[i] - 1e-9)) li = q; });
      const beyond = w ? li >= 0 : s0 >= bh - 1e-9; // à la semaine (comme sur le bulletin) : forfait jusqu'à 35 h, puis chaque heure sup. payée à son taux majoré
      if (beyond) { if (li >= 0) D.sup[li].plus += len; else if (!auC) D.plain += len; } // heures au-delà de la base : taux horaire (+ majoration de leur tranche)
      if (li >= 0) { D.sup[li].x += len; const tx = w && lv[li].w ? r : rr; D.sup[li].p += len * tx * lv[li].p; D.supP += len * tx * lv[li].p; } // à la semaine : taux horaire exact, comme le bulletin
    }
  });
  const nP = num(R.nP) / 100;
  if (nP) list.forEach((d, i) => { let h = 0; if (hor) { const di = dayInfo(a, i, bh); if (di) h = nightMinutes(di.s, di.e, ...nuitDe(R, d)) / 60; } else h = num(a.nuit) / n; days[i].nh = h; days[i].nP = R.nJ && !horA && h >= R.nJ ? Math.max(h * r, bs) * nP : h * r * nP; });
  list.forEach((d, i) => {
    const k = []; if (wd(d) === 0) k.push('dim'); const ho = holidayOf(d); if (ho) k.push(ho);
    const ks = k.filter(x => holTaux(R, x) > 0); if (!ks.length) return;
    const use = R.cumul === false || R.cumul === 'false' ? [ks.reduce((m, x) => holTaux(R, x) > holTaux(R, m) ? x : m)] : ks;
    for (const x of use) { const v = (forf ? nC / n * bs : dh[i] * r + (auC ? (nC / n - 1) * bs : 0)) * holTaux(R, x) / 100; days[i].sp[x] = v; days[i].spP += v; }
  });
  if (!cumA) for (const D of days) {
    const best = Math.max(D.supP, D.nP, D.spP);
    if (best <= 0) continue;
    const keep = D.supP === best ? 'sup' : D.nP === best ? 'nuit' : 'sp';
    if (keep !== 'sup') { D.sup.forEach(o => { D.plain += o.plus; o.x = 0; o.p = 0; o.plus = 0; }); D.supP = 0; }
    if (keep !== 'nuit') { D.nh = 0; D.nP = 0; }
    if (keep !== 'sp') { D.sp = {}; D.spP = 0; }
  }
  if (out.semBase) { const {hS, comp, F0} = out.semBase, hx = days.reduce((t, D, i) => t + (enSem[i] ? D.sup.reduce((u, x) => u + x.plus, 0) : 0), 0), hb = hS - hx;
    add('Forfait à la semaine : ' + fH(r2(hb)) + ' h × ' + fE(rr, 2), hb * r);
    if (comp > 1e-9) add('Complément au forfait de ' + fH(F0) + ' h (' + fH(r2(comp)) + ' h)', comp * r); }
  // une ligne par tranche d'heures sup. : taux horaire + majoration ; les heures en plus sans tranche gardent leur ligne
  { const pl = days.reduce((t, D) => t + D.plain, 0); if (pl > 1e-9) add('Heures en plus sans majoration (' + fH(r2(pl)) + ' h × ' + fE(rr, 2) + ')', pl * rr); }
  lv.forEach((l, q) => {
    const x = days.reduce((t, D) => t + D.sup[q].x, 0), pl = days.reduce((t, D) => t + D.sup[q].plus, 0), v = days.reduce((t, D) => t + D.sup[q].p, 0);
    const tx = l.w && !hsem ? r : rr;
    if (x > 1e-9) add((l.dis ? 'Au-delà de ' + fH(l.t) + ' h par jour, ' : 'Heures sup. ' + (l.w ? 'de la semaine ' : '')) + 'à +' + fN(l.p * 100) + ' % (' + fH(r2(x)) + ' h' + (Math.abs(x - pl) < 1e-9 ? ' × ' + fE(tx * (1 + l.p), 2) : '') + ')', pl * tx + v);
  });
  { const nh = days.reduce((t, D) => t + D.nh, 0); if (nP && nh > 0) add('Nuit ' + fH(r2(nh)) + ' h (' + (R.fic && new Set(list.map(d => nuitDe(R, d)[0])).size > 1 ? '' : nuitDe(R, list[0]).join('–') + ', ') + '+' + fN(nP * 100) + ' %' + (R.nJ && !horA && days.some(D => D.nh >= R.nJ && D.nh * r < bs) ? ', cachet doublé' : '') + ')', days.reduce((t, D) => t + D.nP, 0)); }
  const sp = {};
  list.forEach((d, i) => { for (const [x, v] of Object.entries(days[i].sp)) { sp[x] = sp[x] || {h:0, v:0}; sp[x].h += dh[i]; sp[x].v += v; } });
  for (const x of ['dim', 'fer', 'ferN', 'mai', 'ferR', 'pent']) if (sp[x]) add(HOL_LBL[x] + ' (' + (forf ? '' : fH(r2(sp[x].h)) + ' h, ') + '+' + fN(holTaux(R, x)) + ' %)', sp[x].v);
  if (auC && a.cach === 'oui' && num(empOf(a).rate)) add('Heures en plus : ' + fH(heuresEst(a)) + ' h × ' + fE(num(empOf(a).rate), 2), heuresEst(a) * num(empOf(a).rate));
  if (voyDe(a, R)) add('Prime de voyage' + ({simple: ' aller simple', ar: ' aller-retour', j05: ' (½ journée)', j1: ' (1 journée)', j15: ' (1,5 journée)'}[a.voy] || ''), voyDe(a, R));
  if (num(a.prime)) add('Autre prime', num(a.prime));
  out.total = r2(out.lines.reduce((s, l) => s + l.v, 0));
  return out;
}
// #180 brut du bulletin (brutb) prioritaire sur le brut estimé (brut)
const brutOf = a => a.type === 'emploi' ? (has(a.brutb) && !isAE(a) ? num(a.brutb) : num(a.brut)) : (a.type === 'formation' && a.remun ? num(a.brut) : 0);

// ---------- net, impôt (5.2) ----------
// grille du taux neutre : minima.json (#210)
// (NEUTRE, la grille du taux neutre, est déclarée dans moteur/base.js, avant le premier minimaApply)
function neutreRate(baseM, date) {
  const t = [...NEUTRE].sort((a,b) => a.d < b.d ? 1 : -1).find(x => !date || x.d <= date) || NEUTRE[0];
  for (const [lim, r] of t.g) if (baseM < lim) return r / 100;
  return .43;
}
// prélèvement au taux neutre. Contrat de 2 mois au plus : abattement daté (moitié du SMIC net imposable). La grille est mensuelle :
// V24.6 un contrat de plus d'un mois est payé chaque mois, donc chaque mois est calculé à part (BOFiP, BOI-IR-PAS-20-20-30-10, § 290)
function pasNeutre(a, netimp) {
  const n = actDur(a), un = (x, d) => { const b = Math.max(0, x - (n <= 62 ? pAt('abat', d) : 0)); return b * neutreRate(b, d); };
  return r2(n <= 31 ? un(netimp, a.end || a.start) : monthShares(a).reduce((t, s) => t + un(netimp * s.f, DS(s.hi)), 0));
}
const isPaidElsewhere = a => String(a.nbul) === '0';
// #175 bulletin pas encore saisi (net avant impôt et net payé) : le brut affiché reste une estimation
const bulManquant = a => a.type === 'emploi' && !isAE(a) && !isPaidElsewhere(a) && !has(a.brutb); // #180 : brut du bulletin pas saisi
function nets(a) {
  const brut = brutOf(a);
  if (a.type !== 'emploi') return {brut, netai:0, netimp:0, prelev:0, netpaye:0, est:false, impot:0};
  if (isAE(a)) { const ca = num(a.brut), nat = aeNatOf(a), d = aeDate(a), ni = r2(ca * (1 - AE_AB[nat])), cot = r2(ca * aeCotRate(nat, d) * acreF(d)), cfp = r2(ca * cfpRate(nat, d)), vl = vlOn(d) ? r2(ca * vlRate(nat, d)) : 0; return {brut: ca, netai: r2(ca - cot - cfp), cot, cfp, vl, vlOn: vlOn(d), acre: acreF(d) < 1, netimp: ni, prelev: 0, netpaye: ca, est: false, impot: 0, ae: true}; }
  if (isPaidElsewhere(a)) return {brut, netai:0, netimp:0, prelev:0, netpaye:0, est:false, impot:0, zero:true};
  const eNai = !has(a.netai), netai = eNai ? r2(brut * .78) : num(a.netai);
  const netimp = has(a.netimp) ? num(a.netimp) : r2(netai + brut * .9825 * .029);
  const tp = transmisAt(ymOf(a.end || a.start)) ? persoRate(ymOf(a.end || a.start)) : null; // #176 taux transmis ou non, ligne de taux en vigueur
  const prelev = bulAvantPas(a) ? 0 : tp != null ? r2(netimp * tp) : pasNeutre(a, netimp); // V22.41 avant 2019 : rien de prélevé
  const eNp = !has(a.netpaye), netpaye = eNp ? r2(netai - prelev) : num(a.netpaye);
  const impot = has(a.netai) && has(a.netpaye) ? r2(num(a.netai) - num(a.netpaye)) : 0;
  return {brut, netai, netimp, prelev, netpaye, est: eNai, estPaye: eNp, impot, netimpSaisi: has(a.netimp)};
}
// V23.30 montants des tableaux de Revenus : seulement ceux des bulletins saisis (net avant impôt et net payé, comme la fiche Impôts) ; le brut suffit pour le brut
const bulSaisi = a => a.type !== 'emploi' || isAE(a) || (!isPaidElsewhere(a) && has(a.netai) && has(a.netpaye));
// V25.6 contrat « payé avec un autre contrat » : son brut compte partout (résumé, tableaux, PDF), c'est sa part du bulletin commun (brutb) ; son net reste sur le contrat qui porte le bulletin.
// Ancien import (identifiant « o… ») : le brut de chaque contrat vient du fichier importé, comme pour les autres contrats de ce fichier (#180), ce n'est pas une estimation
const brutReel = a => bulSaisi(a) || (a.type === 'emploi' && (has(a.brutb) || (isPaidElsewhere(a) && String(a.id).startsWith('o'))));
// impôt estimé d'un contrat sans bulletin : ton taux du mois × net imposable estimé (taux inconnu : prélèvement estimé)
const impEstime = (a, N, ym) => bulSaisi(a) || N.zero ? 0 : tauxConnu(ym) ? N.netimp * persoRate(ym) : N.prelev;
// #153/#155 impôt d'un contrat dont le bulletin est rempli : prélevé (montant réel, taux = impôt / net imposable) ou non prélevé (montant qui aurait dû l'être, au taux utilisé par l'appli)
function impInfo(a) {
  if (a.type !== 'emploi' || isAE(a) || isPaidElsewhere(a) || !has(a.netai) || !has(a.netpaye)) return null;
  const N = nets(a), ni = N.netimp || 0, imp = r2(num(a.netai) - num(a.netpaye)), ym = ymOf(a.end || a.start);
  if (bulAvantPas(a)) return {prel: false, amt: 0, rate: 0, ni, avp: true}; // V22.41 avant 2019, pas de prélèvement à la source
  if (imp > .005) return {prel: true, amt: imp, rate: ni ? imp / ni : 0, ni};
  if (!tauxConnu(ym)) return {prel: false, amt: 0, rate: 0, ni, inc: true}; // V22.41 taux de l'époque inconnu : aucun montant inventé
  const t = persoRate(ym); return {prel: false, amt: r2(ni * t), rate: t, ni};
}
// ligne de taux d'imposition en vigueur à la fin du mois
function tauxAt(ym) {
  if (!/^\d{4}-\d\d$/.test(ym || '')) ym = CURYM; // contrat sans dates (nouvelle fiche) : taux du mois en cours
  const end = DS(ymLast(ym));
  return [...S.taux].filter(x => x.d && has(x.t) && x.d <= end).sort((a,b) => a.d < b.d ? -1 : 1).pop() || null;
}
// V22.41 ton taux personnel du mois. Avant 2019 (pas de prélèvement à la source) et avant ta première ligne de taux, il est inconnu :
// tauxConnu(ym) = false, persoRate(ym) = 0, et les écrans affichent « taux inconnu » au lieu d'un impôt calculé avec un autre taux
const avantPas = ym => /^\d{4}/.test(ym || '') && String(ym) < '2019';
const tauxConnu = ym => !avantPas(ym) && !!tauxAt(ym);
function persoRate(ym) { const t = avantPas(ym) ? null : tauxAt(ym); return t ? num(t.t) / 100 : 0; }
// #176 le taux de cette ligne est-il transmis aux employeurs et à France Travail ? (sinon : grille du taux neutre)
function transmisAt(ym) { const t = tauxAt(ym); return !!t && t.tr !== 'non'; }
// V22.41 lignes de taux notées « transmis » alors que les derniers bulletins saisis n'ont pas d'impôt prélevé (4 sur 5 au moins) :
// l'appli compterait un prélèvement que personne ne fait. {n : bulletins regardés, k : sans impôt, ids : lignes} ou null
function tauxDoute() {
  const G = new Map(), ok = new Set(String(S.p.trOk || '').split(','));
  for (const a of S.acts) {
    const ii = impInfo(a); if (!ii || ii.avp || ii.inc || !(ii.ni > 0)) continue;
    const t = tauxAt(ymOf(a.end || a.start)); if (!t || t.tr === 'non' || !(num(t.t) > 0) || ok.has(String(t.id))) continue;
    if (!G.has(t)) G.set(t, []); G.get(t).push([a.end || a.start, ii.prel]);
  }
  const o = {n: 0, k: 0, ids: []};
  for (const [t, l] of G) { const x = l.sort((p, q) => p[0] < q[0] ? 1 : -1).slice(0, 20), k = x.filter(y => !y[1]).length; if (x.length < 5 || k < x.length * .8) continue; o.n += x.length; o.k += k; o.ids.push(t.id); }
  return o.ids.length ? o : null;
}

// jours travaillés inconnus, à choisir, tant qu'ils ne sont pas datés :
// - contrat importé de France Travail (identifiant « f… ») : le justificatif ne donne que la période et les heures ; moins de 8 h
//   (ou moins d'un cachet) par jour de la période = forcément pas tous les jours travaillés ;
// - contrat plus court que sa période, sans le détail des jours (CSV).
const ftPeu = (sp, h, c) => sp >= 2 && (c != null ? c < sp : h < 8 * sp);
const joursFlous = a => { if (a.type !== 'emploi' || isAE(a) || !a.start || !a.end) return false; const sp = actDur(a), n = num(a.jours) || sp; return (n < sp || (String(a.id).startsWith('f') && ftPeu(sp, num(a.heures), has(a.cachets) ? num(a.cachets) : null))) && (a.days || []).filter(x => x && x.date).length < n; };
// ---------- alertes (5.5) ----------
// V23.36 date de règlement à plus de 45 jours dans le futur : sans doute une faute de frappe, et le contrat change d'année d'impôt
// V25.6 pareil plus d'un mois avant le contrat, ou un an après (12 à 15 mois) : l'année est sans doute fausse. reglMsg : la fiche prévient aussi dès 4 mois après (des employeurs paient à 2 mois), sauf pour la date automatique d'un virement coché tard, la même année
const reglEcart = a => D(a.reglement) - D(a.end || a.start);
const reglLoin = a => has(a.reglement) && (D(a.reglement) > TODAY + 45 || (!isAE(a) && !!a.start && (D(a.reglement) < D(a.start) - 31 || (reglEcart(a) >= 360 && reglEcart(a) <= 457))));
const reglMsg = a => !has(a.reglement) || !a.start ? '' : D(a.reglement) > TODAY + 45 ? 'Cette date est dans le futur : vérifie l\'année.' : isAE(a) ? '' : D(a.reglement) < D(a.start) - 31 ? 'Cette date est avant le contrat : vérifie l\'année.' : reglEcart(a) >= 122 && !(a.regAuto && a.reglement.slice(0, 4) === a.start.slice(0, 4)) ? 'Cette date est ' + Math.floor(reglEcart(a) / 30.4) + ' mois après le contrat : vérifie-la.' : '';
const payeNote = a => has(a.reglement) || a.regAuto; // V25.6 payé : date connue, ou virement noté (regAuto) dont la date attend le bulletin
const bulDu = a => ymOf(a.end || a.start) < CURYM; // V22.46 (#16) le bulletin arrive après la fin du mois : rien à réclamer avant le mois suivant
function alerts(a) {
  const out = [];
  if (a.type !== 'emploi') return out;
  if (joursFlous(a)) out.push('jours à préciser');
  if (reglLoin(a)) out.push('date de règlement à vérifier');
  const solde = payeJusqua(payPer(a)); // V22.46 (#18)
  if (isAE(a)) { if (!has(a.reglement) && !solde && ymLast(ymAdd(a.per || ymOf(a.start), 1)) < TODAY) out.push('facture impayée'); return out; }
  const z = isPaidElsewhere(a);
  if (!z && !has(a.netimp) && bulDu(a)) out.push('impôt inconnu');
  // impayé seulement après la fin du mois qui suit le contrat (paie habituelle le mois suivant)
  const due = ymLast(ymAdd(a.per || ymOf(a.start), 1)) < TODAY;
  if (!payeNote(a) && due && !solde) {
    if (!z) out.push('salaire impayé');
    else {
      const carrier = a.bulde && S.acts.find(b => b.id === a.bulde) || S.acts.find(b => b !== a && b.type === 'emploi' && (b.emp||'').trim() === (a.emp||'').trim() && b.per === a.per && !isPaidElsewhere(b));
      if (carrier && !payeNote(carrier)) out.push('salaire impayé');
    }
  }
  if (!z && !a.docs.bulletin && bulDu(a)) out.push('bulletin manquant');
  if (!a.docs.aem && bulDu(a)) out.push('AEM/GUSO manquant(e)');
  return out;
}
const isPlanned = a => a.end ? D(a.end) >= TODAY : (a.start ? D(a.start) >= TODAY : false);
// V22.19 (#2) dépassement et HS défiscalisées = mêmes heures : si une case HS exonérées est remplie, le dépassement n'est pas compté
const depassOf = a => num(a.hsex) > 0 ? 0 : num(a.depass);
