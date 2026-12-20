// Three-layer slide walker (adapted from PPTX2HTML src/pptx/slide.js, MIT).
// buildSlide resolves the slide's layout via the slide part's rels, resolves
// the layout's master likewise (falling back to presentation.masters[0]),
// then walks master spTree -> layout spTree -> slide spTree, tagging every
// produced element with its layer. Full fidelity — group child-coordinate
// math, placeholder inheritance, the fill engine — arrives in 01-03/01-04.
//
// Element contract (frozen): { layer, kind, id, name, ph, geom, text, image }
//   layer 'master'|'layout'|'slide'; kind 'sp'|'pic'|'grpSp'|'graphicFrame'|'cxnSp';
//   geom { x, y, w, h (px), rot (raw 60000ths deg) }; text concatenated a:t.
//   (04-01) relsPart — the part whose rels resolve this element's
//   r:embed/r:link/r:id rIds: the layer's own part for master/layout walks
//   (ctx.partName for slides, the drawing part for SmartArt drawings).
//   (05-03) geomEmu — unrounded EMU floats, kept so group affines round
//   exactly once at emission; groupRect — the mapped group rect (px) for
//   the rotated .pp-group wrapper.

import { XNode } from '../util/xml.js';
import { parseTiming } from './timing.js';
import { parseTransition } from './transition.js';

const EMU_PER_PX = 9525;
// (07-FX5, VERIFICATION gap 1) 2-dp fractional px: the authored EMU carry
// sub-pixel geometry — the export leg's 07-FX3 half-stroke border insets
// (land-e slide 9's panel: top 97.07, height 594.42, bottom 691.49 px) and
// every fractional text line-box rect — and Math.round(emu/9525) quantized
// them to integer px: the roundtrip re-centered the panel-bottom stroke at
// 691.0 instead of the authored 691.49, rendering row 691 at ~50% coverage
// where the reference draws one crisp row (07-FX3-SUMMARY's border class,
// 3,413 px ≈ 0.37 pp), and every .pp-el text box sat up to 0.5 px off its
// authored position (the glyph floor's position component). The (05-03)
// round-once-at-emission policy is unchanged — the rounding grain refines
// from 1 px to 0.01 px.
const px = (emu) => Math.round((emu / EMU_PER_PX) * 100) / 100;

// canonical prefixes the parser understands — a mc:Choice requiring one of
// these namespaces contains markup we can walk; anything else falls back
const UNDERSTOOD_REQUIRES = ['a', 'p', 'r', 'c', 'cx', 'dgm', 'dsp', 'p14', 'p15', 'a14'];

// mc:AlternateContent -> prefer the first mc:Choice whose Requires names a
// namespace we understand, else mc:Fallback (helper adopted from upstream)
function chooseAlternate(ac) {
  for (const choice of ac.all('mc:Choice')) {
    const req = choice.attr('Requires');
    if (!req || UNDERSTOOD_REQUIRES.includes(req)) return choice;
  }
  return ac.find('mc:Fallback') ?? null;
}

function geomOf(node, xfrmPath, ctx, ph = null) {
  const xfrm = node.path(xfrmPath);
  if (!xfrm) {
    // PowerPoint tolerates shapes without xfrm; so do we — (05-02) a
    // slide-layer placeholder defers to the inheritance pass in
    // buildSlide, which fires this diagnostic only when nothing resolves
    if (!ph) ctx.diag.add('missing', 'shape without xfrm', ctx.slideIndex);
    return { x: 0, y: 0, w: 0, h: 0, rot: 0 };
  }
  const off = xfrm.find('a:off');
  const ext = xfrm.find('a:ext');
  return {
    x: px(off ? off.int('x', 0) : 0),
    y: px(off ? off.int('y', 0) : 0),
    w: px(ext ? ext.int('cx', 0) : 0),
    h: px(ext ? ext.int('cy', 0) : 0),
    rot: xfrm.num('rot', 0), // 60000ths of a degree, kept raw
  };
}

