'use strict'; // 507 · Données : copie des documents importés dans le Google Drive de l'utilisateur (dossier « 507 »), réouverture, réglage (voir CARTE.md)
// ===================================================================
// MES DOCUMENTS DANS GOOGLE DRIVE (V24.86) : facultatif, éteint au départ, un interrupteur par type de document.
// L'autorisation demandée (drive.file) ne donne accès qu'aux fichiers créés par 507, jamais au reste du Drive.
// S.p.docs = 'oui' : copie activée ; S.p.docNo : types refusés (« cs dsm »), tous les types au départ.
// Seuls les documents reconnus par le lecteur sont proposés (V24.87 : plus de contrats de travail, pas lus par 507).
// Un contrat retient seulement l'empreinte de son bulletin (a.dbul : une par page), écrite aussi sur le fichier du Drive (appProperties) :
// 507 le retrouve même renommé ou déplacé, depuis tous les appareils, et n'envoie jamais deux fois le même document.
// Rien ne part avant l'enregistrement de la fiche. En attendant le réseau, le document reste sur l'appareil (IndexedDB « 507-docs »).
// ===================================================================
const DOCSCOPE = 'https://www.googleapis.com/auth/drive.file', DOCASK = '507-docs-ask', DOCDOS = '507-docs-dossier'; // activation en cours ; dossier « 507 » connu (lien des Réglages)
const DOC_MIME = 'application/vnd.google-apps.folder';
// [type, réglage, précision, dossier, fin du nom de fichier]
const DOC_T = [
  ['bul', 'Bulletins de paie', '', 'Bulletins de paie', 'bulletin de paie'],
  ['are', 'Notifications ARE', 'Ouverture de droits France Travail', 'France Travail', 'notification ARE'],
  ['dsm', 'Déclarations mensuelles', 'Justificatifs France Travail', 'France Travail', 'déclaration mensuelle'],
  ['cs', 'Congés spectacles', '', 'Congés Spectacles', 'congés spectacles'],
];
const DOC_LU = {bulletin: 'bul', 'ft-notif': 'are', 'ft-dsm': 'dsm', cs: 'cs'}; // document reconnu par le lecteur → type
const DOC = {q: new Map(), busy: false, again: false, auth: false, status: '', prop: [], wait: 0, ech: 0, tm: null, dos: {}};
const docOn = () => S.p.docs === 'oui';
const docScope = () => (CLOUD.sc || '').split(' ').includes(DOCSCOPE);
const docNon = () => new Set(String(S.p.docNo || '').split(' ').filter(Boolean));
const docVeut = t => DOC_T.some(x => x[0] === t) && !TEST && docOn() && driveOn() && !docNon().has(t);
const docCles = s => String(s || '').split(' ').filter(h => /^[0-9a-f]{32}$/.test(h));
const docMoi = () => localStorage.getItem(CPT) || '';
const docReste = () => [...DOC.q.values()].filter(x => x.cpt === docMoi() && (!x.att || docOn()));
// V25.0 copie pas activée : proposée après l'enregistrement du premier document importé. S.p.docAsk : 'non' = ne plus demander, sinon date à partir de laquelle redemander
const docPeut = () => !TEST && !docOn() && gcPret() && S.p.docAsk !== 'non' && !(S.p.docAsk > DS(TODAY));
const docLu = t => docVeut(t) || (docPeut() && !docNon().has(t)); // document dont il faut l'empreinte dès la lecture
const docDraw = () => { for (const L of LAYERS) if (L.kind === 'settings') drawLayer(L); };

// empreinte de chaque fichier, dans l'ordre des pages ; '' si le navigateur ne sait pas la calculer (rien n'est alors copié)
async function docCle(f) {
  try { return (await Promise.all([].concat(f).map(async x => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await x.arrayBuffer()))].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('')))).join(' '); }
  catch (e) { return ''; }
}

