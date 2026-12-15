'use strict'; // 507 · Données : import Orlaim (texte tabulé), clé de doublon (voir CARTE.md)
// ---------- import Orlaim (texte tabulé) ----------
function parseOrlaim(txt) {
  const all = String(txt || '').replace(/^﻿/, '').split(/\r?\n/);
  const norm = h => String(h || '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/^date (de |d')?/, '').trim(); // « Date de début » → « debut »
  // #120 CSV : tabulation, point-virgule ou virgule ; la ligne d'en-têtes peut venir après un bandeau (export d'une autre appli)
  const splitBy = (l, sep) => { const o = []; let cur = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === sep && !q) { o.push(cur); cur = ''; } else cur += ch; } o.push(cur); return o; };
  let hi = -1, sep = ';', hd = [];
  for (let i = 0; i < Math.min(all.length, 40) && hi < 0; i++) for (const sp of ['\t', ';', ',']) { if (!all[i].includes(sp)) continue; const h = splitBy(all[i], sp).map(norm); if ((h.includes('du') || h.includes('debut')) && (h.includes('au') || h.includes('fin')) && h.some(x => /^(employeur|heure|brut|type|cachet)/.test(x))) { hi = i; sep = sp; hd = h; break; } }
  if (hi < 0) return [];
  const lines = all.slice(hi + 1).filter(l => l.trim());
  const splitL = l => splitBy(l, sep);
  const idx = n => hd.findIndex(h => n.some(x => h === x || h.startsWith(x)));
  const iDu = idx(['du', 'debut']), iAu = idx(['au', 'fin']), iT = idx(['type']), iP = idx(['paie', 'annexe', 'categorie', 'statut']), iE = idx(['employeur', 'organisme', 'emp']), iH = idx(['heures', 'heure', 'h']), iB = idx(['brut', 'salaire brut']), iC = idx(['cachets', 'cachet']);
  const iN = hd.findIndex(h => h === 'net' || h.startsWith('net avant')), iNI = idx(['net imposable']), iNP = idx(['net paye', 'net verse']), iR = idx(['reglement', 'paiement', 'paye le']), iO = idx(['note', 'commentaire']), iF = idx(['frais']), iK = idx(['km', 'kilometr']);
  const toISO = s => { s = (s||'').trim(); let m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})(?:\s.*)?$/); if (m) { const y = m[3].length === 2 ? '20' + m[3] : m[3]; return y + '-' + m[2].padStart(2,'0') + '-' + m[1].padStart(2,'0'); } m = s.match(/^(\d{4}-\d{2}-\d{2})/); return m ? m[1] : ''; };
  const amt = v => String(v || '').replace(/[€\s  ]/g, ''); // « 1 120,36 € » → « 1120,36 »
  const amt0 = v => { const x = amt(v); return x && num(x) !== 0 ? x : ''; }; // « 0,00 » = pas saisi
  const out = [];
  for (const l of lines) {
    const c = splitL(l);
    const start = toISO(c[iDu]);
    if (!start) { if (c.length === 1 && out.length && iO >= 0 && l.trim()) { const p = out[out.length - 1]; p.note = (p.note ? p.note + '\n' : '') + l.trim(); } continue; } // note écrite sur plusieurs lignes
    const end = toISO(c[iAu]) || start;
    const t = (c[iT] || '').trim().toLowerCase(), pc = iP >= 0 ? (c[iP] || '').trim().toLowerCase() : '';
    const type = /^fo|forma/.test(t) ? 'formation' : /mala|pater|^ma$/.test(t) ? 'maladie' : /accid|^at$/.test(t) ? 'at' : /mater|adop|^mt$/.test(t) ? 'maternite' : /susp/.test(t) ? 'suspension' : 'emploi';
    const a = blankAct(type);
    a.id = newId('o'); a.start = start; a.end = end; a.per = ymOf(start);
    a.emp = (c[iE] || '').trim(); a.heures = iH >= 0 ? amt(c[iH]) : ''; a.brut = iB >= 0 ? amt(c[iB]) : ''; a.brutc = a.brut; a.auto = false;
    if (iC >= 0) a.cachets = amt0(c[iC]); if (iN >= 0) a.netai = amt0(c[iN]); if (iNI >= 0) a.netimp = amt0(c[iNI]); if (iNP >= 0) a.netpaye = amt0(c[iNP]);
    if (iR >= 0) { const r = toISO(c[iR]); if (r) { a.reglement = r; a.regAuto = false; } }
    if (iO >= 0 && (c[iO] || '').trim()) a.note = c[iO].trim();
    if (iF >= 0) a.frais = amt0(c[iF]); if (iK >= 0) a.km = amt0(c[iK]);
    if (has(a.netai) && has(a.brut)) a.brutb = a.brut;
    if (has(a.netai) || has(a.netpaye)) a.docs = {...(a.docs || {}), bulletin: true};
    a.hAuto = false;
    const k = t + ' ' + pc;
    if (/artiste|\bart/.test(k)) a.cat = 'artiste'; else if (/auto|micro|factur/.test(k)) a.cat = 'ae'; else if (/r[ée]gime g|\brg\b/.test(k)) a.cat = 'rg';
    a.jours = String(Math.max(1, Math.min(actDur(a), Math.round(num(a.heures) / 8) || 1)));
    out.push(a);
  }
  return out;
}
const dupKey = a => [a.start, a.end, (a.emp||'').trim(), num(a.heures), brutOf(a)].join('|');
