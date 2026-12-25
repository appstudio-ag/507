'use strict'; // 507 · Interface : où lire les 3 cases de l'avis de paiement France Travail (V24.13) (voir CARTE.md)
// ===================================================================
// GUIDE DE L'AVIS DE PAIEMENT : « ? » de la fenêtre France Travail (openFtAvis), une étape par case, sur un spécimen
// ===================================================================
// k : case de openFtAvis ; col : colonne du tableau « Allocations dues » de l'avis
const AVG = [
  {k: 'j', col: 0, l: 'Jours indemnisés', im: 'numeric', t: 'Le nombre de jours que France Travail te paie ce mois-ci.', non: 'Pas les 31 jours de la période, ni les jours « non indemnisés » des lignes du dessus.'},
  {k: 'n', col: 5, l: 'ARE nette versée (€)', im: 'decimal', t: 'Ce que France Travail te verse pour ce mois, une fois l\'impôt retiré.', non: 'Pas le « Montant net social » en haut de la feuille : il est calculé avant l\'impôt.'},
  {k: 'p', col: 4, l: 'Impôt prélevé (€)', im: 'decimal', t: 'L\'impôt déjà retenu par France Travail sur ton allocation.', non: 'S\'il affiche 0,00, écris 0 : l\'appli saura qu\'il n\'y a pas eu d\'impôt.'}];
