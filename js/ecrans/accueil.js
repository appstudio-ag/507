'use strict'; // 507 · Écran Accueil : carrousel, bandeau des mois, tuiles virements, heures, projection, carte AJ (voir CARTE.md)
// ===================================================================
// ACCUEIL
// ===================================================================
PAGES.home = function () {
  const {sim, ms, info} = calc();
  const ym = U.homeYm || CURYM;
  const m = ms[ym] || {}, sm = sim[ym] || {};
  const sal = (m.net || 0) + (m.autre || 0), are = (sm.areReal ? sm.areRecv : (sm.areEstNet ?? sm.are)) || 0, tot = sal + are;
  const nd = ymDays(ym), ind = sm.jours || 0;
  const h = m.heures || 0;
  let avg = 0; for (let k = 1; k <= 12; k++) avg += (ms[ymAdd(ym, -k)] || {}).heures || 0; avg /= 12;
  const dv = avg ? h / avg - 1 : 0, scale = Math.max(h, avg) * 1.12 || 1;
  const pren = (S.p.prenom || '').trim();
  let o = '<div class="hello"><div class="logo" aria-label="507"><b>507</b><i></i></div><div class="sp"><div class="sub" style="font-size:13px">' + longDate(TODAY) + '</div><div style="font:700 19px var(--txt)">Bonjour' + (pren ? ' ' + esc(pren) : '') + '</div></div>' + pageInfo('home') + '<button class="ib" data-a="settings" aria-label="Réglages">' + I.sliders + '</button></div>';
  // #136 bannière « Installer 507 » (téléphone, appli pas encore installée)
  if (TEST) o += '<div class="testb"><span class="tg">TEST</span><span class="sp"><b>Mode test</b> · tes saisies s\'effacent en quittant.</span><button data-a="testQuit">Quitter</button></div>';
  if (offMode()) o += '<div class="offb"><span class="ic-w">⚠</span><div class="sp"><b>Mode hors ligne</b><span>Tes données ne sont enregistrées que sur cet appareil. Si tu le perds, changes de téléphone ou vides le navigateur, elles seront perdues.</span></div><button class="go" data-a="login">Se connecter</button></div>'; // #209
  if (instBanner()) o += '<div class="instb"><div class="sp"><b>Installe 507</b><span>sur ton écran d\'accueil</span></div><button class="go" data-a="instHow">Comment ?</button><button class="x" data-a="instHide" aria-label="Masquer">×</button></div>';
  // carte du mois
  o += '<div class="card dark mc" id="mc" style="position:relative">' + monthHdr('home', ym, true);
  o += '<div class="cols" data-anim><div><div class="k">Revenu net payé</div><div class="v n">' + fE(tot) + '</div><div class="mb">' + (tot ? '<b style="width:' + (sal / tot * 100) + '%;background:#A9B8EE"></b><b style="left:' + (sal / tot * 100) + '%;width:' + (are / tot * 100) + '%;background:var(--vio)"></b>' : '') + '</div><div class="d">salaire ' + fE(sal) + '<br>allocation ' + fE(are) + '</div></div>';
  o += '<div><div class="k">Jours</div><div class="v n">' + nd + ' j</div><div class="mb hatch"><b style="width:' + (ind / nd * 100) + '%;background:var(--vio)"></b></div><div class="d">' + ind + ' indemnisé' + (ind > 1 ? 's' : '') + '<br>' + (nd - ind) + ' sans ARE</div></div>';
  o += '<div><div class="k">Heures</div><div class="v n">' + fN(h) + ' h</div><div class="mb" style="overflow:visible"><b style="width:' + (h / scale * 100) + '%;background:var(--tq)"></b>' + (avg ? '<i class="mk" style="left:' + (avg / scale * 100) + '%"></i>' : '') + '</div><div class="d">' + (avg ? '<b style="color:#fff">' + (dv >= 0 ? '+' : '−') + fN(Math.abs(dv) * 100) + ' %</b> vs<br>moy. ' + fN(avg) + ' h' : 'pas de<br>moyenne') + '</div></div></div>';
  o += '<a class="lnk" style="color:#A9B8EE;margin-top:10px" data-a="go" data-p="revenus">Voir les revenus ›</a><div class="pbelt">' + beltH('home', true) + '</div>' + (U.mpick === 'home' ? pickerH(ym) : '') + '</div>';
  if (!S.acts.length) o += '<div class="card"><h3>Bienvenue dans 507</h3><div class="sub" style="margin-bottom:12px">Ajoute ton premier contrat avec le bouton +, ou découvre l\'appli avec des données d\'exemple (effaçables dans les Réglages).</div><div class="g2"><button class="btn s p" data-a="new">+ Un contrat</button><button class="btn s" data-a="demoHome">Données d\'exemple</button></div></div>';
  o += carouselH(info);
  o += paysH();
  o += hours12H(info);
  o += '<div class="card"><h3><span>Tes droits dans le temps' + infoBtn('frise') + '</span></h3>' + friseH(info) + '</div>';
  o += ajCardH(info);
  return o;
};

