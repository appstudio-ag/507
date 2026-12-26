'use strict'; // 507 · Interface : bouton d'aide de l'Accueil et page des vidéos d'aide (V23.12) (voir CARTE.md)
// Une vidéo sans lien (yt vide) n'est pas affichée. Rien de YouTube n'est chargé par l'appli : un appui ouvre le lien. Vignettes dans videos/ (<numéro>.webp).
// V23.44, V23.46 : chaque vignette est la miniature YouTube recomposée en 16/9 (432 × 243).
// V23.46 : installation en premier, démarrage rapide en deuxième, puis les autres par thème.
const VIDEOS = [
  ['Pour commencer', [
    {n: 11, yt: 'wybhVEdCnNo', d: '1:09', t: 'Installer 507', x: 'sur Android ou iPhone'},
    {n: 0, yt: 'fJGDSv5XoQ4', d: '2:58', t: 'Démarrage rapide', x: 'l’appli en 3\u00a0minutes'},
  ]],
  ['Chaque mois', [
    {n: 1, yt: '00vUQjAKNrQ', d: '2:24', t: 'Ajouter un contrat', x: 'et estimer ton brut'},
    {n: 3, yt: 'fG1RdAs7Nj0', d: '1:56', t: 'Fiche de paie et virements', x: 'tout vérifier sans calculer'},
    {n: 4, yt: 'l-GXytGBDps', d: '1:41', t: 'S’actualiser sans erreur', x: 'chaque mois, pas à pas'},
  ]],
  ['Tes droits', [
    {n: 2, yt: 'y7gPcHOMrL4', d: '1:30', t: 'Comprendre tes 507\u00a0heures', x: 'comment elles sont comptées'},
    {n: 5, yt: 'YA2BDVPXsNY', d: '1:22', t: 'Tes droits France Travail', x: 'combien par jour, jusqu’à quand'},
    {n: 6, yt: 'KpIIRHK0UVE', d: '1:52', t: 'Examen anticipé', x: 'attention au trop-perçu'},
    {n: 7, yt: 'M49g-nu3NA8', d: '2:05', t: 'Maladie, maternité', x: 'et tes 507\u00a0h\u00a0?'},
  ]],
  ['Ton argent et tes outils', [
    {n: 8, yt: 'dP0ukxs7Vm8', d: '1:33', t: 'Revenus et impôts', x: 'ce qu’il te reste à payer'},
    {n: 9, yt: '6ohr6rz9UGU', d: '1:36', t: 'Agenda et sauvegarde', x: 'tes contrats dans ton agenda'},
    {n: 10, yt: 'ay43KPGfmIw', d: '2:16', t: 'Auto-entrepreneur', x: 'ce qu’une facture change'},
  ]],
];
const vidN = () => VIDEOS.reduce((s, [, l]) => s + l.filter(v => v.yt).length, 0);
const vidSub = () => { const n = vidN(); return n + (n > 1 ? ' vidéos courtes' : ' vidéo courte'); };
// logo YouTube : ne pas changer ses couleurs, ni rien poser dessus (règles de YouTube)
const YT_I = '<svg class="yti" viewBox="0 0 40 28" aria-hidden="true"><rect width="40" height="28" rx="8" fill="#FF0033"/><path d="M16 8.2v11.6L26.2 14z" fill="#fff"/></svg>';
// sans aucune vidéo en ligne, l'Accueil garde son « ? » d'origine
const aideBtn = () => vidN() ? '<button class="ib aib" data-a="aide" aria-label="Aide : vidéos et visite guidée" aria-expanded="false"><b>?</b>' + YT_I + '</button>' : pageInfo('home');

// ---------- menu du bouton d'aide ----------
let AIM = null;
const aideM = () => AIM && AIM.isConnected ? AIM : (AIM = null);
function aideClose() { const m = aideM(); if (!m) return; AIM = null; m.remove(); const b = document.querySelector('.aib'); if (b) b.setAttribute('aria-expanded', 'false'); bkSync(); }
function aideOpen() {
  if (aideM()) return aideClose();
  const b = document.querySelector('.aib'); if (!b) return;
  const l = (a, i, t, x) => '<button data-a="' + a + '" data-k="home">' + i + '<span><b>' + t + '</b><small>' + x + '</small></span></button>';
  AIM = document.createElement('div'); AIM.className = 'aim';
  AIM.innerHTML = l('videos', YT_I, 'Vidéos d’aide', vidSub()) + l('tour', '<i>?</i>', 'Visite guidée', 'les explications de cette page') + l('faq', '<i>FAQ</i>', 'Questions fréquentes', faqN() + ' réponses rapides'); // V24.39
  b.after(AIM); b.setAttribute('aria-expanded', 'true'); bkSync();
}
// V23.13 : l'Accueil peut être redessiné pendant que le menu est ouvert (proposition d'installation du navigateur, synchro) : le menu reste ouvert
function aideKeep(m) { const b = m && U.page === 'home' && document.querySelector('.aib'); if (!b) { AIM = null; return; } b.after(m); b.setAttribute('aria-expanded', 'true'); AIM = m; }
document.addEventListener('pointerdown', e => { if (aideM() && !(e.target.closest && e.target.closest('.aim,.aib'))) aideClose(); }, true);

// ---------- page des vidéos ----------
function openVideos() {
  if (LAYERS.some(x => x.kind === 'videos')) return;
  const li = v => '<a class="vid" href="https://youtube.com/shorts/' + v.yt + '" target="_blank" rel="noopener noreferrer"><span class="vt"><img src="./videos/' + v.n + '.webp?v=' + APP_V + '" alt="" width="144" height="81" loading="lazy"><em>' + v.d + '</em></span><span class="sp"><b>' + v.t + '</b><small>' + v.x + '</small></span></a>';
  openLayer({kind: 'videos', html: () => sheet({title: 'Vidéos d’aide', sub: vidSub() + ', sur YouTube', back: true, cls: 'vds', body: VIDEOS.map(([g, l]) => [g, l.filter(v => v.yt)]).filter(([, l]) => l.length).map(([g, l]) => '<h3 class="vh">' + g + '</h3><div class="card">' + l.map(li).join('') + '</div>').join('')})});
}
