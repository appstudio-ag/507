'use strict'; // 507 · Données : synchronisation fusionnée fiche par fiche (#214), annulation (voir CARTE.md)
// ===================================================================
// #214 SYNCHRONISATION FUSIONNÉE : fiche par fiche, champ par champ
// Chaque champ porte un tampon d'horloge (heure de Google corrigée + compteur qui ne recule jamais + appareil).
// À chaque synchro : lecture du Drive, fusion (le tampon le plus récent gagne, champ par champ), écriture si besoin.
// ===================================================================
const SYK = '507-sync', TOMB_KEEP = 365 * 864e5;
// forme des données : tableaux de fiches (id), dictionnaires de fiches, dictionnaires de valeurs
const SCHEMA = {acts: 'arr', rights: 'arr', cs: 'arr', taux: 'arr', csgs: 'arr', aeNats: 'arr', vers: 'arr', versM: 'arr', emps: 'obj', convs: 'obj', pay: 'obj', hist: 'harr', convV: 'val', actu: 'val', actuChk: 'val', p: 'val'};
const RS = '\u001f', RI = '\u001e', EX = '\u001d', WV = '\u001c', MIN_ST = '000000000000';
const B36 = (n, w) => Math.max(0, Math.floor(n)).toString(36).padStart(w, '0');
const stMs = st => st ? parseInt(st.slice(0, 9), 36) : 0;
let SY = null;
// perdu (V24.5) : les données de l'appareil étaient illisibles ou absentes (secOuvre) ; il repart comme neuf, le Drive sera relu en entier. Restent l'horloge et ce qui avait été supprimé.
function syLoad(perdu) {
  let o = null; try { o = JSON.parse(localStorage.getItem(SYK) || 'null'); } catch (e) {}
  // appareil : identifiant tiré à chaque ouverture (deux onglets = deux appareils, jamais le même tampon)
  const dev = Math.random().toString(36).slice(2, 6).padEnd(4, 'x').replace(/^0/, '1');
  const snap = recsOf(S), neuf = {v: 1, dev, m: 0, c: 0, off: 0, t: {}, fd: {}, rd: {}, reset: '', mark: '', rmt: '', pend: true, fresh: true};
  if (!o || o.v !== 1) SY = neuf;
  else if (perdu) SY = {...neuf, m: o.m, c: o.c, off: o.off, fd: o.fd, rd: o.rd, reset: o.reset};
  else { SY = {...o, dev, t: decT(o.t, snap)}; if (Object.keys(o.t || {}).some(rk => !snap.has(rk))) SY.rmt = ''; } // V24.5 des fiches connues de la synchro manquent ici : le Drive sera relu
  SY.snap = snap;
  // premier passage (données d'avant la synchro fusionnée) : tampon minimal, la version du Drive sert de base
  if (SY.fresh && !Object.keys(SY.t).length) for (const [rk, f] of SY.snap) { const t = SY.t[rk] = {}; for (const k of Object.keys(f)) t[k] = MIN_ST + SY.dev; }
  if (perdu && !compteVide()) { SY.snap = new Map(); syDate(S.updatedAt); }
}
const syEcrit = () => { const {snap, dev, ...o} = SY; localStorage.setItem(SYK, JSON.stringify({...o, t: encT(SY.t)})); };
const sySave = () => { if (!PLEIN && !comptePerime()) try { syEcrit(); } catch (e) {} }; // PLEIN : les données ne sont pas écrites, leurs repères non plus (ecrit)
// horloge propre à l'appli : heure de l'appareil corrigée par l'heure de Google, et jamais en arrière
const nowC = () => Date.now() + (SY.off || 0);
function tick() { const n = Math.floor(nowC()); if (n > SY.m) { SY.m = n; SY.c = 0; } else SY.c++; return B36(SY.m, 9) + B36(SY.c, 3) + SY.dev; }
function observe(st) { if (!st || st.length < 12) return; const m = parseInt(st.slice(0, 9), 36), c = parseInt(st.slice(9, 12), 36); if (m > SY.m || (m === SY.m && c > SY.c)) { SY.m = m; SY.c = c; } }
const curSt = () => B36(SY.m, 9) + B36(SY.c, 3) + 'zzzz';
// tampons compacts : un tampon par fiche (le plus fréquent), plus les champs qui en ont un autre
function encT(t) { const o = {}; for (const rk of Object.keys(t)) { const r = t[rk], ks = Object.keys(r); if (!ks.length) continue; const cnt = {}; let m = r[ks[0]]; for (const k of ks) { cnt[r[k]] = (cnt[r[k]] || 0) + 1; if (cnt[r[k]] > cnt[m]) m = r[k]; } const ex = {}; let n = 0; for (const k of ks) if (r[k] !== m) { ex[k] = r[k]; n++; } o[rk] = n ? {'': m, ...ex} : m; } return o; }
function decT(o, R) { const t = {}; for (const rk of Object.keys(o || {})) { const v = o[rk], f = R.get(rk), r = t[rk] = {}; if (!f) continue; for (const k of Object.keys(f)) r[k] = typeof v === 'string' ? v : (v[k] || v['']); } return t; }
function recsOf(s) {
  const R = new Map(), obj = (rk, o) => { const f = {[EX]: '1'}; for (const k of Object.keys(o)) if (o[k] !== undefined) f[k] = JSON.stringify(o[k]); R.set(rk, f); };
  for (const K of Object.keys(s)) {
    if (K === 'updatedAt' || K === '_sync') continue;
    const v = s[K], sc = SCHEMA[K];
    if (sc === 'arr') { for (const it of v || []) if (it && it.id != null) obj(K + RI + it.id, it); continue; }
    if (sc && v && typeof v === 'object' && !Array.isArray(v)) {
      for (const sk of Object.keys(v)) {
        const x = v[sk], rk = K + RS + sk;
        if (sc === 'harr' && Array.isArray(x) && x.every(e => e && e.id != null)) { for (const e of x) obj(rk + RI + e.id, e); }
        else if (sc === 'obj' && x && typeof x === 'object' && !Array.isArray(x)) obj(rk, x);
        else if (x !== undefined) R.set(rk, {[WV]: JSON.stringify(x)});
      }
      continue;
    }
    if (v !== undefined) R.set(K, {[WV]: JSON.stringify(v)});
  }
  return R;
}
function buildS(R) {
  const s = {};
  for (const [rk, f] of R) {
    const i = rk.indexOf(RS), j = rk.indexOf(RI), K = rk.slice(0, Math.min(i < 0 ? 1e9 : i, j < 0 ? 1e9 : j, rk.length));
    let v; if (WV in f) v = JSON.parse(f[WV]); else { v = {}; for (const k of Object.keys(f)) if (k !== EX) v[k] = JSON.parse(f[k]); }
    if (i < 0 && j < 0) s[K] = v;
    else if (i < 0) (s[K] = s[K] || []).push(v);
    else { s[K] = s[K] || {}; if (j > i) { const sk = rk.slice(i + 1, j); (s[K][sk] = s[K][sk] || []).push(v); } else s[K][rk.slice(i + 1)] = v; }
  }
  return s;
}
// repère les champs modifiés depuis le dernier passage et leur donne un tampon (st : tampon voulu, sinon maintenant)
function syncStamp(st) {
  if (!SY) return false;
  const R = recsOf(S), T = () => st || (st = tick());
  for (const [rk, f] of R) {
    const old = SY.snap.get(rk);
    for (const k of Object.keys(f)) if (!old || old[k] !== f[k] || !(SY.t[rk] && SY.t[rk][k])) { (SY.t[rk] = SY.t[rk] || {})[k] = T(); if (SY.fd[rk]) delete SY.fd[rk][k]; }
    if (old) for (const k of Object.keys(old)) if (!(k in f)) { (SY.fd[rk] = SY.fd[rk] || {})[k] = T(); if (SY.t[rk]) delete SY.t[rk][k]; }
  }
  for (const rk of SY.snap.keys()) if (!R.has(rk)) { SY.rd[rk] = T(); delete SY.t[rk]; delete SY.fd[rk]; }
  SY.snap = R; if (st) SY.pend = true; return !!st;
}
// V24.5 copie de secours remise sur un appareil qui avait perdu ses données : datée de la copie (ms), pour que ce qui est plus récent dans le Drive gagne ; toujours après le dernier « tout remplacer », qui l'effacerait
const syDate = ms => syncStamp(B36(Math.max(+ms || 0, stMs(SY.reset) + 1), 9) + '000' + SY.dev);
// tout remplacer partout (restauration d'une sauvegarde, « Tout effacer ») : ce qui est plus ancien disparaît, y compris sur le Drive
function syncResetAll() {
  if (!SY) return; SY.reset = tick(); const st = tick();
  SY.t = {}; SY.fd = {}; SY.rd = {}; SY.snap = recsOf(S);
  for (const [rk, f] of SY.snap) { const t = SY.t[rk] = {}; for (const k of Object.keys(f)) t[k] = st; }
  SY.pend = true;
}
// fusion de deux états {R, t, fd, rd, reset}
function syMerge(A, B, opt={}) {
  const reset = (A.reset || '') > (B.reset || '') ? A.reset : (B.reset || ''), purge = B36(nowC() - TOMB_KEEP, 9);
  const out = {R: new Map(), t: {}, fd: {}, rd: {}, reset}, info = {conflicts: [], removed: 0};
  for (const X of [A, B]) for (const [k, v] of Object.entries(X.rd || {})) if (v.slice(0, 9) >= purge && (!out.rd[k] || v > out.rd[k])) out.rd[k] = v;
  const keys = new Set([...A.R.keys(), ...B.R.keys()]);
  for (const rk of keys) {
    const fa = A.R.get(rk), fb = B.R.get(rk), ta = A.t[rk] || {}, tb = B.t[rk] || {}, da = A.fd[rk] || {}, db = B.fd[rk] || {};
    // appareil resté plus d'un an sans synchro : une fiche déjà synchronisée et absente du Drive a été supprimée entre-temps
    if (fa && !fb && opt.stale && !out.rd[rk] && Object.values(ta).every(x => x <= opt.stale)) { info.removed++; continue; }
    const f = {}, t = {}, d = {}; let max = '';
    for (const k of new Set([...Object.keys(fa || {}), ...Object.keys(fb || {}), ...Object.keys(da), ...Object.keys(db)])) {
      let best = null, side = '';
      const cand = (v, st, sd) => { if (st == null) return; if (!best || st > best.st || (st === best.st && v !== best.v && String(v) > String(best.v))) { best = {v, st}; side = sd; } }; // V24.5 même tampon, valeurs différentes : le même choix sur tous les appareils, sinon ils se les renvoient sans fin
      if (fa && k in fa) cand(fa[k], ta[k] || '', 'a'); if (fb && k in fb) cand(fb[k], tb[k] || '', 'b');
      if (da[k]) cand(null, da[k], 'a'); if (db[k]) cand(null, db[k], 'b');
      if (!best) continue;
      if (best.v == null) { if (best.st.slice(0, 9) >= purge) d[k] = best.st; }
      else { f[k] = best.v; t[k] = best.st; if (best.st > max) max = best.st; }
      if (side === 'b' && opt.mark && fa && k in fa && (ta[k] || '') > opt.mark && fa[k] !== best.v) info.conflicts.push(rk);
    }
    const rdel = (out.rd[rk] || '') > reset ? out.rd[rk] : reset;
    if (!Object.keys(f).length || (rdel && !(max > rdel))) { if (fa) info.removed++; continue; }
    out.R.set(rk, f); out.t[rk] = t; if (Object.keys(d).length) out.fd[rk] = d;
  }
  return {out, info};
}
// empreinte d'un état (pour savoir si la fusion change quelque chose d'un côté ou de l'autre)
function sySig(X) { const a = []; for (const [rk, f] of X.R) { const t = X.t[rk] || {}; for (const k of Object.keys(f)) a.push(rk + RS + k + RS + (t[k] || '') + RS + f[k]); } return a.sort().join('\n') + '|' + Object.keys(X.rd || {}).sort().map(k => k + X.rd[k]).join() + '|' + (X.reset || ''); }
// données lues ailleurs (Drive, copie de secours), normalisées par adopt sans toucher à S
function syLis(raw) { const keep = S; try { return adopt(JSON.parse(JSON.stringify(raw))); } finally { S = keep; CACHE = CAPC = null; } }
// état distant → même forme que l'état local
function syRemote(raw, legacyMs) {
  const R = recsOf(syLis(raw)), sy = raw._sync;
  if (sy && sy.v === 1) { const t = decT(sy.t, R); for (const rk of Object.keys(t)) for (const st of Object.values(t[rk])) observe(st); return {R, t, fd: sy.fd || {}, rd: sy.rd || {}, reset: sy.reset || ''}; }
  // ancien format (sans tampons) : tout est daté de sa dernière sauvegarde
  const L = B36(legacyMs || raw.updatedAt || 1, 9) + '000' + '0000', t = {};
  for (const [rk, f] of R) { t[rk] = {}; for (const k of Object.keys(f)) t[rk][k] = L; }
  return {R, t, fd: {}, rd: {}, reset: ''};
}
const syLocal = () => ({R: SY.snap, t: SY.t, fd: SY.fd, rd: SY.rd, reset: SY.reset});
// fusionne un état distant dans l'état local ; renvoie {local: l'état local a changé, remote: le distant doit être réécrit}
let SY_DEFER = null;
function syncApply(raw, legacyMs) {
  if (comptePerime()) return {local: false, remote: false};
  syncStamp();
  const L = syLocal(), Rm = syRemote(raw, legacyMs);
  const stale = SY.mark && stMs(SY.mark) < nowC() - TOMB_KEEP ? SY.mark : '';
  const {out, info} = syMerge(L, Rm, {mark: SY.mark, stale});
  const so = sySig(out), local = so !== sySig(L), remote = so !== sySig(Rm);
  if (local) {
    // copie de secours avant une grosse suppression ou un conflit venus d'un autre appareil
    if (info.removed >= 3 || info.conflicts.length) prevKeep('', info.removed);
    const ns = buildS(out.R); ns.updatedAt = Math.max(S.updatedAt || 0, raw.updatedAt || 0);
    adopt(ns); CACHE = CAPC = null;
    if (out.reset !== L.reset && compteVide()) secEfface(); // V24.5 « Tout effacer » fait sur un autre appareil resté sur une version d'avant la V24.18
    SY.t = out.t; SY.fd = out.fd; SY.rd = out.rd; SY.reset = out.reset; SY.snap = out.R;
    syncLinks();
    syncStamp(); ecrit();
    if (info.conflicts.length) toast('Une même fiche a été modifiée sur deux appareils : la modification la plus récente a été gardée', 4500);
    else if (info.removed >= 3) toast(plural(info.removed, 'fiche supprimée', 'fiches supprimées') + ' depuis un autre appareil', 3500);
  } // sans changement, rien n'est écrit (V24.5) : deux onglets ouverts se répondaient sans fin
  return {local, remote};
}
// données liées : chaque employeur cité par un contrat existe (un virement sans contrat reste rangé, il réapparaît avec son contrat)
function syncLinks() { for (const a of S.acts) if (a.type === 'emploi' && a.emp && !S.emps[a.emp]) S.emps[a.emp] = {conv: '', baseH: '', baseS: '', rate: '', custom: {}}; }
window.addEventListener('storage', e => { if (TEST || !SY || comptePerime() || e.key !== SYK || !e.newValue) return; try { const raw = JSON.parse(localStorage.getItem(LSKEY) || 'null'), o = JSON.parse(e.newValue); if (!raw || !o) return; if (LAYERS.length) { SY_DEFER = true; return; } const r = syncApply({...raw, _sync: {...o, t: o.t}}, 0); if (r.local) fondRender(); } catch (er) {} }); // autre onglet
const syncOn = () => CLOUD.mode === 'drive' && driveOn();
function syncDone(sent) { SY.pend = !!sent && curSt() !== sent; SY.mark = sent || curSt(); SY.fresh = false; sySave(); } // sent : dernier tampon au moment de l'envoi

