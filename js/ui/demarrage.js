'use strict'; // 507 · Interface : boot(), suggestions de saisie, écran PC/paysage, sélecteur de mois, glissés, fichiers, installer l'appli, Congés Spectacles et avis FT (formulaires) (voir CARTE.md)
// ===================================================================
// DÉMARRAGE
// ===================================================================
// #92 liste de suggestions propre à l'appli (remplace la liste native du téléphone)

const sugNorm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function sugClose() { document.querySelectorAll('.sug').forEach(x => x.remove()); }
function sugShow(inp) {
  sugClose();
  const all = SUGS[inp.dataset.sug] || [], q = sugNorm(inp.value.trim());
  let L = q ? all.filter(n => sugNorm(n).includes(q) && sugNorm(n) !== q) : all.slice();
  if (q) L.sort((a, b) => (sugNorm(b).startsWith(q) ? 1 : 0) - (sugNorm(a).startsWith(q) ? 1 : 0));
  if (!L.length) return;
  const box = document.createElement('div'); box.className = 'sug';
  const it = n => '<button type="button" data-v="' + esc(n) + '">' + esc(n) + '</button>', r = q ? 0 : all.rec || 0; // V22.46 (#11) récents d'abord
  box.innerHTML = r ? '<div class="sugh">Récents</div>' + L.slice(0, r).map(it).join('') + '<div class="sugh">Les autres, de A à Z</div>' + L.slice(r).map(it).join('') : L.map(it).join('');
  const host = inp.parentElement; host.style.position = 'relative'; host.appendChild(box);
  box.addEventListener('pointerdown', e => {
    const b = e.target.closest('button'); if (!b) return; e.preventDefault();
    inp.value = b.dataset.v; sugClose();
    inp.dispatchEvent(new Event('input', {bubbles: true})); inp.dispatchEvent(new Event('change', {bubbles: true}));
  });
  box.addEventListener('mousedown', e => e.preventDefault());
}
// #109 flèches PC (style B) : pastilles rondes autour du mois et des points du carrousel
const PCL = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>', PCR = PCL.replace('M15 6l-6 6 6 6', 'M9 6l6 6-6 6');
function pcArrows() {
  document.querySelectorAll('#page [data-a=mpick]').forEach(pill => {
    if (pill.parentElement.classList.contains('pcaw')) return;
    const w = pill.dataset.w, wrap = document.createElement('span'); wrap.className = 'pcaw' + (pill.closest('.dark') ? ' dk' : '');
    pill.replaceWith(wrap);
    wrap.insertAdjacentHTML('beforeend', '<button class="pcarw" data-a="pcArw" data-w="' + w + '" data-d="-1" aria-label="Mois précédent">' + PCL + '</button>');
    wrap.appendChild(pill);
    wrap.insertAdjacentHTML('beforeend', '<button class="pcarw" data-a="pcArw" data-w="' + w + '" data-d="1" aria-label="Mois suivant">' + PCR + '</button>');
  });
  const car = document.querySelector('#car'); const dots = car && car.parentNode.querySelector('.dots');
  if (dots && !dots.querySelector('.pcarw')) {
    dots.insertAdjacentHTML('afterbegin', '<button class="pcarw" data-a="pcCar" data-d="-1" aria-label="Précédent">' + PCL + '</button>');
    dots.insertAdjacentHTML('beforeend', '<button class="pcarw" data-a="pcCar" data-d="1" aria-label="Suivant">' + PCR + '</button>');
  }
}
// #104 touche Entrée = valider la saisie
document.addEventListener('keydown', e => {
  const t = e.target;
  if (!t || t.tagName !== 'INPUT' || e.isComposing) return;
  const box = t.parentElement && t.parentElement.querySelector('.sug');
  if (box && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
    const bs = [...box.querySelectorAll('button')], i = bs.findIndex(b => b.classList.contains('on'));
    const j = e.key === 'ArrowDown' ? Math.min(bs.length - 1, i + 1) : Math.max(0, i - 1);
    bs.forEach((b, k) => b.classList.toggle('on', k === j)); if (bs[j]) bs[j].scrollIntoView({block: 'nearest'}); e.preventDefault(); return;
  }
  if (e.key === 'Escape' && box) { sugClose(); return; }
  if (e.key !== 'Enter' || ['checkbox', 'radio', 'button', 'submit'].includes(t.type)) return;
  e.preventDefault();
  if (t.dataset.f === 'tpm') { t.blur(); return; } // heure saisie dans la liste : Entrée valide l'heure, sans enregistrer la fiche
  if (box) { const on = box.querySelector('button.on'); sugClose(); if (on) { t.value = on.dataset.v; t.dispatchEvent(new Event('input', {bubbles: true})); t.dispatchEvent(new Event('change', {bubbles: true})); return; } }
  const tile = t.closest('.tile'), lay = t.closest('[data-layer]');
  const btn = (tile && tile.querySelector('[data-a=tileOk]')) || (lay && lay.querySelector('.ft .btn.p:not([disabled])'));
  t.blur();
  if (btn) setTimeout(() => btn.click(), 0);
});
document.addEventListener('focusin', e => { const t = e.target; if (t && t.dataset && t.dataset.sug) sugShow(t); });
document.addEventListener('input', e => { const t = e.target; if (t && t.dataset && t.dataset.sug && document.activeElement === t) sugShow(t); });
document.addEventListener('focusout', e => { const t = e.target; if (t && t.dataset && t.dataset.sug) setTimeout(() => { if (document.activeElement !== t) sugClose(); }, 120); });
// #82 mise en page proportionnelle à la largeur de l'écran (référence 390 px). V22.46 (#7) jamais réduite à partir de 360 px (beaucoup de téléphones Android), seulement agrandie ; plus étroit : à partir de 360
function rotSide() { const o = screen.orientation, a = o && typeof o.angle === 'number' ? o.angle : typeof window.orientation === 'number' ? window.orientation : 0; document.body.dataset.rot = ((a % 360) + 360) % 360 === 270 ? 'l' : 'r'; } // paysage : la barre de menus suit le bas du téléphone (à droite s'il a tourné vers la gauche, à gauche s'il a tourné vers la droite)
const PC_EC = ' and (min-device-width:521px) and (min-device-height:521px)', PC_MQ = '(min-width:1000px)' + PC_EC + ',(min-width:840px) and (min-height:521px)' + PC_EC; // même seuil que la version PC de css/app.css (V22.15) ; jamais sur un écran de téléphone, même si la page se croit large
// Au réveil, certains téléphones (Samsung S23) ignorent la balise viewport et donnent à la page une largeur d'ordinateur (980 px au lieu de 360). telLarge : largeur que la page devrait avoir ; telTrop : combien de fois elle est trop large (1 = normal)
const telLarge = () => { const a = screen.width || 0, b = screen.height || 0, o = screen.orientation, t = o && o.type ? o.type.startsWith('landscape') : Math.abs(window.orientation || 0) === 90; return t ? Math.max(a, b) : Math.min(a, b); };
const telTrop = () => { const c = Math.min(screen.width || 0, screen.height || 0), k = c && c < 521 ? (window.innerWidth || 0) / telLarge() : 1; return k > 1.1 ? k : 1; };
function fitZoom() { const iw = window.innerWidth || 390, sc = Math.min(screen.width || iw, screen.height || iw), pc = !!(window.matchMedia && matchMedia(PC_MQ).matches), w = pc ? iw : Math.min(iw, sc), z = pc ? 1 : w >= 360 ? Math.max(1, Math.min(1.08, w / 390)) : Math.max(.82, w / 360); const k = telTrop(); document.documentElement.style.setProperty('--tl', String(k)); const zp = String(Math.round(z * k * 1000) / 1000); document.body.style.zoom = zp; document.documentElement.style.setProperty('--zp', zp); } // paysage : le côté court de l'écran, pour garder la taille du texte du portrait
// V24.70 bulles et voiles posés hors du body : agrandis d'autant quand la page est trop large. Rend k ; les positions mesurées se divisent par k (rectK)
const horsCorps = el => { const k = telTrop(); el.style.zoom = k > 1 ? String(k) : ''; return k; };
const rectK = (e, k) => { const r = e.getBoundingClientRect(); return k === 1 ? r : {left: r.left / k, right: r.right / k, top: r.top / k, bottom: r.bottom / k, width: r.width / k, height: r.height / k}; };
function reFit() {
  const m = document.querySelector('meta[name=viewport]'), c = m && m.getAttribute('content'), pc = !!(window.matchMedia && matchMedia(PC_MQ).matches);
  if (m && telTrop() > 1) m.setAttribute('content', c.replace(/width=[^,]+/, 'width=' + telLarge())); // page trop large : largeur imposée en chiffres, gardée jusqu'à la prochaine rotation (vpNormal) ; si le téléphone l'ignore aussi, fitZoom agrandit la page d'autant
  else if (m && (!pc || document.documentElement.clientWidth > (screen.width || 1e9) + 2)) { m.setAttribute('content', c + ', maximum-scale=1'); requestAnimationFrame(() => m.setAttribute('content', c)); } // le navigateur recalcule la largeur de la page
  const z = document.body.style.zoom; fitZoom(); rotSide(); if (document.body.style.zoom !== z) { fitCarousel(); }
  if (document.documentElement.scrollLeft || document.body.scrollLeft) { document.documentElement.scrollLeft = 0; document.body.scrollLeft = 0; }
}
const vpNormal = () => { const m = document.querySelector('meta[name=viewport]'); if (m) m.setAttribute('content', m.getAttribute('content').replace(/width=[^,]+/, 'width=device-width')); };
function boot() {
  fitZoom(); rotSide(); if (telTrop() > 1) reFit();
  const tourne = () => { rotSide(); vpNormal(); };
  if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', tourne); else window.addEventListener('orientationchange', tourne);
  if (TEST) { adopt(null); document.documentElement.classList.add('test'); renderPage(); minimaFetch(); raccourci(); maybeWelcome(); return; } // ni synchro, ni Drive, ni page de connexion
  syLoad(secOuvre()); prevGet(); ecrit(); // V24.5 données illisibles ou absentes : voir secours.js
  renderPage(); secRetrouve().catch(() => {});
  if (driveOn()) raccourci(); // sinon après la page de connexion (gateCheck)
  if (redirApp() && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); // V24.5 appli installée : le téléphone garde ses données même s'il manque de place
  const tick = () => { const m = taxDef(); if (refreshToday()) { if (taxDef() !== m) U.taxYm = null; /* V24.3 le 15, la page Impôts passe au nouveau mois */ CACHE = CAPC = null; fondRender(); } };
  setInterval(tick, 60000);
  window.addEventListener('focus', tick);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  window.addEventListener('resize', () => { fitZoom(); rotSide(); fitCarousel(); if (U.page === 'droits') { U.dtFrom = null; slideSeg(); } const rc = $('#rcar'); if (rc) rc.scrollLeft = (U.revSl || 0) * rc.clientWidth; });
  // V22.18 (#9) retour dans l'appli après un moment en arrière-plan : le téléphone peut donner une largeur fausse le temps de se réveiller (page dézoomée) → on réapplique le viewport et la taille, plusieurs fois
  const wake = () => { if (document.hidden) return; [0, 250, 900, 2000].forEach(t => setTimeout(reFit, t)); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); }); window.addEventListener('pagehide', saveNow); // V22.41 rien de perdu si l'appli se ferme juste après une saisie
  document.addEventListener('visibilitychange', wake); window.addEventListener('pageshow', wake); window.addEventListener('focus', wake);
  window.addEventListener('resize', () => setTimeout(reFit, 400));
  if ('serviceWorker' in navigator && location.protocol !== 'file:') majInit();
  cloudInit().finally(gateCheck);
  minimaFetch(); // #210
  maybeWelcome();
}
// V24.8 raccourcis de l'icône (« shortcuts » de manifest.webmanifest) : 507 s'ouvre avec ?go=contrat, horaires ou virement.
// La demande est retirée de l'adresse et gardée 3 minutes au plus, le temps d'un passage par la connexion Google
const RACC = {fait: false};
function raccLit() {
  try {
    const u = new URLSearchParams(location.search), k = u.get('go');
    if (k) { u.delete('go'); const q = u.toString(); history.replaceState(history.state, '', location.pathname + (q ? '?' + q : '') + location.hash); sessionStorage.setItem('507-go', k + '|' + Date.now()); }
    const [g, t] = (sessionStorage.getItem('507-go') || '').split('|'); return Date.now() - t < 18e4 ? g : '';
  } catch (e) { return ''; }
}
function raccourci() {
  if (RACC.fait || document.getElementById('gate') || LAYERS.length) return;
  const g = raccLit(), fini = () => { try { sessionStorage.removeItem('507-go'); } catch (e) {} }; if (!g) return;
  RACC.fait = true;
  if (g === 'contrat') { fini(); return openFiche(null); }
  if (g === 'horaires') {
    fini(); const L = jourActs(TODAY), a = L.find(x => !dayInfo(x, dayList(x).indexOf(TODAY), 0)) || L[0]; // le premier contrat du jour sans horaires
    if (a) return globalAct('jourHor', {dataset: {id: a.id, d: String(TODAY)}});
    globalAct('agNew', {dataset: {d: String(TODAY)}}); return toast('Aucun contrat aujourd\'hui : ajoute-le d\'abord', 4000);
  }
  if (g === 'virement') { // gardé 10 s : une reconnexion à Google recharge la page
    setTimeout(fini, 1e4); if (!U.payOpen) { paySet(true); renderPage(); }
    const c = $('#payc'); if (c) window.scrollTo(0, Math.max(0, c.getBoundingClientRect().top + window.scrollY - 12));
  }
}
// V24.5 NOUVELLE VERSION : l'appli s'ouvre avec celle de l'appareil, la nouvelle se prépare derrière (sw.js). Une fois prête, elle s'affiche si rien n'a été
// touché depuis l'ouverture ou le retour dans l'appli (sur l'Accueil : c'est là que l'appli se rouvre) ; sinon le bandeau « Mettre à jour » reste en haut de l'Accueil (V24.60). Une seule fois par version, pour ne jamais recharger en boucle.
const MAJ = {v: '', touche: false, vu: Date.now()};
function majOuvre(seul) {
  if (seul) {
    if (!MAJ.v || MAJ.touche || U.page !== 'home' || LAYERS.length || TOUR || saveT || CLOUD.part || document.hidden) return false;
    try { if (sessionStorage.getItem('507-maj') === MAJ.v) return false; sessionStorage.setItem('507-maj', MAJ.v); } catch (e) { return false; }
  }
  saveNow(); location.reload(); return true;
}
const majH = () => '<div class="majb" role="status"><div class="sp"><b>Une nouvelle version de 507 est prête</b><span>Tes données sont gardées.</span></div><button class="go" data-a="majGo">Mettre à jour</button></div>';
// posé sans redessiner l'Accueil : une saisie en cours (virement, horaires) n'est pas perdue
function majBande() {
  const h = $('#page .hello'); if (U.page !== 'home' || !h || TEST || secAlerteH() || $('#page .majb')) return;
  const n = h.nextElementSibling; if (n && n.matches('.offb,.instb,.brf')) n.remove();
  h.insertAdjacentHTML('afterend', majH());
}
function majInit() {
  const sw = navigator.serviceWorker; let reg = null;
  sw.register('./sw.js', {scope: './'}).then(r => { reg = r; }).catch(() => {});
  sw.addEventListener('message', e => {
    const v = e.data && e.data.version; if (!v || v === APP_V) return;
    MAJ.v = v; if (majOuvre(true)) return;
    majBande(); // V24.64 le bandeau seul, sans message en bas
  });
  // appli restée ouverte : le navigateur ne cherche pas de lui-même
  const cherche = min => { if (reg && !document.hidden && navigator.onLine !== false && Date.now() - MAJ.vu > min * 6e4) { MAJ.vu = Date.now(); reg.update().catch(() => {}); } };
  setInterval(cherche, 6e4, 15); addEventListener('online', () => cherche(1));
  for (const t of ['pointerdown', 'keydown']) document.addEventListener(t, () => { MAJ.touche = true; }, true);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    MAJ.touche = false; setTimeout(majOuvre, 1500, true); // 1,5 s : un fichier choisi hors de l'appli a le temps d'arriver
    cherche(5);
  });
}
// V21 sélecteur de mois : changer d'année le garde ouvert, l'année et les mois glissent dans le sens du changement (flèches ou glissé)
function fxSlide(els, d) { if (RM()) return; for (const el of els) if (el) el.animate([{transform: 'translateX(' + d * 28 + 'px)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)'}); }
function mpYGo(d) {
  if (!U.mpick) return;
  U.mpY = (U.mpY || +pickCur(U.mpick).slice(0,4)) + d;
  const mp = document.querySelector('#page .mp'); if (!mp) return renderPage();
  const n = document.createElement('div'); n.innerHTML = pickerH(pickCur(U.mpick));
  mp.querySelector('.row b').textContent = U.mpY; mp.querySelector('.mg').replaceWith(n.querySelector('.mg'));
  fxSlide([mp.querySelector('.row b'), mp.querySelector('.mg')], d);
}
{ let sx = null, sy = 0; // glissé horizontal dans le sélecteur de mois = année voisine ; dans le calendrier d'une fiche = mois voisin (V22.47 : flèches comprises)
  document.addEventListener('pointerdown', e => { const g = e.target.closest && e.target.closest('.mp, .sheet .calh, .sheet .cal.fin'); sx = g ? e.clientX : null; sy = e.clientY; }, true);
  document.addEventListener('pointerup', e => { if (sx == null) return; const dx = e.clientX - sx, dy = e.clientY - sy; sx = null; if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const d = dx < 0 ? 1 : -1; if (e.target.closest && e.target.closest('.mpf')) { const b = document.querySelector('.mpf [data-a="moY"][data-d="' + d + '"]'); SWIPED = 0; if (b) b.click(); SWIPED = Date.now(); return; } // V24.1 calendrier des mois dans une fenêtre
    if (e.target.closest && e.target.closest('.mp')) { SWIPED = Date.now(); return mpYGo(d); }
    const nav = document.querySelector('.cna[data-d="' + d + '"]'); SWIPED = 0; if (nav) nav.click(); SWIPED = Date.now(); }, true); // SWIPED après : sinon il bloque aussi ce clic-là
}
function monthGo(w, d) { if (w === 'tax') { U.taxYm = ymAdd(taxCur(), d); return renderPage(); } /* V24.3 flèches de l'ordinateur : elles changeaient le mois des virements */ pillCap(w); if (w === 'imp') U.impYm = ymAdd(U.impYm || ymAdd(CURYM, -1), d); else if (w === 'home') U.homeYm = ymAdd(U.homeYm || CURYM, d); else if (w === 'ag') { U.agYm = ymAdd(U.agYm || CURYM, d); U.agHi = null; } else { U.payYm = ymAdd(U.payYm || payDefYm(), d); U.tileOpen = null; } U.anim = d > 0 ? 'R' : 'L'; U.animW = w; renderPage(); runAnim(); }
function runAnim() { if (U.anim) pillAnim(U.animW, U.anim === 'R' ? 1 : -1); if (U.anim && BELT_SW_W.has(U.animW)) { const b = beltOf(U.animW), d = U.anim === 'R' ? 1 : -1; if (U.beltDone) { U.beltDone = false; beltSet(b, 0, d * BELT_S); beltRecenter(b, d); } else beltTo(b, {p: d * BELT_S}, 170, () => beltRecenter(b, d)); } const box = document.querySelector(U.animW === 'home' ? '#mc' : U.animW === 'ag' ? '#agw' : U.animW === 'droits' ? '#dw' : U.animW === 'reg' ? '#rw' : U.animW === 'imp' ? '#impw' : '#payc'); if (box) (box.matches('[data-anim]') ? [box] : box.querySelectorAll('[data-anim]')).forEach(e => { e.classList.remove('anR', 'anL'); void e.offsetWidth; e.classList.add(U.anim === 'R' ? 'anR' : 'anL'); }); U.anim = null; }
const pickCur = w => w === 'imp' ? (U.impYm || ymAdd(CURYM, -1)) : w === 'tax' ? taxCur() : w === 'home' ? (U.homeYm || CURYM) : w === 'ag' ? (U.agYm || CURYM) : (U.payYm || payDefYm());
// V22.47 un glissé part de n'importe où, même d'un bouton ou d'un lien (l'appui est alors ignoré : SWIPED). Restent à part : le sélecteur de mois, qui a son propre glissé,
// un curseur, un champ en cours de saisie, et la tuile ouverte tant qu'un montant tapé n'est pas validé.
function swipeOk(e) {
  const t = e.target, f = t.closest('input,select,textarea');
  if (t.closest('.mp') || (f && (f.type === 'range' || f === document.activeElement || e.pointerType === 'mouse'))) return false;
  return !(t.closest('.tile.big') && tileDirty());
}
const swipeMin = e => e.target.closest('button,a,[data-a]') ? 14 : 9; // un appui un peu tremblé sur un bouton reste un appui
// glissement : le contenu suit le doigt, puis part vers le mois voisin (ou revient en place)
function bindSwipe(sel, fn, move) {
  const c = document.querySelector(sel); if (!c || c.dataset.sw) return; c.dataset.sw = 1;
  let x0 = null, y0 = 0, dx = 0, drag = false, min = 10, T = [];
  const belt = () => BELT_SW[sel] ? beltOf(BELT_SW[sel]) : null;
  const targets = () => move ? [...document.querySelectorAll(move)] : c.matches('[data-anim]') ? [c] : [...c.querySelectorAll('[data-anim]')];
  c.addEventListener('pointerdown', e => { if (!swipeOk(e)) return; x0 = e.clientX; y0 = e.clientY; dx = 0; drag = false; min = swipeMin(e); });
  c.addEventListener('pointermove', e => {
    if (x0 == null) return; dx = e.clientX - x0;
    if (!drag) { if (Math.abs(dx) < min || Math.abs(dx) < Math.abs(e.clientY - y0) * 1.2) { if (Math.abs(e.clientY - y0) > 12) x0 = null; return; } drag = true; document.documentElement.style.userSelect = 'none'; try { getSelection().removeAllRanges(); } catch (er) {} T = targets(); T.forEach(t => { t.classList.remove('anR', 'anL'); t.style.transition = 'none'; }); try { c.setPointerCapture(e.pointerId); } catch (er) {} }
    const w = c.offsetWidth || 1; T.forEach(t => { t.style.transform = 'translateX(' + dx + 'px)'; t.style.opacity = String(1 - Math.min(.6, Math.abs(dx) / w)); });
    const b = belt(); if (b) { cancelAnimationFrame(b._raf); beltSet(b, 0, Math.max(-1, Math.min(1, -dx / (w * .5))) * BELT_S); } // le trait suit le doigt vers le point voisin
  });
  const end = () => {
    if (x0 == null) return; x0 = null; if (!drag) return; drag = false; SWIPED = Date.now(); document.documentElement.style.userSelect = '';
    const w = c.offsetWidth || 1, go = Math.abs(dx) > Math.min(80, w * .22);
    const b = belt();
    if (go && RM()) { if (b) U.beltDone = true; return fn(dx < 0 ? 1 : -1); }
    if (go) { T.forEach(t => { t.style.transition = 'transform .16s ease-in, opacity .16s ease-in'; t.style.transform = 'translateX(' + (dx < 0 ? -w : w) * .6 + 'px)'; t.style.opacity = '0'; }); if (b) beltTo(b, {p: (dx < 0 ? 1 : -1) * BELT_S}, 150); setTimeout(() => { if (b) U.beltDone = true; fn(dx < 0 ? 1 : -1); }, 150); }
    else { T.forEach(t => { t.style.transition = 'transform .25s cubic-bezier(.2,.8,.2,1), opacity .25s'; t.style.transform = ''; t.style.opacity = ''; }); if (b) beltTo(b, {p: 0}, 250); }
  };
  c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
  c.addEventListener('selectstart', e => { if (x0 != null) e.preventDefault(); });
}
let SWIPED = 0;
document.addEventListener('click', e => { if (Date.now() - SWIPED < 300) { e.stopPropagation(); e.preventDefault(); } }, true);
document.addEventListener('input', e => { const i = e.target.dataset && e.target.dataset.amt; if (i != null) { U.tileAmts[+i] = e.target.value; } });
function setCar(i) { U.car = i; const c = document.querySelector('#car'); if (!c) return renderPage(); c.querySelector('.tr').style.transform = 'translateX(' + (-i * 100) + '%)'; c.parentNode.querySelectorAll('.dots button:not(.pcarw)').forEach((b, k) => b.classList.toggle('on', k === i)); const P = c.querySelectorAll('.sl'); P.forEach((s, k) => { s.inert = k !== i; }); /* V24.7 pages cachées : ni touche Tab, ni lecteur d'écran */ if (P[i]) c.style.height = P[i].offsetHeight + 'px'; }
function flipRender(fn) {
  if (RM()) return fn(); // V24.7 « réduire les animations » du téléphone
  const before = {}; document.querySelectorAll('.tile').forEach(t => before[t.dataset.k] = t.getBoundingClientRect());
  fn();
  document.querySelectorAll('.tile').forEach(t => { const b = before[t.dataset.k], a = t.getBoundingClientRect(); if (!b) { t.animate([{opacity: 0}, {opacity: 1}], 250); return; }
    const k = ZK(t); t.animate([{transformOrigin: 'top left', transform: 'translate(' + (b.left - a.left) * k + 'px,' + (b.top - a.top) * k + 'px) scale(' + (b.width / a.width) + ',' + (b.height / a.height) + ')'}, {transformOrigin: 'top left', transform: 'none'}], {duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)'}); });
}
window.__app = {get S() { return S; }, get SY() { return SY; }, changed: () => changed(), sync: () => cloudSync(), get CLOUD() { return CLOUD; }, restoreNow: o => { adopt(o); syncResetAll(); changed(); }, wipeNow: () => { adopt({}); syncResetAll(); changed(); }, heuresRet, heuresOf, pAt, paramList, get MINIMA() { return MINIMA; }, calc: () => calc(), calcBrut, openFiche, openHist, setToday: s => { setToday(s); CACHE = CAPC = null; renderAll(); }, toggleChk, render: () => { CACHE = CAPC = null; renderAll(); }, alerts, isPlanned, blankAct, tilesForMonth};

// ---------- #145 fichiers : enregistrer / ouvrir ----------
function bkName() { return '507-sauvegarde-' + DS(TODAY) + '.json'; }
async function saveFile(name, data, type, direct) { // direct : fichier téléchargé tout de suite, sauf sur iPhone et iPad, où l'appli installée ne sait pas télécharger
  const blob = new Blob([data], {type});
  // sur téléphone : menu Partager (Fichiers, Drive, mail…) ; sinon téléchargement
  try { const f = new File([blob], name, {type}); const st = instState(); if ((direct ? st.ios : st.mobile) && navigator.canShare && navigator.canShare({files: [f]})) { await navigator.share({files: [f], title: name}); return true; } }
  catch (e) { if (e && e.name === 'AbortError') return false; }
  const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); return true;
}
function pickFile(accept, onText) {
  const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.style.display = 'none';
  i.onchange = () => { const f = i.files && i.files[0]; i.remove(); if (!f) return; const r = new FileReader(); r.onload = () => onText(String(r.result || '')); r.readAsText(f); };
  document.body.appendChild(i); i.click();
}
// ---------- #136 installer l'appli (bannière d'accueil + page d'aide selon le navigateur) ----------
let INSTP = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); INSTP = e; if (U.page === 'home' && !LAYERS.length) fondRender(); for (const L of LAYERS) if (L.inst) drawLayer(L); });
window.addEventListener('appinstalled', () => { INSTP = null; try { localStorage.setItem('507-inst-hide', '1'); } catch (e) {} renderPage(); });
function instState() {
  const ua = navigator.userAgent || '', ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), android = /Android/i.test(ua);
  const standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  let br = 'autre';
  if (ios) br = /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua) ? 'ios-autre' : 'safari';
  else if (android) br = /SamsungBrowser/.test(ua) ? 'samsung' : /Firefox/.test(ua) ? 'firefox' : /EdgA|OPR|YaBrowser/.test(ua) ? 'android-autre' : /Chrome/.test(ua) ? 'chrome' : 'android-autre';
  else br = /Edg\//.test(ua) ? 'pc-edge' : /OPR\/|Firefox/.test(ua) ? 'autre' : /Chrome\//.test(ua) ? 'pc-chrome' : /Safari\//.test(ua) && /Mac/.test(ua) ? 'pc-safari' : 'autre'; // V24.7 ordinateur
  let hide = false; try { hide = localStorage.getItem('507-inst-hide') === '1'; } catch (e) {}
  return {ios, android, mobile: ios || android, standalone, br, hide, tab: ios && !/iPhone|iPod/.test(ua), v: +((ua.match(/Version\/(\d+)/) || [])[1] || 0)}; // v : version de Safari, donc d'iOS
}
function instBanner() { const s = instState(); return s.mobile && !s.standalone && !s.hide; }
const SHARE_I = '<svg viewBox="0 0 24 24" class="ic"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 12v8h14v-8"/></svg>', DOTS_I = '<svg viewBox="0 0 24 24" class="ic"><circle cx="12" cy="5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="19" r="1.4"/></svg>', ADD_I = '<svg viewBox="0 0 24 24" class="ic"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
const LIGNES_I = '<svg viewBox="0 0 24 24" class="ic"><path d="M5 7h14M5 12h14M5 17h9"/></svg>', POINTS_I = '<svg viewBox="0 0 24 24" class="ic"><circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/></svg>', ECRAN_I = '<svg viewBox="0 0 24 24" class="ic"><path d="M20 12v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h7M9 20h6M17 3v7M14 7.5l3 3 3-3"/></svg>', FICH_I = '<svg viewBox="0 0 24 24" class="ic"><path d="M4 5h16M7 9h10M7 13h10M7 17h6"/></svg>';
// V24.7 mêmes étapes que la vidéo d'installation : le bouton de Safari a changé de place avec iOS 26, puis iOS 27
const safariBtn = () => { const {tab, v} = instState();
  return tab ? [SHARE_I, 'Touche le bouton <b>Partager</b>, en haut de l\'écran (carré avec une flèche vers le haut).'] : v >= 27 ? [LIGNES_I, 'Touche <b>les trois traits</b>, à gauche de l\'adresse, puis <b>« Partager »</b>.']
    : v === 26 ? [POINTS_I, 'Touche <b>les trois points</b>, à droite de l\'adresse, puis <b>« Partager »</b>.'] : [SHARE_I, 'Touche le bouton <b>Partager</b>, en bas de l\'écran (carré avec une flèche vers le haut).']; };
