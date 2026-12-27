'use strict'; // 507 · SIRET des employeurs (V24.58) : validation à la première lecture d'un bulletin, saisie et correction (voir CARTE.md)
// Gardé à deux endroits : S.emps[nom].siret (liste, le premier est celui des contrats sans le leur) et a.siret (celui du bulletin de ce contrat).
// Validé une seule fois par employeur : ensuite, le même SIRET, ou un autre établissement de la même entreprise (mêmes 9 premiers chiffres), passe sans question.
// V24.59 SIRET d'une autre entreprise sous un nom déjà connu (filiale) : invitation à donner un autre nom à cet employeur ; les anciens contrats gardent leur nom et leur SIRET.
// V24.59 nom saisi différent de celui du bulletin (« Morgan Prod » / « MORGAN PRODUCTION ») : renommer l'employeur est proposé une seule fois (S.emps[nom].nomVu), pour tous ses contrats.
const CS_SIREN = '775676083'; // Les Congés Spectacles : SIREN écrit sur leurs attestations de paiement
const siretNet = v => String(v == null ? '' : v).replace(/\D/g, '');
const siretFmt = v => { const s = siretNet(v); return [s.slice(0, 3), s.slice(3, 6), s.slice(6, 9), s.slice(9)].filter(Boolean).join('\u00a0'); };
const siretCle = s => { let t = 0; for (let i = 0; i < s.length; i++) { const n = +s[s.length - 1 - i] * (i % 2 ? 2 : 1); t += n > 9 ? n - 9 : n; } return t % 10 === 0 || (/^356000000/.test(s) && [...s].reduce((a, c) => a + +c, 0) % 5 === 0); };
const siretOk = s => /^\d{14}$/.test(s) && !/^0{9}/.test(s) && siretCle(s);
const empSirets = n => { const e = S.emps[(n || '').trim()], l = e && e.siret; return (Array.isArray(l) ? l : l ? [l] : []).map(siretNet).filter(siretOk); };
const siretDuContrat = a => siretOk(siretNet(a.siret)) ? siretNet(a.siret) : empSirets(a.emp)[0] || '';
const siretErr = s => !s ? 'Saisis les 14 chiffres du SIRET.' : s.length !== 14 ? 'Un SIRET a 14 chiffres, il y en a ' + s.length + '.' : siretOk(s) ? '' : 'Ce numéro n\'existe pas : compare chaque chiffre avec le bulletin.';
function siretAjoute(n, s, remplace) {
  n = (n || '').trim(); if (!n) return;
  const e = S.emps[n] = S.emps[n] || {conv: '', baseH: '', baseS: '', rate: '', custom: {}}, l = empSirets(n), i = remplace ? l.indexOf(remplace) : -1;
  if (i >= 0) l.splice(i, 1, ...(s ? [s] : [])); else if (s) l.push(s);
  const u = [...new Set(l)]; if (u.length) e.siret = u; else delete e.siret;
}
const memeBoite = (x, y) => x.slice(0, 9) === y.slice(0, 9); // même SIREN : la même entreprise, un autre établissement
// employeur déjà connu avec exactement ce SIRET ; pref : le nom à garder s'il en fait partie (deux noms peuvent avoir le même SIRET)
const siretEmp = (s, pref) => { if (!s) return ''; const l = Object.keys(S.emps).filter(n => empSirets(n).includes(s)); return l.includes((pref || '').trim()) ? pref.trim() : l[0] || ''; };
// ---------- lecture d'un bulletin (bulFill) ----------
function siretLu(F, v, nomPdf) {
  const a = F.a; F.sir = null; if (!v || a.type !== 'emploi' || isAE(a)) return;
  const l = empSirets(a.emp);
  const autre = siretEmp(v, a.emp), ecrit = nomPdf && nomDiff(nomPdf, a.emp) ? nomPdf : '';
  if (l.some(x => memeBoite(x, v)) || (!l.length && Object.keys(S.emps).some(n => empSame(n, a.emp) && empSirets(n).some(x => memeBoite(x, v))))) {
    a.siret = v;
    const e = S.emps[a.emp.trim()] || {}, nom = l.length ? ecrit : autre || ecrit;
    if (nom && !e.nomVu && l.every(x => memeBoite(x, v))) F.sir = {v, old: '', nom, seul: true, mod: false, txt: '', err: ''};
    return;
  }
  // V24.59 autre entreprise sous le même nom (filiale) : proposer un autre nom, celui déjà connu pour ce SIRET ou celui du bulletin
  const nom = siretEmp(v) || (nomPdf && !siretNomErr(nomPdf, a.emp, v) ? nomPdf : '');
  F.sir = {v, old: l[0] || '', nom: l.length ? nom : ecrit, propose: !l.length && !!ecrit, ren: false, nomPdf: nomPdf || '', mod: false, txt: siretFmt(v), err: ''};
}
const nomDiff = (x, y) => { const k = s => sugNorm(s || '').replace(/[^a-z0-9]+/g, ''); return !!(y || '').trim() && k(x) !== k(y); }; // majuscules, accents et ponctuation ne comptent pas
const nomPris = (n, v) => { const k = Object.keys(S.emps).find(x => x.toLowerCase() === n.toLowerCase()), l = empSirets(k); return l.length && !l.some(x => memeBoite(x, v)) ? '« ' + n + ' » a déjà un autre SIRET : choisis un autre nom.' : ''; };
function siretNomErr(nom, emp, v) {
  const n = (nom || '').trim(), e = (emp || '').trim(); if (!n) return 'Écris un autre nom pour cet employeur.';
  if (n.toLowerCase() === e.toLowerCase()) return 'C\'est le même nom : ajoute par exemple « Production » ou « France ».';
  return nomPris(n, v);
}
// par-dessus les champs du bulletin, sous le document : ils n'apparaissent qu'une fois le SIRET validé
function siretFicheH(F) {
  const R = F.sir; if (!R) return '';
  const nm = esc(F.a.emp || 'cet employeur'), err = R.err ? '<div class="sire" role="alert">' + esc(R.err) + '</div>' : '', vu = '<input type="hidden" data-f="siret" value="' + R.v + '">';
  const boite = h => '<div class="sirv" role="dialog" aria-label="SIRET à vérifier"><div>' + h + vu + '</div></div>';
  if (R.mod) return boite('<h2>SIRET de ' + nm + '</h2><p>Recopie les 14 chiffres écrits sur le bulletin.</p><input class="inp" inputmode="numeric" autocomplete="off" maxlength="22" data-f="__siret" aria-label="SIRET, 14 chiffres" value="' + esc(R.txt) + '">' + err +
    '<div class="sirb"><button class="btn" data-a="sirPlus">Plus tard</button><button class="btn p" data-a="sirOk">Valider</button></div>');
  if (R.old) return boite('<h2>Un autre SIRET chez ' + nm + '</h2><p><b class="sirc">' + siretFmt(R.v) + '</b> au lieu de ' + siretFmt(R.old) + '. C\'est sûrement une filiale : donne-lui <b>un autre nom</b>. Tes anciens contrats ne changent pas.</p>' +
    '<label class="sirl" for="f-sirnom">Nom de cet employeur</label><input id="f-sirnom" class="inp sirt" autocomplete="off" maxlength="60" data-f="__sirnom" placeholder="' + nm + ' Production" value="' + esc(R.nom) + '">' + err +
    '<div class="sirb"><button class="btn" data-a="sirGarde">Garder l\'ancien nom</button><button class="btn p" data-a="sirNom">Changer le nom</button></div><button class="sirm" data-a="sirMod">Numéro mal lu ? Le corriger</button>');
  const champ = '<input id="f-sirnom" class="inp sirt" autocomplete="off" maxlength="60" data-f="__sirnom" aria-label="Nouveau nom de cet employeur" value="' + esc(R.nom) + '">';
  if (R.seul) return boite('<h2>Renommer ' + nm + ' ?</h2><p>Ton bulletin écrit ce nom-là. Il remplacera « ' + nm + ' » dans tous tes contrats chez cet employeur.</p>' + champ + err +
    '<p style="text-align:center">On ne te le demandera qu\'une fois.</p><div class="sirb"><button class="btn" data-a="sirGarde">Garder mon nom</button><button class="btn p" data-a="sirRenOk">Renommer</button></div>');
  const ren = R.propose ? '<button class="sirr" role="checkbox" aria-checked="' + !!R.ren + '" data-a="sirRen"><i></i><span>Renommer « ' + nm + ' » comme sur le bulletin' + (R.ren ? '' : ' : <b>' + esc(R.nom) + '</b>') + '</span></button>' + (R.ren ? champ : '') : '';
  return boite('<h2>SIRET de ' + nm + '</h2><p>Lu sur ton bulletin. Il servira à classer ta déclaration d\'impôt.</p><div class="sirn">' + siretFmt(R.v) + '</div><p style="text-align:center">On ne te le demandera qu\'une fois.</p>' + ren + err +
    '<div class="sirb"><button class="btn" data-a="sirMod">Corriger</button><button class="btn p" data-a="sirOk">Oui, c\'est le bon</button></div>');
}
function siretApres(L, F) { // la fiche dessous n'est pas atteignable au clavier tant que le SIRET n'est pas validé
  if (F.sir && L.el) L.el.querySelectorAll('.sheet > :not(.sirv)').forEach(x => { x.inert = true; });
}
function siretAct(L, F, n) {
  const R = F.sir; if (!R) return;
  if (n === 'sirMod') { R.mod = true; drawLayer(L); const i = L.el.querySelector('[data-f="__siret"]'); if (i) { i.focus(); i.select(); } return; }
  if (n === 'sirRen') { R.ren = !R.ren; R.err = ''; drawLayer(L); return; }
  if (n === 'sirRenOk') { R.err = siretRenTout(F, R); if (R.err) return drawLayer(L); }
  if (n === 'sirNom') {
    const e = siretNomErr(R.nom, F.a.emp, R.v); if (e) { R.err = e; return drawLayer(L); }
    siretRenomme(F, R.nom.trim()); F.a.siret = R.v; F.nomVu = true;
  }
  if (n === 'sirGarde') { F.a.siret = R.v; F.nomVu = true; }
  if (n === 'sirOk') {
    const s = R.mod ? siretNet(R.txt) : R.v; R.err = siretErr(s); if (R.err) return drawLayer(L);
    if (R.mod && R.old && !memeBoite(s, R.old)) { siretLu(F, s, R.nomPdf); if (F.sir) { F.sir.msg = R.msg; drawLayer(L); if (PV && PV.L === L) { pvMark(); pvGoTo('siret'); } return; } } // numéro corrigé, mais toujours une autre entreprise
    if (R.ren) { R.err = siretRenTout(F, {...R, v: s}); if (R.err) { R.mod = false; return drawLayer(L); } }
    F.a.siret = s; if (R.propose) F.nomVu = true;
  }
  if (document.activeElement && L.el.contains(document.activeElement)) document.activeElement.blur();
  F.sir = null; drawLayer(L);
  if (PV && PV.L === L) { PV.field = null; pvMark(); pvZoomOut(); pvPose(); pvDebut(); }
  if (R.msg) toast(R.msg, 4000);
}
// ce contrat seul (et ceux payés par le même bulletin, à l'enregistrement) prend le nouveau nom ; la filiale part des réglages de l'ancien employeur (salaire, convention)
function siretRenomme(F, nom, exact) {
  const de = (F.a.emp || '').trim(), e = S.emps[de]; nom = !exact && Object.keys(S.emps).find(k => k.toLowerCase() === nom.toLowerCase()) || nom;
  if (!S.emps[nom] && e) { const c = clone(e); delete c.siret; S.emps[nom] = c; }
  F.sirDe = {nom: de, ids: F.grp ? F.grp.ids.slice() : []}; F.a.emp = nom;
}
// même entreprise, autre écriture : tous ses contrats prennent le nouveau nom, à l'enregistrement seulement ; renvoie l'erreur à afficher, sinon ''
function siretRenTout(F, R) {
  const n = (R.nom || '').trim(), de = (F.a.emp || '').trim(); if (!n) return 'Écris le nom de cet employeur.';
  const e = nomPris(n, R.v); if (e || n === de) return e;
  siretRenomme(F, n, n.toLowerCase() === de.toLowerCase()); F.sirDe.tout = true; F.nomVu = true; return '';
}
// à l'enregistrement du contrat : l'employeur retient son SIRET
function siretGarde(a, F) {
  const D0 = F && F.sirDe;
  if (D0 && a.emp && a.emp.trim() !== D0.nom) {
    for (const x of S.acts) if ((D0.tout || D0.ids.includes(x.id)) && x.type === 'emploi' && (x.emp || '').trim() === D0.nom) x.emp = a.emp;
    if (D0.tout) { for (const s of empSirets(D0.nom)) siretAjoute(a.emp, s); delete S.emps[D0.nom]; }
  }
  if (F) { if (F.nomVu && S.emps[a.emp]) S.emps[a.emp].nomVu = 1; F.sirDe = null; F.nomVu = false; }
  const s = siretNet(a.siret); if (a.type === 'emploi' && !isAE(a) && s && siretOk(s)) siretAjoute(a.emp, s);
}
// ---------- saisie ou correction, depuis « Préparer ma déclaration » ----------
function openSiret(noms, s0, cb) {
  const nm = noms[0], R = {txt: s0 ? siretFmt(s0) : '', err: '', lu: ''};
  const L = {html: () => '<div class="sheet dlg"><div class="box">' + sheet({title: 'SIRET de ' + esc(nm), sub: '14 chiffres, en haut du bulletin de salaire', croix: false, cls: 'sirw',
      body: '<button class="pimp" data-a="sirPdf">' + I.doc + '<span class="sp"><b>Le lire sur un bulletin</b><span>Seul le SIRET est repris, tes contrats ne changent pas</span></span>' + I.right + '</button>' +
        '<input class="inp" inputmode="numeric" autocomplete="off" maxlength="22" data-f="siret" aria-label="SIRET, 14 chiffres" placeholder="123 456 789 00012" value="' + esc(R.txt) + '">' + (R.err ? '<div class="sire" role="alert">' + R.err + '</div>' : R.lu ? '<div class="sub" style="margin-top:6px">' + R.lu + '</div>' : ''),
      foot: '<button class="btn p" data-a="ok">Enregistrer</button><button class="btn" data-a="close">Annuler</button>'}).replace('class="sheet ', 'style="display:flex;flex-direction:column;min-height:0;flex:1" class="') + '</div></div>',
    input: el => { R.txt = el.value; },
    act: n => {
      if (n === 'sirPdf') return pdfOuvrir(async fs => {
        const f = fs.filter(pdfOk)[0]; if (!f) return toast('Choisis un bulletin de salaire, en PDF ou en capture', 4000);
        const r = await pdfLire(f, 'bulletin', pdfNom(f)); if (!r || !LAYERS.includes(L)) return;
        $('#toast').classList.remove('on');
        if (PV && PV.L === L) pvEnd(); // autre document : la visionneuse repart de zéro
        const d = (r.docs || [r.doc]).find(x => x && x.siret); R.err = ''; R.lu = '';
        if (!d) R.txt = s0 ? siretFmt(s0) : '', R.err = 'SIRET pas trouvé : recopie-le depuis le document.';
        else { R.txt = siretFmt(d.siret); R.lu = d.emp && !noms.some(n => empSame(n, d.emp)) ? '<b style="color:var(--amb-t)">Ce bulletin est au nom de « ' + esc(d.emp) + ' » : vérifie que c\'est le bon employeur.</b>' : 'Lu sur le bulletin : vérifie, puis enregistre.'; }
        L.sirVu = !!d; L.pdf = {file: f, name: pdfNom(f)}; drawLayer(L); pvSync(); // V24.62 visionneuse, comme pour un bulletin : SIRET surligné et zoomé ; pas trouvé = page entière, pour le recopier
      }, true);
      if (n !== 'ok') return;
      const s = siretNet(R.txt); if (s || !s0) { R.err = siretErr(s); if (R.err) return drawLayer(L); }
      if (s !== s0) {
        for (const x of noms) siretAjoute(x, s, s0);
        if (s0) for (const a of S.acts) if (siretNet(a.siret) === s0 && noms.includes((a.emp || '—').trim() || '—')) a.siret = s;
        changed();
      }
      closeLayer(L); if (cb) cb();
    }};
  openLayer(L);
}
