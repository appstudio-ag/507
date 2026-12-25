'use strict'; // 507 · Versements libres d'impôt (V24) : bloc de l'Accueil, carte d'Admin, lignes de la carte Impôt, fenêtres (voir CARTE.md)
const vsLe = d => (+d.slice(8) === 1 ? '1er' : +d.slice(8)) + ' ' + monthName(d.slice(0, 7)) + (d.slice(0, 4) !== CURYM.slice(0, 4) ? ' ' + d.slice(0, 4) : ''); // 15 septembre
const vsLong = d => +d.slice(8) + ' ' + monthName(d.slice(0, 7)) + ' ' + d.slice(0, 4); // 15 septembre 2026
const vsE = v => fE(v, v % 1 ? 2 : 0);
// « 9 de 80 €, 1 de 120 € », ou le nombre seul s'il y a plus de deux montants
function vsNb(L, mot) { const N = new Map(); for (const x of L) N.set(x.v, (N.get(x.v) || 0) + 1); return N.size > 2 ? plural(L.length, mot) : [...N].map(([v, n]) => n + ' de ' + vsE(v)).join(', '); }
const vsMontant = v => !nbOk(v) || num(v) < 0 || num(v) > 999999;
const VS_FUTUR = 'Cette date n\'est pas encore passée : note ce versement le jour venu';
// l'année y a des versements (faits, à confirmer ou à venir)
const vsDans = y => !avantPas(String(y)) && (vsFaits(y).length > 0 || vsReste(y).length > 0);

