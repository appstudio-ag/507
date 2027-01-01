'use strict'; // 507 · Bouton « + » : nouveau contrat ou import d'un document ; bulletin dont le contrat n'est pas certain (voir CARTE.md)
// ===================================================================
// MENU DU « + » (V24.72) : une seule entrée pour tous les documents, 507 reconnaît lequel c'est (pdfRead)
// ===================================================================
function openPlus() {
  const bt = (a, ic, t, s) => '<button class="pimp" data-a="' + a + '">' + ic + '<span class="sp"><b>' + t + '</b><span>' + s + '</span></span></button>';
  const L = {kind: 'plus', html: () => '<div class="plm"><div class="plf" data-a="close"></div><div class="plb" role="dialog" aria-label="Ajouter">' +
      bt('plCtt', I.cal, 'Nouveau contrat', 'Ou une facture, un arrêt, un congé') + bt('plImp', I.doc, 'Importer un document', 'Bulletin, France Travail, Congés Spectacles') + '</div></div>',
    act: n => {
      if (n !== 'plCtt' && n !== 'plImp') return;
      const de = n === 'plImp' && pdfTactile() && !RM() ? L.el.querySelector('.plb').getBoundingClientRect() : null; // V24.74 le menu s'agrandit en fenêtre
      L.vers = !!de; closeLayer(L);
      if (n === 'plImp') return pdfPick({uni: true, de});
      if (!RM()) FXFROM = plusPt();
      openFiche(null);
    }};
  openLayer(L);
}
// document que 507 ne sait pas lire : dire lesquels il lit, et où saisir l'avis de paiement
function impInconnu(nom) {
  const li = t => '<li style="margin:0 0 4px">' + t + '</li>';
  const L = {fen: '#nav .plus', html: () => '<div class="sheet dlg"><div class="box">' + sheet({title: 'Document non reconnu', sub: esc(nom),
      body: '<div style="margin:0 0 6px"><b>507 sait lire :</b></div><ul style="margin:0 0 14px;padding-left:20px">' + li('un bulletin de salaire') + li('le justificatif de déclaration mensuelle de France Travail') + li('la notification de droits France Travail') + li('l\'attestation de paiement Congés Spectacles') + '</ul>' +
        '<div class="sub" style="margin:0 0 14px">Un <b>avis de paiement France Travail</b> se saisit à la main : dans l\'Agenda, choisis le mois indemnisé, puis touche la carte France Travail.</div>' +
        '<button class="btn p w" data-a="iuAutre">Choisir un autre document</button><button class="btn w s" style="margin-top:8px" data-a="close">Fermer</button>'}).replace('class="sheet ', 'style="display:flex;flex-direction:column;min-height:0;flex:1" class="') + '</div></div>',
    act: n => { if (n !== 'iuAutre') return; closeLayer(L); pdfPick({uni: true}); }};
  openLayer(L);
}
// ===================================================================
// QUEL CONTRAT CE BULLETIN PAIE-T-IL ? (V24.72) : bulOpen passe par ici quand bulMatch n'est pas certain (ni le nom ni le SIRET aux mêmes jours)
// ===================================================================
// même bulletin déjà lu dans un contrat noté sous un autre nom : mêmes nets, aux mêmes jours
const bulDeja = c => c.pasDeja || !c.du || c.netpaye == null ? null : S.acts.find(a => a.type === 'emploi' && !isAE(a) && a.docs && a.docs.bulletin && !isPaidElsewhere(a) && a.start <= c.au && (a.end || a.start) >= c.du &&
  has(a.netpaye) && Math.abs(num(a.netpaye) - c.netpaye) < .005 && (c.netimp == null || !has(a.netimp) || Math.abs(num(a.netimp) - c.netimp) < .005)) || null;
