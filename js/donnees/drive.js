'use strict'; // 507 · Données : Google Drive (connexion, jeton, envoi et réception), page de connexion (voir CARTE.md)
// ===================================================================
// CLOUD : Google Drive de l'utilisateur (dossier caché de l'appli)
// ===================================================================
const GCLIENT = '569347765105-hen0c4c4i1s1oe2rvmhn25s7a63q6b25.apps.googleusercontent.com';
const GSCOPE = 'https://www.googleapis.com/auth/drive.appdata', GFILE = '507-sauvegarde.json';
const DKEY = '507-drive', DTOK = '507-drive-tok', GHINT = '507-drive-compte', GAUTO = '507-drive-auto';
const CLOUD = {mode: null, last: 0, status: '', pushT: null, tc: null, tok: null, exp: 0, fileId: null, busy: false, dirty: false, need: false, fail: false, sc: ''}; // sc : autorisations données par Google (V22.48)
const driveOn = () => localStorage.getItem(DKEY) === '1';
const tokOk = () => CLOUD.tok && Date.now() < CLOUD.exp - 60000;
function undoH() { const b = prevGet(); if (!b) return ''; return '<button class="li" data-a="syncUndo" style="margin-top:8px"><div class="sp"><b>Revenir à avant ' + (b.why === 'efface' ? 'l\'effacement' : b.why === 'restaure' ? 'la restauration' : b.why === 'copie' ? 'la copie de secours' : 'la dernière synchro') + '</b><span>copie du ' + fD(DS(Math.floor(b.at / 864e5))) + (b.n ? ' · ' + plural(b.n, 'fiche supprimée', 'fiches supprimées') + ' depuis un autre appareil' : '') + '</span></div>' + I.right + '</button>'; }
function cloudH() { return cloudH0() + undoH(); }
function cloudH0() {
  const err = CLOUD.status ? '<div class="small" style="color:var(--red);margin-top:6px">' + esc(CLOUD.status) + '</div>' : '';
  if (!driveOn()) return '<div class="sub">Sauvegarde automatique dans ton Google Drive, pour retrouver tes données sur un autre appareil. Personne d\'autre, pas même le développeur, n\'y a accès.</div><button class="btn s w" data-a="login" style="margin-top:10px">Connecter Google Drive</button>' + err;
  const ic = '<span style="width:44px;height:44px;flex:none;border-radius:50%;background:var(--acc-l);color:var(--acc);display:flex;align-items:center;justify-content:center;font-weight:700">' + '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 9.5a4 4 0 0 1-.5 8.5z"/></svg>' + '</span>';
  if (CLOUD.need || !tokOk()) return '<div class="row">' + ic + '<div class="sp"><div>Google Drive</div><div class="small" style="color:var(--warn,#B4690E)">Sauvegarde en pause : ' + (CLOUD.muet ? 'Google ne répond pas, elle reprendra toute seule' : 'Google demande de te reconnecter') + (CLOUD.last ? ' · dernière ' + agoTxt(CLOUD.last) : '') + '</div></div></div><button class="btn s p w" data-a="login" style="margin-top:10px">Reconnecter</button>' + err + '<button class="lnk" data-a="logout" style="margin-top:8px">Déconnecter Google Drive</button>';
  return '<div class="row">' + ic + '<div class="sp"><div>Google Drive connecté</div><div class="small" style="color:var(--ok)">' + (CLOUD.busy ? 'synchronisation…' : CLOUD.last ? 'synchronisé ' + agoTxt(CLOUD.last) : 'synchronisation…') + '</div></div><button class="btn s" data-a="logout">Déconnecter</button></div>' + err + '<button class="btn s w" data-a="retirer" style="margin-top:10px;height:auto;min-height:48px;padding:7px 12px">Déconnecter et retirer mes données de cet appareil</button>'; // V24.47 openRetirer (compte.js)
}
const driveAJour = () => driveOn() && !CLOUD.need && tokOk() && !!CLOUD.last && !CLOUD.status; // V24.7 tout est dans Google Drive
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
// V24.5 Google répond-il ? Vérifié avant de quitter l'appli pour sa page : sans réponse, on resterait sur une page d'erreur du navigateur
const googleLa = ms => fetch('https://www.googleapis.com/drive/v3/about?fields=user', {cache: 'no-store', signal: AbortSignal.timeout(ms)}).then(() => true, () => false);
// V22.14 silent = reconnexion automatique sans écran (prompt=none) : Google renvoie le jeton, ou une erreur si tu dois intervenir
// plus = autorisations demandées en plus de la sauvegarde (Google Agenda, V22.48)
function oauthRedirect(silent, plus) {
  CLOUD.part = true; // V24.5 la page s'en va : pas de rechargement en même temps (majOuvre)
  const st = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); // code anti-usurpation, tiré au hasard de façon sûre
  try { localStorage.setItem('507-oauth', st); } catch (e) {}
  const q = new URLSearchParams({client_id: GCLIENT, redirect_uri: appUrl(), response_type: 'token', scope: GSCOPE + (plus ? ' ' + plus : ''), include_granted_scopes: 'true', state: st});
  if (!driveOn()) q.set('prompt', 'consent'); else if (silent) q.set('prompt', 'none');
  const h = localStorage.getItem(GHINT); if (h && driveOn()) q.set('login_hint', h);
  try { if (silent) localStorage.setItem(GAUTO, String(Date.now())); else localStorage.removeItem(GAUTO); } catch (e) {}
  const url = 'https://accounts.google.com/o/oauth2/v2/auth?' + q;
  if (silent) location.replace(url); else location.href = url; // V22.46 silencieuse : l'ancienne page ne reste pas derrière le bouton Retour
}
// retour de la redirection : null si rien à lire, sinon true/false = première connexion ou non
function oauthReturn() {
  const h = location.hash; if (!/access_token=|error=/.test(h)) return null;
  const p = new URLSearchParams(h.slice(1));
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  let st = null; try { st = localStorage.getItem('507-oauth'); localStorage.removeItem('507-oauth'); } catch (e) {}
  if (p.get('error') && localStorage.getItem(GAUTO) && driveOn()) { CLOUD.fail = true; CLOUD.need = true; CLOUD.status = ''; return null; } // V22.14 reconnexion automatique refusée : fenêtre de choix
  if (p.get('error') && driveOn() && plusRetour(false)) return null; // V22.48 Google Agenda refusé : la sauvegarde continue comme avant
  if (p.get('error')) { CLOUD.status = p.get('error') === 'access_denied' ? 'Connexion refusée : 507 n\'a pas eu ton accord. Réessaie, puis accepte l\'accès à Google Drive.' : 'Connexion impossible' + (st && p.get('state') === st && /^[a-z_]{1,40}$/.test(p.get('error')) ? ' (' + p.get('error') + ')' : '') + '. Réessaie.'; return null; } // V24.47 un lien trafiqué ne choisit plus le texte affiché
  if (!st || p.get('state') !== st) { CLOUD.status = 'Connexion impossible (réponse Google inattendue). Réessaie.'; return null; }
  if (!(p.get('scope') || '').split(' ').includes(GSCOPE)) { CLOUD.status = 'Coche l\'accès à Google Drive pour que la sauvegarde fonctionne.'; return null; }
  const first = !driveOn();
  CLOUD.tok = p.get('access_token'); CLOUD.exp = Date.now() + (+p.get('expires_in') || 3600) * 1000; CLOUD.sc = p.get('scope') || ''; CLOUD.need = false; CLOUD.fail = false; CLOUD.status = '';
  try { localStorage.setItem(DTOK, JSON.stringify({t: CLOUD.tok, e: CLOUD.exp, s: CLOUD.sc})); localStorage.removeItem(GAUTO); } catch (e) {}
  localStorage.setItem(DKEY, '1');
  return first;
}
function gisClient() {
  if (CLOUD.tc) return CLOUD.tc;
  CLOUD.tc = google.accounts.oauth2.initTokenClient({client_id: GCLIENT, scope: GSCOPE, callback: r => {
    if ((!r || r.error || !r.access_token) && CLOUD.auto) { CLOUD.auto = false; CLOUD.fail = true; CLOUD.status = ''; fondRender(); return; } // V22.14
    if ((!r || r.error || !r.access_token) && driveOn() && plusRetour(false)) return; // V22.48
    if (!r || r.error || !r.access_token) { CLOUD.status = r && r.error === 'access_denied' ? 'Connexion refusée : 507 n\'a pas eu ton accord. Réessaie, puis accepte l\'accès à Google Drive.' : 'Connexion impossible' + (r && r.error ? ' (' + r.error + ')' : ''); renderAll(); return; }
    if (google.accounts.oauth2.hasGrantedAllScopes && !google.accounts.oauth2.hasGrantedAllScopes(r, GSCOPE)) { CLOUD.status = 'Coche l\'accès à Google Drive pour que la sauvegarde fonctionne.'; renderAll(); return; }
    CLOUD.tok = r.access_token; CLOUD.exp = Date.now() + (+r.expires_in || 3600) * 1000; CLOUD.sc = r.scope || ''; CLOUD.need = false; CLOUD.fail = false; CLOUD.auto = false; CLOUD.status = '';
    try { localStorage.setItem(DTOK, JSON.stringify({t: CLOUD.tok, e: CLOUD.exp, s: CLOUD.sc})); } catch (e) {}
    const first = !driveOn(); localStorage.setItem(DKEY, '1');
    cloudPull(first).finally(() => gcSuite());
  }, error_callback: e => { if (!CLOUD.auto && driveOn() && plusRetour(false)) return; if (CLOUD.auto) { CLOUD.auto = false; CLOUD.fail = true; CLOUD.status = ''; fondRender(); return; } CLOUD.status = e && e.type === 'popup_closed' ? 'Fenêtre Google fermée avant la fin.' : e && e.type === 'popup_failed_to_open' ? 'La fenêtre Google n\'a pas pu s\'ouvrir (bloqueur de fenêtres ?).' : 'Connexion impossible'; renderAll(); }});
  return CLOUD.tc;
}
async function cloudInit() {
  CLOUD.mode = 'drive'; try { CLOUD.parti = sessionStorage.getItem('507-parti'); sessionStorage.removeItem('507-parti'); } catch (e) {} // V24.47 retirerIci
  const ret = oauthReturn(); // retour de la connexion par redirection (appli installée)
  CLOUD.last = +localStorage.getItem(DKEY + '-last') || 0;
  if (!driveOn()) { if (CLOUD.status) renderAll(); return; }
  try { const t = JSON.parse(localStorage.getItem(DTOK) || 'null'); if (t && t.e > Date.now() + 60000) { CLOUD.tok = t.t; CLOUD.exp = t.e; CLOUD.sc = t.s || ''; } } catch (e) {}
  if (!redirApp()) gisLoad().then(gisClient).catch(() => {});
  if (ret != null && tokOk()) cloudPull(ret).finally(() => gcSuite()); else if (tokOk()) cloudSync(); else { CLOUD.need = true; if (!CLOUD.fail) autoRenew(true); renderAll(); }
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
  if (open && LAYERS.length) return; // V22.46 une fenêtre est ouverte : pas de redirection pendant une saisie, elle se fera au prochain retour dans l'appli
  if (open) {
    const t = +localStorage.getItem(GAUTO) || 0;
    if (Date.now() - t < 120000) { CLOUD.fail = true; try { localStorage.removeItem(GAUTO); } catch (e) {} renderAll(); return; } // tentative récente sans réponse : pas de boucle
    // V24.5 l'appli reste utilisable pendant la vérification. Réponse en 2 s au plus : on y va ; plus tard : seulement si rien n'a été touché. Sinon ce sera au prochain retour dans l'appli
    if (CLOUD.essai) return; CLOUD.essai = Date.now();
    googleLa(1e4).then(ok => {
      const long = Date.now() - CLOUD.essai > 2000; CLOUD.essai = 0; if (CLOUD.muet !== !ok) { CLOUD.muet = !ok; for (const L of LAYERS) if (L.kind === 'settings') drawLayer(L); }
      if (ok && driveOn() && !tokOk() && !LAYERS.length && !document.hidden && !(long && MAJ.touche)) oauthRedirect(true);
    });
    return;
  }
  if (redirApp() || !(window.google && google.accounts && google.accounts.oauth2)) return;
  CLOUD.auto = true;
  const h = localStorage.getItem(GHINT);
  try { gisClient().requestAccessToken(h ? {prompt: '', login_hint: h} : {prompt: ''}); } catch (e) { CLOUD.auto = false; }
}
// V23.20 suite de l'activation de Google Agenda ou de la copie des documents (V24.86), une fois le compte vérifié
const plusRetour = ok => gcRetour(ok) || docRetour(ok);
function gcSuite() { compteVu().then(ok => { if (ok) { plusRetour(true); docGo(); } }).catch(() => {}); }
// #209 Google déconnecté à l'ouverture : page de connexion (à chaque ouverture), avec un bouton pour continuer hors ligne
const googleOff = () => CLOUD.mode === 'drive' && (!driveOn() || CLOUD.need || !tokOk());
const offMode = () => googleOff() && CLOUD.offline;
function gateCheck() {
  const want = googleOff() && !CLOUD.offline && (!driveOn() || CLOUD.fail); // V22.14 déjà connecté : fenêtre seulement si la reconnexion automatique échoue
  let g = document.getElementById('gate');
  if (!want) { if (g) { g.remove(); maybeWelcome(); } raccourci(); return; } // V21 visite de bienvenue une fois la page de connexion passée
  const again = driveOn();
  const h = '<div class="gin"><div class="glogo">507</div>' + (again ? '' : '<div class="gtag">Tes contrats, tes 507 heures, ton allocation et tes impôts au même endroit</div>') + '<h1>' + (again ? 'Reconnecte-toi à Google' : 'Connecte-toi à Google') + '</h1><p>' + (again ? 'La reconnexion automatique à Google n\'a pas marché. Sans connexion, tes modifications restent sur cet appareil et ne sont pas sauvegardées dans ton Google Drive.' : 'Tes données sont sauvegardées dans ton Google Drive : tu ne les perds pas si tu changes de téléphone, et tu les retrouves sur tous tes appareils. Personne d\'autre, pas même le développeur, n\'y a accès.') + '</p>' + (CLOUD.status ? '<div class="gerr">' + esc(CLOUD.status) + '</div>' : CLOUD.parti ? '<div class="gerr" role="status" style="color:var(--ok)">Tes données ne sont plus sur cet appareil. Elles sont dans ton Google Drive.</div>' : '') + '<button class="btn p w" data-a="gateLogin">' + GLOGO + 'Se connecter avec Google</button><button class="btn w gofl" data-a="gateOff">Continuer hors ligne</button><div class="sub" style="margin-top:6px">Hors ligne, tes données restent seulement sur cet appareil.</div>' + '<button class="gtest" data-a="gateTest">Essayer l\'appli en mode test ›</button><div class="sub">Rien n\'est importé ni sauvegardé.</div><button class="gtest" data-a="gateNotice">Lire la notice d\'utilisation ›</button></div>' + '<div class="gnews" data-a="gateNews" role="button" aria-expanded="false" aria-label="Quoi de neuf : toucher pour tout lire">' + newsH(true) + '</div>'; // V22.18 (#16) « Quoi de neuf » en bas, hauteur fixe ; un toucher le déroule
  if (!redirApp()) gisLoad().catch(() => {}); // script Google prêt avant l'appui : la fenêtre s'ouvre dès le premier toucher
  if (!g) { g = document.createElement('div'); g.id = 'gate'; g.setAttribute('role', 'dialog'); g.setAttribute('aria-modal', 'true'); document.body.appendChild(g); }
  if (g.dataset.h !== h) { g.innerHTML = h; g.dataset.h = h; }
}
const GLOGO = '<svg viewBox="0 0 48 48" width="18" height="18" style="background:#fff;border-radius:50%;padding:2px;margin-right:8px;flex:none"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.1.8-4.6l-7.9-6.1C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.1-13.5-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>';
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('#gate [data-a]'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  if (b.dataset.a === 'gateNews') { const op = b.classList.toggle('open'); b.setAttribute('aria-expanded', op); if (!op) b.scrollTop = 0; return; }
  if (b.dataset.a === 'gateNotice') return openNotice(); // V23.10
  if (b.dataset.a === 'gateOff') { CLOUD.offline = true; gateCheck(); renderPage(); return; }
  if (b.dataset.a === 'gateTest') { try { sessionStorage.setItem('507-test', '1'); } catch (x) {} location.reload(); return; }
  if (b.dataset.a === 'gateLogin') cloudLogin();
}, true);
// dem : autorisation demandée en plus (GCSCOPE, DOCSCOPE) ; à la reconnexion, celles des options activées
async function cloudLogin(dem) {
  const plus = dem || (!driveOn() || CLOUD.need ? [gcOn() && GCSCOPE, docOn() && DOCSCOPE].filter(Boolean).join(' ') : ''), ask = () => gisClient().requestAccessToken({prompt: driveOn() ? '' : 'consent', scope: GSCOPE + (plus ? ' ' + plus : '')});
  if (CLOUD.mode !== 'drive') return;
  CLOUD.status = ''; CLOUD.auto = false;
  if (redirApp()) {
    toast('Ouverture de Google…'); if (await googleLa(6000)) return oauthRedirect(false, plus);
    CLOUD.status = 'Google ne répond pas. Vérifie ta connexion, puis réessaie.'; toast(CLOUD.status, 4000); return renderAll();
  }
  if (window.google && google.accounts && google.accounts.oauth2) { ask(); return; }
  // première fois : le script Google se charge, puis on ouvre la fenêtre (un 2e appui peut être nécessaire sur iPhone)
  toast('Connexion à Google…');
  try { await gisLoad(); ask(); }
  catch (e) { CLOUD.status = 'Google est injoignable (hors ligne ?)'; renderAll(); }
}
async function cloudLogout() {
  // révoque le jeton chez Google, aussi dans l'appli installée (connexion par redirection, sans la bibliothèque Google)
  if (CLOUD.tok) try { fetch('https://oauth2.googleapis.com/revoke', {method: 'POST', mode: 'no-cors', keepalive: true, headers: {'Content-Type': 'application/x-www-form-urlencoded'}, body: 'token=' + encodeURIComponent(CLOUD.tok)}).catch(() => {}); } catch (e) {}
  if (SY) { SY.rmt = ''; sySave(); }
  localStorage.removeItem(DKEY); localStorage.removeItem(DKEY + '-last'); try { localStorage.removeItem(DTOK); localStorage.removeItem(GHINT); localStorage.removeItem(GAUTO); } catch (e) {}
  Object.assign(CLOUD, {tok: null, exp: 0, sc: '', fileId: null, last: 0, need: false, fail: false, auto: false, status: ''}); renderAll(); toast('Google Drive déconnecté. Tes données restent sur cet appareil.');
}
async function gfetch(url, opt={}) {
  if (!tokOk()) { CLOUD.need = true; throw new Error('jeton'); }
  if (CLOUD.vu !== CLOUD.tok || comptePerime()) throw new Error('jeton'); // V23.20 compte pas encore vérifié (compteVu)
  const r = await fetch(url, {signal: AbortSignal.timeout(opt.body ? 12e4 : 45e3), ...opt, /* V23.4 sans réponse de Google : abandon puis nouvel essai, au lieu d'une synchro bloquée */ headers: {...(opt.headers || {}), Authorization: 'Bearer ' + CLOUD.tok}});
  if (r.ok) return r;
  const ko = await driveRefus(r); if (ko === 'jeton') { CLOUD.need = true; CLOUD.tok = null; try { localStorage.removeItem(DTOK); } catch (e) {} }
  throw new Error(ko);
}
// V24.5 pourquoi Google refuse : 'jeton' = se reconnecter ; sinon ce qui bloque, dit entre parenthèses par driveErr (Drive plein ou trop de demandes : se reconnecter n'y changerait rien)
async function driveRefus(r) {
  const er = r.status === 403 ? ((await r.json().catch(() => null)) || {}).error || {} : {}, why = [...(er.errors || []), ...(er.details || [])].map(x => x.reason || '').join(' ');
  if (/storageQuota/i.test(why)) return 'ton Google Drive est plein, libère de la place';
  if (r.status === 429 || /quota|limit/i.test(why)) return 'Google est occupé, nouvel essai dans une minute';
  return r.status === 401 || r.status === 403 ? 'jeton' : 'Drive ' + r.status;
}
async function driveFind() {
  const q = encodeURIComponent("name='" + GFILE + "' and trashed=false");
  const r = await gfetch('https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=' + q + '&fields=files(id,appProperties,modifiedTime)&orderBy=modifiedTime%20desc');
  const f = (await r.json()).files || []; return f[0] || null;
}
function driveDone() { CLOUD.last = Date.now(); localStorage.setItem(DKEY + '-last', String(CLOUD.last)); CLOUD.status = ''; fondRender(); }
function driveErr(e) { if (e.message !== 'jeton') CLOUD.status = 'Synchronisation en attente (' + (navigator.onLine === false ? 'hors ligne' : e.name === 'TimeoutError' ? 'Google ne répond pas' : e.message) + ')'; fondRender(); }
// #214 synchro : lire → fusionner → écrire si besoin (jamais d'écrasement à l'aveugle)
async function cloudPull(first) { try { if (!await compteVu()) return; } catch (e) { return driveErr(e); } await cloudSync(); if (first && !CLOUD.status) toast('Sauvegarde synchronisée avec ton Google Drive'); }
async function cloudSync() {
  if (!SY || !CLOUD.mode || !driveOn() || comptePerime()) return;
  if (CLOUD.busy) { CLOUD.dirty = true; return; }
  // une fenêtre de saisie est ouverte : la fusion attend sa fermeture (sinon la saisie en cours pourrait viser des données remplacées)
  if (LAYERS.length) { SY_DEFER = true; return; }
  CLOUD.busy = true; CLOUD.dirty = false; let res = {local: false};
  try {
    if (!await compteVu()) { CLOUD.busy = false; return; } // V23.20 jamais de synchro avec les données d'un autre compte
    clearTimeout(saveT); saveLocal0();
    res = await driveSync();
    CLOUD.busy = false; driveDone(); secRevenu(res.local); gcSync().catch(() => {}); docGo(); // V22.48 puis le Google Agenda, avec les données de tous les appareils
  } catch (e) { CLOUD.busy = false; driveErr(e); }
  if (res.local) fondRender();
  if (CLOUD.dirty) cloudPush();
}
async function driveSync() {
  let res = {local: false, remote: true};
  for (let n = 0; ; n++) {
    const f = await driveFind(); CLOUD.fileId = f ? f.id : null; // V24.5 sauvegarde retirée du Drive : on en refait une
    if (f && f.modifiedTime === SY.rmt) res = {local: res.local, remote: SY.pend}; // rien de neuf sur le Drive depuis la dernière synchro
    else { const raw = f && await driveLit(f), r = raw && syncApply(raw, +((f.appProperties || {}).updatedAt || 0)); res = {local: res.local || !!r && r.local, remote: !r || r.remote}; }
    if (!res.remote) { SY.rmt = f.modifiedTime; syncDone(); return res; }
    if (f) await secDrive(f); // V24.5 copie de secours de ce qui va être remplacé
    // garde-fou : le Drive a-t-il changé pendant la fusion ? (autre appareil) → on recommence
    if (f && n < 3) { const f2 = await driveFind(); if (f2 && f2.modifiedTime !== f.modifiedTime) continue; }
    // V22.43 repère de ce qui part : une saisie faite pendant l'envoi reste « à envoyer » et part à la synchro suivante
    syncStamp(); const sent = curSt(), w = await driveUpload(); SY.rmt = w.modifiedTime || ''; syncDone(sent); return res;
  }
}
// V24.5 sauvegarde du Drive ; null si elle est illisible (lue deux fois) : les données de l'appareil la remplacent, à condition d'en avoir
async function driveLit(f) {
  for (let k = 0; k < 2; k++) { const t = await (await gfetch(DRV + '/' + f.id + '?alt=media')).text(); try { const o = JSON.parse(t); if (Array.isArray(o.acts)) return o; } catch (e) {} }
  if (compteVide()) throw new Error('sauvegarde illisible');
  return null;
}
// premier passage : en partant sur le Drive, les données d'avant la synchro fusionnée deviennent la base du Drive
// (elles l'emportent ensuite sur les données « premier passage » d'un autre appareil, qui n'ajoute que ce qui manque)
function syBase() { const base = B36(Math.min(S.updatedAt || nowC(), nowC()), 9) + '000' + '0000'; for (const rk of Object.keys(SY.t)) for (const k of Object.keys(SY.t[rk])) if (SY.t[rk][k].startsWith(MIN_ST)) SY.t[rk][k] = base; }
function syncRaw() { syBase(); return {...serialize(), _sync: {v: 1, t: encT(SY.t), fd: SY.fd, rd: SY.rd, reset: SY.reset}}; }
// écrit un fichier du dossier caché (id vide : nouveau) ; rend {id, modifiedTime}
async function driveEcrit(id, meta, txt) {
  if (!id) meta.parents = ['appDataFolder'];
  const bnd = '507b' + Math.random().toString(36).slice(2);
  const body = '--' + bnd + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(meta) + '\r\n--' + bnd + '\r\nContent-Type: application/json\r\n\r\n' + txt + '\r\n--' + bnd + '--';
  const url = 'https://www.googleapis.com/upload/drive/v3/files' + (id ? '/' + id : '') + '?uploadType=multipart&fields=id,modifiedTime';
  return (await gfetch(url, {method: id ? 'PATCH' : 'POST', headers: {'Content-Type': 'multipart/related; boundary=' + bnd}, body})).json();
}
async function driveUpload() {
  const up = String(Math.max(Date.now(), S.updatedAt || 0)), txt = JSON.stringify(syncRaw());
  const t0 = Date.now(), j = await driveEcrit(CLOUD.fileId, {name: GFILE, mimeType: 'application/json', appProperties: {updatedAt: up, n: String(S.acts.length)}}, txt), t1 = Date.now();
  CLOUD.fileId = j.id || CLOUD.fileId;
  // horloge propre à l'appli : l'heure d'enregistrement donnée par Google corrige l'heure de l'appareil
  const sv = Date.parse(j.modifiedTime || ''); if (sv && t1 - t0 < 10000) { SY.off = Math.round(sv - (t0 + t1) / 2); if (Math.abs(SY.off) > 120000 && !CLOUD.offWarn) { CLOUD.offWarn = true; toast('L\'heure de cet appareil a ' + Math.round(Math.abs(SY.off) / 60000) + ' min d\'écart : la synchronisation utilise l\'heure de Google', 4500); } }
  return j;
}
function cloudPush() { if (!CLOUD.mode || !driveOn()) return; clearTimeout(CLOUD.pushT); CLOUD.pushT = setTimeout(() => cloudSync().catch(() => {}), 2000); }