// ---------- Accueil, page Impôts du carrousel ----------
// U.vsV : montant en cours de saisie, U.vsM : son mois, U.vsT : « Tous les mois », U.vsF : versement en cours de saisie {v, d, ym : mois affiché}
function vsHomeH(tm) { // V24.3 tm : mois affiché par la page, le versement montré est celui de ce mois
  if (U.vsF && U.vsF.ym !== tm) U.vsF = null;
  const p = vsMois(tm), jr = '15 ' + monthName(tm), au = vsDus().filter(x => x.ym !== tm);
  // taux transmis : on peut toujours noter un versement libre
  const fin = (tm <= CURYM && tm >= VS_MIN && (!p || transmisAt(tm)) ? vsLibreH(tm) : '')
    + (au.length ? '<div class="sub vsa">À confirmer aussi : ' + au.slice(0, 3).map(x => '<button class="lnk" data-a="vsVa" data-m="' + x.ym + '" aria-label="Voir ' + monthName(x.ym) + '">' + mShort(x.ym) + (x.ym.slice(0, 4) === CURYM.slice(0, 4) ? '' : ' ' + x.ym.slice(0, 4)) + ' ›</button>').join(' ') + '</div>' : '');
  if (!p) return fin; // rien de prévu ce mois-là : pas de versement affiché
  if (p.st === 'du') {
    if (U.vsM !== p.ym) { U.vsM = p.ym; U.vsV = null; U.vsT = false; }
    const v = U.vsV == null ? copyMoney(p.v) : U.vsV, chg = vsChange(v, p.v);
    return '<div class="vsb">' + vsTete('Versement du ' + jr) + '<div class="sub"><span id="vsP"' + (chg ? '' : ' hidden') + '>Prévu : ' + fE(p.v, 2) + '. </span>Touche le bouton quand tu le vois sur ton compte.</div>'
      + '<div class="vsl"><label class="vse"><input class="inp' + (chg ? ' chg' : '') + '" inputmode="decimal" data-vs="v" data-p="' + p.v + '" aria-label="Montant prélevé le ' + jr + ', en euros" value="' + esc(v) + '"><span>€</span></label><button class="btn p" data-a="vsOk" data-m="' + p.ym + '">C\'est prélevé</button></div>'
      + '<div class="seg" id="vsC"' + (chg ? '' : ' hidden') + '><button data-a="vsT" data-v="" class="' + (U.vsT ? '' : 'on') + '">Cette fois</button><button data-a="vsT" data-v="1" class="' + (U.vsT ? 'on' : '') + '">Tous les mois</button></div></div>' + fin;
  }
  if (p.st === 'ok') return '<div class="vsb">' + vsTete('Versement du ' + jr) + '<div class="vsl vsd"><b class="n">' + fE(p.v, 2) + '</b><span class="' + (p.v > 0 ? 'on' : 'sub') + '">' + (p.v > 0 ? 'prélevé ✓' : 'rien de prélevé') + '</span><a class="lnk" data-a="vsEdit" data-m="' + p.ym + '">Corriger ›</a></div></div>' + fin;
  return '<div class="vsb">' + vsTete('Versement du ' + jr, '<a class="lnk" data-a="vsMod">Modifier ›</a>') + '<div class="sub">Tu pourras confirmer à partir du ' + jr + '.</div><div class="vsl"><b class="n vsv">' + fE(p.v, 2) + '</b><button class="btn" disabled>C\'est prélevé</button></div></div>' + fin;
}
const vsTete = (t, r) => '<div class="vst"><b>' + t + '</b>' + (r || '') + '</div>';
// bouton neutre, puis saisie d'un versement libre
function vsLibreH(tm) {
  if (!U.vsF) return '<button class="btn o w vsk" data-a="vsNote">Noter un versement libre</button>';
  return '<div class="vsb">' + vsTete('Noter un versement libre') + '<div class="g2"><div class="fld"><label for="vs-nv">Montant (€)</label><input id="vs-nv" class="inp" inputmode="decimal" data-vs="nv" placeholder="0,00" value="' + esc(U.vsF.v) + '"></div><div class="fld"><label for="vs-nd">Le</label><input id="vs-nd" class="inp" type="date" data-vs="nd" min="' + tm + '-01" max="' + (tm >= taxDef() ? DS(TODAY) : DS(ymLast(tm))) + '" value="' + esc(U.vsF.d) + '"></div></div><div class="vsl"><button class="btn o" data-a="vsNon">Annuler</button><button class="btn p" data-a="vsOui">Enregistrer</button></div></div>';
}
const vsChange = (v, prevu) => nbOk(v) && Math.abs(num(v) - prevu) > .004;
// saisie dans le bloc : pas de redessin (il couperait la frappe, et l'appui sur le bouton juste après)
function vsInput(el) {
  const k = el.dataset.vs;
  if (k === 'nv' || k === 'nd') { if (U.vsF) U.vsF[k === 'nv' ? 'v' : 'd'] = el.value; return; }
  U.vsV = el.value; const chg = vsChange(el.value, +el.dataset.p), s = $('#vsC'), q = $('#vsP');
  el.classList.toggle('chg', chg); if (s && s.hidden === chg) { s.hidden = q.hidden = !chg; fitCarousel(); }
}

// ---------- Admin › Taux d'impôt ----------
function vsCardH() {
  const L = vsLignes(), out = [], peut = !!vsLibreDes(CURYM); // V24.1 taux transmis : pas de versement mensuel, celui déjà programmé est en pause
  for (let i = L.length - 1; i >= 0; i--) {
    const x = L[i], s = L[i + 1], fut = !vsPasse(x.d), stop = !(num(x.m) > 0), fin = s && vsJour(ymAdd(ymOf(s.d), -1)), der = !s && !fut && !stop;
    const t = fut || (stop && !s) ? 'à partir du ' + vsLong(x.d) : fin ? (fin === x.d ? 'le ' + vsLong(x.d) : 'du ' + vsLe(x.d).replace(/ \d{4}$/, '') + (x.d.slice(0, 4) === fin.slice(0, 4) ? '' : ' ' + x.d.slice(0, 4)) + ' au ' + vsLong(fin)) : 'le 15 de chaque mois, depuis ' + monthName(ymOf(x.d)) + ' ' + x.d.slice(0, 4);
    out.push({fut, h: '<div class="li tli"><button class="sp tlb" data-a="vsLigne" data-id="' + esc(x.id) + '"><b>' + (stop ? 'Versement mensuel arrêté' : vsE(num(x.m)) + ' par mois') + '</b><span>' + t + '</span></button>' + (!s && !stop && !peut ? '<span class="pill">en pause</span>' : fut ? '<span class="pill acc">à venir</span>' : der ? '<a class="lnk" data-a="vsMod">Changer ›</a>' : '') + '</div>'});
  }
  const der = L[L.length - 1], on = der && num(der.m) > 0;
  return '<div class="card"><h3>Mes versements libres</h3>' + out.filter(x => x.fut).map(x => x.h).join('') + histH('vs', out.filter(x => !x.fut).map(x => x.h))
    + (on || !peut ? '' : '<button class="btn o w addb" data-a="vsMod">+ Programmer un versement mensuel</button>') + '<button class="btn o w addb" data-a="vsNew">+ Noter un versement libre</button>'
    + '<div class="sub" style="margin-top:8px">' + (on && !peut ? 'Ton taux est transmis : ton versement mensuel est en pause et n\'est plus compté. Ce qui est déjà compté le reste.' : on || vsProchain() ? 'Chaque mois, tu confirmes sur l\'Accueil une fois qu\'il est prélevé. Tu ne reviens ici que pour changer le montant.' : 'Tu verses toi-même de l\'impôt, en plus de ce qui est prélevé sur tes bulletins ? Note-le ici : 507 le déduit de ton reste à payer.' + (peut ? '' : ' Un versement mensuel se programme seulement quand ton taux n\'est pas transmis.')) + '</div></div>';
}

