'use strict'; // 507 · Écran de chargement pendant la lecture d'un document (V24.31 : captures ; V24.88 : tous les PDF ; voir CARTE.md)
// L'appli derrière est floutée ; l'image lue est au centre, floue, et devient nette avec l'avancement réel donné par pdf/lecteur.js.
let CHARGE = null; // {el, fs, urls, x, i, ctl, retour}
const chargeBarre = '<div class="cgb" role="progressbar" aria-label="Avancement de la lecture" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>';
// fs : images (une par page), ou aucune pour un PDF : une feuille d'attente jusqu'à l'arrivée de sa première page (chargeImages) ; rend de quoi suivre et arrêter la lecture. Une lecture déjà en cours est abandonnée.
function chargeOuvre(fs, ctl = new AbortController()) {
  if (CHARGE) chargeStop();
  const el = document.createElement('div'); el.id = 'charge'; el.tabIndex = -1;
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Lecture en cours');
  el.innerHTML = '<div class="cgc"><div class="cgv"><img class="cgf" alt=""><img class="cgn" alt=""><div class="cgs"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><i class="cgl"></i></div>' +
    '<div class="cgr"><b></b><span class="n"></span></div>' + chargeBarre + '<button type="button" class="cgx">Annuler</button></div>';
  const C = CHARGE = {el, fs, urls: fs.map(f => URL.createObjectURL(f)), x: 0, i: -1, ctl, retour: document.activeElement};
  if (!fs.length) el.classList.add('vide');
  el.querySelector('.cgf').onerror = () => { el.querySelector('.cgv').style.display = 'none'; }; // image illisible : la barre seule, puis le message d'erreur
  el.querySelector('.cgx').onclick = e => { e.stopPropagation(); if (CHARGE === C) chargeStop(); };
  el.addEventListener('keydown', e => { if (e.key === 'Tab') { e.preventDefault(); el.querySelector('.cgx').focus(); } }); // le clavier reste dans l'écran de chargement
  document.documentElement.appendChild(el); chargeVa(C, 0); el.focus({preventScroll: true});
  el.offsetWidth; el.classList.add('on'); bkSync();
  return C;
}
// x : avancement de 0 à 1 ; ne recule jamais (une page peut être relue)
function chargeVa(C, x) {
  if (CHARGE !== C) return;
  x = C.x = Math.max(C.x, Math.min(1, x)); const n = C.fs.length || 1, i = Math.min(n - 1, Math.floor(x * n)), p = x * n - i, pc = x < 1 ? Math.min(99, Math.round(x * 100)) : 100, q = s => C.el.querySelector(s);
  if (i !== C.i) { C.i = i; if (C.urls[i]) for (const im of C.el.querySelectorAll('img')) im.src = C.urls[i]; C.el.classList.add('saut'); q('.cgn').style.clipPath = 'inset(0 0 100% 0)'; q('.cgl').style.top = '0'; C.el.offsetWidth; C.el.classList.remove('saut'); } // page suivante : repart du haut
  q('.cgr b').textContent = !x ? 'Préparation de la lecture…' : n > 1 ? 'Lecture de la page ' + (i + 1) + ' sur ' + n : 'Lecture en cours…';
  q('.cgr span').textContent = pc + ' %'; q('.cgb').setAttribute('aria-valuenow', pc); q('.cgb i').style.transform = 'scaleX(' + x + ')';
  q('.cgn').style.clipPath = 'inset(0 0 ' + (100 - p * 100) + '% 0)'; q('.cgl').style.top = p * 100 + '%';
}
// images arrivées en cours de route : première page d'un PDF, ou pages d'un PDF scanné (debut : leur lecture commence, l'avancement repart de zéro)
function chargeImages(C, fs, debut) {
  if (!C.el.isConnected || (CHARGE !== C && debut)) return;
  C.urls.forEach(u => URL.revokeObjectURL(u)); C.fs = fs; C.urls = fs.map(f => URL.createObjectURL(f));
  for (const im of C.el.querySelectorAll('img')) im.src = C.urls[0];
  C.el.classList.remove('vide');
  const q = s => C.el.querySelector(s), n = q('.cgn').style, l = q('.cgl').style, a = [n.clipPath, l.top];
  C.el.classList.add('saut'); n.clipPath = 'inset(0 0 100% 0)'; l.top = '0'; C.el.offsetWidth; C.el.classList.remove('saut'); // la page se dévoile depuis le haut, même déjà lue
  if (debut) { C.x = 0; C.i = -1; chargeVa(C, 0); } else [n.clipPath, l.top] = a;
  if (C.ferme) C.ferme();
}
// fin : la suite (fiche, visionneuse) se dessine dessous, puis l'écran s'efface
function chargeFin(C, lu) {
  if (CHARGE !== C) return;
  if (lu) chargeVa(C, 1);
  CHARGE = null; bkSync();
  if (!lu && C.retour && C.retour.isConnected) C.retour.focus({preventScroll: true});
  const part = ms => { clearTimeout(C.tm); C.ferme = null; C.tm = setTimeout(() => { C.el.classList.remove('on'); setTimeout(() => { C.el.remove(); C.urls.forEach(u => URL.revokeObjectURL(u)); }, RM() ? 0 : 320); }, ms); };
  if (lu && C.el.classList.contains('vide')) { C.ferme = () => part(450); C.tm = setTimeout(() => part(0), 700); } // PDF lu avant que sa page soit dessinée : elle est attendue 0,7 s au plus, la visionneuse en a besoin aussi
  else part(lu ? 450 : 0);
}
function chargeStop() { const C = CHARGE; if (!C) return; C.ctl.abort(); chargeFin(C, false); toast('Lecture annulée'); } // « Annuler », Retour, Échap
