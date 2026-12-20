// Shape rendering (adapted from PPTX2HTML src/render/shape.js, MIT) —
// every non-text-only sp/cxnSp/graphicFrame gets an inline SVG inside its
// .pp-el box, BEHIND the semantic text: preset/cust geometry as one path,
// fills/patterns/images as <defs>, arrows as <marker>s. Approximations
// (unknown presets, compound lines, ignored effects) funnel through
// diagnostics — rate-limited per slide via diag.addOnce.

import { shapePath } from '../geometry/geometry.js';
import { resolveFill, resolveLine, resolveStyleFill, resolveStyleLine, DASH_MAP } from '../pptx/fill.js';
import { svgPaint, svgMarkers } from './paint.js';

// (06-02) conservative path extent (max coordinate per axis) for viewport
// sizing: a degenerate a:ext must not clip its own path — the deck's 1px
// bracket connector carries an 18px-wide bracket path inside a 1px-wide
// viewport. All builder paths use ABSOLUTE commands; every numeric pair
// after M/L/C/Q/S/T is a point (control points only overestimate — safe:
// viewBox and width/height grow together, the mapping stays 1:1), A's
// endpoint is the last pair, H/V carry one coordinate. Negative
// coordinates would still clip left (no builder emits them).
function pathExtent(d) {
  let maxX = 0, maxY = 0;
  const toks = d.match(/[MmLlHhVvCcQqSsTtAaZz]|-?\d+(?:\.\d+)?/g) ?? [];
  let i = 0, cmd = 'M';
  const next = () => parseFloat(toks[i++]);
  const pair = () => { const x = next(), y = next(); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); };
  while (i < toks.length) {
    const t = toks[i];
    if (/[A-Za-z]/.test(t)) { cmd = t; i++; continue; }
    if (cmd === 'H' || cmd === 'h') { maxX = Math.max(maxX, next()); continue; }
    if (cmd === 'V' || cmd === 'v') { maxY = Math.max(maxY, next()); continue; }
    if (cmd === 'A' || cmd === 'a') { next(); next(); next(); next(); next(); pair(); continue; }
    for (let k = 0; k < ({ M: 1, L: 1, T: 1, S: 2, Q: 2, C: 3 })[cmd] ?? 0; k++) pair();
  }
  return { maxX, maxY };
}