const bulEcart = (a, c) => Math.max(0, D(c.du) - D(a.end || a.start), D(a.start) - D(c.au)); // jours entre le contrat et la période du bulletin
// contrats sans bulletin qui pourraient être payés par celui-ci, le plus probable d'abord ; dit : ce qui correspond
function bulProches(c) {
  const connu = !!(c.emp && empKnown(c.emp)), P = [];
  for (const a of S.acts) {
    if (a.type !== 'emploi' || isAE(a) || !a.start || isPaidElsewhere(a) || bulSaisi(a) || (a.docs && a.docs.bulletin)) continue;
    const S1 = empSirets(a.emp), emp = !!c.emp && empSame(a.emp, c.emp);
    if (!emp && c.siret && S1.length && !S1.some(s => s.slice(0, 9) === c.siret.slice(0, 9))) continue; // une autre entreprise, c'est sûr
    const br = brutOf(a), h = heuresOf(a) + 12 * num(a.cachets), brut = c.brut != null && Math.abs(br - c.brut) <= 1, heures = c.heures > 0 && Math.abs(h - c.heures) < .05;
    const dates = !!c.du && a.start === c.du && (a.end || a.start) === c.au, ec = c.du ? bulEcart(a, c) : 0;
    // même nom : jusqu'à 7 jours d'écart (dates mal saisies) ; nom jamais vu : 3 jours ; nom déjà utilisé pour d'autres contrats : il faut le même brut ou les mêmes dates
    if (c.du ? !(emp ? ec <= 7 : ec <= 3 && (!connu || brut || dates)) : !(emp || brut)) continue;
    const dit = [emp && 'même employeur', dates && 'mêmes dates', brut && 'même brut', heures && 'mêmes heures'].filter(Boolean);
    P.push({a, dit, pt: (emp ? 3 : 0) + (dates ? 2 : 0) + (brut ? 2 : 0) + (heures ? 1 : 0) + (c.brut > 0 ? Math.max(0, 1 - Math.abs(br - c.brut) / c.brut) : 0) - ec * .1});
  }
  return P.sort((x, y) => y.pt - x.pt || (x.a.start < y.a.start ? 1 : -1));
}
function bulChoix(c, P) {
  const an = s => ' ' + s.slice(0, 4), q = (h, ca) => [h > 0 && fH(h) + ' h', ca > 0 && plural(ca, 'cachet')].filter(Boolean);
  const dt = a => (joursFlous(a) ? 'Du ' + fDM(a.start) + ' au ' + fDM(a.end) : datesPhrase(dayList(a), ymOf(a.start), true, true)) + an(a.end || a.start);
  const per = !c.du ? 'Dates non trouvées' : c.du === c.au ? 'Le ' + fD(c.du) : 'Du ' + fD(c.du) + ' au ' + fD(c.au);
  const L = {fen: '#nav .plus', html: () => '<div class="sheet dlg"><div class="box">' + sheet({title: 'Quel contrat ce bulletin paie-t-il ?', sub: c.sur > 1 ? 'Bulletin ' + c.n + ' sur ' + c.sur : '',
      body: '<div class="bchb"><b>' + esc(c.emp || 'Employeur non trouvé') + '</b><span>' + [per, ...q(c.heures, c.cachets), c.brut != null && fE(c.brut, 2) + ' brut'].filter(Boolean).join(' · ') + '</span></div>' +
        '<div class="sub" style="margin:12px 2px 10px">507 n\'est pas certain du contrat. Choisis-le :</div>' +
        P.map(({a, dit}, i) => { const t = [i || P.length < 2 ? '' : 'le plus proche', ...dit].filter(Boolean).join(', '); return '<button class="pimp bch' + (i ? '' : ' un') + '" data-a="bcOui" data-id="' + esc(a.id) + '">' + I.cal + '<span class="sp"><b>' + esc(a.emp || 'Sans employeur') + '</b><span>' + [dt(a), ...q(heuresOf(a), num(a.cachets)), brutOf(a) > 0 && fE(brutOf(a), 2) + ' brut'].filter(Boolean).join(' · ') + '</span>' + (t ? '<span class="ok">' + capF(t) + '</span>' : '') + '</span>' + I.right + '</button>'; }).join('') +
        '<button class="btn w s" data-a="bcNon">Aucun, créer un nouveau contrat</button>'}).replace('class="sheet ', 'style="display:flex;flex-direction:column;min-height:0;flex:1" class="') + '</div></div>',
    act: (n, el) => {
      if (n !== 'bcOui' && n !== 'bcNon') return;
      const a = n === 'bcOui' ? S.acts.find(x => x.id === el.dataset.id) : null; if (n === 'bcOui' && !a) return;
      let M = a ? [a] : [];
      if (a && c.brut != null) { // ce bulletin paie peut-être aussi d'autres contrats du même employeur : seulement si le total des bruts colle mieux
        const g = bulMatch({...c, emp: a.emp}), s = g.M.reduce((t, x) => t + brutOf(x), 0);
        if (g.k === 'ok' && g.M.includes(a) && !g.M.some(x => bulSaisi(x)) && Math.abs(s - c.brut) < Math.abs(brutOf(a) - c.brut)) M = g.M;
      }
      if (!RM()) { const r = el.getBoundingClientRect(); L.fen = ''; FXFROM = {x: r.left + r.width / 2, y: r.top + r.height / 2}; } // la fiche sort de la tuile touchée
      L.fait = true; closeLayer(L);
      bulOpen(Object.assign(c, {forc: {k: a ? 'choix' : 'new', M, car: M[M.length - 1]}}), {});
    },
    onClose: () => { if (L.fait) return; toast('Bulletin non importé : rien n\'a changé'); if (c.suite) setTimeout(() => bulOpen(c.suite, {}), 450); }};
  openLayer(L);
  if (!RM()) L.el.querySelectorAll('.bch').forEach((b, i) => { // les contrats arrivent l'un après l'autre, puis le plus proche se signale
    b.animate([{opacity: 0, transform: 'translateY(18px)'}, {opacity: 1, transform: 'none'}], {duration: 260, delay: 170 + Math.min(i, 6) * 60, easing: EASE_OUT, fill: 'backwards'});
    if (!i && P.length > 1) b.animate([{boxShadow: '0 0 0 0 rgba(35,70,217,.35)'}, {boxShadow: '0 0 0 10px rgba(35,70,217,0)'}], {duration: 700, delay: 650, easing: 'ease-out'});
  });
}
