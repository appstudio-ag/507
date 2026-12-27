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
// R : {titre, sous, tuiles: [[nom, valeur]], tables: [{titre, cols: [{t, g (à gauche), max, min, libre, ap (après impôt : fond pâle)}], po (pages en portrait), rows (liste de cases, ou {sous: 1, c: cases} pour une ligne « dont »), total, note}], pied}
function recapPdf(R) {
  const X = 30, GR = '#5B6675', D = pdfDoc(R.titre); let y = 46, po = R.po || 0, L = po ? 535 : 782, BAS = po ? 799 : 552; // R.po : première page en portrait
  D.page(po); D.texte(R.titre, X, y, 17, {b: 1}); y += 16;
  for (const l of pdfLignes(R.sous, L, 8.5)) { D.texte(l, X, y, 8.5, {c: GR}); y += 11; }
  y += 4; let x = X;
  for (const [k, v] of R.tuiles) {
    const w = Math.max(pdfLarg(k, 8), pdfLarg(v, 12, 1)) + 20; if (x + w > X + L) { x = X; y += 44; }
    D.fond(x, y, w, 37, '#F3F4F7'); D.texte(k, x + 10, y + 14, 8, {c: GR}); D.texte(v, x + 10, y + 29, 12, {b: 1}); x += w + 7;
  }
  y += 37;
  for (const T of R.tables) {
    if (!!T.po !== !!po) { po = T.po; L = po ? 535 : 782; BAS = po ? 799 : 552; D.page(po); y = 44; } // l'orientation change : nouvelle page
    const serre = T.cols.length > 9, S = serre ? 7 : T.po ? 7.5 : 8.5, ST = serre ? 6 : T.po ? 7 : 8, G = serre ? 2.5 : T.po ? 3 : 4, C = T.cols, all = T.total ? [...T.rows, T.total] : T.rows, cs = r => r.c || r;
    // largeurs : le plus long mot du titre ou la plus longue valeur, puis la place restante partagée (ou donnée à la colonne « libre »)
    const W = C.map((c, i) => Math.max(c.min || 0, Math.min(c.max || (serre && c.g ? 105 : 999), Math.max(...c.t.split(' ').map(m => pdfLarg(m, ST, 1)), ...all.map(r => pdfLarg(cs(r)[i], S, r === T.total)))) + 2 * G)), li = C.findIndex(c => c.libre), som = a => a.reduce((s, v) => s + v, 0);
    if (li >= 0) W[li] = L - som(W.filter((_, i) => i !== li)); else { const r = (L - som(W)) / W.length; W.forEach((_, i) => { W[i] += r; }); }
    const bord = W.map((_, i) => X + som(W.slice(0, i)));
    const ligne = (r, o = {}) => { // o.t : titres, o.b : total, r.sous : ligne « dont »
      const b = o.t || o.b, z = o.t ? ST : S, c = cs(r).map((v, i) => pdfLignes(v, W[i] - 2 * G + .01, z, b)), nl = Math.max(...c.map(a => a.length)), h = nl * (z + 1.5) + 5;
      return {h, dessine() {
        C.forEach((k, i) => { if (k.ap) D.fond(bord[i], y, W[i], h, '#F3F4F7', 0); });
        c.forEach((a, i) => a.forEach((v, k) => D.texte(v, C[i].g ? bord[i] + G + (r.sous ? 6 : 0) : bord[i] + W[i] - G, y + z + 1.5 + (k + (o.t ? nl - a.length : 0)) * (z + 1.5), z, {b, c: o.t || r.sous ? GR : undefined, d: !C[i].g})));
        if (o.b) D.trait(X, y, L, 1, '#15202B'); y += h; if (!o.b) D.trait(X, y, L, .6, '#E6E9EF');
      }};
    };
    const tete = ligne(C.map(c => c.t), {t: 1}), suite = () => { D.page(po); y = 44; };
    // un tableau qui tient sur une page n'est pas coupé ; sinon le total suit toujours au moins une ligne
    const lg = all.map(r => ligne(r, {b: r === T.total})), nt = T.note ? pdfLignes(T.note, L, 8) : [], tout = 29 + tete.h + som(lg.map(l => l.h)) + nt.length * 11;
    if (y > 44 && (y + tout > BAS && 44 + tout <= BAS || y + 30 + tete.h + 40 > BAS)) suite(); else y += 24;
    D.texte(T.titre, X, y, 11, {b: 1}); y += 5; tete.dessine();
    lg.forEach((l, i) => { if (y + l.h + (T.total && i === lg.length - 2 ? lg[i + 1].h : 0) > BAS) { suite(); tete.dessine(); } l.dessine(); });
    for (const l of nt) { y += 11; D.texte(l, X, y, 8, {c: GR}); }
  }
  for (let i = 0; i < D.nb; i++) { const v = D.sur(i), b = v ? 821 : 574; D.texte(R.pied, X, b, 8, {c: GR}); D.texte('Page ' + (i + 1) + ' sur ' + D.nb, X + (v ? 535 : 782), b, 8, {c: GR, d: 1}); }
  return D.fin();
}