// (05-03) unrounded EMU geometry — group affines compose in EMU floats and
// round to px exactly once, at emission. The old path px-rounded
// off/ext/chOff/chExt BEFORE scaling, collapsing legitimate sub-pixel child
// spaces (a 191×196 EMU chExt rounded to 0 and its children landed 0×0;
// the correct scale is ≈1812×).
function geomEmuOf(node, xfrmPath) {
  const xfrm = node.path(xfrmPath);
  if (!xfrm) return { x: 0, y: 0, w: 0, h: 0 };
  const off = xfrm.find('a:off'), ext = xfrm.find('a:ext');
  return {
    x: off ? off.num('x', 0) : 0, y: off ? off.num('y', 0) : 0,
    w: ext ? ext.num('cx', 0) : 0, h: ext ? ext.num('cy', 0) : 0,
  };
}

// concatenate all a:t under the txBody (paragraph breaks become '\n');
// run/paragraph structure arrives in 01-04
function collectRuns(node, out) {
  if (node.name === 'a:t') out.push(node.textOf());
  for (const c of node.children) collectRuns(c, out);
}
function textOfBody(el) {
  const txBody = el.children.find(c => c.name === 'p:txBody' || c.name === 'a:txBody');
  if (!txBody) return '';
  return txBody.all('a:p').map(p => {
    const runs = [];
    collectRuns(p, runs);
    return runs.join('');
  }).join('\n');
}

function nvOf(node) { // the p:nv*Pr child (nvSpPr / nvPicPr / nvCxnSpPr / nvGrpSpPr / nvGraphicFramePr)
  return node.children.find(c => c.name.startsWith('p:nv')) ?? null;
}
// notes extraction (01-06): the slide part's rels -> notesSlide type ->
// part; the notes BODY placeholder(s)' a:t concatenated (paragraph breaks
// become '\n', multiple body shapes join likewise), trimmed. Absent
// notesSlide -> null; sldImg/sldNum placeholders never contribute text.
function notesOf(ctx) {
  const rel = ctx.pkg.relBy('notesSlide', ctx.partName);
  if (!rel || rel.external) return null;
  const name = ctx.pkg.resolvePartName(ctx.partName, rel.target);
  if (!ctx.pkg.has(name)) {
    ctx.diag.add('missing', `notesSlide part ${name} not in package`, ctx.slideIndex);
    return null;
  }
  try {
    const texts = (ctx.pkg.xml(name).path('p:cSld/p:spTree')?.all('p:sp') ?? [])
      .filter(sp => sp.path('p:nvSpPr/p:nvPr/p:ph')?.attr('type') === 'body')
      .map(textOfBody)
      .filter(t => t !== '');
    const joined = texts.join('\n').trim();
    return joined === '' ? null : joined;
  } catch (err) {
    ctx.diag.add('error', `failed to load notes ${name}: ${err.message}`, ctx.slideIndex);
    return null;
  }
}

// find the asvg:svgBlip r:embed anywhere under a:blip's extLst (the ext is
// uri-gated, but any asvg:svgBlip descendant is the SVG part reference)
function findSvgEmbed(node) {
  for (const c of node.children) {
    if (c.name === 'asvg:svgBlip') return c.attr('r:embed');
    const found = findSvgEmbed(c);
    if (found) return found;
  }
  return null;
}

// decision 21 deferred tier — placeholder + diagnostic, positions stay truthful
const DEFERRED_IMAGE_MIMES = new Set(['image/x-emf', 'image/x-wmf', 'image/tiff']);

function finishImage(image, node, ctx) {
  // srcRect l/t/r/b: 0..100000 -> per-mille ints (0..1000), default 0
  const s = node.path('p:blipFill/a:srcRect');
  image.srcRect = s
    ? { l: Math.round(s.num('l', 0) / 100), t: Math.round(s.num('t', 0) / 100),
        r: Math.round(s.num('r', 0) / 100), b: Math.round(s.num('b', 0) / 100) }
    : { l: 0, t: 0, r: 0, b: 0 };
  const mime = image.partName ? ctx.pkg.mimeOf(image.partName) : null;
  if (image.partName && DEFERRED_IMAGE_MIMES.has(mime)) {
    ctx.diag.add('unsupported', `image part ${image.partName} (EMF/WMF/TIFF) conversion deferred to a later phase`, ctx.slideIndex);
    image.unsupported = true;
  }
  return image;
}

