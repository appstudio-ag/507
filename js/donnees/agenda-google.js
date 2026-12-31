'use strict'; // 507 · Données : envoi des contrats vers le Google Agenda de l'utilisateur (calendrier « 507 » à part), réglage et aide (voir CARTE.md)
// ===================================================================
// GOOGLE AGENDA (V22.48) : l'appli écrit directement dans le compte Google de l'utilisateur, sans aucun serveur.
// L'autorisation demandée (calendar.app.created) ne donne accès qu'aux calendriers créés par 507, jamais aux autres.
// S.p.gcal = 'oui' : envoi activé ; S.p.gcalId : calendrier « 507 » (synchronisés, donc valables sur tous les appareils).
// Un événement par jour avec horaires, sinon un événement « journée » par suite de jours. Aucun montant n'est envoyé.
// ===================================================================
const GCSCOPE = 'https://www.googleapis.com/auth/calendar.app.created', GCAPI = 'https://www.googleapis.com/calendar/v3/';
const GCID = '507-agenda-id', GCSIG = '507-agenda-sig', GCASK = '507-agenda-ask'; // gardés sur l'appareil : dernier calendrier connu, dernier envoi, activation en cours (retour de Google)
const GC_JOURS = 366; // contrats terminés depuis plus d'un an : plus envoyés, leurs événements restent tels quels
const GC = {busy: false, again: false, n: 0, status: '', auth: false, gone: false, wait: 0, last: 0, vu: '', ech: 0, tm: null, coul: false, ids: new Set()}; // coul, ids : envoi immédiat à faire (gcVite)
const gcOn = () => S.p.gcal === 'oui';
const gcScope = () => (CLOUD.sc || '').split(' ').includes(GCSCOPE);
const gcPret = () => !TEST && CLOUD.mode === 'drive' && driveOn() && !!tokOk() && CLOUD.vu === CLOUD.tok;
const gcDraw = () => { for (const L of LAYERS) if (L.kind === 'settings') drawLayer(L); };

