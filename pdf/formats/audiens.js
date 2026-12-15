// 507 · format « Congés Spectacles » Audiens : état récapitulatif des paiements et attestations de paiement
// Un même PDF contient souvent un état récapitulatif (une ligne par attestation, une ligne TOTAL, puis « Montants nets ») et
// une attestation de paiement par statut (cadre, non cadre…), chacune suivie de la liste des activités.
// On garde un seul relevé, celui du paiement entier : date de règlement, brut, net avant impôt, net imposable (somme des
// attestations), net payé. Sans récapitulatif (une seule attestation), on prend ses montants.
// Nom, adresse, numéros (sécurité sociale, immatriculation), compte bancaire et liste des activités ne sont jamais lus.
//
// Champs rendus : {type: 'cs', d, brut, net, nimp, netap, src: {champ: [montants additionnés]}, manque: [champs non trouvés]}

const sansAcc = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[   ]/g, ' ');
const p2 = n => String(n).padStart(2, '0');
const DATE = /(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})/;
const dateDe = s => { const m = String(s || '').match(DATE); return m && +m[2] >= 1 && +m[2] <= 12 && +m[1] >= 1 && +m[1] <= 31 ? m[3] + '-' + p2(m[2]) + '-' + p2(m[1]) : null; };
const r2 = x => Math.round(x * 100) / 100;
// montants à deux décimales d'une ligne, dans l'ordre : « 1 234,50 1 234,50 5,00 300,10 934,40 » → [1234.5, 1234.5, 5, 300.1, 934.4]
function montants(s) {
  const t = String(s || '').replace(/\d{1,2}[\/.]\d{1,2}[\/.]\d{2,4}/g, ' ');
  return (t.match(/(?<![\d,])\d{1,3}(?: \d{3})+,\d{2}(?!\d)|(?<![\d,])\d*,\d{2}(?!\d)/g) || []).map(x => +x.replace(/ /g, '').replace(',', '.'));
}
const dernier = s => { const a = montants(s); return a.length ? a[a.length - 1] : null; };

// importé depuis Admin › Congés Spectacles : un document de congés qui n'est pas un bulletin de salaire (ceux-ci ont une ligne de cotisation « Congés Spectacles »)
export const reconnaitLarge = texte => reconnait(texte) || (/cong[ée]s\s+spectacles?/i.test(texte) && /(net|brut)/i.test(texte) && !/bulletin\s+de\s+(paie|salaire)|salaire\s+de\s+base/i.test(texte));
export const reconnait = texte => /(paiements\s+cong[ée]s\s+saison|montant\s+brut\s+indemnit[ée]|activit[ée]s\s+ouvrant\s+droit\s+[àa]\s+indemnit[ée]|r[ée]capitulatif\s+des\s+attestations)/i.test(texte) ||
  (/audiens/i.test(texte) && /cong[ée]s\s+spectacles?/i.test(texte) && /attestation\s+de\s+paiement/i.test(texte) && !/salaire\s+de\s+base/i.test(texte));

// « Prélèvement à la source  base  taux  montant » : le montant est le 3e nombre (taux et montant peuvent être « 0 » sans décimales)
function prel(l) {
  const m = l.match(/prelevement a la source\s*/); if (!m) return null;
  const n = (l.slice(m.index + m[0].length).match(/\d{1,3}(?: \d{3})+(?:,\d+)?|\d+(?:,\d+)?/g) || []).map(x => +x.replace(/ /g, '').replace(',', '.'));
  return n.length >= 3 ? n[2] : n.length === 1 ? n[0] : null;
}
// première ligne qui porte l'intitulé et un montant après lui, sur la même ligne
const ligne = (L, re) => { for (const l of L) { const m = l.match(re); if (m) { const v = dernier(l.slice(m.index + m[0].length)); if (v != null) return v; } } return null; };

