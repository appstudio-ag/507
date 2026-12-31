'use strict'; // 507 · Fenêtre « Effacer mes données » (V24.39), ouverte par une ligne tout en bas de Réglages › Compte (voir CARTE.md)
// Protections demandées par Migantho : loin des autres boutons, sauvegarde proposée d'abord, bouton bloqué tant que EFFACER n'est pas écrit en entier,
// copie gardée 7 jours sur l'appareil (prevKeep) : si elle ne peut pas être faite et que la sauvegarde n'a pas été téléchargée aujourd'hui, rien n'est effacé.
const EFF_MOT = 'effacer', effOk = m => sugNorm(m).trim() === EFF_MOT;
const effLigneH = () => TEST ? '' : '<div class="card"><h3>' + titR('efface', 'Effacer mes données') + '</h3><div class="sub" style="margin-bottom:10px">Pour repartir de zéro. Rien n\'est effacé tout de suite : 507 te demande d\'abord de confirmer.</div><button class="btn d w" data-a="effacer">Effacer mes données</button></div>'; // V24.40 : vrai bouton
// calendrier « 507 » qui partira avec les données : même condition que gcRetire, même si l'envoi a été arrêté depuis
const effCal = () => S.p.gcalId && gcPret() && gcScope() ? S.p.gcalId : '';
function openEffacer() {
  if (LAYERS.some(x => x.kind === 'effacer')) return;
  const L = {kind: 'effacer', mot: '', err: '', html: () => {
    const n = S.acts.length, on = syncOn(), cal = effCal(), li = t => '<li style="margin:4px 0">' + t + '</li>';
    return sheet({title: 'Effacer mes données', back: true, body:
      '<div class="card"><h3>Ce qui sera effacé</h3><ul style="margin:0;padding-left:20px">' + li((n ? '<b>' + plural(n, 'activité', 'activités') + '</b> (contrats, factures, arrêts), ' : '') + 'tes virements, tes droits, tes taux et tes réglages') + li('tes copies de secours') + (cal ? li('le calendrier « 507 » de ton Google Agenda') : '') + '</ul>' +
      '<div class="fwarn" style="margin:12px 0 0">' + (on ? 'Tout est effacé ici, dans ton Google Drive et sur tes autres appareils connectés au même compte.' : 'Tout est effacé sur cet appareil.') + '</div>' +
      (cal ? '<div class="fwarn" style="margin:8px 0 0"><b>Ton agenda aussi :</b> le calendrier « 507 » et tous ses événements seront supprimés de ton Google Agenda. Tes autres calendriers ne changent pas.</div>' : '') + (localStorage.getItem(DOCDOS) ? '<div class="sub" style="margin-top:8px">Les documents copiés dans ton dossier « 507 » de Google Drive restent : supprime ce dossier toi-même si tu n\'en veux plus.</div>' : '') + '</div>' +
      '<div class="card"><h3>1. Garde d\'abord une sauvegarde</h3><div class="sub" style="margin-bottom:10px">Un fichier avec toutes tes données : il permet de tout remettre, même dans longtemps.</div><button class="btn p w" data-a="bkFile">Télécharger la sauvegarde</button>' + (S.p.lastFile === DS(TODAY) ? '<div class="sub" style="text-align:center;margin-top:6px">déjà faite aujourd\'hui ✓</div>' : '') + '</div>' +
      '<div class="card"><h3>2. Confirme</h3><div class="fld"><label for="eff-m">Écris le mot EFFACER pour débloquer le bouton</label><input id="eff-m" class="inp" data-f="mot" autocomplete="off" autocorrect="off" spellcheck="false" value="' + esc(L.mot) + '"></div>' +
      (L.err ? '<div class="sub" role="alert" style="color:var(--red);margin-bottom:10px">' + L.err + '</div>' : '') +
      '<button class="btn d w" data-a="effGo"' + (effOk(L.mot) ? '' : ' disabled') + '>Effacer toutes mes données</button>' +
      (n ? '<div class="sub" style="margin-top:10px">Pendant 7 jours, tu pourras revenir en arrière sur cet appareil : Réglages › Compte › « Revenir à avant l\'effacement ».</div>' : '') + '</div>'});
  },
  input: el => { L.mot = el.value; L.err = ''; const b = L.el.querySelector('[data-a=effGo]'); if (b) b.disabled = !effOk(L.mot); const e = L.el.querySelector('[role=alert]'); if (e) e.remove(); },
  act: a => { if (a === 'bkFile') bkSave(L); if (a === 'effGo' && effOk(L.mot)) effAgenda(L); }};
  openLayer(L);
}
// V24.69 : deuxième confirmation quand le calendrier « 507 » part aussi ; il n'est supprimé que si cette fenêtre a été validée
function effAgenda(L) {
  const id = effCal(); if (!id) return effGo(L);
  openAsk({title: 'Supprimer aussi ton agenda ?', ok: 'Tout effacer', body: () => '<div class="sub">Le calendrier « 507 » et tous ses événements vont disparaître de ton Google Agenda, en même temps que tes données dans 507.</div><div class="sub" style="margin-top:10px">Revenir en arrière remet tes contrats dans 507, mais pas ce calendrier : il faudra le recréer dans Réglages › Compte › Google Agenda.</div>', onOk: () => effGo(L, id)});
}
function effGo(L, cal) {
  const t = Date.now(), on = syncOn(), vide = compteVide(); prevKeep('efface');
  const c = prevGet();
  if (!vide && !(c && c.why === 'efface' && c.at >= t) && S.p.lastFile !== DS(TODAY)) { L.err = 'Rien n\'a été effacé : la copie qui permet de revenir en arrière n\'a pas pu être faite. Télécharge d\'abord la sauvegarde.'; return drawLayer(L, true); }
  if (cal) gcRetire(cal, true);
  const pr = S.p.prenom; adopt({}); S.p.prenom = pr; // adopt : comme à l'installation, les anciennes migrations sont notées faites
  brClear(); syncResetAll(); secEfface(); docOublie(); CACHE = CAPC = null; go('home'); changed(); // retour à l'Accueil : fenêtres fermées, l'effacement part tout de suite dans le Drive
  toast('Tes données ont été effacées' + (on ? ', ici et dans ton Google Drive' : ''), 10000, prevGet() ? {l: 'Annuler', f: syncUndo} : undefined);
}