// ---------- événements voulus ----------
// couleur de l'événement, choisie par employeur (S.emps[nom].coul) : [numéro chez Google, nom, teinte affichée dans l'appli] ; '' = couleur du calendrier
const GC_COUL = [['11', 'rouge', '#D50000'], ['4', 'rose', '#E67C73'], ['6', 'orange', '#F4511E'], ['5', 'jaune', '#F6BF26'], ['2', 'vert clair', '#33B679'], ['10', 'vert', '#0B8043'], ['7', 'bleu clair', '#039BE5'], ['9', 'bleu', '#3F51B5'], ['1', 'lavande', '#7986CB'], ['3', 'violet', '#8E24AA'], ['8', 'gris', '#616161']];
const gcCoul = a => { const c = (S.emps[(a.emp || '').trim()] || {}).coul; return GC_COUL.some(x => x[0] === c) ? c : ''; };
const gcTitre = a => [a.prod, a.emp].map(x => String(x || '').trim()).filter(Boolean).join(' – ') || typeNom(a); // « Nom du tournage – Employeur »
const gcJours = a => a.type === 'emploi' && !isAE(a) ? dayList(a) : rangeList(D(a.start), Math.max(D(a.start), D(a.end || a.start))); // facture, formation : toute la période
const gcHash = s => { let a = 0x811c9dc5, b = 0x1505; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b, 33) ^ c; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
// identifiant toujours identique pour un contrat et un jour : deux appareils ne créent jamais de doublon (Google n'accepte que a-v et 0-9)
const gcIdEv = (a, d) => 'c' + [...String(a.id)].map(c => c.codePointAt(0).toString(16).padStart(2, '0')).join('') + 'd' + DS(d).replace(/-/g, '');
const GC_MIEN = /^c[0-9a-f]+d(\d{8})$/;
// V23.1 mission qui passe minuit : l'événement s'arrête à 23 h 59 le jour du début, il ne déborde pas sur le lendemain ; les vraies heures sont dans la note. Seul l'agenda change, pas les heures de 507.
const gcHeure = m => Math.floor(m % 1440 / 60) + 'h' + (m % 60 ? String(m % 60).padStart(2, '0') : '');
const gcNote = di => di.e > 1440 ? 'De ' + gcHeure(di.s) + ' à ' + gcHeure(di.e) + ' le lendemain.' : '';
// empreinte d'un événement avec la couleur c
const gcEmpr = (v, c) => gcHash('1|' + v.t + '|' + v.s + '|' + v.e + '|' + c + (v.n && '|' + v.n));
// Map identifiant → {t: titre, s, e : début et fin, j : journée entière, c : couleur, n : note, h : empreinte}. Arrêts, congés et suspensions : jamais envoyés.
function gcEvts(W) {
  const out = new Map(), p2 = n => String(n).padStart(2, '0'), at = (d, m) => DS(d + Math.floor(m / 1440)) + 'T' + p2(Math.floor(m % 1440 / 60)) + ':' + p2(m % 60) + ':00';
  for (const a of S.acts) {
    if (!a.start || (a.type !== 'emploi' && a.type !== 'formation')) continue;
    const t = gcTitre(a), c = gcCoul(a), L = []; let run = null;
    gcJours(a).forEach((d, i) => {
      const di = a.type === 'emploi' && !isAE(a) ? dayInfo(a, i, 0) : null;
      if (di) { run = null; L.push({d, f: d, s: at(d, di.s), e: at(d, di.e >= 1440 ? Math.max(di.s, 1439) : di.e), n: gcNote(di)}); return; }
      if (run && run.f === d - 1) { run.f = d; return; }
      run = {d, f: d}; L.push(run);
    });
    for (const x of L) if (x.f >= W) { const n = x.n || '', j = !x.s, s = j ? DS(x.d) : x.s, e = j ? DS(x.f + 1) : x.e, v = {t, s, e, j, c, n}; v.h = gcEmpr(v, c); out.set(gcIdEv(a, x.d), v); }
  }
  return out;
}
const gcFuseau = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Paris'; } catch (e) { return 'Europe/Paris'; } };
// vide = événement déjà envoyé : efface l'autre forme de date (journée ↔ horaires) ; la couleur n'est renvoyée que si elle a changé dans 507, pour garder celle changée à la main dans Google Agenda
function gcCorps(id, v, vide) {
  const tz = gcFuseau(), q = x => v.j ? {date: x, ...(vide ? {dateTime: null, timeZone: null} : {})} : {dateTime: x, timeZone: tz, ...(vide ? {date: null} : {})};
  return {id, status: 'confirmed', summary: v.t, description: (v.n ? v.n + '\n\n' : '') + 'Envoyé par 507. Pour le changer, modifie le contrat dans 507.', start: q(v.s), end: q(v.e), extendedProperties: {private: {h: v.h, c: v.c || '0'}}, ...(v.c && !(vide && vide.c === v.c) ? {colorId: v.c} : {})};
}