function imageOf(node, ctx, relsPart = ctx.partName) {
  const blip = node.path('p:blipFill/a:blip');
  const image = {};
  // (02-05) a:videoFile r:link — the pic is a video; blip stays as poster
  const videoFile = node.path('p:nvPicPr/p:nvPr/a:videoFile');
  if (videoFile) {
    const rid = videoFile.attr('r:link');
    const rel = rid && ctx.pkg?.rels(relsPart)?.find(r => r.id === rid);
    if (rel && !rel.external)
      image.videoPart = ctx.pkg.resolvePartName(relsPart, rel.target);
    else if (rid)
      ctx.diag.add('missing', `video rel ${rid} not found`, ctx.slideIndex);
  }
  // prefer the SVG part over the raster fallback (a:extLst//asvg:svgBlip)
  const embeds = [blip && findSvgEmbed(blip), blip?.attr('r:embed')].filter(Boolean);
  for (const rid of embeds) {
    const rel = ctx.pkg.rels(relsPart).find(r => r.id === rid);
    if (rel && !rel.external)
      return finishImage({ ...image, partName: ctx.pkg.resolvePartName(relsPart, rel.target) }, node, ctx);
  }
  if (embeds.length) ctx.diag.add('missing', `image rel ${embeds[0]} not found`, ctx.slideIndex);
  return image.videoPart ? finishImage(image, node, ctx) : null; // poster-less video still renders
}

function shapeElement(node, layer, ctx, kind, tf, relsPart = ctx.partName) {
  const nv = nvOf(node);
  const cnvPr = nv ? nv.find('p:cNvPr') : null;
  const phNode = nv ? nv.path('p:nvPr/p:ph') : null;
  let image = null;
  if (kind === 'pic') image = imageOf(node, ctx, relsPart);
  if (kind === 'cxnSp') {
    // connectors default to line geometry when the producer omitted prstGeom
    const spPr = node.find('p:spPr');
    if (spPr && !spPr.find('a:prstGeom') && !spPr.find('a:custGeom')) {
      const g = new XNode('a:prstGeom');
      g.attrs = { prst: 'line' };
      g.children.push(new XNode('a:avLst'));
      spPr.children.push(g);
    }
  }
  const el = {
    layer,
    kind,
    id: cnvPr ? cnvPr.int('id', 0) : 0,
    name: cnvPr ? cnvPr.attr('name', '') : '',
    ph: phNode ? { type: phNode.attr('type', 'body'), idx: phNode.attr('idx', '') } : null,
    geom: geomOf(node, 'p:spPr/a:xfrm', ctx, layer === 'slide' ? phNode : null),
    geomEmu: geomEmuOf(node, 'p:spPr/a:xfrm'),
    text: textOfBody(node),
    image,
    relsPart, // (04-01) the part whose rels own this element's rIds (the layer's own part for master/layout walks)
    node, // raw element kept for the 01-03 styling engine (fills/geometry/lines)
  };
  return withTf(el, tf);
}

// apply group steps (innermost first) to an EMU box, mirrors included:
//   no flip:  x' = dx + kx·x                 w' = kx·w
//   flipH:    x' = dx + kx·(mirX − x − w)    (mirror about the child center)
function applySteps(emu, steps) {
  let { x, y, w, h } = emu;
  for (const t of steps) {
    x = t.flipH ? t.dx + t.kx * (t.mirX - x - w) : t.dx + t.kx * x;
    y = t.flipV ? t.dy + t.ky * (t.mirY - y - h) : t.dy + t.ky * y;
    w = t.kx * w;
    h = t.ky * h;
  }
  return { x, y, w, h };
}

