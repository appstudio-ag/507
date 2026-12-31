'use strict'; // 507 · Données (V23.20) : à quel compte Google appartiennent les données de cet appareil (voir CARTE.md)
// ===================================================================
// UN COMPTE = SES DONNÉES
// Avant toute synchro, l'appli demande à Google quel compte vient de se connecter (compteVu). Autre compte que celui des données
// de l'appareil : rien n'est mélangé ni envoyé. Les données présentes sont mises de côté sous leur compte (rendues à son retour)
// et l'appli repart de zéro avec le Drive du nouveau compte. gfetch refuse tout échange tant que le compte n'est pas vérifié.
// ===================================================================
const CPT = '507-compte', CPT_GEN = '507-compte-gen', CPT_COTE = '507-compte-cote:'; // propriétaire des données ; compteur de changements ; données mises de côté
const compteCles = () => [LSKEY, SYK, BR_KEY, '507-prev', GCID, GCSIG, SECK, SECIL, DOCDOS]; // tout ce qui appartient à une personne sur l'appareil
// après un changement de compte, une page ouverte avant (cet onglet ou un autre) ne doit plus rien écrire : elle se recharge
const GEN0 = localStorage.getItem(CPT_GEN) || '';
const comptePerime = () => !TEST && (localStorage.getItem(CPT_GEN) || '') !== GEN0;
window.addEventListener('storage', e => { if (!TEST && e.key === CPT_GEN && comptePerime()) location.reload(); });
const compteVide = (s = S) => !['acts', 'rights', 'cs', 'taux', 'csgs', 'aeNats'].some(k => (s[k] || []).length) && !Object.keys(s.emps || {}).length;

// vrai : le compte connecté est bien celui des données de l'appareil, la synchro peut se faire
function compteVu() {
  if (comptePerime()) return Promise.resolve(false);
  if (CLOUD.tok && CLOUD.vu === CLOUD.tok) return Promise.resolve(true);
  return CLOUD.vuP = CLOUD.vuP || compteVoir().finally(() => { CLOUD.vuP = null; });
}
async function compteVoir() {
  const tok = CLOUD.tok; if (!tokOk()) { CLOUD.need = true; throw new Error('jeton'); }
  const r = await fetch('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress,permissionId)', {signal: AbortSignal.timeout(45e3), headers: {Authorization: 'Bearer ' + tok}});
  if (tok !== CLOUD.tok) return compteVoir(); // reconnecté entre-temps
  if (r.status === 401) { CLOUD.need = true; CLOUD.tok = null; try { localStorage.removeItem(DTOK); } catch (e) {} throw new Error('jeton'); }
  if (!r.ok) throw new Error('Drive ' + r.status);
  const u = (await r.json()).user || {}, id = u.emailAddress || u.permissionId;
  if (tok !== CLOUD.tok) return compteVoir();
  if (comptePerime()) return false;
  if (!id) throw new Error('compte Google inconnu');
  const avant = localStorage.getItem(CPT) || localStorage.getItem(GHINT) || ''; // GHINT : compte connecté avec une version d'avant la V23.20
  if (avant === id || (!avant && compteVide() && SY.fresh)) return compteOk(id, tok);
  if (LAYERS.some(L => L.kind !== 'settings')) { SY_DEFER = true; return false; } // saisie en cours : à la fermeture de la fenêtre
  if (avant || compteVide()) { compteChange(id, avant); return false; }
  compteAsk(id, tok); return false;
}
function compteOk(id, tok) {
  try { localStorage.setItem(CPT, id); if (id.includes('@')) localStorage.setItem(GHINT, id); } catch (e) {}
  CLOUD.vu = tok; return true;
}
// passe au compte id ; avant = compte des données présentes ('' : inconnu)
function compteChange(id, avant) {
  if (comptePerime()) return;
  clearTimeout(saveT); saveT = null; saveLocal0();
  const K = compteCles(), cote = {};
  for (const k of K) { const v = localStorage.getItem(k); if (v != null) cote[k] = v; }
  if (!compteVide() || avant) try { localStorage.setItem(CPT_COTE + (avant || 'inconnu'), JSON.stringify(cote)); }
  catch (e) { cloudLogout(); CLOUD.status = 'Pas assez de place sur cet appareil pour changer de compte Google.'; renderAll(); return; } // rien n'est perdu ni mélangé
  let rendu = {}; try { rendu = JSON.parse(localStorage.getItem(CPT_COTE + id) || '{}') || {}; } catch (e) {}
  localStorage.setItem(CPT_GEN, (+GEN0 || 0) + 1 + ''); // à partir d'ici, plus aucune écriture de cette page
  for (const k of K) localStorage.removeItem(k);
  for (const k of K) if (rendu[k] != null) localStorage.setItem(k, rendu[k]);
  localStorage.removeItem(CPT_COTE + id); localStorage.removeItem(DKEY + '-last'); localStorage.removeItem(GCASK); localStorage.removeItem(DOCASK);
  localStorage.setItem(CPT, id); if (id.includes('@')) localStorage.setItem(GHINT, id); else localStorage.removeItem(GHINT);
  location.reload();
}
// données présentes sans compte connu (saisies hors ligne, ou laissées par quelqu'un qui s'est déconnecté avant la V23.20) : on demande
function compteAsk(id, tok) {
  let fait = false; if (TOUR) endTour();
  const n = S.acts.length, L = {html: () => '<div class="sheet dlg"><div class="box">' + sheet({title: 'Ces données sont-elles à toi ?', body: '<div class="sub" style="margin-bottom:10px">Cet appareil contient déjà des données' + (n ? ' (' + plural(n, 'activité', 'activités') + ')' : '') + '. Tu te connectes avec ' + esc(id) + '.</div><div class="sub">Si elles sont à toi, elles rejoignent ta sauvegarde Google Drive. Si elles sont à quelqu\'un d\'autre, l\'appli repart de zéro avec tes données à toi : rien n\'est mélangé.</div>', foot: '<button class="btn p" data-a="oui">Oui, à moi</button><button class="btn" data-a="non">Non</button>'}).replace('class="sheet ', 'style="display:flex;flex-direction:column;min-height:0;flex:1" class="') + '</div></div>',
    act: a => {
      if (a === 'oui') { fait = true; compteOk(id, tok); closeLayer(L); cloudSync().then(maybeWelcome); }
      if (a === 'non') { fait = true; closeLayer(L); setTimeout(() => compteChange(id, ''), 300); } // après le retour en arrière de bkSync, qui annulerait le rechargement
    },
    onClose: () => { if (!fait) cloudLogout(); }}; // fermée sans répondre : pas de synchro, on reste déconnecté
  openLayer(L);
}

