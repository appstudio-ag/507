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
    if (nom && !e.nomVu && l.every(x => memeBoite(x, v))) F.sir = {v, old: '', nom, seul: true, txt: '', err: ''};
    return;
  }
  // V24.59 autre entreprise sous le même nom (filiale) : proposer un autre nom, celui déjà connu pour ce SIRET ou celui du bulletin
  const nom = siretEmp(v) || (nomPdf && !siretNomErr(nomPdf, a.emp, v) ? nomPdf : '');
  F.sir = {v, old: l[0] || '', nom: l.length ? nom : ecrit, propose: !l.length && !!ecrit, ren: false, nomPdf: nomPdf || '', txt: siretFmt(v), err: ''};
}
const nomDiff = (x, y) => { const k = s => sugNorm(s || '').replace(/[^a-z0-9]+/g, ''); return !!(y || '').trim() && k(x) !== k(y); }; // majuscules, accents et ponctuation ne comptent pas
const nomPris = (n, v) => { const k = Object.keys(S.emps).find(x => x.toLowerCase() === n.toLowerCase()), l = empSirets(k); return l.length && !l.some(x => memeBoite(x, v)) ? '« ' + n + ' » a déjà un autre SIRET : choisis un autre nom.' : ''; };
function siretNomErr(nom, emp, v) {
  const n = (nom || '').trim(), e = (emp || '').trim(); if (!n) return 'Écris un autre nom pour cet employeur.';
  if (n.toLowerCase() === e.toLowerCase()) return 'C\'est le même nom : ajoute par exemple « Production » ou « France ».';
  return nomPris(n, v);
}
// par-dessus les champs du bulletin, sous le document : ils n'apparaissent qu'une fois le SIRET validé
// V24.65 mêmes éléments que le reste de l'appli : titre en haut, tuiles blanches, valeur lue en vert, interrupteur, boutons dans la barre du bas
const sirErr = e => e ? '<div class="sire" role="alert">' + esc(e) + '</div>' : '';
const sirNumH = (f, v, vert, plus, lab = 'SIRET lu sur le bulletin') => '<div class="fld"><label for="sir-n">' + lab + '</label><input id="sir-n" class="inp sirx' + (vert ? ' bul1' : '') + '" inputmode="numeric" autocomplete="off" maxlength="22" data-f="' + f + '" placeholder="123 456 789 00012" value="' + esc(v) + '">' + plus + '</div>';
const sirNomH = (f, v, lab, ph = '') => '<div class="fld"><label for="sir-m">' + lab + '</label><input id="sir-m" class="inp" autocomplete="off" maxlength="60" data-f="' + f + '" placeholder="' + esc(ph) + '" value="' + esc(v) + '"></div>';
const sirSwH = (on, t, sous) => '<button class="sirsw" role="switch" aria-checked="' + !!on + '" data-a="sirRen"><span class="sp"><b>' + t + '</b><span>' + sous + '</span></span><span class="sw' + (on ? ' on' : '') + '"><i></i></span></button>';
const sirVoir = L => { const e = L.el.querySelector('#sir-m'); if (e) e.closest('.fld').scrollIntoView({block: 'nearest'}); }; // le nom à vérifier reste visible
const sirFtH = (ok, non) => '<button class="btn p" data-a="' + ok[1] + '">' + ok[0] + '</button><button class="btn" data-a="' + non[1] + '">' + non[0] + '</button>';
function siretFicheH(F) {
  const R = F.sir; if (!R) return '';
  const nm = esc(F.a.emp || 'cet employeur'), num = plus => sirNumH('__siret', R.txt, siretNet(R.txt) === R.v, plus);
  const boite = (titre, b, ft) => '<div class="sirv" role="dialog" aria-label="' + titre + '"><div class="hd"><div class="sp"><h2>' + titre + '</h2><div class="sub">' + nm + '</div></div></div><div class="bd"><div class="in">' + b + '<input type="hidden" data-f="siret" value="' + R.v + '"></div></div><div class="ft"><div class="in">' + ft + '</div></div></div>';
  if (R.old) return boite('Nouveau SIRET', '<div class="card">' + num('<span class="hint">Déjà connu : ' + siretFmt(R.old) + '</span>') + sirNomH('__sirnom', R.nom, 'Nouveau nom de l\'employeur', (F.a.emp || '') + ' Production') + sirErr(R.err) + '</div>' +
    '<div class="eb">Sûrement une <b>filiale</b> : donne-lui un autre nom. Tes anciens contrats ne changent pas.</div>', sirFtH(['Changer le nom', 'sirNom'], ['Garder', 'sirGarde']));
  if (R.seul) return boite('Renommer l\'employeur', '<div class="card">' + sirNomH('__sirnom', R.nom, 'Nom écrit sur le bulletin') + sirErr(R.err) + '</div>' +
    '<div class="eb">Il remplacera « ' + nm + ' » dans <b>tous tes contrats</b> chez cet employeur. On ne te le demandera qu\'une fois.</div>', sirFtH(['Renommer', 'sirRenOk'], ['Garder', 'sirGarde']));
  return boite('SIRET à vérifier', '<div class="card">' + num('') + (R.propose ? sirSwH(R.ren, 'Renommer l\'employeur', 'Sur le bulletin : ' + esc(R.nomPdf)) + (R.ren ? sirNomH('__sirnom', R.nom, 'Nouveau nom, dans tous ses contrats') : '') : '') + sirErr(R.err) + '</div>' +
    '<div class="eb">Il sert à classer ta déclaration d\'impôt. Demandé <b>une seule fois</b>.</div>', sirFtH(['C\'est le bon', 'sirOk'], ['Plus tard', 'sirPlus']));
}
function siretApres(L, F) { // la fiche dessous n'est pas atteignable au clavier tant que le SIRET n'est pas validé
  if (F.sir && L.el) L.el.querySelectorAll('.sheet > :not(.sirv)').forEach(x => { x.inert = true; });
}
function siretAct(L, F, n) {
  const R = F.sir; if (!R) return;
  if (n === 'sirRen') { R.ren = !R.ren; R.err = ''; drawLayer(L); return sirVoir(L); }
  const rate = e => { R.err = e; if (e) drawLayer(L); return e; };
  if (n === 'sirRenOk' && rate(siretRenTout(F, R))) return;
  if (!R.seul && n !== 'sirPlus' && n !== 'sirRenOk') { // le numéro peut être corrigé dans son champ
    const s = siretNet(R.txt); if (rate(siretErr(s))) return;
    if (R.old && !memeBoite(s, R.old)) { // toujours une autre entreprise
      if (n === 'sirNom') { if (rate(siretNomErr(R.nom, F.a.emp, s))) return; siretRenomme(F, R.nom.trim()); }
      F.nomVu = true;
    } else if (n === 'sirOk') { if (R.ren && rate(siretRenTout(F, {...R, v: s}))) return; if (R.propose) F.nomVu = true; }
    F.a.siret = s;
  }
  if (R.seul && n === 'sirGarde') F.nomVu = true;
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
    if (D0.tout) { for (const s of empSirets(D0.nom)) siretAjoute(a.emp, s); delete S.emps[D0.nom]; siretCoche(D0.nom, a.emp); }
  }
  if (F) { if (F.nomVu && S.emps[a.emp]) S.emps[a.emp].nomVu = 1; F.sirDe = null; F.nomVu = false; }
  const s = siretNet(a.siret); if (a.type === 'emploi' && !isAE(a) && s && siretOk(s)) siretAjoute(a.emp, s);
}
// ---------- saisie ou correction, depuis « Préparer ma déclaration » ----------
// lignes déjà cochées dans la déclaration : elles suivent le nouveau nom
function siretCoche(de, nom) {
  for (const c of Object.values(S.p.taxChk || {})) for (const k of Object.keys(c)) for (const p of ['e:', 'hs:']) if (k === p + de || k.startsWith(p + de + ':')) { c[p + nom + k.slice((p + de).length)] = c[k]; delete c[k]; }
}
// V24.65 depuis la déclaration : les contrats de la ligne (ces noms, ce SIRET) prennent le nouveau nom ; ceux d'un autre SIRET du même employeur (filiale) gardent l'ancien
function siretRenLigne(noms, s, nom) {
  nom = Object.keys(S.emps).find(k => k.toLowerCase() === nom.toLowerCase() && !noms.includes(k)) || nom;
  const de = a => a.type === 'emploi' && !isAE(a) && noms.includes((a.emp || '').trim()), L = S.acts.filter(a => de(a) && siretDuContrat(a) === s);
  if (!S.emps[nom]) { const c = clone(S.emps[noms[0]] || {conv: '', baseH: '', baseS: '', rate: '', custom: {}}); delete c.siret; S.emps[nom] = c; }
  for (const a of L) a.emp = nom;
  siretAjoute(nom, s); S.emps[nom].nomVu = 1;
  for (const n of noms) {
    if (n === nom) continue;
    if (S.acts.some(a => a.type === 'emploi' && (a.emp || '').trim() === n)) siretAjoute(n, '', s); else { delete S.emps[n]; siretCoche(n, nom); }
  }
}
function openSiret(noms, s0, cb) {
  const nm = noms[0], R = {txt: s0 ? siretFmt(s0) : '', err: '', lu: '', nom: '', nomB: '', ren: false, errN: ''};
  // le bulletin lu porte un autre nom : est-ce le bon ? si oui, renommer est proposé
  const nomH = () => !R.nomB ? '' : '<div class="tx-w sird" role="status"><span class="ic-w">⚠</span><div class="sp"><b>Nom différent</b> : ce bulletin est au nom de « ' + esc(R.nomB) + ' ». Vérifie que c\'est le bon.</div></div>' +
    sirSwH(R.ren, 'C\'est le bon, renommer', 'Prendre le nom du bulletin') + (R.ren ? sirNomH('sirnom', R.nom, 'Nouveau nom, dans tous ses contrats') : '') + sirErr(R.errN);
  const lire = () => '<button class="pimp" data-a="sirPdf">' + I.doc + '<span class="sp"><b>' + (R.lu || L.pdf ? 'Importer un autre bulletin' : 'Importer un bulletin de paie') + '</b><span>Seul le SIRET est repris</span></span>' + I.right + '</button>';
  const L = {html: () => { const vu = !!(R.lu || L.pdf), c = '<div class="card">' + sirNumH('siret', R.txt, !!R.lu && siretNet(R.txt) === R.lu, R.err ? sirErr(R.err) : R.nomB ? '' : R.lu ? '<span class="hint">Compare-le avec le document, puis enregistre.</span>' : '<span class="hint">14 chiffres, en haut du bulletin de salaire.</span>', R.lu ? undefined : 'Numéro SIRET') + nomH() + '</div>';
      return '<div class="sheet dlg"><div class="box">' + sheet({title: 'SIRET', sub: esc(nm), croix: false, cls: 'sirw', body: vu ? c + lire() : lire() + c, foot: sirFtH(['Enregistrer', 'ok'], ['Annuler', 'close'])}).replace('class="sheet ', 'style="display:flex;flex-direction:column;min-height:0;flex:1" class="') + '</div></div>'; },
    input: el => { if (el.dataset.f === 'sirnom') R.nom = el.value; else R.txt = el.value; },
    act: n => {
      if (n === 'sirRen') { R.ren = !R.ren; R.errN = ''; drawLayer(L); return sirVoir(L); }
      if (n === 'sirPdf') return pdfOuvrir(async fs => {
        const f = fs.filter(pdfOk)[0]; if (!f) return toast('Choisis un bulletin de salaire, en PDF ou en capture', 4000);
        const r = await pdfLire(f, 'bulletin', pdfNom(f)); if (!r || !LAYERS.includes(L)) return;
        $('#toast').classList.remove('on');
        if (PV && PV.L === L) pvEnd(); // autre document : la visionneuse repart de zéro
        const d = (r.docs || [r.doc]).find(x => x && x.siret); R.err = R.lu = R.nomB = R.errN = ''; R.ren = false;
        if (!d) R.txt = s0 ? siretFmt(s0) : '', R.err = 'SIRET pas trouvé : recopie-le depuis le document.';
        else { R.txt = siretFmt(d.siret); R.lu = d.siret; }
        const e = (d || (r.docs || [r.doc]).find(x => x && x.emp) || {}).emp; if (e && nm !== '—' && noms.every(n => nomDiff(e, n))) R.nom = R.nomB = e;
        L.sirVu = !!d; L.pdf = {file: f, name: pdfNom(f)}; drawLayer(L); L.el.querySelector('.bd').scrollTop = 0; pvSync(); // V24.62 visionneuse, comme pour un bulletin : SIRET surligné et zoomé ; pas trouvé = page entière, pour le recopier
      }, true, false, null, 'Importer un bulletin de paie');
      if (n !== 'ok') return;
      const s = siretNet(R.txt); if (s || !s0 || (R.nomB && R.ren)) { R.err = siretErr(s); if (R.err) return drawLayer(L); }
      const nom = R.nomB && R.ren ? R.nom.trim() : '';
      if (R.nomB && R.ren) { R.errN = !nom ? 'Écris le nom de cet employeur.' : noms.some(x => x.toLowerCase() === nom.toLowerCase()) ? '' : nomPris(nom, s); if (R.errN) return drawLayer(L); }
      if (s !== s0) {
        for (const x of noms) siretAjoute(x, s, s0);
        if (s0) for (const a of S.acts) if (siretNet(a.siret) === s0 && noms.includes((a.emp || '—').trim() || '—')) a.siret = s;
      }
      if (nom && !noms.includes(nom)) siretRenLigne(noms, s, nom); else if (R.nomB) for (const x of noms) if (S.emps[x]) S.emps[x].nomVu = 1; // nom gardé : plus proposé à la lecture des prochains bulletins
      if (s !== s0 || R.nomB) changed();
      closeLayer(L); if (cb) cb();
    }};
  openLayer(L);
}
