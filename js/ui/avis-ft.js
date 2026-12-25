'use strict'; // 507 · Interface : où lire les 3 cases de l'avis de paiement France Travail (V24.14) (voir CARTE.md)
// ===================================================================
// « ? » DES CHAMPS DE L'AVIS DE PAIEMENT (openFtAvis) : une bulle par champ, avec l'image de la case à lire sur un spécimen
// ===================================================================
// case de openFtAvis → colonne du tableau « Allocations dues » de l'avis, et ligne sous l'image
const AVQ = {j: [0, ''], n: [5, ' Ne prends pas le «&nbsp;Montant net social&nbsp;».'], p: [4, '']};
// bouton placé dans le champ, à droite : l'intitulé garde toute sa ligne
const avisQ = (k, l) => '<button type="button" class="qbtn avq" data-av="' + k + '" aria-label="Aide : ' + l + '">?</button>';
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
// partie droite du tableau, colonne et case à lire
function avisZoom(i) {
  const x = AVX2[i], w = AVX2[i + 1] - x;
  return '<svg viewBox="564 692 370 184" role="img" aria-label="Allocations dues, colonne ' + AVH[i].join(' ') + ' : ' + AVV[i] + '">' + avisDoc() + '<rect x="' + x + '" y="722" width="' + w + '" height="148" fill="#2346D9" fill-opacity=".13"/><rect x="' + (x - 3) + '" y="830" width="' + (w + 6) + '" height="43" rx="8" fill="none" stroke="#2346D9" stroke-width="3.5"/></svg>';
}
// contenu de la bulle (ouverte par aide.js, comme celles des autres champs)
const avisBulle = k => '<div class="avspec">' + avisZoom(AVQ[k][0]) + '</div><div class="avl">Sur ton avis, tableau du bas, à droite.' + AVQ[k][1] + '</div>';