// ---------- V24.47 se déconnecter et ne rien laisser ici (appareil prêté, vendu, partagé) ----------
// Tout est retiré de cet appareil, rien du Drive : seulement après avoir relu la sauvegarde du Drive et vérifié que chaque champ d'ici y est.
function openRetirer() {
  const n = S.acts.length, li = t => '<div class="sub" style="margin-top:10px">' + t + '</div>';
  openAsk({title: 'Retirer tes données de cet appareil ?', ok: 'Déconnecter et retirer', onOk: retirerIci, body: () =>
    '<div class="sub">507 vérifie d\'abord que tout est dans ton Google Drive' + (n ? ' (' + plural(n, 'activité', 'activités') + ')' : '') + ', puis se déconnecte et ne garde plus rien de toi ici.</div>' +
    li('Rien n\'est effacé dans ton Google Drive ni sur tes autres appareils : reconnecte-toi avec le même compte pour tout retrouver.') +
    (brAll().length ? li('Ta fiche commencée et pas enregistrée sera perdue.') : '') +
    (Object.keys(localStorage).some(k => k.startsWith(CPT_COTE)) ? li('Les données d\'un autre compte Google, mises de côté sur cet appareil, y restent.') : '')});
}
async function retirerIci() {
  const ko = t => { document.body.inert = false; toast('Rien n\'a été retiré : ' + t, 7000); };
  go('home'); toast('Vérification de ta sauvegarde Google Drive…', 12e4); document.body.inert = true; // plus de saisie pendant la vérification
  await new Promise(r => setTimeout(r, 400)); // retour en arrière de bkSync, qui annulerait le rechargement
  const vu = await driveComplet().catch(() => null);
  if (!vu) return ko(navigator.onLine === false ? 'tu es hors ligne.' : '507 n\'a pas pu vérifier que tout est dans ton Google Drive. Réessaie dans un moment.');
  if (docReste().length) { DOC.wait = 0; await docGo(); if (docReste().length) return ko('un document importé n\'est pas encore dans ton Google Drive. Réessaie dans un moment.'); }
  try { await secOte(await secInfos()); } catch (e) { return ko('les copies de secours de cet appareil ne répondent pas. Réessaie.'); }
  if (saveT || localStorage.getItem(LSKEY) !== vu) return ko('une saisie vient d\'arriver d\'un autre onglet. Réessaie.');
  localStorage.setItem(CPT_GEN, (+GEN0 || 0) + 1 + ''); // plus aucune écriture de cette page ; les autres onglets se rechargent
  for (const k of [...compteCles(), CPT, DKEY, DKEY + '-last', DTOK, GHINT, GAUTO, GCASK, DOCASK]) localStorage.removeItem(k);
  try { localStorage.setItem(SECK, JSON.stringify({o: newId('s')})); sessionStorage.setItem('507-parti', '1'); } catch (e) {} // marque neuve : les copies d'une autre personne ne sont pas proposées ici (secRetrouve)
  location.reload();
}
// les données de l'appareil (texte enregistré) si le Drive les contient toutes, sinon null
async function driveComplet() {
  for (let k = 0; CLOUD.busy && k < 200; k++) await new Promise(r => setTimeout(r, 300));
  const t0 = Date.now(); await cloudSync();
  if (!driveAJour() || CLOUD.last < t0 || SY.pend) return null;
  const vu = localStorage.getItem(LSKEY), f = await driveFind(), raw = f && await driveLit(f); if (!raw) return null;
  const L = recsOf(syLis(raw)); // les deux passent par adopt : même forme, champs calculés compris
  return [...recsOf(syLis(serialize()))].every(([rk, o]) => { const x = L.get(rk); return x && Object.keys(o).every(k => x[k] === o[k]); }) ? vu : null;
}