// ---------- Revenus › Impôts, carte de l'année ----------
function vsDetH(y) {
  const F = vsFaits(y), R = vsReste(y), op = !!U.vsOuvert; let o = '';
  if (F.length) {
    o += '<div class="row vsg" data-a="vsTog" role="button" aria-expanded="' + op + '"><span class="sp"><b class="vsh">Tes versements libres <i>' + (op ? '⌃' : '⌄') + '</i></b><small>' + vsNb(F, 'versement') + '</small></span><b class="n">− ' + fE(vsSomme(F), 2) + '</b></div>';
    if (op) {
      const l = U.vsTout || F.length <= 4 ? F : F.slice(0, 3);
      o += '<div class="vsli">' + l.map(x => '<button data-a="vsEdit" ' + (x.ym ? 'data-m="' + x.ym + '"' : 'data-id="' + esc(x.id) + '"') + '><span>' + vsLe(x.d) + ' · ' + (x.ym ? 'mensuel' : 'ponctuel') + '</span><b class="n">' + fE(x.v, 2) + '</b></button>').join('') + (l.length < F.length ? '<button class="vsp" data-a="vsTout">Voir les ' + (F.length - l.length) + ' plus anciens</button>' : '') + '</div>';
    }
  }
  if (R.length) {
    const du = R.filter(x => x.st === 'du').length, fut = R.length - du;
    o += '<div class="row"><span class="sp">' + (fut ? 'Versements à venir' : 'Versement' + (du > 1 ? 's' : '') + ' à confirmer') + '<small>' + vsNb(R, 'versement') + (fut ? ', jusqu\'en ' + monthName(R[R.length - 1].ym) : '') + (fut && du ? ', dont ' + du + ' à confirmer' : '') + '</small></span><b class="n">− ' + fE(vsSomme(R), 2) + '</b></div>';
  }
  return o;
}

