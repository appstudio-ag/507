// 507 · format « Justificatif de déclaration de situation mensuelle » (France Travail)
// Le justificatif téléchargé après l'actualisation liste, pour chaque activité salariée :
//   <employeur> / Activité pour un employeur / Du 03 mars 2027 au 04 mars 2027 /
//   Vous avez travaillé 16 h pour un montant de 480 € brut   (+ éventuellement « Activité connue de France Travail »)
// puis « Total des activités · 4 pour un employeur 52 h / 1830 € », qui sert de contrôle.
// On ne garde que ces champs : le nom, l'identifiant et le reste du document sont ignorés.

const MOIS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
const sansAcc = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const p2 = n => String(n).padStart(2, '0');
const moisN = m => MOIS.indexOf(sansAcc(m)) + 1;
const iso = (j, m, a) => { const mm = typeof m === 'number' ? m : /^\d+$/.test(m) ? +m : moisN(m); return mm >= 1 && mm <= 12 && +j >= 1 && +j <= 31 && +a > 2000 ? a + '-' + p2(mm) + '-' + p2(+j) : ''; };
const nb = s => { const t = String(s || '').replace(/[\s  ]/g, '').replace(',', '.'); return t && isFinite(+t) ? +t : null; };

const BRUIT = /^(V\d+(\.\d+)*\s*)?(Page\s*\d+\s*\/\s*\d+)?$/i;            // « V22.12 Page 1/5 »
const CONNUE = /Activit[ée]\s+connue(?:\s+de)?(?:\s+France)?(?:\s+Travail)?/i;                     // pastille : déjà transmise par l'employeur
const PASTILLE = /(?:\bAc\w{0,3}vit[ée]\s+)?\bconnue\s+de\s+France(?:\s+Travail)?/gi;
const COMPLETEE = /Les informations sont compl[ée]t[ée]es\.?/i;
const DEBUT = /^Activit[ée]\s+(?!connue)([a-zà-ÿ]{3,}.*)$/i;                             // « Activité pour un employeur », ou un autre type d'activité
const DATES = /Du\s+(\d{1,2})(?:er)?\s+([a-zéèêëûüôîïàâç]+|\d{1,2})\s+(\d{4})\s+au\s+(\d{1,2})(?:er)?\s+([a-zéèêëûüôîïàâç]+|\d{1,2})\s+(\d{4})/i;
const DATES_N = /Du\s+(\d{1,2})\/(\d{1,2})\/(\d{4})\s+au\s+(\d{1,2})\/(\d{1,2})\/(\d{4})/i;
const TRAVAIL = /(?:travaill[ée]|effectu[ée])\s+[\s\S]*?montant\s+de\s+(\d[\d\s.]*(?:,\d{1,2})?)\s*(?:€|\[\]|brut\b|(?=\s+[A-Za-zÀ-ÿ])|$)/i; // V22.21 € parfois mal lu sur une image // V22.20 « travaillé 6h et effectué 17 cachet(s) », « effectué 1 cachet(s) »
const HEURES = /travaill[ée]\s+([\d\s.,]+?)\s*(?:h\b|heures?)/i, CACHETS = /([\d\s.,]+?)\s*cachets?(?:\(s\))?/i;

export const reconnait = texte => (/d[ée]claration\s+de\s+situation\s+mensuelle/i.test(texte) && /France\s+Travail|P[ôo]le\s+emploi/i.test(texte)) ||
  (/Activit[ée]\s+pour\s+un\s+employeur/i.test(texte) && /Vous\s+avez\s+travaill/i.test(texte)); // ou une capture d'une partie de la liste

