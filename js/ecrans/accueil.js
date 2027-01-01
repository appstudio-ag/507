'use strict'; // 507 · Écran Accueil : carrousel, bandeau des mois, tuiles virements, heures (voir CARTE.md)
// ===================================================================
// ACCUEIL
// ===================================================================
// V24.6 nombre de mois de la moyenne d'heures : les 12 derniers, ou ceux écoulés depuis le premier contrat (une première année n'est pas divisée par 12)
function moisActifs(ym) {
  const d = S.acts.reduce((m, a) => (a.type === 'emploi' || a.type === 'formation') && a.start && (!m || a.start < m) ? a.start : m, ''); if (!d) return 12;
  const n = (+ym.slice(0, 4) - +d.slice(0, 4)) * 12 + +ym.slice(5, 7) - +d.slice(5, 7); return Math.max(1, Math.min(12, n));
}
PAGES.home = function () {
  const {sim, ms, info} = calc();
  const ym = U.homeYm || CURYM;
  const m = ms[ym] || {}, sm = sim[ym] || {};
  // V22.41 vraiment « net payé » : salaires après impôt prélevé, ARE reçue, Congés Spectacles après impôt
  const sal = (m.paye || 0) + (m.autre || 0) - (m.autreVL || 0), are = ((sm.areReal ? sm.areRecv : (sm.areEstNet ?? sm.are)) || 0) - (sm.tpMoi || 0), cs = csMonth(ym).ap || 0, ij = ijMois(ym).ap, tot = sal + are + cs + ij, areB = Math.max(0, are); // V22.43 trop-perçu remboursé ce mois-là : retiré (areB : part de la barre)
  const nd = ymDays(ym), ind = sm.jours || 0;
  const h = m.heures || 0;
  let avg = 0; for (let k = 1; k <= 12; k++) avg += (ms[ymAdd(ym, -k)] || {}).heures || 0; avg /= moisActifs(ym);
  const scale = Math.max(h, avg) * 1.12 || 1;
  const pren = (S.p.prenom || '').trim();
  let o = '<div class="hello"><div class="logo" aria-label="507"><b>507</b><i></i></div><div class="sp"><div class="sub" style="font-size:13px">' + longDate(TODAY) + '</div><div style="font:700 19px var(--txt)">Bonjour' + (pren ? ' ' + esc(pren) : '') + '</div></div>' + aideBtn() + '<button class="ib" data-a="settings" aria-label="Réglages">' + I.sliders + '</button></div>';
  // V22.46 (#24) un seul bandeau à la fois : mode test, données en danger, nouvelle version (V24.60), saisie pas terminée, mode hors ligne, puis « Installer 507 » (#136) après le premier contrat
  const br = brHomeH(), al = secAlerteH();
  if (TEST) o += '<div class="testb"><span class="tg">TEST</span><span class="sp"><b>Mode test</b> · tes saisies s\'effacent en quittant.</span><button data-a="testQuit">Quitter</button></div>';
  else if (al) o += al; // V24.5 données perdues ou appareil plein (secours.js)
  else if (MAJ.v) o += majH(); // V24.60 (demarrage.js)
  else if (br) o += br; // V22.46 (#3)
  else if (offMode()) o += offH(); // sans Google Drive : les données ne sont que sur cet appareil
  else if (instBanner() && S.acts.length) o += '<div class="instb"><div class="sp"><b>Installe 507</b><span>sur ton écran d\'accueil</span></div><button class="go" data-a="instHow">Comment ?</button><button class="x" data-a="instHide" aria-label="Masquer">×</button></div>';
  // carte du mois
  o += '<div class="card dark mc' + (U.mcOpen ? ' op' : '') + '" id="mc" style="position:relative">' + monthHdr('home', ym, true);
  // V24.44 réduit de base ; « Détail » montre sous chaque colonne d'où viennent les montants (couleurs de la barre) et les jours non indemnisés
  const fac = (m.autre || 0) - (m.autreVL || 0), q0 = (m.paye || 0) + Math.min(0, are), I0 = ijMois(ym), P = [['Salaire', m.paye || 0, '#A9B8EE', Math.max(0, q0)], ['Factures', fac, 'var(--c-fac)', Math.max(0, fac + Math.min(0, q0))], ['Allocation', are + (sm.tpMoi || 0), 'var(--vio)', areB], ['Congés', cs, 'var(--cs-n)', cs], ['Arrêt', ij, 'var(--ij-n)', ij, I0.est ? '~' : '']];
  let x0 = 0; const barre = tot > 0 ? P.map(([, , c, v]) => { if (!(v > 0)) return ''; const l = x0; x0 += v / tot * 100; return '<b style="left:' + l + '%;width:' + (v / tot * 100) + '%;background:' + c + '"></b>'; }).join('') : '';
  const li = (k, v, c) => '<div><span>' + (c ? '<i style="background:' + c + '"></i>' : '') + k + '</span><b class="n">' + v + '</b></div>';
  let L = P.filter(x => Math.abs(x[1]) > .005).map(([k, v, c, , t]) => li(k, (t || '') + fE(v), c)).join('') || li('Salaire', fE(0), P[0][2]); if (sm.tpMoi) L += li('Trop-perçu', '−' + fE(sm.tpMoi));
  // jours : franchises et plafond viennent de l'estimation ; « ~ » si l'avis de paiement donne un autre nombre de jours
  const non = Math.max(0, nd - ind), jt = sm.joursEst != null && sm.joursEst !== ind ? '~' : '', jf = Math.min(non, (sm.fw || 0) + (sm.fc || 0) + (sm.fs || 0) + (sm.fsp || 0)), jp = Math.min(non - jf, sm.cj || 0);
  const J = li('Non indemn.', non + ' j') + (jf ? li('dont franchise' + (jf > 1 ? 's' : ''), jt + jf + ' j') : '') + (jp ? li('dont plafond', jt + jp + ' j') : '');
  o += '<div class="cols" data-anim><div><div class="k">Revenu net</div><div class="v n">' + fE(tot) + '</div><div class="mb">' + barre + '</div><div class="d">après impôt' + qfDe('Après impôt, Accueil') + '</div></div>';
  o += '<div><div class="k">Allocation</div><div class="v n">' + ind + ' j</div><div class="mb"><b style="width:' + (ind / nd * 100) + '%;background:var(--vio)"></b></div><div class="d">sur ' + nd + '</div></div>';
  o += '<div><div class="k">Heures</div><div class="v n">' + fN(h) + ' h</div><div class="mb" style="overflow:visible"><b style="width:' + (h / scale * 100) + '%;background:var(--tq)"></b>' + (avg ? '<i class="mk" style="left:' + (avg / scale * 100) + '%"></i>' : '') + '</div><div class="d">' + (avg ? 'moy. ' + fN(avg) + ' h' : 'pas de moyenne') + '</div></div></div><div class="mcd"><div>' + L + '</div><div>' + J + '</div></div>';
  o += '<div class="mcf"><a class="lnk" style="color:#A9B8EE" data-a="revGo">Voir les revenus ›</a><button class="mcb" data-a="mcTog" aria-expanded="' + !!U.mcOpen + '">' + mcBtnH() + '</button></div><div class="pbelt">' + beltH('home', true) + '</div>' + (U.mpick === 'home' ? pickerH(ym) : '') + '</div>';
  if (!S.acts.length) o += '<div class="card"><h3>Bienvenue dans 507</h3><div class="sub" style="margin-bottom:12px">Ajoute ton premier contrat avec le bouton +, ou découvre l\'appli avec des données d\'exemple' + (TEST ? '' : ' (pour un simple essai, choisis plutôt le mode test, sur la page de connexion)') + '.</div><div class="g2"><button class="btn s p" data-a="new">+ Un contrat</button><button class="btn s" data-a="demoHome">Données d\'exemple</button></div></div>';
  o += carouselH(info);
  o += paysH();
  o += hours12H(info); // V22.46 (#22) la suite des droits (dates, allocation, franchises) est dans Admin › France Travail
  return o;
};

