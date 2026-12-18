'use strict'; // 507 · Données : Google Drive (connexion, jeton, envoi et réception), page de connexion (voir CARTE.md)
// ===================================================================
// CLOUD : Google Drive de l'utilisateur (dossier caché de l'appli), ou stockage Claude (#173)
// ===================================================================
const GCLIENT = '569347765105-hen0c4c4i1s1oe2rvmhn25s7a63q6b25.apps.googleusercontent.com';
const GSCOPE = 'https://www.googleapis.com/auth/drive.appdata', GFILE = '507-sauvegarde.json';
const DKEY = '507-drive', DTOK = '507-drive-tok', GHINT = '507-drive-compte', GAUTO = '507-drive-auto';
const CLOUD = {mode: null, last: 0, status: '', pushT: null, tc: null, tok: null, exp: 0, fileId: null, busy: false, dirty: false, need: false, fail: false};
const driveOn = () => localStorage.getItem(DKEY) === '1';
const tokOk = () => CLOUD.tok && Date.now() < CLOUD.exp - 60000;
function undoH() { let b = null; try { b = JSON.parse(localStorage.getItem('507-prev') || 'null'); } catch (e) {} if (!b || Date.now() - b.at > 7 * 864e5) return ''; return '<button class="li" data-a="syncUndo" style="margin-top:8px"><div class="sp"><b>Revenir à avant la dernière synchro</b><span>copie du ' + fD(DS(Math.floor(b.at / 864e5))) + (b.n ? ' · ' + plural(b.n, 'fiche supprimée', 'fiches supprimées') + ' depuis un autre appareil' : '') + '</span></div>' + I.right + '</button>'; }
function cloudH() { return cloudH0() + undoH(); }
function cloudH0() {
  if (CLOUD.mode === 'claude') return '<div class="row"><span class="sub">Synchronisé avec le stockage de ton compte Claude' + (CLOUD.last ? ' · ' + agoTxt(CLOUD.last) : '') + '</span></div>';
  const err = CLOUD.status ? '<div class="small" style="color:var(--red);margin-top:6px">' + esc(CLOUD.status) + '</div>' : '';
  if (!driveOn()) return '<div class="row"><span class="sub sp">Sauvegarde automatique dans ton Google Drive, pour retrouver tes données sur un autre appareil. Personne d\'autre, pas même le développeur, n\'y a accès.</span><button class="btn s" data-a="login">Connecter Google Drive</button></div>' + err;
  const ic = '<span style="width:44px;height:44px;flex:none;border-radius:50%;background:var(--acc-l);color:var(--acc);display:flex;align-items:center;justify-content:center;font-weight:700">' + '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 9.5a4 4 0 0 1-.5 8.5z"/></svg>' + '</span>';
  if (CLOUD.need || !tokOk()) return '<div class="row">' + ic + '<div class="sp"><div>Google Drive</div><div class="small" style="color:var(--warn,#B4690E)">Sauvegarde en pause : Google demande de te reconnecter' + (CLOUD.last ? ' · dernière ' + agoTxt(CLOUD.last) : '') + '</div></div><button class="btn s p" data-a="login">Reconnecter</button></div>' + err + '<button class="lnk" data-a="logout" style="margin-top:8px">Déconnecter Google Drive</button>';
  return '<div class="row">' + ic + '<div class="sp"><div>Google Drive connecté</div><div class="small" style="color:var(--ok)">' + (CLOUD.busy ? 'synchronisation…' : CLOUD.last ? 'synchronisé ' + agoTxt(CLOUD.last) : 'synchronisation…') + '</div></div><button class="btn s" data-a="logout">Déconnecter</button></div>' + err;
}
const agoTxt = t => { const s = Math.round((Date.now() - t) / 1000); return s < 60 ? 'à l\'instant' : s < 3600 ? 'il y a ' + Math.round(s / 60) + ' min' : s < 86400 ? 'il y a ' + Math.round(s / 3600) + ' h' : 'le ' + fD(DS(new Date(t))); };
function gisLoad() {
  if (window.google && google.accounts && google.accounts.oauth2) return Promise.resolve();
  if (CLOUD.gisP) return CLOUD.gisP;
  return CLOUD.gisP = new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = ok; s.onerror = () => { CLOUD.gisP = null; ko(new Error('hors ligne')); }; document.head.appendChild(s); });
}
// Appli installée sur l'écran d'accueil (iPhone, Android…) : la fenêtre Google s'ouvre à part et sa réponse peut ne jamais revenir
// à l'appli (iPhone : toujours ; Android : quand Google repose ses questions, par exemple après « Se déconnecter »).
// On passe par une redirection : la page Google s'ouvre dans l'appli, puis revient sur l'appli avec le jeton (#access_token=…).
// L'adresse de l'appli doit figurer dans les « URI de redirection autorisés » du client OAuth (console Google Cloud).
const redirApp = () => navigator.standalone === true || ['standalone', 'fullscreen', 'minimal-ui'].some(m => matchMedia('(display-mode: ' + m + ')').matches);
const appUrl = () => location.origin + location.pathname.replace(/index\.html$/, '');
// V22.14 silent = reconnexion automatique sans écran (prompt=none) : Google renvoie le jeton, ou une erreur si tu dois intervenir
function oauthRedirect(silent) {
  const st = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); // code anti-usurpation, tiré au hasard de façon sûre
  try { localStorage.setItem('507-oauth', st); } catch (e) {}
  const q = new URLSearchParams({client_id: GCLIENT, redirect_uri: appUrl(), response_type: 'token', scope: GSCOPE, include_granted_scopes: 'true', state: st});
  if (!driveOn()) q.set('prompt', 'consent'); else if (silent) q.set('prompt', 'none');
  const h = localStorage.getItem(GHINT); if (h && driveOn()) q.set('login_hint', h);
  try { if (silent) localStorage.setItem(GAUTO, String(Date.now())); else localStorage.removeItem(GAUTO); } catch (e) {}
  location.href = 'https://accounts.google.com/o/oauth2/v2/auth?' + q;
}
// retour de la redirection : null si rien à lire, sinon true/false = première connexion ou non
function oauthReturn() {
  const h = location.hash; if (!/access_token=|error=/.test(h)) return null;
  const p = new URLSearchParams(h.slice(1));
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  let st = null; try { st = localStorage.getItem('507-oauth'); localStorage.removeItem('507-oauth'); } catch (e) {}
  if (p.get('error') && localStorage.getItem(GAUTO) && driveOn()) { CLOUD.fail = true; CLOUD.need = true; CLOUD.status = ''; return null; } // V22.14 reconnexion automatique refusée : fenêtre de choix
  if (p.get('error')) { CLOUD.status = p.get('error') === 'access_denied' ? 'Connexion refusée. Vérifie que ton adresse Google fait partie des testeurs de l\'appli.' : 'Connexion impossible (' + p.get('error') + ')'; return null; }
  if (!st || p.get('state') !== st) { CLOUD.status = 'Connexion impossible (réponse Google inattendue). Réessaie.'; return null; }
  if (!(p.get('scope') || '').split(' ').includes(GSCOPE)) { CLOUD.status = 'Coche l\'accès à Google Drive pour que la sauvegarde fonctionne.'; return null; }
  const first = !driveOn();
  CLOUD.tok = p.get('access_token'); CLOUD.exp = Date.now() + (+p.get('expires_in') || 3600) * 1000; CLOUD.need = false; CLOUD.fail = false; CLOUD.status = '';
  try { localStorage.setItem(DTOK, JSON.stringify({t: CLOUD.tok, e: CLOUD.exp})); localStorage.removeItem(GAUTO); } catch (e) {}
  localStorage.setItem(DKEY, '1'); hintSave();
  return first;
}
function gisClient() {
  if (CLOUD.tc) return CLOUD.tc;
  CLOUD.tc = google.accounts.oauth2.initTokenClient({client_id: GCLIENT, scope: GSCOPE, callback: r => {
    if ((!r || r.error || !r.access_token) && CLOUD.auto) { CLOUD.auto = false; CLOUD.fail = true; CLOUD.status = ''; renderAll(); return; } // V22.14
    if (!r || r.error || !r.access_token) { CLOUD.status = r && r.error === 'access_denied' ? 'Connexion refusée. Vérifie que ton adresse Google fait partie des testeurs de l\'appli.' : 'Connexion impossible' + (r && r.error ? ' (' + r.error + ')' : ''); renderAll(); return; }
    if (google.accounts.oauth2.hasGrantedAllScopes && !google.accounts.oauth2.hasGrantedAllScopes(r, GSCOPE)) { CLOUD.status = 'Coche l\'accès à Google Drive pour que la sauvegarde fonctionne.'; renderAll(); return; }
    CLOUD.tok = r.access_token; CLOUD.exp = Date.now() + (+r.expires_in || 3600) * 1000; CLOUD.need = false; CLOUD.fail = false; CLOUD.auto = false; CLOUD.status = '';
    try { localStorage.setItem(DTOK, JSON.stringify({t: CLOUD.tok, e: CLOUD.exp})); } catch (e) {}
    const first = !driveOn(); localStorage.setItem(DKEY, '1'); hintSave();
    cloudPull(first);
  }, error_callback: e => { if (CLOUD.auto) { CLOUD.auto = false; CLOUD.fail = true; CLOUD.status = ''; renderAll(); return; } CLOUD.status = e && e.type === 'popup_closed' ? 'Fenêtre Google fermée avant la fin.' : e && e.type === 'popup_failed_to_open' ? 'La fenêtre Google n\'a pas pu s\'ouvrir (bloqueur de fenêtres ?).' : 'Connexion impossible'; renderAll(); }});
  return CLOUD.tc;
}
async function cloudInit() {
  // stockage du compte Claude (quand l'appli tourne dans Claude)
  if (window.storage && typeof window.storage.get === 'function') {
    CLOUD.mode = 'claude';
    try {
      await cloudSync();
    } catch (e) {}
    document.addEventListener('visibilitychange', () => { if (!document.hidden) cloudSync(); });
    return;
  }
  CLOUD.mode = 'drive';
  const ret = oauthReturn(); // retour de la connexion par redirection (appli installée)
  CLOUD.last = +localStorage.getItem(DKEY + '-last') || 0;
  if (!driveOn()) { if (CLOUD.status) renderAll(); return; }
  try { const t = JSON.parse(localStorage.getItem(DTOK) || 'null'); if (t && t.e > Date.now() + 60000) { CLOUD.tok = t.t; CLOUD.exp = t.e; } } catch (e) {}
  if (!redirApp()) gisLoad().then(gisClient).catch(() => {});
  if (ret != null && tokOk()) cloudPull(ret); else if (tokOk()) cloudSync(); else { CLOUD.need = true; if (!CLOUD.fail) autoRenew(true); renderAll(); }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && driveOn()) { if (tokOk()) cloudSync(); else autoRenew(true); } });
  document.addEventListener('click', () => { if (driveOn() && !tokOk()) autoRenew(false); }, true); // V22.14 jeton expiré pendant l'utilisation : renouvelé au premier appui
  setInterval(() => { if (!document.hidden && driveOn() && tokOk()) cloudSync(); }, 60000); // autre appareil : ses changements arrivent dans la minute
}
// V22.14 La connexion dure : le jeton Google ne vaut qu'une heure, l'appli le redemande seule, sans bloquer l'ouverture.
// Ouverture ou retour dans l'appli (open=true) : redirection silencieuse vers Google (prompt=none), aucune fenêtre ni mot de passe.
// Pendant l'utilisation : au premier appui, fenêtre Google qui se referme seule (navigateur) ; l'appli installée attend le prochain retour.
// Échec : CLOUD.fail → fenêtre « Reconnecte-toi ou continue hors ligne ». Hors réseau : rien, la synchro reprend plus tard.
function autoRenew(open) {
  if (CLOUD.mode !== 'drive' || !driveOn() || tokOk() || CLOUD.fail || CLOUD.offline || CLOUD.auto || navigator.onLine === false) return;
  if (open) {
    const t = +localStorage.getItem(GAUTO) || 0;
    if (Date.now() - t < 120000) { CLOUD.fail = true; try { localStorage.removeItem(GAUTO); } catch (e) {} renderAll(); return; } // tentative récente sans réponse : pas de boucle
    return oauthRedirect(true);
  }
  if (redirApp() || !(window.google && google.accounts && google.accounts.oauth2)) return;
  CLOUD.auto = true;
  const h = localStorage.getItem(GHINT);
  try { gisClient().requestAccessToken(h ? {prompt: '', login_hint: h} : {prompt: ''}); } catch (e) { CLOUD.auto = false; }
}
// adresse du compte Google, gardée sur l'appareil seulement : Google reconnaît le compte sans le faire choisir
function hintSave() {
  if (localStorage.getItem(GHINT) || !CLOUD.tok) return;
  fetch('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)', {headers: {Authorization: 'Bearer ' + CLOUD.tok}}).then(r => r.ok ? r.json() : null).then(j => { const m = j && j.user && j.user.emailAddress; if (m) localStorage.setItem(GHINT, m); }).catch(() => {});
}
// #209 Google déconnecté à l'ouverture : page de connexion (à chaque ouverture), avec un bouton pour continuer hors ligne
const googleOff = () => CLOUD.mode === 'drive' && (!driveOn() || CLOUD.need || !tokOk());
const offMode = () => googleOff() && CLOUD.offline;
function gateCheck() {
  const want = googleOff() && !CLOUD.offline && (!driveOn() || CLOUD.fail); // V22.14 déjà connecté : fenêtre seulement si la reconnexion automatique échoue
  let g = document.getElementById('gate');
  if (!want) { if (g) { g.remove(); maybeWelcome(); } return; } // V21 visite de bienvenue une fois la page de connexion passée
  const again = driveOn();
  const h = '<div class="gin"><div class="glogo">507</div><h1>' + (again ? 'Reconnecte-toi à Google' : 'Connecte-toi à Google') + '</h1><p>' + (again ? 'La reconnexion automatique à Google n\'a pas marché. Sans connexion, tes modifications restent sur cet appareil et ne sont pas sauvegardées dans ton Google Drive.' : 'Tes données sont sauvegardées dans ton Google Drive : tu ne les perds pas si tu changes de téléphone, et tu les retrouves sur tous tes appareils. Personne d\'autre, pas même le développeur, n\'y a accès.') + '</p>' + (CLOUD.status ? '<div class="gerr">' + esc(CLOUD.status) + '</div>' : '') + '<button class="btn p w" data-a="gateLogin">' + GLOGO + 'Se connecter avec Google</button><button class="btn w gofl" data-a="gateOff">Continuer hors ligne</button><div class="sub" style="margin-top:6px">Hors ligne, tes données restent seulement sur cet appareil.</div>' + '<button class="gtest" data-a="gateTest">Essayer l\'appli en mode test ›</button><div class="sub">Rien n\'est importé ni sauvegardé.</div></div>' + '<div class="gnews" data-a="gateNews" role="button" aria-expanded="false" aria-label="Quoi de neuf : toucher pour tout lire">' + newsH(true) + '</div>'; // V22.18 (#16) « Quoi de neuf » en bas, hauteur fixe ; un toucher le déroule
  if (!redirApp()) gisLoad().catch(() => {}); // script Google prêt avant l'appui : la fenêtre s'ouvre dès le premier toucher
  if (!g) { g = document.createElement('div'); g.id = 'gate'; g.setAttribute('role', 'dialog'); g.setAttribute('aria-modal', 'true'); document.body.appendChild(g); }
  if (g.dataset.h !== h) { g.innerHTML = h; g.dataset.h = h; }
}
const GLOGO = '<svg viewBox="0 0 48 48" width="18" height="18" style="background:#fff;border-radius:50%;padding:2px;margin-right:8px;flex:none"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.1.8-4.6l-7.9-6.1C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.1-13.5-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>';
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('#gate [data-a]'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  if (b.dataset.a === 'gateNews') { const op = b.classList.toggle('open'); b.setAttribute('aria-expanded', op); if (!op) b.scrollTop = 0; return; }
  if (b.dataset.a === 'gateOff') { CLOUD.offline = true; gateCheck(); renderPage(); return; }
  if (b.dataset.a === 'gateTest') { try { sessionStorage.setItem('507-test', '1'); } catch (x) {} location.reload(); return; }
  if (b.dataset.a === 'gateLogin') cloudLogin();
}, true);
async function cloudLogin() {
  if (CLOUD.mode !== 'drive') return;
  CLOUD.status = ''; CLOUD.auto = false;
  if (redirApp()) { toast('Ouverture de Google…'); return oauthRedirect(); }
  if (window.google && google.accounts && google.accounts.oauth2) { gisClient().requestAccessToken({prompt: driveOn() ? '' : 'consent'}); return; }
  // première fois : le script Google se charge, puis on ouvre la fenêtre (un 2e appui peut être nécessaire sur iPhone)
  toast('Connexion à Google…');
  try { await gisLoad(); gisClient().requestAccessToken({prompt: driveOn() ? '' : 'consent'}); }
  catch (e) { CLOUD.status = 'Google est injoignable (hors ligne ?)'; renderAll(); }
}
async function cloudLogout() {
  // révoque le jeton chez Google, aussi dans l'appli installée (connexion par redirection, sans la bibliothèque Google)
  if (CLOUD.tok) try { fetch('https://oauth2.googleapis.com/revoke', {method: 'POST', mode: 'no-cors', keepalive: true, headers: {'Content-Type': 'application/x-www-form-urlencoded'}, body: 'token=' + encodeURIComponent(CLOUD.tok)}).catch(() => {}); } catch (e) {}
  if (SY) { SY.rmt = ''; sySave(); }
  localStorage.removeItem(DKEY); localStorage.removeItem(DKEY + '-last'); try { localStorage.removeItem(DTOK); localStorage.removeItem(GHINT); localStorage.removeItem(GAUTO); } catch (e) {}
  Object.assign(CLOUD, {tok: null, exp: 0, fileId: null, last: 0, need: false, fail: false, auto: false, status: ''}); renderAll(); toast('Google Drive déconnecté. Tes données restent sur ce téléphone.');
}
async function gfetch(url, opt={}) {
  if (!tokOk()) { CLOUD.need = true; throw new Error('jeton'); }
  const r = await fetch(url, {...opt, headers: {...(opt.headers || {}), Authorization: 'Bearer ' + CLOUD.tok}});
  if (r.status === 401 || r.status === 403) { CLOUD.need = true; CLOUD.tok = null; try { localStorage.removeItem(DTOK); } catch (e) {} throw new Error('jeton'); }
  if (!r.ok) throw new Error('Drive ' + r.status);
  return r;
}
async function driveFind() {
  const q = encodeURIComponent("name='" + GFILE + "' and trashed=false");
  const r = await gfetch('https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=' + q + '&fields=files(id,appProperties,modifiedTime)&orderBy=modifiedTime%20desc');
  const f = (await r.json()).files || []; return f[0] || null;
}
function driveDone() { CLOUD.last = Date.now(); localStorage.setItem(DKEY + '-last', String(CLOUD.last)); CLOUD.status = ''; renderAll(); }
function driveErr(e) { if (e.message !== 'jeton') CLOUD.status = 'Synchronisation en attente (' + (navigator.onLine === false ? 'hors ligne' : e.message) + ')'; renderAll(); }
// #214 synchro : lire → fusionner → écrire si besoin (jamais d'écrasement à l'aveugle)
async function cloudPull(first) { await cloudSync(); if (first && !CLOUD.status) toast('Sauvegarde synchronisée avec ton Google Drive'); }
async function cloudSync() {
  if (!SY || !CLOUD.mode || (CLOUD.mode === 'drive' && !driveOn())) return;
  if (CLOUD.busy) { CLOUD.dirty = true; return; }
  // une fenêtre de saisie est ouverte : la fusion attend sa fermeture (sinon la saisie en cours pourrait viser des données remplacées)
  if (LAYERS.length) { SY_DEFER = true; return; }
  CLOUD.busy = true; CLOUD.dirty = false; let res = {local: false};
  try {
    clearTimeout(saveT); saveLocal0();
    if (CLOUD.mode === 'claude') res = await claudeSync(); else res = await driveSync();
    CLOUD.busy = false; driveDone();
  } catch (e) { CLOUD.busy = false; driveErr(e); }
  if (res.local) renderAll();
  if (CLOUD.dirty) cloudPush();
}
async function driveSync() {
  let res = {local: false, remote: true};
  for (let n = 0; ; n++) {
    const f = await driveFind();
    if (f) {
      CLOUD.fileId = f.id;
      if (f.modifiedTime === SY.rmt) res = {local: res.local, remote: SY.pend}; // rien de neuf sur le Drive depuis la dernière synchro
      else { const raw = await (await gfetch('https://www.googleapis.com/drive/v3/files/' + f.id + '?alt=media')).json(); const r = syncApply(raw, +((f.appProperties || {}).updatedAt || 0)); res = {local: res.local || r.local, remote: r.remote}; }
    } else res.remote = true;
    if (!res.remote) { SY.rmt = f.modifiedTime; syncDone(); return res; }
    // garde-fou : le Drive a-t-il changé pendant la fusion ? (autre appareil) → on recommence
    if (f && n < 3) { const f2 = await driveFind(); if (f2 && f2.modifiedTime !== f.modifiedTime) continue; }
    const w = await driveUpload(); SY.rmt = w.modifiedTime || ''; syncDone(); return res;
  }
}
// premier passage : en partant sur le Drive, les données d'avant la synchro fusionnée deviennent la base du Drive
// (elles l'emportent ensuite sur les données « premier passage » d'un autre appareil, qui n'ajoute que ce qui manque)
function syBase() { const base = B36(Math.min(S.updatedAt || nowC(), nowC()), 9) + '000' + '0000'; for (const rk of Object.keys(SY.t)) for (const k of Object.keys(SY.t[rk])) if (SY.t[rk][k].startsWith(MIN_ST)) SY.t[rk][k] = base; }
function syncRaw() { syBase(); return {...serialize(), _sync: {v: 1, t: encT(SY.t), fd: SY.fd, rd: SY.rd, reset: SY.reset}}; }
async function driveUpload() {
  const up = String(Math.max(Date.now(), S.updatedAt || 0)), meta = {name: GFILE, mimeType: 'application/json', appProperties: {updatedAt: up}};
  if (!CLOUD.fileId) meta.parents = ['appDataFolder'];
  const bnd = '507b' + Math.random().toString(36).slice(2);
  const body = '--' + bnd + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(meta) + '\r\n--' + bnd + '\r\nContent-Type: application/json\r\n\r\n' + JSON.stringify(syncRaw()) + '\r\n--' + bnd + '--';
  const url = 'https://www.googleapis.com/upload/drive/v3/files' + (CLOUD.fileId ? '/' + CLOUD.fileId : '') + '?uploadType=multipart&fields=id,modifiedTime';
  const t0 = Date.now(), r = await gfetch(url, {method: CLOUD.fileId ? 'PATCH' : 'POST', headers: {'Content-Type': 'multipart/related; boundary=' + bnd}, body}), t1 = Date.now();
  const j = await r.json(); CLOUD.fileId = j.id || CLOUD.fileId;
  // horloge propre à l'appli : l'heure d'enregistrement donnée par Google corrige l'heure de l'appareil
  const sv = Date.parse(j.modifiedTime || ''); if (sv && t1 - t0 < 10000) { SY.off = Math.round(sv - (t0 + t1) / 2); if (Math.abs(SY.off) > 120000 && !CLOUD.offWarn) { CLOUD.offWarn = true; toast('L\'heure de cet appareil a ' + Math.round(Math.abs(SY.off) / 60000) + ' min d\'écart : la synchronisation utilise l\'heure de Google', 4500); } }
  return j;
}
async function claudeSync() {
  const st = await window.storage.get('state').catch(() => null); let res = {local: false, remote: true};
  if (st && st.value) {
    const meta = JSON.parse(st.value), acts = [];
    for (let i = 0; ; i++) { const c = await window.storage.get('acts' + i).catch(() => null); if (!c || !c.value) break; acts.push(...JSON.parse(c.value)); }
    res = syncApply({...meta, acts}, meta.updatedAt || 0);
  }
  if (res.remote) {
    const {meta, chunks} = packS(); meta._sync = syncRaw()._sync;
    for (let i = 0; i < chunks.length; i++) await window.storage.set('acts' + i, JSON.stringify(chunks[i]));
    try { await window.storage.delete('acts' + chunks.length); } catch (e) {}
    await window.storage.set('state', JSON.stringify(meta)); // l'état en dernier : il référence les fiches déjà écrites
  }
  syncDone(); return res;
}
async function cloudWrite() { return cloudSync(); }
function cloudPush() { if (!CLOUD.mode || (CLOUD.mode === 'drive' && !driveOn())) return; clearTimeout(CLOUD.pushT); CLOUD.pushT = setTimeout(() => cloudSync().catch(() => {}), 2000); }
