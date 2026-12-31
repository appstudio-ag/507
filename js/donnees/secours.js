'use strict'; // 507 · Données (V24.5) : copies de secours sur l'appareil et dans Google Drive, données illisibles ou disparues, appareil plein (voir CARTE.md)
// ===================================================================
// COPIES DE SECOURS
// La synchro envoie chaque changement au Drive : une erreur y part donc aussi. Une copie de secours garde l'état d'avant : elle est faite
// avant la première écriture de chaque jour, avant la première écriture d'une nouvelle version, et avant de perdre beaucoup d'activités d'un coup.
// Sur l'appareil : base IndexedDB « 507 », à part du stockage des données (s'il s'abîme, les copies restent).
// Dans le Drive : fichiers à part du même dossier caché, faits juste avant que la sauvegarde ne soit remplacée.
// Gardées : les 7 derniers jours d'utilisation, puis la dernière copie de chacun des 3 mois d'avant. Rien en mode test.
// ===================================================================
const SECK = '507-secours', SECIL = '507-illisible', SECF = '507-secours-', DRV = 'https://www.googleapis.com/drive/v3/files';
// repères de la personne, rangés avec ses données (compteCles) : o : marque de ses copies ; j, dj : jour et version de la dernière copie (appareil, Drive) ;
// dp : jour de la dernière copie du Drive avant une grosse perte ; vd : copies du Drive à effacer ; pd : données perdues ('illisible' ou 'absent') ; il, ild : version et jour où SECIL a été mis de côté
const secM = () => { try { return JSON.parse(localStorage.getItem(SECK) || '{}') || {}; } catch (e) { return {}; } };
const secMSet = o => { if (!TEST && !comptePerime()) try { localStorage.setItem(SECK, JSON.stringify({...secM(), ...o})); } catch (e) {} };
const secJ = () => DS(TODAY) + ' ' + APP_V;
const secPerte = (avant, n) => avant - n >= Math.max(5, avant * .1);
const secCpt = () => localStorage.getItem(CPT) || localStorage.getItem(GHINT) || '';
const secDate = t => new Date(t).toLocaleDateString('sv-SE'); // 2026-12-24, à l'heure de l'appareil
const secHeure = t => new Date(t).getHours() + '\u00a0h\u00a0' + String(new Date(t).getMinutes()).padStart(2, '0');
const secJour = t => longDate(D(secDate(t))) + (secDate(t).slice(0, 4) !== CURYM.slice(0, 4) ? ' ' + secDate(t).slice(0, 4) : ''); // Jeudi 24 décembre
// copies en trop, parmi L ({etat : dernière modification des données copiées}) : 3 par jour au plus sur les 7 derniers jours, puis une par mois
function secTrop(L) {
  const J = new Map(), M = new Set();
  return [...L].sort((a, b) => b.etat - a.etat).filter(x => {
    const d = secDate(x.etat), m = d.slice(0, 7);
    if (J.has(d) || J.size < 7) { J.set(d, (J.get(d) || 0) + 1); return J.get(d) > 3; }
    if (M.has(m) || M.size === 3) return true;
    M.add(m); return false;
  });
}

// ---------- sur l'appareil ----------
const secBase = () => new Promise((ok, ko) => {
  const r = indexedDB.open('507', 1); setTimeout(ko, 5000, new Error('base muette'));
  r.onupgradeneeded = () => { for (const t of ['infos', 'copies']) r.result.createObjectStore(t, {keyPath: 'k'}); }; // infos : {k, o, cpt, etat, n} ; copies : {k, txt}
  r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
});
// f(infos, copies) : ce qu'on fait dans la base ; rend le résultat de la demande renvoyée par f
async function secDb(mode, f) {
  const db = await secBase();
  try { return await new Promise((ok, ko) => { const t = db.transaction(['infos', 'copies'], mode), q = f(t.objectStore('infos'), t.objectStore('copies')); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => ko(t.error); }); }
  finally { db.close(); }
}
// seulement les copies de la personne : même compte Google ; sans compte connu d'un côté ou de l'autre, même marque
async function secInfos() { const {o} = secM(), c = secCpt(); return (await secDb('readonly', i => i.getAll())).filter(x => x.cpt && c ? x.cpt === c : x.o === o).sort((a, b) => b.etat - a.etat); }
const secOte = async L => { if (L.length) await secDb('readwrite', (i, c) => { for (const x of L) { i.delete(x.k); c.delete(x.k); } }); };
async function secLocal(txt) {
  const d = JSON.parse(txt); if (compteVide(d)) return;
  let {o} = secM(); if (!o) secMSet({o: o = newId('s')});
  const etat = +d.updatedAt || Date.now(), k = o + '|' + etat;
  await secDb('readwrite', (i, c) => { i.put({k, o, cpt: secCpt(), etat, n: d.acts.length}); c.put({k, txt}); });
  await secOte(secTrop(await secInfos()));
}
// juste avant chaque écriture des données (ecrit, stockage.js) : elles sont encore dans leur état d'avant
let SEC_VU = '', SEC_N = null; // jour et version déjà vus ; nombre d'activités à la dernière écriture
function secAvant() {
  const j = secJ(), perte = SEC_N != null && secPerte(SEC_N, S.acts.length); SEC_N = S.acts.length;
  if (!perte && (SEC_VU === j || secM().j === j)) { SEC_VU = j; return; }
  SEC_VU = j; const txt = localStorage.getItem(LSKEY);
  if (txt) secLocal(txt).then(() => secMSet({j})).catch(() => {}); // base refusée ou pleine : nouvel essai à la prochaine ouverture
}