// affine remap for group children: maps geomEmu through the step list and
// re-derives the px geom with a SINGLE rounding (05-03)
function withTf(el, tf) {
  if (!tf) return el;
  const e = el.geomEmu ?? {
    x: el.geom.x * EMU_PER_PX, y: el.geom.y * EMU_PER_PX,
    w: el.geom.w * EMU_PER_PX, h: el.geom.h * EMU_PER_PX,
  };
  const m = applySteps(e, tf);
  el.geom = {
    x: px(m.x), y: px(m.y), w: px(m.w), h: px(m.h),
    rot: el.geom.rot,
  };
  el.geomEmu = m;
  return el;
}

function frameElement(node, layer, ctx, tf, relsPart = ctx.partName) {
  const nv = nvOf(node);
  const cnvPr = nv ? nv.find('p:cNvPr') : null;
  const graphicData = node.path('a:graphic/a:graphicData');
  let frameKind = null;
  if (graphicData) {
    const uri = graphicData.attr('uri', '');
    if (graphicData.find('a:tbl')) frameKind = 'table';
    else if (graphicData.find(['c:chart', 'cx:chartEx'])) frameKind = 'chart';
    else if (graphicData.find(['dgm:relIds', 'dsp:dataModelExt'])) frameKind = 'smartArt';
    else if (graphicData.find('p:oleObj') || /ole/i.test(uri)) frameKind = 'oleObject';
    else if (/ink/i.test(uri) || graphicData.find('p:ink')) frameKind = 'ink';
  }
  // graphicFrame diagnostics: only content this converter genuinely defers
  // (OLE/ActiveX, ink) — tables, charts and SmartArt all render in 01-05
  if (frameKind === 'oleObject' || frameKind === 'ink')
    ctx.diag.add('unsupported', `${frameKind === 'ink' ? 'ink' : 'OLE/ActiveX object'} not rendered`, ctx.slideIndex);
  let chartPartName = null;
  if (frameKind === 'chart') {
    // the chart (or chartEx) part behind this frame — resolved here where
    // ctx.partName is the slide; render loads + parses + renders it
    const rid = graphicData?.find(['c:chart', 'cx:chartEx'])?.attr('r:id');
    const rel = rid ? ctx.pkg.rels(relsPart).find(r => r.id === rid) : null;
    if (rel && !rel.external)
      chartPartName = ctx.pkg.resolvePartName(relsPart, rel.target);
    else
      ctx.diag.add('missing', `chart rel ${rid ?? '?'} not found`, ctx.slideIndex);
  }
  const el = {
    layer,
    kind: 'graphicFrame',
    frameKind,
    id: cnvPr ? cnvPr.int('id', 0) : 0,
    name: cnvPr ? cnvPr.attr('name', '') : '',
    ph: null,
    geom: geomOf(node, 'p:xfrm', ctx),
    geomEmu: geomEmuOf(node, 'p:xfrm'),
    text: '',
    image: null,
    node,
    chartPartName,
    relsPart,
  };
  return withTf(el, tf);
}

let groupSeq = 0; // per-package group id counter (render groups runs by it)

// p:grpSpPr/a:xfrm as an EMU-domain child-space → parent-space step:
//   parent = off + (child − chOff)·(ext/chExt)
// FLOATS in EMU — px conversion happens once, at emission (05-03).
// flipH/flipV mirror children about the child-space box center BEFORE the
// affine (mirX/mirY = the child-space mirror planes). chExt 0 guards the
// scale to identity (k = 1). `rect` is the group's own box in parent-space
// EMU — the rotated wrapper's truth (task 2).
function groupTransform(node, ctx) {
  const xfrm = node.path('p:grpSpPr/a:xfrm');
  const emu = (el, k) => (el ? el.num(k, 0) : 0); // FLOAT EMU — never px here
  const off = xfrm?.find('a:off'), ext = xfrm?.find('a:ext');
  const chOff = xfrm?.find('a:chOff'), chExt = xfrm?.find('a:chExt');
  const gw = emu(ext, 'cx'), gh = emu(ext, 'cy');
  const cw = emu(chExt, 'cx'), ch = emu(chExt, 'cy');
  const kx = cw > 0 ? gw / cw : 1;
  const ky = ch > 0 ? gh / ch : 1;
  return {
    kx, ky,
    dx: emu(off, 'x') - emu(chOff, 'x') * kx,
    dy: emu(off, 'y') - emu(chOff, 'y') * ky,
    rot: xfrm?.num('rot', 0) ?? 0,
    flipH: xfrm?.attr('flipH') === '1',
    flipV: xfrm?.attr('flipV') === '1',
    mirX: emu(chOff, 'x') + cw, // child-space mirror plane (right edge)
    mirY: emu(chOff, 'y') + ch,
    rect: { x: emu(off, 'x'), y: emu(off, 'y'), w: gw, h: gh },
  };
}

