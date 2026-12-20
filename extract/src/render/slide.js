// Slide renderer (adapted from PPTX2HTML, MIT) — hybrid positioning per
// decision 15: per-element absolute .pp-el boxes carry the geometry; semantic
// tags (h1/h2/p) live inside the boxes so the markup stays meaningful.
// 01-03: shapes render as inline SVG (.pp-geom) behind the text, and slide
// backgrounds go through the full fill engine (solid / gradient / pattern /
// picture) instead of the 01-02 solid-hex-only path.

import { resolveFill } from '../pptx/fill.js';
import { buildTextBody, matchPlaceholder } from '../pptx/text.js';
import { buildTable } from '../pptx/table.js';
import { geometrySvg } from './shape.js';
import { svgPaint } from './paint.js';
import { renderText } from './text.js';
import { renderTable } from './table.js';
import { parseChart } from '../charts/parse.js';
import { renderChart } from '../charts/render.js';
import { buildSmartArt } from '../pptx/smartart.js';
import { escapeXml } from '../util/xml.js';

// placeholder ph.type -> heading level for renderText's titleLevel
const TITLE_LEVELS = { title: 1, ctrTitle: 1, subTitle: 2 };

// buildTextBody ctx for one element: the phChain assembles by matching this
// shape's placeholder in each under-layer's spTree (own node for its layer)
function textCtx(el, rctx, slide) {
  const ph = el.ph;
  const layoutSpTree = slide?.layoutRoot?.path('p:cSld/p:spTree') ?? null;
  const masterSpTree = slide?.masterRoot?.path('p:cSld/p:spTree') ?? null;
  return {
    theme: rctx.theme, diag: rctx.diag, slideIndex: rctx.slideIndex,
    phChain: ph ? [
      el.layer === 'slide' ? el.node : null,
      el.layer === 'layout' ? el.node : matchPlaceholder(layoutSpTree, ph),
      el.layer === 'master' ? el.node : matchPlaceholder(masterSpTree, ph),
    ] : [null, null, null],
    ph,
    masterRoot: slide?.masterRoot ?? null,
    defaultTextStyle: slide?.defaultTextStyle ?? null,
    pkg: rctx.pkg, partName: rctx.partName,
  };
}

// (07-FX4, VERIFICATION gap 2) srcRect l/t/r/b per-mille (0..1000). PPTX
// semantics: the crop window [l,1000-r] x [t,1000-b] of the SOURCE image
// stretches to fill the picture frame (a:stretch) — the frame shows exactly
// that sub-rect, non-uniformly if the window and frame aspects differ.
// Exact CSS expression, independent of the image's natural size: an img
// sized so the window maps 1:1 onto the frame (w*1000/wl x h*1000/ht),
// absolutely positioned so the window's top-left sits at the frame origin
// (left:-(l/wl)*w, top:-(t/ht)*h); the caller's frame box carries
// overflow:hidden and clips the rest. The previous object-fit:cover +
// percentage-positioning trick was mathematically wrong: its
// p = 100*l/(1000-l-r) is not the cover-overflow alignment (which depends
// on the rendered overflow, i.e. the image's natural size; a symmetric crop
// must land at 50%, not 100*l/(1000-2*l)) — the window rendered shifted,
// which is the residual that left 07-FX2's slide-17 crop at 26.54% vs the
// 20.81% no-clip control (misattributed there to LibreOffice; the roundtrip
// renders in chromium through this converter).
function cropStyle(srcRect, w, h) {
  const { l = 0, t = 0, r = 0, b = 0 } = srcRect ?? {};
  const wl = Math.max(1, 1000 - l - r); // degenerate (fully cropped) axis: guarded, never NaN
  const ht = Math.max(1, 1000 - t - b);
  const px = (v) => Math.round(v * 100) / 100;
  return `position:absolute;left:${px(-(l / wl) * w)}px;top:${px(-(t / ht) * h)}px` +
    `;width:${px((w * 1000) / wl)}px;height:${px((h * 1000) / ht)}px;object-fit:fill`;
}

// (07-FX5, VERIFICATION gap 1) 2-dp px emission: geom now carries fractional
// px (pptx/slide.js's px helper), and the box arithmetic (SmartArt off
// subtraction, group bbox fallbacks) can leave float tails (97.49 − 42.37 =
// 55.120000000000005) — round every emitted dimension to 2 dp so the html
// stays stable and the sub-px geometry survives exactly.
const fmt = (v) => Math.round(v * 100) / 100;

// parse-side ctx for graphicFrame content (tables now, charts and SmartArt
// in 01-05's later tasks): everything the content parsers need from rctx
function frameParseCtx(el, rctx) {
  return {
    theme: rctx.theme, diag: rctx.diag, pkg: rctx.pkg,
    partName: rctx.partName, slideIndex: rctx.slideIndex,
  };
}

// (04-01, decision 10) a refused image/video part leaves a visible gap
// marker — visible degradation beats invisible garbage, one element only
function missingImageBox() {
  return `<div class="pp-img-missing" style="width:100%;height:100%;border:2px dashed #b33;display:flex;align-items:center;justify-content:center;color:#b33;font:12px/1.2 system-ui,sans-serif">[image part unavailable — see diagnostics]</div>`;
}