// ---------- dans Google Drive ----------
async function secDriveListe() {
  const r = await gfetch(DRV + '?spaces=appDataFolder&pageSize=100&q=trashed%3Dfalse&fields=files(id,name,appProperties)');
  return ((await r.json()).files || []).filter(f => String(f.name).startsWith(SECF)).map(f => { const p = f.appProperties || {}; return {id: f.id, etat: +p.etat || 0, n: +p.n || 0, j: p.j}; });
}
const secDriveOte = async L => { for (const x of L) await gfetch(DRV + '/' + x.id, {method: 'DELETE'}); };
// f : la sauvegarde du Drive, juste avant d'être remplacée. Une copie ratée n'empêche jamais la synchro : nouvel essai à l'envoi suivant
async function secDrive(f) {
  const m = secM(), j = secJ(), p = f.appProperties || {}, perte = m.dp !== DS(TODAY) && secPerte(+p.n, S.acts.length);
  if (!m.vd && m.dj === j && !perte) return;
  try {
    const L = await secDriveListe();
    if (m.vd) { await secDriveOte(L); return secMSet({vd: 0, dj: j}); }
    if (perte || !L.some(x => x.j === j)) { // sinon : déjà faite aujourd'hui par un autre appareil
      const txt = await (await gfetch(DRV + '/' + f.id + '?alt=media')).text(), d = JSON.parse(txt), etat = +d.updatedAt || Date.parse(f.modifiedTime);
      if (!compteVide(d) && !L.some(x => x.etat === etat)) {
        await driveEcrit('', {name: SECF + new Date(etat).toISOString().slice(0, 16).replace(':', '-') + '.json', mimeType: 'application/json', appProperties: {etat: String(etat), n: String(d.acts.length), j}}, txt);
        await secDriveOte(secTrop([...L, {etat}]).filter(x => x.id));
      }
    }
    secMSet(perte ? {dj: j, dp: DS(TODAY)} : {dj: j});
  } catch (e) { if (e.message === 'jeton') throw e; }
}
// « Effacer mes données » (effacer.js, V24.39), ici ou depuis un autre appareil : les copies aussi (celles du Drive au prochain envoi). Reste 7 jours la copie de prevKeep, sur cet appareil
function secEfface() {
  secInfos().then(secOte).catch(() => {}); try { localStorage.removeItem(SECIL); } catch (e) {}
  SEC_N = null; SEC_VU = secJ(); secMSet({j: SEC_VU, pd: '', vd: driveOn() ? 1 : 0});
}

