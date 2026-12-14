// 507 · rendu des pages d'un PDF en images, pour la visionneuse (V21).
// Ce module tourne DANS un processus isolé (Web Worker créé par lecteur.js), privé d'accès au réseau avant son chargement.
// Il n'a accès ni à la page, ni aux données de l'appli, ni au jeton Google. Il rend chaque page en image (OffscreenCanvas) :
// pas de scripts, pas de formulaires, pas de liens, pas de polices du système ; l'appli ne reçoit que des images et la place
// des textes (pour encadrer les valeurs lues). Rien n'est gardé : le processus est arrêté juste après.
const V = new URL(import.meta.url).search;
const url = p => new URL(p + V, import.meta.url).href;

// toiles hors écran (pas de document dans un worker)
class Toiles {
  constructor() {}
  create(w, h) { if (w <= 0 || h <= 0) throw new Error('taille'); const canvas = new OffscreenCanvas(w, h); return {canvas, context: canvas.getContext('2d', {willReadFrequently: true})}; }
  reset(c, w, h) { c.canvas.width = w; c.canvas.height = h; }
  destroy(c) { if (c.canvas) { c.canvas.width = c.canvas.height = 0; } c.canvas = null; c.context = null; }
  getNoAlphaContext(c) { return c.getContext('2d', {alpha: false, willReadFrequently: true}); }
}
class Filtres { addFilter() { return 'none'; } addHCMFilter() { return 'none'; } addAlphaFilter() { return 'none'; } addLuminosityFilter() { return 'none'; } addKnockoutFilter() { return 'none'; } addHighlightHCMFilter() { return 'none'; } addSelectionHCMFilter() { return 'none'; } addSelectionFilter() { return 'none'; } createSelectionStyle() { return null; } destroy() {} }
// le sous-processus d'analyse est créé ici ; ensuite plus aucun processus ni accès réseau possible
const SousProcessus = self.Worker; try { self.Worker = undefined; } catch (e) {}
class Donnees { async fetch() { throw new Error('réseau coupé'); } }

self.onmessage = async e => {
  const {data, pages: maxP, largeur} = e.data || {};
  try {
    const pdfjs = await import(url('./lib/pdf.min.mjs'));
    // analyse du PDF dans un sous-processus, isolé de la même façon (réseau coupé avant le chargement de PDF.js)
    const ws = 'for (const k of ["fetch", "XMLHttpRequest", "WebSocket", "EventSource", "importScripts", "Worker", "SharedWorker"]) { try { self[k] = undefined; } catch (e) {} }\n' + 'import(' + JSON.stringify(url('./lib/pdf.worker.min.mjs')) + ');';
    const bu = URL.createObjectURL(new Blob([ws], {type: 'text/javascript'}));
    const sw = new SousProcessus(bu, {type: 'module', name: 'analyse-pdf'}); setTimeout(() => URL.revokeObjectURL(bu), 30000);
    await new Promise((ok, ko) => { const on = ev => { if (ev.data && ev.data.action === 'ready') { sw.removeEventListener('message', on); ok(); } }; sw.addEventListener('message', on); sw.addEventListener('error', () => ko(new Error('worker')), {once: true}); });
    const worker = new pdfjs.PDFWorker({port: sw, verbosity: 0});
    const task = pdfjs.getDocument({data, worker, verbosity: 0, isEvalSupported: false, disableFontFace: true, useSystemFonts: false, enableXfa: false, disableAutoFetch: true, disableStream: true, disableRange: true, useWorkerFetch: false, stopAtErrors: false, isOffscreenCanvasSupported: true, CanvasFactory: Toiles, FilterFactory: Filtres, BinaryDataFactory: Donnees, ownerDocument: null}), doc = await task.promise;
    if (doc.numPages > maxP) throw Object.assign(new Error('pages'), {code: 'pages'});
    const out = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p);
      const v1 = page.getViewport({scale: 1}), sc = Math.min(3, Math.max(1, largeur / v1.width)), vp = page.getViewport({scale: sc});
      const canvas = new OffscreenCanvas(Math.ceil(vp.width), Math.ceil(vp.height)), ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({canvasContext: ctx, canvas, viewport: vp, annotationMode: pdfjs.AnnotationMode.ENABLE}).promise;
      const img = await canvas.convertToBlob({type: 'image/jpeg', quality: .9});
      const tc = await page.getTextContent(), W = vp.width, H = vp.height;
      const items = tc.items.filter(it => typeof it.str === 'string' && it.str.trim()).map(it => {
        const h = Math.abs(it.transform[3]) || it.height || 10, x = it.transform[4], y = it.transform[5];
        const a = vp.convertToViewportPoint(x, y - h * .25), b = vp.convertToViewportPoint(x + (it.width || 0), y + h * .95);
        const x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]);
        return {s: it.str, x: x0 / W, y: y0 / H, w: (x1 - x0) / W, h: (y1 - y0) / H};
      });
      out.push({img, w: W, h: H, items});
      page.cleanup();
    }
    await task.destroy(); try { worker.destroy(); } catch (x) {} sw.terminate();
    self.postMessage({ok: true, pages: out});
  } catch (er) { self.postMessage({ok: false, err: er && er.code ? er.code : 'illisible', msg: String(er && er.message || er)}); }
};