// ---------- échanges avec Google ----------
// V23.4 délai maximal : sans lui, une demande restée sans réponse bloquait tous les envois suivants. Erreur sans code = réseau : reprise automatique.
const gcMuet = () => { throw new Error('réseau'); };
async function gcFetch(path, method = 'GET', body) {
  for (let n = 0; ; n++) {
    if (!tokOk()) throw Object.assign(new Error('jeton'), {code: 401, why: ''});
    const r = await fetch(GCAPI + path, {method, headers: {Authorization: 'Bearer ' + CLOUD.tok, ...(body ? {'Content-Type': 'application/json'} : {})}, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(3e4)}).catch(gcMuet);
    if (r.ok) return r.status === 204 ? null : r.json().catch(gcMuet);
    let j = null; try { j = await r.json(); } catch (e) {}
    const er = (j && j.error) || {}, why = [...(er.errors || []), ...(er.details || [])].map(x => x.reason || '').join(' ');
    // trop de demandes d'un coup ou panne passagère : on attend un peu et on recommence
    if ((r.status === 429 || r.status >= 500 || /rateLimit|RATE_LIMIT|quota/i.test(why)) && n < 4) { await new Promise(ok => setTimeout(ok, 800 * 2 ** n + Math.random() * 400)); continue; }
    throw Object.assign(new Error('Google Agenda ' + r.status), {code: r.status, why});
  }
}
const gcCal = () => 'calendars/' + encodeURIComponent(S.p.gcalId);
// événements déjà envoyés (les autres, ajoutés à la main dans ce calendrier, ne sont jamais touchés)
async function gcListe(W) {
  const R = new Map(); let pt = '';
  do {
    const q = new URLSearchParams({maxResults: '2500', singleEvents: 'true', timeMin: DS(W) + 'T00:00:00Z', fields: 'nextPageToken,items(id,extendedProperties/private)'}); if (pt) q.set('pageToken', pt);
    const r = await gcFetch(gcCal() + '/events?' + q);
    for (const x of r.items || []) if (GC_MIEN.test(x.id)) { const v = (x.extendedProperties || {}).private || {}; R.set(x.id, {h: v.h || '', c: v.c && v.c !== '0' ? v.c : ''}); }
    pt = r.nextPageToken || '';
  } while (pt);
  return R;
}
// une écriture : ajout, changement ou suppression d'un événement
function gcOp(o) {
  const u = gcCal() + '/events', x = u + '/' + o.id;
  if (o.sup) return ['DELETE', x];
  if (o.av && !(o.av.c && !o.v.c)) return ['PATCH', x, gcCorps(o.id, o.v, o.av)]; // PATCH : garde la couleur ou le rappel changés à la main dans Google Agenda
  return o.av || o.remis ? ['PUT', x, gcCorps(o.id, o.v)] : ['POST', u, gcCorps(o.id, o.v)]; // PUT : couleur retirée (l'événement reprend celle du calendrier), ou événement supprimé puis remis
}
// V22.49 envoi par paquets (50 au plus, limite de Google) : 200 contrats partent en quelques secondes. Renvoie [{code, why}] dans l'ordre, ou null si Google refuse les paquets.
async function gcPaquet(L) {
  if (!tokOk()) throw Object.assign(new Error('jeton'), {code: 401, why: ''});
  const b = '507p' + Math.random().toString(36).slice(2), T = new TextEncoder();
  const corps = L.map((o, i) => { const [m, u, c] = gcOp(o), t = c ? JSON.stringify(c) : ''; return '--' + b + '\r\nContent-Type: application/http\r\nContent-ID: <' + i + '>\r\n\r\n' + m + ' /calendar/v3/' + u + '\r\n' + (t ? 'Content-Type: application/json; charset=UTF-8\r\nContent-Length: ' + T.encode(t).length + '\r\n' : '') + '\r\n' + t + '\r\n'; }).join('') + '--' + b + '--\r\n';
  const r = await fetch('https://www.googleapis.com/batch/calendar/v3', {method: 'POST', headers: {Authorization: 'Bearer ' + CLOUD.tok, 'Content-Type': 'multipart/mixed; boundary=' + b}, body: corps, signal: AbortSignal.timeout(45e3)}).catch(gcMuet);
  if (r.status === 401) throw Object.assign(new Error('jeton'), {code: 401, why: ''});
  if (r.status === 429 || r.status >= 500) return L.map(() => ({code: r.status, why: ''}));
  const sep = (/boundary="?([^";]+)/.exec(r.headers.get('content-type') || '') || [])[1]; if (!r.ok || !sep) return null;
  const R = [];
  for (const x of (await r.text().catch(gcMuet)).split('--' + sep)) {
    const n = /Content-ID:\s*<?response-<?(\d+)/i.exec(x), c = /HTTP\/[\d.]+ (\d{3})/.exec(x); if (!n || !c) continue;
    R[+n[1]] = {code: +c[1], why: [...x.matchAll(/"reason":\s*"([^"]+)"/g)].map(y => y[1]).join(' ')};
  }
  return L.every((o, i) => R[i]) ? R : null;
}
const gcUn = o => gcFetch(gcOp(o)[1], gcOp(o)[0], gcOp(o)[2]).then(() => ({code: 200, why: ''}), e => { if (e.code == null) throw e; return {code: e.code, why: e.why}; }); // secours : un par un
// envoie toute la liste ; GC.n = ce qui reste, juste même si l'envoi est coupé
async function gcEnvoi(L) {
  let taille = 50, essais = 0, paquets = true;
  while (L.length) {
    const lot = L.slice(0, paquets ? taille : 1); let R = paquets ? await gcPaquet(lot) : [await gcUn(lot[0])];
    if (!R) { paquets = false; continue; }
    L.splice(0, lot.length); const re = []; let lent = false;
    lot.forEach((o, i) => {
      const {code, why} = R[i];
      if (code < 300 || (o.sup && (code === 404 || code === 410))) return; // fait, ou déjà supprimé
      if (code === 409 && !o.sup && !o.remis) { re.push({...o, remis: true}); return; } // créé par un autre appareil, ou supprimé puis remis
      if (code === 404 && o.av) { re.push({id: o.id, v: o.v}); return; } // supprimé entre-temps
      if (code === 429 || code >= 500 || /rateLimit|RATE_LIMIT|quota/i.test(why)) { lent = true; re.push(o); return; }
      L.unshift(...re, ...lot.slice(i)); GC.n = L.length; throw Object.assign(new Error('Google Agenda ' + code), {code: code === 404 ? 400 : code, why});
    });
    L.unshift(...re); GC.n = L.length; gcDraw();
    if (!lent) { essais = 0; continue; }
    if (++essais > 5) throw Object.assign(new Error('Google Agenda occupé'), {code: 429, why: ''});
    taille = Math.max(5, taille >> 1); await new Promise(ok => setTimeout(ok, 1000 * 2 ** (essais - 1) + Math.random() * 500)); // Google demande de ralentir
  }
}
function gcErreur(e) {
  if (e.code == null || e.code === 401) return; // hors ligne ou jeton expiré : l'envoi reprendra tout seul
  if (e.code === 404 || e.code === 410) { GC.gone = true; return; }
  if (e.code === 403 && /accessNotConfigured|SERVICE_DISABLED/.test(e.why)) { GC.status = 'Google Agenda n\'est pas encore ouvert à 507. Réessaie plus tard.'; GC.wait = Date.now() + 36e5; return; }
  if (e.code === 403 && !/rateLimit|RATE_LIMIT|quota/i.test(e.why)) { GC.auth = true; return; }
  if (e.code === 429) { GC.wait = Date.now() + 6e4; return; } // trop d'envois d'un coup : suite dans une minute
  GC.status = 'Google Agenda ne répond pas (' + e.code + '). Nouvel essai dans quelques minutes.'; GC.wait = Date.now() + 3e5;
}
// Compare ce qui devrait être dans le calendrier et ce qui y est, puis ajoute, change ou supprime seulement les écarts.
// Appelé après chaque synchro Drive réussie (drive.js) : les données de tous les appareils sont alors réunies.
// V22.49 envoi coupé (réseau, appli quittée, limite de Google) : il reprend tout seul, sans attendre la synchro Drive (gcReprend).
const gcCle = () => S.updatedAt + '|' + TODAY + '|' + S.p.gcalId;
const gcFini = () => GC.vu === gcCle();
function gcReprend() {
  clearTimeout(GC.tm); GC.tm = null;
  if (!gcOn() || gcFini() || GC.auth || GC.gone) return;
  GC.tm = setTimeout(() => { GC.tm = null; gcSync().catch(() => {}); }, Math.max(GC.wait - Date.now(), Math.min(3e5, 4000 * 2 ** GC.ech)));
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && GC.tm) { GC.ech = 0; gcSync().catch(() => {}); } }); // retour dans l'appli, même avec les Réglages ouverts
async function gcSync(force) {
  if (!gcPret() || !gcOn() || navigator.onLine === false) return;
  if (GC.busy) { GC.again = true; return; }
  if (!force && (GC.gone || Date.now() < GC.wait || gcFini())) return;
  if (!gcScope()) { if (!GC.auth) { GC.auth = true; gcDraw(); } return; }
  if (!S.p.gcalId) { GC.gone = true; gcDraw(); return; }
  const vu = gcCle(), W = TODAY - GC_JOURS, E = gcEvts(W), sig = S.p.gcalId + '|' + E.size + '|' + gcHash([...E].map(([k, v]) => k + v.h).sort().join());
  if (!force && localStorage.getItem(GCSIG) === sig) { GC.vu = vu; return; }
  GC.busy = true; GC.again = false; GC.coul = false; GC.ids = new Set(); GC.auth = false; GC.gone = false; GC.status = ''; GC.wait = 0; GC.n = 0; gcDraw();
  try {
    const R = await gcListe(W), todo = [];
    for (const [id, v] of E) { const av = R.get(id); if (!av || av.h !== v.h) todo.push({id, v, av}); }
    for (const id of R.keys()) if (!E.has(id) && GC_MIEN.exec(id)[1] >= DS(W).replace(/-/g, '')) todo.push({id, sup: true});
    // les jours à venir d'abord (le plus proche en premier), puis les jours passés, du plus récent au plus ancien
    const J = DS(TODAY).replace(/-/g, ''), jr = o => GC_MIEN.exec(o.id)[1];
    todo.sort((x, y) => { const a = jr(x), b = jr(y), fa = a >= J, fb = b >= J; return fa !== fb ? (fa ? -1 : 1) : a === b ? 0 : (a < b) === fa ? -1 : 1; });
    GC.n = todo.length; if (todo.length) { gcDraw(); await gcEnvoi(todo); }
    localStorage.setItem(GCSIG, sig); GC.vu = vu; GC.last = Date.now(); GC.ech = 0;
  } catch (e) { gcErreur(e); GC.ech++; }
  GC.busy = false; gcDraw();
  if (GC.again && !GC.wait) { GC.again = false; gcSync().catch(() => {}); } else gcReprend();
  gcViteGo();
}
// Envoi immédiat, sans attendre la synchro Drive (elle attend 2 s, la fermeture des fenêtres, puis envoie toute la sauvegarde) :
// V23.3 couleur choisie dans la fiche (sans id) : seulement les événements dont seule la couleur diffère ; V23.5 fiche enregistrée (id) : seulement les événements de ce contrat.
// Le reste (autres contrats, suppressions) attend gcSync, après la fusion avec les autres appareils.
const gcReste = () => GC.coul || GC.ids.size > 0;
async function gcVite(id) {
  if (id) GC.ids.add(id); else GC.coul = true;
  return gcViteGo();
}
async function gcViteGo() {
  if (GC.busy || !gcReste() || !gcPret() || !gcOn() || !gcScope() || !S.p.gcalId || GC.gone || Date.now() < GC.wait || navigator.onLine === false) return; // reprise à la fin de l'envoi en cours, au retour dans l'appli ou par gcSync
  const coul = GC.coul, ids = GC.ids, P = new Set([...ids].map(x => gcIdEv({id: x}, TODAY).slice(0, -8))), mien = k => P.has(k.slice(0, -8)); let fait = false;
  GC.busy = true; GC.coul = false; GC.ids = new Set(); gcDraw();
  try {
    const W = TODAY - GC_JOURS, E = gcEvts(W), R = await gcListe(W), todo = [];
    for (const [k, v] of E) { const av = R.get(k); if (mien(k) ? !av || av.h !== v.h : coul && av && av.h !== v.h && av.h === gcEmpr(v, av.c)) { todo.push({id: k, v, av}); fait = fait || mien(k); } }
    for (const k of R.keys()) if (mien(k) && !E.has(k) && GC_MIEN.exec(k)[1] >= DS(W).replace(/-/g, '')) { todo.push({id: k, sup: true}); fait = true; } // jour retiré du contrat
    if (todo.length) await gcEnvoi(todo);
    GC.ech = 0; if (fait && !$('#toast.on.act')) toast('Reçu par Google Agenda'); // un message avec « Annuler » reste affiché
  } catch (e) { GC.coul = GC.coul || coul; for (const x of ids) GC.ids.add(x); gcErreur(e); GC.ech++; }
  GC.busy = false; gcDraw();
  if (GC.again && !GC.wait) { GC.again = false; gcSync().catch(() => {}); } else if (gcReste() && !GC.wait && tokOk() && GC.ech < 3) setTimeout(() => gcViteGo(), GC.ech ? 3000 : 0);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) gcViteGo(); });