// ---------- file d'attente, gardée sur l'appareil jusqu'à l'arrivée dans le Drive ----------
let DOCDB = null;
const docDb = () => DOCDB = DOCDB || new Promise((ok, ko) => { const r = indexedDB.open('507-docs', 1); r.onupgradeneeded = () => r.result.createObjectStore('file', {keyPath: 'h'}); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => ko(r.error); });
const docTx = async (mode, f) => { const db = await docDb(); return new Promise((ok, ko) => { const t = db.transaction('file', mode), r = f(t.objectStore('file')); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => ko(t.error); }); };
async function docLit() { try { for (const x of await docTx('readonly', s => s.getAll())) if (!DOC.q.has(x.h)) DOC.q.set(x.h, x); } catch (e) {} } // sans IndexedDB : la file reste en mémoire
async function docOte(h) { DOC.q.delete(h); try { await docTx('readwrite', s => s.delete(h)); } catch (e) {} }
const docSansSuite = async () => { for (const x of [...DOC.q.values()]) if (x.att && !docOn()) await docOte(x.h); }; // accord refusé : les documents en attente sont oubliés
async function docOublie() { DOC.prop = []; for (const x of [...DOC.q.values()]) if (x.cpt === docMoi()) await docOte(x.h); } // effacement, ou données retirées de l'appareil

// document à copier : doc = {file, h} ; o = {d : date ou mois, emp}. Rend son empreinte, à garder sur la fiche ('' : pas copié)
function docGarde(t, doc, o) {
  if (!doc || !doc.file || !doc.h) return '';
  if (docPeut() && !docNon().has(t)) { DOC.prop.push([t, doc, o]); docAttend(); return ''; }
  if (!docVeut(t)) return '';
  const r = docFile(t, doc, o); if (r) r.then(() => { DOC.wait = 0; DOC.ech = 0; docGo(); }).catch(() => toast('Le document n\'a pas pu être copié dans ton Google Drive', 4500));
  return r ? doc.h : '';
}
// mise en file ; att : attend l'accord de Google (docOui), avec le contrat à relier ensuite. Rend la promesse du rangement sur l'appareil
function docFile(t, doc, o, att) {
  const T = DOC_T.find(x => x[0] === t), fs = [].concat(doc.file), hs = docCles(doc.h), d = o.d || DS(TODAY); if (hs.length !== fs.length) return null;
  const nom = [d, String(o.emp || '').replace(/[\\/\u0000-\u001f]+/g, ' ').trim(), T[4]].filter(Boolean).join(' '), cpt = docMoi();
  const X = fs.map((f, i) => {
    const type = f.type || (/\.pdf$/i.test(f.name) ? 'application/pdf' : 'image/' + ((/\.(png|webp)$/i.exec(f.name) || [0, 'jpeg'])[1]).toLowerCase());
    const x = {h: hs[i], an: d.slice(0, 4), dos: T[3], cpt, type, nom: nom + (fs.length > 1 ? ' page ' + (i + 1) : '') + '.' + type.split('/')[1].replace('jpeg', 'jpg'), buf: f, ...(att && {att: 1, id: o.id || '', hh: doc.h})};
    DOC.q.set(x.h, x); return x;
  });
  return (async () => {
    for (const x of X) {
      x.buf = await x.buf.arrayBuffer(); if (!DOC.q.has(x.h)) continue; // déjà parti
      try { await docTx('readwrite', s => s.put(x)); } catch (e) {}
    }
  })();
}