// ---------- fenêtres ----------
const VS_MIN = '2019-01'; // début du prélèvement à la source
// V24.1 champ « mois » : les mois où le taux est transmis sont grisés, et la phrase le dit s'il y en a
const vsChamp = (l, min, max) => ({k: 'd', l, t: 'mois', min, max, no: transmisAt});
function vsGris(min, max) { for (let ym = min; ym <= max; ym = ymAdd(ym, 1)) if (transmisAt(ym)) return ' Les mois où ton taux est transmis sont grisés.'; return ''; }
// programmer, ou changer à partir d'une date
function openVsMod() {
  const L = vsLignes(), der = L[L.length - 1], on = der && num(der.m) > 0, lib = vsLibreDes(ymOf(vsEffet())), ef = lib ? vsJour(lib) : vsEffet(), fin = vsFin(), min = der ? ymOf(on ? L[0].d : der.d) : VS_MIN;
  if (!on) return openForm({title: 'Programmer mon versement mensuel', fields: [{k: 'm', l: 'Montant (€ par mois)', t: 'num'}, vsChamp('Depuis le', min, fin)], value: {m: '', d: ''},
    hint: 'Les versements déjà passés sont comptés tout de suite. Ensuite, tu confirmes chaque mois sur l\'Accueil une fois qu\'il est prélevé.' + vsGris(min, fin),
    onSave: v => { const e = vsMontant(v.m) || !(num(v.m) > 0) ? 'Indique le montant versé chaque mois' : !v.d ? 'Choisis le mois du premier versement' : ''; if (e) { toast(e, 3500); return false; } vsProgramme(v.d, v.m); toast('Versement mensuel enregistré'); }});
  const tard = +DS(TODAY).slice(8) > 22;
  return openForm({title: 'Changer mon versement mensuel', fields: [{k: 'm', l: 'Nouveau montant (€ par mois)', t: 'num'}, vsChamp('À partir du', min, fin)], value: {m: sNum(num(der.m)), d: ef < der.d ? der.d : ef},
    hint: (tard ? 'Un montant changé après le 22 ne passe pas le mois prochain, mais celui d\'après : ici, le ' : 'Un montant changé avant le 23 passe le mois prochain : ici, le ') + vsLe(ef) + '. Tu peux choisir une autre date.' + vsGris(min, fin),
    onSave: v => { if (vsMontant(v.m) || !(num(v.m) > 0)) { toast('Indique le nouveau montant', 3500); return false; } vsProgramme(v.d, v.m); toast('Nouveau montant enregistré'); },
    del: {l: 'Arrêter mon versement mensuel', c: 'Toucher encore pour arrêter', t: 'Versement mensuel arrêté'},
    onDelete: v => { // les montants prévus à partir de cette date sont retirés, le versement s'arrête là
      const avant = vsLignes().filter(x => x.d < v.d), apres = S.versM.filter(x => !avant.includes(x)), s = {id: newId('v'), d: v.d, m: '0'};
      S.versM = avant.length ? [...avant, s] : []; return () => { S.versM = S.versM.filter(x => x.id !== s.id); vsRemet('versM', apres); };
    }});
}
// corriger une ligne du versement mensuel
function openVsLigne(id) {
  const x = (S.versM || []).find(y => y.id === id); if (!x) return;
  const stop = !(num(x.m) > 0);
  return openForm({title: stop ? 'Arrêt du versement mensuel' : 'Versement mensuel', fields: [...(stop ? [] : [{k: 'm', l: 'Montant (€ par mois)', t: 'num'}]), vsChamp('À partir du', VS_MIN, vsFin())], value: {m: x.m, d: x.d},
    onSave: v => {
      const e = !stop && (vsMontant(v.m) || !(num(v.m) > 0)) ? 'Indique le montant versé chaque mois' : S.versM.some(y => y !== x && y.d === v.d) ? 'Il y a déjà un montant à partir de cette date' : ''; if (e) { toast(e, 3500); return false; }
      x.m = v.m; x.d = v.d; if (x.c) x.c = vsCompte(x.d, x.c);
    },
    onDelete: () => { const s = vsLignes().find(y => y.d > x.d); if (x.c && s && !s.c) s.c = x.c; /* les mois déjà comptés le restent */ S.versM = S.versM.filter(y => y.id !== x.id); return () => vsRemet('versM', [x]); }});
}
// noter un versement (Admin), ou en corriger un ; q : {ym} versement mensuel d'un mois, {id} versement noté
function openVs(q) {
  if (q && q.ym) {
    const c = vsMois(q.ym), n = vsNote(q.ym); if (!c) return;
    return openForm({title: 'Versement du ' + vsLe(c.d), fields: [{k: 'v', l: 'Montant prélevé (€)', t: 'num'}], value: {v: sNum(c.v)},
      onSave: v => { if (vsMontant(v.v)) { toast('Indique le montant prélevé', 3500); return false; } vsConfirme(q.ym, v.v); },
      del: vsAuto(q.ym) ? null : {l: 'Remettre à confirmer', c: 'Toucher encore pour remettre à confirmer', t: 'Remis à confirmer'},
      onDelete: c.st !== 'ok' || (vsAuto(q.ym) && !(c.v > 0)) ? null : () => { const a = n && {...n}; if (vsAuto(q.ym)) vsConfirme(q.ym, '0'); else S.vers = S.vers.filter(y => y.ym !== q.ym); return () => { S.vers = S.vers.filter(y => y.ym !== q.ym); if (a) S.vers.push(a); }; }});
  }
  const x = q && (S.vers || []).find(y => y.id === q.id);
  return openForm({title: x ? 'Versement libre' : 'Noter un versement libre', fields: [{k: 'v', l: 'Montant (€)', t: 'num'}, {k: 'd', l: 'Le', t: 'date'}], value: x ? {...x} : {v: '', d: DS(TODAY)},
    onSave: v => { const e = vsMiss(v); if (e) { toast(e, 3500); return false; } if (x) { x.v = v.v.trim(); x.d = v.d; } else vsAjoute(v); },
    onDelete: x ? () => retire(() => S.vers = S.vers || [], x) : null});
}
const vsMiss = v => vsMontant(v.v) || !(num(v.v) > 0) ? 'Indique le montant versé' : !dateOk(v.d) ? 'Indique la date du versement' : !vsPasse(v.d) ? VS_FUTUR : '';
function vsAjoute(v) { const x = {id: newId('w'), d: v.d, v: String(v.v).trim()}; (S.vers = S.vers || []).push(x); vsDit(v.d, x.v); return x; }
const vsDit = (d, v) => toast(fE(num(v), 2) + ' notés. Versé par toi en ' + d.slice(0, 4) + ' : ' + fE(vsSomme(vsFaits(d.slice(0, 4))), 2), 3500);

