// (07-04, todo 11 / FR-01) Paint-level fractional stroke-width gate.
// lineOf's integer EMU→px rounding quantized the 1pt class (12700 EMU =
// 1.333px — day1 agenda rules, card rows, RR33/Shape 18) to 1px; the
// witness renders the authored fractional width. This gate captures a
// 1pt-stroked rect through the production exporter (converter fixture —
// the 06-01 fixture-honesty rule) and measures the painted ink band of
// the top edge: coverage-weighted thickness ≈ 1.33 px. A plain row span
// cannot gate this (both a 1px and a 1.33px stroke span 2 AA rows), so
// the band scan sums per-row background coverage — the 07-02 proportion
// fixture's band pattern with a weight instead of a span. Pre-fix at this
// fixture: weight 1.0 (the rounding); post-fix: ≈ 1.33.
import test from 'node:test';
import assert from 'node:assert/strict';
import { captureDeck, SKIP } from './lib/paint-gate.mjs';

// Ink weight of a band: per-row mean background coverage (white bg vs
// black stroke, tol-16 gate from the slide_diff convention), summed over
// the rows that carry ink. Returns the stroke's painted thickness in px.
function inkWeight(png, x0, x1, y0, y1, bg = 255, ink = 0, tol = 16) {
  let weight = 0;
  for (let y = Math.max(0, y0); y < Math.min(png.height, y1); y++) {
    let cov = 0, n = 0;
    for (let x = Math.max(0, x0); x < Math.min(png.width, x1); x++) {
      const i = (png.width * y + x) * 4;
      const g = png.data[i + 1];
      if (bg - g > tol) { cov += (bg - g) / (bg - ink); n++; }
    }
    if (n) weight += cov / n;
  }
  return weight;
}

// 1pt-stroked rect at (100, 100) 200×100 px: the top-edge stroke (path
// y=100, flat caps) straddles y=100 — band y97..104, mid-span x120..280
// (corners/caps excluded).
const PT1_RECT = `<p:sp><p:nvSpPr><p:cNvPr id="72" name="1pt Rect"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>` +
  `<p:spPr><a:xfrm><a:off x="952500" y="952500"/><a:ext cx="1905000" cy="952500"/></a:xfrm>` +
  `<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>` +
  `<a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill>` +
  `<a:ln w="12700"><a:solidFill><a:srgbClr val="000000"/></a:solidFill></a:ln></p:spPr>` +
  `<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="en-US"/></a:p></p:txBody></p:sp>`;

test('1pt stroke paints its fractional width: ink band ≈ 1.33 px ± 0.5 (07-04)', { skip: SKIP }, () => {
  const { png } = captureDeck({ masters: [{}], slides: [{ rels: [], shapes: PT1_RECT }] });
  const weight = inkWeight(png, 120, 280, 97, 104);
  // the plan's ±0.5 band around the authored 1.333px …
  assert.ok(Math.abs(weight - 1.33) <= 0.5,
    `ink band ≈ 1.33px ± 0.5 (got ${weight.toFixed(3)}) — the integer rounding painted off-width`);
  // … plus the floor that actually gates the fix: the pre-fix 1px rounding
  // measures weight 1.0 (inside the ±0.5 band but 0.33px under the authored
  // width), so the band alone cannot distinguish it; pre-fix must fail here.
  assert.ok(weight > 1.15,
    `ink band carries the fractional width (got ${weight.toFixed(3)}; pre-fix rounding = 1.0)`);
});