export function geometrySvg(element, rctx, idPrefix) {
  const node = element?.node;
  if (!node) return '';
  const spPr = node.path('p:spPr') ?? node.path('p:grpSpPr');
  const geom = element.geom ?? { w: 0, h: 0 };
  const { w, h } = geom;
  // (04-01) fills resolve r:embed against the element's OWNING part — a
  // layout-walked decoration's blip fill hangs off the layout's rels
  const fctx = { theme: rctx.theme, diag: rctx.diag, pkg: rctx.pkg, partName: element.relsPart ?? rctx.partName };

  const built = shapePath(spPr, { diag: rctx.diag }, { w, h });
  // (06-05) p:style theme refs are the LOWEST fill/stroke layer: consulted
  // only when no explicit spPr/a:ln fill element exists (null — explicit
  // a:noFill resolves {kind:'none'} and wins). The walker keeps the raw
  // node on every element, so p:style is reachable at render time with no
  // walker changes.
  const style = node.path('p:style');
  const fill = (spPr ? resolveFill(spPr, fctx) : null)
    ?? (style ? resolveStyleFill(style, fctx) : null);
  const line = (spPr ? resolveLine(spPr, fctx) : null)
    ?? (style ? resolveStyleLine(style, fctx) : null);
  if (!built && !fill && !line) return ''; // nothing resolvable — plain box

  if (built?.approximated) {
    const prst = spPr?.find('a:prstGeom')?.attr('prst');
    rctx.diag.addOnce('approx', `geometry preset ${prst ?? 'custom'} approximated`, rctx.slideIndex ?? null);
  }

  // shadows/effects ignored — one diagnostic per slide, not per shape
  if (spPr?.find('a:effectLst')?.children.length)
    rctx.diag.addOnce('approx', 'shape effects ignored (a:effectLst)', rctx.slideIndex ?? null);

  const defs = [];
  // (06-02) gradient paint on zero-extent geometry: an objectBoundingBox
  // gradient cannot resolve against a degenerate path bbox and chromium
  // paints nothing — pass the real px extents so paint.js converts the
  // gradient to userSpaceOnUse when the element box is degenerate. Solid
  // fills, patterns and non-degenerate gradients are unchanged.
  const space = (w === 0 || h === 0) ? { w, h } : null;
  const fillPaint = fill ? svgPaint(fill, `${idPrefix}-f`, rctx, space) : null;
  if (fillPaint?.defs) defs.push(fillPaint.defs);
  const fillAttr = fillPaint ? fillPaint.attr : 'none';

  // flipH/flipV on a:xfrm mirror the path inside its own viewport
  const xfrm = spPr?.find('a:xfrm');
  let transform = '';
  if (xfrm?.attr('flipH') === '1') transform += `translate(${w},0) scale(-1,1)`;
  if (xfrm?.attr('flipV') === '1') transform += `${transform ? ' ' : ''}translate(0,${h}) scale(1,-1)`;

  // stroke: the line's own fill (solid color, or gradient via defs)
  const strokePaint = line?.fill ? svgPaint(line.fill, `${idPrefix}-lf`, rctx, space) : null;
  if (strokePaint?.defs) defs.push(strokePaint.defs);
  const stroke = line ? (strokePaint ? strokePaint.attr : 'none') : 'none';

  let markers = null;
  if (line) {
    const markerColor = line.fill?.kind === 'solid' ? line.fill.color : 'black';
    markers = svgMarkers(line, `${idPrefix}-m`, markerColor);
    if (markers?.defs) defs.push(markers.defs);
  }

  // (06-02) prstDash ratios are multiples of the STROKE WIDTH (OOXML
  // ST_PresetLineDashVal: dash = 4 on / 3 off, in line-width units), not
  // raw px — the trust-boundary line rendered ~4px dots where the
  // reference shows ~12px dashes at width 3. solid maps to '' (falsy, no
  // attribute) and stays special-cased by the DASH_MAP lookup.
  const dash = line && DASH_MAP[line.dash]
    ? ` stroke-dasharray="${DASH_MAP[line.dash].split(',').map(v => Math.round(parseFloat(v) * line.w)).join(',')}"`
    : '';
  const cap = line ? ` stroke-linecap="${line.cap}"` : '';
  const strokeAttrs = line
    ? ` stroke="${stroke}" stroke-width="${line.w}"${dash}${cap} stroke-linejoin="round"` +
      (markers ? ` marker-start="${markers.start}" marker-end="${markers.end}"` : '')
    : '';

  // compound lines (dbl/thickThin/thinThick/tri): parallel strokes at ±w/3 —
  // true compound geometry is out of scope
  let extra = '';
  if (line && line.compound && line.compound !== 'sng') {
    const off = line.w / 3;
    const offsets = line.compound === 'dbl' ? [-off, off] : [-off, 0, off];
    for (const dy of offsets)
      extra += `\n  <path d="${built?.path ?? ''}" transform="translate(0,${Number(dy.toFixed(2))})" fill="none"${strokeAttrs}/>`;
    rctx.diag.addOnce('approx', `compound line (${line.compound}) rendered as parallel strokes`, rctx.slideIndex ?? null);
  }

  const transformAttr = transform ? ` transform="${transform}"` : '';
  // (05-01) a zero viewBox width or height disables SVG rendering outright
  // (SVG 1.1 §7.7) — zero-extent connectors (a:ext cx or cy = 0: the deck's
  // gradient title-underline/footer rules and the in-group flow-band
  // connectors) were emitted at the right position with the right stroke
  // and painted NOTHING. Clamp degenerate dimensions to 1: the path still
  // runs the full real axis, the stroke width covers the clamped axis, and
  // overflow:visible (already set) lets the paint bleed symmetrically.
  // Non-degenerate shapes are byte-identical to before.
  // (06-02) the viewport grows to the path's own extent — never below the
  // box or the 05-01 clamp. Shapes whose path stays inside their box
  // (every closed preset: the path touches the box edges) are
  // byte-identical; only paths that exceed a degenerate box (the bracket
  // connector class) gain viewport. Stroke overhang still relies on
  // overflow:visible as in 05-01.
  const ext = built ? pathExtent(built.path) : { maxX: 0, maxY: 0 };
  // (07-FX5, VERIFICATION gap 1) the viewport tracks the (now fractional)
  // box exactly: the Math.ceil on the path extent was harmless while boxes
  // were integer (a closed preset's path touches the box edges, so
  // ceil(ext) <= box) but would grow a fractional box's viewport past the
  // box by up to 1 px, re-quantizing the very geometry this lever recovers.
  // Integer boxes and the (05-01) degenerate clamp are byte-identical (their
  // path extents are integers); the (06-02) bracket class keeps its
  // over-extent viewport.
  const vw = Math.max(w, 1, ext.maxX), vh = Math.max(h, 1, ext.maxY);
  return `<svg class="pp-geom" viewBox="0 0 ${vw} ${vh}" width="${vw}" height="${vh}" preserveAspectRatio="none" style="position:absolute;left:0;top:0;overflow:visible">` +
    (defs.length ? `\n  <defs>${defs.join('')}</defs>` : '') +
    `\n  <path d="${built?.path ?? `M0,0 H${w} V${h} H0 Z`}" fill="${fillAttr}" fill-rule="evenodd"${transformAttr}${strokeAttrs}/>` +
    extra +
    `\n</svg>`;
}
