'use strict'; // 507 · Données : sauvegarde (serialize), migration des anciennes données, adopt (voir CARTE.md)
// ---------- stockage ----------
function serialize() { return {...S, acts: S.acts.map(compactAct)}; }
// V24.5 seule écriture des données sur l'appareil : les données et les repères de la synchro (SYK) vont toujours ensemble. Des repères plus récents
// que les données feraient passer d'anciennes valeurs pour les dernières, jusque dans le Drive.
// Plus de place : la copie de « Revenir à avant » est retirée ; s'il en manque encore, l'ancienne paire reste en place et l'Accueil prévient (PLEIN).
let PLEIN = false;
function ecrit() {
  secAvant();
  const av = localStorage.getItem(LSKEY), txt = JSON.stringify(serialize()), avant = PLEIN;
  const paire = () => { localStorage.setItem(LSKEY, txt); try { syEcrit(); } catch (e) { if (av == null) localStorage.removeItem(LSKEY); else localStorage.setItem(LSKEY, av); throw e; } };
  try { paire(); PLEIN = false; }
  catch (e) { try { for (const k of ['507-prev', SECIL]) localStorage.removeItem(k); paire(); PLEIN = false; } catch (x) { PLEIN = true; } }
  if (PLEIN === avant) return;
  setTimeout(fondRender, 0); if (PLEIN) toast('Cet appareil est plein : ta saisie n\'y est pas gardée', 4500);
}
function migrate(o) {
  // ancien format Orlaim : unit/qty
  if (o.unit != null || o.qty != null) {
    const q = num(o.qty);
    if (/cachet/i.test(o.unit || '')) o.cachets = o.cachets || String(q); else o.heures = o.heures || String(q);
    delete o.unit; delete o.qty;
  }
  return o;
}
// V24.47 une sauvegarde peut avoir été piégée : identifiants, dates et codes ne gardent aucun signe qui sert à écrire une balise, et une liste à la place d'un texte est vidée.
// Les textes libres (employeur, note, tournage…) ne changent pas : comme tout ce qui vient des données, ils passent par esc() à l'affichage.
const CODES = new Set('id d date start end per debut fct reglement paidTo smicD lastFile aeCrea cat type nat aeNat csg tr f dbul dctt docs docNo docAsk bulde'.split(' '));
const codeNet = v => typeof v === 'string' ? v.replace(/[<>"'`&]/g, '') : v && typeof v === 'object' ? '' : v;
function propre(s) {
  const fiche = o => { if (o && typeof o === 'object') for (const k of Object.keys(o)) if (CODES.has(k)) o[k] = codeNet(o[k]); else if (Array.isArray(o[k])) o[k].forEach(fiche); };
  for (const [K, t] of Object.entries(SCHEMA)) {
    const v = s[K]; if (!v || typeof v !== 'object') continue;
    if (K === 'p') fiche(v);
    else if (K === 'actu') for (const k of Object.keys(v)) v[k] = codeNet(v[k]);
    else for (const x of Object.values(v)) Array.isArray(x) ? x.forEach(fiche) : fiche(x);
  }
}
function adopt(raw) {
  const s = blankS();
  if (raw && typeof raw === 'object') {
    for (const k of Object.keys(s)) if (raw[k] != null) s[k] = raw[k];
    s.p = {...DEF_P, ...(raw.p || {})}; propre(s);
    // #128 : l'ancien SMIC unique (sans date) est remplacé par le SMIC daté
    if (!has(s.p.smicD)) s.p.smic = '';
  }
  // #212 anciens réglages uniques → valeurs datées (gardées pour toutes les périodes, comme avant)
  s.hist = s.hist && typeof s.hist === 'object' ? {...s.hist} : {};
  if (!s.p.histV1) {
    const today = DS(TODAY);
    for (const k of ['ajmin', 'pmss', 'seuil', 'aeTv', 'aeTb', 'aeTn']) { const o = offAt(k, today), v = ((raw || {}).p || {})[k]; if (has(v) && num(v) !== num(DEF_P[k]) && o != null && Math.abs(num(s.p[k]) - o) > 1e-9) (s.hist[k] = s.hist[k] || []).push({id: 'hm-' + k + '-2000', d: '2000-01-01', v: String(s.p[k])}); }
    if (has(s.p.smicD) && num(s.p.smic) > 0) (s.hist.smic = s.hist.smic || []).push({id: 'hm-smic-' + s.p.smicD, d: s.p.smicD, v: String(s.p.smic)});
    s.p.histV1 = '1';
  }
  // V22.41 valeur de départ de l'appli reprise à tort comme une valeur « modifiée » : retirée de l'historique
  for (const k of ['ajmin', 'pmss', 'seuil', 'aeTv', 'aeTb', 'aeTn']) if (Array.isArray(s.hist[k])) { s.hist[k] = s.hist[k].filter(x => !(x && x.id === 'hm-' + k + '-2000' && num(x.v) === num(DEF_P[k]))); if (!s.hist[k].length) delete s.hist[k]; }
  s.acts = (s.acts || []).map(o => expandAct(migrate({...o})));
  { const ids = new Set(); for (const a of s.acts) { while (ids.has(a.id)) a.id += 'b'; ids.add(a.id); } } // V24.5 deux activités au même identifiant (ancien import) : la seconde change de nom, sinon la synchro n'en garde qu'une
  for (const a of s.acts) {
    if (String(a.id).startsWith('o') && !isArret(a) && !(a.days || []).some(d => d && d.date) && !has(a.jours)) {
      a.jours = String(Math.max(1, Math.min(actDur(a), Math.round(num(a.heures) / 8))));
    }
  }
  if (!s.p.nbulV2) {
    for (const a of s.acts) if (a.type === 'emploi' && (a.nbul === '' || a.nbul == null)) a.nbul = has(a.netai) || a.docs.bulletin ? '1' : '';
    s.p.nbulV2 = '1';
  }
  // #176 : l'ancien choix unique « taux transmis / neutre » devient un interrupteur sur chaque ligne de taux
  if (!s.p.trV2) { for (const t of s.taux || []) if (t.tr == null) t.tr = s.p.pas === 'perso' ? 'oui' : 'non'; s.p.trV2 = '1'; }
  (s.taux || []).forEach((t, i) => { if (!t.id) t.id = 'tm' + i + '-' + (t.d || ''); }); // id identique sur tous les appareils
  // #151 : ancienne attestation Congés Spectacles {an, brut, net, dp} → session avec un premier bulletin
  s.cs = (s.cs || []).map(c => c.bul ? c : {id: c.id, an: c.an, bul: [{id: c.id + 'b', d: c.dp || '', brut: c.brut || '', net: c.net || '', netap: ''}]});
  // V21 : la nature de chaque facture devient une nature datée (une ligne à chaque changement, dans l'ordre des factures)
  if (!s.p.aeNatV1) {
    if (!(s.aeNats || []).length) {
      const L = s.acts.filter(a => a.type === 'emploi' && a.cat === 'ae' && AE_AB[a.aeNat] && a.start).sort((a, b) => a.start < b.start ? -1 : a.start > b.start ? 1 : 0), out = [];
      for (const a of L) if (!out.length || out[out.length - 1].nat !== a.aeNat) out.push({id: 'an-' + a.start + '-' + a.aeNat, d: out.length ? a.start : '2000-01-01', nat: a.aeNat});
      if (!out.length && AE_AB[s.p.aeNatLast]) out.push({id: 'an-2000-' + s.p.aeNatLast, d: '2000-01-01', nat: s.p.aeNatLast});
      s.aeNats = out;
    }
    s.p.aeNatV1 = '1';
  }
  // V25.6 la CSG ne se règle plus dans Réglages › Calculs : un taux réduit ou une exonération choisis là deviennent le taux « au départ » d'Admin › Taux d'impôt (même id sur tous les appareils)
  if (s.p.csg === 'reduit' || s.p.csg === 'exo') { s.csgs = s.csgs || []; if (!s.csgs.some(x => x.id === 'csg-2000')) s.csgs.push({id: 'csg-2000', d: '2000-01-01', t: s.p.csg}); s.p.csg = 'plein'; }
  // V24.6 anciens employeurs importés : leurs règles étaient une copie entière de la convention. Ce qui est égal à la convention est retiré, sinon une règle corrigée depuis (jours fériés des prestataires) ne les atteindrait jamais
  if (!s.p.empRegV1) {
    for (const e of Object.values(s.emps || {})) { const c = e && e.custom; if (!c || !('ferr' in c || 'nuitDeb' in c)) continue; const B = CONV_DEF[e.conv];
      for (const k of ['name', 't1', 't2', 't3', 'nuit', 'nuitDeb', 'nuitFin', 'ferr', 'vs', 'var']) delete c[k];
      if (B) for (const k of Object.keys(c)) if (String(c[k]) === String(B[k]) || (k === 't3h' && num(c[k]) >= 24)) delete c[k]; }
    s.p.empRegV1 = '1';
  }
  S = s;
  // #121 : avant V18zg, la marque « saisi à la main » (hAuto/auto = false) était perdue à chaque sauvegarde → la retrouver : heures ou brut différents du calcul = saisis à la main
  if (!s.p.flagsV2) {
    for (const a of s.acts) {
      if (a.type !== 'emploi' || isAE(a)) continue;
      try {
        if (a.hAuto && has(a.heures) && dayList(a).length && Math.abs(num(a.heures) - autoHeures(a)) > .01) a.hAuto = false;
        if (a.auto && has(a.brut)) { const c = calcBrut(a); if (!c.ok || Math.abs(num(a.brut) - c.total) > .01) a.auto = false; }
      } catch (e) {}
    }
    s.p.flagsV2 = '1';
  }
  // #180 : bulletin déjà saisi (nets remplis, souvent imports Orlaim) → son brut devient le « brut du bulletin »
  if (!s.p.brutbV1) {
    for (const a of s.acts) if (a.type === 'emploi' && !isAE(a) && !has(a.brutb) && has(a.brut) && has(a.netai) && has(a.netpaye)) a.brutb = a.brut;
    s.p.brutbV1 = '1';
  }
  // artiste payé au cachet : les heures automatiques (8 h par jour) s'ajoutaient aux 12 h par cachet → on les retire
  if (!s.p.artCachV1) {
    for (const a of s.acts) if (a.type === 'emploi' && a.hAuto !== false && artCach(a) && dayList(a).length) a.heures = '0';
    s.p.artCachV1 = '1';
  }
  // V25.6 bulletin commun saisi à la main : ses totaux restaient sur un seul contrat, et les heures et le brut des autres s'y ajoutaient → partagés comme à l'import
  if (!s.p.bulPartV1) { bulPartage(); s.p.bulPartV1 = '1'; }
  return s;
}
