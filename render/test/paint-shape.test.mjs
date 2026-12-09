// Shape-paint gates (06-02, CONTEXT decision 4): gradient-stroked
// zero-extent geometry must PAINT (objectBoundingBox gradients on
// degenerate path bboxes rendered nothing — the phase-05 escape), dashes
// must gap (ratios × width, not raw px), and the bracket connector's full
// path must render inside its viewport.
import test from 'node:test';
import assert from 'node:assert/strict';
import { captureDeck, SKIP } from './lib/paint-gate.mjs';
import { diffFraction, inkFraction } from '../../scripts/test/lib/ink.mjs';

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
const lineShape = (id, y, dash) =>
  `<p:cxnSp><p:nvCxnSpPr><p:cNvPr id="${id}" name="L${id}"/><p:cNvCxnSpPr/><p:nvPr/></p:nvCxnSpPr>` +
  `<p:spPr><a:xfrm><a:off x="476250" y="${y}"/><a:ext cx="11715732" cy="0"/></a:xfrm>` +
  `<a:prstGeom prst="line"><a:avLst/></a:prstGeom>` +
  `<a:ln w="28575" cap="flat"><a:solidFill><a:srgbClr val="253746"/></a:solidFill>` +
  (dash ? `<a:prstDash val="${dash}"/>` : '') + `</a:ln></p:spPr>` +
  `<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="en-US"/></a:p></p:txBody></p:cxnSp>`;

test('gradient-stroked zero-extent rule paints (bright yellow end — inkFraction is blind to it)',
  { skip: SKIP },
  () => {
    const { png } = captureDeck({ masters: [{}], slides: [{ rels: [], shapes: GRAD_RULE }] });
    // the 3px stroke straddles y=99 (box top 99, path y=0): band y97..102
    const band = diffFraction(png, { x: 52, y: 97, w: 1216, h: 5 });
    assert.ok(band.fraction >= 0.3, `rule band paints: ${band.fraction.toFixed(4)} (0 = the phase-05 escape)`);
    // the YELLOW half specifically (luma ≈ 212 — invisible at ink@160)
    const yellow = diffFraction(png, { x: 52, y: 97, w: 500, h: 5 });
    assert.ok(yellow.fraction >= 0.3, `bright yellow end paints: ${yellow.fraction.toFixed(4)}`);
  });

test('gradient-stroked zero-width vertical line paints along its axis', { skip: SKIP }, () => {
  const { png } = captureDeck({ masters: [{}], slides: [{ rels: [], shapes: GRAD_VRULE }] });
  // box at (269, 121.6): the 4px stroke straddles x=269; y 123..418
  const band = diffFraction(png, { x: 266, y: 123, w: 8, h: 295 });
  assert.ok(band.fraction >= 0.25, `vertical rule paints: ${band.fraction.toFixed(4)}`);
});

test('dashed line gaps: dash fraction materially below the solid control', { skip: SKIP }, () => {
  const { png } = captureDeck({
    masters: [{}],
    slides: [{ rels: [], shapes: lineShape(72, 943613, 'dash') + lineShape(73, 1143000, null) }],
  });
  // dashed at y≈99, solid at y≈120; 3px strokes over 5px bands
  const dashed = inkFraction(png, { x: 52, y: 97, w: 1216, h: 5 });
  const solid = inkFraction(png, { x: 52, y: 118, w: 1216, h: 5 });
  assert.ok(solid.fraction >= 0.5, `solid control paints: ${solid.fraction.toFixed(4)}`);
  assert.ok(dashed.fraction > 0.1, `dashed line paints: ${dashed.fraction.toFixed(4)}`);
  assert.ok(dashed.fraction < solid.fraction * 0.8,
    `dashes gap (4/7 duty): ${dashed.fraction.toFixed(4)} vs ${solid.fraction.toFixed(4)}`);
});

test('bracket connector paints its full 18px stubs', { skip: SKIP }, () => {
  const { png } = captureDeck({ masters: [{}], slides: [{ rels: [], shapes: BRACKET }] });
  // box at (100, 100): top stub runs the path y=0 line, 1px stroke
  const stub = diffFraction(png, { x: 100, y: 98, w: 20, h: 4 });
  assert.ok(stub.fraction >= 0.1, `top stub paints across 18px: ${stub.fraction.toFixed(4)}`);
  const run = diffFraction(png, { x: 114, y: 100, w: 6, h: 300 });
  assert.ok(run.fraction >= 0.1, `vertical run paints: ${run.fraction.toFixed(4)}`);
});