// ---------- échanges avec Google Drive ----------
// pas gfetch : une autorisation manquante ici ne doit jamais couper la sauvegarde
async function docFetch(url, opt = {}) {
  if (!gcPret()) throw Object.assign(new Error('jeton'), {code: 401, why: ''});
  const r = await fetch('https://www.googleapis.com/' + url, {signal: AbortSignal.timeout(opt.body ? 12e4 : 45e3), ...opt, headers: {...(opt.headers || {}), Authorization: 'Bearer ' + CLOUD.tok}});
  if (r.ok) return r;
  const er = ((await r.json().catch(() => null)) || {}).error || {};
  throw Object.assign(new Error('Drive ' + r.status), {code: r.status, why: [...(er.errors || []), ...(er.details || [])].map(x => x.reason || '').join(' ')});
}
const docCherche = async (k, v) => (await (await docFetch('drive/v3/files?spaces=drive&pageSize=10&orderBy=createdTime&fields=files(id,name,mimeType)&q=' + encodeURIComponent("appProperties has { key='" + k + "' and value='" + v + "' } and trashed=false"))).json()).files || [];
// dossier 507 / année / type : retrouvé par sa marque (même renommé), refait s'il a été supprimé
async function docDossier(an, dos) {
  let parent = null;
  for (const [v, name] of [['507', '507'], [an, an], [an + '/' + dos, dos]]) {
    if (!DOC.dos[v]) {
      const f = (await docCherche('dossier', v))[0];
      DOC.dos[v] = f ? f.id : (await (await docFetch('drive/v3/files?fields=id', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({name, mimeType: DOC_MIME, appProperties: {dossier: v}, ...(parent ? {parents: [parent]} : {})})})).json()).id;
      if (v === '507') try { localStorage.setItem(DOCDOS, DOC.dos[v]); } catch (e) {}
    }
    parent = DOC.dos[v];
  }
  return parent;
}
async function docEnvoie(x) {
  if ((await docCherche('doc', x.h)).length) return; // déjà dans le Drive
  const meta = {name: x.nom, parents: [await docDossier(x.an, x.dos)], appProperties: {doc: x.h}}, bnd = '507d' + Math.random().toString(36).slice(2);
  const body = new Blob(['--' + bnd + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(meta) + '\r\n--' + bnd + '\r\nContent-Type: ' + x.type + '\r\n\r\n', x.buf, '\r\n--' + bnd + '--']);
  await docFetch('upload/drive/v3/files?uploadType=multipart&fields=id', {method: 'POST', headers: {'Content-Type': 'multipart/related; boundary=' + bnd}, body});
}
// envoi de tout ce qui attend : à l'enregistrement, après chaque synchro, au retour du réseau ou dans l'appli
async function docGo() {
  if (DOC.busy) { DOC.again = true; return; }
  if (!gcPret() || navigator.onLine === false || Date.now() < DOC.wait || comptePerime() || !docReste().length) return;
  if (!docScope()) { if (!DOC.auth) { DOC.auth = true; docDraw(); } return; }
  DOC.busy = true; DOC.again = false; DOC.auth = false; DOC.status = ''; docDraw();
  const tout = async () => {
    DOC.dos = {}; let n = 0;
    try { for (const x of docReste()) { await docEnvoie(x); await docOte(x.h); n++; } DOC.ech = 0; if (n) toast(n > 1 ? 'Documents copiés dans ton Google Drive' : 'Document copié dans ton Google Drive'); }
    catch (e) { docErreur(e); }
  };
  try { if (navigator.locks) await navigator.locks.request('507-docs', {ifAvailable: true}, l => l ? tout() : (DOC.wait = Date.now() + 1e4)); else await tout(); } catch (e) {} // un seul onglet envoie à la fois
  DOC.busy = false; docDraw();
  if (DOC.again) return docGo();
  clearTimeout(DOC.tm); if (docReste().length && !DOC.auth) DOC.tm = setTimeout(docGo, Math.max(DOC.wait - Date.now(), Math.min(3e5, 5000 * 2 ** DOC.ech++)));
}
function docErreur(e) {
  if (e.code == null || e.code === 401 || e.code === 404) return; // réseau, jeton expiré, dossier supprimé entre-temps : nouvel essai tout seul
  if (/storageQuota/i.test(e.why)) { DOC.status = 'Ton Google Drive est plein : libère de la place, la copie reprendra toute seule.'; DOC.wait = Date.now() + 3e5; return; }
  if (e.code === 403 && !/limit|quota/i.test(e.why)) { DOC.auth = true; return; }
  if (e.code !== 429 && e.code !== 403) DOC.status = 'Google Drive ne répond pas (' + e.code + '). Nouvel essai dans quelques minutes.';
  DOC.wait = Date.now() + (DOC.status ? 3e5 : 6e4);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) docGo(); });