function elementBox(el, rctx, slide, off = null) {
  const g = el.geom ?? { x: 0, y: 0, w: 0, h: 0, rot: 0 };
  // (07-FX4, VERIFICATION gap 2) a srcRect-cropped picture clips at its
  // frame: the window-mapped img (cropStyle) is larger than the box and
  // offset negatively — the box must clip it (PPTX frame semantics).
  const imgCrop = el.image && !el.image.unsupported && !el.image.videoPart &&
    el.image.srcRect && (el.image.srcRect.l || el.image.srcRect.t ||
      el.image.srcRect.r || el.image.srcRect.b) ? el.image.srcRect : null;
  let style = `left:${fmt(g.x - (off?.x ?? 0))}px;top:${fmt(g.y - (off?.y ?? 0))}px;width:${fmt(g.w)}px;height:${fmt(g.h)}px`;
  if (g.rot) style += `;transform:rotate(${g.rot / 60000}deg);transform-origin:center`;
  if (imgCrop) style += ';overflow:hidden';
  // geometry SVG sits BEHIND the semantic text, filling the same box
  const svg = (el.kind === 'sp' || el.kind === 'cxnSp' || el.kind === 'graphicFrame')
    ? geometrySvg(el, rctx, `pp${rctx.slideIndex ?? 0}e${el.id}`) : '';
  let inner;
  if (el.image) {
    if (el.image.unsupported) {
      // decision 21 deferred tier: keep the box truthful, mark the gap
      inner = `<div class="pp-img-deferred" style="width:100%;height:100%;border:2px dashed #999;display:flex;align-items:center;justify-content:center;color:#666">[image: EMF/WMF/TIFF deferred]</div>`;
    } else if (el.image.videoPart) {
      // (02-05) video pic: playable <video> (data-URI source via rctx.url)
      // instead of a bare <img>; the poster blip stays the first frame.
      // (04-01) url() may refuse a non-media part — the diagnostic already
      // fired; keep the box truthful with a visible gap marker.
      const type = rctx.pkg.mimeOf(el.image.videoPart);           // 'video/mp4' via util/mime.js
      const srcUri = rctx.url(el.image.videoPart);
      const posterUri = el.image.partName ? rctx.url(el.image.partName) : null;
      inner = srcUri
        ? `<video class="pp-video" controls${posterUri ? ` poster="${posterUri}"` : ''} style="width:100%;height:100%;object-fit:contain">` +
          `<source src="${srcUri}" type="${type}"></video>`
        : missingImageBox();
    } else {
      const srcUri = rctx.url(el.image.partName);
      const s = el.image.srcRect;
      const cropped = s && (s.l || s.t || s.r || s.b);
      inner = srcUri
        ? `<img class="pp-img" src="${srcUri}" alt="" style="${cropped ? cropStyle(s, g.w, g.h) : 'width:100%;height:100%;object-fit:fill'}">`
        : missingImageBox();
    }
  } else if (el.kind === 'sp' || el.kind === 'cxnSp') {
    // 01-04: the full txBody model + semantic render replace the 01-02
    // concatenated text; title boxes become <h1>/<h2> via titleLevel
    const txBody = el.node?.children.find(c => c.name === 'p:txBody') ?? null;
    const body = txBody ? buildTextBody(txBody, textCtx(el, rctx, slide)) : null;
    inner = body ? renderText(body, el, rctx, {
      slideIndex: rctx.slideIndex,
      slideCount: slide ? slide.index : null,
      titleLevel: el.ph ? TITLE_LEVELS[el.ph.type] ?? 0 : 0,
    }) : '';
  } else if (el.kind === 'graphicFrame' && el.frameKind === 'table') {
    // 01-05: a:tbl frames render as semantic tables inside the frame box
    // (the frame's p:xfrm positions this .pp-el)
    inner = renderTable(buildTable(el.node, frameParseCtx(el, rctx)), rctx);
  } else if (el.kind === 'graphicFrame' && el.frameKind === 'chart' && el.chartPartName) {
    // 01-05: minimal SVG charts from the cached series model + diagnostics
    try {
      const chart = parseChart(rctx.pkg.xml(el.chartPartName), frameParseCtx(el, rctx));
      inner = renderChart(chart, rctx, { w: g.w, h: g.h });
    } catch (err) {
      rctx.diag.add('error', `failed to load chart ${el.chartPartName}: ${err.message}`, rctx.slideIndex ?? null);
      inner = '';
    }
  } else if (el.kind === 'graphicFrame' && el.frameKind === 'smartArt') {
    // 01-05: pre-rendered dsp: drawing → real shapes inside the frame box;
    // absent drawing → honest placeholder + unsupported diagnostic
    const sm = buildSmartArt(el.node, frameParseCtx(el, rctx));
    if (sm.elements.length) {
      inner = renderElements(sm.elements, rctx, slide, { x: g.x, y: g.y });
    } else {
      inner = `<div class="pp-smartart-approx" style="border:1px dashed #999;display:flex;align-items:center;justify-content:center;height:100%;color:#666;font-style:italic">` +
        `SmartArt: ${escapeXml(sm.title || 'diagram')} — layout engine deferred</div>`;
    }
  } else {
    inner = '';
  }
  return `  <div class="pp-el" style="${style}">\n    ${svg ? svg + '\n    ' : ''}${inner}\n  </div>`;
}