const INST_STEPS = {
  get safari() { return ['Dans Safari', [safariBtn(), [ADD_I, 'Fais défiler et choisis <b>« Sur l\'écran d\'accueil »</b>.'], [I.check, 'Laisse <b>« Ouvrir comme app web »</b> activé, puis touche <b>« Ajouter »</b> : 507 apparaît avec tes applis.']],
    instState().tab ? '' : 'Bouton introuvable ? Sa place dépend de la version de l\'iPhone. iOS 27 : trois traits à gauche de l\'adresse. iOS 26 : trois points à droite. Avant : carré avec une flèche, en bas de l\'écran.']; },
  'ios-autre': ['Sur iPhone', [[SHARE_I, 'Touche le bouton <b>Partager</b> (carré avec une flèche vers le haut), dans la barre d\'adresse ou le menu.'], [ADD_I, 'Choisis <b>« Sur l\'écran d\'accueil »</b>.'], [I.check, 'Touche <b>« Ajouter »</b> : 507 apparaît avec tes applis.']]],
  chrome: ['Dans Chrome', [[DOTS_I, 'Touche le menu <b>⋮</b> en haut à droite.'], [ADD_I, 'Choisis <b>« Installer et créer un raccourci »</b> (selon la version : « Installer l\'application » ou « Ajouter à l\'écran d\'accueil »).'], [I.check, 'Touche <b>« Installer »</b> : 507 apparaît avec tes applis.']]],
  samsung: ['Dans Samsung Internet', [[DOTS_I, 'Touche le menu <b>≡</b> en bas à droite.'], [ADD_I, 'Choisis <b>« Ajouter la page à »</b> puis <b>« Écran d\'accueil »</b>.'], [I.check, 'Touche <b>« Ajouter »</b> : 507 apparaît avec tes applis.']]],
  firefox: ['Dans Firefox', [[DOTS_I, 'Touche le menu <b>⋮</b>.'], [ADD_I, 'Choisis <b>« Installer »</b> ou <b>« Ajouter à l\'écran d\'accueil »</b>.'], [I.check, 'Confirme : 507 apparaît avec tes applis.']]],
  'pc-chrome': ['Dans Chrome, sur ordinateur', [[ECRAN_I, 'Au bout de la barre d\'adresse, clique sur l\'icône <b>« Installer »</b> (un écran avec une flèche).'], [DOTS_I, 'Si tu ne la vois pas : menu <b>⋮</b> en haut à droite, <b>« Caster, enregistrer et partager »</b>, puis <b>« Installer la page en tant qu\'appli »</b>.'], [I.check, 'Clique sur <b>« Installer »</b> : 507 s\'ouvre dans sa propre fenêtre.']]],
  'pc-edge': ['Dans Edge, sur ordinateur', [[POINTS_I, 'Clique sur le menu <b>…</b> en haut à droite.'], [ADD_I, 'Choisis <b>« Autres outils »</b>, <b>« Apps »</b>, puis <b>« Installer ce site en tant qu\'application »</b>.'], [I.check, 'Clique sur <b>« Installer »</b> : 507 s\'ouvre dans sa propre fenêtre.']]],
  'pc-safari': ['Dans Safari, sur Mac', [[FICH_I, 'Dans la barre de menus, en haut de l\'écran, ouvre <b>« Fichier »</b>.'], [ADD_I, 'Choisis <b>« Ajouter au Dock »</b> (macOS Sonoma 14 ou plus récent).'], [I.check, 'Clique sur <b>« Ajouter »</b> : 507 est dans le Dock, avec tes applis.']]],
  'android-autre': ['Dans ton navigateur', [[DOTS_I, 'Ouvre le menu du navigateur.'], [ADD_I, 'Choisis <b>« Ajouter à l\'écran d\'accueil »</b> ou <b>« Installer »</b>.'], [I.check, 'Confirme : 507 apparaît avec tes applis.']]],
};
function instStepsH(k) { const [t, st, x0] = INST_STEPS[k]; return '<div class="card"><h3>' + t + '</h3>' + st.map(([ic, x], i) => '<div class="inst-st"><span class="n">' + (i + 1) + '</span><span class="ii">' + ic + '</span><span class="sp">' + x.replace(/« /g, '«\u00a0').replace(/ (»|:)/g, '\u00a0$1') + '</span></div>').join('') + (x0 ? '<div class="sub" style="margin-top:8px">' + x0 + '</div>' : '') + '</div>'; }
function installH() {
  const s = instState();
  let b = '';
  if (s.standalone) b += '<div class="card"><div class="kv"><span>507 est déjà installée sur cet appareil</span><span class="pill ok">✓</span></div></div>';
  if (INSTP && !s.standalone) b += '<div class="card"><h3>En un geste</h3><div class="sub" style="margin-bottom:10px">Ton navigateur peut installer 507 directement.</div><button class="btn p w" data-a="instGo">Installer 507</button></div>';
  if (s.br === 'autre') b += '<div class="sub" style="margin:0 4px 10px">Sur ordinateur, 507 s\'installe depuis Chrome, Edge ou Safari (Mac). Ouvre l\'appli dans l\'un des trois :</div>' + instStepsH('pc-chrome') + instStepsH('pc-edge') + instStepsH('pc-safari');
  else if (!INSTP || !/chrome|edge/.test(s.br)) b += instStepsH(s.br);
  else b += '<a class="lnk" data-a="instMan" style="display:block;text-align:center;margin:4px 0 12px">Le bouton ne marche pas ? Voir les étapes ›</a>' + (U.instMan ? instStepsH(s.br) : '');
  b += '<div class="sub" style="margin:4px 4px 0">Une fois installée, 507 s\'ouvre comme une vraie appli, ' + (s.mobile ? 'en plein écran' : 'dans sa propre fenêtre') + ', même sans réseau.</div>';
  return sheet({title: 'Installer 507', sub: s.mobile ? 'sur ton écran d\'accueil' : 'sur ton ordinateur', back: true, body: b});
}
function openInstall() {
  U.instMan = false;
  const L = {inst: true, html: installH, act: async (n) => {
    if (n === 'instGo' && INSTP) { const p = INSTP; INSTP = null; p.prompt(); try { const r = await p.userChoice; if (r && r.outcome === 'accepted') { try { localStorage.setItem('507-inst-hide', '1'); } catch (e) {} closeLayer(L); toast('507 est installée'); renderPage(); return; } } catch (e) {} drawLayer(L); return; }
    if (n === 'instMan') { U.instMan = !U.instMan; drawLayer(L); return; }
  }, input: () => {}};
  openLayer(L);
}