window.addEventListener('online', () => docGo());

// ---------- rouvrir un document depuis la fiche ----------
async function docOuvre(L, h) {
  const K = docCles(h); if (!K.length || DOC.lit) return;
  const non = t => toast(t, 6000);
  const pret = K.every(k => DOC.q.has(k)); // pas encore parti : lu sur l'appareil
  if (!pret) {
    if (navigator.onLine === false) return non('Tu es hors ligne : ce document est dans ton Google Drive.');
    if (!driveOn()) return non('Connecte Google Drive dans Réglages › Compte pour ouvrir ce document.');
    if (!gcPret()) return non('507 se reconnecte à Google. Réessaie dans un instant ; si rien ne change, ferme l\'appli et rouvre-la.');
    if (!docScope()) return non('Google demande ton accord : Réglages › Compte › Mes documents dans Google Drive.');
  }
  DOC.lit = true; if (!pret) toast('Ouverture depuis ton Google Drive…', 6e4);
  try {
    const fs = [];
    for (const k of K) {
      const q = DOC.q.get(k); if (q) { fs.push(new File([q.buf], q.nom, {type: q.type})); continue; }
      const f = (await docCherche('doc', k))[0]; if (!f) throw Object.assign(new Error('absent'), {code: 404});
      fs.push(new File([await (await docFetch('drive/v3/files/' + encodeURIComponent(f.id) + '?alt=media')).blob()], f.name, {type: f.mimeType}));
    }
    if (!pret) $('#toast').classList.remove('on');
    if (!LAYERS.includes(L)) return;
    if (PV && PV.L === L) pvEnd();
    L.pdf = {file: fs.length > 1 ? fs : fs[0], name: fs.length > 1 ? fs[0].name.replace(/ page 1\.\w+$/, '') : fs[0].name, drive: true}; pvSync();
  } catch (e) {
    non(e.code === 404 ? 'Ce document n\'est plus dans ton Google Drive : il a sûrement été supprimé. Importe-le de nouveau pour le remettre.' : e.code === 403 ? 'Google refuse l\'accès à ce document. Regarde dans Réglages › Compte › Mes documents dans Google Drive.' : 'Google Drive ne répond pas. Réessaie dans un moment.');
  } finally { DOC.lit = false; }
}
// phrase en tête de la visionneuse
const docPvTxt = p => p.drive ? 'Ouvert depuis tes documents. Rien ne change dans la fiche.' : p.h && p.t && docVeut(p.t) ? 'À l\'enregistrement, une copie ira dans ton Google Drive.' : 'Ce document n\'est pas sauvegardé : il disparaîtra après l\'enregistrement de la fiche.';

// ---------- fiche d'un contrat ----------
const DOC_VOIR = svg('<path d="M19 9.5V8l-5-5H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h5"/><path d="M14 3v5h5"/><circle cx="15.5" cy="15.5" r="3.5"/><path d="m18.2 18.2 2.8 2.8"/>'); // V25.3 feuille et loupe, contour plein : voir, à ne pas confondre avec importer (feuille, contour pointillé)
const docBt = (a, t, s) => '<button class="pimp" style="margin:12px 0 0;border-style:solid" data-a="' + a + '">' + DOC_VOIR + '<span class="sp"><b>' + t + '</b><span>' + s + '</span></span>' + I.right + '</button>';
const docOu = h => docCles(h).some(k => DOC.q.has(k)) ? 'Bientôt dans ton Google Drive' : 'Gardé dans ton Google Drive';
// bulletin gardé : le sien, ou celui du contrat qui le porte
const docBul = a => (isPaidElsewhere(a) ? bulPorteur(a) || {} : a).dbul || '';
const docBulH = F => F.bul || !docCles(docBul(F.a)).length ? '' : docBt('docVoir', 'Voir le bulletin de paie', docOu(docBul(F.a)));
// à l'enregistrement de la fiche ; un nouveau bulletin pas copié retire le lien vers l'ancien
function docFiche(F, a) { if (F.doc) { a.dbul = docGarde('bul', F.doc, {d: a.start, emp: a.emp, id: a.id}); F.doc = null; } }

