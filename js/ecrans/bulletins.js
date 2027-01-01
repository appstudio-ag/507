'use strict'; // 507 · Bulletins de salaire lus dans un PDF ; contenu de la fenêtre Déclarer (declareH) (voir CARTE.md)
// ---------- bulletins de salaire ----------
// Un bulletin à la fois : il ouvre la fiche du contrat qu'il paie (même employeur, mêmes jours), champs du bulletin remplis,
// à vérifier puis enregistrer. Sans contrat à ces dates, une nouvelle fiche déjà remplie. Un bulletin qui paie plusieurs
// contrats va sur le dernier, avec les totaux du bulletin ; à l'enregistrement, les autres passent en « payé avec un autre
// contrat » et chacun garde sa part des heures et du brut (507 h, plafonds par jour).
const bulSpan = c => D(c.au) - D(c.du) + 1;
// jours non datés et moins de jours que la période (ou nombre de jours inconnu avec moins de 8 h par jour) : jours à préciser
const bulFlou = c => !c.days && bulSpan(c) >= 2 && (c.jours == null ? !(c.heures >= 8 * bulSpan(c)) : c.jours < bulSpan(c));
// contrats payés par ce bulletin : même employeur et jours du bulletin ; sinon mêmes dates et même brut sous un autre nom
function bulMatch(c) {
  if (!c.du) return {k: 'nodate', M: []};
  const ds = c.days ? new Set(c.days) : null;
  const near = S.acts.filter(a => a.type === 'emploi' && !isAE(a) && a.start && a.start <= c.au && (a.end || a.start) >= c.du);
  const touche = a => !ds || dayList(a).some(d => ds.has(DS(d)));
  const sir = a => c.siret && empSirets(a.emp).includes(c.siret);
  let M = near.filter(a => (empSame(a.emp, c.emp) || sir(a)) && touche(a)), k = 'ok';
  if (M.some(sir)) M = M.filter(a => sir(a) || !empSirets(a.emp).length); // V24.59 deux filiales aux mêmes jours : celle qui a ce SIRET
  if (!M.length) {
    M = near.filter(a => touche(a) && c.brut != null && Math.abs(brutOf(a) - c.brut) <= 1 && a.start >= c.du && (a.end || a.start) <= c.au);
    if (M.length === 1) k = 'maybe';
    else { M = near.filter(a => a.start === c.du && (a.end || a.start) === c.au); if (M.length !== 1) return {k: 'new', M: []}; k = 'dates'; } // employeur écrit autrement : un seul contrat aux mêmes dates
  }
  // V22.41 bulletin sans jours (tout le mois) et plusieurs contrats de l'employeur : si un seul a exactement ce brut, c'est le sien
  if (!ds && M.length > 1 && c.brut != null && Math.abs(M.reduce((t, a) => t + brutOf(a), 0) - c.brut) > 1) { const x = M.filter(a => Math.abs(brutOf(a) - c.brut) <= .02); if (x.length === 1) M = x; }
  M.sort((x, y) => x.start < y.start ? -1 : x.start > y.start ? 1 : 0);
  return {k, M, car: M[M.length - 1]}; // le dernier contrat porte le bulletin
}
// part de chaque contrat payé par le bulletin : heures datées du bulletin, sinon heures des contrats
function bulParts(M, c) {
  const w = M.map(a => c.hJour ? dayList(a).reduce((t, d) => t + (c.hJour[DS(d)] || 0), 0) : heuresEst(a) + 12 * num(a.cachets)), W = w.reduce((t, x) => t + x, 0);
  const part = (tot, i, deja) => i === M.length - 1 ? r2(tot - deja) : r2(tot * (W ? w[i] / W : 1 / M.length));
  let ah = 0, ab = 0;
  return M.map((a, i) => {
    const h = c.heures != null ? part(c.heures, i, ah) : null, b = c.brut != null ? part(c.brut, i, ab) : null;
    ah += h || 0; ab += b || 0; return {h, b};
  });
}
// champs de la fiche de paie remplis par le bulletin ; ce qui n'y est pas garde la valeur déjà saisie
const BUL_F = [['heuresb', 'heures', 'heures'], ['brutb', 'brut', 'brut'], ['netai', 'netai', 'net avant impôt'], ['netimp', 'netimp', 'net imposable'], ['netpaye', 'netpaye', 'net payé'], ['reglement', 'paiement', 'date de règlement']];
// un PDF peut contenir plusieurs bulletins : ils s'ouvrent l'un après l'autre, la fiche du suivant quand celle-ci est
// enregistrée ou fermée. Depuis la fiche d'un contrat : seulement le bulletin de ce contrat.
function bulLire(Q, ctx) {
  Q.forEach((c, i) => { c.suite = Q[i + 1] || null; });
  if (Q.length > 1 && ctx.F && (!ctx.F.isNew || (ctx.bul && ctx.F.a.start))) {
    const a = ctx.F.a, va = c => !c.du || (a.start <= c.au && (a.end || a.start) >= c.du && (!c.days || dayList(a).some(d => c.days.includes(DS(d)))));
    const c = Q.find(c => c.du && va(c)) || Q.find(va);
    if (!c) { toast('Aucun des ' + Q.length + ' bulletins de ce PDF ne paie ce contrat. Importe-le depuis « + ».', 6000); return; }
    return bulOpen(Object.assign(c, {suite: null, seul: true}), ctx);
  }
  bulOpen(Q[0], ctx);
}
function bulOpen(c, ctx) {
  const F0 = ctx.F && !ctx.F.isNew ? ctx.F : null;
  if (ctx.bul && ctx.F && ctx.F.isNew && (ctx.F.a.emp || ctx.F.sel.length)) return bulNeuf(c, ctx.L, ctx.F);
  if (F0) { // « Lire le bulletin PDF » dans la fiche d'un contrat
    const a = F0.a, ds = c.days ? new Set(c.days) : null;
    if (c.du && !(a.start <= c.au && (a.end || a.start) >= c.du && (!ds || dayList(a).some(d => ds.has(DS(d)))))) {
      toast('Ce bulletin paie ' + (c.du === c.au ? 'le ' + fD(c.du) : 'du ' + fD(c.du) + ' au ' + fD(c.au)) + ' : ce n\'est pas ce contrat. Importe-le depuis « + ».', 6000); return;
    }
    const m = bulMatch({...c, emp: a.emp}), M = m.k === 'ok' ? m.M : [], der = M[M.length - 1];
    if (der && der.id !== a.id) { // le bulletin va sur le dernier contrat qu'il paie
      const o = S.acts.find(x => x.id === a.id);
      if (!o || JSON.stringify(compactAct(o)) !== JSON.stringify(compactAct(a))) { toast('Ce bulletin va sur le dernier contrat qu\'il paie (' + fDM(der.start) + ') : enregistre d\'abord cette fiche, puis relis le bulletin', 6000); return; }
      closeLayer(ctx.L); const L = openFiche(der); return bulFill(L, L.F, c, M.filter(x => x.id !== der.id), 'ok');
    }
    return bulFill(ctx.L, F0, c, M.filter(x => x.id !== a.id), 'ok');
  }
  if (ctx.L && ctx.F && ctx.F.isNew && !ctx.F.a.emp && !ctx.F.sel.length) closeLayer(ctx.L); // fiche vide ouverte par « + » : remplacée par celle du bulletin
  let m = c.forc || bulMatch(c);
  if (!c.forc && m.k !== 'ok') { // V24.72 pas certain : ce bulletin est peut-être déjà lu sous un autre nom, sinon l'utilisateur choisit (import-unique.js)
    const x = bulDeja(c), P = x ? [] : bulProches(c);
    if (x) m = {k: 'deja', M: [x], car: x}; else if (P.length) return bulChoix(c, P); else m = {k: m.k === 'nodate' ? m.k : 'new', M: []};
  }
  if (m.car && !c.vu && m.car.docs && m.car.docs.bulletin) { // V22.6 ce contrat a déjà son bulletin : prévenir et demander
    const nx = () => { if (c.suite) setTimeout(() => bulOpen(c.suite, {}), 450); };
    return pdfDup({titre: 'Bulletin de salaire', quoi: 'Le contrat ' + (m.car.emp ? 'chez ' + esc(m.car.emp) + ' ' : '') + (c.du ? (c.du === c.au ? 'du ' + fD(c.du) : 'du ' + fD(c.du) + ' au ' + fD(c.au)) : '') + ' a déjà son bulletin.',
      rows: BUL_F.filter(([f, x]) => f === 'reglement' ? !!c.paiement : c[x] != null).map(([f, x, l]) => [l[0].toUpperCase() + l.slice(1), f === 'reglement' ? (m.car.reglement ? fD(m.car.reglement) : '') : dupV(m.car[f]), f === 'reglement' ? fD(c.paiement) : dupV(c[x])]),
      copie: docVeut('bul') && PDF_LAST && PDF_LAST.h && m.car.dbul !== PDF_LAST.h ? () => { m.car.dbul = docGarde('bul', PDF_LAST, {d: m.car.start, emp: m.car.emp}); changed(); nx(); } : null,
      ign: () => { toast('Bulletin ignoré : rien n\'a changé'); nx(); }, repl: () => bulOpen(Object.assign(c, {vu: true}), {}), deux: m.k === 'deja' ? () => bulOpen(Object.assign(c, {pasDeja: true}), {}) : null});
  }
  if (m.car) { const L = openFiche(m.car); return bulFill(L, L.F, c, m.M.filter(x => x !== m.car), m.k); }
  // pas de contrat à ces dates : nouvelle fiche
  const a = blankAct('emploi'); a.emp = siretEmp(c.siret, c.emp && empKnown(c.emp)) || (c.emp ? empKnown(c.emp) || c.emp : ''); // V24.59 le SIRET d'abord : deux filiales ont souvent presque le même nom
  a.cat = lastCatOf(a.emp) || (S.p.impCat === 'artiste' ? 'artiste' : 'technicien');
  const flou = bulDates(a, c);
  // V22.4 le brut estimé reste celui du simulateur (ou saisi) : le bulletin ne remplit que le brut du bulletin (brutb, dans bulFill)
  const L = openFiche(a, {isNew: true});
  if (flou) Object.assign(L.F, {flou: true, sel: [D(a.start), D(a.end)], calOpen: true});
  bulFill(L, L.F, c, [], m.k);
}
// dates d'une nouvelle fiche prises sur le bulletin ; renvoie vrai si les jours travaillés restent à préciser
function bulDates(a, c) {
  if (!c.du) return false;
  a.start = c.du; a.end = c.au; a.per = ymOf(c.du);
  if (c.days && c.days.length) { const ds = c.days.slice().sort(); Object.assign(a, {start: ds[0], end: ds[ds.length - 1], per: ymOf(ds[0]), days: ds.map(d => ({date: d}))}); a.jours = String(ds.length); return false; }
  const flou = bulFlou(c); a.jours = String(c.jours != null ? Math.min(c.jours, actDur(a)) : actDur(a));
  if (flou) impJours(a, true, c.heures);
  return flou;
}
// V23.49 « Lire le bulletin PDF » dans un contrat pas encore enregistré : le bulletin remplit cette fiche, la saisie déjà faite est gardée
function bulNeuf(c, L, F) {
  const a = F.a, ds = c.days ? new Set(c.days) : null, emp = a.emp || siretEmp(c.siret, c.emp && empKnown(c.emp)) || (c.emp ? empKnown(c.emp) || c.emp : '');
  if (c.du && a.start && !(a.start <= c.au && (a.end || a.start) >= c.du && (!ds || dayList(a).some(d => ds.has(DS(d)))))) {
    toast('Ce bulletin paie ' + (c.du === c.au ? 'le ' + fD(c.du) : 'du ' + fD(c.du) + ' au ' + fD(c.au)) + ' : ce ne sont pas les jours de ce contrat.', 6000); return;
  }
  const m = bulMatch({...c, emp}), M = m.k === 'ok' ? m.M : [], j = new Set(a.start ? dayList(a) : c.du ? (c.days || []).map(D) : []);
  // contrat déjà enregistré aux mêmes jours : rien à créer en double
  const deja = M.find(x => a.start || c.days ? dayList(x).some(d => j.has(d)) : true);
  if (deja) { toast('Tu as déjà un contrat chez ' + deja.emp + ' à ces dates (' + fDM(deja.start) + ') : ouvre-le pour y lire ce bulletin.', 6000); return; }
  if (a.start && M.some(x => x.start > a.start)) { toast('Ce bulletin va sur le dernier contrat qu\'il paie (' + fDM(M[M.length - 1].start) + ') : enregistre d\'abord cette fiche, puis relis le bulletin', 6000); return; }
  a.emp = emp;
  if (!a.start && c.du) { const flou = bulDates(a, c); Object.assign(F, flou ? {flou, sel: [D(a.start), D(a.end)], calOpen: true} : {sel: dayList(a), calOpen: false}); F.calYm = ymOf(a.start); }
  syncAuto(a);
  bulFill(L, F, c, M, 'ok');
}
function bulFill(L, F, c, autres, k) {
  if (PDF_LAST) { L.pdf = F.doc = PDF_LAST; setTimeout(pvSync, 0); } // V21 visionneuse du bulletin lu ; V24.86 copié à l'enregistrement (docFiche)
  const a = F.a, avant = {...a};
  const M = [a, ...autres].sort((x, y) => x.start < y.start ? -1 : x.start > y.start ? 1 : 0), P = bulParts(M, c);
  if (c.heures != null) a.heuresb = sNum(c.heures); // totaux du bulletin
  if (c.brut != null) a.brutb = sNum(c.brut);
  if (c.netai != null) a.netai = sNum(c.netai);
  if (c.netimp != null) a.netimp = sNum(c.netimp);
  if (c.netpaye != null) a.netpaye = sNum(c.netpaye);
  if (bulAvantPas(a)) { const n = has(a.netai) ? a.netai : a.netpaye; a.netai = a.netpaye = n; c.netai = c.netpaye = c.netai != null ? c.netai : c.netpaye; } // V22.22 (#11) un seul net à payer avant 2019
  if (c.paiement) { a.reglement = c.paiement; a.regAuto = false; }
  if (c.hsex != null) a.hsex = c.hsex > 0 ? sNum(c.hsex) : '';
  // V22.31 heures sup. défiscalisées ET dépassement sur le bulletin : ce sont les mêmes heures, le champ Dépassement reste vide (montant gardé pour le message ;
  // V24.22 seulement s'il est écrit « dépassement » : un bulletin qui dit « heures supplémentaires » n'a rien à expliquer)
  if (c.depass != null) { const hs = num(a.hsex) > 0; a.depass = c.depass > 0 && !hs ? sNum(c.depass) : ''; a.depassBul = c.depMot > 0 && hs ? sNum(c.depMot) : ''; }
  a.nbul = '1'; a.bulde = ''; a.docs = {...a.docs, bulletin: true};
  // jours datés sur le bulletin : ils remplacent des jours à préciser
  if (!autres.length && c.days && !F.isNew && joursFlous(a)) { const ds = c.days.slice().sort(); Object.assign(a, {start: ds[0], end: ds[ds.length - 1], jours: String(ds.length), days: ds.map(d => ({date: d}))}); F.flou = false; F.sel = dayList(a); F.calOpen = false; }
  const ok = new Set(BUL_F.filter(([f, x]) => f === 'reglement' ? !!c.paiement : c[x] != null).map(([f]) => f));
  if (has(a.hsex)) ok.add('hsex'); if (has(a.depass)) ok.add('depass');
  const avP = bulAvantPas(a), mq = BUL_F.filter(([f]) => !ok.has(f) && !has(a[f]) && !(avP && f === 'netpaye')).map(([f, , l]) => [f, avP && f === 'netai' ? 'net à payer' : l]);
  if (!a.emp) mq.unshift(['emp', 'employeur']);
  const repl = !F.isNew && BUL_F.concat([['hsex'], ['depass']]).some(([f]) => has(avant[f]) && (f === 'reglement' ? avant[f] !== a[f] : Math.abs(num(avant[f]) - num(a[f])) > .005));
  const fl = c.ocr && PDF_LAST ? [].concat(PDF_LAST.file) : null; // V22.27 captures lues : on peut y ajouter une page
  F.bul = {ok, mq, k, emp: c.emp, paye: c.paiement || '', autres: autres.slice(), repl, nodate: !c.du, fic: c.fichier || '', n: c.n || 1, sur: c.sur || 1, files: fl, partiel: c.autrePage || null, doute: c.doute || [], sansDate: !!c.sansDate, lien: c.lien || null, dec: k === 'choix' && c.du && a.start && bulEcart(a, c) > 0 ? [c.du, c.au] : null};
  if (c.suite) L.onClose = () => setTimeout(() => bulOpen(c.suite, {}), 450); // bulletin suivant du même PDF
  // les autres contrats du bulletin ne changent qu'à l'enregistrement de cette fiche (bulRepartir)
  if (autres.length) F.grp = {ids: autres.map(x => x.id), w: Object.fromEntries(M.map((x, i) => [x.id, {h: P[i].h || 0, b: P[i].b || 0}]))};
  else if (k === 'ok' && c.du) F.grp = null; // V25.6 ses jours disent qu'il ne paie que ce contrat
  F.open = {...F.open, bul: true}; cachBul(F);
  siretLu(F, c.siret, c.emp); // V24.58
  drawLayer(L);
  const dit = x => F.sir ? F.sir.msg = x : toast(x, 4000); // SIRET à valider d'abord : le message attend
  dit(!(c.sur > 1) ? 'Bulletin lu : vérifie la fiche de paie, puis enregistre' : c.seul ? 'Ce PDF contient ' + c.sur + ' bulletins : celui de ce contrat est lu. Vérifie, puis enregistre' :
    'Bulletin ' + c.n + ' sur ' + c.sur + ' : vérifie la fiche de paie, puis enregistre' + (c.suite ? '. Le suivant s\'ouvre ensuite' : ''));
  bulInvite(L, F);
  const t = L.el && L.el.querySelector('.bulnote'); if (t && (pvWide() || !L.pdf)) t.scrollIntoView({block: 'start', behavior: RM() ? 'auto' : 'smooth'});
}
// V24.33 il manque une page (pageManque, pdf/formats/bulletin.js)
const pageTitre = p => { const n = p.page === 1 ? 'la première page' : p.page === 2 ? 'la deuxième page' : 'la page ' + p.page; return 'Il manque ' + (p.sure ? '' : 'sûrement ') + n + ' de ce bulletin'; };
const bulVide = F => F.bul.mq.filter(([f]) => !has(F.a[f]) && !(f === 'reglement' && F.bul.sansDate)).map(x => x[1]); // champs que le bulletin n'a pas remplis
// invitation à ajouter la page qui manque : seulement pour des captures, et s'il reste quelque chose à y lire
function bulInvite(L, F) {
  const B = F.bul, p = B && B.partiel; if (!p || !B.files || B.sur > 1 || !bulVide(F).length) return;
  const montre = n => {
    const v = bulVide(F); if (F.bul !== B || !LAYERS.includes(L) || !v.length) return;
    if (LAYERS[LAYERS.length - 1] !== L || F.sir) { if (n) setTimeout(montre, 500, n - 1); return; } // V24.34 une autre fenêtre est ouverte : l'invitation attend qu'elle se ferme
    $('#toast').classList.remove('on');
    const D = {html: () => '<div class="sheet dlg"><div class="box">' + sheet({title: pageTitre(p).replace(' de ce bulletin', ''), sub: esc(B.fic),
      body: '<div style="margin:0 0 8px">' + (p.sur ? 'Ce bulletin a ' + p.sur + ' pages' + (B.files.length > 1 ? '' : ', et tu n\'en as importé qu\'une') + '.' : p.sure ? 'Ce bulletin indique qu\'il continue sur une autre page.' : 'Une partie du bulletin n\'est pas sur ta capture.') + '</div>' +
        '<div class="sub" style="margin:0 0 14px">Pas encore trouvé : <b>' + v.join(', ') + '</b>.</div>' +
        '<button class="btn p w" data-a="pgOui">' + I.plus + 'Ajouter ' + (p.page === 1 ? 'la première page' : 'la page ' + p.page) + '</button><button class="btn w s" style="margin-top:8px" data-a="pgNon">Continuer sans</button>'}).replace('class="sheet ', 'style="display:flex;flex-direction:column;min-height:0;flex:1" class="') + '</div></div>',
      act: n => { if (n !== 'pgOui' && n !== 'pgNon') return; closeLayer(D); if (n === 'pgOui') pdfPick({L, F, page: true}); }};
    openLayer(D);
  };
  setTimeout(montre, 500, 240); // l'écran de chargement s'efface d'abord
}
// encadré en tête de la fiche de paie, après lecture d'un bulletin
function bulNote(F) {
  const B = F.bul; if (!B) return '';
  const per = x => joursFlous(x) ? 'du ' + fDM(x.start) + ' au ' + fDM(x.end) : datesPhrase(dayList(x), ymOf(x.start), false, true);
  const l = ['<b>Rempli avec le bulletin.</b> Vérifie, puis enregistre.'];
  if (B.emp && F.a.emp && empKey(B.emp) !== empKey(F.a.emp)) l.push('« ' + esc(B.emp) + ' » sur le bulletin.');
  if (B.dec) l.push('<span class="am">Dates du bulletin : ' + (B.dec[0] === B.dec[1] ? 'le ' + fD(B.dec[0]) : 'du ' + fD(B.dec[0]) + ' au ' + fD(B.dec[1])) + '. Corrige celles du contrat si elles sont fausses.</span>'); // V24.72
  if (B.autres.length) l.push('Ce bulletin paie aussi ' + (B.autres.length > 1 ? 'les contrats ' : 'le contrat ') + B.autres.map(per).join(', ') + ' : les montants sont les totaux du bulletin. À l\'enregistrement, ' + (B.autres.length > 1 ? 'ils passeront' : 'il passera') + ' en « payé avec un autre contrat ».');
  if (B.repl) l.push('Les montants déjà saisis sont remplacés : touche Annuler pour les garder.');
  if (F.doc && F.doc.h && docVeut('bul')) l.push('Une copie ira dans ton Google Drive.'); // V24.86
  if (B.lien) l.push('<span class="am">Ces captures ne vont pas ensemble : importe les pages d\'un seul bulletin.</span>'); // V24.35
  if (B.nodate) l.push('<span class="am">Dates non trouvées sur le bulletin : choisis les jours dans le calendrier.</span>');
  const mq = bulVide(F); // ce qui reste vide
  if (mq.length) l.push('<span class="am">Pas trouvé sur le bulletin : ' + mq.join(', ') + '. À saisir ' + (mq[0] === 'employeur' ? 'dans la fiche' : 'ci-dessous') + ', ou plus tard.</span>');
  if (B.sansDate && (!has(F.a.reglement) || F.a.regAuto)) l.push('<span class="am">La case « Date de paiement » est vide sur ce bulletin : saisis la date toi-même ci-dessous.</span>'); // V24.30
  const dt = (B.doute || []).filter(l => !mq.includes(l)); // V22.41 montants lus différemment à deux endroits du bulletin, ou retrouvés par calcul
  if (dt.length) l.push('<span class="am">Lecture incertaine : compare avec le bulletin ' + dt.join(', ') + '.</span>');
  // V22.27 bulletin sur plusieurs pages, lu sur des captures : ajouter la page suivante (même bulletin)
  if (B.files) { if (B.partiel) l.push('<span class="am">' + pageTitre(B.partiel) + (mq.length ? ' : ajoute-la pour tout lire.' : ', mais les montants sont déjà tous lus.') + '</span>'); l.push('<button class="btn s" style="margin-top:4px" data-a="bulPage">' + I.plus + 'Ajouter une page à ce bulletin</button>'); }
  return '<div class="bulnote">' + ficH(B.fic && B.fic + (B.sur > 1 ? ' · bulletin ' + B.n + ' sur ' + B.sur : '')) + l.map(x => '<div>' + x + '</div>').join('') + '</div>';
}
// un bulletin pour plusieurs contrats : un seul contrat le porte (ses nets), les autres sont « payés avec un autre contrat » et gardent leur part des heures et du brut.
// V25.6 bulde dit quel contrat porte le bulletin : deux bulletins du même employeur le même mois ne se mélangent plus. Sans bulde (avant la V25.6) : même employeur, même mois
const bulPart = a => has(a.heuresb) || has(a.brutb), parStart = (x, y) => x.start < y.start ? -1 : x.start > y.start ? 1 : 0;
const bulCand = a => S.acts.filter(b => b.per === a.per && b.id !== a.id && b.type === 'emploi' && !isAE(b) && b.start && !isPaidElsewhere(b) && empSame(b.emp, a.emp)).sort(parStart);
function bulPorteur(a) {
  if (!isPaidElsewhere(a)) return null;
  if (a.bulde) { const l = S.acts.find(b => b.id === a.bulde); if (!l) return null; if (!isPaidElsewhere(l)) return l; }
  const C = bulCand(a); if (C.length < 2) return C[0] || null;
  if (bulPart(a)) { const B = C.filter(bulPart); return B.find(b => b.start >= a.start) || B[B.length - 1] || null; } // part donnée par un import d'avant la V25.6 : le bulletin est sur le dernier des contrats qu'il paie
  const E = C.filter(b => { const t = bulTotal(b); return bulEntier(t.L, [a], t); }); return E.length === 1 ? E[0] : null; // plusieurs bulletins ce mois-là : la fiche demande lequel (bulde)
}
const bulAvecLui = (a, f) => S.acts.filter(b => isPaidElsewhere(b) && b.id !== a.id && b.type === 'emploi' && !isAE(b) && f(b) && (b.bulde === a.id || (b.per === a.per && empSame(b.emp, a.emp))) && (bulPorteur(b) || {}).id === a.id);
const bulServis = a => bulAvecLui(a, bulPart), bulAttente = a => bulAvecLui(a, b => !bulPart(b)); // payés sur ce bulletin : ont leur part, ou pas encore
// contrats dont cette fiche montre et répartit les totaux ; une part manque encore alors que le bulletin est saisi : voir bulEntier
const bulGroupe = a => a.type !== 'emploi' || isAE(a) || isPaidElsewhere(a) || !a.per ? [] : bulPart(a) ? bulServis(a) : [...bulServis(a), ...bulAttente(a)].sort(parStart);
const bulEst = (L, k) => L.reduce((t, x) => t + (k === 'heuresb' ? heuresEst(x) + 12 * num(x.cachets) : num(x.brut)), 0);
// totaux du bulletin porté par p, d'après les parts enregistrées
function bulTotal(p) { const L = [p, ...bulServis(p)], s = k => L.some(x => has(x[k])) ? sNum(r2(L.reduce((t, x) => t + num(x[k]), 0))) : ''; return {L, heuresb: s('heuresb'), brutb: s('brutb')}; }
// les montants V saisis pour les contrats L comptent-ils aussi les contrats N ? Oui s'ils sont plus près des estimations avec N que sans N (un ancien import n'a que le brut de chaque contrat)
function bulEntier(L, N, V) { for (const k of ['heuresb', 'brutb']) { const n = bulEst(N, k); if (has(V[k]) && n > 0) return num(V[k]) > bulEst(L, k) + n / 2; } return false; }
// fiche d'un contrat qui porte un bulletin : M, les contrats payés avec lui ; tot : les montants de la fiche sont les totaux du bulletin, à répartir
function bulAvec(F) {
  const G = F.grp ? F.grp.ids.map(id => S.acts.find(x => x.id === id)).filter(Boolean) : [], N = F.isNew || F.a.type !== 'emploi' || isAE(F.a) || isPaidElsewhere(F.a) ? [] : bulAttente(F.a).filter(x => !G.includes(x));
  const ent = N.length > 0 && bulEntier([F.a, ...G], N, F.a); return {M: [...G, ...N].sort(parStart), N, ent, tot: ent || (G.length > 0 && !N.length)};
}
// « le contrat du 5 oct. », « les contrats du 7 oct., du 12 au 14 oct. »
const bulJours = a => datesPhrase(dayList(a), ymOf(a.start), false, true).replace(/^les /, 'des ').replace(/^le /, 'du ').replace(' et le ', ' et du ');
const bulQui = M => (M.length > 1 ? 'les contrats ' : 'le contrat ') + M.map(bulJours).join(', ');
// bloc « Fiche de paie » d'un contrat payé avec un autre : quel contrat porte le bulletin, et ce que 507 compte ici
function bulAutreH(a) {
  const C = bulCand(a), p = bulPorteur(a), part = [has(a.heuresb) ? fH(num(a.heuresb)) + ' h' : '', has(a.brutb) ? fE(num(a.brutb), 2) + ' brut' : ''].filter(Boolean).join(' · '); let t;
  if (!p) t = C.length > 1 ? 'Plusieurs contrats de cet employeur ont leur bulletin ce mois-là : choisis celui dont le bulletin paie aussi ce contrat.' : 'La paie de cet emploi est gérée dans un autre bulletin.';
  else if (part) t = 'La paie de cet emploi est gérée dans un autre bulletin, saisi sur le contrat ' + bulJours(p) + ' (part de ce contrat : ' + part + ').';
  else { const v = bulTotal(p);
    t = 'La paie de cet emploi est gérée dans le bulletin du contrat ' + bulJours(p).replace(/\.$/, '') + (!bulPart(p) ? (bulSaisi(p) ? '. Saisis-y aussi les heures et le brut' : ', pas encore saisi. Remplis-le avec les totaux') + ' du bulletin : 507 donnera à chaque contrat sa part.'
      : bulEntier(v.L, [a], v) ? '. Quand tu enregistres, 507 partage ses heures et son brut entre les contrats.' : '. Les montants saisis sur ce bulletin sont ceux de cet autre contrat seul : celui-ci garde ses heures et son brut.'); }
  return (C.length > 1 ? '<div class="fld" style="margin-top:12px"><label for="f-bd">Contrat qui porte le bulletin</label><select id="f-bd" class="inp" data-f="bulde"><option value="">À choisir</option>' + C.map(x => '<option value="' + esc(x.id) + '"' + (p && p.id === x.id ? ' selected' : '') + '>Contrat ' + esc(bulJours(x)) + '</option>').join('') + '</select></div>' : '')
    + '<div class="sub" style="margin-top:' + (C.length > 1 ? '4' : '10') + 'px">' + t + '</div>';
}
// enregistrement de ce contrat : les contrats mis à la main en « payé avec un autre contrat » entrent dans le partage
function bulAjoute(F) { const v = bulAvec(F); if (v.ent) F.grp = {ids: v.M.map(x => x.id), w: {}}; }
// contrat z enregistré en « payé avec un autre contrat » : il prend sa part du bulletin déjà saisi sur l'autre ; av : ce qui était enregistré avant (il a pu changer de bulletin)
function bulRejoint(z, av) {
  const p = bulPorteur(z), q = av && av.bulde && av.bulde !== (p || {}).id && bulPart(z) ? S.acts.find(x => x.id === av.bulde) : null;
  if (q && p) for (const k of ['heuresb', 'brutb']) { if (has(z[k])) q[k] = sNum(r2(num(q[k]) + num(z[k]))); z[k] = ''; } // l'ancien bulletin ne le paie pas : sa part y retourne
  z.bulde = p ? p.id : ''; if (!p || bulPart(z)) return;
  bulDonne(p, [z]);
}
// donne leur part aux contrats N, payés sur le bulletin de p, si ses montants les comptent
function bulDonne(p, N) { const t = bulTotal(p); if (!bulEntier(t.L, N, t)) return; p.heuresb = t.heuresb; p.brutb = t.brutb; bulRepartir(p, {ids: [...t.L.slice(1), ...N].map(x => x.id), w: {}}); }
// données d'avant la V25.6 (une seule fois, adopt)
function bulPartage() {
  const P = new Map(); for (const z of S.acts) if (z.type === 'emploi' && !isAE(z) && isPaidElsewhere(z) && !bulPart(z)) { const p = bulPorteur(z); if (p && bulPart(p)) P.set(p, [...(P.get(p) || []), z]); }
  for (const [p, N] of P) bulDonne(p, N);
}
// fiche du contrat qui porte le bulletin : heures et brut du bulletin (totaux) répartis entre les contrats qu'il paie
function bulRepartir(a, G) {
  const M = G.ids.map(id => S.acts.find(x => x.id === id)).filter(Boolean);
  if (isPaidElsewhere(a)) { const w = G.w[a.id] || {}; a.heuresb = w.h ? sNum(w.h) : ''; a.brutb = w.b ? sNum(w.b) : ''; return; } // ne porte plus le bulletin : reprend sa part
  const all = [...M, a].sort((x, y) => x.start < y.start ? -1 : x.start > y.start ? 1 : 0);
  for (const [f, k] of [['heuresb', 'h'], ['brutb', 'b']]) {
    if (!has(a[f])) { for (const x of M) x[f] = ''; continue; }
    const T = num(a[f]); let W = all.map(x => (G.w[x.id] || {})[k] || 0), S0 = W.reduce((t, x) => t + x, 0);
    if (!(S0 > 0)) { W = f === 'brutb' && all.every(x => num(x.brut) > 0) ? all.map(x => num(x.brut)) : all.map(x => bulEst([x], 'heuresb') || 1); S0 = W.reduce((t, x) => t + x, 0); } // pas encore de part : d'après les estimations
    let deja = 0;
    all.forEach((x, i) => { const v = i === all.length - 1 ? r2(T - deja) : r2(T * W[i] / S0); deja += v; x[f] = sNum(v); });
  }
  a.bulde = ''; for (const x of M) { x.nbul = '0'; x.bulde = a.id; x.docs = {...x.docs, bulletin: true}; for (const f of ['netai', 'netimp', 'netpaye', 'hsex', 'depass', 'depassBul']) x[f] = ''; }
}
const bulCls = (F, f) => !F.bul ? '' : F.bul.ok.has(f) ? ' bul1' : !has(F.a[f]) && F.bul.mq.some(x => x[0] === f) ? ' bul0' : '';
const aeActsOf = ym => S.acts.filter(a => isAE(a) && a.start && num(a.brut) > 0 && aeYm(a) === ym);
// V24.5 contrat à cheval sur plusieurs mois : France Travail demande, chaque mois, les heures et les cachets faits ce mois-là, et le brut au prorata des jours du calendrier
// {a, s, e : ses jours dans le mois, h, c, b : heures, cachets et brut du mois, part : contrat coupé}. Les parts d'un contrat retombent juste sur son total.
function declPart(a, ym) {
  const T = monthShares(a), i = T.findIndex(x => x.ym === ym), h = heuresOf(a), c = num(a.cachets), b = brutOf(a);
  if (T.length < 2 || i < 0) return {a, s: a.start, e: a.end || a.start, h, c, b, part: false};
  const cum = (k, n) => T.slice(0, n).reduce((t, x) => t + x[k], 0), seul = (v, k, arr) => { const f = n => n === T.length ? v : arr(v * cum(k, n)); return r2(f(i + 1) - f(i)); };
  return {a, s: DS(T[i].lo), e: DS(T[i].hi), h: seul(h, 'h', r2), c: seul(c, 'h', Number.isInteger(c) ? Math.round : r2), b: seul(b, 'f', r2), part: true};
}
const declIn = (a, ym) => { const m = ymOf(a.start), n = ymOf(a.end || a.start); return m === n ? (a.per || m) === ym : m <= ym && ym <= n; }; // mois de rattachement choisi : seulement pour un contrat d'un seul mois
function declActs(ym) { return S.acts.filter(a => a.type === 'emploi' && !isAE(a) && a.start && declIn(a, ym)).sort((a, b) => a.start < b.start ? -1 : a.start > b.start ? 1 : 0); }
function toggleChk(ym, key) {
  const acts = declActs(ym);
  const set = new Set(S.actuChk[ym] || []);
  if (key.startsWith('e:')) {
    const emp = key.slice(2), on = !set.has(key);
    for (const a of acts) if ((a.emp||'').trim() === emp) { if (on) set.add('a:' + a.id); else set.delete('a:' + a.id); }
    if (on) set.add(key); else set.delete(key);
  } else {
    if (set.has(key)) set.delete(key); else set.add(key);
    const a = acts.find(x => 'a:' + x.id === key);
    if (a) { const emp = (a.emp||'').trim(); const all = acts.filter(x => (x.emp||'').trim() === emp).every(x => set.has('a:' + x.id)); if (all) set.add('e:' + emp); else set.delete('e:' + emp); }
  }
  S.actuChk[ym] = [...set];
}
function declareH(ym, flash) {
  const acts = declActs(ym), set = new Set(S.actuChk[ym] || []);
  const others = S.acts.filter(a => a.type !== 'emploi' && a.start && (isArret(a) || a.type === 'suspension' ? D(a.start) <= ymLast(ym) && D(a.end || a.start) >= ymFirst(ym) : (a.per || ymOf(a.start)) === ym)); // V22.45 un arrêt apparaît chaque mois où il a au moins un jour
  const nDone = acts.filter(a => set.has('a:' + a.id)).length;
  // valeur à copier : affichage court, copie complète
  const cv = (id, v, txt) => '<button class="cv' + (flash === id ? ' fl' : '') + '" data-a="cp" data-id="' + esc(id) + '" data-v="' + esc(v) + '">' + esc(txt || v) + '</button>', pt = '<span class="dot">·</span>';
  // V25.6 « 1 cachet (12 h) » pour le contrat et pour l'employeur, avec les heures s'il y en a en plus : chaque nombre se copie ; x : heures des cachets
  const qte = (id, h, c, x) => (h || !c ? cv(id + 'h', copyNum(h), copyNum(h) + ' h') : '') + (c ? (h ? pt : '') + cv(id + 'c', copyNum(c), copyNum(c) + ' cachet' + (c >= 2 ? 's' : '')) + (x ? cv(id + 'x', copyNum(x), '(' + copyNum(x) + ' h)') : '') : '');
  const rnd = (on, k, lbl) => '<button class="rd' + (on ? ' on' : '') + '" data-a="chk" data-k="' + esc(k) + '" aria-label="' + lbl + '">' + (on ? '<svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>' : '') + '</button>';
  let b = '<div class="row" style="margin:0 2px 6px;flex-wrap:wrap;gap:2px 10px"><b class="sp" style="font-size:14px;white-space:nowrap">' + plural(nDone, 'contrat saisi', 'contrats saisis') + ' sur ' + acts.length + '</b><span class="sub">touche une valeur pour la copier</span></div><div class="prog" style="height:6px;margin-bottom:14px"><b style="width:' + (acts.length ? nDone / acts.length * 100 : 0) + '%;background:var(--ok)"></b></div>';
  if (!acts.length) b += '<div class="card sub">Aucun emploi rattaché à ' + monthName(ym) + '.</div>';
  let TH = 0, TB = 0; const E = {};
  if (acts.length) {
    b += '<div class="card dl">';
    for (const a of acts) {
      const {h, c, b: br, s, e: en, part} = declPart(a, ym), on = set.has('a:' + a.id), emp = (a.emp||'').trim(), hx = CAT_ZERO.includes(a.cat) ? 0 : 12 * c;
      TH += h + hx; TB += br;
      const e = E[emp] || (E[emp] = {n:0, h:0, c:0, x:0, b:0}); e.n++; e.h += h; e.c += c; e.x += hx; e.b += br;
      b += '<div class="dr' + (on ? ' done' : '') + '"><div class="sp" style="min-width:0"><div class="de">' + (emp ? cv(a.id + 'e', emp) : '—') + '</div><div class="dv">' + cv(a.id + 's', fD(s), fDM(s)) + (en !== s ? '<span class="mut">→</span>' + cv(a.id + 'f', fD(en), fDM(en)) : '') + pt + qte(a.id, h, c, hx) + pt + cv(a.id + 'b', copyMoney(br), fN(br, 2) + ' €') + '</div>' + (part ? '<div class="sub" style="margin-top:2px">Part ' + (/^[ao]/.test(monthName(ym)) ? 'd\'' : 'de ') + monthName(ym) + ', contrat du ' + fDM(a.start) + ' au ' + fDM(a.end) + '</div>' : '') + '</div>' + rnd(on, 'a:' + a.id, 'Saisi dans France Travail') + '</div>';
    }
    b += '<div class="dr tot"><div class="sp"><div class="de">Total ' + monthName(ym) + '</div><div class="dv">' + cv('Th', copyNum(TH), copyNum(TH) + ' h') + '<span class="dot">·</span>' + cv('Tb', copyMoney(TB), fN(TB, 2) + ' €') + '</div></div></div></div>';
    if (Object.keys(E).length > 1) {
      b += '<div class="lbl" style="margin:14px 4px 6px">Par employeur</div><div class="card dl">';
      for (const [emp, e] of Object.entries(E)) { const on = set.has('e:' + emp); b += '<div class="dr' + (on ? ' done' : '') + '"><div class="sp" style="min-width:0"><div class="de">' + (emp ? cv('E' + emp, emp) : '—') + ' <span class="sub" style="font-weight:400">· ' + plural(e.n, 'contrat') + '</span></div><div class="dv">' + qte('E' + emp, r2(e.h), r2(e.c), r2(e.x)) + pt + cv('E' + emp + 'b', copyMoney(e.b), fN(e.b, 2) + ' €') + '</div></div>' + rnd(on, 'e:' + emp, 'Employeur saisi') + '</div>'; }
      b += '</div>';
    }
  }
  // V20 auto-entreprise : chiffre d'affaires encaissé dans le mois (actualisation France Travail et déclaration URSSAF)
  const AEm = aeActsOf(ym);
  if (AEm.length) {
    const ca = r2(AEm.reduce((t, a) => t + num(a.brut), 0)), hAe = Math.ceil(ca / smicAt(DS(ymFirst(ym)))), byN = {}; let du = 0; // V24.8 une seule ligne pour le mois : du 1er au dernier jour, heures tirées du montant facturé
    for (const a of AEm) { const N = nets(a), n = aeNatOf(a); byN[n] = (byN[n] || 0) + num(a.brut); du += N.cot + N.cfp + N.vl; }
    const on = set.has('ae'), NL = {vente: 'vente', bic: 'services BIC', bnc: 'BNC'};
    b += '<div class="lbl" style="margin:14px 4px 6px">Auto-entreprise · factures payées en ' + monthName(ym) + '</div><div class="card dl">';
    b += '<div class="dr' + (on ? ' done' : '') + '"><div class="sp" style="min-width:0"><div class="de">France Travail · auto-entreprise</div><div class="dv">' + cv('aeD', fD(DS(ymFirst(ym))), fDM(DS(ymFirst(ym)))) + '<span class="mut">→</span>' + cv('aeF', fD(DS(ymLast(ym))), fDM(DS(ymLast(ym)))) + '<span class="dot">·</span>' + cv('aeH', String(hAe), hAe + ' h') + '<span class="dot">·</span>' + cv('aeCA', copyMoney(ca), fN(ca, 2) + ' €') + '</div><div class="sub" style="margin-top:4px">' + plural(AEm.length, 'facture') + '. Heures : montant facturé divisé par le SMIC horaire (' + fE(smicAt(DS(ymFirst(ym))), 2) + ').</div></div>' + rnd(on, 'ae', 'Saisi') + '</div>';
    b += '<div class="dr"><div class="sp" style="min-width:0"><div class="de">URSSAF · à déclarer</div><div class="dv">' + Object.entries(byN).map(([n, v]) => '<span class="mut">' + NL[n] + '</span>' + cv('aeU' + n, copyMoney(r2(v)), fN(v, 2) + ' €')).join('<span class="dot">·</span>') + '</div><div class="sub" style="margin-top:4px">à payer : ' + fE(r2(du), 2) + ' (cotisations, formation' + (AEm.some(a => nets(a).vlOn) ? ', impôt libératoire' : '') + ')</div></div></div>';
    b += '</div>';
  }
  if (others.length) {
    b += '<div class="lbl" style="margin:14px 4px 6px">Autres situations</div><div class="card dl">';
    for (const a of others) { const on = set.has('a:' + a.id); b += '<div class="dr' + (on ? ' done' : '') + '"><div class="sp"><div class="de">' + typeNom(a) + '</div><div class="dv">' + cv(a.id + 's', fD(a.start), fDM(a.start)) + '<span class="mut">→</span>' + cv(a.id + 'f', fD(a.end || a.start), fDM(a.end || a.start)) + '</div></div>' + rnd(on, 'a:' + a.id, 'Saisi') + '</div>'; }
    b += '</div>';
  }
  const done = S.actu[ym], w = declWindow(ym), can = TODAY >= w.lo; // V22.46 (#6) avant le 28 : à préparer seulement, pas à noter comme fait
  b += '<button class="pimp" style="margin-top:12px" data-a="pdfImp">' + I.doc + '<span class="sp"><b>Importer le justificatif France Travail</b><span>Déjà déclaré ? Il ajoute les contrats manquants et note la date</span></span>' + I.right + '</button>';
  if (!can) b += '<div class="sub" style="margin:12px 4px 0">La déclaration de ' + monthName(ym) + ' ouvre le ' + fDM(DS(w.lo)) + ' sur francetravail.fr. D\'ici là, tu peux la préparer. Le bouton pour la noter comme faite apparaîtra à cette date.</div>';
  else b += '<div class="card row" style="margin-top:12px"><label for="dd" style="font-weight:600">Déclaré le</label><input id="dd" type="date" class="inp sp" data-f="dd" value="' + (done || DS(TODAY)) + '"></div>';
  if (done) b += '<div class="ban ok">✓ ' + monthCap(ym) + ' actualisé le ' + fD(done) + ' · <a data-a="undecl">Annuler</a></div>';
  return sheet({title: 'Actualisation', sub: capF(monthName(ym)) + (can ? ' · avant le ' + fDM(DS(w.hi)) : ' · ouvre le ' + fDM(DS(w.lo))), back: true, body: b, foot: (can ? '<button class="btn p" data-a="declOk">' + (done ? 'Mettre à jour' : monthCap(ym) + ' actualisé') + '</button>' : '') + '<button class="btn" data-a="close">' + (can && !done ? 'Plus tard' : 'Fermer') + '</button>'});
}