// ---------- activer, arrêter, retirer ----------
// L'autorisation passe par la même connexion Google que la sauvegarde ; la suite est faite au retour (gcRetour).
function gcActive() {
  if (!gcPret()) return;
  GC.status = ''; GC.auth = false;
  if (gcScope()) return gcLance();
  try { localStorage.setItem(GCASK, String(Date.now())); } catch (e) {}
  cloudLogin(GCSCOPE);
}
// retour de Google après une demande d'autorisation ; ok = false : refusée ou fenêtre fermée
function gcRetour(ok) {
  const t = +localStorage.getItem(GCASK) || 0; if (!t) return false;
  localStorage.removeItem(GCASK); if (Date.now() - t > 6e5) return false; // demande abandonnée
  if (ok && gcScope()) gcLance(); else { GC.status = 'Google Agenda n\'a pas été autorisé. Touche de nouveau le bouton et accepte la demande de Google.'; toast(GC.status, 5000); gcDraw(); }
  return true;
}
async function gcLance() {
  if (GC.busy) return;
  GC.busy = true; GC.status = ''; GC.auth = false; GC.gone = false; GC.wait = 0; gcDraw();
  let ok = false;
  try {
    let id = S.p.gcalId || localStorage.getItem(GCID) || '';
    if (id) id = await gcFetch('calendars/' + encodeURIComponent(id)).then(() => id, e => { if (e.code === 404 || e.code === 410 || e.code === 403 && !/accessNotConfigured|SERVICE_DISABLED|rateLimit|quota/i.test(e.why)) return ''; throw e; }); // calendrier supprimé, ou d'un autre compte Google
    if (!id) id = (await gcFetch('calendars', 'POST', {summary: '507', description: 'Tes contrats, envoyés par l\'appli 507. Les changements se font dans l\'appli.', timeZone: gcFuseau()})).id;
    S.p.gcalId = id; S.p.gcal = 'oui'; try { localStorage.setItem(GCID, id); } catch (e) {}
    changed(); ok = true; toast('Google Agenda activé : tes contrats s\'ajoutent au calendrier « 507 »', 4000);
  } catch (e) { gcErreur(e); if (e.code == null) GC.status = 'Google Agenda est injoignable (hors ligne ?)'; if (e.code === 401) GC.status = 'Reconnecte-toi à Google, puis réessaie.'; if (GC.auth && !gcOn()) GC.status = 'Google n\'a pas donné accès à ton agenda. Réessaie et accepte la demande.'; if (GC.status) toast(GC.status, 4500); }
  GC.busy = false; if (ok) gcSync(true); else gcDraw();
}
function gcArret() { S.p.gcal = ''; GC.status = ''; GC.auth = false; GC.gone = false; changed(); toast('Envoi vers Google Agenda arrêté'); }
async function gcRetire(id, muet) {
  if (!id || !gcPret() || !gcScope()) return;
  try { await gcFetch('calendars/' + encodeURIComponent(id), 'DELETE').catch(e => { if (e.code !== 404 && e.code !== 410) throw e; }); }
  catch (e) { if (!muet) toast('Le calendrier « 507 » n\'a pas pu être supprimé. Réessaie plus tard.', 4000); return; }
  try { localStorage.removeItem(GCID); localStorage.removeItem(GCSIG); } catch (e) {}
  if (S.p.gcalId === id) { S.p.gcalId = ''; S.p.gcal = ''; changed(); }
  if (!muet) toast('Calendrier « 507 » supprimé de ton Google Agenda');
}
// restauration d'une sauvegarde : le réglage de l'agenda reste celui d'aujourd'hui (sinon l'ancien calendrier serait oublié et créé en double)
function gcGarde(f) { const {gcal, gcalId, docs, docNo, docAsk} = S.p; f(); Object.assign(S.p, {gcal, gcalId, docs, docNo, docAsk}); } // V24.86 et celui des documents