// Background (01-03 upgrade): p:bg/p:bgPr through resolveFill. Solid fills
// stay a CSS background; gradient/pattern/picture backgrounds render as an
// absolutely-positioned full-slide <svg class="pp-bg"> with defs.
function slideBackground(slide, rctx, opts) {
  const fctx = { theme: rctx.theme, diag: rctx.diag, pkg: rctx.pkg, partName: slide.partName };
  let bgNode = null;
  if (slide.partName && rctx.pkg.has(slide.partName)) {
    try { bgNode = rctx.pkg.xml(slide.partName).path('p:cSld/p:bg'); } catch { bgNode = null; }
  }
  const fill = bgNode ? resolveFill(bgNode.find('p:bgPr'), fctx) : null;
  if (!fill) {
    // 01-02 minimal fallback (e.g. bgRef style references resolve in 01-04)
    return { styleAttr: slide.background?.solid ? ` style="background:${slide.background.solid}"` : '', svg: '' };
  }
  if (fill.kind === 'none') return { styleAttr: ' style="background:transparent"', svg: '' };
  if (fill.kind === 'solid') return { styleAttr: ` style="background:${fill.color ?? 'transparent'}"`, svg: '' };
  const W = opts.W, H = opts.H;
  const paint = svgPaint(fill, `bg${slide.index}-f`, rctx);
  if (!paint) return { styleAttr: '', svg: '' };
  const svg = `<svg class="pp-bg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" preserveAspectRatio="none" style="position:absolute;left:0;top:0">` +
    (paint.defs ? `\n  <defs>${paint.defs}</defs>` : '') +
    `\n  <rect x="0" y="0" width="${W}" height="${H}" fill="${paint.attr}"/>` +
    `\n</svg>\n`;
  return { styleAttr: '', svg };
}

// contiguous children of one ROTATED group wrap in a single container div
// carrying the rotation — children keep their computed positions (their
// left/top are offset so the container's origin cancels out). Non-rotated
// groups need no wrapper: children are already remapped by the walker.
// off (01-05 SmartArt): an extra origin subtracted from every child box so
// drawing-absolute coordinates render inside the frame's .pp-el box.
function renderElements(elements, rctx, slide, off = null) {
  const out = [];
  let i = 0;
  while (i < elements.length) {
    const el = elements[i];
    if (!el.groupId || !el.groupRot) { out.push(elementBox(el, rctx, slide, off)); i++; continue; }
    let j = i;
    while (j < elements.length && elements[j].groupId === el.groupId) j++;
    const run = elements.slice(i, j);
    const bx = off?.x ?? 0, by = off?.y ?? 0;
    // (05-03) the wrapper carries the GROUP's mapped rect (el.groupRect,
    // stamped by groupElements) — rotation pivots on the group's center per
    // OOXML semantics, not on the children's bounding box (children not
    // filling the group box pivoted tens of px off). Children can overflow
    // the wrapper (no overflow clipping); the bbox fallback covers elements
    // that predate groupRect (none today).
    const gr = el.groupRect ?? null;
    const x = (gr ? gr.x : Math.min(...run.map(e => e.geom?.x ?? 0))) - bx;
    const y = (gr ? gr.y : Math.min(...run.map(e => e.geom?.y ?? 0))) - by;
    const w = gr ? gr.w : Math.max(...run.map(e => (e.geom?.x ?? 0) + (e.geom?.w ?? 0))) - x - bx;
    const h = gr ? gr.h : Math.max(...run.map(e => (e.geom?.y ?? 0) + (e.geom?.h ?? 0))) - y - by;
    out.push(`  <div class="pp-group" style="position:absolute;left:${fmt(x)}px;top:${fmt(y)}px;width:${fmt(w)}px;height:${fmt(h)}px;transform:rotate(${el.groupRot / 60000}deg);transform-origin:center">` +
      `\n${run.map(e => elementBox(e, rctx, slide, { x: x + bx, y: y + by })).join('\n')}\n  </div>`);
    i = j;
  }
  return out;
}

export function renderSlide(slide, rctx, opts = {}) {
  if (slide.broken)
    return `<div class="pp-slide pp-broken">Slide ${slide.index} could not be read</div>`;
  // transient per-slide render context: rel resolution + addOnce scoping
  rctx.partName = slide.partName;
  rctx.slideIndex = slide.index;
  const bg = slideBackground(slide, rctx, opts);
  const boxes = renderElements(slide.elements ?? [], rctx, slide);
  return `<div class="pp-slide" data-slide-index="${slide.index}" role="group" aria-label="Slide ${slide.index}"${bg.styleAttr}>\n` +
    bg.svg + boxes.join('\n') + `\n</div>`;
}