const mcBtnH = () => (U.mcOpen ? 'Réduire' : 'Détail') + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (U.mcOpen ? 'M6 14.5l6-6 6 6' : 'M6 9.5l6 6 6-6') + '"/></svg>';

function taxInfo() {
  const y = +CURYM.slice(0,4), m = +CURYM.slice(5,7);
  const yr = m <= 6 ? y - 1 : y, ny = yr + 1;
  const lo = D(ny + '-04-10'), hi = D(ny + '-06-05');
  return {yr, ny, lo, hi, on: TODAY >= lo && TODAY <= hi};
}
// V22.18 (#10, #21) diapo « contrat du jour » et horaires d'hier manquants : en premier quand elle existe ; V23.40 rappel activé de base, pour aujourd'hui et la veille ; désactivé dans Réglages ('non') : ni l'un ni l'autre
const rappelHor = () => S.p.rappelVeille !== 'non';
function jourActs(d) { return S.acts.filter(a => a.type === 'emploi' && a.start && !isAE(a) && dayList(a).includes(d)); }
function veilleManque() { if (!rappelHor()) return []; const d = TODAY - 1; return jourActs(d).filter(a => !dayInfo(a, dayList(a).indexOf(d), 0)); }
// V24.42 ordre des pages du carrousel. D'abord les rappels, tant qu'ils sont à faire et dans les délais : horaires (aujourd'hui, hier), actualisation, arrêt ou congé (une page chacun), avis ARE, impôts.
// Ensuite les pages sans rappel : 507 heures, contrat du jour rempli, actualisation, impôts. L'Accueil s'ouvre sur la première ; dès que l'ordre change (rappel fait), on y revient
const impFait = yr => !!(S.p.taxOk || {})[yr];
function impRappel() { const tx = taxInfo(); return (tx.on && !impFait(tx.yr)) || vsDus().length > 0 || ((S.taux || []).length > 0 && tauxDue()); } // sans aucun taux saisi : pas de rappel, l'appli débute
function carRappels() {
  const R = [];
  if (veilleManque().length || (rappelHor() && jourActs(TODAY).some(a => !dayInfo(a, dayList(a).indexOf(TODAY), 0)))) R.push('jour');
  if (declOpen() && !S.actu[declMonth()]) R.push('decl');
  arretRappels().forEach((r, i) => R.push('arret' + i));
  if (areRappel()) R.push('are');
  if (impRappel()) R.push('tax');
  return R;
}
function carOrder() { const R = carRappels(); return R.concat(['statut', ...(rappelHor() && jourActs(TODAY).length ? ['jour'] : []), 'decl', 'tax'].filter(k => !R.includes(k))); }
// V24.42 rappel « avis de paiement à remplir » : pendant que France Travail envoie ses avis, du premier jour ouvré du mois (calendrier officiel des paiements)
// à la veille de la bascule des virements (le 24), si une ARE est attendue pour le mois d'avant et que son avis n'est pas rempli
function areDebut() { let d = ymFirst(CURYM); while ([0, 6].includes(new Date(d * 864e5).getUTCDay()) || /-(01-01|05-01|11-01)$/.test(DS(d))) d++; return d; }
function areRappel() { if (TODAY < areDebut() || +DS(TODAY).slice(8) >= BASCULE) return null; const t = ftTile(ymAdd(CURYM, -1)); return t && t.exp > 0 && !has(t.pay.avisN) ? t : null; }
function areCarH(t) {
  const j = Math.round(t.jours || 0);
  return bandH('ft', 'France Travail', '<span class="pill amb">avis à remplir</span>') + '<div class="bdc"><div class="arel"><div><b>ARE de ' + monthName(t.ym) + '</b><span>' + (j ? plural(j, 'jour', 'jours') + ' · ' : '') + 'estimée après impôt</span></div><b class="n">~' + fC(t.exp) + '</b></div>'
    + '<div class="vsl"><button class="btn p" data-a="ftAvis" data-ym="' + t.ym + '">Remplir mon avis de paiement</button></div></div>';
}
// V23.16 en-tête de chaque page du carrousel : icône et nom du sujet (V23.17 : sans fond de couleur), icônes au trait comme la barre du bas (mêmes traits, même grille de 24) ; dessinées pour 507 : pas de logo officiel sans accord écrit
const BD_ICO = {
  ft: svg('<rect x="3" y="7.5" width="18" height="13" rx="2"/><path d="M8.5 7.5V5a1.5 1.5 0 0 1 1.5-1.5h4A1.5 1.5 0 0 1 15.5 5v2.5M3 13h18M12 11.5v3"/>'),
  imp: svg('<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M15 12.2a3.1 3.1 0 1 0 0 4.6M8.2 14.5h4.6"/>'),
  jour: svg('<path d="M17 7V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-1.5M6.5 7.5h6.5M6 16.5c1.1-3.8 2.7-4.5 2.5-2.4-.2 1.9.7 2.5 1.7 1.5"/><path d="m12.3 16.7.7-2.9 6.4-6.4a1.55 1.55 0 0 1 2.2 2.2L15.2 16z"/>'), // V24.4 feuille, signature et stylo (avant : clap, trop lié au cinéma)
  // V24.11 titres des blocs et des pages : portefeuille (Virements), horloge (Heures), parasol (Congés Spectacles)
  vir: svg('<path d="M18 7.500V5a1.500 1.500 0 0 0-1.500-1.500H5.500a2 2 0 0 0 0 4H19A1.500 1.500 0 0 1 20.500 9v10a1.500 1.500 0 0 1-1.500 1.500H5.500a2 2 0 0 1-2-2v-13"/><path d="M20.500 11.500H16.500a2.500 2.500 0 0 0 0 5h4"/>'),
  hrs: svg('<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.300 2"/>'),
  cs: svg('<path d="M3.500 11.500a8.500 8.500 0 0 1 17 0zM8.500 11.500c0-4 1.500-7 3.500-8.500 2 1.500 3.500 4.500 3.500 8.500M12 3v17.500M7.500 20.500h9"/>'),
};
// V24.11 titre d'une carte avec son icône : mêmes dessins et mêmes couleurs que dans le carrousel
const titI = (k, nom) => '<span class="bdh tit ' + k + '"><span class="bdi">' + BD_ICO[k] + '</span><b>' + nom + '</b></span>';
// V24.1 l'intitulé ouvre la page du sujet (Admin › France Travail, Revenus › Impôts) : plus de raccourci écrit dans les pages
const BD_GO = {ft: ['ftGo', 'Ouvrir France Travail'], imp: ['impGo', 'Ouvrir Impôts']};
const bandH = (k, nom, droite) => { const g = BD_GO[k], t = '<span class="bdi">' + BD_ICO[k] + '</span><b>' + nom + '</b>'; return '<div class="bdh ' + k + '">' + (g ? '<button class="bdg" data-a="' + g[0] + '" aria-label="' + g[1] + '">' + t + '<i aria-hidden="true">›</i></button>' : t) + (droite || '') + '</div>'; };
function jourH() {
  const T = jourActs(TODAY), V = veilleManque();
  let o = bandH('jour', T.length ? 'Contrat du jour' : 'Horaires d\'hier') + '<div class="bdc"><div class="bdt">' + capF(longDate(T.length ? TODAY : TODAY - 1)) + '</div>';
  for (const a of T) {
    const i = dayList(a).indexOf(TODAY), di = dayInfo(a, i, base(a).bh), x = a.days[i] || {}, hd = x.hdeb || a.hdeb, hf = x.hfin || a.hfin;
    o += '<div class="jct"><div class="vb"></div><div style="min-width:0;flex:1"><b>' + esc(a.emp || 'Employeur ?') + (has(a.prod) ? '<span class="sub" style="font-weight:400"> · ' + esc(a.prod) + '</span>' : '') + '</b><div class="sub">' + (di ? 'Horaires : ' + esc(hd) + ' → ' + esc(hf) + ' · ' + fH(r2(di.h)) + ' h' : 'Horaires du jour pas encore saisis') + '</div></div></div>';
    o += '<button class="btn ' + (di ? 'o' : 'p') + ' w" data-a="jourHor" data-id="' + esc(a.id) + '" data-d="' + TODAY + '">' + CLOCK_I + (di ? 'Modifier mes horaires du jour' : 'Saisir mes horaires du jour') + '</button>';
  }
  if (V.length) o += '<div class="txdue" style="margin-top:' + (T.length ? 12 : 0) + 'px;display:block"><b>Horaires d\'hier à saisir</b>' + V.map(a => '<div class="row" style="margin-top:6px"><span class="sp">' + esc(a.emp || 'Employeur ?') + '</span><a class="lnk" data-a="jourHor" data-id="' + esc(a.id) + '" data-d="' + (TODAY - 1) + '">Saisir ›</a></div>').join('') + '</div>';
  return o + '</div>';
}
// V24.3 mois de la page Impôts : il change le 15, jour du prélèvement (le 15 décembre : décembre ; avant : novembre), ou celui choisi
const taxDef = () => +DS(TODAY).slice(8) >= 15 ? CURYM : ymAdd(CURYM, -1), taxCur = () => U.taxYm || taxDef();
const curCar = () => U.car || 0;
function carouselH(info) {
  const order = carOrder(); if (U.carK !== order.join()) { U.carK = order.join(); U.car = null; }
  const idx = curCar();
  // diapo déclaration
  const open = declOpen(); const dm = open ? declMonth() : CURYM;
  const w = declWindow(dm), done = S.actu[dm];
  const left = w.hi - TODAY, urg = open && !done && left <= 3; // V25.5 : barre, pastille et bouton en rouge dès J-3
  const pillS = 'flex:none;white-space:nowrap;font:600 12px var(--txt);padding:4px 10px;border-radius:999px;';
  let d1 = bandH('ft', 'France Travail', '<span style="' + pillS + (done ? 'background:var(--ok-l);color:var(--ok)">faite ✓' : open ? (urg ? 'background:var(--red-l);color:var(--red)">' : 'background:var(--amb-l);color:var(--amb-t)">') + (left <= 0 ? 'dernier jour' : 'encore ' + left + ' j') : 'background:var(--gray-c);color:var(--t2)">dans ' + (w.lo - TODAY) + ' j') + '</span>');
  d1 += '<div class="bdc"><div class="bdt">Actualisation</div><div class="sub" style="margin:-6px 0 10px">' + monthCap(dm) + ' · ' + (done ? 'actualisé le ' + fDM(done) : open ? 'avant le ' + fDM(DS(w.hi)) : 's\'ouvre le ' + fDM(DS(w.lo))) + '</div>';
  const f = Math.max(0, Math.min(1, (TODAY - w.lo + 1) / (w.hi - w.lo + 1)));
  d1 += '<div class="prog"><b style="width:' + (done ? 100 : f * 100) + '%;background:' + (done ? 'var(--ok)' : urg ? 'var(--redf)' : 'var(--amb)') + '"></b></div>';
  d1 += '<div class="row" style="margin:5px 0 14px;font-size:12px;color:var(--t3);white-space:nowrap"><span>' + fDM(DS(w.lo)) + '</span><span class="sp"></span><span>' + fDM(DS(w.hi)) + '</span></div>';
  d1 += '<button class="btn ' + (open && !done ? 'p' : 'o') + ' w"' + (urg ? ' style="background:var(--redf);border-color:var(--redf)"' : '') + ' data-a="declare" data-m="' + dm + '">' + (done ? 'Revoir ma déclaration' : (open ? 'Déclarer ' : 'Préparer ') + monthName(dm)) + '</button></div>'; // V22.46 (#6) avant le 28 : « Préparer », en retrait
  // diapo statut 507 h
  const N = info.next, ex = N ? N.ex : {done:0, plan:0, total:0, F: TODAY};
  // V21 : même graphique que la carte « Heures retenues » d'Admin › France Travail
  let d2 = bandH('ft', 'France Travail', hPill(ex)) + '<div class="bdc"><div class="bdt">Statut · 507 heures</div>';
  d2 += N ? hoursBodyH(ex) : '<div><span class="n hbig">0 h</span> <span class="sub">sur 507 h nécessaires</span></div>' + hBarH(ex);
  d2 += '</div>';
  // diapo impôts
  const tx = taxInfo(), yr = String(tx.yr);
  const pS = 'flex:none;white-space:nowrap;font:600 12px var(--txt);padding:4px 10px;border-radius:999px;';
  let d3 = '';
  // #158 résumé du mois : impôt prélevé / non prélevé (bulletins saisis, mois du contrat), mois au choix
  { const tm = taxCur(), M = impData(+tm.slice(0, 4), calc().sim)[tm] || {};
    let P = 0, N = 0, miss = 0; for (const L of Object.values(M)) for (const r of L) { if (r.miss) miss += r.att ? 0 : 1; else { P += r.pr; N += r.np; } }
    const yy = tm.slice(0, 4), MY = impData(+yy, calc().sim); let YP = 0, YN = 0; for (const [k, m] of Object.entries(MY)) if (k <= tm) for (const L of Object.values(m)) for (const r of L) if (!r.miss) { YP += r.pr; YN += r.np; }
    d3 = bandH('imp', 'Impôts', (tx.on && !impFait(yr) ? '<span style="' + pillS + 'background:var(--amb-l);color:var(--amb-t)">à déclarer</span>' : '') + '<span class="tz" data-a="mpick" data-w="tax" role="button" aria-label="Choisir le mois" style="' + pS + 'background:var(--acc-l);color:var(--acc-h);cursor:pointer">' + mShort(tm) + ' ' + yy + ' ▾</span>') + '<div class="bdc">';
    if (U.mpick === 'tax') d3 += pickerH(tm).replace('class="mp"', 'class="mp" style="top:4px"'); // #196·3 bulle au-dessus, sans rien décaler
    // V24 versements libres : « versé par toi » à côté du prélevé ; le non prélevé passe dessous quand il y en a
    const vs = vsDans(yy), VF = vs ? vsFaits(yy).filter(x => ymOf(x.d) <= tm) : [], tu = (v, l, c) => '<div class="kf" style="padding:10px;min-width:0"><b class="n" style="font-size:20px;white-space:nowrap;color:' + c + '">' + fC(v) + '</b><span>' + l + '</span></div>', np = tu(N, 'non prélevé', N ? 'var(--red)' : 'var(--ink)');
    d3 += '<div class="ig2">' + tu(P, 'prélevé', 'var(--ok)') + (vs ? tu(vsSomme(VF.filter(x => ymOf(x.d) === tm)), 'versé par toi', 'var(--acc)') + (N ? np.replace('"kf"', '"kf vsw"') : '') : np) + '</div>';
    if (miss) d3 += '<div class="impal">' + '<b>' + plural(miss, 'bulletin pas encore saisi', 'bulletins pas encore saisis') + '</b> : ' + (miss > 1 ? 'saisis-les' : 'saisis-le') + ' pour connaître l\'impôt exact.</div>';
    { const li = (v, l, c) => '<div><b style="color:' + c + '">' + fE(v, 2) + '</b> ' + l + '</div>'; // une valeur par ligne
      d3 += '<div class="small" style="margin:10px 2px 12px;color:var(--t2);line-height:1.6"><div>Depuis janvier :</div>' + li(YP, 'prélevés', 'var(--ok)') + (vs ? li(vsSomme(VF), 'versés par toi', 'var(--acc)') : '') + (vs && !YN ? '' : li(YN, 'non prélevés', YN ? 'var(--red)' : 'var(--ink)')) + '</div>'; }
    if (tauxDue()) d3 += '<div class="txdue"><b>Nouveau taux à saisir</b><a class="lnk" data-a="taxSet" data-add="1">Saisir ›</a></div>';
    d3 += vsHomeH(tm);
    if (tx.on) d3 += '<div class="vsb">' + vsTete('Déclaration des revenus ' + yr) + '<div class="vsl' + (impFait(yr) ? ' vsd"><span class="on">déclarée ✓</span><a class="lnk" data-a="taxOk" data-y="' + yr + '" data-v="">Pas encore ›</a>' : '"><button class="btn o" data-a="taxPrep" data-y="' + yr + '">Préparer</button><button class="btn p" data-a="taxOk" data-y="' + yr + '" data-v="1">C\'est déclaré</button>') + '</div></div>';
  }
  d3 += '</div>';
  const SL = {decl: d1, statut: d2, tax: d3, jour: order.includes('jour') ? jourH() : '', are: order.includes('are') ? areCarH(areRappel()) : ''}; arretRappels().forEach((r, i) => { SL['arret' + i] = arretCarH(r); });
  const dot = i => '<button data-a="car" data-i="' + i + '" class="' + (idx === i ? 'on' : '') + (i ? '' : ' d1') + (i === order.length - 1 ? ' dn' : '') + '" aria-label="Page ' + (i + 1) + '"></button>';
  return '<div class="card carw"><div class="car" id="car"><div class="tr" style="transform:translateX(' + (-idx * 100) + '%)">' + order.map((k, i) => '<div class="sl"' + (i === idx ? '' : ' inert') + '>' + SL[k] + '</div>').join('') + '</div></div><div class="dots">' + order.map((k, i) => dot(i)).join('') + '</div></div>';
}
// carrousel : la page suit le doigt, le point actif s'étire en pilule vers le suivant ; V22.47 le glissé part de tout le bloc, boutons, liens et points compris
function fitCarousel() {
  const c = $('#car'); if (!c) return;
  const sl = c.querySelectorAll('.sl')[curCar()]; if (sl) c.style.height = sl.offsetHeight + 'px';
  if (c.dataset.sw) return;
  c.dataset.sw = 1;
  let x0 = null, y0 = 0, dx = 0, drag = false, W = 1, min = 9;
  const z = c.parentNode, tr = c.querySelector('.tr'), dots = () => z.querySelectorAll('.dots button:not(.pcarw)');
  z.addEventListener('pointerdown', e => { if (!swipeOk(e)) return; x0 = e.clientX; y0 = e.clientY; dx = 0; drag = false; W = c.offsetWidth || 1; min = swipeMin(e); });
  z.addEventListener('pointermove', e => {
    if (x0 == null) return; dx = e.clientX - x0;
    if (!drag) { if (Math.abs(dx) < min || Math.abs(dx) < Math.abs(e.clientY - y0)) return; drag = true; tr.style.transition = 'none'; try { z.setPointerCapture(e.pointerId); } catch (er) {} }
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
  z.addEventListener('pointerup', end); z.addEventListener('pointercancel', end);
}
// V23.42 : « Saisir un virement » déplie les tuiles ; à la même place, « Replier » (pâle, flèche vers le haut) les referme
const payBtnH = () => U.payOpen ? '<button class="btn p w paygo on" data-a="payOpen" aria-expanded="true">Replier<span class="pgv"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 14.5l6-6 6 6"/></svg></span></button>' : '<button class="btn p w paygo" data-a="payOpen" aria-expanded="false">Saisir un virement</button>';
function paysH() {
  const ym = U.payYm || payDefYm(); // V22.36 (#35) bascule le 24
  const ts = tilesForMonth(ym);
  const sold = ts.some(t => t.att), paid = ts.filter(t => t.pay.recv || t.att).length, recv = ts.reduce((s, t) => s + t.recv, 0), exp = ts.reduce((s, t) => s + t.exp, 0), approx = ts.some(t => t.missing), restes = ts.filter(t => t.reste).length;
  let o = '<div class="card" id="payc" style="position:relative">' + payHdr(ym) + (U.mpick === 'pay' ? pickerH(ym) : '') + '<div data-anim>';
  if (!ts.length) return o + '<div class="sub" style="padding:8px 0">Aucun contrat avec employeur rattaché à ' + monthName(ym) + '.</div></div>' + '<div class="pbelt">' + beltH('pay') + '</div>' + '</div>';
  o += '<div class="chips pchips"><span class="pill" style="font-size:12px;padding:5px 10px"><b>' + paid + '/' + ts.length + '</b>&nbsp;payés</span>' + (sold && !recv ? '' : '<span class="pill ok" style="font-size:12px;padding:5px 10px">reçu&nbsp;<b>' + fE(recv) + '</b></span>') + '<span class="pill amb" style="font-size:12px;padding:5px 10px">attendu&nbsp;<b>' + (approx ? '~' : '') + fE(exp) + '</b></span>' + (restes ? '<span class="pill" style="font-size:12px;padding:5px 10px">dont ' + plural(restes, 'reste') + '</span>' : '') + '</div>';
  o += '<div class="minis" data-a="payOpen" role="button" aria-label="' + (U.payOpen ? 'Replier les virements' : 'Saisir un virement') + '">' + ts.map(t => '<i class="mini-' + t.color + (t.reste ? ' mini-reste' : '') + '" title="' + esc(t.emp) + '"></i>').join('') + '</div>';
  if (U.payOpen) {
    o += payBtnH();
    // la tuile ouverte garde sa ligne : elle passe en début de ligne, sa voisine de gauche descend après elle
    const L = ts.slice(), i = L.findIndex(t => t.key === U.tileOpen);
    if (i > 0 && i % 2) L.splice(i - 1, 0, L.splice(i, 1)[0]);
    o += '<div class="tiles">' + L.map(t => t.key === U.tileOpen ? tileOpenH(t) : tileH(t)).join('') + '</div>';
  }
  else o += '<div class="legend pleg"><span><i class="mini-gris"></i>virement à saisir</span><span><i class="mini-ambre"></i>bulletin à saisir</span><span><i class="mini-rouge"></i>écart</span><span><i class="mini-vert"></i>concordant</span><span><i class="mini-reste"></i>reste</span></div>' + payBtnH();
  return o + '</div>' + '<div class="pbelt">' + beltH('pay') + '</div>' + '</div>';
}
const CAL_I = '<svg viewBox="0 0 24 24" style="width:15px;height:15px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;flex:none"><rect x="3" y="4.5" width="18" height="16.5" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/></svg>';
function monthHdr(w, ym, dark) {
  const a = dark ? '#fff' : 'var(--ink)';
  return '<div style="display:flex;align-items:center;justify-content:space-between"><span data-a="mpick" data-w="' + w + '" role="button" aria-label="Choisir le mois" style="display:inline-flex;align-items:center;gap:8px;height:38px;padding:0 14px;border-radius:999px;cursor:pointer;font:600 15px var(--txt);color:' + a + ';background:' + (dark ? 'rgba(255,255,255,.08)' : 'var(--acc-l)') + ';border:1px solid ' + (dark ? 'rgba(255,255,255,.14)' : 'transparent') + '">' + CAL_I + '<span class="mpt">' + monthYear(ym) + '</span></span>' + (w === 'home' ? '' : beltH(w, dark)) + '</div>';
}
// #196 indicateur « tapis roulant » des blocs à défilement infini (mois), version B « relais » :
// le trait passe au point voisin, puis la rangée se recentre. 9 points qui bouclent, donc sans fin.
const BELT_SW_W = new Set(['home', 'pay', 'ag', 'imp']), BELT_N = 7, BELT_S = 16, BELT_SW = {'#mc': 'home', '#payc': 'pay', '#agw': 'ag', '.agtop': 'ag', '#impw': 'imp', '#imph': 'imp'};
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
function payHdr(ym) {
  return '<div class="ct">' + titI('vir', 'Virements') + '<span class="paym" data-a="mpick" data-w="pay" role="button" aria-label="Choisir le mois" style="white-space:nowrap;flex:none;display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 10px;border-radius:999px;background:var(--acc-l);color:var(--acc-h);font:600 13px var(--txt);cursor:pointer">' + CAL_I + '<span class="mpt">contrats ' + mShort(ym) + ' ' + ym.slice(0, 4) + '</span></span></div>';
}
// tuile agrandie : détail des contrats + saisie / modification des virements, sur place
// V22.47 montant tapé dans la tuile ouverte et pas encore validé : un glissé ne doit pas le faire perdre
function tileDirty() { const t = U.tileOpen && findTile(U.tileOpen), v = L => JSON.stringify((L || []).filter(has)); return !!t && v(U.tileAmts) !== v(t.pay.amts); }
function tileOpenH(t) {
  const am = U.tileAmts && U.tileAmts.length ? U.tileAmts : [''], neu = (t.att || t.status) === 'saisir';
  let o = '<div class="tile big tx c-' + t.color + (t.reste ? ' reste' : '') + '" data-k="' + esc(t.key) + '" style="cursor:default"><div class="e"><span>' + esc(t.emp) + '</span><button class="tz" data-a="tileClose" aria-label="Fermer" style="color:var(--t2);font-size:18px;line-height:1">×</button></div>';
  o += '<div class="s">' + esc(t.label) + '</div>' + (t.att ? '<div class="sub2" style="margin-top:0">Compté comme payé : tu as marqué tout payé jusqu\'à ' + monthName(S.p.paidTo) + ' ' + S.p.paidTo.slice(0, 4) + ' (Finances › Revenus › Par mois). Tu peux noter le montant reçu.</div>' : ''); // V22.46 (#18)
  if (t.ft) { o += '<div class="sub2">ARE de ' + monthName(t.ym) + ' · ' + plural(Math.round(t.jours || 0), 'jour indemnisé', 'jours indemnisés') + '</div>' + (t.pay.recv && t.recv ? '' : (has(t.pay.avisN) ? '<div class="dl2 t"><span>ARE nette de l\'avis</span><b>' + fE(t.exp, 2) + '</b></div>' : '<div class="dl2 t"><span>ARE estimée après impôt</span><b>~' + fE(t.exp, 2) + '</b></div>' + (t.tp ? '<div class="dl2"><span>Trop-perçu déjà retiré</span><b>−' + fE(t.tp, 2) + '</b></div>' : '') + '<div class="sub2" style="margin-top:0">Le montant reçu remplace l\'estimation dans tes revenus.</div>')); } /* #149 : une fois l'ARE reçue saisie, plus d'estimation ni d'écart */
  else if (t.cs) { const b = t.bul; o += '<div class="sub2">Bulletin du ' + fD(b.d) + '</div>' + (has(b.brut) ? '<div class="dl2"><span>Brut</span><b>' + fE(num(b.brut), 2) + '</b></div>' : '') + (csAvantPas(b) ? '<div class="dl2 t"><span>Net à payer</span><b>' + fE(num(b.net), 2) + '</b></div>' : '<div class="dl2"><span>Net à payer avant impôt</span><b>' + fE(num(b.net), 2) + '</b></div><div class="dl2 t"><span>Net à payer après impôt</span><b>' + (has(b.netap) ? fE(num(b.netap), 2) : '—') + '</b></div>') + (has(b.netap) || csAvantPas(b) ? '' : '<div class="sub2" style="margin-top:0">Sans net après impôt, le montant attendu est le net avant impôt.</div>'); } /* #151 */
  else {
  o += '<div class="sub2">' + (t.reste ? 'Reste des contrats de ' + monthName(t.resteFrom) : 'Contrats de ' + monthName(t.ym)) + '</div>';
  for (const a of t.acts) { const N = nets(a); o += '<a class="dl2" data-a="tileAct" data-id="' + esc(a.id) + '"><span>' + datesPhrase(dayList(a), ymOf(a.start), true, true) + '</span><b>' + (N.zero ? 'inclus' : (has(a.netpaye) ? '' : '~') + fE(N.netpaye, 2)) + '</b></a>'; }
  o += '<div class="dl2 t"><span>Net attendu</span><b>' + (t.missing ? '~' : '') + fE(t.exp, 2) + '</b></div>';
  if (t.missing) o += '<div class="sub2" style="margin-top:0">Un net payé manque : le montant attendu est estimé.</div>';
  if (t.status === 'reste' || t.status === 'solde') { const rk = tileKey(ymAdd(t.ym, 1), t.emp, t.ym), rp = payOf(rk), rr = (rp.amts || []).reduce((s, x) => s + num(x), 0); o += '<div class="dl2 t"><span>Reste reçu en ' + monthName(ymAdd(t.ym, 1)) + '</span><b>' + (rp.recv ? fE(rr, 2) : '—') + '</b></div>'; }
  }
  o += '<div class="sub2" style="margin-top:6px">' + (am.length > 1 ? 'Virements reçus' : 'Virement reçu') + (t.reste ? ' en ' + monthName(t.ym) : '') + '</div>';
  am.forEach((v, i) => { o += '<div class="row" style="margin-top:4px"><input class="inp sp tin" inputmode="decimal" data-amt="' + i + '" aria-label="Montant reçu' + (am.length > 1 ? ' ' + (i + 1) : '') + ', en euros" value="' + esc(v) + '">' + (am.length > 1 ? '<button class="ib" data-a="tileDel" data-i="' + i + '" aria-label="Supprimer ce montant">' + I.trash + '</button>' : '') + '</div>'; });
  o += '<a class="lnk" style="font-size:13px" data-a="tileAdd">+ Ajouter un virement</a>';
  o += '<div class="row" style="margin-top:8px;gap:8px">' + (neu ? '' : '<button class="btn o s" style="height:40px" data-a="tileUnrecv" data-k="' + esc(t.key) + '">Pas encore reçu</button>') + '<span class="sp"></span><button class="btn p s" style="height:40px" data-a="tileOk" data-k="' + esc(t.key) + '">' + (neu ? 'Valider' : 'Enregistrer') + '</button></div>';
  o += (t.ft ? '' : t.cs ? '<a class="lnk" style="font-size:13px;margin-top:2px" data-a="csEdit" data-id="' + esc(t.sess.id) + '">Voir l\'attestation ›</a>' : '<a class="lnk" style="font-size:13px;margin-top:2px" data-a="tileGo" data-k="' + esc(t.key) + '">Voir les contrats dans l\'agenda ›</a>') + '</div>';
  return o;
}
function pickerH(ym) {
  const y = U.mpY || +ym.slice(0,4);
  let o = '<div class="mp"><div class="row"><button class="ib" style="width:36px;height:36px" data-a="mpY" data-d="-1" aria-label="Année précédente">' + I.left + '</button><b class="sp" style="text-align:center">' + y + '</b><button class="ib" style="width:36px;height:36px" data-a="mpY" data-d="1" aria-label="Année suivante">' + I.right + '</button></div><div class="mg">';
  for (let k = 0; k < 12; k++) { const m = y + '-' + String(k + 1).padStart(2, '0'); o += '<button data-a="mpM" data-m="' + m + '" class="' + (m === ym ? 'on' : '') + '">' + MOISC[k] + '</button>'; }
  return o + '</div></div>';
}
function tileH(t) {
  const n = t.acts.length;
  let l2;
  if (t.recv && t.ft) l2 = fC(t.recv);
  else if (t.recv && t.cs) l2 = fC(t.recv) + ' <span>/ ' + (t.missing ? '~' : '') + fE(t.exp, 2) + '</span>';
  else if (t.recv) l2 = fC(t.recv) + ' <span>/ ' + (t.missing ? '~' : '') + fE(t.exp, 2) + '</span>';
  else l2 = (t.missing ? '~' : '') + fC(t.exp) + ' <span>attendus</span>';
  let s = '';
  if (['saisir', 'montant', 'bulletin', 'reste', 'ecart', 'solde', 'ok'].includes(t.status)) s = t.label;
  if (t.status === 'reste' && t.recv) s = fE(t.recv, 2) + ' reçus en ' + mShort(t.ym) + ' · ' + t.label;
  if (t.status === 'solde') s = fE(t.exp, 2) + ' reçus en 2 fois · ' + t.label;
  if (t.ft) s = 'ARE de ' + monthName(t.ym) + ' · ' + t.label;
  if (t.cs) s = 'bulletin du ' + fD(t.bul.d) + ' · ' + t.label;
  if (t.reste) s = 'reste ' + mShort(t.resteFrom) + (t.att ? ' · payé ✓' : t.status === 'saisir' ? ' · virement à saisir' : t.status === 'ok' ? ' · reçu ✓' : ' · ' + t.label);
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
  const mx = Math.max(1, ...vals.map(v => v.d + v.p + (v.n || 0))), tn = vals.reduce((s, v) => s + (v.n || 0), 0);
  const td = vals.reduce((s, v) => s + v.d, 0), tp = vals.reduce((s, v) => s + v.p, 0);
  let o = '<div class="card"><div class="ct">' + titI('hrs', 'Heures · ' + (info.R0 ? 'droit en cours' : '12 mois')) + '</div><div class="sub" style="margin:-6px 0 8px">' + fN(td) + ' h effectuées' + (tp ? ' + ' + fN(tp) + ' h prévues' : '') + ' · <span style="white-space:nowrap">' + mShort(months[0]) + ' ' + months[0].slice(0,4) + ' → ' + mShort(months[11]) + ' ' + months[11].slice(0,4) + '</span></div><div class="hbars">';
  const HATCH = 'repeating-linear-gradient(135deg,var(--hat1) 0 2px,var(--hat2) 2px 5px)';
  for (const v of vals) { const t = v.d + v.p, n = v.n >= .5 ? v.n : 0, T = t + n; o += '<div class="b">' + (t >= .5 ? '<div class="lb">' + fN(t) + '</div>' : '') + '<div class="st" style="height:' + (T / mx * 84) + '%">' + (v.d ? '<i style="display:block;background:var(--ink);height:' + (v.d / T * 100) + '%"></i>' : '') + (v.p ? '<i style="display:block;background:var(--pale);height:' + (v.p / T * 100) + '%"></i>' : '') + (n ? '<i title="' + fN(n) + ' h non retenues" style="display:block;background:' + HATCH + ';height:' + (n / T * 100) + '%"></i>' : '') + '</div></div>'; }
  o += '</div><div class="xl">' + months.map(m => '<span' + (m === CURYM ? ' style="color:var(--acc);font-weight:700"' : '') + '>' + monthName(m)[0].toUpperCase() + '</span>').join('') + '</div>';
  o += '<div class="legend"><span><i style="background:var(--ink)"></i>effectuées</span><span><i style="background:var(--pale)"></i>prévues</span>' + (tn >= .5 ? '<span><i style="background:' + HATCH + '"></i>non retenues (' + fN(tn) + ' h)</span>' : '') + '</div></div>';
  return o;
}

// Bandeau sans Google Drive : en alerte tant qu'aucun fichier de sauvegarde n'a été enregistré depuis 7 jours, sinon une seule ligne
// V25.6 iPhone, iPad et Safari sur Mac, appli pas installée : le navigateur efface tout seul les données d'un site pas ouvert pendant 7 jours d'utilisation (webkit.org/blog/10218)
const efface7 = () => { const s = instState(); return !s.standalone && (s.ios || s.br === 'pc-safari') ? (s.br === 'ios-autre' ? 'Ton navigateur' : 'Safari') : ''; };
function offH() {
  const lf = S.p.lastFile, n = lf ? Math.round(TODAY - D(lf)) : null, q = n < 1 ? "aujourd'hui" : n === 1 ? 'hier' : 'il y a ' + n + ' jours';
  if (lf && n <= 7) return '<div class="offb ok"><div class="sp"><b>Sans Google Drive</b><span>Fichier de sauvegarde enregistré ' + q + '</span></div><button class="go" data-a="login">Connecter</button></div>';
  const nv = efface7();
  return '<div class="offb al" role="alert"><div class="oft"><span class="ic-w">⚠</span><div class="sp"><b>' + (nv ? nv + ' peut effacer 507' : 'Vider le navigateur efface aussi 507') + '</b><span>' + (nv ? 'Si tu l\'utilises 7 jours sans ouvrir 507, il efface tous tes contrats. Vider le navigateur les efface aussi.' : 'Si tu effaces ses données (cookies, données de sites), tous tes contrats disparaissent de l\'appli.') + '</span><span class="ofd">' + (lf ? 'Dernier fichier de sauvegarde : ' + q : 'Aucune sauvegarde pour le moment') + '</span></div></div><div class="ofb"><button class="go" data-a="login">Connecter Google Drive</button><button class="go b" data-a="secFichier">Enregistrer un fichier</button></div></div>';
}