function groupElements(node, layer, ctx, tf, relsPart) {
  const t = groupTransform(node, ctx);
  const steps = [t, ...(tf ?? [])]; // child space → this group → … → slide
  const groupId = ++groupSeq;
  // (05-03) the group's slide-space rect: its own off/ext live in the
  // PARENT space — map them through the OUTER steps only
  const r = applySteps(t.rect, tf ?? []);
  const rect = {
    x: px(r.x), y: px(r.y), w: px(r.w), h: px(r.h),
  };
  const out = [];
  for (const child of node.children) {
    for (const el of buildElement(child, layer, ctx, steps, relsPart)) {
      if (el.groupId == null) {
        el.groupId = groupId; el.groupRot = t.rot; el.groupRect = rect; // innermost wins
      }
      out.push(el);
    }
  }
  return out;
}

function buildElement(node, layer, ctx, tf = null, relsPart = ctx.partName) {
  if (node.name === 'mc:AlternateContent') {
    const chosen = chooseAlternate(node);
    return chosen ? chosen.children.flatMap(c => buildElement(c, layer, ctx, tf, relsPart)) : [];
  }
  switch (node.name) {
    case 'p:sp': return [shapeElement(node, layer, ctx, 'sp', tf, relsPart)];
    case 'p:cxnSp': return [shapeElement(node, layer, ctx, 'cxnSp', tf, relsPart)]; // line geometry, treated like sp
    case 'p:pic': return [shapeElement(node, layer, ctx, 'pic', tf, relsPart)];
    case 'p:graphicFrame': return [frameElement(node, layer, ctx, tf, relsPart)];
    case 'p:grpSp': return groupElements(node, layer, ctx, tf, relsPart);
    default: return []; // nvGrpSpPr / grpSpPr wrappers and unknown tags
  }
}

// (05-02, decision 9) the geometry-layer placeholder matcher: exact
// (type, idx) match first, then type-only fallback — idx normalized
// (4294967295 / absent = no idx, PowerPoint's "no idx" sentinel). Distinct
// from text.js's matchPlaceholder (type-first): the text phChain keeps its
// own rule and its own tests; geometry needs the exact-first order — this
// deck's chain is slide ftr/sldNum idx 12/13 → layout idx 12/13 (exact,
// empty spPr) → master idx 3/4 (type-only match carrying the xfrm).
function matchGeomPlaceholder(spTree, ph) {
  if (!spTree || !ph) return null;
  const norm = (v) => (v === undefined || v === null || v === '' || v === '4294967295') ? '' : String(v);
  const wantIdx = norm(ph.idx);
  const sameType = [];
  for (const sp of spTree.children) {
    if (!sp.name.startsWith('p:')) continue;
    const phNode = sp.children.find(c => c.name.startsWith('p:nv'))?.path('p:nvPr/p:ph') ?? null;
    if (!phNode) continue;
    if (phNode.attr('type', 'body') !== ph.type) continue;
    sameType.push(sp);
    if (wantIdx !== '' && norm(phNode.attr('idx', '')) === wantIdx) return sp; // exact (type, idx)
  }
  return sameType[0] ?? null; // type-only fallback: first same-type ph in doc order
}