// ---------- données illisibles ou disparues ----------
// À l'ouverture : met les données de l'appareil dans S. Rend vrai si elles étaient perdues ou viennent d'être retrouvées : la synchro repart alors
// comme sur un appareil neuf (syLoad), sinon l'appli vide remplacerait la sauvegarde du Drive.
function secOuvre() {
  const lis = t => { const o = JSON.parse(t); if (!o || !Array.isArray(o.acts)) throw new Error('illisible'); adopt(o); };
  const m = secM(), txt = localStorage.getItem(LSKEY);
  if (m.ild && TODAY - m.ild > 30) { localStorage.removeItem(SECIL); secMSet({ild: 0}); }
  if (txt == null) { adopt(null); if (!localStorage.getItem(SYK) && !m.j) return false; secMSet({pd: 'absent'}); return true; }
  try { lis(txt); } catch (e) {
    try { localStorage.removeItem(LSKEY); localStorage.setItem(SECIL, txt); } catch (x) {} // gardées 30 jours, pour l'assistance
    adopt(null); secMSet({pd: 'illisible', il: APP_V, ild: TODAY}); return true;
  }
  if (m.pd !== 'illisible' || m.il === APP_V || !compteVide()) return false;
  // l'appli est vide depuis une lecture ratée : cette nouvelle version sait peut-être lire ce que l'ancienne ne savait pas lire
  secMSet({il: APP_V}); try { lis(localStorage.getItem(SECIL)); secMSet({pd: ''}); return true; } catch (e) { adopt(null); return false; }
}
// plus rien dans le stockage, même pas les repères, mais des copies d'une seule personne : le navigateur a vidé le stockage
async function secRetrouve() {
  if (secM().o || secCpt() || !compteVide()) return;
  const O = new Set((await secDb('readonly', i => i.getAll())).map(x => x.o));
  if (O.size === 1) { secMSet({o: [...O][0], pd: 'absent'}); renderAll(); }
}
const secPd = () => TEST ? '' : secM().pd || '';
// après une synchro réussie (rendu : elle a changé les données de l'appareil)
function secRevenu(rendu) { if (!secPd() || !S.acts.length) return; secMSet({pd: ''}); if (rendu) toast('Tes données sont revenues de Google Drive : ' + secNb(S.acts.length), 4500); }

