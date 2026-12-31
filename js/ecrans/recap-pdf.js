'use strict'; // 507 · Écrans : récapitulatif de l'année en vrai fichier PDF, fabriqué dans l'appli, sans fenêtre d'impression (voir CARTE.md)
// Polices Helvetica, présentes dans tous les lecteurs de PDF : rien à charger. Largeurs des lettres (millièmes), codes 32 à 255 (Windows-1252).
const PDF_W = {n: '278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584 350 556 350 222 556 333 1000 556 556 333 1000 667 333 1000 350 611 350 350 222 222 333 333 350 556 1000 333 1000 500 333 944 350 500 667 278 333 556 556 556 556 260 556 333 737 370 556 584 333 737 333 400 584 333 333 333 556 537 278 333 333 365 556 834 834 834 611 667 667 667 667 667 667 1000 722 667 667 667 667 278 278 278 278 722 722 778 778 778 778 778 584 778 722 722 722 722 667 667 611 556 556 556 556 556 556 889 500 556 556 556 556 278 278 278 278 556 556 556 556 556 556 556 584 611 556 556 556 556 500 556 500', b: '278 333 474 556 556 889 722 238 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 333 333 584 584 584 611 975 722 722 722 722 667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667 667 611 333 278 333 584 556 333 556 611 556 611 556 333 611 611 278 278 556 278 889 611 611 611 611 389 556 333 611 556 778 556 556 500 389 280 389 584 350 556 350 278 556 500 1000 556 556 333 1000 667 333 1000 350 611 350 350 278 278 500 500 350 556 1000 333 1000 556 333 944 350 500 667 278 333 556 556 556 556 280 556 333 737 370 556 584 333 737 333 400 584 333 333 333 611 556 278 333 333 365 556 834 834 834 611 722 722 722 722 722 722 1000 722 667 667 667 667 278 278 278 278 722 722 778 778 778 778 778 584 778 722 722 722 722 667 667 611 556 556 556 556 556 556 889 556 556 556 556 556 278 278 278 278 611 611 611 611 611 611 611 584 611 611 611 611 611 556 611 556'};
const PDF_CP = '€\0‚ƒ„…†‡ˆ‰Š‹Œ\0Ž\0\0‘’“”•–—˜™š›œ\0žŸ'; // codes 128 à 159
// texte → codes Windows-1252 : espaces fines et signe moins ramenés aux signes courants, lettre inconnue sans son accent, sinon « ? »
function pdfCodes(t) {
  const o = [];
  for (const c of String(t == null ? '' : t).normalize('NFC').replace(/[\s\u00a0\u2000-\u200a\u202f\u205f]/g, ' ').replace(/[\u2010\u2011\u2212]/g, '-').replace(/[\u0000-\u001f\u200b-\u200f\u2060\ufe0f]/g, '')) {
    const n = c.codePointAt(0), k = PDF_CP.indexOf(c), s = c.normalize('NFD')[0], m = s.codePointAt(0);
    o.push(n < 127 || (n > 160 && n < 256) ? n : k >= 0 ? 128 + k : m < 127 ? m : 63);
  }
  return o;
}
const pdfLarg = (t, s, b) => { const w = PDF_W[b ? 'b' : 'n'], T = typeof w === 'string' ? (PDF_W[b ? 'b' : 'n'] = w.split(' ').map(Number)) : w; return pdfCodes(t).reduce((x, c) => x + (T[c - 32] || 0), 0) * s / 1000; };
// lignes qui tiennent dans la largeur ; un mot trop long est coupé
function pdfLignes(t, l, s, b) {
  const o = []; let x = '';
  for (let m of String(t).split(/[ \n]+/)) {
    if (x && pdfLarg(x + ' ' + m, s, b) <= l) { x += ' ' + m; continue; }
    if (x) o.push(x);
    while (pdfLarg(m, s, b) > l && m.length > 1) { let n = m.length - 1; while (n > 1 && pdfLarg(m.slice(0, n), s, b) > l) n--; o.push(m.slice(0, n)); m = m.slice(n); }
    x = m;
  }
  o.push(x); return o;
}
// logo 507 (icon-512.png) en traits, net à l'impression : contours des chiffres, sur un carré de 100
const PDF_507 = '62.8 33.2 62.7 33.3 62.7 40.5 62.8 40.7 66.6 40.7 66.7 40.5 66.7 37.5 66.8 37.2 73.3 37.2 73.6 37.6 66.1 54.9 66.2 55.1 71.1 55.1 71.4 54.6 79.2 36.4 79.3 33.3 79.2 33.2|23.9 33.2 23.7 34.4 22.7 45.4 22.9 45.5 27.2 45.5 28 44.8 29.2 44.1 30.4 43.9 31.7 44.1 32.6 44.5 33.4 45.2 33.7 45.7 34.1 46.7 34.2 48 34.1 48.9 33.8 49.7 33 50.6 32.5 51.1 31.9 51.4 30.7 51.6 29.1 51.3 28.6 51.1 27.8 50.6 27.2 49.7 26.9 49.1 26.9 48.4 26.7 48.1 22.2 48.1 22.1 48.2 22.1 49.2 22.3 50.1 22.9 51.6 23.7 52.8 25 54 26.9 55 28.1 55.4 29.7 55.6 31.8 55.6 33.6 55.2 35.1 54.6 36.4 53.6 37.5 52.6 38 51.7 38.8 49.8 39 48.2 38.9 46.6 38.6 45.2 38 43.8 37.1 42.6 36.2 41.8 34.9 41.1 33.8 40.6 32.6 40.4 30.2 40.4 28.6 40.8 27.3 41.6 27.1 41.4 27.5 37.7 27.6 37.4 37 37.4 37.1 37.2 37.1 33.3|50.5 32.5 47.8 32.8 46.2 33.4 44.5 34.6 43.4 35.8 42.4 37.3 41.7 39.2 41.2 41.7 41.1 44.9 41.2 47.1 41.9 49.7 42.6 51.3 43.8 53 45.4 54.2 47.4 55.2 49.6 55.6 51.1 55.6 53.4 55.4 55.2 54.8 57.1 53.7 58.3 52.4 59.4 50.8 60.1 48.8 60.5 46.7 60.5 42.8 60.3 40.5 59.9 38.8 58.9 36.7 58 35.4 56.3 34 55 33.2 54 32.9 52.8 32.6|50.6 37.1 52 37.1 52.9 37.5 53.9 38.1 54.5 38.7 55.1 39.9 55.3 40.6 55.6 42.5 55.7 43.9 55.6 45.8 55.4 47.1 55.1 48.3 54.5 49.3 53.7 50.2 52.9 50.8 52.1 51 51 51.1 49.6 51 48.8 50.8 47.9 50.2 47.3 49.5 46.7 48.4 46.3 47.2 46.1 45.7 46 44.2 46.1 42.4 46.3 41 46.7 39.7 47.1 38.9 47.8 38.1 48.6 37.5 49.7 37.1';
// pages A4 en points, à l'horizontale ou en portrait (page(1)) ; y compté depuis le haut
function pdfDoc(titre) {
  const P = []; let p, H = 595;
  const n = v => (Math.round(v * 100) / 100).toString(), hex = t => pdfCodes(t).map(c => c.toString(16).padStart(2, '0')).join(''), rgb = c => [1, 3, 5].map(i => n(parseInt(c.slice(i, i + 2), 16) / 255)).join(' ');
  const D = {
    page(po) { P.push(p = []); p.po = !!po; H = po ? 842 : 595; }, get nb() { return P.length; }, sur(i) { p = P[i]; H = p.po ? 842 : 595; return p.po; },
    texte(t, x, y, s, {b, c = '#15202B', d} = {}) { if (d) x -= pdfLarg(t, s, b); p.push('BT /F' + (b ? 2 : 1) + ' ' + n(s) + ' Tf ' + rgb(c) + ' rg ' + n(x) + ' ' + n(H - y) + ' Td <' + hex(t) + '> Tj ET'); },
    trait(x, y, l, e, c) { p.push(rgb(c) + ' RG ' + n(e) + ' w ' + n(x) + ' ' + n(H - y) + ' m ' + n(x + l) + ' ' + n(H - y) + ' l S'); },
    fond(x, y, l, h, c, r = 6) { // rectangle aux coins arrondis
      const k = r * .45, a = H - y, z = a - h, d = x + l, f = (...v) => v.map(n).join(' ');
      p.push(rgb(c) + ' rg ' + f(x + r, a) + ' m ' + f(d - r, a) + ' l ' + f(d - k, a, d, a - k, d, a - r) + ' c ' + f(d, z + r) + ' l ' + f(d, z + k, d - k, z, d - r, z) + ' c ' + f(x + r, z) + ' l ' + f(x + k, z, x, z + k, x, z + r) + ' c ' + f(x, a - r) + ' l ' + f(x, a - k, x + k, a, x + r, a) + ' c f');
    },
    forme(x, y, e, d, c) { p.push(rgb(c) + ' rg ' + d.split('|').map(t => { const a = t.split(' ').map(Number); let o = ''; for (let i = 0; i < a.length; i += 2) o += n(x + a[i] * e) + ' ' + n(H - y - a[i + 1] * e) + (i ? ' l ' : ' m '); return o + 'h'; }).join(' ') + ' f*'); }, // contours, trous compris
    logo(x, y, l) { const e = l / 100; D.fond(x, y, l, l, '#15202B', 22 * e); D.forme(x, y, e, PDF_507, '#FFFFFF'); D.fond(x + 27 * e, y + 65 * e, 46 * e, 5 * e, '#3A4654', 2.5 * e); D.fond(x + 27 * e, y + 65 * e, 32 * e, 5 * e, '#E8A33D', 2.5 * e); D.forme(x, y, e, '56 65 59.2 65 59.2 70 56 70', '#E8A33D'); },
    fin() { // que des caractères simples : une lettre = un octet, les positions sont donc exactes
      const u16 = 'FEFF' + Array.from({length: titre.length}, (_, i) => titre.charCodeAt(i).toString(16).padStart(4, '0')).join(''), F = b => '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica' + b + ' /Encoding /WinAnsiEncoding >>';
      const O = ['<< /Type /Catalog /Pages 2 0 R /Lang (fr-FR) /ViewerPreferences << /DisplayDocTitle true >> >>', '<< /Type /Pages /Count ' + P.length + ' /Kids [' + P.map((_, i) => 6 + 2 * i + ' 0 R').join(' ') + '] >>', F(''), F('-Bold'), '<< /Title <' + u16 + '> /Creator (507) >>'];
      P.forEach((q, i) => { const s = q.join('\n'); O.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + (q.po ? '595 842' : '842 595') + '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + (7 + 2 * i) + ' 0 R >>', '<< /Length ' + s.length + ' >>\nstream\n' + s + '\nendstream'); });
      let o = '%PDF-1.4\n'; const pos = O.map((s, i) => { const at = o.length; o += (i + 1) + ' 0 obj\n' + s + '\nendobj\n'; return at; }), x = o.length;
      return o + 'xref\n0 ' + (O.length + 1) + '\n0000000000 65535 f \n' + pos.map(v => String(v).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size ' + (O.length + 1) + ' /Root 1 0 R /Info 5 0 R >>\nstartxref\n' + x + '\n%%EOF\n';
    }
  };
  return D;
}
// R : {titre, sous, tuiles: [[nom, valeur]], large (tuiles sur toute la largeur), logo (507 en haut à droite), tables: [{titre, cols: [{t, g (à gauche), max, min, libre, ap (après impôt : fond pâle)}], po (pages en portrait), rows (liste de cases, ou {sous: 1, c: cases} pour une ligne « dont »), total, note, saut (commence une page), rows aussi {gr: titre} (nom d'un groupe, répété « suite » en haut de page) et {st: 1, c: cases} (sous-total), court (présentation de la déclaration : la colonne libre garde sa largeur, la place restante va aux autres, les montants restent près des noms ; titres sur fond pâle, « manque » en orange)}], pied}
function recapPdf(R) {
  const X = 30, GR = '#5B6675', D = pdfDoc(R.titre); let y = 46, po = R.po || 0, L = po ? 535 : 782, BAS = po ? 799 : 552; // R.po : première page en portrait
  D.page(po); if (R.logo) D.logo(X + L - 40, 28, 40); D.texte(R.titre, X, y, 17, {b: 1}); y += 16;
  for (const l of pdfLignes(R.sous, L, 8.5)) { D.texte(l, X, y, 8.5, {c: GR}); y += 11; }
  y += 4; let x = X;
  for (const [k, v] of R.tuiles) {
    const w = R.large ? (L - 7 * (R.tuiles.length - 1)) / R.tuiles.length : Math.max(pdfLarg(k, 8), pdfLarg(v, 12, 1)) + 20; if (x + w > X + L + .01) { x = X; y += 44; }
    D.fond(x, y, w, 37, '#F3F4F7'); D.texte(k, x + 10, y + 14, 8, {c: GR}); D.texte(v, x + 10, y + 29, 12, {b: 1}); x += w + 7;
  }
  y += 37;
  for (const T of R.tables) {
    if (T.saut || !!T.po !== !!po) { po = T.po; L = po ? 535 : 782; BAS = po ? 799 : 552; D.page(po); y = 44; } // saut demandé, ou l'orientation change : nouvelle page
    const serre = T.cols.length > 9, ct = !!T.court, S = serre ? 7 : ct && T.cols.length < 5 ? 8.5 : T.po ? 7.5 : 8.5, ST = serre ? 6 : T.po ? 7 : 8, G = serre ? 2.5 : T.po ? 3 : 4, C = T.cols, all = T.total ? [...T.rows, T.total] : T.rows, cs = r => r.c || r;
    // largeurs : le plus long mot du titre ou la plus longue valeur, puis la place restante partagée (ou donnée à la colonne « libre »)
    const W = C.map((c, i) => Math.max(c.min || 0, Math.min(c.max || (serre && c.g ? 105 : 999), Math.max(...c.t.split(' ').map(m => pdfLarg(m, ST, 1)), ...all.filter(r => !r.gr).map(r => pdfLarg(cs(r)[i], S, r === T.total || r.st)))) + 2 * G)), li = C.findIndex(c => c.libre), som = a => a.reduce((s, v) => s + v, 0);
    if (li >= 0) { const a = L - som(W.filter((_, i) => i !== li)); if (ct && W[li] < a) { const r = (a - W[li]) / (W.length - 1); W.forEach((_, i) => { if (i !== li) W[i] += r; }); } else W[li] = a; } else { const r = (L - som(W)) / W.length; W.forEach((_, i) => { W[i] += r; }); }
    const bord = W.map((_, i) => X + som(W.slice(0, i)));
    const groupe = t => { const a = pdfLignes(t, L - 2 * G, 9, 1), h = 10 + a.length * 11 + 4; return {h, dessine() { a.forEach((v, k) => D.texte(v, X + G, y + 18 + k * 11, 9, {b: 1})); y += h; D.trait(X, y, L, .8, '#9AA5B4'); }}; };
    let air = 1.5; // V24.83 déclaration : place au-dessus et au-dessous des lignes, resserrée si le tableau tient alors sur la page entamée
    const ligne = (r, o = {}) => { // o.t : titres, o.b : total, r.sous : ligne « dont »
      const b = o.t || o.b, z = o.t ? ST : S, c = cs(r).map((v, i) => pdfLignes(v, W[i] - 2 * G + .01, z, b)), nl = Math.max(...c.map(a => a.length)), m = ct ? air : 0, h = nl * (z + 1.5) + 5 + 2 * m;
      return {h, dessine() {
        if (ct && o.t) D.fond(X, y, L, h, '#EAF0F7', 0);
        C.forEach((k, i) => { if (k.ap) D.fond(bord[i], y, W[i], h, '#F3F4F7', 0); });
        c.forEach((a, i) => a.forEach((v, k) => D.texte(v, C[i].g ? bord[i] + G + (r.sous ? 6 : 0) : bord[i] + W[i] - G, y + m + z + 1.5 + (k + (o.t ? nl - a.length : 0)) * (z + 1.5), z, {b, c: o.t || r.sous ? GR : ct && v === 'manque' ? '#B45309' : ct && v === '–' ? '#A9B2BF' : undefined, d: !C[i].g})));
        if (o.b) D.trait(X, y, L, r.st ? .8 : 1, r.st ? '#9AA5B4' : '#15202B'); y += h; if (!o.b) D.trait(X, y, L, .6, '#E6E9EF');
      }};
    };
    const suite = () => { D.page(po); y = 44; };
    // un tableau qui tient sur une page n'est pas coupé ; sinon le total suit toujours au moins une ligne
    const nt = T.note ? pdfLignes(T.note, L, 8) : []; let tete, lg, tout;
    const mesure = a => { air = a; tete = ligne(C.map(c => c.t), {t: 1}); lg = all.map(r => r.gr ? groupe(r.gr) : ligne(r, {b: r === T.total || r.st})); tout = 29 + tete.h + som(lg.map(l => l.h)) + nt.length * 11; return y + tout <= BAS; };
    if (!mesure(1.5) && ct && !T.saut && ![1, .5, 0].some(mesure)) mesure(1.5);
    // déclaration : un long tableau commence sur la page entamée tant qu'elle est vide à moitié, au lieu de la laisser blanche
    if (y > 44 && (y + tout > BAS && 44 + tout <= BAS && !(ct && y < BAS / 2) || y + 30 + tete.h + 40 > BAS)) { suite(); if (ct) mesure(1.5); } else if (!ct || y > 44) y += 24;
    D.texte(T.titre, X, y, 11, {b: 1}); y += 5; tete.dessine();
    let gr = ''; const colle = i => { // un nom de groupe garde ses premières lignes (tout le groupe s'il est court), un total la ligne d'avant
      if (all[i].gr) { let h = 0; for (let k = i + 1; k < all.length && !all[k].gr && h < 150; k++) h += lg[k].h; return h; }
      const n = all[i + 1]; return n && (n.st || n === T.total) ? lg[i + 1].h : 0; };
    lg.forEach((l, i) => { const r = all[i]; if (y + l.h + colle(i) > BAS) { suite(); tete.dessine(); if (gr && !r.gr && r !== T.total) groupe(gr + ' (suite)').dessine(); } if (r.gr) gr = r.gr; l.dessine(); });
    for (const l of nt) { y += 11; D.texte(l, X, y, 8, {c: GR}); }
  }
  for (let i = 0; i < D.nb; i++) { const v = D.sur(i), b = v ? 821 : 574; D.texte(R.pied, X, b, 8, {c: GR}); D.texte('Page ' + (i + 1) + ' sur ' + D.nb, X + (v ? 535 : 782), b, 8, {c: GR, d: 1}); }
  return D.fin();
}