export function extrait(lignes) {
  const L = lignes.map(l => String(l).trim()).filter(l => l && !BRUIT.test(l));
  const tout = L.join('\n');
  const doc = {type: 'ft-dsm', titre: 'Déclaration France Travail', mois: '', valideLe: '', paiementLe: '', contrats: [], autres: [], total: null};
  let m = tout.match(/pour\s+le\s+mois\s+de\s+([a-zéèêûôîàç]+)\s+(\d{4})/i);
  if (m && moisN(m[1])) doc.mois = m[2] + '-' + p2(moisN(m[1]));
  m = tout.match(/valid[ée]e?\s+le\s+(\d{2})\/(\d{2})\/(\d{4})/i); if (m) doc.valideLe = iso(m[1], m[2], m[3]);
  m = tout.match(/paiement\s+le\s+(\d{2})\/(\d{2})\/(\d{4})/i); if (m) doc.paiementLe = iso(m[1], m[2], m[3]);

  // partie « 1 - Activités », jusqu'au total ou à la partie suivante
  let i0 = L.findIndex(l => /^1\s*-\s*Activit/i.test(l)); // absent sur une capture d'une partie de la liste : -1
  let i1 = L.findIndex((l, i) => i > i0 && (/^Total des activit/i.test(l) || /^2\s*-\s*/.test(l))); if (i1 < 0) i1 = L.length;
  const blocs = []; let cur = null;
  for (let i = i0 + 1; i < i1; i++) {
    let l = L[i];
    if (CONNUE.test(l)) { if (cur) cur.connue = true; l = l.replace(CONNUE, '').trim(); if (!l) continue; }
    const d = l.match(DEBUT);
    if (d && i > i0 + 1) {
      // la ligne d'avant est le nom de l'employeur (elle a été rangée dans le bloc précédent : on l'en retire)
      let emp = L[i - 1];
      if (CONNUE.test(emp)) emp = emp.replace(CONNUE, '').trim();
      if (cur && cur.l.length && cur.l[cur.l.length - 1] === L[i - 1]) cur.l.pop();
      if (!emp || COMPLETEE.test(emp) || /^Vous avez d[ée]clar/i.test(emp) || DATES.test(emp) || TRAVAIL.test(emp)) emp = '';
      cur = {emp, nature: d[1].trim(), l: [], connue: false}; blocs.push(cur);
      continue;
    }
    if (cur) cur.l.push(l);
  }
  for (const b of blocs) {
    let t = b.l.join(' ').replace(COMPLETEE, ' ');
    if (PASTILLE.test(t)) { b.connue = true; t = t.replace(PASTILLE, ' '); } // V22.21 image : la pastille peut couper la phrase
    const salarie = /pour un employeur/i.test(b.nature);
    let dm = t.match(DATES), du = '', au = '';
    if (dm) { du = iso(dm[1], dm[2], dm[3]); au = iso(dm[4], dm[5], dm[6]); }
    else if ((dm = t.match(DATES_N))) { du = iso(dm[1], +dm[2], dm[3]); au = iso(dm[4], +dm[5], dm[6]); }
    const w = t.match(TRAVAIL);
    if (!salarie || !b.emp || !du || !w) { doc.autres.push({emp: b.emp, nature: b.nature, du, au}); continue; }
    const zone = t.slice(0, w.index + w[0].length), hm = zone.match(HEURES), cm = zone.match(CACHETS);
    doc.contrats.push({emp: b.emp, du, au: au && au >= du ? au : du, heures: hm ? nb(hm[1]) : null, cachets: cm ? nb(cm[1]) : null, brut: nb(w[1]), connue: b.connue}); // heures et cachets peuvent être tous les deux présents
  }
  // total du document, pour contrôler la lecture
  const tot = L.slice(i1).join(' ').match(/(\d+)\s+pour un employeur\s+([\d\s.,]+?)\s*h\s*\/\s*([\d\s.,]+?)\s*€/i);
  if (tot) doc.total = {n: +tot[1], heures: nb(tot[2]), brut: nb(tot[3])};
  if (!doc.mois && doc.contrats.length) doc.mois = doc.contrats[0].du.slice(0, 7);
  return doc.contrats.length || doc.autres.length || doc.total ? doc : null;
}