// ---------- affichage ----------
const secNb = n => plural(n, 'activité', 'activités'), secDrvOk = () => syncOn() && tokOk();
// bandeau de l'Accueil
function secAlerteH() {
  const h = (t, s, b) => '<div class="offb"><span class="ic-w">⚠</span><div class="sp"><b>' + t + '</b><span>' + s + '</span></div>' + b + '</div>';
  if (PLEIN) return secDrvOk() ? h('Cet appareil est plein', 'Tes saisies partent dans ton Google Drive, mais elles ne sont plus gardées ici. Libère de la place.', '') : h('Cet appareil est plein', 'Tes dernières saisies seront perdues si tu quittes l\'appli. Télécharge ta sauvegarde, puis libère de la place.', '<button class="go" data-a="secFichier">Télécharger</button>');
  if (!secPd()) return '';
  return h('Tes données ne sont plus lisibles ici', driveOn() ? '507 les reprend dans ton Google Drive dès qu\'il répond. Tu peux aussi remettre une copie de secours.' : 'Remets une copie de secours. Si tu utilisais Google Drive, connecte-toi : tes données y sont.', '<button class="go" data-a="secours">Voir les copies</button>');
}
const secLigneH = () => TEST ? '' : '<button class="li" data-a="secours" style="margin:10px 0 0"><div class="sp"><b>Copies de secours</b><span>une par jour, pour revenir en arrière</span></div>' + I.right + '</button>';
// liste : copies de l'appareil et du Drive, réunies quand elles gardent le même état ; par jour, la plus récente, les autres repliées dessous
function openSecours() {
  let loc = null, drv = secDrvOk() ? null : [], note = drv ? (driveOn() ? 'Google Drive n\'est pas connecté : ses copies ne sont pas affichées.' : '') : 'Recherche dans Google Drive…', C = [];
  const ouv = new Set(); // jours dépliés
  const L = {html: () => {
    const M = new Map((loc || []).map(x => [x.etat, {...x}])); for (const x of drv || []) M.set(x.etat, {...x, ...M.get(x.etat), id: x.id});
    C = [...M.values()].sort((a, b) => b.etat - a.etat);
    const ligne = i => { const x = C[i]; return '<button class="li" data-a="secVoir" data-i="' + i + '"><div class="sp"><b>' + secJour(x.etat) + ' à ' + secHeure(x.etat) + '</b><span>' + (L.lit === x.etat ? 'ouverture…' : secNb(x.n) + ' · ' + (x.k && x.id ? 'ici et dans Google Drive' : x.id ? 'dans Google Drive' : 'sur cet appareil')) + '</span></div>' + I.right + '</button>'; };
    const J = new Map(); C.forEach((x, i) => { const d = secDate(x.etat); J.set(d, [...(J.get(d) || []), i]); });
    return sheet({title: 'Copies de secours', back: true, body: '<div class="sub" style="margin-bottom:12px">Chaque jour où tu te sers de 507, une copie de tes données est faite avant ta première saisie. Il manque quelque chose, ou un montant a changé tout seul ? Ouvre une copie d\'avant le problème. Les 7 derniers jours sont gardés, puis une copie par mois pendant 3 mois.</div>'
      + [...J].map(([d, [i, ...R]]) => ligne(i) + (R.length ? '<button class="li hrow secj" data-a="secJours" data-d="' + d + '" aria-expanded="' + ouv.has(d) + '">' + plural(R.length, 'autre copie', 'autres copies') + ' de ce jour' + I.right + '</button>' + (ouv.has(d) ? '<div class="secr">' + R.map(ligne).join('') + '</div>' : '') : '')).join('')
      + (loc && drv && !C.length ? '<div class="card"><div class="sub">Pas encore de copie : la première est faite le lendemain de tes premières saisies.</div></div>' : '')
      + (note ? '<div class="sub" style="margin:8px 4px">' + note + '</div>' : '')
      + (secPd() ? '<button class="btn o w" data-a="secSans" style="margin-top:12px">Continuer sans ces données</button>' : '')
      + (localStorage.getItem(SECIL) ? '<button class="lnk" data-a="secIl" style="margin:6px 4px">Télécharger les données illisibles, pour l\'assistance</button>' : '')});
  }, act: (n, el) => {
    if (n === 'secVoir') secVoir(C[+el.dataset.i], L);
    if (n === 'secJours') { const d = el.dataset.d; if (!ouv.delete(d)) ouv.add(d); drawLayer(L); }
    if (n === 'secIl') saveFile('507-illisible-' + DS(TODAY) + '.txt', localStorage.getItem(SECIL) || '', 'text/plain');
    if (n === 'secSans') { secMSet({pd: ''}); closeLayer(L); }
  }};
  const vu = () => { if (LAYERS.includes(L)) drawLayer(L); };
  openLayer(L);
  secInfos().then(l => { loc = l; }, () => { loc = []; }).then(vu);
  if (!drv) compteVu().then(ok => ok ? secDriveListe() : Promise.reject()).then(l => { drv = l.filter(x => x.etat); note = ''; }, () => { drv = []; note = 'Google Drive ne répond pas : ses copies ne sont pas affichées.'; }).then(vu);
}
// ce que la copie C contient et que l'appli n'a plus : [{K : tableau, k : clé, x : fiche}]
function secManque(C) {
  const M = [], sans = (K, k, l, ici) => { const s = new Set((ici || []).map(y => y && y.id)); for (const x of l || []) if (x && x.id != null && !s.has(x.id)) M.push({K, k, x}); };
  for (const [K, t] of Object.entries(SCHEMA)) {
    const c = C[K] || {}, a = S[K] || {};
    if (t === 'arr') sans(K, '', C[K], S[K]);
    else if (t === 'harr') for (const k of Object.keys(c)) sans(K, k, c[k], a[k]);
    else if (t === 'obj') for (const k of Object.keys(c)) if (!(k in a)) M.push({K, k, x: c[k]});
  }
  return M;
}
// une copie : ce qui manque dans l'appli, à remettre (coché), ou tout remplacer
async function secVoir(x, P) {
  if (P.lit) return; P.lit = x.etat; if (!x.k) drawLayer(P); let o, C;
  try { o = JSON.parse(x.k ? (await secDb('readonly', (i, c) => c.get(x.k))).txt : await (await gfetch(DRV + '/' + x.id + '?alt=media')).text()); delete o._sync; C = syLis(o); }
  catch (e) { toast(x.k ? 'Cette copie est illisible' : 'Google Drive ne répond pas'); } finally { P.lit = 0; }
  if (!LAYERS.includes(P)) return;
  drawLayer(P); if (!C) return;
  const neuf = secPd() && compteVide(), M = neuf ? [] : secManque(C), A = M.filter(m => m.K === 'acts').sort((a, b) => a.x.start < b.x.start ? 1 : -1), R = M.filter(m => m.K !== 'acts'), off = new Set();
  const ici = new Map(S.acts.map(a => [a.id, JSON.stringify(compactAct(a))])), chg = C.acts.filter(a => ici.has(a.id) && ici.get(a.id) !== JSON.stringify(compactAct(a))).length;
  const coche = (i, t, s) => '<div class="dr imr' + (off.has(i) ? ' done' : '') + '"><button class="rd sm' + (off.has(i) ? '' : ' on') + '" data-a="secCoche" data-i="' + i + '" role="checkbox" aria-checked="' + !off.has(i) + '" aria-label="' + t + '">' + (off.has(i) ? '' : I.check) + '</button><div class="sp" style="min-width:0"><div class="de">' + t + '</div><div class="dsub">' + s + '</div></div></div>';
  const fin = () => { closeLayer(L); closeLayer(P); };
  const L = {html: () => {
    const n = A.filter((m, i) => !off.has(i)).length + (R.length && !off.has(-1) ? R.length : 0);
    let b = '<div class="sub" style="margin:0 4px 12px">' + secNb(C.acts.length) + ' dans cette copie, ' + (S.acts.length || 'aucune') + ' dans l\'appli.</div>';
    if (neuf) b += '<div class="card"><div class="sub" style="margin-bottom:10px">L\'appli reprend tout ce que contient cette copie.' + (driveOn() ? ' Ce qui est plus récent dans ton Google Drive s\'ajoutera tout seul.' : '') + '</div><button class="btn p w" data-a="secNeuf">Remettre cette copie</button></div>';
    else {
      b += M.length ? '<div class="lbl" style="margin:0 4px 6px">Ce qui n\'est plus dans l\'appli</div><div class="card dl">' + A.map((m, i) => coche(i, esc(rcTitre(m.x)), m.x.start ? esc(rcDates(m.x)) + ' ' + m.x.start.slice(0, 4) : 'sans date')).join('') + (R.length ? coche(-1, R.length > 1 ? R.length + ' autres éléments' : 'Un autre élément', 'virement, taux, notification, employeur…') : '') + '</div><button class="btn p w" data-a="secRemet"' + (n ? '' : ' disabled') + '>Remettre ce qui est coché</button><div class="sub" style="margin:6px 4px 18px">Le reste de l\'appli ne change pas.</div>'
        : '<div class="card"><div class="sub">Tout ce que contient cette copie est encore dans l\'appli.</div></div>';
      b += '<div class="card"><h3>Tout remplacer</h3><div class="sub" style="margin-bottom:10px">' + (chg ? plural(chg, 'activité a', 'activités ont') + ' changé depuis cette copie. ' : '') + 'Toute l\'appli redevient comme à cette date' + (syncOn() ? ', sur tous tes appareils' : '') + ' : ce que tu as saisi ou corrigé depuis est perdu.</div><button class="btn o w" data-a="secTout">Tout remplacer par cette copie</button></div>';
    }
    return sheet({title: 'Copie du ' + secJour(x.etat).split(' ').slice(1).join(' '), sub: secJour(x.etat).split(' ')[0] + ', ' + secHeure(x.etat), back: true, body: b + '<button class="lnk" data-a="secTel" style="margin:0 4px">Télécharger cette copie</button>'});
  }, act: (n, el) => {
    if (n === 'secCoche') { const i = +el.dataset.i; if (!off.delete(i)) off.add(i); return drawLayer(L); }
    if (n === 'secTel') return saveFile('507-secours-' + secDate(x.etat) + '.json', JSON.stringify(o), 'application/json');
    if (n === 'secTout') return restoreAsk(o, fin);
    if (n === 'secNeuf') { adopt(o); CACHE = CAPC = null; syDate(x.etat); secMSet({pd: ''}); fin(); changed(); return toast('Copie remise : ' + secNb(S.acts.length), 3500); }
    if (n !== 'secRemet') return;
    const pris = [...A.filter((m, i) => !off.has(i)), ...(off.has(-1) ? [] : R)], na = pris.filter(m => m.K === 'acts').length; prevKeep('copie');
    for (const {K, k, x: v} of pris) { if (SCHEMA[K] === 'arr') (S[K] = S[K] || []).push(v); else { const c = S[K] = S[K] || {}; if (SCHEMA[K] === 'obj') c[k] = v; else (c[k] = c[k] || []).push(v); } }
    if (secPd()) syDate(x.etat); // données perdues, pas supprimées : ce qui est plus récent dans le Drive gagne
    secMSet({pd: ''}); fin(); changed(); toast(na ? plural(na, 'activité remise', 'activités remises') : 'C\'est remis');
  }};
  openLayer(L);
}
