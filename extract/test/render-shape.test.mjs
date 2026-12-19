// Shape rendering tests (adapted from PPTX2HTML, MIT) — geometry SVG behind
// text, fills as <defs>, strokes with dash presets, marker arrowheads,
// flip transforms, rate-limited approximation diagnostics.

import test from 'node:test';
import assert from 'node:assert/strict';
import { convert } from '../src/index.js';
import { buildDeck } from './lib/deck.mjs';
import { fontFamily } from '../src/render/fonts.js';
import { loadTheme } from '../src/pptx/theme.js';
import { Diagnostics } from '../src/pptx/context.js';

const render = (spec) => convert(buildDeck(spec));

test('roundRect + solidFill FF0000 + 2.25pt dashed line renders pp-geom svg (06-02) ratios × stroke width', () => {
  const { html, diagnostics } = render({
    masters: [{}],
    slides: [{
      texts: [{
        text: 'box', geom: 'roundRect', fill: 'FF0000',
        line: { w: 28575, dash: 'dash', color: '000000' },
      }],
    }],
  });
  assert.ok(html.includes('<svg class="pp-geom"'), 'pp-geom svg emitted');
  assert.ok(html.includes('fill="#ff0000"'), 'solid fill color on the path');
  assert.ok(html.includes('stroke-dasharray="12,9"'), 'dash preset ratios × 3px width (06-02)');
  assert.ok(html.includes('stroke-width="3"'), '28575 EMU -> 3px stroke');
  assert.ok(html.includes('stroke-linejoin="round"'), 'linejoin per template');
  // the svg sits before the semantic text inside the same .pp-el box
  const box = html.slice(html.indexOf('class="pp-el"'), html.indexOf('</div>'));
  assert.ok(box.indexOf('<svg class="pp-geom"') < box.indexOf('<p'), 'geometry behind text');
  assert.equal(diagnostics.hasErrors, false);
});

