// Geometry-path paint gates (06-04, CONTEXT decision 4): the custGeom
// logo wedge fills its box (path-space normalization), and the badge's
// authored stadium rounds all four corners.
import test from 'node:test';
import assert from 'node:assert/strict';
import { captureDeck, SKIP } from './lib/paint-gate.mjs';
import { diffFraction } from '../../scripts/test/lib/ink.mjs';

const LOGO_WEDGE = `<p:sp><p:nvSpPr><p:cNvPr id="80" name="Logo Wedge"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>` +
  `<p:spPr><a:xfrm><a:off x="1905000" y="1905000"/><a:ext cx="342900" cy="123825"/></a:xfrm>` +
  `<a:custGeom><a:pathLst><a:path w="3600" h="1300">` +
  `<a:moveTo><a:pt x="0" y="0"/></a:moveTo>` +
  `<a:lnTo><a:pt x="3600" y="1300"/></a:lnTo>` +
  `<a:lnTo><a:pt x="0" y="1300"/></a:lnTo>` +
  `<a:close/></a:path></a:pathLst></a:custGeom>` +
  `<a:solidFill><a:srgbClr val="FFE600"/></a:solidFill></p:spPr>` +
  `<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="en-US"/></a:p></p:txBody></p:sp>`;
const BADGE = `<p:sp><p:nvSpPr><p:cNvPr id="81" name="Badge Pill"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>` +
  `<p:spPr><a:xfrm><a:off x="952500" y="952500"/><a:ext cx="676275" cy="2724150"/></a:xfrm>` +
  `<a:prstGeom prst="round2SameRect"><a:avLst>` +
  `<a:gd name="adj1" fmla="val 50000"/><a:gd name="adj2" fmla="val 100000"/>` +
  `</a:avLst></a:prstGeom>` +
  `<a:solidFill><a:srgbClr val="FFE600"/></a:solidFill></p:spPr>` +
  `<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="en-US"/></a:p></p:txBody></p:sp>`;

test('custGeom wedge with path units != extent fills its box (the logo class)', { skip: SKIP }, () => {
  const { png } = captureDeck({ masters: [{}], slides: [{ rels: [], shapes: LOGO_WEDGE }] });
  // the bright yellow wedge at (200,200) 36x13 — diffFraction (bg white)
  const wedge = diffFraction(png, { x: 200, y: 200, w: 36, h: 13 });
  assert.ok(wedge.fraction >= 0.5, `wedge fills its box: ${wedge.fraction.toFixed(4)} (was ~0 — collapsed speck)`);
});

test('badge pill renders the authored stadium — both bottom corners rounded away', { skip: SKIP }, () => {
  const { png } = captureDeck({ masters: [{}], slides: [{ rels: [], shapes: BADGE }] });
  // box (100,100) 71x286: the stadium fills the mid-band…
  const mid = diffFraction(png, { x: 100, y: 200, w: 71, h: 80 });
  assert.ok(mid.fraction >= 0.9, `pill body paints: ${mid.fraction.toFixed(4)}`);
  // …and the BOTTOM corner squares are background (2-corner pre-fix kept
  // them filled — the discriminating check)
  const bl = diffFraction(png, { x: 100, y: 380, w: 6, h: 6 });
  const br = diffFraction(png, { x: 165, y: 380, w: 6, h: 6 });
  assert.ok(bl.fraction <= 0.05, `bottom-left corner rounded away: ${bl.fraction.toFixed(4)}`);
  assert.ok(br.fraction <= 0.05, `bottom-right corner rounded away: ${br.fraction.toFixed(4)}`);
});