let VS_T = 0; // dernier « C'est prélevé » : un double appui ne confirme pas aussi le mois suivant
function vsAct(n, el) {
  const d = el.dataset;
  if (n === 'vsT') { U.vsT = !!d.v; return renderPage(); }
  if (n === 'vsOk') {
    const c = vsMois(d.m); if (!c || c.st !== 'du' || Date.now() - VS_T < 700) return;
    const v = U.vsV == null ? copyMoney(c.v) : U.vsV; if (vsMontant(v)) return toast('Indique le montant prélevé', 3500);
    vsConfirme(d.m, v); const b = U.vsT && vsChange(v, c.v) && num(v) > 0 ? vsProgramme(c.d, v) : null;
    VS_T = Date.now(); U.vsV = null; U.vsT = false; changed();
    const y = c.d.slice(0, 4);
    return undoToast(num(v) > 0 ? 'Compté. Versé par toi en ' + y + ' : ' + fE(vsSomme(vsFaits(y)), 2) : 'Noté : rien de prélevé le ' + vsLe(c.d), () => { S.vers = S.vers.filter(x => x.ym !== d.m); if (b) b(); changed(); });
  }
  if (n === 'vsNote') { U.vsF = {v: '', d: taxCur() >= taxDef() ? DS(TODAY) : '', ym: taxCur()}; renderPage(); const i = $('#vs-nv'); if (i) i.focus({preventScroll: true}); return; }
  if (n === 'vsNon') { U.vsF = null; return renderPage(); }
  if (n === 'vsOui') { const e = vsMiss(U.vsF); if (e) return toast(e, 3500); vsAjoute(U.vsF); U.taxYm = ymOf(U.vsF.d); U.vsF = null; return changed(); }
  if (n === 'vsVa') { U.taxYm = d.m; return renderPage(); }
  if (n === 'vsNew') return openVs();
  if (n === 'vsMod') return openVsMod();
  if (n === 'vsLigne') return openVsLigne(d.id);
  if (n === 'vsEdit') return openVs(d.m ? {ym: d.m} : {id: d.id});
  if (n === 'vsTog') { U.vsOuvert = !U.vsOuvert; U.vsTout = false; return renderPage(); }
  if (n === 'vsTout') { U.vsTout = true; return renderPage(); }
}