// ---------- réglage (Réglages › Compte) et aide ----------
function gcH() {
  const on = gcOn(), pret = gcPret(), ok = on && pret && !GC.auth && !GC.gone && !GC.status, coupe = ok && !GC.busy && !gcFini() && GC.n > 0;
  const et = GC.busy ? ['', GC.n ? 'envoi : ' + plural(GC.n, 'reste', 'restent') : 'envoi…'] : gcFini() ? ['ok', 'à jour'] : GC.n ? ['amb', plural(GC.n, 'reste', 'restent') + ' à envoyer'] : ['', 'en attente'];
  let o = '<div class="card"><div class="ct">' + titR('agenda', 'Google Agenda') + (ok ? '<span class="pill ' + et[0] + '">' + et[1] + '</span>' : '') + '</div>';
  o += '<button class="swl" data-a="gcTog" role="switch" aria-checked="' + on + '"' + (pret || on ? '' : ' disabled') + ' style="text-align:left' + (pret || on ? '' : ';opacity:.5') + '"><span class="sw' + (on ? ' on' : '') + '"><i></i></span>Mes contrats dans mon agenda</button>';
  o += '<div class="sub" style="margin-top:6px">' + (pret || on ? 'Tes contrats vont tout seuls dans ton Google Agenda, dans un calendrier « 507 » à part. Quand tu modifies ou supprimes un contrat, le calendrier suit. Aucun montant n\'est envoyé.' : 'Connecte d\'abord Google Drive, juste au-dessus.') + '</div>';
  if (on && pret && GC.auth) o += '<div class="small" style="color:var(--amb-t);margin-top:8px">Google demande ton accord pour écrire dans ton agenda.</div><button class="btn s p w" data-a="gcAuth" style="margin-top:8px">Autoriser Google Agenda</button>';
  else if (on && pret && GC.gone) o += '<div class="small" style="color:var(--amb-t);margin-top:8px">Le calendrier « 507 » n\'existe plus dans ton Google Agenda.</div><button class="btn s p w" data-a="gcAuth" style="margin-top:8px">Le recréer</button>';
  else if (coupe) o += '<div class="small" style="color:var(--amb-t);margin-top:8px">L\'envoi n\'est pas terminé. Il reprend tout seul quand 507 est ouverte.</div><button class="btn s p w" data-a="gcGo" style="margin-top:8px">Continuer maintenant</button>';
  else if (ok && GC.busy && GC.n > 50) o += '<div class="small" style="margin-top:8px">Garde 507 ouverte jusqu\'à la fin de l\'envoi.</div>';
  else if (GC.status) o += '<div class="small" style="color:var(--red);margin-top:8px">' + esc(GC.status) + '</div>';
  o += '<button class="li" data-a="gcAide" style="margin-top:8px"><div class="sp"><b>Voir mes contrats dans mon calendrier</b><span>iPhone, Android et ordinateur</span></div>' + I.right + '</button>';
  if (!on && S.p.gcalId && pret) o += '<button class="lnk" data-a="gcSup" style="margin-top:8px">Supprimer le calendrier « 507 » de mon Google Agenda</button>';
  return o + '</div>';
}
function gcAct(n) {
  if (n === 'gcTog') return gcOn() ? gcArret() : gcActive();
  if (n === 'gcAuth') return gcActive();
  if (n === 'gcGo') { GC.wait = 0; GC.ech = 0; return gcSync(true); }
  if (n === 'gcAide') return openGcAide();
  if (n === 'gcSup') { const id = S.p.gcalId; return openAsk({title: 'Supprimer le calendrier « 507 » ?', ok: 'Supprimer', body: () => '<div class="sub">Il disparaît de ton Google Agenda, avec tous les événements envoyés par 507. Tes contrats restent dans l\'appli, et tes autres calendriers ne changent pas.</div>', onOk: () => gcRetire(id)}); }
}
const GC_ETAPES = {
  iphone: ['Sur iPhone, dans Calendrier', ['Ouvre les <b>Réglages</b> de l\'iPhone, puis <b>Calendrier</b> (dans <b>Apps</b> sur les iPhone récents).', 'Touche <b>Comptes Calendrier</b>, puis <b>Ajouter un compte</b> et <b>Google</b>. Choisis le même compte Google que dans 507. S\'il est déjà là, touche-le.', 'Active <b>Calendriers</b>, puis touche <b>Enregistrer</b>.', 'Ouvre l\'appli <b>Calendrier</b> : tes contrats sont dans le calendrier « 507 ».'],
    'Le calendrier « 507 » n\'apparaît pas ? Ouvre <a href="https://calendar.google.com/calendar/syncselect" target="_blank" rel="noopener">cette page de Google</a>, coche « 507 » et enregistre. Sur iPhone, un changement met de quelques minutes à quelques heures à s\'afficher, selon les réglages du téléphone. Dans Calendrier, tous les contrats ont la couleur du calendrier « 507 » : pour voir une couleur par employeur, installe l\'appli Google Agenda.'],
  android: ['Sur Android', ['Ouvre l\'appli <b>Google Agenda</b>, avec le même compte Google que dans 507.', 'Touche le menu <b>☰</b> en haut à gauche.', 'Vérifie que <b>507</b> est coché dans la liste.'], ''],
  ordi: ['Sur ordinateur', ['Ouvre <a href="https://calendar.google.com" target="_blank" rel="noopener">calendar.google.com</a> avec le même compte Google que dans 507.', 'Le calendrier <b>507</b> est à gauche, dans « Mes agendas ».'], ''],
};
function openGcAide() {
  const s = instState(), pre = s.ios ? 'iphone' : s.android ? 'android' : 'ordi', K = [pre, ...Object.keys(GC_ETAPES).filter(k => k !== pre)];
  openLayer({html: () => sheet({title: 'Voir mes contrats', sub: 'Dans le calendrier de ton téléphone', body: (gcOn() ? '' : '<div class="eb">Active d\'abord « Mes contrats dans mon agenda » dans les Réglages.</div>') + K.map(k => { const [t, l, p] = GC_ETAPES[k]; return '<div class="card"><h3>' + t + '</h3>' + l.map((x, i) => '<div class="inst-st"><span class="n">' + (i + 1) + '</span><span class="sp">' + x + '</span></div>').join('') + (p ? '<div class="sub" style="margin-top:10px">' + p + '</div>' : '') + '</div>'; }).join(''), back: true}), act: () => {}, input: () => {}});
}
// fiche contrat (V23) : pastille à droite du champ Employeur, seulement si l'envoi est activé. Un appui ouvre les couleurs juste dessous (GCP, hors de la fiche redessinée, pour l'animation).
const gcTeinte = a => (GC_COUL.find(x => x[0] === gcCoul(a)) || [])[2] || '';
const gcRond = h => h ? '<i style="background:' + h + '"></i>' : '<i class="v"></i>'; // pointillés : pas de couleur, l'événement prend celle du calendrier
// V23.2 petit rond devant le nom dans la liste de l'Agenda : seulement si l'envoi est activé et une couleur choisie ; rien pour un arrêt ou un congé (jamais envoyé)
const gcPt = a => { const h = gcOn() && !isArret(a) ? gcTeinte(a) : ''; return h ? '<i class="gpt" style="background:' + h + '" aria-hidden="true"></i>' : ''; };
function gcDotH(a) { return gcOn() ? '<button type="button" class="gdot" data-a="gcOpen" aria-label="Couleur dans ton agenda" aria-haspopup="true" aria-expanded="false">' + gcRond(gcTeinte(a)) + '</button>' : ''; }
function gcDot(L, F) { const i = L.el && L.el.querySelector('.gdot i'), h = gcTeinte(F.a); if (i) { i.className = h ? '' : 'v'; i.style.background = h; } } // la couleur suit le nom pendant la frappe (rond modifié sur place : le remplacer sous le doigt perdrait l'appui)
let GCP = null; // couleurs ouvertes : {m, b}
const gcPal = () => GCP && GCP.m.isConnected ? GCP : (GCP = null);
function gcPalClose() {
  const P = gcPal(); if (!P) return; GCP = null;
  P.b.classList.remove('on'); P.b.setAttribute('aria-expanded', 'false'); if (P.m.contains(document.activeElement)) P.b.focus({preventScroll: true});
  P.m.classList.remove('in'); P.m.classList.add('out'); setTimeout(() => P.m.remove(), RM() ? 0 : 130); bkSync();
}
document.addEventListener('pointerdown', e => { if (gcPal() && !(e.target.closest && e.target.closest('.gpal,.gdot'))) gcPalClose(); }, true);
function gcPalOpen(L, F) {
  if (gcPal()) return gcPalClose();
  if (!(F.a.emp || '').trim()) return toast('Écris d\'abord le nom ' + (isAE(F.a) ? 'du client' : 'de l\'employeur'));
  sugClose(); if (L.pending) drawLayer(L, true); // nom tout juste tapé : la fiche se redessine avant, pas par-dessus les couleurs
  const b = L.el.querySelector('.gdot'), c = gcCoul(F.a); if (!b) return;
  const m = document.createElement('div'); m.className = 'gpal'; m.setAttribute('role', 'group'); m.setAttribute('aria-label', 'Couleur dans ton agenda');
  m.innerHTML = '<div class="t">Couleur dans ton agenda</div><div class="g">' + [['', 'pas de couleur', ''], ...GC_COUL].map(([v, l, h]) => '<button type="button" data-a="gcCoul" data-v="' + v + '" class="' + (c === v ? 'on' : '') + '" aria-label="' + l + '" title="' + l + '" aria-pressed="' + (c === v) + '">' + gcRond(h) + '</button>').join('') + '</div>';
  b.parentElement.appendChild(m); GCP = {m, b}; b.classList.add('on'); b.setAttribute('aria-expanded', 'true');
  m.scrollIntoView({block: 'nearest'}); m.classList.add('in'); bkSync();
}
function gcFicheAct(L, F, n, el) {
  if (n === 'gcOpen') return gcPalOpen(L, F);
  const k = (F.a.emp || '').trim(); if (!k) return;
  const e = S.emps[k] = S.emps[k] || {conv: '', baseH: '', baseS: '', rate: '', custom: {}};
  if (el.dataset.v) e.coul = el.dataset.v; else delete e.coul;
  changed(true); gcDot(L, F); gcPalClose(); gcVite();
}
