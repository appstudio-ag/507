'use strict'; // 507 · SIRET des employeurs (V24.58) : validation à la première lecture d'un bulletin, saisie et correction (voir CARTE.md)
// Gardé à deux endroits : S.emps[nom].siret (liste, le premier est celui des contrats sans le leur) et a.siret (celui du bulletin de ce contrat).
// Validé une seule fois par employeur : ensuite, le même SIRET, ou un autre établissement de la même entreprise (mêmes 9 premiers chiffres), passe sans question.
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
// ---------- lecture d'un bulletin (bulFill) ----------
function siretLu(F, v) {
  const a = F.a; F.sir = null; if (!v || a.type !== 'emploi' || isAE(a)) return;
  const l = empSirets(a.emp), sien = x => x === v || x.slice(0, 9) === v.slice(0, 9);
  if (l.some(sien) || (!l.length && Object.keys(S.emps).some(n => empSame(n, a.emp) && empSirets(n).some(sien)))) { a.siret = v; return; }
  F.sir = {v, old: l[0] || '', mod: false, txt: siretFmt(v), err: ''};
}
// par-dessus les champs du bulletin, sous le document : ils n'apparaissent qu'une fois le SIRET validé
function siretFicheH(F) {
  const R = F.sir; if (!R) return '';
  const nm = esc(F.a.emp || 'cet employeur');
  return '<div class="sirv" role="dialog" aria-label="SIRET à vérifier"><div><h2>SIRET de ' + nm + '</h2>' +
    '<p>' + (R.mod ? 'Recopie les 14 chiffres écrits sur le bulletin.' : R.old ? 'Ce bulletin n\'a pas le même SIRET que les précédents (' + siretFmt(R.old) + '). C\'est bien le même employeur ?' : 'Lu sur ton bulletin. Il servira à classer ta déclaration d\'impôt.') + '</p><input type="hidden" data-f="siret" value="' + R.v + '">' +
    (R.mod ? '<input class="inp" inputmode="numeric" autocomplete="off" maxlength="22" data-f="__siret" aria-label="SIRET, 14 chiffres" value="' + esc(R.txt) + '">' + (R.err ? '<div class="sire" role="alert">' + R.err + '</div>' : '')
      : '<div class="sirn">' + siretFmt(R.v) + '</div>' + (R.old ? '' : '<p style="text-align:center">On ne te le demandera qu\'une fois.</p>')) +
    '<div class="sirb">' + (R.mod ? '<button class="btn" data-a="sirPlus">Plus tard</button><button class="btn p" data-a="sirOk">Valider</button>' : '<button class="btn" data-a="sirMod">Corriger</button><button class="btn p" data-a="sirOk">Oui, c\'est le bon</button>') + '</div></div></div>';
}
function siretApres(L, F) { // la fiche dessous n'est pas atteignable au clavier tant que le SIRET n'est pas validé
  if (F.sir && L.el) L.el.querySelectorAll('.sheet > :not(.sirv)').forEach(x => { x.inert = true; });
}
function siretAct(L, F, n) {
  const R = F.sir; if (!R) return;
  if (n === 'sirMod') { R.mod = true; drawLayer(L); const i = L.el.querySelector('[data-f="__siret"]'); if (i) { i.focus(); i.select(); } return; }
  if (n === 'sirOk') {
    const s = R.mod ? siretNet(R.txt) : R.v; R.err = siretErr(s); if (R.err) return drawLayer(L);
    F.a.siret = s;
  }
  if (document.activeElement && L.el.contains(document.activeElement)) document.activeElement.blur();
  F.sir = null; drawLayer(L);
  if (PV && PV.L === L) { PV.field = null; pvMark(); pvZoomOut(); pvPose(); pvDebut(); }
  if (R.msg) toast(R.msg, 4000);
}
// à l'enregistrement du contrat : l'employeur retient son SIRET
function siretGarde(a) { const s = siretNet(a.siret); if (a.type === 'emploi' && !isAE(a) && s && siretOk(s)) siretAjoute(a.emp, s); }
// ---------- saisie ou correction, depuis « Préparer ma déclaration » ----------
function openSiret(noms, s0, cb) {
  const nm = noms[0], R = {txt: s0 ? siretFmt(s0) : '', err: '', lu: ''};
  const L = {html: () => '<div class="sheet dlg"><div class="box">' + sheet({title: 'SIRET de ' + esc(nm), sub: '14 chiffres, en haut du bulletin de salaire', croix: false, cls: 'sirw',
      body: '<button class="pimp" data-a="sirPdf">' + I.doc + '<span class="sp"><b>Le lire sur un bulletin</b><span>Seul le SIRET est repris, tes contrats ne changent pas</span></span>' + I.right + '</button>' +
        '<input class="inp" inputmode="numeric" autocomplete="off" maxlength="22" data-f="siret" aria-label="SIRET, 14 chiffres" placeholder="123 456 789 00012" value="' + esc(R.txt) + '">' + (R.err ? '<div class="sire" role="alert">' + R.err + '</div>' : R.lu ? '<div class="sub" style="margin-top:6px">' + R.lu + '</div>' : ''),
      foot: '<button class="btn p" data-a="ok">Enregistrer</button><button class="btn" data-a="close">Annuler</button>'}).replace('class="sheet ', 'style="display:flex;flex-direction:column;min-height:0;flex:1" class="') + '</div></div>',
    input: el => { R.txt = el.value; },
    act: n => {
      if (n === 'sirPdf') return pdfChoisir(PDF_ACC, async fs => {
        const f = fs.filter(pdfOk)[0]; if (!f) return toast('Choisis un bulletin de salaire, en PDF ou en capture', 4000);
        const r = await pdfLire(f, 'bulletin', pdfNom(f)); if (!r || !LAYERS.includes(L)) return;
        $('#toast').classList.remove('on');
        const d = (r.docs || [r.doc]).find(x => x && x.siret); R.err = ''; R.lu = '';
        if (!d) R.err = 'SIRET pas trouvé sur ce document : saisis-le.';
        else { R.txt = siretFmt(d.siret); R.lu = d.emp && !noms.some(n => empSame(n, d.emp)) ? '<b style="color:var(--amb-t)">Ce bulletin est au nom de « ' + esc(d.emp) + ' » : vérifie que c\'est le bon employeur.</b>' : 'Lu sur le bulletin : vérifie, puis enregistre.'; }
        drawLayer(L);
      });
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
