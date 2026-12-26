'use strict'; // 507 · Moteur : auto-entrepreneur (URSSAF, CFP, versement libératoire, TVA, ACRE), SMIC daté, heures retenues, plafonds (voir CARTE.md)
// #122 auto-entrepreneur : heures = chiffre d'affaires avant abattement ÷ SMIC horaire brut, arrondi à l'entier supérieur (flyer France Travail « Intermittence du spectacle et auto-entreprise »)
const isAE = a => a.type === 'emploi' && a.cat === 'ae';
const AE_AB = {vente: .71, bic: .5, bnc: .34}, AE_NL = {vente: 'Vente', bic: 'Services (BIC)', bnc: 'BNC'};
// #131 cotisations sociales URSSAF du micro-entrepreneur (service-public F36232, 2026) : modifiables dans Réglages › Calculs
const AE_TK = {vente: 'aeTv', bic: 'aeTb', bnc: 'aeTn'};
// V21 nature de l'activité réglée dans Admin › Taux d'impôt, datée : une facture prend la nature en vigueur à sa date (début de la mission) ;
// un changement « à partir du » ne touche pas les factures d'avant
const aeNatList = () => [...(S.aeNats || [])].filter(x => AE_AB[x.nat]).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
function natAt(d) { const l = aeNatList(); if (!l.length) return 'bnc'; let r = l[0].nat; for (const x of l) if (x.d <= d) r = x.nat; return r; }
const aeNatOf = a => (S.aeNats || []).length ? natAt(a.start || aeDate(a)) : AE_AB[a.aeNat] ? a.aeNat : 'bnc';
// nouvelle facture : nature de l'activité = dernier choix fait (sinon celle de la dernière facture)
function lastAeNat() { if (AE_AB[S.p.aeNatLast]) return S.p.aeNatLast; const l = S.acts.filter(x => isAE(x) && AE_AB[x.aeNat]).sort((x, y) => (x.start || '') < (y.start || '') ? 1 : -1); return l.length ? l[0].aeNat : 'bnc'; }
const aeCotRate = (nat, d) => pAt(AE_TK[nat], d) / 100; // #212 taux daté
// V20 : facture comptée à la date d'encaissement (URSSAF, impôts, actualisation France Travail) ; pas encore payée : fin de la mission
const fPc = v => fN(v, Math.abs(v * 10 - Math.round(v * 10)) < 1e-6 ? 1 : 2);
const aeDate = a => has(a.reglement) ? a.reglement : (a.end || a.start || DS(TODAY));
const aeYm = a => ymOf(aeDate(a));
// contribution à la formation professionnelle (CFP) : commerce 0,1 %, profession libérale 0,2 %, artisan 0,3 %
const AE_FK = {vente: 'aeFv', bic: 'aeFb', bnc: 'aeFn'}, aeArt = nat => S.p.aeArt === '1' && nat !== 'bnc', cfpRate = (nat, d) => pAt(aeArt(nat) ? 'aeFa' : AE_FK[nat], d) / 100; // minima.json ; V24.6 aeArt : activité artisanale (0,3 %), vente ou services
// versement libératoire de l'impôt : 1 % vente, 1,7 % services BIC, 2,2 % BNC ; option choisie par année (Réglages)
const AE_VK = {vente: 'aeVv', bic: 'aeVb', bnc: 'aeVn'}, vlRate = (nat, d) => pAt(AE_VK[nat], d) / 100; // minima.json
// TVA : franchise en base jusqu'aux seuils (services 37 500 €, tolérance 41 250 € ; vente 85 000 €, tolérance 93 500 €) ; l'appli suit seulement la jauge
const tvaSeuils = y => { const d = y + '-01-01'; return {serv: [pAt('tvaS', d), pAt('tvaST', d)], vente: [pAt('tvaV', d), pAt('tvaVT', d)]}; }; // minima.json
const aeEmis = a => a.end || a.start || '';
// chiffre d'affaires de l'année (hors taxe, encaissé) par rapport aux seuils ; over = facture qui fait dépasser la tolérance
function tvaState(y) {
  y = String(y); const L = S.acts.filter(a => isAE(a) && a.start && num(a.brut) > 0 && payYear(a) === y).sort((a, b) => aeDate(a) < aeDate(b) ? -1 : aeDate(a) > aeDate(b) ? 1 : 0), out = {};
  const TVA_S = tvaSeuils(y), hasV = L.some(a => aeNatOf(a) === 'vente'), hasS = L.some(a => aeNatOf(a) !== 'vente');
  for (const k of ['serv', 'vente']) {
    if (k === 'serv' ? !hasS : !hasV) continue;
    let ca = 0, over = '';
    for (const a of L) { if (k === 'serv' && aeNatOf(a) === 'vente') continue; ca += num(a.brut); if (!over && ca > TVA_S[k][1]) over = aeEmis(a); }
    out[k] = {ca: r2(ca), s: TVA_S[k][0], t: TVA_S[k][1], over};
  }
  return out;
}
// périodes d'option {d: première année, f: dernière année ('' = en cours)} ; réglées dans Admin › Taux d'impôt
function vlPer() {
  if (Array.isArray(S.p.aeVLp)) return S.p.aeVLp;
  const ys = Object.keys(S.p.aeVL || {}).map(Number).sort((a, b) => a - b), out = []; /* ancienne option par année (V20.0) */
  for (const y of ys) { const l = out[out.length - 1]; if (l && +l.f === y - 1) l.f = String(y); else out.push({d: String(y), f: String(y)}); }
  return out;
}
const vlOn = d => { const y = +String(d).slice(0, 4); return vlPer().some(p => y >= +p.d && (!has(p.f) || y <= +p.f)); };
// les périodes restent dans l'ordre et sans chevauchement
function vlSave(P) {
  P = P.filter(p => has(p.d)).map(p => ({d: String(p.d), f: has(p.f) && +p.f >= +p.d ? String(p.f) : ''})).sort((a, b) => a.d - b.d);
  const out = []; for (const p of P) { const l = out[out.length - 1]; if (l && (!has(l.f) || +p.d <= +l.f)) continue; out.push(p); }
  S.p.aeVLp = out; delete S.p.aeVL; changed();
}
// V21 bloc Auto-entreprise d'Admin › Taux d'impôt : nature datée, versement libératoire, taux, franchise de TVA
const AE_NOPT = [['vente', 'vente (abattement 71 %)'], ['bic', 'services BIC (abattement 50 %)'], ['bnc', 'BNC (abattement 34 %)']];
function aeNatForm(id, nat) {
  if (!(S.aeNats || []).length) S.aeNats = [{id: newId('an'), d: '2000-01-01', nat: lastAeNat()}];
  const cur = id ? S.aeNats.find(x => x.id === id) : null, today = DS(TODAY);
  if (!cur && nat === natAt(today)) return;
  const first = cur && cur.d < '2001', value = cur ? {nat: cur.nat, d: first ? '' : cur.d} : {nat, d: today};
  openForm({title: cur ? 'Nature de l\'activité' : 'Changer la nature', value,
    fields: first ? [{k: 'nat', l: 'Nature de l\'activité', t: 'select', o: AE_NOPT}] : [{k: 'nat', l: 'Nature de l\'activité', t: 'select', o: AE_NOPT}, {k: 'd', l: 'À partir du', t: 'date'}],
    hint: first ? 'Nature de tes premières factures, jusqu\'au premier changement.' : 'Les factures dont la mission commence à cette date ou après prennent cette nature. Celles d\'avant gardent la leur.',
    onSave: v => {
      if (!first && !/^\d{4}-\d\d-\d\d$/.test(v.d || '')) { toast('Indique une date'); return false; }
      if (cur) { cur.nat = v.nat; if (!first) cur.d = v.d; }
      else { const same = S.aeNats.find(x => x.d === v.d); if (same) same.nat = v.nat; else S.aeNats.push({id: newId('an'), d: v.d, nat: v.nat}); }
      S.p.aeNatLast = natAt(today); CACHE = CAPC = null;
    },
    onDelete: cur && !first ? () => retire(() => S.aeNats, cur) : null});
}
function aeAdminH() {
  const y = +CURYM.slice(0, 4), today = DS(TODAY), nat = natAt(today), L = aeNatList();
  let o = '<div class="card"><h3>Auto-entreprise</h3><div class="lbl" style="margin:0 0 6px">Nature de l\'activité</div>' + segH('aeNatSet', [['vente', 'vente 71 %'], ['bic', 'service 50 %'], ['bnc', 'BNC 34 %']], nat, 'data-a="aeNatSet"');
  if (L.length > 1) o += '<div class="bl" style="margin-top:8px">' + L.slice().reverse().map((x, i) => '<button class="kv natl" data-a="aeNatEdit" data-id="' + esc(x.id) + '"><span>' + (x.d < '2001' ? 'au départ' : 'à partir du ' + fD(x.d)) + '</span><b>' + AE_NL[x.nat] + ' ›</b></button>').join('') + '</div>';
  if (nat !== 'bnc') o += '<button class="swl" style="margin-top:6px;text-align:left" data-a="pset" data-k="aeArt" data-v="' + (aeArt(nat) ? '' : '1') + '" role="switch" aria-checked="' + aeArt(nat) + '"><span class="sw' + (aeArt(nat) ? ' on' : '') + '"><i></i></span>Activité artisanale (maquillage, coiffure, couture, décor…)</button>'; // V24.6 formation professionnelle à 0,3 %
  o += '<div class="sub" style="margin-top:6px">Un changement de nature s\'applique à partir de la date choisie : tes factures d\'avant gardent leur nature.</div><hr class="sep">';
  o += vlSecH(vlPer()) + '<div class="bl" style="margin-top:10px"><div class="kv"><span>Cotisations URSSAF</span><b>' + fPc(aeCotRate(nat, today) * 100) + ' %</b></div><div class="kv"><span>Formation professionnelle</span><b>' + fPc(cfpRate(nat, today) * 100) + ' %</b></div><div class="kv"><span>Abattement fiscal</span><b>' + Math.round(AE_AB[nat] * 100) + ' %</b></div></div>';
  const T = tvaState(y);
  if (Object.keys(T).length) o += '<hr class="sep">';
  // jauge de la franchise de TVA
  for (const [k, g] of Object.entries(T)) {
    const pc = g.ca / g.s, col = g.ca > g.s ? 'var(--c-fac2)' : 'var(--c-fac)'; // V22.18 (#30) jauge couleur framboise, celle des factures (plus foncée au-delà du seuil)
    o += '<div class="lbl" style="margin:0 0 4px">Chiffre d\'affaires ' + y + (k === 'serv' && T.vente ? ', services' : k === 'vente' && T.serv ? ', total' : '') + '</div><div class="row" style="align-items:baseline;gap:8px"><b class="n" style="font-size:18px">' + fE(g.ca) + '</b><span class="sub">sur ' + fE(g.s) + ' (franchise de TVA)</span></div><div class="prog" style="margin:6px 0 6px"><b style="width:' + Math.min(100, pc * 100).toFixed(1) + '%;background:' + col + '"></b></div>';
    // V22.28 (#30bis) somme restante avant le seuil, ou montant du dépassement
    const reste = g.ca > g.s ? 'Dépassement : <b>' + fE(r2(g.ca - g.s)) + '</b> au-delà du seuil' + (g.ca > g.t ? ', dont <b>' + fE(r2(g.ca - g.t)) + '</b> au-delà de la tolérance' : '') + '. '
      : 'Il te reste <b>' + fE(r2(g.s - g.ca)) + '</b> avant le seuil. ';
    const msg = reste + (g.over ? '<b style="color:var(--red)">Seuil de tolérance (' + fE(g.t) + ') dépassé</b> : tu dois facturer la TVA dès ta facture du ' + fD(g.over) + '.'
      : g.ca > g.s ? '<b style="color:var(--red)">Seuil dépassé</b> : tu factureras la TVA à partir du 1er janvier ' + (y + 1) + ', et tout de suite si tu dépasses ' + fE(g.t) + ' cette année.'
      : pc >= .8 ? '<b style="color:var(--amb-t)">Proche du seuil</b> : au-delà de ' + fE(g.s) + ', tu factureras la TVA l\'année suivante ; au-delà de ' + fE(g.t) + ', tout de suite.'
      : 'Tu es en franchise de TVA : pas de TVA sur tes factures, avec la mention « TVA non applicable, art. 293 B du CGI ».');
    o += '<div class="sub" style="margin-bottom:10px">' + msg + (g.ca > g.s ? ' L\'appli ne calcule pas la TVA de tes factures.' : '') + '</div>';
  }
  return o + '</div>';
}
const pcList = (K, d) => fPc(pAt(K.vente, d)) + '&nbsp;% vente, ' + fPc(pAt(K.bic, d)) + '&nbsp;% services BIC, ' + fPc(pAt(K.bnc, d)) + '&nbsp;% BNC';
const vlTxt = () => pcList(AE_VK);
function vlSecH(P) {
  const y0 = +CURYM.slice(0, 4), aeY = S.acts.filter(isAE).map(a => +aeDate(a).slice(0, 4)).filter(Boolean), lo = Math.min(y0, ...aeY, ...P.map(p => +p.d)), hi = y0 + 1, on = P.length > 0;
  const opt = (a, b, v) => { let x = ''; for (let y = a; y <= b; y++) x += '<option value="' + y + '"' + (String(v) === String(y) ? ' selected' : '') + '>' + y + '</option>'; return x; };
  let o = '';
  o += '<button class="swl" data-a="vlTog" role="switch" aria-checked="' + on + '"><span class="sw' + (on ? ' on' : '') + '"><i></i></span>J\'ai choisi le versement libératoire</button>';
  P.forEach((p, i) => {
    const a = i ? +P[i - 1].f + 1 : lo;
    o += '<div class="g2" style="margin-top:10px"><div class="fld"><label>Depuis le 1er janvier</label><select class="inp" data-a2="vlD" data-i="' + i + '" aria-label="Depuis le 1er janvier">' + opt(Math.min(a, +p.d), hi, p.d) + '</select></div><div class="fld"><label>Jusqu\'au 31 décembre</label><select class="inp" data-a2="vlF" data-i="' + i + '" aria-label="Jusqu\'au 31 décembre"><option value=""' + (has(p.f) ? '' : ' selected') + '>en cours</option>' + opt(+p.d, hi, p.f) + '</select></div></div>';
    if (i) o += '<a class="lnk" style="font-size:13px" data-a="vlDel" data-i="' + i + '">Supprimer cette période</a>';
  });
  const last = P[P.length - 1];
  if (on && has(last.f) && +last.f < hi) o += '<a class="lnk" style="font-size:13px;display:block;margin-top:8px" data-a="vlAdd">+ Ajouter une période</a>';
  o += '<div class="sub" style="margin-top:8px">' + (on ? 'Pour les factures payées pendant cette période, l\'impôt (' + vlTxt() + ') est payé avec tes cotisations URSSAF : il est retiré de tes factures nettes après impôt et elles sortent du reste à payer.' : 'Impôt payé avec tes cotisations (' + vlTxt() + '). Option à demander à l\'URSSAF avant le 30 septembre pour l\'année suivante : pour ' + (y0 + 1) + ', ton revenu fiscal de référence ' + (y0 - 1) + ' ne doit pas dépasser ' + fE(pAt('vlRfr', (y0 + 1) + '-01-01')) + ' par part. Elle se renouvelle toute seule chaque année.') + '</div>';
  return o;
}
// ACRE : réduction des cotisations sociales jusqu'à la fin du 3e trimestre civil qui suit la création ; 50 % (création avant le 1/7/2026), 25 % ensuite
function acreEnd() { const c = S.p.aeCrea; if (!/^\d{4}-\d\d-\d\d$/.test(c || '')) return ''; const y = +c.slice(0, 4), q = Math.floor((+c.slice(5, 7) - 1) / 3) + 3, yy = y + Math.floor(q / 4), m = (q % 4) * 3 + 3; return DS(ymLast(yy + '-' + String(m).padStart(2, '0'))); }
const acreRed = () => pAt('acre', S.p.aeCrea || DS(TODAY)) / 100; // minima.json, selon la date de création
const acreTxt = () => { const L = paramList('acre').filter(e => e.d > '2001'), l = L[L.length - 1], pv = L[L.length - 2]; return l ? fN(l.v) + '&nbsp;% pour une création depuis le ' + fD(l.d) + (pv ? ', ' + fN(pv.v) + '&nbsp;% avant' : '') : fN(pAt('acre')) + '&nbsp;%'; };
const acreF = d => S.p.aeAcre === '1' && acreEnd() && d >= S.p.aeCrea && d <= acreEnd() ? 1 - acreRed() : 1;
// #128 SMIC horaire brut daté (service-public A17008) ; une valeur saisie dans Réglages s'ajoute à partir de sa date
// #128 / #212 SMIC horaire brut daté (minima.json + valeurs saisies dans Réglages)
const smicAt = d => pAt('smic', d);
const aeHeures = a => num(a.brut) > 0 ? Math.ceil(num(a.brut) / smicAt(aeDate(a))) : 0;
// heures estimées (saisies sur le contrat ou calculées) / #201 heures du bulletin : prioritaires pour tous les calculs
const heuresEst = a => isAE(a) ? aeHeures(a) : has(a.heures) ? num(a.heures) : (a.type === 'emploi' ? autoHeures(a) : 0);
const hasHb = a => a.type === 'emploi' && !isAE(a) && has(a.heuresb); // contrat payé avec un autre : sa part des heures du bulletin
// V24.15 au cachet, les heures du bulletin ne s'ajoutent pas aux 12 h de chaque cachet : seul ce qui dépasse compte, ou les heures en plus saisies à la main
const heuresBul = a => a.cat !== 'artiste' || a.cach !== 'oui' ? num(a.heuresb) : a.hAuto === false && has(a.heures) ? num(a.heures) : Math.max(0, r2(num(a.heuresb) - 12 * num(a.cachets)));
const heuresOf = a => hasHb(a) ? heuresBul(a) : heuresEst(a);
const CAT_ZERO = ['rg', 'ae'];
// #206 plafonds des heures retenues pour les 507 h (annexes 8 et 10) : 10 h par jour, 48 h par semaine, 208 h par mois civil,
// majorés de 20 % (12 h, 58 h, 250 h) quand il y a plusieurs employeurs sur la période ; artistes : 28 cachets par mois au plus.
// Les plafonds se cumulent : jour, puis semaine, puis mois. Ils ne s'appliquent qu'aux heures retenues pour l'ouverture des droits.
// Seules les heures au-delà de chaque plafond sont écartées, et ce sont toujours les dernières (ordre chronologique, puis heure de début).
const CAPS = {d: [10, 12], w: [48, 58], m: [208, 250]}, CACHETS_MAX = 28;
let CAPC = null;
function capHoursMap(acts) {
  const list = acts.filter(a => a.type === 'emploi' && !CAT_ZERO.includes(a.cat) && a.start);
  const cells = []; // {a, d, h, emp, t (début en minutes), o (ordre)}
  const cach = []; // {a, ym, v, d (1er jour du mois dans le contrat), o}
  list.forEach((a, o) => {
    const days = dayList(a); if (!days.length) return;
    const H = heuresOf(a), emp = (a.emp || '').trim().toLowerCase() || a.id, {bh} = base(a), hor = hasHoraires(a);
    partsJour(a).forEach(({d, p}, i) => { const di = hor ? dayInfo(a, i, bh) : null; cells.push({a, d, h: H * p, emp, t: di ? di.s : 0, o, cut: {}}); });
    const c = num(a.cachets); if (c > 0) { const m = {}; for (const d of days) { const ym = ymOf(DS(d)); if (!m[ym]) m[ym] = {v: 0, d}; m[ym].v += c / days.length; } for (const [ym, x] of Object.entries(m)) cach.push({a, ym, v: x.v, d: x.d, o}); }
  });
  cells.sort((x, y) => x.d - y.d || x.t - y.t || x.o - y.o); // ordre chronologique : les dernières heures sont écartées en premier
  const before = new Map(); for (const c of cells) before.set(c.a, (before.get(c.a) || 0) + c.h);
  const capBy = (keyFn, lim, ty) => {
    const G = new Map();
    for (const c of cells) { const k = keyFn(c.d); let g = G.get(k); if (!g) G.set(k, g = {t: 0, e: new Set(), c: []}); g.t += c.h; g.e.add(c.emp); g.c.push(c); }
    for (const g of G.values()) {
      const L = lim[g.e.size > 1 ? 1 : 0]; if (g.t <= L + 1e-9) continue;
      let acc = 0;
      for (const c of g.c) { const keep = Math.max(0, Math.min(c.h, L - acc)), cut = c.h - keep; if (cut > 1e-9) c.cut[ty] = {h: (c.cut[ty] ? c.cut[ty].h : 0) + cut, L}; c.h = keep; acc += keep; }
    }
  };
  capBy(d => d, CAPS.d, 'd');
  capBy(d => d - ((wd(d) + 6) % 7), CAPS.w, 'w'); // semaine du lundi au dimanche
  capBy(d => ymOf(DS(d)), CAPS.m, 'm');
  const out = new Map(), cut = new Map();
  for (const c of cells) {
    out.set(c.a, (out.get(c.a) || 0) + c.h);
    for (const [ty, x] of Object.entries(c.cut)) { const u = cut.get(c.a) || {}; u[ty] = {h: (u[ty] ? u[ty].h : 0) + x.h, L: x.L}; cut.set(c.a, u); }
  }
  // cachets : 28 au plus par mois civil, tous contrats confondus ; les derniers contrats du mois sont écartés
  cach.sort((x, y) => x.d - y.d || x.o - y.o);
  const cm = {}, cachOut = new Map();
  for (const x of cach) {
    const keep = Math.max(0, Math.min(x.v, CACHETS_MAX - (cm[x.ym] || 0))); cm[x.ym] = (cm[x.ym] || 0) + keep;
    cachOut.set(x.a, (cachOut.get(x.a) || 0) + keep);
    if (x.v - keep > 1e-9) { const u = cut.get(x.a) || {}; u.c = {h: (u.c ? u.c.h : 0) + x.v - keep, L: CACHETS_MAX}; cut.set(x.a, u); }
  }
  return {h: out, c: cachOut, before, cut};
}
function capOf(a) {
  if (!CAPC || CAPC.src !== S.acts || CAPC.n !== S.acts.length) { CAPC = capHoursMap(S.acts); CAPC.src = S.acts; CAPC.n = S.acts.length; }
  if (CAPC.h.has(a) || CAPC.c.has(a)) return CAPC;
  if (S.acts.includes(a)) return CAPC;
  return capHoursMap(S.acts.filter(b => b.id !== a.id).concat([a])); // brouillon de la fiche
}
// heures retenues pour les 507 h (annexes 8/10 seulement, plafonnées) / heures du mois pour le cumul avec l'ARE (toutes activités)
function heuresRet(a) {
  if (CAT_ZERO.includes(a.cat)) return 0;
  if (a.type !== 'emploi' || !a.start || !dayList(a).length) return heuresOf(a) + 12 * num(a.cachets);
  const C = capOf(a);
  return (C.h.has(a) ? C.h.get(a) : heuresOf(a)) + 12 * (C.c.has(a) ? C.c.get(a) : num(a.cachets));
}
const heuresRetBrut = a => CAT_ZERO.includes(a.cat) ? 0 : heuresOf(a) + 12 * num(a.cachets);
const heuresCumul = a => heuresOf(a) + (CAT_ZERO.includes(a.cat) ? 0 : 12 * num(a.cachets));
