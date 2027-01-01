'use strict'; // 507 · Arrêts et congés (V22.45) : fiche, tuile de l'Agenda, rappels de l'accueil (calculs : js/moteur/arrets.js ; voir CARTE.md)
// ===================================================================
// FICHE D'UN ARRÊT OU D'UN CONGÉ
// ===================================================================
const akv = (l, v) => '<div class="kv"><span>' + l + '</span><b>' + v + '</b></div>';
const alH = t => '<div class="impal">' + t + '</div>';
const nJ = n => plural(n, 'jour', 'jours');
const motDe = a => a.type === 'maladie' || a.type === 'at' ? 'l\'arrêt' : 'le congé';
// champs obligatoires : type, premier et dernier jour ; un versement saisi demande sa date
function arretMiss(a) {
  const m = [];
  if (!a.start) m.push('premier jour');
  if (!a.end) m.push('dernier jour'); else if (a.start && a.end < a.start) m.push('dernier jour (il est avant le premier)');
  if ((a.ijs || []).some(v => num(v.net) + num(v.pas) > 0 && !has(v.d))) m.push('date du versement');
  return m;
}
function ficheArret(a) { return arretDatesH(a) + (a.start && a.end && a.end >= a.start ? arretDroitsH(a) + arretIjH(a) + arretFaireH(a) : ''); }
function arretDatesH(a) {
  const dt = (k, l) => '<div class="fld"><label for="f-a' + k + '">' + l + '</label><input id="f-a' + k + '" type="date" class="inp" data-f="' + k + '" value="' + esc(a[k]) + '"></div>';
  let o = '<div class="card"><div class="g2">' + dt('start', 'Premier jour') + dt('end', 'Dernier jour') + '</div>';
  if (a.type === 'maladie') o += '<label class="chk"><input type="checkbox" data-f="ald"' + (a.ald ? ' checked' : '') + '> Affection longue durée (ALD)</label>'; // V23.6 une case, plus un type à part
  o += '<div class="lbl" style="margin:12px 0 6px">Indemnisé par</div>' + segH('indem', [['', 'Sécurité sociale'], ...(a.type === 'maternite' ? [['audiens', 'Audiens']] : []), ['non', 'Personne']], indemDe(a), 'data-a="fset"').replace('class="seg"', 'class="seg segl"');
  if (a.type === 'maladie' && indemDe(a) !== 'non') o += '<div class="fld" style="margin-top:12px"><label for="f-aca">Jours de carence</label><input id="f-aca" class="inp" inputmode="numeric" data-f="carence" value="' + esc(a.carence) + '" placeholder="3">' + douteH(a.carence) + '<div class="hint">' + (a.ald ? '3 pour le premier arrêt lié à l\'ALD, puis 0 pendant 3 ans.' : '3 en général, 0 si l\'arrêt en prolonge un autre.') + '</div></div>';
  return o + '</div>';
}
// effet sur les 507 h, la période, le salaire de référence et l'allocation
function arretDroitsH(a) {
  const x = arretEffet(a), non = indemDe(a) === 'non', hx = x.h - Math.min(x.h, x.c); let al = '';
  let o = '<div class="card"><h3>Ce que ça change pour tes droits</h3>';
  o += akv('Heures ajoutées pour les 507 h' + (x.h ? ' (' + nJ(x.h).replace(' ', '&nbsp;') + '&nbsp;×&nbsp;5&nbsp;h)' : ''), x.h ? '+' + fN(x.heures) + ' h' : '0 h');
  o += akv('Période de 12 mois', x.n ? 'allongée de ' + nJ(x.n) : 'inchangée');
  if (x.x) o += akv('Salaire de référence', 'recalculé');
  o += akv('Sans allocation France Travail', nJ(x.tot));
  if (a.type === 'naissance') al += alH('L\'effet de ce congé sur les 507 h n\'est pas précisé dans les règles officielles (il existe depuis juillet 2026). Aucune heure n\'est comptée : demande à France Travail.');
  else {
    if (non && x.hors) al += alH('Sans indemnisation, ' + nJ(x.hors) + ' hors contrat ne ' + (x.hors > 1 ? 'comptent' : 'compte') + ' pas : ni heures, ni période allongée.');
    if (isAld(a) && !non && x.hors && !x.x) al += alH('ALD hors contrat : 5 h par jour seulement si un droit était déjà ouvert avant l\'arrêt. Aucun droit enregistré à cette date : l\'arrêt allonge seulement la période.');
    if (x.dbl) al += alH(nJ(x.dbl) + ' déjà ' + (x.dbl > 1 ? 'comptés' : 'compté') + ' par un autre arrêt : un jour ne compte qu\'une fois.');
    if (!x.suivi && (hx || x.n)) al += alH('Ces jours comptent si un contrat suit ' + motDe(a) + '. Aucun contrat après le ' + fDM(a.end) + ' pour l\'instant.');
  }
  return o + al + '</div>';
}
// estimation (avec la condition d'accès) et versements reçus
function arretIjH(a) {
  if (indemDe(a) === 'non') return '';
  const E = ijEst(a), V = ijVers(a), B = E.B, n = arretFin(a) - D(a.start) + 1, h = v => fN(Math.floor(v)), parts = new Set(V.map(v => ijPart(a, v.d))), att = Object.values(E.mois).reduce((t, v) => t + v, 0), som = k => r2(V.reduce((t, v) => t + v[k], 0));
  let o = '<div class="card"><h3>Indemnités</h3>';
  if (E.ok && E.j) o += akv('Par jour, avant impôt' + ((a.type === 'at' && n > 28) || (a.type === 'naissance' && n > ymDays(ymOf(a.start))) ? ', au début' : ''), '~' + fE(E.jour, 2)) + akv('Pour ' + plural(E.j, 'jour payé', 'jours payés'), '~' + fE(E.net));
  if (indemDe(a) === 'audiens') o += '<div class="sub">Allocation maternité d\'Audiens, si la Sécurité sociale ne t\'indemnise pas : ' + fE(IJ_AUDIENS, 2) + ' brut par jour.</div>';
  else if (!B) o += alH('Aucun contrat enregistré dans l\'année avant ' + motDe(a) + ' : pas d\'estimation.');
  else if (a.type === 'at') o += '<div class="sub">Accident du travail : aucune condition d\'heures.</div>';
  else if (B.ok) o += '<div class="sub">Condition remplie d\'après tes contrats : ' + (B.h3 >= 150 ? h(B.h3) + ' h sur 3 mois (150 demandées)' : B.h12 >= 600 ? h(B.h12) + ' h sur 12 mois (600 demandées)' : 'salaires suffisants') + '.</div>' + (a.type === 'maladie' && n > 182 && !B.an ? alH('Au-delà de 6 mois d\'arrêt, il faut 600 h sur 12 mois : l\'estimation s\'arrête à 6 mois.') : '');
  else o += alH('Condition pas remplie d\'après tes contrats : ' + h(B.h3) + ' h sur 3 mois (150 demandées) et ' + h(B.h12) + ' h sur 12 mois (600 demandées). Aucune estimation n\'est comptée. Si personne ne t\'indemnise, choisis « Personne » plus haut.');
  o += '<hr class="sep"><div class="lbl" style="margin-bottom:6px">Versements reçus</div>';
  const mt = (i, k, l, v) => '<div class="fld"><label for="f-ij' + k + i + '">' + l + '</label><input id="f-ij' + k + i + '" class="inp" inputmode="decimal" data-f="ij.' + i + '.' + k + '" value="' + esc(v || '') + '">' + douteH(v) + '</div>';
  (a.ijs || []).forEach((v, i) => {
    o += '<div class="ijv"><div class="row" style="align-items:flex-end"><div class="fld sp"><label for="f-ijd' + i + '">Date du versement</label><input id="f-ijd' + i + '" type="date" class="inp" data-f="ij.' + i + '.d" value="' + esc(v.d || '') + '"></div><button class="ib" style="margin-bottom:12px" data-a="ijDel" data-i="' + i + '" aria-label="Supprimer ce versement">' + I.trash + '</button></div>';
    o += ijPart(a, v.d) || has(v.pas) ? '<div class="g2">' + mt(i, 'net', 'Montant reçu (€)', v.net) + mt(i, 'pas', 'Impôt déjà retenu (€)', v.pas) + '</div></div>' : mt(i, 'net', 'Montant reçu (€)', v.net) + '</div>'; // versement non imposable (ALD avant 2026) : pas d'impôt
  });
  o += '<button class="btn o w" data-a="ijAdd">+ Ajouter un versement</button>';
  if (V.length) o += '<div style="margin-top:10px">' + akv('Total reçu', fE(som('ap'), 2)) + (som('pas') ? akv('Impôt déjà retenu', fE(som('pas'), 2)) : '') + akv('Net imposable' + (parts.size === 1 && parts.has(.5) ? ' (la moitié)' : ''), som('ni') ? '~' + fE(som('ni')) : 'non imposable') + (att > 1 ? akv('Encore attendu', '~' + fE(att)) : '') + '</div>';
  else if (E.ok && E.j) o += '<div class="sub" style="margin-top:8px">Tant qu\'aucun versement n\'est saisi, l\'estimation est comptée dans Revenus et Impôts, avec « ~ ».</div>';
  return o + '</div>';
}
// démarches auprès de France Travail (francetravail.fr) : déclarer l'arrêt, puis réinscription ou retour dans les 5 jours
function arretFaireH(a) {
  const q = arretRepr(a), chk = (k, l, s) => '<label class="chk"><input type="checkbox" data-f="' + k + '"' + (a[k] ? ' checked' : '') + '> ' + l + '</label>' + (a[k] ? '' : '<div class="sub" style="margin:-6px 0 8px 30px">' + s + '</div>'), lim = fDM(DS(arretFin(a) + 5));
  let o = '<div class="card"><h3>À faire</h3>' + (!a.decl && arretDecl(a) ? '<div class="sub">✓ Déclaré à France Travail à l\'actualisation.</div>' : chk('decl', (motDe(a) === 'le congé' ? 'Congé déclaré' : 'Arrêt déclaré') + ' à France Travail', naissLim(a) != null ? 'Au plus tard le ' + fDn(naissLim(a)) + ' (' + (D(a.start) - naissLim(a) === 15 ? '15 jours' : '1 mois') + ' avant). L\'allocation s\'arrête pendant le congé : prévenir évite un trop-perçu.' : 'Dans ton espace personnel, ou à l\'actualisation du mois.'));
  if (a.type === 'naissance') o += '<div class="sub">Le congé lui-même se demande au plus tard la veille, sur demarche.numerique.gouv.fr.</div>';
  if (q === 'arret') o += chk('reins', 'Réinscription à France Travail', 'Arrêt de plus de 15 jours : à faire au plus tard le ' + lim + ' (5 jours après la fin).');
  if (q === 'conge') o += chk('reins', 'Fin du congé signalée à France Travail', 'Au plus tard le ' + lim + ' (5 jours après la fin).');
  return o + '</div>';
}
function arretInput(a, k, v) { const [, i, f] = k.split('.'), x = a.ijs[+i]; if (x) x[f] = v; }
// à l'enregistrement : les champs d'un contrat sont vidés, les versements vides retirés
function arretNet(a) {
  const b = blankAct(a.type), garde = ['id', 'type', 'start', 'end', 'note', 'carence', 'ald', 'indem', 'ijs', 'decl', 'reins'];
  for (const k of Object.keys(b)) if (!garde.includes(k)) a[k] = b[k];
  if (a.type !== 'maladie') { a.carence = ''; a.ald = false; }
  a.indem = indemDe(a); a.per = ymOf(a.start);
  a.ijs = (a.ijs || []).filter(v => has(v.d) || has(v.net) || has(v.pas)).sort((x, y) => (x.d || '') < (y.d || '') ? -1 : 1);
}