test('gradient-filled shape yields <linearGradient> in <defs> and url(#) fill', () => {
  const { html } = render({
    masters: [{}],
    slides: [{ texts: [{ text: 'g', geom: 'ellipse', grad: true }] }],
  });
  assert.ok(html.includes('<linearGradient'), 'linearGradient def emitted');
  assert.ok(/gradientUnits="objectBoundingBox"/.test(html), 'objectBoundingBox units');
  assert.ok(/fill="url\(#/.test(html), 'fill references the gradient');
  assert.ok(html.includes('stop-color="#4472c4"'), 'schemeClr stop through the theme');
});

test('gradient background renders as full-slide pp-bg svg with linearGradient', () => {
  const { html } = render({
    masters: [{}],
    slides: [{ bgGrad: true, texts: [{ text: 'x' }] }],
  });
  assert.ok(html.includes('<svg class="pp-bg"'), 'pp-bg svg emitted');
  assert.ok(html.includes('<linearGradient'), 'gradient def present');
  assert.ok(/fill="url\(#bg1-f\)"/.test(html), 'rect painted by the background gradient');
});

test('unknown preset teapot: bbox path AND exactly ONE approx diagnostic (addOnce)', () => {
  const { html, diagnostics } = render({
    masters: [{}],
    slides: [{ texts: [{ text: 'a', geom: 'teapot' }, { text: 'b', geom: 'teapot' }] }],
  });
  assert.ok((html.match(/M0,0 H960 V\d+ H0 Z/g) ?? []).length >= 2, 'bbox paths for both shapes');
  const teapotDiags = diagnostics.items.filter(d => d.msg === 'geometry preset teapot approximated');
  assert.equal(teapotDiags.length, 1, 'two teapots, ONE diagnostic — addOnce proven');
  assert.equal(teapotDiags[0].kind, 'approx');
  assert.equal(teapotDiags[0].slide, 1);
});

test('flipH wraps the path in scale(-1,1)', () => {
  const { html } = render({
    masters: [{}],
    slides: [{ texts: [{ text: 'f', flipH: true }] }],
  });
  assert.ok(/transform="translate\(\d+,0\) scale\(-1,1\)"/.test(html), 'flipH transform');
});

test('arrowheads: tailEnd triangle yields marker def + marker-end ref', () => {
  const { html } = render({
    masters: [{}],
    slides: [{
      texts: [{
        text: 'arrow', geom: 'rightArrow', fill: '4472C4',
        line: { color: '000000', w: 12700, tailEnd: { type: 'triangle', w: 'lg', len: 'lg' } },
      }],
    }],
  });
  assert.ok(html.includes('<marker '), 'marker def emitted');
  assert.ok(/marker-end="url\(#.*-m-e\)"/.test(html), 'marker-end reference');
  assert.ok(/orient="auto"/.test(html), 'auto orientation');
});

test('compound line renders as parallel strokes + one approx diagnostic', () => {
  const { html, diagnostics } = render({
    masters: [{}],
    slides: [{ texts: [{ text: 'c', line: { color: '000000', w: 28575, compound: 'dbl' } }] }],
  });
  assert.ok((html.match(/translate\(0,-1\)|translate\(0,1\)/g) ?? []).length >= 2, 'offset parallel strokes');
  assert.equal(diagnostics.items.filter(d => /compound line/.test(d.msg)).length, 1);
});

test('shape effects ignored with one approx diagnostic per slide', () => {
  const { diagnostics } = render({
    masters: [{}],
    slides: [{ texts: [{ text: 'a', effects: true }, { text: 'b', effects: true }] }],
  });
  const eff = diagnostics.items.filter(d => d.msg === 'shape effects ignored (a:effectLst)');
  assert.equal(eff.length, 1, 'rate-limited: two shadowed shapes, one diagnostic');
});

test('fontFamily resolves +mj-lt/+mn-lt through the theme with quoted names', () => {
  const ctx = { theme: loadTheme(null, null, null) };
  const major = fontFamily('+mj-lt', ctx);
  assert.ok(major.includes("'Calibri Light'"), 'major latin quoted: ' + major); // (02-FX1) attribute-safe single-quoted stacks
  assert.match(major, /, sans-serif$/);
  const minor = fontFamily('+mn-lt', ctx);
  assert.ok(minor.startsWith("'Calibri'"), 'minor latin quoted: ' + minor); // (02-FX1) attribute-safe single-quoted stacks
  assert.ok(fontFamily('+mn-ea', ctx).includes("'Calibri'"), 'ea suffix selects latin for now'); // (02-FX1) attribute-safe single-quoted stacks
  const serif = fontFamily('Cambria', ctx);
  assert.ok(serif.endsWith(', serif'), 'serif fallback for serif faces: ' + serif);
});

test('Diagnostics.addOnce dedupes on (msg, slide) and still rejects bad kinds', () => {
  const d = new Diagnostics();
  d.addOnce('approx', 'same', 1);
  d.addOnce('approx', 'same', 1);
  d.addOnce('approx', 'same', 2);
  assert.equal(d.items.length, 2);
  assert.throws(() => d.addOnce('fatal', 'x'), /bad kind fatal/);
});

test('slide without background keeps rendering; no diagnostics flood', () => {
  const { html, diagnostics } = render({ slides: [{ texts: [{ text: 'plain' }] }] });
  assert.ok(html.includes('class="pp-el"'), 'boxes render');
  assert.ok(!html.includes('pp-bg'), 'no background svg');
  // no masters -> the loader's 'no theme part' missing diag is expected; the
  // render channel itself must stay free of approx/error noise
  assert.equal(diagnostics.items.filter(d => d.kind !== 'missing').length, 0,
    `unexpected diagnostics: ${diagnostics.format()}`);
});

// (05-01) zero-extent connectors: a:ext with cx=0 or cy=0 — the reference
// deck's rules. The shape was emitted at the right position with the right
// stroke; only the degenerate viewBox killed the paint (SVG 1.1 §7.7).
test('horizontal zero-extent connector (cy=0) paints: viewBox clamped, line path real', () => {
  const { html, diagnostics } = render({
    masters: [{}],
    slides: [{
      texts: [{
        text: 'rule', geom: 'line',
        x: 2560325, y: 943613, cx: 11715732, cy: 0,   // 269, 99, 1230, 0 px
        line: { w: 19050, color: '7030A0' },
      }],
    }],
  });
  assert.ok(html.includes('viewBox="0 0 1230 1"'), 'clamped viewBox — never a zero dimension');
  assert.ok(!html.includes('viewBox="0 0 1230 0"'), 'the degenerate form is gone');
  assert.ok(html.includes('M0,0 L1230,0'), 'line preset path on the real axis');
  assert.ok(/stroke="#7030a0"/.test(html), 'the rule stroke survives');
  assert.equal(diagnostics.hasErrors, false);
});

test('vertical zero-extent connector (cx=0) paints with a clamped viewBox', () => {
  const { html } = render({
    masters: [{}],
    slides: [{
      texts: [{
        text: 'vrule', geom: 'line',
        x: 2560325, y: 2560325, cx: 0, cy: 2876425,   // 269, 269, 0, 302 px
        line: { w: 19050, color: 'FFC000' },
      }],
    }],
  });
  assert.ok(html.includes('viewBox="0 0 1 302"'), 'width clamped to 1');
  assert.ok(html.includes('M0,302 L0,0'), 'vertical line path');
});

// (06-02) gradient-stroked zero-extent connectors paint: the
// objectBoundingBox unit square cannot resolve on a degenerate path bbox
// (SVG 1.1) — the gradient must convert to userSpaceOnUse mapped onto the
// real extents.
const GRAD_RULE = `<p:cxnSp><p:nvCxnSpPr><p:cNvPr id="70" name="Grad Rule"/><p:cNvCxnSpPr/><p:nvPr/></p:nvCxnSpPr>` +
  `<p:spPr><a:xfrm><a:off x="476250" y="943613"/><a:ext cx="11715732" cy="0"/></a:xfrm>` +
  `<a:prstGeom prst="line"><a:avLst/></a:prstGeom>` +
  `<a:ln w="28575" cap="flat"><a:gradFill><a:gsLst>` +
  `<a:gs pos="52000"><a:srgbClr val="FFE600"/></a:gs>` +
  `<a:gs pos="100000"><a:srgbClr val="FF32FF"/></a:gs>` +
  `</a:gsLst><a:lin ang="0"/></a:gradFill></a:ln></p:spPr>` +
  `<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="en-US"/></a:p></p:txBody></p:cxnSp>`;
const GRAD_VRULE = GRAD_RULE
  .replace('x="476250" y="943613"/><a:ext cx="11715732" cy="0"', 'x="2560325" y="1158875"/><a:ext cx="0" cy="2876425"')
  .replace('<a:lin ang="0"/>', '<a:lin ang="5400000"/>');

test('horizontal zero-extent rule: gradient converts to userSpaceOnUse across the real axis', () => {
  const { html, diagnostics } = render({ masters: [{}], slides: [{ rels: [], shapes: GRAD_RULE }] });
  assert.ok(html.includes('M0,0 L1230,0'), 'line path on the real axis');
  assert.ok(/<linearGradient[^>]*gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1230" y2="0">/.test(html),
    'userSpace gradient vector mapped onto the 1230px extent');
  assert.equal(diagnostics.hasErrors, false);
});

test('vertical zero-extent rule: userSpaceOnUse gradient along the 302px axis', () => {
  const { html } = render({ masters: [{}], slides: [{ rels: [], shapes: GRAD_VRULE }] });
  assert.ok(html.includes('M0,302 L0,0'), 'vertical line path');
  assert.ok(/gradientUnits="userSpaceOnUse"[^>]*y2="302"/.test(html), 'vertical gradient mapped onto the extent');
});

test('non-degenerate gradient fills stay objectBoundingBox (byte-stable)', () => {
  const { html } = render({ masters: [{}], slides: [{ texts: [{ text: 'g', geom: 'ellipse', grad: true }] }] });
  assert.ok(/gradientUnits="objectBoundingBox"/.test(html), 'a normal shape keeps bounding-box units');
});

// (06-02) the bracket-connector class: a 1px-wide box whose custGeom path
// spans 18px — the viewport derives from the path extent, not the a:ext.
const BRACKET = `<p:sp><p:nvSpPr><p:cNvPr id="71" name="Bracket"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>` +
  `<p:spPr><a:xfrm><a:off x="952500" y="952500"/><a:ext cx="9525" cy="2857500"/></a:xfrm>` +
  `<a:custGeom><a:pathLst><a:path>` +
  `<a:moveTo><a:pt x="0" y="0"/></a:moveTo>` +
  `<a:lnTo><a:pt x="171450" y="0"/></a:lnTo>` +
  `<a:lnTo><a:pt x="171450" y="2857500"/></a:lnTo>` +
  `<a:lnTo><a:pt x="9525" y="2857500"/></a:lnTo>` +
  `<a:close/></a:path></a:pathLst></a:custGeom>` +
  `<a:ln w="9525" cap="flat"><a:solidFill><a:srgbClr val="C4C4CC"/></a:solidFill></a:ln></p:spPr>` +
  `<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="en-US"/></a:p></p:txBody></p:sp>`;

test('bracket connector: viewport contains the whole 18px path (was 1px sliver)', () => {
  const { html } = render({ masters: [{}], slides: [{ rels: [], shapes: BRACKET }] });
  assert.ok(html.includes('width:1px;height:300px'), 'the authored 1x300 box stays truthful');
  assert.ok(html.includes('M0,0 L18,0 L18,300 L1,300'), 'the raw path coordinates');
  assert.ok(html.includes('viewBox="0 0 18 300"'), 'the viewport derives from the path extent');
  assert.ok(html.includes('width="18" height="300"'), 'svg size follows the viewBox — 1:1 mapping');
});

test('prstDash scales with stroke width: dash 4,3 at width 3 -> 12,9', () => {
  const { html } = render({
    masters: [{}],
    slides: [{ texts: [{ text: 'd', geom: 'line', x: 952500, y: 190500, cx: 1143000, cy: 0, line: { w: 28575, dash: 'dash', color: 'FF736A' } }] }],
  });
  assert.ok(html.includes('stroke-dasharray="12,9"'), '4-on/3-off ratios × 3px width');
  assert.ok(!html.includes('stroke-dasharray="4,3"'), 'the raw-ratio emission is gone');
});

// (07-04, todo 11) fractional stroke widths: integer EMU→px rounding in
// lineOf quantized the 1pt class (12700 EMU = 1.333px — day1 agenda rules,
// card rows, RR33) to 1px and the no-@w default (7143.75 EMU = 0.75px) to
// 1px — thin decorative outlines rendered off the PDF witness. 2-decimal
// px now; integer-width emissions stay byte-identical.
test('fractional stroke widths: 12700 EMU -> 1.33, no-@w default -> 0.75, integers byte-stable (07-04)', () => {
  const { html } = render({
    masters: [{}],
    slides: [{
      texts: [
        { text: 'pt', geom: 'rect', fill: 'FF0000', line: { w: 12700, color: '000000' } },
        { text: 'def', geom: 'rect', fill: 'FF0000', line: { color: '000000' } },
        { text: 'two', geom: 'rect', fill: 'FF0000', line: { w: 19050, color: '000000' } },
      ],
    }],
  });
  assert.ok(html.includes('stroke-width="1.33"'), '12700 EMU -> 1.33px (2 decimals)');
  assert.ok(html.includes('stroke-width="0.75"'), 'no-@w default -> 0.75px floor (was clamped to 1)');
  assert.ok(html.includes('stroke-width="2"'), '19050 EMU = 2.0 exact -> "2", integer emissions unchanged');
});