// (05-02, decisions 1+9) placeholder geometry inheritance — slide → layout
// → master, per-property: a:off, a:ext and @rot each inherit from the first
// layer's matching ph that provides them (a partial xfrm inherits its
// missing children, per ECMA-376). Footer-class types take the SAME chain —
// no built-in defaults (decision 9's flip): "Page N" lands at the master's
// sldNum rect (48, 678.3) and the footer text at the master's ftr rect
// (158.5, 678.3) — the deck's authored layout. The ground-truth PDF's own
// footer-band placement (text ≈48, bare number bottom-right) is expected
// drift, signed off at review (decision 6), not a target. The under-layer
// ph NODES are never emitted (the walkLayer filter stays) — only the
// resolved rect is copied onto the slide's own element, reproducing the
// pre-#104 placement without the phantom copies. The chain is metadata,
// not paint: layout/master ph's are consulted even when showMasterSp hides
// their shapes. Inherited rot rides geom.rot (elementBox already emits
// transform:rotate from it); inherited flipH/flipV are NOT copied
// (geometrySvg reads the shape's own xfrm for flips; nothing in any known
// deck exercises inherited flips). Placeholders are top-level slide shapes
// in real decks — a ph inside a group is degenerate; the pass processes
// slide-layer ph's uniformly, matching the walk's own layer tagging.
function inheritPlaceholderGeometry(elements, ctx, layoutRoot, masterRoot) {
  const spTreeOf = (root) => root?.path('p:cSld/p:spTree') ?? null;
  const trees = [spTreeOf(layoutRoot), spTreeOf(masterRoot)];
  for (const el of elements) {
    if (el.layer !== 'slide' || !el.ph) continue;
    if (el.node?.path('p:spPr/a:xfrm')) continue; // own geometry — nothing to inherit
    const ph = { ...el.ph, idx: el.ph.idx === '4294967295' ? '' : el.ph.idx }; // UINT32_MAX = "no idx"
    const xfrms = trees.map(t => matchGeomPlaceholder(t, ph)?.path('p:spPr/a:xfrm') ?? null);
    const firstOf = (name) => {
      for (const x of xfrms) { const c = x?.find(name) ?? null; if (c) return c; }
      return null;
    };
    const off = firstOf('a:off');
    const ext = firstOf('a:ext');
    let rotXfrm = null;
    for (const x of xfrms) if (x && x.attrs.rot !== undefined) { rotXfrm = x; break; }
    if (!off && !ext && !rotXfrm) {
      ctx.diag.add('missing', 'placeholder geometry unresolvable (no xfrm on shape, layout, or master)', ctx.slideIndex);
      continue;
    }
    el.geom = {
      x: off ? px(off.int('x', 0)) : el.geom.x,
      y: off ? px(off.int('y', 0)) : el.geom.y,
      w: ext ? px(ext.int('cx', 0)) : el.geom.w,
      h: ext ? px(ext.int('cy', 0)) : el.geom.h,
      rot: rotXfrm ? rotXfrm.num('rot', 0) : el.geom.rot,
    };
  }
}

// walkSpTree(spTreeNode, ctx, layer) — the one element walker (01-05: shared
// with the SmartArt pre-rendered-drawing path). Iterates an spTree's child
// elements through the per-element dispatch above; ctx.partName decides
// whose rels resolve r:embed (a diagram drawing carries its own).
export function walkSpTree(spTreeNode, ctx, layer, relsPart = ctx.partName) {
  if (!spTreeNode) return [];
  const out = [];
  for (const node of spTreeNode.children) out.push(...buildElement(node, layer, ctx, null, relsPart));
  return out;
}