// ---------- Agenda ----------
// « du 3 au 20/12 », « du 24/11 au 18/12 »
function arretPh(a) { const f = DS(arretFin(a)); return f === a.start ? 'le ' + fDM(f) : 'du ' + (ymOf(f) === ymOf(a.start) ? jour1(+a.start.slice(8, 10)) : fDM(a.start)) + ' au ' + fDM(f); }
function arretChips(a) {
  const x = arretEffet(a), E = ijEst(a), recu = r2(ijVers(a).reduce((t, v) => t + v.ap, 0)), att = Object.values(E.mois).reduce((t, v) => t + v, 0), p = (c, t) => '<span class="pill ' + c + '">' + t + '</span>', L = [];
  L.push(x.h ? p('ok', '+' + fN(x.heures) + ' h pour les 507 h') : x.n ? p('', 'période allongée de ' + nJ(x.n)) : p('', '0 h pour les 507 h'));
  if (indemDe(a) === 'non') L.push(p('amb', 'non indemnisé'));
  if (recu) L.push(p('ok', 'indemnités ' + fE(recu) + ' ✓'));
  if (att > 1) L.push(p('', (recu ? 'encore ' : 'indemnités ') + '~' + fE(att)));
  return L;
}

// ---------- Accueil : un rappel (arretRappels) = une page du carrousel ----------
function arretCarH({a, k, lim}) {
  const cg = arretRepr(a) === 'conge', tard = lim != null && TODAY > lim, decl = k === 'decl';
  const que = decl && lim != null ? (tard ? 'La date limite était le ' + fDM(DS(lim)) + ' : préviens France Travail au plus vite.' : 'Préviens France Travail au plus tard le ' + fDM(DS(lim)) + ' : ton allocation s\'arrête pendant ce congé.') : decl ? 'Déclare-le dans ton espace personnel France Travail, ou à l\'actualisation du mois.' : tard ? 'Le délai de 5 jours est passé depuis le ' + fDM(DS(lim)) + ' : fais-le au plus vite.' : (cg ? 'Préviens France Travail que ton congé est terminé' : 'Arrêt de plus de 15 jours : réinscris-toi') + ', au plus tard le ' + fDM(DS(lim)) + '.';
  return bandH('ft', 'France Travail') + '<div class="bdc"><div class="bdt">' + (decl ? 'À déclarer à France Travail' : cg ? 'Fin de congé à signaler' : 'Réinscription à France Travail') + '</div><div class="jct"><div class="vb arr"></div><div style="min-width:0;flex:1"><b>' + typeNom(a) + '</b><div class="sub">' + capF(arretPh(a)) + '. ' + que + '</div></div></div>'
    + '<button class="btn p w" data-a="arretOk" data-id="' + esc(a.id) + '" data-k="' + k + '">C\'est fait</button><div style="text-align:center"><a class="lnk" style="display:inline-block;margin-top:8px" data-a="open" data-id="' + esc(a.id) + '">Voir ' + motDe(a) + ' ›</a></div></div>';
}