export function extrait(lignes) {
  const L = lignes.map(sansAcc), d = {type: 'cs'};
  for (const l of L) { const m = l.match(/regle le\s*:?\s*/); if (m) { const x = dateDe(l.slice(m.index)); if (x) { d.d = x; break; } } }
  if (!d.d) for (const l of L) { const m = l.match(/^\s*(\d{1,2}\/\d{1,2}\/\d{4})\s+(?:virement|cheque)\b/); if (m && dateDe(m[1])) { d.d = dateDe(m[1]); break; } } // ancien modèle : « Réglé le … par » sur une ligne, la date et le mode sur une autre
  if (!d.d) for (const l of L) { const m = l.match(/(?:date (?:de|du) (?:paiement|reglement|versement|virement)|paye le|verse le)\s*:?\s*/); if (m && dateDe(l.slice(m.index))) { d.d = dateDe(l.slice(m.index)); break; } }
  // récapitulatif : ligne TOTAL (brut, brut abattu, jours, cotisations, net avant impôt, puis impôts et cotisations patronales à droite)
  const tot = L.map(l => /^\s*total\b/.test(l) ? montants(l) : []).find(a => a.length >= 5); // jamais le « cumul annuel » (toute l'année)
  const recap = L.some(l => /recapitulatif des attestations|etat recapitulatif/.test(l));
  d.net = ligne(L, /net a payer avant impots?/);
  d.netap = ligne(L, /net a payer total|net (?:a payer )?apres (?:impots?|prelevement)|net paye/);
  d.brut = tot ? tot[0] : ligne(L, /montant brut (?:de l')?indemnite/);
  if (tot && d.net == null) d.net = tot[4];
  // ancien modèle (avant le prélèvement à la source) : « NET A PAYER € : » sans montant sur sa ligne ; le montant est seul sur
  // une ligne et vaut le brut moins les charges salariales (un des montants de « TOTAL DES CHARGES »), où qu'il soit
  if (d.net == null) d.net = ligne(L, /net a payer(?! avant| total| apres)\s*(?:€\s*)?:?/); // « NET A PAYER € : 20,14 » sur une ligne
  if (d.net == null && d.brut != null && L.some(l => /net a payer/.test(l))) {
    const ch = L.filter(l => /^\s*total des charges\b/.test(l)).flatMap(montants);
    const tous = L.filter(l => !/^\s*total des charges\b/.test(l)).flatMap(montants); // le montant peut partager sa ligne avec d'autres (cumuls, année)
    d.net = tous.find(v => v > 0 && v < d.brut && ch.some(c => Math.abs(d.brut - c - v) < .015)) ?? null;
  }
  // net imposable : un par attestation, additionnés (le récapitulatif ne le donne pas)
  const ni = L.map(l => /^\s*net imposable\b(?! cumul)/.test(l) ? dernier(l) : null).filter(x => x != null);
  if (ni.length) d.nimp = r2(ni.reduce((a, b) => a + b, 0));
  if (ni.length > 1) d.src = {nimp: ni}; // champ rempli par une somme : la visionneuse montre chaque montant additionné
  if (d.netap == null && d.net != null) { // net payé = net avant impôt − impôt
    let pas = recap ? ligne(L, /^\s*impots?\b(?! sur)/) : null;
    if (pas == null) { const ps = L.map(prel).filter(x => x != null); if (ps.length) pas = r2(ps.reduce((a, b) => a + b, 0)); }
    if (pas != null && (pas < 0 || pas > d.net)) pas = null; // lu de travers
    if (pas != null) d.netap = r2(d.net - pas);
    else if (!L.some(l => /prelevement a la source|impots? sur le revenu/.test(l))) d.netap = d.net; // avant le PAS : net à payer = net payé
  }
  d.manque = ['d', 'brut', 'net', 'netap'].filter(k => d[k] == null);
  return d.brut == null && d.net == null && d.netap == null ? null : d;
}