// ---------- activer, arrêter ----------
function docActive(q) { // q : vient de la question posée après un import, pas des Réglages
  if (!gcPret()) return;
  DOC.status = ''; DOC.auth = false;
  if (docScope()) return docLance(q);
  try { localStorage.setItem(DOCASK, Date.now() + (q ? 'q' : '')); } catch (e) {}
  cloudLogin(DOCSCOPE);
}
// retour de Google après la demande d'autorisation (même principe que gcRetour)
function docRetour(ok) {
  const v = localStorage.getItem(DOCASK) || '', t = parseInt(v, 10) || 0, q = v.endsWith('q'); if (!t) return false;
  localStorage.removeItem(DOCASK); if (Date.now() - t > 6e5) return false;
  if (ok && docScope()) docLance(q);
  else if (q) { docLitP.then(docSansSuite); toast('Google n\'a pas donné son accord : rien n\'est copié. Tu peux l\'activer dans Réglages › Compte.', 6000); }
  else { DOC.status = 'Google n\'a pas donné son accord. Touche de nouveau l\'interrupteur et accepte la demande de Google.'; toast(DOC.status, 5000); docDraw(); }
  if (!q && !LAYERS.length) { U.regTab = 'compte'; openSettings(); const c = $('#docs'); if (c) c.scrollIntoView({block: 'center'}); } // appli rechargée par Google : retour aux interrupteurs
  return true;
}
function docLance(q) {
  S.p.docs = 'oui'; docLitP.then(() => { // documents importés juste avant la question : reliés à leur contrat, puis envoyés
    let n = 0; for (const x of docReste()) if (x.att) { const a = x.id && S.acts.find(y => y.id === x.id); if (a && !docCles(a.dbul).length) { a.dbul = x.hh; n++; } delete x.att; }
    if (n) changed(); docGo();
  });
   DOC.auth = false; DOC.status = ''; DOC.wait = 0; changed(); docDraw(); toast(q ? 'C\'est activé : tes documents importés iront dans ton Google Drive' : 'C\'est activé : choisis les documents à garder', 4000);
}
// ---------- question posée après l'enregistrement d'un document importé (V25.0) ----------
// attend que tout soit refermé (fiche, bulletins suivants du même PDF, visite guidée) pour ne rien couper
function docAttend() {
  clearTimeout(DOC.tq);
  DOC.tq = setTimeout(() => { if (!DOC.prop.length) return; if (!docPeut()) { DOC.prop = []; return; } if (LAYERS.length || CHARGE || TOUR || document.hidden) return docAttend(); docDemande(); }, 900);
}
function docDemande() {
  S.p.docAsk = DS(TODAY + 7); changed(true); // « Plus tard », ou fenêtre refermée : au prochain import, dans une semaine au plus tôt
  const bul = DOC.prop.some(p => p[0] === 'bul');
  const L = {html: () => '<div class="sheet dlg"><div class="box">' + sheet({title: 'Garder tes documents dans Google Drive ?',
      body: '<div style="margin:0 0 10px">507 peut ranger une copie ' + (bul ? 'de ce bulletin' : 'de ce document') + ', et des prochains que tu importes, dans un dossier « 507 » de ton Google Drive.' + (bul ? ' Tu pourras le rouvrir depuis la fiche du contrat.' : '') + '</div>' +
        '<div class="sub" style="margin:0 0 14px">Toi seul y as accès. Tu peux changer d\'avis dans Réglages › Compte.</div>' +
        '<button class="btn p w" data-a="dqOui">Oui, garder une copie</button><button class="btn w s" style="margin-top:8px" data-a="close">Plus tard</button><button class="btn w s" style="margin-top:8px" data-a="dqNon">Ne plus me demander</button>'}).replace('class="sheet ', 'style="display:flex;flex-direction:column;min-height:0;flex:1" class="') + '</div></div>',
    act: n => {
      if (n === 'dqNon') { S.p.docAsk = 'non'; DOC.prop = []; changed(); closeLayer(L); return toast('C\'est noté. Tu peux l\'activer dans Réglages › Compte.', 4000); }
      if (n === 'dqOui') { closeLayer(L); docOui(); }
    }};
  $('#toast').classList.remove('on'); openLayer(L); // « Enregistré » a été lu et couvrirait les boutons
}
async function docOui() {
  const w = Promise.all(DOC.prop.map(([t, doc, o]) => docFile(t, doc, o, true))); DOC.prop = [];
  if (!docScope() && redirApp()) try { await w; } catch (e) {} // appli installée : Google recharge la page, les documents doivent être rangés avant
  docActive(true);
}

