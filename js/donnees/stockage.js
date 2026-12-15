'use strict'; // 507 · Données : sauvegarde (serialize), migration des anciennes données, adopt (voir CARTE.md)
// ---------- stockage ----------
function serialize() { return {...S, acts: S.acts.map(compactAct)}; }
function migrate(o) {
  // ancien format Orlaim : unit/qty
  if (o.unit != null || o.qty != null) {
    const q = num(o.qty);
    if (/cachet/i.test(o.unit || '')) o.cachets = o.cachets || String(q); else o.heures = o.heures || String(q);
    delete o.unit; delete o.qty;
  }
  return o;
}
function adopt(raw) {
  const s = blankS();
  if (raw && typeof raw === 'object') {
    for (const k of Object.keys(s)) if (raw[k] != null) s[k] = raw[k];
    s.p = {...DEF_P, ...(raw.p || {})};
    // #128 : l'ancien SMIC unique (sans date) est remplacé par le SMIC daté
    if (!has(s.p.smicD)) s.p.smic = '';
  }
  // #212 anciens réglages uniques → valeurs datées (gardées pour toutes les périodes, comme avant)
  if (!s.hist || typeof s.hist !== 'object') s.hist = {};
  if (!s.p.histV1) {
    const today = DS(TODAY);
    for (const k of ['ajmin', 'pmss', 'seuil', 'aeTv', 'aeTb', 'aeTn']) { const o = offAt(k, today); if (has(s.p[k]) && o != null && Math.abs(num(s.p[k]) - o) > 1e-9) (s.hist[k] = s.hist[k] || []).push({id: 'hm-' + k + '-2000', d: '2000-01-01', v: String(s.p[k])}); }
    if (has(s.p.smicD) && num(s.p.smic) > 0) (s.hist.smic = s.hist.smic || []).push({id: 'hm-smic-' + s.p.smicD, d: s.p.smicD, v: String(s.p.smic)});
    s.p.histV1 = '1';
  }
  s.acts = (s.acts || []).map(o => expandAct(migrate({...o})));
  for (const a of s.acts) {
    if (String(a.id).startsWith('o') && !(a.days || []).some(d => d && d.date) && !has(a.jours)) {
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
  return s;
}
const packS = () => { const meta = {...S}; delete meta.acts; const acts = S.acts.map(compactAct); const chunks = []; for (let i = 0; i < acts.length; i += 300) chunks.push(acts.slice(i, i + 300)); return {meta, chunks}; };