export function buildSlide(sldRoot, ctx) {
  const { pkg, diag } = ctx;

  // Background — minimal for this plan: solid srgbClr hex only; the full
  // fill engine (scheme colors, gradients, pictures) arrives in 01-03.
  let background = null;
  const bg = sldRoot.path('p:cSld/p:bg');
  if (bg) {
    // minimal solid-hex capture only — the 01-03 render layer resolves the
    // full p:bgPr fill (solid/grad/patt/blip) through the fill engine; bgRef
    // style references arrive with shape styles in 01-04
    const hex = bg.path('p:bgPr/a:solidFill/a:srgbClr')?.attr('val');
    if (hex) background = { solid: '#' + hex };
  }

  // Resolve the slide's layout via the slide part's rels; the layout's
  // master likewise; fall back to presentation.masters[0] (empty tolerated).
  let layoutName = null, layoutRoot = null;
  const layoutRel = pkg.relBy('slideLayout', ctx.partName);
  if (layoutRel && !layoutRel.external) {
    const name = pkg.resolvePartName(ctx.partName, layoutRel.target);
    if (pkg.has(name)) {
      try {
        layoutRoot = pkg.xml(name);
        layoutName = name;
      } catch (err) {
        diag.add('error', `failed to load layout ${name}: ${err.message}`, ctx.slideIndex);
      }
    } else {
      diag.add('missing', `layout part ${name} not in package`, ctx.slideIndex);
    }
  }
  let masterName = null, masterRoot = null;
  if (layoutName) {
    const mRel = pkg.relBy('slideMaster', layoutName);
    if (mRel && !mRel.external) masterName = pkg.resolvePartName(layoutName, mRel.target);
  }
  if (!masterName && ctx.presentation.masters[0]) masterName = ctx.presentation.masters[0].partName;
  if (masterName && pkg.has(masterName)) {
    try { masterRoot = pkg.xml(masterName); } catch { masterRoot = null; }
  }
  ctx.layout = layoutRoot ? { partName: layoutName, root: layoutRoot } : null;
  ctx.master = masterRoot ? { partName: masterName, root: masterRoot } : null;

  const elements = [];
  // master spTree, then layout spTree, then slide spTree — skipping per
  // showMasterSp: the slide's "0" hides both underlayers; the layout's "0"
  // hides the master layer only. (04-01) Placeholder shapes on the
  // under-layers are formatting templates, never rendered content:
  // PowerPoint shows their prompt text ("Click to edit Master title
  // style") only when editing the master/layout itself, never on a real
  // slide (verified against the ground-truth PDF: zero occurrences across
  // all pages, including pages whose layout does not match every master
  // placeholder). Drop them at walk time — non-placeholder decorations
  // (logos, background pictures) still render, and the slide's own
  // placeholders are untouched. Each layer's rIds resolve against that
  // layer's own part (relsPart).
  const walkLayer = (root, layer, relsPart) =>
    walkSpTree(root.path('p:cSld/p:spTree'), ctx, layer, relsPart).filter(el => el.ph == null);
  const slideHidesLayers = sldRoot.attr('showMasterSp') === '0';
  if (!slideHidesLayers) {
    const layoutHidesMaster = layoutRoot && layoutRoot.attr('showMasterSp') === '0';
    if (masterRoot && !layoutHidesMaster) elements.push(...walkLayer(masterRoot, 'master', masterName));
    if (layoutRoot) elements.push(...walkLayer(layoutRoot, 'layout', layoutName));
  }
  elements.push(...walkSpTree(sldRoot.path('p:cSld/p:spTree'), ctx, 'slide', ctx.partName));
  inheritPlaceholderGeometry(elements, ctx, layoutRoot, masterRoot);

  // chain inputs for the 01-04 text engine: the resolved layout/master roots
  // (already parsed, cached in the package) + presentation p:defaultTextStyle
  let defaultTextStyle = null;
  try { defaultTextStyle = pkg.xml(pkg.mainPart()).find('p:defaultTextStyle') ?? null; } catch { /* tolerated */ }

  // 01-06 decision 22: timing + transition parse to plain JSON embedded per
  // slide — data for a future player, never a runtime (parse yes, player no)
  return {
    background, elements,
    notes: notesOf(ctx),
    timing: parseTiming(sldRoot.find('p:timing'), ctx),
    transition: parseTransition(sldRoot, ctx),
    layoutRoot, masterRoot, defaultTextStyle,
  };
}