// spécimen dessiné, montants inventés (mêmes repères que la feuille : x des colonnes de gauche et de droite, y des lignes)
const AVX1 = [214, 291, 344, 401, 458, 514, 571], AVX2 = [571, 647, 701, 758, 814, 871, 928], AVY = [760, 797, 833, 870, 906];
const AVH = [['Nb d\'alloc.', 'Journalière(s)'], ['Montant', 'Brut'], ['Retraite', 'Comp.'], ['Cotis.', 'Sociales'], ['Impôt', 'Revenu'], ['Montant', 'Net']], AVV = ['18', '1152,00', '45,36', '72,54', '21,10', '1013,00'];
let AVD = '';
function avisDoc() {
  if (AVD) return AVD;
  const tx = (x, y, s, z, a = 'middle') => '<text x="' + x + '" y="' + y + '" font-size="' + (z || 12) + '" text-anchor="' + a + '">' + s + '</text>', c = (X, i) => (X[i] + X[i + 1]) / 2;
  let o = '<rect x="72" y="666" width="856" height="94" fill="#9a9a9a"/><g font-family="Arial,Helvetica,sans-serif" fill="#111">';
  o += tx(78, 685, 'PERIODE DU 01/05/2026 AU 31/05/2026 (31 jours)', 15, 'start') + tx(749, 686, 'Paiement provisoire régularisé', 15) + tx(78, 735, 'Mai 2026', 15, 'start') + tx(392, 713, 'Pmt provisoire à déduire', 15) + tx(749, 713, 'Allocations dues', 15);
  for (const X of [AVX1, AVX2]) { AVH.forEach((h, i) => { o += tx(c(X, i), 737, h[0], 11.5) + tx(c(X, i), 753, h[1], 11.5); }); o += tx(c(X, 0), 783, '3') + tx(c(X, 0), 819, '10'); }
  [['Jours non indemnisés :', 'franchise CP'], ['Jours non indemnisés :', 'travail'], ['Allocation d\'Aide au', 'Retour à l\'Emploi'], ['Allocation d\'Aide au', 'Retour à l\'Emploi']].forEach((l, i) => { o += tx(78, AVY[i] + 15, l[0], 12, 'start') + tx(78, AVY[i] + 28, l[1], 12, 'start'); });
  AVV.forEach((v, i) => { o += tx(c(AVX2, i), 855, v) + tx(c(AVX1, i), 892, v); });
  let d = 'M214 722H928'; for (const y of [666, 695, ...AVY]) d += 'M72 ' + y + 'H928';
  for (const x of [72, 928]) d += 'M' + x + ' 666V906'; for (const x of [214, 571]) d += 'M' + x + ' 695V906';
  for (const x of [...AVX1.slice(1, 6), ...AVX2.slice(1, 6)]) d += 'M' + x + ' 722V906';
  return AVD = o + '</g><path d="' + d + '" stroke="#222" fill="none"/>';
}
// le tableau entier, partie droite entourée ; puis cette partie en grand, colonne et case à lire
const avisMini = () => '<svg viewBox="66 660 868 216" role="img" aria-label="Tableau du bas de l\'avis de paiement">' + avisDoc() + '<path fill="#fff" fill-opacity=".62" fill-rule="evenodd" d="M66 640H934V940H66ZM571 695H928V870H571Z"/><rect x="571" y="695" width="357" height="175" rx="6" fill="none" stroke="#2346D9" stroke-width="6"/></svg>';
function avisZoom(i) {
  const x = AVX2[i], w = AVX2[i + 1] - x;
  return '<svg viewBox="564 692 370 184" role="img" aria-label="Allocations dues, colonne ' + AVH[i].join(' ') + ' : ' + AVV[i] + '">' + avisDoc() + '<rect x="' + x + '" y="722" width="' + w + '" height="148" fill="#2346D9" fill-opacity=".13"/><rect x="' + (x - 3) + '" y="830" width="' + (w + 6) + '" height="43" rx="8" fill="none" stroke="#2346D9" stroke-width="3.5"/></svg>';
}
// v : les valeurs de openFtAvis, partagées ; L.pas : étape affichée (Retour du téléphone : une étape en arrière, bkList)
function openAvisGuide(v) {
  const va = n => { L.pas = n; drawLayer(L, true); const b = L.el.querySelector('.bd'); if (b) b.scrollTop = 0; };
  const L = {pas: 0, html: () => {
    const f = AVG[L.pas], fin = L.pas === AVG.length - 1;
    const b = '<div class="avpas">' + AVG.map((_, i) => '<i class="' + (i <= L.pas ? 'on' : '') + '"></i>').join('') + '</div>' +
      '<div class="avcap">Tableau du bas, à droite (spécimen, montants inventés)</div><div class="avspec">' + avisMini() + '</div>' +
      '<div class="avcap" style="margin-top:12px">En plus grand&nbsp;: colonne <b>«&nbsp;' + AVH[f.col].join(' ') + '&nbsp;»</b></div><div class="avspec">' + avisZoom(f.col) + '</div>' +
      '<div class="card avin"><label for="ag-' + f.k + '">' + f.l + '</label><input id="ag-' + f.k + '" class="inp" inputmode="' + f.im + '" autocomplete="off" data-f="' + f.k + '" value="' + esc(v[f.k]) + '"></div>' +
      '<div class="avex">' + f.t + '<span>' + f.non.replace(/ (?=[:»])/g, '&nbsp;').replace(/« /g, '«&nbsp;') + '</span></div>';
    return '<div class="sheet dlg"><div class="box">' + sheet({title: f.l.replace(' (€)', ''), sub: 'Étape ' + (L.pas + 1) + ' sur ' + AVG.length, back: true, body: b, foot: '<button class="btn p" data-a="next">' + (fin ? 'Terminer' : 'Suivant') + '</button><button class="btn" data-a="prev">Retour</button>'}).replace('data-a="close"', 'data-a="prev"').replace('class="sheet ', 'style="display:flex;flex-direction:column;min-height:0;flex:1" class="') + '</div></div>';
  }, input: el => { v[el.dataset.f] = el.value; },
  act: n => {
    if (n === 'next') return L.pas < AVG.length - 1 ? va(L.pas + 1) : closeLayer(L);
    if (n === 'prev') return L.pas ? va(L.pas - 1) : closeLayer(L);
  }};
  openLayer(L);
}
