'use strict'; // 507 · Brouillon : une fiche fermée sans être enregistrée est gardée sur l'appareil et proposée à la réouverture (V22.46) (voir CARTE.md)
// ===================================================================
// BROUILLON DE LA FICHE : Retour, appel, appli fermée par le téléphone… la saisie reste
// ===================================================================
// Gardé sur cet appareil seulement (ni sauvegarde, ni synchro), 7 jours, 5 saisies au plus. Effacé à l'enregistrement.
// Le brouillon d'un contrat déjà enregistré tombe si ce contrat a changé depuis (autre appareil, tuile de virement…).
const BR_KEY = '507-brouillons', BR_MAX = 5, BR_DUREE = 7 * 864e5;
let BR = null; // {id du contrat: {at, base, F}}
const brSig = F => JSON.stringify([F.a, F.sel]); // ce qui est saisi
const brBase = a => a ? JSON.stringify(Object.keys(a).sort().map(k => [k, a[k]])) : '';
const brPack = F => { const {a, isNew, grp, open, flou, calOpen, calYm, sel, horOpen, perDay, origPer, origStart, cat0, cat1, catMain, cachMain, mod} = F; return clone({a, isNew, grp, open, flou, calOpen, calYm, sel, horOpen, perDay, origPer: origPer || '', origStart: origStart || '', cat0: cat0 || '', cat1: cat1 || a.cat, catMain: !!catMain, cachMain: !!cachMain, mod: mod || null}); };
const brDirty = F => F.s0 != null && brSig(F) !== F.s0;
function brWrite() { if (!TEST && !comptePerime()) try { if (Object.keys(BR).length) localStorage.setItem(BR_KEY, JSON.stringify(BR)); else localStorage.removeItem(BR_KEY); } catch (e) {} }
// brouillons encore bons, du plus récent au plus ancien
function brAll() {
  if (!BR) { BR = {}; if (!TEST) try { BR = JSON.parse(localStorage.getItem(BR_KEY) || '{}') || {}; } catch (e) {} }
  let n = 0;
  for (const id of Object.keys(BR)) {
    const b = BR[id], cur = S.acts.find(a => a.id === id);
    if (!b || !b.F || !b.F.a || !(Date.now() - b.at < BR_DUREE) || (b.F.isNew ? !!cur : !cur || brBase(cur) !== b.base)) { delete BR[id]; n++; }
  }
  if (n) brWrite();
  return Object.entries(BR).map(([id, b]) => ({id, ...b})).sort((x, y) => y.at - x.at);
}
function brClear() { BR = {}; brWrite(); } // « Effacer mes données »
function brDrop(id) { brAll(); if (BR[id]) { delete BR[id]; brWrite(); } }
function brSave(L) {
  const F = L.F; clearTimeout(L.brT); L.brT = 0;
  if (!F || F.s0 == null) return;
  const id = F.a.id;
  if (!brDirty(F)) { if (L.brOwn) { L.brOwn = false; brDrop(id); } return; } // revenu à l'identique : rien à garder
  brAll(); L.brOwn = true;
  BR[id] = {at: Date.now(), base: F.isNew ? '' : brBase(S.acts.find(a => a.id === id)), F: brPack(F)};
  Object.entries(BR).sort((x, y) => y[1].at - x[1].at).slice(BR_MAX).forEach(([k]) => delete BR[k]);
  brWrite();
}
const brNote = L => { if (L.F && !L.brT) L.brT = setTimeout(() => { if (LAYERS.includes(L)) brSave(L); }, 400); };
const brFlush = () => { for (const L of LAYERS) if (L.kind === 'fiche') brSave(L); };
document.addEventListener('visibilitychange', () => { if (document.hidden) brFlush(); });
window.addEventListener('pagehide', brFlush);
// fiche fermée sans enregistrer : Retour ou Échap = gardée ; « Annuler » (L.drop) = seulement rattrapable quelques secondes
function brClose(L) {
  clearTimeout(L.brT); L.brT = 0;
  if (L.kind !== 'fiche' || !brDirty(L.F)) return;
  const id = L.F.a.id;
  brSave(L); const b = {id, ...BR[id]};
  if (L.drop) brDrop(id);
  toast(L.drop ? 'Saisie annulée' : 'Saisie gardée, pas enregistrée', 6000, {l: 'Reprendre', f: () => brOpen(b)});
}
const brGet = id => brAll().find(b => b.id === id);
function brOpen(b) {
  if (!b) return;
  const cur = S.acts.find(a => a.id === b.id); if (!b.F.isNew && !cur) return;
  const L = openFiche(b.F.isNew ? clone(b.F.a) : cur, {isNew: b.F.isNew, brou: true});
  brPut(L, b); return L;
}
function brPut(L, b) { Object.assign(L.F, clone(b.F)); if (b.F.isNew) L.F.s0 = ''; /* reprise d'une nouvelle fiche : toujours à enregistrer */ L.brOwn = true; drawLayer(L, true); }
// de quoi il s'agit : « Contrat · Studio · 12 déc. »
function brTxt(b) {
  const a = b.F.a, n = a.type === 'emploi' ? (isAE(a) ? 'Facture' : 'Contrat') : typeNom(a), d = (b.F.sel || []).length ? selPhrase(b.F.sel) : a.start ? fDM(a.start) : '';
  return [n, (a.emp || '').trim(), d].filter(Boolean).map(esc).join(' · ');
}
// en tête de la fiche : saisie pas terminée de ce contrat, ou d'une nouvelle fiche
function brFicheH(F) {
  if (F.s0 == null || brDirty(F)) return '';
  const b = F.isNew ? (F.vide ? brAll().find(x => x.F.isNew && x.id !== F.a.id) : null) : brGet(F.a.id); if (!b) return '';
  return '<div class="brf"><b>' + (b.F.isNew ? 'Saisie pas terminée' : 'Changements pas enregistrés') + '</b><span>' + brTxt(b) + '</span><div class="row"><button class="btn p s" data-a="brGo" data-id="' + esc(b.id) + '">Reprendre la saisie</button><button class="btn s" data-a="brDel" data-id="' + esc(b.id) + '">Effacer</button></div></div>';
}
// bandeau de l'Accueil
function brHomeH() {
  const b = brAll()[0]; if (!b) return '';
  return '<div class="instb brb"><div class="sp"><b>' + (b.F.isNew ? 'Saisie pas terminée' : 'Changements pas enregistrés') + '</b><span>' + brTxt(b) + '</span></div><button class="go" data-a="brGo" data-id="' + esc(b.id) + '">Reprendre</button><button class="x" data-a="brDel" data-id="' + esc(b.id) + '" aria-label="Effacer cette saisie">×</button></div>';
}
function brAct(n, id, L) { // L : fiche ouverte qui montre l'encadré
  const b = brGet(id); if (!b) return L ? drawLayer(L) : renderPage();
  if (n === 'brGo') return L ? brPut(L, b) : brOpen(b);
  brDrop(id); if (L) drawLayer(L); else renderPage();
  toast('Saisie effacée', 6000, {l: 'Annuler', f: () => { brAll(); BR[id] = {at: b.at, base: b.base, F: b.F}; brWrite(); renderAll(); }});
}
