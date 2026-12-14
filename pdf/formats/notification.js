// 507 · format « Notification d'ouverture de droit » France Travail (allocation d'aide au retour à l'emploi, annexes 8 et 10)
// Le courrier est rédigé en phrases (« Le montant de votre allocation journalière nette est de … euros »,
// « Vous êtes indemnisable à partir du … », « N jours de franchise congés payés ») : on cherche ces intitulés et la valeur
// qui les suit (ou qui les précède, pour les franchises). On ne garde que les valeurs du droit.
// Nom, adresse, identifiant France Travail, références et compte bancaire ne sont jamais lus.
//
// Champs rendus : {type: 'ft-notif', debut, fct, cat, ajn, sr, nh, csg, wait, fcp, fsal, fspe, manque: [champs non trouvés]}

const sansAcc = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[   ]/g, ' ').replace(/[’‘`´]/g, "'");
const p2 = n => String(n).padStart(2, '0');
const DATE = /(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})/;
const MOIS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
const DATE_L = new RegExp('\\b(\\d{1,2})(?:er)? (' + MOIS.join('|') + ') (\\d{4})');
const DATE_LG = new RegExp('\\b\\d{1,2}(?:er)? (' + MOIS.join('|') + ') \\d{4}', 'g');
// la première date écrite (« 15/03/2026 » ou « 15 mars 2026 ») → AAAA-MM-JJ
function dateDe(s) {
  const a = s.match(DATE), b = s.match(DATE_L);
  const m = a && (!b || a.index <= b.index) ? [+a[1], +a[2], a[3]] : b ? [+b[1], MOIS.indexOf(b[2]) + 1, b[3]] : null;
  return m && m[0] >= 1 && m[0] <= 31 && m[1] >= 1 && m[1] <= 12 ? m[2] + '-' + p2(m[1]) + '-' + p2(m[0]) : '';
}
// premier nombre d'un bout de texte, sans les dates ni les pourcentages : « 12345,67 euros » ou « 12 345,67 € » → 12345.67
function nombre(s) {
  const t = s.replace(/\d{1,2}[\/.]\d{1,2}[\/.]\d{2,4}/g, ' ').replace(DATE_LG, ' ').replace(/\d+(?:[.,]\d+)?\s*%/g, ' ');
  const m = t.match(/\d{1,3}(?:[ .]\d{3})+(?:,\d+)?(?!\d)|\d+(?:[.,]\d+)?/); if (!m) return null;
  const v = +m[0].replace(/ /g, '').replace(/\.(?=\d{3}(?:\D|$))/g, '').replace(',', '.');
  return isFinite(v) ? v : null;
}

const FT = /France\s+Travail|P[ôo]le\s+emploi/i;
const DROIT = /(salaire\s+de\s+r[ée]f[ée]rence|allocation\s+journali[èe]re|montant\s+journalier)/i;
export const reconnaitLarge = texte => DROIT.test(texte); // importé depuis Admin › France Travail
export const reconnait = texte => FT.test(texte) && /(notification|admission|ouverture\s+de\s+droit|vos\s+droits)/i.test(texte) && DROIT.test(texte) &&
  !/d[ée]claration\s+de\s+situation\s+mensuelle/i.test(texte);

// cherche l'intitulé puis la valeur sur la même ligne (après l'intitulé) ou sur les lignes suivantes
function cherche(L, re, lire, lignes = 2) {
  for (let i = 0; i < L.length; i++) {
    const m = L[i].match(re); if (!m) continue;
    const suite = [L[i].slice(m.index + m[0].length)]; for (let k = 1; k <= lignes; k++) suite.push(L[i + k] || '');
    for (const s of suite) { const v = lire(s); if (v != null && v !== '') return v; }
  }
  return null;
}
// franchises : « N jours de franchise congés payés » (le nombre avant), ou « franchise salaires : N jours » (après, même ligne)
function franchise(T, L, mot) {
  const a = T.match(new RegExp('(\\d{1,3}) ?jours? de franchise (?:au titre des |de |des |sur )?' + mot));
  if (a) return +a[1];
  const v = cherche(L, new RegExp('franchise (?:au titre des |de |des |sur )?' + mot + '\\w*\\s*:?'), s => { const m = s.match(/^\s*(?:de\s+)?(\d{1,3})\s*j/); return m ? +m[1] : null; }, 0);
  return v != null && v < 200 ? v : null;
}

export function extrait(lignes) {
  const L = lignes.map(sansAcc), T = L.join(' ').replace(/\s+/g, ' '), d = {type: 'ft-notif'};
  // les phrases du courrier sont coupées en lignes : on cherche dans le texte recollé
  const phrase = (re, lire) => { const m = T.match(re); return m ? lire(T.slice(m.index + m[0].length, m.index + m[0].length + 80)) : null; };
  const date = s => dateDe(s) || null, aj = s => { const v = nombre(s); return v > 0 && v < 500 ? v : null; };
  d.ajn = phrase(/allocation journaliere nette (?:est )?(?:de |: ?)?/, aj) ?? cherche(L, /(allocation|montant) journali\w+ net\w*|aj net\w*/, aj);
  d.debut = phrase(/indemnisable (?:a partir|a compter) du /, date) ?? phrase(/(debut|point de depart) (de l'|d')?(indemnisation|du droit|de votre droit)\s*:?\s*(?:le |au )?/, date)
    ?? phrase(/(?:indemnisation|allocation|prise en charge) (?:a partir|a compter) du /, date);
  d.fct = phrase(/fin de (?:votre |ton |du )?contrat(?: de travail)?(?: retenue| prise en compte)?(?: du| le|\s*:)?\s*/, date);
  if (!d.fct) { const an = phrase(/date anniversaire(?:, soit le)?\s*:?\s*/, date); if (an) d.fct = (+an.slice(0, 4) - 1) + an.slice(4); } // seule la date anniversaire : fin de contrat = un an avant
  d.sr = phrase(/salaire de reference (?:de |: ?|est de )?/, s => { const v = nombre(s); return v >= 100 ? v : null; });
  d.nh = phrase(/nombre d'heures(?: travaillees| retenues| prises en compte)? (?:de |: ?|est de )?/, s => { const v = nombre(s); return v >= 100 && v < 5000 ? v : null; });
  // annexe : écrite seule (« annexe 8 », « annexe VIII ») ; « annexes VIII et X » (les deux, dans les références) ne dit rien
  const an = T.match(/\bannexe (?:n\W{0,2}\s*)?(8|10|viii|x)\b(?! et)/);
  d.cat = an ? (an[1] === '10' || an[1] === 'x' ? 'artiste' : 'technicien') : null;
  const csg = T.match(/(taux plein|taux reduit|taux median|exoner\w+)[^.]{0,80}(csg|contribution sociale)|(csg|contribution sociale generalisee)[^.]{0,60}(taux plein|taux reduit|taux median|exoner\w+)/);
  const ct = csg ? (csg[1] || csg[4]) : '';
  d.csg = /plein/.test(ct) ? 'plein' : /reduit|median/.test(ct) ? 'reduit' : /exoner/.test(ct) ? 'exo' : null;
  d.wait = /delai d'attente/.test(T) ? (/(pas de|sans|aucun) delai d'attente|delai d'attente[^.]{0,30}(0 jour|non|neant)/.test(T) ? 'non' : 'oui') : null;
  d.fcp = franchise(T, L, 'conges(?: payes)?');
  d.fsal = franchise(T, L, 'salaires?');
  d.fspe = franchise(T, L, 'specifique');
  d.manque = ['debut', 'fct', 'ajn', 'sr', 'nh'].filter(k => d[k] == null);
  return d.ajn == null && d.sr == null && d.debut == null ? null : d;
}