// ---------- réglage (Réglages › Compte) ----------
function docH() {
  if (TEST) return '';
  const on = docOn(), pret = gcPret(), non = docNon(), r = docReste().length, dos = localStorage.getItem(DOCDOS) || '';
  const sw = (n, k, v, l, s, off) => '<button class="swl" data-a="' + n + '" data-k="' + k + '" role="switch" aria-checked="' + v + '"' + (off ? ' disabled' : '') + ' style="text-align:left' + (off ? ';opacity:.5' : '') + '"><span class="sw' + (v ? ' on' : '') + '"><i></i></span><span class="sp">' + l + (s ? '<span class="small" style="display:block;color:var(--t2)">' + s + '</span>' : '') + '</span></button>';
  let o = '<div class="card" id="docs"><div class="ct">' + titR('docs', 'Mes documents dans Google Drive') + (on && pret && r ? '<span class="pill amb">' + r + ' à envoyer</span>' : '') + '</div>';
  o += sw('docTog', '', on, 'Garder une copie de mes documents', '', !pret && !on);
  o += '<div class="sub" style="margin-top:6px">' + (!pret && !on ? 'Connecte d\'abord Google Drive, juste au-dessus.' : on ? 'Choisis ce que tu veux garder :' : 'Quand tu importes un document, 507 en range une copie dans un dossier « 507 » de ton Google Drive, par année. Tu peux ensuite rouvrir un bulletin depuis la fiche de son contrat.') + '</div>';
  if (on) {
    o += '<div style="margin:6px 0 0 6px">' + DOC_T.map(([t, l, s]) => sw('docType', t, !non.has(t), l, s)).join('') + '</div>';
    if (pret && (DOC.auth || !docScope())) o += '<div class="small" style="color:var(--amb-t);margin-top:8px">Google demande ton accord pour créer ces copies.</div><button class="btn s p w" data-a="docAuth" style="margin-top:8px">Autoriser Google Drive</button>';
    o += '<div class="sub" style="margin-top:10px">Seuls les documents importés à partir de maintenant sont copiés. Ils restent dans ton Drive même si tu supprimes le contrat ou si tu arrêtes la copie.</div>';
  }
  if (DOC.status) o += '<div class="small" style="color:var(--red);margin-top:8px">' + esc(DOC.status) + '</div>';
  if (/^[\w-]+$/.test(dos)) o += '<a class="li" href="https://drive.google.com/drive/folders/' + dos + '" target="_blank" rel="noopener" style="margin-top:8px"><div class="sp"><b>Ouvrir mon dossier « 507 »</b><span>dans Google Drive</span></div>' + I.right + '</a>';
  return o + '</div>';
}
function docAct(n, el) {
  if (n === 'docAuth') return docActive();
  if (n === 'docTog') { if (!docOn()) return docActive(); S.p.docs = ''; S.p.docAsk = 'non'; DOC.status = ''; DOC.auth = false; changed(); docDraw(); return toast('Copie arrêtée. Les documents déjà copiés restent dans ton Drive.', 4000); }
  if (n === 'docType') { const s = docNon(), k = el.dataset.k; if (!s.delete(k)) s.add(k); S.p.docNo = [...s].join(' '); changed(); docDraw(); }
}
const docLitP = docLit(); docLitP.then(() => { if (!localStorage.getItem(DOCASK)) docSansSuite(); docGo(); });
