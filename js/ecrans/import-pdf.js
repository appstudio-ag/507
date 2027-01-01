'use strict'; // 507 · Import de documents PDF (appelle pdf/lecteur.js) et import de jours (voir CARTE.md)
// ---------- import de documents PDF ----------
// Le module pdf/ (PDF.js + un fichier par type de document) n'est chargé qu'à la première lecture. Le PDF est lu sur
// l'appareil, rien n'est envoyé ni gardé : seuls les champs extraits arrivent ici, et rien n'est enregistré sans validation.
const PDF_ERR = {taille: 'Fichier trop lourd : 10 Mo au plus', pages: 'Document trop long : 20 pages au plus (6 pour un PDF scanné)', mdp: 'PDF protégé par un mot de passe : pas encore pris en charge', vide: 'Aucun texte lisible : image floue, trop petite ou mal cadrée ?', inconnu: 'Document non reconnu. 507 lit les bulletins de salaire, les attestations Congés Spectacles, les notifications et le justificatif de déclaration mensuelle de France Travail', delai: 'Lecture trop longue : réessaie', module: 'Lecteur indisponible : il faut une bonne connexion la première fois, ou un navigateur à jour', illisible: 'Ce fichier n\'a pas pu être lu (PDF, ou image PNG, JPG)'};
// V22.21 fichiers acceptés : PDF, et captures ou scans (lus par OCR sur l'appareil ; une photo prise avec l'appareil se lit mal)
const PDF_ACC = 'application/pdf,.pdf,image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp';
const estImg = f => /^image\//i.test(f.type) || /\.(png|jpe?g|webp)$/i.test(f.name);
const pdfOk = f => f.type === 'application/pdf' || /^image\/(png|jpe?g|webp)$/i.test(f.type) || /\.(pdf|png|jpe?g|webp)$/i.test(f.name);
// même employeur malgré une écriture différente (« STUDIO NORD PRODUCTIONS » / « Studio Nord », « LUNE FRANCE » / « Lune »)
// V22.41 un mot courant du métier (« télévision », « studio »…) ne suffit jamais à reconnaître un employeur, et « France » compte si le reste
// du nom est courant : « METROPOLE TELEVISION » (raison sociale de M6) n'est pas « France Télévision »
const EMP_COURANT = /^(televisions?|tele|tv|studios?|films?|medias?|audiovisuel(le)?s?|pictures?|images?|broadcast|communications?|entertainment|digital|events?|spectacles?|creations?|services?|cinema|music|musique)$/;
const EMP_ALIAS = {metropoletelevision: 'm6', televisionfrancaise1: 'tf1'}; // raison sociale écrite sur les bulletins → nom courant
const empMots = s => { // mots du nom, sans forme juridique
  const w = sugNorm(s).replace(/&/g, ' et ').replace(/[^a-z0-9]+/g, ' ').split(' ').filter(x => x && !/^(sas|sasu|sarl|eurl|sa|snc|ste|societe|groupe|group|productions?|prods?|the|les?|la)$/.test(x));
  const sf = w.filter(x => x !== 'france'), k = (sf.some(x => !EMP_COURANT.test(x)) ? sf : w), j = k.join(''), a = EMP_ALIAS[Object.keys(EMP_ALIAS).find(x => j.startsWith(x))];
  return a ? [a] : k;
};
const empKey = s => empMots(s).join('');
// le nom le plus court se retrouve dans l'autre, à partir du début d'un mot, et il contient un mot qui lui est propre
const empDans = (c, l) => { const k = c.join(''); if (k.length < 4 || c.every(x => EMP_COURANT.test(x) || x === 'france')) return false; return l.some((_, i) => l.slice(i).join('').startsWith(k)); };
const empSame = (x, y) => { const a = empMots(x), b = empMots(y), ka = a.join(''), kb = b.join(''); return !!ka && !!kb && (ka === kb || (ka.length <= kb.length ? empDans(a, b) : empDans(b, a)) || (/^france/.test(ka) && /^france/.test(kb) && Math.min(ka.length, kb.length) > 10 && (ka.startsWith(kb) || kb.startsWith(ka)))); };
const empKnown = n => { const ks = [...new Set([...Object.keys(S.emps), ...S.acts.filter(a => a.type === 'emploi' && a.emp).map(a => a.emp.trim())])]; return ks.find(k => k === n.trim()) || ks.find(k => empSame(k, n)) || ''; };
const lastCatOf = emp => { let b = null; for (const a of S.acts) if (a.type === 'emploi' && (a.cat === 'artiste' || a.cat === 'technicien') && empSame(a.emp, emp) && (!b || a.start > b.start)) b = a; return b ? b.cat : ''; };
const impH = c => (c.heures || 0) + 12 * (c.cachets || 0); // V22.20 heures et cachets peuvent se cumuler
// le justificatif ne donne pas le nombre de jours : au moins 8 h (ou un cachet) par jour de la période = tous les jours travaillés ;
// moins = forcément moins de jours (déclaration globale de l'employeur, heures sup) : on demande lesquels
const impSpan = c => D(c.au) - D(c.du) + 1;
const impFlou = c => ftPeu(impSpan(c), c.heures || 0, c.cachets);
// rapprochement avec les contrats déjà saisis : même employeur et jours en commun
function impMatch(c) {
  const near = S.acts.filter(a => a.type === 'emploi' && !isAE(a) && a.start && a.start <= c.au && (a.end || a.start) >= c.du), hD = impH(c);
  const M = near.filter(a => empSame(a.emp, c.emp));
  if (M.length) {
    const out = M.some(a => a.start < c.du || (a.end || a.start) > c.au);
    const h = M.reduce((t, a) => t + heuresOf(a) + 12 * num(a.cachets), 0), br = M.reduce((t, a) => t + brutOf(a), 0);
    const okH = Math.abs(h - hD) < .05, okB = c.brut == null || Math.abs(br - c.brut) <= 1 + .5 * M.length; // le justificatif arrondit le brut à l'euro
    return {k: out ? 'part' : okH && okB ? 'ok' : 'diff', M, h, br};
  }
  // même jour, mêmes heures, même brut mais autre nom : sans doute le même contrat
  const P = near.filter(a => a.start === c.du && (a.end || a.start) === c.au && Math.abs(heuresOf(a) + 12 * num(a.cachets) - hD) < .05 && (c.brut == null || Math.abs(brutOf(a) - c.brut) <= 1.5));
  return P.length ? {k: 'maybe', M: P} : {k: 'new', M: []};
}
// V22.41 le justificatif donne ses heures et son brut à un nouveau contrat, et à un contrat déjà saisi seulement si l'écart est coché.
// (Les bulletins, eux, ne touchent jamais aux heures ni au brut estimés : V22.4.)
function impQty(a, c) {
  let h = c.heures || 0;
  if (c.cachets != null) a.cachets = sNum(c.cachets);
  else if (a.cat === 'artiste' && c.heures > 0 && c.heures % 12 === 0) { a.cachets = sNum(c.heures / 12); h = 0; } // artiste : 12 h = 1 cachet
  if (h || c.heures != null) { a.heures = sNum(h); a.hAuto = false; }
  if (c.brut != null) { a.brut = sNum(c.brut); a.auto = false; }
  syncAuto(a); // brut calculé (et brut estimé si le justificatif n'en donne pas)
}
// un écart ne se corrige que sur un contrat seul et sans bulletin : une fois le bulletin saisi, c'est lui qui compte
const impCorr = m => m.k === 'diff' && m.M.length === 1 && !has(m.M[0].brutb) && !has(m.M[0].heuresb);
// nouveau contrat : toute la période, ou, si moins de jours, une estimation provisoire (8 h par jour ou 1 jour par cachet) en attendant le choix des jours
function impJours(a, flou, h) { // h : heures lues dans le PDF (pas écrites dans la fiche)
  const sp = actDur(a);
  a.jours = String(!flou ? sp : Math.max(1, Math.min(sp - 1, has(a.cachets) ? Math.ceil(num(a.cachets)) : Math.round(num(h != null ? h : a.heures) / 8) || 1)));
}
const impQtyTxt = (c, cat) => c.cachets != null ? (c.heures ? fH(c.heures) + ' h et ' : '') + plural(c.cachets, 'cachet') : cat === 'artiste' && c.heures > 0 && c.heures % 12 === 0 ? plural(c.heures / 12, 'cachet') + ' (' + fH(c.heures) + ' h)' : fH(c.heures) + ' h';
let PDF_IN = null, PDF_LAST = null, PDF_DROP = null;
// V22.27 plusieurs fichiers : plusieurs captures sont les pages d'un même bulletin ; un PDF reste seul
function pdfChoisir(acc, cb) {
  if (!PDF_IN) { PDF_IN = document.createElement('input'); PDF_IN.type = 'file'; PDF_IN.style.display = 'none'; PDF_IN.setAttribute('aria-hidden', 'true'); document.body.appendChild(PDF_IN); }
  PDF_IN.accept = acc; PDF_IN.multiple = true; PDF_IN.value = '';
  PDF_IN.onchange = () => { const fs = [...(PDF_IN.files || [])]; PDF_IN.value = ''; if (fs.length) cb(fs); };
  PDF_IN.click();
}
function pdfFichiers(fs, ctx) {
  const ok = fs.filter(pdfOk);
  if (!ok.length) return toast('« ' + pdfNom(fs[0]) + ' » n\'est ni un PDF ni une image', 4000);
  if (ok.length === 1) return pdfRead(ok[0], ctx);
  if (ok.every(estImg)) return ok.length > 6 ? toast('6 captures au plus pour un même bulletin', 4000) : pdfRead(ok, ctx);
  toast('Un seul PDF à la fois (ou plusieurs captures d\'un même bulletin)', 4000);
}
// V22.27 téléphone : la galerie (captures, scans) plutôt que l'appareil photo, ou les fichiers pour un PDF
const pdfTactile = () => !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
const PDF_PHOTO = 'Seules les captures d\'écran et les scans se lisent bien : une photo prise avec l\'appareil ne fonctionne pas.';
function pdfSource(cb, une, uni, de, titre) { // titre (V24.84) : le nom du bouton touché, repris en tête ; une : un seul document attendu ; uni : import depuis le « + », tout document ; de : place du menu, qui devient la fenêtre
  const bt = (a, ic, t, sub) => '<button class="pimp" style="margin-top:8px" data-a="' + a + '">' + ic + '<span class="sp"><b>' + t + '</b><span>' + sub + '</span></span>' + I.right + '</button>';
  const L = {de, fen: uni ? '#nav .plus' : '', html: () => '<div class="sheet dlg"><div class="box">' + sheet({title: uni ? 'Importer un document' : titre || 'Importer', sub: uni ? '507 le reconnaît et le range au bon endroit' : '', body: bt('srcPdf', I.doc, 'Importer un PDF', 'Depuis tes fichiers. Plus sûr et plus rapide qu\'une capture') + bt('srcImg', I.doc, 'Importer une capture d\'écran', (pdfTactile() ? 'Depuis la galerie' : 'Une image, depuis tes fichiers') + (une ? '' : '. Plusieurs captures : les pages d\'un même bulletin')) + '<div class="sub" style="margin:12px 2px 0">' + PDF_PHOTO + '</div>'}).replace('class="sheet ', 'style="display:flex;flex-direction:column;min-height:0;flex:1" class="') + '</div></div>',
    act: n => { if (n !== 'srcImg' && n !== 'srcPdf') return; closeLayer(L); pdfChoisir(n === 'srcImg' ? 'image/*' : 'application/pdf,.pdf', cb); }};
  openLayer(L);
}
function pdfPick(ctx) {
  if (PDF_DROP) { const f = PDF_DROP; PDF_DROP = null; return Array.isArray(f) ? pdfFichiers(f, ctx) : pdfRead(f, ctx); } // V21 fichier glissé-déposé sur la zone d'import
  if (ctx.page) return pdfChoisir('image/*', fs => bulPage(ctx, fs)); // V22.27 page suivante d'un bulletin lu sur une capture
  pdfOuvrir(fs => pdfFichiers(fs, ctx), !!(ctx.fmt || ctx.ym), ctx.uni, ctx.de, ctx.titre);
}
// V24.61 tout choix de document passe par ici : sur téléphone, galerie ou fichiers, jamais l'appareil photo
// V24.84 les boutons portent le nom du document (titre) : le choix PDF ou capture se fait ensuite, sur ordinateur aussi
const pdfOuvrir = (cb, une, uni, de, titre) => titre || pdfTactile() ? pdfSource(cb, une, uni, de, titre) : pdfChoisir(PDF_ACC, cb);
// nom du fichier, raccourci au milieu s'il est long (« Bulletin_de_paie_2026…_septembre.pdf »)
const pdfNom = f => { const n = String(f && f.name || '').trim() || 'document.pdf'; return n.length > 46 ? n.slice(0, 28) + '…' + n.slice(-15) : n; };
const ficH = n => n ? '<div class="pfic">' + I.doc + '<span>' + esc(n) + '</span></div>' : '';
// V22.6 doublons : un PDF déjà importé (même document, même date) est signalé avant de créer quoi que ce soit.
// o : {titre, quoi, rows: [[libellé, déjà, PDF]], ign, repl, deux (facultatif)}. Ignorer est le choix par défaut.
function pdfDup(o) {
  const ec = o.rows.filter(r => r[1] !== r[2]), same = !ec.length;
  const L = {html: () => {
    let b = '<div class="sub" style="margin:0 0 12px"><b>' + (same ? 'Déjà importé.' : 'Déjà importé, avec des montants différents.') + '</b> ' + o.quoi + (same ? ' Rien de nouveau dans ce PDF.' : ' Écarts :') + '</div>';
    if (!same) b += '<div class="card" style="margin-bottom:12px">' + ec.map(r => '<div class="row" style="font-size:14px;margin-top:4px"><span class="sp" style="color:var(--t2)">' + r[0] + '</span><span class="n">' + esc(r[1] || '—') + ' → <b>' + esc(r[2] || '—') + '</b></span></div>').join('') + '</div>';
    b += '<button class="btn p w s" data-a="dIgn">Ignorer ce PDF</button>';
    if (o.copie) b += '<button class="btn w s" style="margin-top:8px" data-a="dCop">Garder juste une copie dans mon Drive</button>'; // V24.86
    b += '<button class="btn w s" style="margin-top:8px" data-a="dRepl">' + (same ? 'Ouvrir quand même' : 'Remplacer par le PDF') + '</button>';
    if (o.deux) b += '<button class="btn w s" style="margin-top:8px" data-a="dDeux">Garder les deux</button>';
    return '<div class="sheet dlg"><div class="box">' + sheet({title: o.titre, sub: esc(PDF_LAST ? PDF_LAST.name : ''), body: b}).replace('class="sheet ', 'style="display:flex;flex-direction:column;min-height:0;flex:1" class="') + '</div></div>';
  }, act: n => {
    const f = {dIgn: o.ign, dRepl: o.repl, dDeux: o.deux, dCop: o.copie}[n]; if (!f) return;
    closeLayer(L); f();
  }};
  openLayer(L);
  return L;
}
const dupV = v => has(v) ? fN(num(v), 2) : ''; // montant comparé tel qu'affiché
// un document à la fois : justificatif France Travail → écran de vérification ; bulletin de salaire → fiche du contrat
// lecture sur l'appareil (pdf/lecteur.js) ; f : un fichier, ou plusieurs captures (pages d'un bulletin)
// V24.31 écran de chargement (chargement.js) avec l'avancement réel ; V24.88 pour les PDF aussi : la page montrée est celle dessinée pour la visionneuse (PVPRE), préparée en même temps que la lecture
async function pdfLire(f, fmt, nom, neufs, inconnu) { // inconnu (V24.72) : que faire d'un document non reconnu, à la place du message
  // neufs (V24.35) : les images pas encore lues, seules montrées par l'écran de chargement
  const imgs = [].concat(neufs || f), ctl = new AbortController(); let C, m, r;
  const pdf = !imgs.every(estImg); C = chargeOuvre(pdf ? [] : imgs, ctl);
  const rate = (msg, ms) => { chargeFin(C, false); toast(msg, ms); return null; };
  try { m = await Promise.race([import(new URL('./pdf/lecteur.js?v=' + APP_V, document.baseURI).href), new Promise((ok, ko) => setTimeout(ko, 2e4))]); } // V24.5 au plus 20 s : sur un réseau très faible, la première lecture attendait sans fin
  catch (e) { return ctl.signal.aborted ? null : rate(PDF_ERR.module, 5000); }
  if (ctl.signal.aborted) return null;
  const suivi = (e, x) => {
    if (e === 'pages') { scan = true; chargeImages(C, x, true); } // PDF scanné : ses pages en images
    if (e === 'ocr' || e === 'pdf') chargeVa(C, x);
  };
  let scan = false;
  if (pdf) { const pre = m.rendre(f, pvLarg()).catch(() => null); PVPRE.set(f, pre); pre.then(p => { if (p && p.ok && !scan) chargeImages(C, [p.pages[0].img]); }); }
  try { r = await m.lire(f, fmt, suivi, ctl.signal); } catch (e) { r = {ok: false, err: 'illisible'}; }
  if (pdf && (ctl.signal.aborted || !r.ok || r.ocr)) PVPRE.delete(f); // scan : la visionneuse redessine avec la place des mots lus
  if (ctl.signal.aborted) return null;
  if (!r.ok && r.err === 'inconnu' && inconnu) { chargeFin(C, false); inconnu(nom); return null; }
  if (!r.ok) return rate('« ' + nom + ' » : ' + (PDF_ERR[r.err] || PDF_ERR.illisible), 6000);
  chargeFin(C, true);
  if (r.ocr) setTimeout(() => document.querySelector('#layers .sheet.dlg, #layers .sirv') || toast('Lu sur une image : vérifie chaque montant dans l\'aperçu', 5000), 900);
  return r;
}
const lotNom = fs => fs.length > 1 ? fs.length + ' captures (' + fs.length + ' pages)' : pdfNom(fs[0]);
async function pdfRead(f, ctx) {
  if (Array.isArray(f) && f.length === 1) f = f[0];
  const nom = Array.isArray(f) ? lotNom(f) : pdfNom(f);
  PDF_LAST = {file: f, name: nom}; // V21 gardé en mémoire pour la visionneuse de la fiche remplie, jamais enregistré sur l'appareil
  const r = await pdfLire(f, ctx.fmt, nom, null, ctx.uni ? impInconnu : null); if (!r) return;
  r.doc.fichier = nom;
  PDF_LAST.t = DOC_LU[r.doc.type]; PDF_LAST.h = docLu(PDF_LAST.t) ? await docCle(f) : ''; // V24.86 à copier dans le Drive de l'utilisateur, s'il l'a choisi
  if (r.doc.type === 'ft-dsm') {
    if (ctx.F && !ctx.F.isNew) { toast('C\'est un justificatif France Travail : importe-le depuis « + »', 5000); return; }
    if (!r.doc.contrats.length) { toast('Aucune activité salariée dans ce justificatif', 5000); return; }
  }
  $('#toast').classList.remove('on');
  if (r.doc.type === 'ft-notif') return notifDup(r.doc);
  if (r.doc.type === 'cs') return csDup(r.doc);
  if (r.doc.type === 'bulletin') return bulLire((r.docs || [r.doc]).map((d, i, Q) => Object.assign(d, {fichier: nom, n: i + 1, sur: Q.length, suite: null, ocr: !!r.ocr})), ctx);
  if (ctx.L && ctx.F && ctx.F.isNew && !ctx.F.a.emp && !ctx.F.sel.length) closeLayer(ctx.L); // fiche vide ouverte par « + » : remplacée par l'import
  openImport(r.doc);
}
// V22.27 « Ajouter une page » : la capture rejoint celles du bulletin déjà lu, et l'ensemble est relu comme un seul bulletin
// (même n° d'objet, même période : sinon c'est un autre bulletin, à importer à part)
async function bulPage(ctx, fs) {
  const {L, F} = ctx, B = F && F.bul; if (!B || !B.files) return;
  fs = fs.filter(estImg); if (!fs.length) return toast('Choisis une capture d\'écran ou un scan', 4000);
  if (fs.some(f => B.files.some(g => g.size === f.size && g.type === f.type))) return toast('Cette capture est déjà dans ce bulletin : choisis l\'autre page', 5000); // V24.35
  const avant = !!(B.partiel && B.partiel.page === 1), lot = avant ? fs.concat(B.files) : B.files.concat(fs); /* V24.33 la première page passe devant */ if (lot.length > 6) return toast('6 pages au plus pour un bulletin', 4000);
  const nom = lotNom(lot), r = await pdfLire(lot, 'bulletin', nom, fs); if (!r) return;
  const h = docLu('bul') ? await docCle(lot) : '';
  const met = () => {
    $('#toast').classList.remove('on');
    PDF_LAST = {file: lot, name: nom, t: 'bul', h};
    if (PV && PV.L === L) pvEnd(); // la visionneuse repart avec toutes les pages
    bulFill(L, F, Object.assign(r.doc, {fichier: nom, n: 1, sur: 1, suite: null, ocr: true, lien: null}), B.autres, B.k);
  };
  const un = r.doc.type === 'bulletin' && r.docs.length === 1, v = un ? r.doc.lien : {k: 'non', dates: true}; // V24.35 la page va-t-elle avec ce bulletin ?
  if (v) setTimeout(() => pageAutre(L, F, avant ? {...v, net: null} : v), 450); else met(); // l'écran de chargement s'efface d'abord
}
// V24.35 page ajoutée qui n'est clairement pas de ce bulletin : refusée, la fiche n'a pas changé (V24.36 : jamais de question sur une page possible)
function pageAutre(L, F, v) {
  if (!LAYERS.includes(L)) return;
  const net = v.net != null ? ' (net de ' + fN(v.net, 2) + ' €)' : '';
  const txt = v.doc ? 'Cette capture ne ressemble pas à une page de bulletin de salaire.' : v.dates ? 'L\'employeur ou les dates ne sont pas les mêmes que sur la page déjà importée.' :
    'Ses montants' + net + ' ne correspondent pas à ceux de la page déjà importée.';
  $('#toast').classList.remove('on');
  const D = {html: () => '<div class="sheet dlg"><div class="box">' + sheet({title: 'Ce n\'est pas la bonne page', sub: 'Rien n\'a changé dans la fiche',
    body: '<div style="margin:0 0 14px">' + txt + '</div><button class="btn p w" data-a="paAutre">Choisir une autre capture</button><button class="btn w s" style="margin-top:8px" data-a="paNon">Continuer sans</button>'}).replace('class="sheet ', 'style="display:flex;flex-direction:column;min-height:0;flex:1" class="') + '</div></div>',
    act: n => { if (n !== 'paAutre' && n !== 'paNon') return; closeLayer(D); if (n === 'paAutre') pdfPick({L, F, page: true}); }};
  openLayer(D);
}
function openImport(doc) {
  const D0 = PDF_LAST;
  const R = {doc, cat: 'mix', /* V22.20 (#15) plus de choix technicien / artiste : un cachet sur le document = artiste, sinon la catégorie déjà utilisée pour l'employeur */ actu: !!(doc.valideLe && doc.mois && S.actu[doc.mois] !== doc.valideLe),
    rows: doc.contrats.map((c, i) => { const m = impMatch(c); return {i, c, m, on: m.k === 'new', upd: false, cat: c.cachets > 0 ? 'artiste' : lastCatOf(c.emp) || 'technicien', emp: empKnown(c.emp) || c.emp}; })};
  const L = {html: () => importH(R), act: (n, el) => {
    if (n === 'impCat') { R.cat = el.dataset.v; S.p.impCat = R.cat; changed(true); drawLayer(L); return; } // choix gardé pour le prochain document
    if (n === 'impRow') { const r = R.rows[+el.dataset.i]; if (r.m.k === 'diff') r.upd = impCorr(r.m) && !r.upd; else r.on = !r.on; drawLayer(L); return; }
    if (n === 'impRc') { R.rows[+el.dataset.i].cat = el.dataset.v; drawLayer(L); return; }
    if (n === 'impActu') { R.actu = !R.actu; drawLayer(L); return; }
    if (n === 'impDays') return openImpDays(R, R.rows[+el.dataset.i]);
    if (n === 'impOk') {
      const {n: nn, u} = impApply(R), ym = doc.mois;
      docGarde('dsm', D0, {d: ym});
      closeLayer(L);
      const parts = [nn ? plural(nn, 'contrat ajouté', 'contrats ajoutés') : '', u ? plural(u, 'contrat corrigé', 'contrats corrigés') : '', R.actu && doc.valideLe ? monthName(ym) + ' actualisé le ' + fD(doc.valideLe) : ''].filter(Boolean);
      toast(parts.length ? capF(parts.join(' · ')) : 'Rien à changer : tout est déjà dans l\'appli', 4000);
      if (nn) go('agenda', {agYm: ym});
      return;
    }
  }, input: () => {}};
  openLayer(L);
}
// choix des jours réellement travaillés dans la période déclarée
function openImpDays(R, r) {
  const c = r.c, s0 = D(c.du), e0 = D(c.au);
  let sel = r.days ? r.days.slice() : [s0, e0]; // en général, la période va du premier au dernier jour travaillé
  const busy = new Set();
  for (const a of S.acts) if (a.type === 'emploi' && a.start && !joursFlous(a)) for (const d of dayList(a)) if (d >= s0 && d <= e0) busy.add(d);
  for (const x of R.rows) if (x !== r && (x.m.k === 'new' || x.m.k === 'maybe') && x.on) for (const d of x.days || (impFlou(x.c) ? [] : rangeList(D(x.c.du), D(x.c.au)))) if (d >= s0 && d <= e0) busy.add(d);
  const L = {html: () => {
    let b = '<div class="sub" style="margin:0 4px 10px">' + 'Le justificatif indique la période du ' + fD(c.du) + ' au ' + fD(c.au) + ' (' + impQtyTxt(c, R.cat === 'mix' ? r.cat : R.cat) + '), sans le détail des jours. Touche les jours où tu as réellement travaillé.</div>';
    for (let ym = ymOf(c.du); ym <= ymOf(c.au); ym = ymAdd(ym, 1)) {
      const f = ymFirst(ym), l = ymLast(ym), off = (wd(f) + 6) % 7, st = f - off, cells = Math.ceil((off + l - f + 1) / 7) * 7;
      b += '<div class="card"><b>' + capF(monthName(ym)) + ' ' + ym.slice(0, 4) + '</b><div class="cal fin">' + ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(x => '<span class="wh">' + x + '</span>').join('');
      for (let d = st; d < st + cells; d++) {
        const inM = d >= f && d <= l, inP = d >= s0 && d <= e0;
        const cls = !inM ? 'oth' : !inP ? 'ip' : sel.includes(d) ? 'on' : busy.has(d) ? 'busy' : '';
        b += '<button data-a="ijDay" data-d="' + d + '" class="' + cls + '"' + (inM && inP ? '' : ' tabindex="-1" disabled') + '>' + (inM ? +DS(d).slice(8, 10) : '') + '</button>';
      }
      b += '</div></div>';
    }
    b += '<div class="calleg" style="margin:4px 4px 0"><span><i class="lg on"></i>travaillé</span>' + (busy.size ? '<span><i class="lg busy"></i>autre contrat</span>' : '') + '</div>';
    const per = c.heures != null && sel.length ? ' · ' + fH(r2(c.heures / sel.length)) + ' h par jour en moyenne' : '';
    b += '<div class="cals" style="margin:12px 4px 0"><b>' + (sel.length ? plural(sel.length, 'jour choisi', 'jours choisis') : 'Aucun jour choisi') + '</b>' + per + '</div>';
    return sheet({title: 'Jours travaillés', sub: esc(r.emp), back: true, body: b, foot: '<button class="btn p" data-a="ijOk"' + (sel.length ? '' : ' disabled') + '>Valider</button><button class="btn" data-a="close">Annuler</button>'});
  }, act: (n, el) => {
    if (n === 'ijDay') { const d = +el.dataset.d; sel = sel.includes(d) ? sel.filter(x => x !== d) : [...sel, d].sort((x, y) => x - y); drawLayer(L); return; }
    if (n === 'ijOk' && sel.length) { r.days = sel.slice(); closeLayer(L); }
  }, input: () => {}};
  openLayer(L);
}
function impApply(R) {
  let n = 0, u = 0;
  for (const r of R.rows) {
    const c = r.c;
    if ((r.m.k === 'new' || r.m.k === 'maybe') && r.on) {
      const a = blankAct('emploi'); a.id = newId('f'); a.emp = r.emp; a.start = c.du; a.end = c.au; a.per = ymOf(c.du);
      a.cat = R.cat === 'mix' ? r.cat : R.cat; if (c.cachets != null) a.cachets = sNum(c.cachets); impJours(a, impFlou(c), c.heures);
      if (r.days && r.days.length) { const ds = r.days.slice().sort((x, y) => x - y); a.start = DS(ds[0]); a.end = DS(ds[ds.length - 1]); a.jours = String(ds.length); a.days = ds.map(d => ({date: DS(d)})); }
      impQty(a, c); // après les jours : le brut calculé en dépend
      S.acts.push(a); n++;
    } else if (r.upd && impCorr(r.m)) {
      impQty(r.m.M[0], c); u++;
    }
  }
  if (R.actu && R.doc.valideLe && R.doc.mois) S.actu[R.doc.mois] = R.doc.valideLe;
  S.p.impCat = R.cat;
  syncLinks(); changed();
  return {n, u};
}
function importH(R) {
  const d = R.doc, rows = R.rows, catOf = r => R.cat === 'mix' ? r.cat : R.cat;
  const H = rows.reduce((t, r) => t + impH(r.c), 0), B = rows.reduce((t, r) => t + (r.c.brut || 0), 0), T = d.total;
  const okT = !T || (T.n === rows.length && Math.abs(T.heures - H) < .05 && Math.abs(T.brut - B) <= 1 + .5 * rows.length);
  let b = ficH(d.fichier) + '<div class="card"><div class="ct"><span>' + capF(monthName(d.mois)) + ' ' + d.mois.slice(0, 4) + '</span><span class="pill ' + (okT ? 'ok' : 'amb') + '">' + (okT ? '✓ total conforme' : '⚠ total à vérifier') + '</span></div>';
  b += '<div class="sub">' + plural(rows.length, 'activité') + ' · ' + fH(H) + ' h · ' + fN(B) + ' €' + (d.valideLe ? '<br>Déclaration validée le ' + fD(d.valideLe) : '') + (d.paiementLe ? ' · paiement prévu le ' + fD(d.paiementLe) : '') + '</div>';
  if (!okT) b += '<div class="small" style="color:var(--amb-t)">Le total du justificatif (' + plural(T.n, 'activité') + ' · ' + fH(T.heures) + ' h · ' + fN(T.brut) + ' €) ne correspond pas à la lecture : vérifie les lignes avant d\'ajouter.</div>';
  if (d.autres.length) b += '<div class="small" style="color:var(--amb-t)">' + plural(d.autres.length, 'autre activité', 'autres activités') + ' (non salariée…) : non importée' + (d.autres.length > 1 ? 's' : '') + ', à saisir à la main.</div>';
  b += '</div>';
  const nFl = rows.filter(r => (r.m.k === 'new' || r.m.k === 'maybe') && r.on && impFlou(r.c) && !r.days).length;
  const nNew = rows.filter(r => r.m.k === 'new').length, nIn = rows.filter(r => r.m.k === 'ok' || r.m.k === 'part').length, nD = rows.filter(r => r.m.k === 'diff').length, nM = rows.filter(r => r.m.k === 'maybe').length;
  b += '<div class="lbl" style="margin:14px 4px 6px">' + [nNew ? nNew + ' nouveau' + (nNew > 1 ? 'x' : '') : '', nIn ? nIn + ' déjà dans l\'appli' : '', nD ? plural(nD, 'écart') : '', nM ? nM + ' doublon' + (nM > 1 ? 's' : '') + ' possible' + (nM > 1 ? 's' : '') : '', nFl ? nFl + ' à préciser' : ''].filter(Boolean).join(' · ') + '</div><div class="card dl">';
  const chk = '<svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>';
  for (const r of rows) {
    const c = r.c, k = r.m.k, cat = k === 'new' || k === 'maybe' ? catOf(r) : (r.m.M[0] || {}).cat, act = k === 'new' || k === 'maybe' || impCorr(r.m), on = k === 'diff' ? r.upd : r.on;
    const pill = {new: ['acc', 'Nouveau'], ok: ['ok', 'Déjà saisi'], part: ['ok', 'Déjà saisi'], diff: ['red', 'Écart'], maybe: ['amb', 'Doublon ?']}[k];
    let sub = '';
    if (r.emp !== c.emp) sub += '<div class="dsub">« ' + esc(c.emp) + ' » sur le justificatif</div>';
    if (k === 'part') { const a = r.m.M[0]; sub += '<div class="dsub">Contrat saisi du ' + fDM(a.start) + ' au ' + fDM(a.end || a.start) + ', à cheval sur un autre mois</div>'; }
    if (k === 'diff') sub += '<div class="dsub">Dans l\'appli : ' + fH(r.m.h) + ' h · ' + fN(r.m.br) + ' €' + (impCorr(r.m) ? (r.upd ? ' · <b>sera remplacé par le justificatif</b>' : ' · coche pour corriger') : r.m.M.length === 1 ? ' (bulletin saisi) : compare avec ton bulletin' : ' (' + r.m.M.length + ' contrats)') + '</div>';
    if (k === 'maybe') sub += '<div class="dsub">Mêmes dates, heures et brut que « ' + esc(r.m.M[0].emp || '—') + ' » : sans doute le même contrat. Coche pour l\'ajouter quand même.</div>';
    if ((k === 'new' || k === 'maybe') && r.on && impFlou(c)) sub += r.days ? '<div class="dsub">Travaillé ' + datesPhrase(r.days, ymOf(c.du)) + ' (' + plural(r.days.length, 'jour') + ') · <a class="lnk" data-a="impDays" data-i="' + r.i + '">modifier</a></div>'
      : '<div class="dsub" style="color:var(--amb-t)">Période de ' + plural(impSpan(c), 'jour') + ' pour ' + impQtyTxt(c, cat) + ' : moins ' + (c.cachets != null ? 'd\'un cachet' : 'de 8 h') + ' par jour, donc pas tous les jours travaillés. Lesquels ?</div><button class="btn s" style="margin-top:6px" data-a="impDays" data-i="' + r.i + '">Choisir les jours</button>';
    b += '<div class="dr imr' + (act && !on ? ' done' : '') + '">' + (act ? '<button class="rd sm' + (on ? ' on' : '') + '" data-a="impRow" data-i="' + r.i + '" aria-label="' + (k === 'diff' ? 'Corriger' : 'Ajouter') + '">' + (on ? chk : '') + '</button>' : '<span class="rd sm dis" aria-hidden="true">' + chk + '</span>') +
      '<div class="sp" style="min-width:0"><div class="de">' + esc(r.emp) + '</div><div class="dv">' + (c.du === c.au ? fDM(c.du) : fDM(c.du) + '<span class="mut">→</span>' + fDM(c.au)) + '<span class="dot">·</span>' + impQtyTxt(c, cat) + '<span class="dot">·</span>' + (c.brut != null ? fN(c.brut, Number.isInteger(c.brut) ? 0 : 2) + ' €' : '—') + '</div>' + sub + '</div><span class="pill ' + pill[0] + '">' + pill[1] + '</span></div>';
  }
  b += '</div>';
  if (nFl) b += '<div class="sub" style="margin:8px 4px 0;color:var(--amb-t)">Le justificatif ne donne pas les jours travaillés. ' + (nFl > 1 ? nFl + ' contrats ont' : '1 contrat a') + ' moins de 8 h par jour sur leur période : choisis leurs jours maintenant, ou plus tard depuis l\'agenda (« jours à préciser »).</div>';
  if (d.valideLe && d.mois) b += S.actu[d.mois] === d.valideLe && !R.actu ? '<div class="ban ok" style="margin-top:12px">✓ ' + monthCap(d.mois) + ' déjà noté actualisé le ' + fD(d.valideLe) + '</div>'
    : '<div class="card dl" style="margin-top:12px"><div class="dr' + (R.actu ? '' : ' done') + '"><button class="rd sm' + (R.actu ? ' on' : '') + '" data-a="impActu" aria-label="Noter la date d\'actualisation">' + (R.actu ? chk : '') + '</button><div class="sp"><div class="de" style="white-space:normal">Noter ' + monthName(d.mois) + ' actualisé le ' + fD(d.valideLe) + '</div></div></div></div>';
  b += '<div class="sub" style="margin:14px 4px 0">' + (docVeut('dsm') ? 'Lu sur cet appareil. À la validation, une copie ira dans ton Google Drive.' : 'Lu sur cet appareil : le PDF n\'a été envoyé nulle part et n\'est pas gardé.') + ' Seuls l\'employeur, les dates, les heures et le brut sont repris.</div>';
  const nAdd = rows.filter(r => (r.m.k === 'new' || r.m.k === 'maybe') && r.on).length, nUp = rows.filter(r => r.upd && impCorr(r.m)).length;
  const lbl = nAdd && nUp ? 'Ajouter ' + nAdd + ' · corriger ' + nUp : nAdd ? 'Ajouter ' + plural(nAdd, 'contrat') : nUp ? 'Corriger ' + plural(nUp, 'contrat') : R.actu ? 'Noter la date' : 'Fermer';
  return sheet({title: 'Vérifier avant d\'ajouter', sub: esc(d.titre), back: true, body: b, foot: '<button class="btn p" data-a="impOk">' + lbl + '</button><button class="btn" data-a="close">Annuler</button>'});
}
// V22.6 attestation Congés Spectacles : un bulletin à la même date existe déjà → prévenir et demander
function csDup(doc) {
  const D0 = PDF_LAST;
  let sess = null, bul = null;
  if (doc.d) for (const c of S.cs || []) { const x = (c.bul || []).find(b => b.d === doc.d); if (x) { sess = c; bul = x; break; } }
  if (!bul) return openCs(null, doc);
  const lab = {brut: 'Brut', net: 'Net avant impôt', nimp: 'Net imposable', netap: 'Net après impôt'};
  pdfDup({titre: 'Congés Spectacles', quoi: 'Un bulletin Audiens du ' + fD(doc.d) + ' est déjà enregistré.',
    rows: Object.keys(lab).filter(k => doc[k] != null).map(k => [lab[k], dupV(bul[k]), dupV(doc[k])]),
    copie: docVeut('cs') ? () => docGarde('cs', D0, {d: doc.d}) : null,
    ign: () => toast('PDF ignoré : rien n\'a changé'), repl: () => openCs(sess.id, doc, bul.id), deux: () => openCs(null, doc)});
}
// V22.6 notification France Travail : même début d'indemnisation déjà enregistré → prévenir et demander
function notifDup(doc) {
  const D0 = PDF_LAST;
  const cur = doc.debut ? S.rights.find(x => x.debut === doc.debut) : null;
  if (!cur) return notifLire(doc);
  const lab = {fct: 'Fin de contrat', ajn: 'Allocation nette', sr: 'Salaire de référence', nh: 'Nombre d\'heures'};
  pdfDup({titre: 'Notification France Travail', quoi: 'Une notification avec un début d\'indemnisation le ' + fD(doc.debut) + ' est déjà enregistrée.',
    rows: Object.keys(lab).filter(k => doc[k] != null).map(k => [lab[k], k === 'fct' ? (cur.fct ? fD(cur.fct) : '') : dupV(cur[k]), k === 'fct' ? fD(doc.fct) : dupV(doc[k])]),
    copie: docVeut('are') ? () => docGarde('are', D0, {d: doc.debut}) : null,
    ign: () => toast('PDF ignoré : rien n\'a changé'), repl: () => notifLire(doc, cur), deux: () => notifLire(doc)});
}