// #151 Congés Spectacles : une session (année) = plusieurs bulletins (date, brut, net avant / après impôt, virement reçu lié à la tuile)
function openCs(id, doc, bid) { // doc : attestation Audiens lue dans un PDF (V21) ; bid : bulletin de la session qu'elle remplace (V22.6)
  const cur = (S.cs || []).find(x => x.id === id);
  const blankB = () => ({id: newId('cb'), d: '', brut: '', net: '', netap: '', recv: false, amts: []});
  const v = cur ? clone(cur) : {id: newId('cs'), bul: [blankB()]};
  let note = '', src = {}, deb = '';
  if (doc) {
    let j = bid ? v.bul.findIndex(b => b.id === bid) : 0;
    if (j < 0) { v.bul.push(blankB()); j = v.bul.length - 1; }
    deb = 'b.' + j + '.d'; // V24.29 écran partagé : bulletin lu, montré en premier
    for (const [k, l] of Object.entries(doc.src || {})) src['b.' + j + '.' + k] = l; // V22.2 montants additionnés, pour la visionneuse (jamais enregistrés)
    const x = v.bul[j]; if (doc.d) x.d = doc.d;
    for (const k of ['brut', 'net', 'nimp', 'netap']) if (doc[k] != null) x[k] = sNum(doc[k]);
    const lab = {d: 'date', brut: 'brut', net: 'net avant impôt', nimp: 'net imposable (additionne celui de chaque attestation)', netap: 'net après impôt'}, man = (doc.manque || []).map(k => lab[k]).filter(Boolean);
    note = '<div class="pfic" style="margin:0 0 6px">' + I.doc + '<span>' + esc(doc.fichier || 'PDF') + '</span></div><div class="sub" style="margin:0 0 12px"><b>Rempli avec l\'attestation.</b> Vérifie chaque montant avec le PDF, puis enregistre.' + (man.length ? ' <span style="color:var(--amb-t)">Pas trouvé : ' + man.join(', ') + '. À saisir.</span>' : '') + '</div>';
  }
  if (!v.bul || !v.bul.length) v.bul = [blankB()];
  const D0 = doc && PDF_LAST, x0 = doc && v.bul[+deb.split('.')[1]]; // V24.86 document à copier, et son bulletin
  let arm = false;
  const recvTxt = b => { const r = csRecv(b); return r == null ? '' : r.toFixed(2).replace('.', ','); };
  const L = {html: () => {
    let b = note;
    v.bul.forEach((x, i) => {
      b += '<div style="margin:' + (i ? '14px' : '0') + ' 0 6px;' + (i ? 'padding-top:10px;border-top:1px solid var(--line)' : '') + '"><div class="row" style="margin-bottom:8px"><b class="sp">Bulletin ' + (i + 1) + '</b>' + (v.bul.length > 1 ? '<button class="ib" data-a="csDel" data-i="' + i + '" aria-label="Supprimer ce bulletin">' + I.trash + '</button>' : '') + '</div>';
      b += '<div class="g2" style="align-items:end"><div class="fld"><label for="cs-d' + i + '">Date</label><input id="cs-d' + i + '" class="inp" type="date" data-f="b.' + i + '.d" value="' + esc(x.d || '') + '"></div><div class="fld"><label for="cs-b' + i + '">Brut (€)</label><input id="cs-b' + i + '" class="inp" inputmode="decimal" data-f="b.' + i + '.brut" value="' + esc(x.brut || '') + '"></div></div>';
      if (csAvantPas(x)) b += '<div class="fld"><label for="cs-n' + i + '">Net à payer (€)</label><input id="cs-n' + i + '" class="inp" inputmode="decimal" data-f="b.' + i + '.net" value="' + esc(x.net || '') + '"><span class="hint">avant 2019, pas de prélèvement à la source : un seul net</span></div>'; // V22.9 ancien modèle
      else b += '<div class="g2" style="align-items:end"><div class="fld"><label for="cs-n' + i + '">Net à payer avant impôt (€)</label><input id="cs-n' + i + '" class="inp" inputmode="decimal" data-f="b.' + i + '.net" value="' + esc(x.net || '') + '"></div><div class="fld"><label for="cs-a' + i + '">Net à payer après impôt (€)</label><input id="cs-a' + i + '" class="inp" inputmode="decimal" data-f="b.' + i + '.netap" value="' + esc(x.netap || '') + '"></div></div>';
      b += '<div class="fld"><label for="cs-i' + i + '">Net imposable (€)</label><input id="cs-i' + i + '" class="inp" inputmode="decimal" data-f="b.' + i + '.nimp" value="' + esc(x.nimp || '') + '" placeholder="' + (has(x.net) ? esc(x.net) + (csAvantPas(x) ? ' (net à payer)' : ' (net avant impôt)') : '') + '">' + sumH(src['b.' + i + '.nimp'], x.nimp) + '<span class="hint">sert au calcul de l\'impôt ; vide = ' + (csAvantPas(x) ? 'net à payer' : 'net avant impôt') + '</span></div>';
      b += '<div class="fld"><label for="cs-r' + i + '">Virement reçu (€)</label><input id="cs-r' + i + '" class="inp" inputmode="decimal" data-f="b.' + i + '.recv" value="' + esc(recvTxt(x)) + '"></div></div>';
    });
    b += '<a class="lnk" style="font-size:14px" data-a="csAdd">+ Ajouter un bulletin</a>';
    b += '<div class="sub" style="margin-top:10px">Chaque bulletin compte dans tes revenus au mois de sa date. Il crée une tuile dans Virements : le virement reçu noté ici ou dans la tuile est le même.</div>';
    if (cur) b += '<button class="btn d w s" style="margin-top:10px" data-a="del">' + (arm ? 'Toucher encore pour supprimer' : 'Supprimer la session') + '</button>';
    return '<div class="sheet dlg"><div class="box">' + sheet({title: 'Congés Spectacles', sub: 'Bulletins Audiens', body: b, foot: '<button class="btn p" data-a="ok">Enregistrer</button><button class="btn" data-a="close">Annuler</button>'}).replace('class="sheet ', 'style="display:flex;flex-direction:column;min-height:0;flex:1" class="') + '</div></div>';
  }, input: el => {
    const k = el.dataset.f;
    if (!k.startsWith('b.')) { v[k] = el.value; return; }
    const [, i, f] = k.split('.'), x = v.bul[+i]; if (!x) return;
    if (f === 'recv') { if (has(el.value)) { x.recv = true; x.amts = [el.value.trim()]; } else { x.recv = false; x.amts = []; } }
    else { const av = csAvantPas(x); x[f] = el.value; if (csAvantPas(x)) x.netap = x.net; if (f === 'd' && av !== csAvantPas(x)) drawLayer(L); } // V22.9 avant le PAS : net payé = net à payer
  }, act: (n, el) => {
    if (n === 'csAdd') { v.bul.push(blankB()); drawLayer(L); return; }
    if (n === 'csDel') { v.bul.splice(+el.dataset.i, 1); drawLayer(L); return; }
    if (n === 'del') { if (!arm) { arm = armNow(); drawLayer(L); return; } if (!armOk()) return; const back = retire(() => S.cs, S.cs.find(x => x.id === cur.id)); closeLayer(L); CACHE = CAPC = null; changed(); return supprime('Session supprimée', back); }
    if (n === 'ok') {
      v.bul = v.bul.filter(x => ['d', 'brut', 'net', 'nimp', 'netap'].some(f => has(x[f])) || x.recv);
      if (v.bul.some(x => !has(x.d))) return toast('Saisis la date de chaque bulletin');
      if (cur) Object.assign(cur, v); else S.cs.push(v);
      if (D0 && v.bul.includes(x0)) docGarde('cs', D0, {d: x0.d});
      closeLayer(L); CACHE = CAPC = null; changed(); return;
    }
  }};
  openLayer(L);
  if (doc && PDF_LAST) { L.pdf = PDF_LAST; L.pdfSrc = src; L.pdfDeb = deb; setTimeout(pvSync, 0); }
  return L;
}

