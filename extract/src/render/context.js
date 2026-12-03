// Render context — the bridge between package parts and HTML emission
// (adapted from PPTX2HTML, MIT). Media parts become cached data URIs so the
// emitted document is self-contained; failures bubble to the slide-level
// catch in the document renderer and surface as error diagnostics.

export class RenderContext {
  constructor(pkg, diag) { this.pkg = pkg; this.diag = diag; this.uriCache = new Map(); }
  url(partName) { // media part -> data URI; cached; null + loud diagnostic when the
    // part is not embeddable media (04-01, decision 10: the original
    // slideLayout-XML-as-image defect was completely silent)
    let uri = this.uriCache.get(partName);
    if (uri === undefined) {
      const mime = this.pkg.mimeOf(partName);
      if (!mime || !(mime.startsWith('image/') || mime.startsWith('video/'))) {
        this.diag.addOnce('error', `refusing to embed non-media part ${partName} (${mime}) as a data URI`);
        uri = null;
      } else {
        const b64 = Buffer.from(this.pkg.bytes(partName)).toString('base64');
        uri = `data:${mime};base64,${b64}`;
      }
      this.uriCache.set(partName, uri);
    }
    return uri;
  }
  cssPx(emu) { return Math.round(emu / 9525); }
}