// copie gardée 7 jours sur cet appareil avant un grand changement (undoH, drive.js) ; why (V22.46) : 'efface' (« Tout effacer », bouton retiré en V24.18 : copies déjà faites), 'restaure', 'copie' (copie de secours, V24.5), vide pour une synchro
function prevKeep(why, n = 0) { if (TEST || comptePerime() || compteVide()) return; /* V24.5 une appli vide ne prend pas la place d'une vraie copie */ try { localStorage.setItem('507-prev', JSON.stringify({at: Date.now(), n, why, raw: serialize()})); } catch (e) {} }
// V22.46 cette copie, ou null ; passé 7 jours elle est supprimée pour de bon (à l'ouverture de l'appli)
function prevGet() {
  if (TEST) return null;
  let b = null; try { b = JSON.parse(localStorage.getItem('507-prev') || 'null'); if (b && !(Date.now() - b.at < 7 * 864e5)) { localStorage.removeItem('507-prev'); b = null; } } catch (e) {}
  return b;
}
// #214 restaurer une sauvegarde : elle remplace tout, sur cet appareil et sur le Drive (donc sur les autres appareils), après confirmation ; fin : à faire ensuite
function restoreAsk(o, fin) {
  const n = (o.acts || []).length, when = o.updatedAt ? ' du ' + fD(DS(Math.floor(o.updatedAt / 864e5))) : '';
  const L = {html: () => '<div class="sheet dlg"><div class="box">' + sheet({title: 'Restaurer la sauvegarde ?', body: '<div class="sub" style="margin-bottom:10px">Sauvegarde' + when + ' : ' + plural(n, 'activité', 'activités') + '.</div><div class="fwarn">Elle remplace toutes tes données actuelles' + (syncOn() ? ', sur cet appareil et dans ta sauvegarde en ligne, donc aussi sur tes autres appareils' : '') + '. Ce qui a été saisi depuis cette sauvegarde sera perdu.</div>', foot: '<button class="btn p" style="background:var(--redf);border-color:var(--redf)" data-a="ok">Remplacer mes données</button><button class="btn" data-a="close">Annuler</button>'}).replace('class="sheet ', 'style="display:flex;flex-direction:column;min-height:0;flex:1" class="') + '</div></div>',
    act: a => { if (a !== 'ok') return; prevKeep('restaure'); const keep = {...o}; delete keep._sync; gcGarde(() => adopt(keep)); syncResetAll(); secMSet({pd: ''}); closeLayer(L); if (fin) fin(); changed(); toast('Sauvegarde restaurée : ' + plural(S.acts.length, 'activité', 'activités')); }};
  openLayer(L);
}
// annuler la dernière synchro (copie gardée avant une grosse suppression, un conflit ou une restauration)
function syncUndo() {
  const b = prevGet();
  if (!b || !b.raw) return toast('Rien à annuler');
  const keep = {...b.raw}; delete keep._sync; adopt(keep); syncResetAll(); localStorage.removeItem('507-prev'); changed(); toast('Données remises comme avant le ' + fD(DS(Math.floor(b.at / 864e5))));
}
