'use strict'; // 507 · Interface : $, esc, icônes (I), état de l'interface (U), cache de calcul, changed (enregistrer), toast (voir CARTE.md)
// ===================================================================
// Interface — infrastructure, Accueil, Agenda
// ===================================================================
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SUGS = {};
const svg = p => '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>';
const I = {
  home: svg('<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'),
  cal: svg('<rect x="3" y="4.5" width="18" height="16.5" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  bars: svg('<path d="M6 20V11M12 20V4M18 20v-6"/>'),
  shield: svg('<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/>'),
  folder: svg('<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 10h18"/>'),
  sliders: svg('<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>'),
  left: svg('<path d="m15 18-6-6 6-6"/>'), right: svg('<path d="m9 18 6-6-6-6"/>'), down: svg('<path d="m6 9 6 6 6-6"/>'), up: svg('<path d="m6 15 6-6 6 6"/>'),
  x: svg('<path d="M18 6 6 18M6 6l12 12"/>'),
  pen: svg('<path d="M4 20h4L19 9l-4-4L4 16z"/>'),
  doc: svg('<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>'),
  link: svg('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
  safe: svg('<rect x="3" y="4" width="18" height="15" rx="2"/><circle cx="12" cy="11.5" r="3"/><path d="M7 19v2M17 19v2"/>'),
  copy: svg('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>'),
  trash: svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
  check: svg('<path d="m5 12 5 5 9-10"/>'),
  bank: svg('<path d="M3 10h18L12 4zM5 10v8M9 10v8M15 10v8M19 10v8M3 20h18"/>'),
  refresh: svg('<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>'),
};
const U = {page:'home', homeYm:null, payYm:null, payOpen:false, agYm:null, agHi:null, revSel:null, droitsTab:'ft', car:null, delArm:null, simAnn:null, simH:null, simSR:null, simKeep:false, revColsOpen:false};
window.__U = U;
let CACHE = null;
const calc = () => CACHE || (CAPC = null, CACHE = simulate());
let saveT = null;
function changed(noRender) {
  CACHE = CAPC = null; S.updatedAt = Date.now();
  clearTimeout(saveT); saveT = setTimeout(saveLocal, 250);
  if (!noRender) renderAll();
}
function saveLocal() { saveLocal0(); if (typeof cloudPush === 'function') cloudPush(); }
function saveLocal0() {
  if (TEST) return; // mode test : rien n'est gardé
  syncStamp(); sySave();
  try { localStorage.setItem(LSKEY, JSON.stringify(serialize())); } catch (e) { toast('Stockage local plein ou indisponible'); }
}
let toastT = null;
function toast(msg, ms=2200) { const t = $('#toast'), ok = /enregistré/i.test(msg) && msg.length < 40; t.innerHTML = (ok ? '<span class="tok">' + I.check + '</span>' : '') + esc(msg); t.classList.toggle('ok', ok); t.classList.remove('on'); void t.offsetWidth; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); } // #196·10
