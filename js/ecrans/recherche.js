'use strict'; // 507 · Contrats d'un employeur et recherche dans l'Agenda : une seule fenêtre (voir CARTE.md)
// V22.46 (#19) openRech() : recherche par employeur, production, commentaire ou mois ; openRech('Nom', '2025') : contrats de cet employeur, ouverts sur 2025
const RC_PAS = 40; // lignes affichées avant « Voir plus »
const rcNom = a => (a.emp || '—').trim() || '—';
const rcTexte = a => sugNorm([a.emp, a.prod, a.note, a.type !== 'emploi' ? typeNom(a) : isAE(a) ? 'facture' : 'contrat', monthYear(ymOf(a.start))].join(' '));
function rcListe(q, emp) {
  const w = sugNorm(q).split(/\s+/).filter(Boolean);
  return S.acts.filter(a => a.start && (emp ? a.type === 'emploi' && rcNom(a) === emp : w.length && w.every(x => rcTexte(a).includes(x)))).sort((x, y) => x.start < y.start ? 1 : x.start > y.start ? -1 : 0);
}
// jours, dates et nom d'une activité, en mots (aussi pour les copies de secours)
const rcJours = a => a.type === 'emploi' ? dayList(a) : isArret(a) ? rangeList(D(a.start), arretFin(a)) : rangeList(D(a.start), D(a.end || a.start));
const rcDates = a => a.type === 'emploi' ? datesPhrase(rcJours(a), ymOf(a.start), true, true) : isArret(a) ? capF(arretPh(a)) : fDM(a.start) + (a.end && a.end !== a.start ? ' → ' + fDM(a.end) : '');
const rcTitre = a => (a.type === 'emploi' ? rcNom(a) : typeNom(a) + (a.emp ? ' · ' + a.emp : '')) + (has(a.prod) ? ' · ' + a.prod : '');
function rcLigne(a, emp) {
  const e = a.type === 'emploi', fac = isAE(a), l = rcJours(a), dates = rcDates(a), prod = has(a.prod) ? a.prod : '', d = [plural(l.length, 'jour'), e && !fac ? fH(heuresCumul(a)) + '\u00a0h' : ''].filter(Boolean).join(' · '), b = e ? brutOf(a) : 0;
  return '<button class="li" data-a="rcGo" data-id="' + esc(a.id) + '"><span class="sp" style="min-width:0"><b>' + esc(emp ? dates : rcTitre(a)) + '</b><span>' + esc(emp ? d + (prod ? ' · ' + prod : '') : dates + ' · ' + d) + '</span></span>' + (b ? '<span class="n" style="white-space:nowrap;text-align:right"><b>' + fE(b) + '</b><small style="display:block;font:500 12px var(--txt);color:var(--t2)">' + (fac ? 'facturé' : bulManquant(a) ? 'brut estimé' : 'brut') + '</small></span>' : '') + '</button>';
}
function openRech(emp, an) {
  const st = {q: '', n: RC_PAS};
  const liste = () => {
    const A = rcListe(st.q, emp); if (!A.length) return emp || !st.q.trim() ? '' : '<div class="card sub" style="text-align:center;padding:24px">Rien ne correspond à « ' + esc(st.q.trim()) + ' ».</div>';
    const E = A.filter(a => a.type === 'emploi'), T = f => E.reduce((s, a) => s + f(a), 0), h = T(a => isAE(a) ? 0 : heuresCumul(a)), b = T(a => isAE(a) ? 0 : brutOf(a)), x = T(a => isAE(a) ? brutOf(a) : 0);
    let o = '<div class="sub" style="margin:0 4px 4px">' + plural(A.length, emp ? 'contrat' : 'activité') + (h ? ' · ' + fN(h) + ' h' : '') + (b ? ' · ' + fE(b) + ' brut' : '') + (x ? ' · ' + fE(x) + ' facturés' : '') + '</div>', y = '';
    for (const a of A.slice(0, st.n)) { const v = a.start.slice(0, 4); if (v !== y) { y = v; o += '<div class="gh" data-y="' + y + '">' + y + '</div>'; } o += rcLigne(a, emp); }
    return o + (A.length > st.n ? '<button class="btn w" data-a="rcPlus">Voir plus (' + (A.length - st.n) + ')</button>' : '');
  };
  const L = {html: () => sheet({title: emp ? esc(emp) : 'Rechercher', sub: emp ? 'touche un contrat pour l\'ouvrir' : '', back: true, body: (emp ? '' : '<div class="fld"><label for="rc-q">Employeur, production, commentaire ou mois</label><input id="rc-q" class="inp" type="search" enterkeyhint="search" autocomplete="off" data-f="q" value="' + esc(st.q) + '"></div>') + '<div id="rc-l" aria-live="polite">' + liste() + '</div>'}),
    act: (n, el) => {
      if (n === 'rcGo') { const a = S.acts.find(x => x.id === el.dataset.id); if (a) openFiche(a); }
      else if (n === 'rcPlus') { st.n += RC_PAS * 2; drawLayer(L); }
    },
    // seule la liste est redessinée pendant la frappe : le champ garde le clavier ouvert
    input: (el, ev) => { if (el.dataset.f === 'q' && ev.type === 'input') { st.q = el.value; st.n = RC_PAS; L.el.querySelector('#rc-l').innerHTML = liste(); } }};
  openLayer(L);
  if (!emp) L.el.querySelector('#rc-q').focus();
  else if (an) { while (!L.el.querySelector('[data-y="' + an + '"]') && st.n < S.acts.length) { st.n += RC_PAS * 2; drawLayer(L); } const g = L.el.querySelector('[data-y="' + an + '"]'), bd = L.el.querySelector('.bd'); if (g && bd && g.previousElementSibling && g.previousElementSibling.previousElementSibling) bd.scrollTop = g.offsetTop - bd.offsetTop - 8; }
}
