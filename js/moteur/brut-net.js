'use strict'; // 507 · Moteur : jours fériés, nuit, brut (5.1), net et impôt à la source (5.2), alertes (5.5) (voir CARTE.md)
// ---------- jours fériés ----------
function easter(y) { const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),da=((h+l-7*m+114)%31)+1; return D(y+'-'+String(mo).padStart(2,'0')+'-'+String(da).padStart(2,'0')); }
const HOL = {};
const CS_COL = '#3BA776'; // congés spectacles dans les graphiques
function holidays(y) {
  if (HOL[y]) return HOL[y];
  const e = easter(y), h = {};
  for (const md of ['01-01','07-14','08-15','11-01','11-11','12-25']) h[D(y+'-'+md)] = 'fer';
  h[D(y+'-05-01')] = 'mai';
  h[D(y+'-05-08')] = 'ferR'; h[e+1] = 'ferR'; h[e+39] = 'ferR'; h[e+50] = 'ferR';
  return HOL[y] = h;
}
const holidayOf = n => holidays(+DS(n).slice(0,4))[n] || '';
const HOL_LBL = {fer:'Jour férié', mai:'1er mai', ferR:'Férié réduit', dim:'Dimanche'};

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
function joursH(x) { // [[jour, heures]] d'un contrat
  const list = dayList(x), n = list.length; if (!n) return [];
  const {bh} = base(x), hor = hasHoraires(x), H = heuresEst(x);
  return list.map((d, i) => { if (!hor) return [d, H / n]; const di = dayInfo(x, i, bh); return [d, di ? di.raw : bh]; });
}
// jour du contrat → {sem : 5 jours ou plus chez l'employeur cette semaine-là, avant : heures déjà faites chez lui plus tôt dans la semaine, n : jours}
function semainesDe(a, mine = joursH(a)) { // mine : heures du contrat par jour, si déjà connues
  const out = new Map(); if (!mine.length) return out;
  const k = (a.emp || '').trim().toLowerCase(), lo = DS(lundiDe(mine[0][0])), hi = DS(lundiDe(mine[mine.length - 1][0]) + 6);
  const h = new Map(); // jour → heures chez l'employeur (tous ses contrats)
  const ajoute = l => { for (const [d, x] of l) h.set(d, (h.get(d) || 0) + x); };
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
function calcBrut(a) {
  const out = {total:0, lines:[], ok:false};
  if (a.type !== 'emploi' || isAE(a)) return out;
  const list = dayList(a), n = list.length; if (!n) return out;
  const {bh, bs, r, rr} = base(a); if (!bs) return out;
  const e = empOf(a);
  const R = convRules(e.conv, a.start, e.custom) || {};
  out.ok = true;
  const add = (l, v) => { v = r2(v); if (v) out.lines.push({l, v}); };
  const hor = hasHoraires(a);
  const H = heuresEst(a);
  const paliers = (l, w) => l.filter(x => has(x[0]) && num(x[0]) > 0).map(x => ({t: num(x[0]) - 1, p: num(x[1]) / 100, w})).sort((x, y) => x.t - y.t);
  const sM = semOf(a), lvW = sM === 'jour' ? [] : paliers([[R.w1h, R.w1p], [R.w2h, R.w2p], [R.w3h, R.w3p]], true);
  const lv = paliers([[R.t1h, R.t1p], [R.t2h, R.t2p], [R.t3h, R.t3p]], false).concat(lvW); // paliers du jour puis de la semaine
  const SW = lvW.length ? semainesDe(a) : null;
  const enSem = list.map(d => !!SW && !!SW.get(d) && (sM === 'sem' || SW.get(d).sem));
  out.sem = enSem.filter(Boolean).length; // jours comptés à la semaine (affiché dans la fiche)
  // heures du jour : à la journée, au moins la base du jour (salaire journalier) ; à la semaine, les heures faites (salaire à l'heure, cf. bulletin à forfait 35 h)
  const nJ = n - out.sem, hSemSans = nJ && out.sem && H - nJ * bh > 0 ? (H - nJ * bh) / out.sem : 0; // sans horaires : les jours à la journée gardent leur base, le reste va à la semaine
  const dh = list.map((d, i) => { if (hor) { const di = dayInfo(a, i, bh); return di ? (enSem[i] ? di.raw : di.h) : bh; } return hSemSans ? (enSem[i] ? hSemSans : bh) : H / n; });
  const SWh = out.sem ? semainesDe(a, list.map((d, i) => [d, dh[i]])) : null; // heures de la semaine recalculées avec celles retenues ici
  if (nJ) add('Base : ' + nJ + ' × ' + fE(bs, 2), nJ * bs);
  if (out.sem) { // semaine à forfait : heures × taux horaire, au moins le forfait de la semaine (35 h) partagé entre les contrats de l'employeur
    const hS = dh.reduce((t, h, i) => t + (enSem[i] ? h : 0), 0), F0 = (num(R.w1h) || 36) - 1, vu = new Set(); let comp = 0;
    list.forEach((d, i) => { const sw = SWh.get(d); if (!enSem[i] || vu.has(sw.lundi)) return; vu.add(sw.lundi); if (sw.tot > 0 && sw.tot < F0) { const mien = dh.reduce((t, h, j) => t + (enSem[j] && SWh.get(list[j]).lundi === sw.lundi ? h : 0), 0); comp += (F0 - sw.tot) * mien / sw.tot; } });
    out.semBase = {hS, comp, F0}; // lignes ajoutées après le calcul des heures sup. (heures du forfait = heures faites − heures sup.)
  }
  // majorations calculées jour par jour (#181 : sans cumul, chaque jour ne garde que la plus forte)
  const cumA = !(R.cumulA === false || R.cumulA === 'false');
  const days = list.map(() => ({sup: lv.map(() => ({x:0, p:0, plus:0})), supP:0, plain:0, nh:0, nP:0, sp:{}, spP:0}));
  dh.forEach((h, i) => {
    const D = days[i], w = enSem[i], o = w ? SWh.get(list[i]).avant : 0; // à la semaine : heures comptées depuis lundi
    const cuts = [0, h, bh, ...lv.filter(l => l.w === w).map(l => l.t - o)].filter(c => c >= 0 && c <= h).sort((x, y) => x - y);
    for (let k = 0; k < cuts.length - 1; k++) {
      const s0 = cuts[k], s1 = cuts[k+1], len = s1 - s0; if (len <= 0) continue;
      let li = -1; lv.forEach((l, q) => { if (l.w === w && s0 + o >= l.t - 1e-9) li = q; });
      const beyond = w ? li >= 0 : s0 >= bh - 1e-9; // à la semaine (comme sur le bulletin) : forfait jusqu'à 35 h, puis chaque heure sup. payée à son taux majoré
      if (beyond) { if (li >= 0) D.sup[li].plus += len; else D.plain += len; } // heures au-delà de la base : taux horaire (+ majoration de leur tranche)
      if (li >= 0) { D.sup[li].x += len; const tx = w ? r : rr; D.sup[li].p += len * tx * lv[li].p; D.supP += len * tx * lv[li].p; } // à la semaine : taux horaire exact, comme le bulletin
    }
  });
  const nP = num(R.nP) / 100;
  if (nP) list.forEach((d, i) => { let h = 0; if (hor) { const di = dayInfo(a, i, bh); if (di) h = nightMinutes(di.s, di.e, R.nDeb, R.nFin) / 60; } else h = num(a.nuit) / n; days[i].nh = h; days[i].nP = h * r * nP; });
  list.forEach((d, i) => {
    const k = []; if (wd(d) === 0) k.push('dim'); const ho = holidayOf(d); if (ho) k.push(ho);
    const ks = k.filter(x => num(R[x]) > 0); if (!ks.length) return;
    const use = R.cumul === false || R.cumul === 'false' ? [ks.reduce((m, x) => num(R[x]) > num(R[m]) ? x : m)] : ks;
    for (const x of use) { const v = dh[i] * r * num(R[x]) / 100; days[i].sp[x] = v; days[i].spP += v; }
  });
  if (!cumA) for (const D of days) {
    const best = Math.max(D.supP, D.nP, D.spP);
    if (best <= 0) continue;
    const keep = D.supP === best ? 'sup' : D.nP === best ? 'nuit' : 'sp';
    if (keep !== 'sup') { D.sup.forEach(o => { D.plain += o.plus; o.x = 0; o.p = 0; o.plus = 0; }); D.supP = 0; }
    if (keep !== 'nuit') { D.nh = 0; D.nP = 0; }
    if (keep !== 'sp') { D.sp = {}; D.spP = 0; }
  }
  if (out.semBase) { const {hS, comp, F0} = out.semBase, hx = lv.reduce((t, l, q) => t + (l.w ? days.reduce((u, D) => u + D.sup[q].plus, 0) : 0), 0), hb = hS - hx;
    add('Forfait à la semaine : ' + fH(r2(hb)) + ' h × ' + fE(rr, 2), hb * r);
    if (comp > 1e-9) add('Complément au forfait de ' + fH(F0) + ' h (' + fH(r2(comp)) + ' h)', comp * r); }
  // une ligne par tranche d'heures sup. : taux horaire + majoration ; les heures en plus sans tranche gardent leur ligne
  { const pl = days.reduce((t, D) => t + D.plain, 0); if (pl > 1e-9) add('Heures en plus sans majoration (' + fH(r2(pl)) + ' h × ' + fE(rr, 2) + ')', pl * rr); }
  lv.forEach((l, q) => {
    const x = days.reduce((t, D) => t + D.sup[q].x, 0), pl = days.reduce((t, D) => t + D.sup[q].plus, 0), v = days.reduce((t, D) => t + D.sup[q].p, 0);
    if (x > 1e-9) add('Heures sup. ' + (l.w ? 'de la semaine ' : '') + 'à +' + fN(l.p * 100) + ' % (' + fH(r2(x)) + ' h' + (Math.abs(x - pl) < 1e-9 ? ' × ' + fE((l.w ? r : rr) * (1 + l.p), 2) : '') + ')', pl * (l.w ? r : rr) + v);
  });
  { const nh = days.reduce((t, D) => t + D.nh, 0); if (nP && nh > 0) add('Nuit ' + fH(r2(nh)) + ' h (' + R.nDeb + '–' + R.nFin + ', +' + fN(nP * 100) + ' %)', days.reduce((t, D) => t + D.nP, 0)); }
  const sp = {};
  list.forEach((d, i) => { for (const [x, v] of Object.entries(days[i].sp)) { sp[x] = sp[x] || {h:0, v:0}; sp[x].h += dh[i]; sp[x].v += v; } });
  for (const x of ['dim', 'fer', 'mai', 'ferR']) if (sp[x]) add(HOL_LBL[x] + ' (' + fH(r2(sp[x].h)) + ' h, +' + fN(num(R[x])) + ' %)', sp[x].v);
  if (a.voy === 'simple' && num(R.vAS)) add('Prime de voyage aller simple', num(R.vAS));
  if (a.voy === 'ar' && num(R.vAR)) add('Prime de voyage aller-retour', num(R.vAR));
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
  const b = Math.max(0, netimp - (actDur(a) <= 62 ? pAt('abat', a.end || a.start) : 0)); // contrat de 2 mois au plus : abattement daté (moitié du SMIC net imposable)
  const tp = transmisAt(ymOf(a.end || a.start)) ? persoRate(ymOf(a.end || a.start)) : null; // #176 taux transmis ou non, ligne de taux en vigueur
  const prelev = tp != null ? r2(netimp * tp) : r2(b * neutreRate(b, a.end || a.start));
  const eNp = !has(a.netpaye), netpaye = eNp ? r2(netai - prelev) : num(a.netpaye);
  const impot = has(a.netai) && has(a.netpaye) ? r2(num(a.netai) - num(a.netpaye)) : 0;
  return {brut, netai, netimp, prelev, netpaye, est: eNai, estPaye: eNp, impot, netimpSaisi: has(a.netimp)};
}
// #153/#155 impôt d'un contrat dont le bulletin est rempli : prélevé (montant réel, taux = impôt / net imposable) ou non prélevé (montant qui aurait dû l'être, au taux utilisé par l'appli)
function impInfo(a) {
  if (a.type !== 'emploi' || isAE(a) || isPaidElsewhere(a) || !has(a.netai) || !has(a.netpaye)) return null;
  const N = nets(a), ni = N.netimp || 0, imp = r2(num(a.netai) - num(a.netpaye));
  if (imp > .005) return {prel: true, amt: imp, rate: ni ? imp / ni : 0, ni};
  const t = S.taux.length ? persoRate(ymOf(a.end || a.start)) : null; // ton taux personnel s'il est connu, sinon le taux neutre
  if (t) return {prel: false, amt: r2(ni * t), rate: t, ni};
  return {prel: false, amt: r2(N.prelev), rate: ni ? N.prelev / ni : 0, ni};
}
// ligne de taux d'imposition en vigueur à la fin du mois
function tauxAt(ym) {
  if (!/^\d{4}-\d\d$/.test(ym || '')) ym = CURYM; // contrat sans dates (nouvelle fiche) : taux du mois en cours
  const end = DS(ymLast(ym));
  return [...S.taux].filter(x => x.d && x.d <= end).sort((a,b) => a.d < b.d ? -1 : 1).pop() || null;
}
// ton taux personnel du mois ; avant ta première ligne de taux, la plus ancienne connue (meilleure estimation de l'impôt dû)
function persoRate(ym) { const t = tauxAt(ym) || [...S.taux].filter(x => x.d).sort((a, b) => a.d < b.d ? -1 : 1)[0]; return t ? num(t.t) / 100 : 0; }
// #176 le taux de cette ligne est-il transmis aux employeurs et à France Travail ? (sinon : grille du taux neutre)
function transmisAt(ym) { const t = tauxAt(ym); return !!t && t.tr !== 'non'; }

// jours travaillés inconnus, à choisir, tant qu'ils ne sont pas datés :
// - contrat importé de France Travail (identifiant « f… ») : le justificatif ne donne que la période et les heures ; moins de 8 h
//   (ou moins d'un cachet) par jour de la période = forcément pas tous les jours travaillés ;
// - contrat plus court que sa période, sans le détail des jours (CSV).
const ftPeu = (sp, h, c) => sp >= 2 && (c != null ? c < sp : h < 8 * sp);
const joursFlous = a => { if (a.type !== 'emploi' || isAE(a) || !a.start || !a.end) return false; const sp = actDur(a), n = num(a.jours) || sp; return (n < sp || (String(a.id).startsWith('f') && ftPeu(sp, num(a.heures), has(a.cachets) ? num(a.cachets) : null))) && (a.days || []).filter(x => x && x.date).length < n; };
// ---------- alertes (5.5) ----------
function alerts(a) {
  const out = [];
  if (a.type !== 'emploi') return out;
  if (joursFlous(a)) out.push('jours à préciser');
  if (isAE(a)) { if (!has(a.reglement) && ymLast(ymAdd(a.per || ymOf(a.start), 1)) < TODAY) out.push('facture impayée'); return out; }
  const z = isPaidElsewhere(a);
  if (!z && !has(a.netimp)) out.push('impôt inconnu');
  // impayé seulement après la fin du mois qui suit le contrat (paie habituelle le mois suivant)
  const due = ymLast(ymAdd(a.per || ymOf(a.start), 1)) < TODAY;
  if (!has(a.reglement) && due) {
    if (!z) out.push('salaire impayé');
    else {
      const carrier = S.acts.find(b => b !== a && b.type === 'emploi' && (b.emp||'').trim() === (a.emp||'').trim() && b.per === a.per && !isPaidElsewhere(b));
      if (carrier && !has(carrier.reglement)) out.push('salaire impayé');
    }
  }
  if (!z && !a.docs.bulletin) out.push('bulletin manquant');
  if (!a.docs.aem) out.push('AEM/GUSO manquant(e)');
  return out;
}
const isPlanned = a => a.end ? D(a.end) >= TODAY : (a.start ? D(a.start) >= TODAY : false);
// V22.19 (#2) dépassement et HS défiscalisées = mêmes heures : si une case HS exonérées est remplie, le dépassement n'est pas compté
const depassOf = a => num(a.hsex) > 0 ? 0 : num(a.depass);