// ordre des diapos : actualisation, statut, impôts ; pendant la période des impôts, la diapo impôts passe 1re (2e si l'actualisation est ouverte)
function taxInfo() {
  const y = +CURYM.slice(0,4), m = +CURYM.slice(5,7);
  const yr = m <= 6 ? y - 1 : y, ny = yr + 1;
  const lo = D(ny + '-04-10'), hi = D(ny + '-06-05');
  return {yr, ny, lo, hi, on: TODAY >= lo && TODAY <= hi};
}
function carOrder0() { const tx = taxInfo(); if (!tx.on) return ['decl', 'statut', 'tax']; return declOpen() ? ['decl', 'tax', 'statut'] : ['tax', 'decl', 'statut']; }
// V22.18 (#10, #21) diapo « contrat du jour » (et rappel des horaires d'hier, si activé dans Réglages) : en premier quand elle existe
function jourActs(d) { return S.acts.filter(a => a.type === 'emploi' && a.start && !isAE(a) && dayList(a).includes(d)); }
function veilleManque() { if (S.p.rappelVeille !== 'oui') return []; const d = TODAY - 1; return jourActs(d).filter(a => !dayInfo(a, dayList(a).indexOf(d), 0)); }
function carOrder() { const o = carOrder0(); return jourActs(TODAY).length || veilleManque().length ? ['jour', ...o] : o; }
function carouselDefault() { const o = carOrder(), j = o[0] === 'jour' ? 1 : 0; if (j && (jourActs(TODAY).length || veilleManque().length)) { const m = declMonth(); if (!(o[1] === 'decl' && declOpen() && !S.actu[m])) return 0; } if (o[j] !== 'decl') return j; const m = declMonth(); return declOpen() && !S.actu[m] ? j : j + 1; }
function jourH() {
  const T = jourActs(TODAY), V = veilleManque();
  let o = '<div class="ct"><span>' + (T.length ? 'Contrat du jour' : 'Horaires d\'hier') + '</span><span class="sub" style="font-weight:400">' + capF(longDate(T.length ? TODAY : TODAY - 1)) + '</span></div>';
  for (const a of T) {
    const i = dayList(a).indexOf(TODAY), di = dayInfo(a, i, base(a).bh), x = a.days[i] || {}, hd = x.hdeb || a.hdeb, hf = x.hfin || a.hfin;
    o += '<div class="jct"><div class="vb"></div><div style="min-width:0;flex:1"><b>' + esc(a.emp || 'Employeur ?') + (has(a.prod) ? '<span class="sub" style="font-weight:400"> · ' + esc(a.prod) + '</span>' : '') + '</b><div class="sub">' + (di ? 'Horaires : ' + esc(hd) + ' → ' + esc(hf) + ' · ' + fH(r2(di.h)) + ' h' : 'Horaires du jour pas encore saisis') + '</div></div></div>';
    o += '<button class="btn ' + (di ? 'o' : 'p') + ' w" data-a="jourHor" data-id="' + a.id + '" data-d="' + TODAY + '">' + CLOCK_I + (di ? 'Modifier mes horaires du jour' : 'Saisir mes horaires du jour') + '</button>';
    o += '<div style="text-align:center"><a class="lnk" style="display:inline-block;margin-top:8px" data-a="jourAg" data-id="' + a.id + '">Voir le contrat dans l\'Agenda ›</a></div>';
  }
  if (V.length) o += '<div class="txdue" style="margin-top:' + (T.length ? 12 : 0) + 'px;display:block"><b>Horaires d\'hier à saisir</b>' + V.map(a => '<div class="row" style="margin-top:6px"><span class="sp">' + esc(a.emp || 'Employeur ?') + '</span><a class="lnk" data-a="jourHor" data-id="' + a.id + '" data-d="' + (TODAY - 1) + '">Saisir ›</a></div>').join('') + '</div>';
  return o;
}
const curCar = () => U.car == null ? carouselDefault() : U.car;
function carouselH(info) {
  const idx = curCar();
  // diapo déclaration
  const open = declOpen(); const dm = open ? declMonth() : CURYM;
  const w = declWindow(dm), done = S.actu[dm];
  const left = w.hi - TODAY, pillS = 'flex:none;white-space:nowrap;font:600 12px var(--txt);padding:4px 10px;border-radius:999px;';
  let d1 = '<div class="ct" style="align-items:center"><span style="white-space:nowrap">Actualisation' + infoBtn('decl') + '</span>';
  if (done) d1 += '<span style="' + pillS + 'background:var(--ok-l);color:var(--ok)">faite ✓</span>';
  else if (open) d1 += '<span style="' + pillS + 'background:var(--amb-l);color:var(--amb-t)">' + (left <= 0 ? 'dernier jour' : 'encore ' + left + ' j') + '</span>';
  else d1 += '<span style="' + pillS + 'background:var(--gray-l);color:var(--t2)">dans ' + (w.lo - TODAY) + ' j</span>';
  d1 += '</div><div class="sub" style="margin:-2px 0 10px">' + monthCap(dm) + ' · ' + (done ? 'actualisé le ' + fDM(done) : open ? 'avant le ' + fDM(DS(w.hi)) : 's\'ouvre le ' + fDM(DS(w.lo))) + '</div>';
  const f = Math.max(0, Math.min(1, (TODAY - w.lo + 1) / (w.hi - w.lo + 1)));
  d1 += '<div class="prog"><b style="width:' + (done ? 100 : f * 100) + '%;background:' + (done ? 'var(--ok)' : 'var(--amb)') + '"></b></div>';
  d1 += '<div class="row" style="margin:5px 0 14px;font-size:12px;color:var(--t3);white-space:nowrap"><span>' + fDM(DS(w.lo)) + '</span><span class="sp"></span><span>' + fDM(DS(w.hi)) + '</span></div>';
  d1 += done ? (open ? '<button class="btn o w" data-a="declare" data-m="' + dm + '">Revoir ma déclaration</button>' : '') : '<button class="btn p w" data-a="declare" data-m="' + dm + '">Déclarer ' + monthName(dm) + '</button>';
  // diapo statut 507 h
  const N = info.next, ex = N ? N.ex : {done:0, plan:0, total:0, F: TODAY};
  const tot = ex.total, sc = Math.max(507, tot) || 507;
  // V21 : même graphique que la carte « Heures retenues » d'Admin › France Travail, et un lien vers elle
  let d2 = '<div class="ct"><span>Statut · 507 heures' + infoBtn('statut') + '</span>' + hPill(ex) + '</div>';
  d2 += N ? hoursBodyH(ex) : '<div><span class="n hbig">0 h</span> <span class="sub">sur 507 h nécessaires</span></div>' + hBarH(ex);
  d2 += '<a class="lnk" style="display:inline-block;margin-top:10px" data-a="ftGo">Voir mes droits France Travail ›</a>';
  // diapo impôts
  const tx = taxInfo(), yr = String(tx.yr), TT = taxTotals(yr), ni = TT.sal, are = TT.are, solde = TT.solde;
  const pS = 'flex:none;white-space:nowrap;font:600 12px var(--txt);padding:4px 10px;border-radius:999px;';
  let d3 = '<div class="ct" style="align-items:center"><span style="white-space:nowrap">Impôts' + infoBtn('tax') + '</span>' + (tx.on ? '<span style="' + pS + 'background:var(--amb-l);color:var(--amb-t)">à déclarer</span>' : '') + '</div>';
  d3 += '<div class="sub" style="margin:-2px 0 12px">Revenus ' + yr + '</div>';
  // #158 résumé du mois : impôt prélevé / non prélevé (bulletins saisis, mois du contrat), mois au choix
  { const tm = U.taxYm || ymAdd(CURYM, -1), M = impData(+tm.slice(0, 4), calc().sim)[tm] || {};
    let P = 0, N = 0, miss = 0; for (const L of Object.values(M)) for (const r of L) { if (r.miss) miss++; else { P += r.pr; N += r.np; } }
    const yy = tm.slice(0, 4), MY = impData(+yy, calc().sim); let YP = 0, YN = 0; for (const [k, m] of Object.entries(MY)) if (k <= tm) for (const L of Object.values(m)) for (const r of L) if (!r.miss) { YP += r.pr; YN += r.np; }
    d3 = d3.replace('<div class="sub" style="margin:-2px 0 12px">Revenus ' + yr + '</div>', '');
    d3 = d3.replace('</div>', '<span data-a="mpick" data-w="tax" role="button" aria-label="Choisir le mois" style="' + pS + 'background:var(--acc-l);color:var(--acc-h);cursor:pointer;margin-left:auto">' + mShort(tm) + ' ' + yy + ' ▾</span></div>');
    if (U.mpick === 'tax') d3 += pickerH(tm).replace('class="mp"', 'class="mp" style="top:44px;left:0;right:0"'); // #196·3 bulle au-dessus, sans rien décaler
    d3 += '<div class="ig2"><div class="kf" style="padding:10px;min-width:0"><b class="n" style="font-size:20px;white-space:nowrap;color:var(--ok)">' + fE(P, 2) + '</b><span>prélevé</span></div><div class="kf" style="padding:10px;min-width:0"><b class="n" style="font-size:20px;white-space:nowrap;color:' + (N ? 'var(--red)' : 'var(--ink)') + '">' + fE(N, 2) + '</b><span>non prélevé</span></div></div>';
    if (miss) d3 += '<div class="impal">' + '<b>' + plural(miss, 'bulletin pas encore saisi', 'bulletins pas encore saisis') + '</b> : ' + (miss > 1 ? 'saisis-les' : 'saisis-le') + ' pour connaître l\'impôt exact.</div>';
    d3 += '<div class="small" style="margin:10px 2px 12px;color:var(--t2)">Depuis janvier : <b style="color:var(--ok)">' + fE(YP, 2) + '</b> prélevés · <b style="color:' + (YN ? 'var(--red)' : 'var(--ink)') + '">' + fE(YN, 2) + '</b> non prélevés</div>';
    if (tauxDue()) d3 += '<div class="txdue"><b>Nouveau taux à saisir</b><a class="lnk" data-a="taxSet" data-add="1">Saisir ›</a></div>';
    d3 += '<button class="btn p w" data-a="impGo">Voir le détail des impôts</button><div style="text-align:center"><a class="lnk" style="display:inline-block;margin-top:8px" data-a="taxSet">Paramétrer mon impôt ›</a></div>';
    if (tx.on) d3 += '<a class="lnk" style="display:block;text-align:center;margin-top:10px;font-size:14px" data-a="taxPrep" data-y="' + yr + '">Préparer ma déclaration ' + yr + ' ›</a>';
  }
  d3 = '<div style="position:relative">' + d3 + '</div>';
  const order = carOrder(), SL = {decl: d1, statut: d2, tax: d3, jour: order[0] === 'jour' ? jourH() : ''};
  const dot = i => '<button data-a="car" data-i="' + i + '" class="' + (idx === i ? 'on' : '') + '" aria-label="Page ' + (i + 1) + '"></button>';
  return '<div class="card"><div class="car" id="car"><div class="tr" style="transform:translateX(' + (-idx * 100) + '%)">' + order.map(k => '<div class="sl">' + SL[k] + '</div>').join('') + '</div></div><div class="dots">' + order.map((k, i) => dot(i)).join('') + '</div></div>';
}
// carrousel : la page suit le doigt, le point actif s'étire en pilule vers le suivant
function fitCarousel() {
  const c = $('#car'); if (!c) return;
  const sl = c.querySelectorAll('.sl')[curCar()]; if (sl) c.style.height = sl.offsetHeight + 'px';
  if (c.dataset.sw) return;
  c.dataset.sw = 1;
  let x0 = null, y0 = 0, dx = 0, drag = false, W = 1;
  const tr = c.querySelector('.tr'), dots = () => c.parentNode.querySelectorAll('.dots button:not(.pcarw)');
  c.addEventListener('pointerdown', e => { if (e.target.closest('button,a,input')) return; x0 = e.clientX; y0 = e.clientY; dx = 0; drag = false; W = c.offsetWidth || 1; });
  c.addEventListener('pointermove', e => {
    if (x0 == null) return; dx = e.clientX - x0;
    if (!drag) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - y0)) return; drag = true; tr.style.transition = 'none'; try { c.setPointerCapture(e.pointerId); } catch (er) {} }
    const i = curCar(), last = c.querySelectorAll('.sl').length - 1; let d = dx; if ((i === 0 && d > 0) || (i === last && d < 0)) d /= 3;
    tr.style.transform = 'translateX(calc(' + (-i * 100) + '% + ' + d + 'px))';
    const p = Math.min(1, Math.abs(d) / W), ds = dots(), j = i + (d < 0 ? 1 : -1);
    ds.forEach((b, k) => { b.style.transition = 'none'; b.style.width = ''; b.style.marginLeft = ''; });
    if (ds[j]) { ds[i].style.width = (18 + 13 * p) + 'px'; if (d > 0) ds[i].style.marginLeft = (-13 * p) + 'px'; }
  });
  const end = () => {
    if (x0 == null) return; x0 = null;
    tr.style.transition = ''; dots().forEach(b => { b.style.transition = ''; b.style.width = ''; b.style.marginLeft = ''; });
    if (!drag) return; SWIPED = Date.now();
    const i = curCar(); let j = i; if (Math.abs(dx) > W * .18) j = Math.max(0, Math.min(c.querySelectorAll('.sl').length - 1, i + (dx < 0 ? 1 : -1)));
    setCar(j);
  };
  c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
}
function paysH() {
  const ym = U.payYm || ymAdd(CURYM, -1);
  const ts = tilesForMonth(ym);
  const paid = ts.filter(t => t.pay.recv).length, recv = ts.reduce((s, t) => s + t.recv, 0), exp = ts.reduce((s, t) => s + t.exp, 0), approx = ts.some(t => t.missing), restes = ts.filter(t => t.reste).length, conc = ts.filter(t => t.status === 'ok' || t.status === 'solde').length;
  let o = '<div class="card" id="payc" style="position:relative">' + payHdr(ym) + (U.mpick === 'pay' ? pickerH(ym) : '') + '<div data-anim>';
  if (!ts.length) return o + '<div class="sub" style="padding:8px 0">Aucun contrat avec employeur rattaché à ' + monthName(ym) + '.</div></div>' + '<div class="pbelt">' + beltH('pay') + '</div>' + '</div>';
  o += '<div class="chips pchips"><span class="pill" style="font-size:12px;padding:5px 10px"><b>' + paid + '/' + ts.length + '</b>&nbsp;payés</span><span class="pill ok" style="font-size:12px;padding:5px 10px">reçu&nbsp;<b>' + fE(recv) + '</b></span><span class="pill amb" style="font-size:12px;padding:5px 10px">attendu&nbsp;<b>' + (approx ? '~' : '') + fE(exp) + '</b></span>' + (restes ? '<span class="pill" style="font-size:12px;padding:5px 10px">dont ' + plural(restes, 'reste') + '</span>' : '') + '</div>';
  o += '<div class="minis" data-a="payOpen" role="button" aria-label="Voir les tuiles">' + ts.map(t => '<i class="mini-' + t.color + (t.reste ? ' mini-reste' : '') + '" title="' + esc(t.emp) + '"></i>').join('') + '</div>';
  o += '<div class="row small" style="white-space:nowrap"><span class="sp"></span><a data-a="payOpen" style="font-weight:500">' + (U.payOpen ? 'Réduire ▴' : 'Voir les tuiles ▾') + '</a></div>';
  if (U.payOpen) {
    // la tuile ouverte garde sa ligne : elle passe en début de ligne, sa voisine de gauche descend après elle
    const L = ts.slice(), i = L.findIndex(t => t.key === U.tileOpen);
    if (i > 0 && i % 2) L.splice(i - 1, 0, L.splice(i, 1)[0]);
    o += '<div class="tiles">' + L.map(t => t.key === U.tileOpen ? tileOpenH(t) : tileH(t)).join('') + '</div>';
  }
  else o += '<div class="legend pleg"><span><i class="mini-gris"></i>virement à saisir</span><span><i class="mini-ambre"></i>bulletin à saisir</span><span><i class="mini-rouge"></i>écart</span><span><i class="mini-vert"></i>concordant</span><span><i class="mini-reste"></i>reste</span></div>';
  return o + '</div>' + '<div class="pbelt">' + beltH('pay') + '</div>' + '</div>';
}
const CAL_I = '<svg viewBox="0 0 24 24" style="width:15px;height:15px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;flex:none"><rect x="3" y="4.5" width="18" height="16.5" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/></svg>';
function monthHdr(w, ym, dark) {
  const a = dark ? '#fff' : 'var(--ink)', m2 = dark ? 'rgba(255,255,255,.38)' : 'var(--t3)';
  return '<div style="display:flex;align-items:center;justify-content:space-between"><span data-a="mpick" data-w="' + w + '" role="button" aria-label="Choisir le mois" style="display:inline-flex;align-items:center;gap:8px;height:38px;padding:0 14px;border-radius:999px;cursor:pointer;font:600 15px var(--txt);color:' + a + ';background:' + (dark ? 'rgba(255,255,255,.08)' : 'var(--acc-l)') + ';border:1px solid ' + (dark ? 'rgba(255,255,255,.14)' : 'transparent') + '">' + CAL_I + '<span class="mpt">' + monthYear(ym) + '</span></span>' + (w === 'home' ? '' : beltH(w, dark)) + '</div>';
}
// #196 indicateur « tapis roulant » des blocs à défilement infini (mois), version B « relais » :
// le trait passe au point voisin, puis la rangée se recentre. 9 points qui bouclent, donc sans fin.
const BELT_SW_W = new Set(['home', 'pay', 'ag', 'imp']), BELT_N = 7, BELT_S = 16, BELT_SW = {'#mc': 'home', '#payc': 'pay', '#agw': 'ag', '.agtop': 'ag', '#impw': 'imp'};
const beltH = (w, dark) => '<span class="belt' + (dark ? ' dk' : '') + '" data-belt="' + w + '" aria-hidden="true">' + '<i></i>'.repeat(BELT_N) + '<b></b></span>';
// o : décalage de la rangée ; p : position du trait dans la rangée (0 = point central)
function beltSet(b, o, p) {
  if (!b) return; const W = b.offsetWidth || 84, c = W / 2, span = BELT_N * BELT_S;
  b.dataset.o = o; b.dataset.p = p;
  [...b.querySelectorAll('i')].forEach((d, i) => { let x = ((i - (BELT_N - 1) / 2) * BELT_S + o) % span; if (x < -span / 2) x += span; if (x >= span / 2) x -= span; d.style.transform = 'translateX(' + (c + x - 3.5) + 'px)'; });
  const t = b.querySelector('b'); if (t) t.style.transform = 'translateX(' + (c + o + p - 9) + 'px)';
}
function beltTo(b, to, dur, done) {
  if (!b) return done && done(); cancelAnimationFrame(b._raf);
  const o0 = +b.dataset.o || 0, p0 = +b.dataset.p || 0;
  if (RM() || !dur) { beltSet(b, to.o ?? o0, to.p ?? p0); return done && done(); }
  const t0 = performance.now();
  const st = now => { const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3); beltSet(b, o0 + ((to.o ?? o0) - o0) * e, p0 + ((to.p ?? p0) - p0) * e); if (k < 1 && b.isConnected) b._raf = requestAnimationFrame(st); else if (done) done(); };
  b._raf = requestAnimationFrame(st);
}
// recentrage : la rangée glisse jusqu'à ramener le trait au centre (même image qu'au départ, la boucle est invisible)
const beltRecenter = (b, d) => beltTo(b, {o: -d * BELT_S}, 260, () => beltSet(b, 0, 0));
// #196 pastille du mois (parties fixes) : la nouvelle date arrive en glissant dans le sens du défilement, la pastille suit sa nouvelle largeur
const pillOf = w => document.querySelector('#page [data-a="mpick"][data-w="' + w + '"]');
function pillCap(w) { const p = pillOf(w); U.pillW = p ? {w, px: p.getBoundingClientRect().width} : null; }
function pillAnim(w, d) {
  const p = pillOf(w), cap = U.pillW; U.pillW = null; if (!p || RM()) return;
  // la pastille prend tout de suite sa nouvelle largeur ; seul son fond s'étire (sans recalcul de mise en page), le texte reste à l'intérieur
  const nw = p.getBoundingClientRect().width, r = cap && cap.w === w && nw ? cap.px / nw : 1;
  if (Math.abs(r - 1) > .01) {
    const cs = getComputedStyle(p), bw = parseFloat(cs.borderLeftWidth) || 0, bg = document.createElement('i');
    Object.assign(bg.style, {position: 'absolute', left: -bw + 'px', top: -bw + 'px', right: -bw + 'px', bottom: -bw + 'px', zIndex: '-1', pointerEvents: 'none', background: cs.backgroundColor, border: cs.borderLeftWidth + ' solid ' + cs.borderLeftColor, borderRadius: cs.borderRadius, transformOrigin: 'left center'});
    const keep = {position: p.style.position, isolation: p.style.isolation, background: p.style.background, borderColor: p.style.borderColor};
    if (cs.position === 'static') p.style.position = 'relative';
    p.style.isolation = 'isolate'; p.style.background = 'transparent'; p.style.borderColor = 'transparent';
    p.appendChild(bg);
    const a = bg.animate([{transform: 'scaleX(' + r + ')'}, {transform: 'scaleX(1)'}], {duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)'});
    a.onfinish = a.oncancel = () => { bg.remove(); Object.assign(p.style, keep); };
  }
  const t = p.querySelector('.mpt');
  if (t) t.animate([{transform: 'translateX(' + (d * 6) + 'px)', opacity: 0}, {transform: 'translateX(' + (d * 6) + 'px)', opacity: 0, offset: .25}, {transform: 'none', opacity: 1}], {duration: 240, easing: 'ease-out'});
}
const beltOf = w => document.querySelector('[data-belt="' + w + '"]');
function beltsInit() { document.querySelectorAll('[data-belt]').forEach(b => { if (b.dataset.o == null) beltSet(b, 0, 0); }); }
const swDots0 = (m2, on) => '<span aria-hidden="true" style="display:inline-flex;gap:3px;align-items:center">' + ('<i style="width:5px;height:5px;border-radius:50%;background:' + m2 + '"></i>').repeat(2) + '<i style="width:14px;height:5px;border-radius:3px;background:' + on + '"></i></span>';
function payHdr(ym) {
  return '<div class="ct"><span>Virements reçus</span><span data-a="mpick" data-w="pay" role="button" aria-label="Choisir le mois" style="white-space:nowrap;flex:none;display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 12px;border-radius:999px;background:var(--acc-l);color:var(--acc-h);font:600 13px var(--txt);cursor:pointer">' + CAL_I + '<span class="mpt">contrats de ' + mShort(ym) + '</span></span></div>';
}
// tuile agrandie : détail des contrats + saisie / modification des virements, sur place
function tileOpenH(t) {
  const am = U.tileAmts && U.tileAmts.length ? U.tileAmts : [''], neu = t.status === 'saisir';
  let o = '<div class="tile big tx c-' + t.color + (t.reste ? ' reste' : '') + '" data-k="' + esc(t.key) + '" style="cursor:default"><div class="e"><span>' + esc(t.emp) + '</span><button data-a="tileClose" aria-label="Fermer" style="color:var(--t2);font-size:18px;line-height:1">×</button></div>';
  o += '<div class="s">' + esc(t.label) + '</div>';
  if (t.ft) { o += '<div class="sub2">ARE de ' + monthName(t.ym) + ' · ' + plural(Math.round(t.jours || 0), 'jour indemnisé', 'jours indemnisés') + '</div>' + (t.pay.recv && t.recv ? '' : (has(t.pay.avisN) ? '<div class="dl2 t"><span>ARE nette de l\'avis</span><b>' + fE(t.exp, 2) + '</b></div>' : '<div class="dl2 t"><span>ARE estimée après impôt</span><b>~' + fE(t.exp, 2) + '</b></div><div class="sub2" style="margin-top:0">Le montant reçu remplace l\'estimation dans tes revenus.</div>')); } /* #149 : une fois l'ARE reçue saisie, plus d'estimation ni d'écart */
  else if (t.cs) { const b = t.bul; o += '<div class="sub2">Bulletin du ' + fD(b.d) + '</div>' + (has(b.brut) ? '<div class="dl2"><span>Brut</span><b>' + fE(num(b.brut), 2) + '</b></div>' : '') + (csAvantPas(b) ? '<div class="dl2 t"><span>Net à payer</span><b>' + fE(num(b.net), 2) + '</b></div>' : '<div class="dl2"><span>Net à payer avant impôt</span><b>' + fE(num(b.net), 2) + '</b></div><div class="dl2 t"><span>Net à payer après impôt</span><b>' + (has(b.netap) ? fE(num(b.netap), 2) : '—') + '</b></div>') + (has(b.netap) || csAvantPas(b) ? '' : '<div class="sub2" style="margin-top:0">Sans net après impôt, le montant attendu est le net avant impôt.</div>'); } /* #151 */
  else {
  o += '<div class="sub2">' + (t.reste ? 'Reste des contrats de ' + monthName(t.resteFrom) : 'Contrats de ' + monthName(t.ym)) + '</div>';
  for (const a of t.acts) { const N = nets(a); o += '<a class="dl2" data-a="tileAct" data-id="' + a.id + '"><span>' + datesPhrase(dayList(a), ymOf(a.start), true, true) + '</span><b>' + (N.zero ? 'inclus' : (has(a.netpaye) ? '' : '~') + fE(N.netpaye, 2)) + '</b></a>'; }
  o += '<div class="dl2 t"><span>Net attendu</span><b>' + (t.missing ? '~' : '') + fE(t.exp, 2) + '</b></div>';
  if (t.missing) o += '<div class="sub2" style="margin-top:0">Un net payé manque : le montant attendu est estimé.</div>';
  if (t.status === 'reste' || t.status === 'solde') { const rk = tileKey(ymAdd(t.ym, 1), t.emp, t.ym), rp = payOf(rk), rr = (rp.amts || []).reduce((s, x) => s + num(x), 0); o += '<div class="dl2 t"><span>Reste reçu en ' + monthName(ymAdd(t.ym, 1)) + '</span><b>' + (rp.recv ? fE(rr, 2) : '—') + '</b></div>'; }
  }
  o += '<div class="sub2" style="margin-top:6px">' + (am.length > 1 ? 'Virements reçus' : 'Virement reçu') + (t.reste ? ' en ' + monthName(t.ym) : '') + '</div>';
  am.forEach((v, i) => { o += '<div class="row" style="margin-top:4px"><input class="inp sp tin" inputmode="decimal" data-amt="' + i + '" value="' + esc(v) + '">' + (am.length > 1 ? '<button class="ib" data-a="tileDel" data-i="' + i + '" aria-label="Supprimer ce montant">' + I.trash + '</button>' : '') + '</div>'; });
  o += '<a class="lnk" style="font-size:13px" data-a="tileAdd">+ Ajouter un virement</a>';
  o += '<div class="row" style="margin-top:8px;gap:8px">' + (neu ? '' : '<button class="btn o s" style="height:40px" data-a="tileUnrecv" data-k="' + esc(t.key) + '">Pas encore reçu</button>') + '<span class="sp"></span><button class="btn p s" style="height:40px" data-a="tileOk" data-k="' + esc(t.key) + '">' + (neu ? 'Valider' : 'Enregistrer') + '</button></div>';
  o += (t.ft ? '' : t.cs ? '<a class="lnk" style="font-size:13px;margin-top:2px" data-a="csEdit" data-id="' + esc(t.sess.id) + '">Voir l\'attestation ›</a>' : '<a class="lnk" style="font-size:13px;margin-top:2px" data-a="tileGo" data-k="' + esc(t.key) + '">Voir les contrats dans l\'agenda ›</a>') + '</div>';
  return o;
}
function pickerH(ym) {
  const y = U.mpY || +ym.slice(0,4);
  let o = '<div class="mp"><div class="row"><button class="ib" style="width:36px;height:36px" data-a="mpY" data-d="-1">' + I.left + '</button><b class="sp" style="text-align:center">' + y + '</b><button class="ib" style="width:36px;height:36px" data-a="mpY" data-d="1">' + I.right + '</button></div><div class="mg">';
  for (let k = 0; k < 12; k++) { const m = y + '-' + String(k + 1).padStart(2, '0'); o += '<button data-a="mpM" data-m="' + m + '" class="' + (m === ym ? 'on' : '') + '">' + MOISC[k] + '</button>'; }
  return o + '</div></div>';
}
function tileH(t) {
  const n = t.acts.length;
  let l2;
  if (t.recv && t.ft) l2 = fE(t.recv, 2);
  else if (t.recv && t.cs) l2 = fE(t.recv, 2) + ' <span>/ ' + (t.missing ? '~' : '') + fE(t.exp, 2) + '</span>';
  else if (t.recv) l2 = fE(t.recv, 2) + ' <span>/ ' + (t.missing ? '~' : '') + fE(t.exp, 2) + '</span>';
  else l2 = (t.missing ? '~' : '') + fE(t.exp, 2) + ' <span>attendus</span>';
  let s = '';
  if (['saisir', 'montant', 'bulletin', 'reste', 'ecart', 'solde', 'ok'].includes(t.status)) s = t.label;
  if (t.status === 'reste' && t.recv) s = fE(t.recv, 2) + ' reçus en ' + mShort(t.ym) + ' · ' + t.label;
  if (t.status === 'solde') s = fE(t.exp, 2) + ' reçus en 2 fois · ' + t.label;
  if (t.ft) s = 'ARE de ' + monthName(t.ym) + ' · ' + t.label;
  if (t.cs) s = 'bulletin du ' + fD(t.bul.d) + ' · ' + t.label;
  if (t.reste) s = 'reste ' + mShort(t.resteFrom) + (t.status === 'saisir' ? ' · virement à saisir' : t.status === 'ok' ? ' · reçu ✓' : ' · ' + t.label);
  return '<button class="tile c-' + t.color + (t.reste ? ' reste' : '') + '" data-a="tile" data-k="' + esc(t.key) + '"><div class="e"><span>' + esc(t.emp) + '</span>' + (t.ft ? '<span class="ftb">FT</span>' : t.cs ? '<span class="ftb csb">CS</span>' : I.doc.replace('class="ic"', 'class="ic" style="width:14px;height:14px"') + '<small>' + n + '</small>') + '</div><div class="m">' + l2 + '</div>' + (s ? '<div class="s">' + esc(s) + '</div>' : '') + '</button>';
}
function hoursPeriod(info) {
  const lo = info.R0 ? ymOf(info.R0.debut) : ymAdd(CURYM, -5);
  return Array.from({length:12}, (_, k) => ymAdd(lo, k));
}
function hours12H(info) {
  const months = hoursPeriod(info);
  const M = hoursByMonth(ymFirst(months[0]), ymLast(months[11]));
  const vals = months.map(m => M[m] || {d:0, p:0, n:0});
  const tot = vals.reduce((s, v) => s + v.d + v.p, 0), mx = Math.max(1, ...vals.map(v => v.d + v.p + (v.n || 0))), tn = vals.reduce((s, v) => s + (v.n || 0), 0);
  const td = vals.reduce((s, v) => s + v.d, 0), tp = vals.reduce((s, v) => s + v.p, 0);
  let o = '<div class="card"><div class="ct"><span style="white-space:nowrap">Heures · ' + (info.R0 ? 'droit en cours' : '12 mois') + '</span><span class="r" style="white-space:nowrap">' + mShort(months[0]) + ' ' + months[0].slice(2,4) + ' → ' + mShort(months[11]) + ' ' + months[11].slice(2,4) + '</span></div><div class="sub" style="margin:-6px 0 8px">' + fN(td) + ' h effectuées' + (tp ? ' + ' + fN(tp) + ' h prévues' : '') + ' depuis ' + mShort(months[0]) + ' ' + months[0].slice(0,4) + '</div><div class="hbars">';
  const HATCH = 'repeating-linear-gradient(135deg,#B8C0CC 0 2px,#E9ECF1 2px 5px)';
  for (const v of vals) { const t = v.d + v.p, n = v.n >= .5 ? v.n : 0, T = t + n; o += '<div class="b">' + (t >= .5 ? '<div class="lb">' + fN(t) + '</div>' : '') + '<div class="st" style="height:' + (T / mx * 84) + '%">' + (v.d ? '<i style="display:block;background:var(--ink);height:' + (v.d / T * 100) + '%"></i>' : '') + (v.p ? '<i style="display:block;background:var(--pale);height:' + (v.p / T * 100) + '%"></i>' : '') + (n ? '<i title="' + fN(n) + ' h non retenues" style="display:block;background:' + HATCH + ';height:' + (n / T * 100) + '%"></i>' : '') + '</div></div>'; }
  o += '</div><div class="xl">' + months.map(m => '<span' + (m === CURYM ? ' style="color:var(--acc);font-weight:700"' : '') + '>' + monthName(m)[0].toUpperCase() + '</span>').join('') + '</div>';
  o += '<div class="legend"><span><i style="background:var(--ink)"></i>effectuées</span><span><i style="background:var(--pale)"></i>prévues</span>' + (tn >= .5 ? '<span><i style="background:' + HATCH + '"></i>non retenues (' + fN(tn) + ' h)</span>' : '') + '</div></div>';
  return o;
}
// #139 projection : date à laquelle les 507 h seront réunies au rythme des 12 derniers mois
function projH(have, from, end) {
  const need = 507 - have;
  if (need <= 0) return '<div style="margin-top:6px"><span class="pill ok">507 h réunies ✓</span></div>';
  const rate = exam(TODAY).done / 12;
  if (rate < 1) return '<div class="sub" style="font-size:12px;margin-top:4px">Pas assez de contrats sur les 12 derniers mois pour estimer quand tu atteindras 507 h.</div>';
  const base = Math.max(TODAY, from), at = Math.round(base + need / rate * 30.44), ym = ymOf(DS(at)), r = '~' + fN(Math.round(rate)) + ' h par mois';
  if (at <= end) return '<div style="margin-top:6px"><span class="pill ok">507 h vers ' + (monthName(ym) + ' ' + ym.slice(0, 4)) + ' ✓</span></div><div class="sub" style="font-size:12px;margin-top:4px">à ton rythme (' + r + '), avant ton examen.</div>';
  const miss = Math.ceil(need - rate * Math.max(0, end - base) / 30.44);
  return '<div style="margin-top:6px"><span class="pill amb">il manquerait ~' + fN(miss) + ' h</span></div><div class="sub" style="font-size:12px;margin-top:4px">à ton rythme (' + r + '), 507 h vers ' + monthName(ym) + ' ' + ym.slice(0, 4) + ', après ton examen. Il te faudrait environ ' + fN(Math.ceil(miss / 12)) + ' cachets ou ' + fN(miss) + ' h de plus d\'ici là.</div>';
}
function friseH(info) {
  const R0 = info.R0, N = info.next;
  let o = '<div class="tl">';
  o += '<div class="st"><span class="dot" style="background:var(--ink)"></span><span class="ln" style="background:var(--ink)"></span><div class="t"><span>Droit actuel</span><span>' + (R0 ? 'depuis le ' + fD(R0.debut) : '') + '</span></div><div class="x">' + (R0 ? (info.aj0 ? fE(info.aj0.net, 2) + ' nets par jour' : 'sans allocation') + (info.ann ? ' · jusqu\'au ' + fDn(info.ann) : '') : 'Aucun droit saisi · <a data-a="droitsTab" data-t="admin">ajouter une notification</a>') + '</div></div>';
  if (N) {
    const ex = N.ex, st = ex.status;
    const dot = st === 'acquis' ? '<span class="dot" style="background:var(--ok);color:#fff">' + I.check.replace('class="ic"', 'class="ic" style="width:11px;height:11px;stroke-width:3.5"') + '</span>' : st === 'prevu' ? '<span class="dot" style="background:var(--pale)"></span>' : '<span class="dot" style="border:2px solid var(--amb);background:#fff"></span>';
    const txt = st === 'acquis' ? '<span style="color:var(--ok)">acquis · ' + fN(ex.total) + ' h retenues pour 507 demandées</span>' : st === 'prevu' ? '<span style="color:var(--acc)">acquis si tes prévisions se réalisent · ' + fN(ex.total) + ' h sur 507</span>' : '<span style="color:var(--amb-t)">pas encore : il manque ' + fN(507 - ex.total) + ' h</span>';
    o += '<div class="st">' + dot + '<span class="ln" style="background:repeating-linear-gradient(to bottom,#C5CCD6 0 4px,transparent 4px 8px)"></span><div class="t"><span>Renouvellement</span><span>le ' + fD(N.debut) + '</span></div><div class="x">' + txt + '</div></div>';
    const af = info.after;
    o += '<div class="st"><span class="dot" style="border:2px solid #C5CCD6;background:#fff"></span><div class="t"><span>Examen suivant</span><span>le ' + fD(N.end) + '</span></div><div class="x">' + fN(af ? af.ex.total : 0) + ' h sur 507 à réunir à partir du ' + fDn(D(N.fct) + 1) + ((info.ann ? info.ann : D(N.debut) - 1) >= TODAY ? '<br><span style="color:var(--t3)">date provisoire</span>' : '') + projH(af ? af.ex.total : 0, D(N.fct) + 1, D(N.end)) + '</div></div>';
  }
  return o + '</div>';
}
function ajCardH(info) {
  const a0 = info.aj0 ? info.aj0.net : 0, N = info.next, a1 = N && N.ex.total >= 507 ? N.aj.net : 0;
  const mx = Math.max(a0, a1, 1) * 1.18;
  let o = '<div class="card"><h3>Allocation journalière</h3>';
  o += '<div class="ajb"><span class="sub" style="font-size:13px">actuelle</span><div class="tr"><b style="width:' + (a0 / mx * 100) + '%;background:var(--ink)"></b></div><span class="v">' + (a0 ? fE(a0, 2) : '—') + '</span></div>';
  o += '<div class="ajb"><span class="sub" style="font-size:13px">future</span><div class="tr"><b style="width:' + (a1 / mx * 100) + '%;background:var(--pale)"></b></div><span class="v">' + (a1 ? fE(a1, 2) : '—') + '</span></div>';
  const R0 = info.R0;
  const f0 = R0 ? {fcp: num(R0.fcp), fsal: num(R0.fsal), wait: R0.wait === 'oui' ? 7 : 0} : null;
  const fcard = (t, f) => '<div class="frc"><div class="h">' + t + '</div>' + (f ? '<div class="v">' + (f.fcp + f.fsal + f.wait) + ' j</div><div class="kv"><span>Congés payés</span><b>' + f.fcp + ' j</b></div><div class="kv"><span>Salaires</span><b>' + f.fsal + ' j</b></div><div class="kv"><span>Délai d\'attente</span><b>' + f.wait + ' j</b></div>' : '<div class="v">—</div><div class="sub">non connue</div>') + '</div>';
  o += '<hr class="sep"><div style="font-weight:600;margin-bottom:10px">Franchises</div><div class="g2">' + fcard('Actuelle', f0) + fcard('Future', a1 ? N.fr : null) + '</div>';
  o += '<a class="lnk" style="margin-top:8px" data-a="droitsTab" data-t="simu">Simulation ›</a></div>';
  return o;
}