// #162 avis de paiement France Travail (Agenda) : 3 cases utiles, elles remplacent l'estimation du mois
function openFtAvis(ym) {
  const key = ym + '|' + FT, cur = S.pay[key] || {};
  const v = {j: cur.avisJ || '', n: cur.avisN || '', p: cur.avisP || ''};
  const resH = () => {
    const x = calc().sim[ym] || {}, aj = Math.round(x.joursEst || 0);
    const kv = (a, b, c) => '<div class="row" style="font-size:14px;margin-top:6px"><span class="sp" style="color:var(--t2)">' + a + '</span><b class="n" style="' + (c || '') + '">' + b + '</b></div>';
    let o = '';
    if (has(v.j)) { const d = Math.round(num(v.j)) - aj; o += kv('Jours (appli / avis)', aj + ' j / ' + fN(num(v.j)) + ' j' + (d ? '' : ' ✓'), 'color:var(' + (d ? '--red' : '--ok') + ')'); if (d) o += '<div class="small" style="color:var(--t2);margin-top:4px">' + (d < 0 ? 'Écart probable : des jours de franchise (congés payés, salaires) ou de délai d\'attente reportés d\'un autre mois, ou une activité déclarée à l\'actualisation qui manque dans l\'appli.' : 'Écart probable : une franchise déjà écoulée, ou un contrat saisi dans l\'appli mais pas déclaré à l\'actualisation.') + '</div>'; }
    { const y = avisJour(ym, {avisJ: v.j, avisN: v.n, avisP: v.p}); if (y) { const e = avisGros(y); o += kv('Par jour (droit / avis)', fE(y.du, 2) + ' / ' + fE(y.par, 2) + (Math.abs(y.d) > .02 ? '' : ' ✓'), 'color:var(' + (e ? '--red' : '--ok') + ')'); if (e) o += '<div class="small" style="color:var(--t2);margin-top:4px">' + avisEcartTxt(y) + '</div>'; } } // V24.8
    if (has(v.n)) { const ni = r2((num(v.n) + (has(v.p) ? num(v.p) : 0)) * areK(ym)); o += kv('Net imposable de l\'ARE', fE(ni, 2)); if (has(v.p)) o += kv('Impôt prélevé', fE(num(v.p), 2) + (ni ? ' · ' + fN(num(v.p) / ni * 100, 1) + ' %' : ''), 'color:var(--ok)'); }
    return o ? '<div style="margin-top:12px;padding:8px 10px;border-radius:10px;background:rgba(21,32,43,.05)">' + o + '</div>' : '';
  };
  const L = {html: () => {
    const x = calc().sim[ym] || {}, on = (x.areEst0 || 0) > 0;
    const f = (k, l, im) => '<div class="fld" style="margin:0"><label for="fa-' + k + '">' + l + '</label><div class="avc"><input id="fa-' + k + '" class="inp" inputmode="' + im + '" data-f="' + k + '" value="' + esc(v[k]) + '">' + avisQ(k, l) + '</div></div>';
    let b = '<div class="card" style="margin-bottom:10px"><b>Estimation de l\'appli</b>' + (on ? '<div class="row" style="font-size:14px;margin-top:6px"><span class="sp" style="color:var(--t2)">Jours indemnisés</span><b class="n">' + Math.round(x.joursEst || 0) + ' j</b></div><div class="row" style="font-size:14px;margin-top:6px"><span class="sp" style="color:var(--t2)">ARE nette payée (estimée)</span><b class="n">~' + fE(x.areEstNet || 0, 2) + '</b></div>' + (x.tp || x.tpEst ? '<div class="small" style="color:var(--t2);margin-top:4px">Trop-perçu de ton droit précédent déjà retiré : ' + fE(x.tp || x.tpEst, 2) + '.</div>' : '') : '<div class="small" style="color:var(--t2);margin-top:4px">Aucune indemnité estimée ce mois-ci.</div>') + '</div>';
    b += '<div class="card"><b>Mon avis de paiement</b><div class="small" style="margin:2px 0 10px;color:var(--t2)">Remplis ces 3 cases avec ton avis France Travail. Ce que tu saisis remplace l\'estimation.</div>';
    b += '<div class="g2">' + f('j', 'Jours indemnisés', 'numeric') + f('n', 'ARE nette versée (€)', 'decimal') + '</div><div class="g2" style="margin-top:8px">' + f('p', 'Impôt prélevé (€)', 'decimal') + '<div></div></div>';
    b += '<div id="ftr">' + resH() + '</div></div>';
    b += '<div class="small" style="margin:8px 4px 0;color:var(--t2)">Le virement reçu se note toujours dans sa tuile, sur l\'accueil.</div>';
    return '<div class="sheet dlg"><div class="box">' + sheet({title: 'France Travail', sub: 'ARE de ' + monthName(ym) + ' ' + ym.slice(0, 4), body: b, foot: '<button class="btn p" data-a="ok">Enregistrer</button><button class="btn" data-a="close">Annuler</button>'}).replace('class="sheet ', 'style="display:flex;flex-direction:column;min-height:0;flex:1" class="') + '</div></div>';
  }, input: el => { v[el.dataset.f] = el.value; const r = document.getElementById('ftr'); if (r) r.innerHTML = resH(); },
  act: n => {
    if (n !== 'ok') return;
    const P = {...(S.pay[key] || {})};
    for (const [k, kk] of [['j', 'avisJ'], ['n', 'avisN'], ['p', 'avisP']]) { if (has(v[k])) P[kk] = String(v[k]).trim(); else delete P[kk]; }
    delete P.avisB;
    if (Object.keys(P).length) S.pay[key] = P; else delete S.pay[key];
    closeLayer(L); CACHE = CAPC = null; if (U.page === 'home') U.car = null; changed(); toast('Avis enregistré');
  }};
  openLayer(L);
}
