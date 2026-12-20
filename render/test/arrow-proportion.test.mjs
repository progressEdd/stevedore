// (07-02, todo 13 / FR-02) Paint-level arrow proportion gate. day4 p5's
// upArrow (adj1=17262 — a hairline stem at 13.44px width) rendered
// pre-fix with a fat stem + stubby head: the builder read adj1/adj2
// swapped, and the swap was invisible to geometry tests that only checked
// default-adj paths (50000/50000 — both readings coincide). This gate
// measures the stem band of a CAPTURED arrow (converter fixture through
// the production exporter — the 06-01 fixture-honesty rule) and asserts
// the OOXML stem proportion in pixels. The vendored ECMA guide builds the
// stem from dx1 = w×adj1/200000 PER SIDE (x1 = hc−dx1, x2 = hc+dx1), so
// the painted stem is 2×dx1 = w×adj1/100000 — 17.26px at W=100 /
// adj1=17262 (the plan's 8.63px figure was the half-width; the oracle
// matrix in extract/test/arrow-preset.test.mjs — green — is the arbiter).
// Pre-fix at this fixture: 50px stem + stubby head; post-fix: 17.26px
// stem + 50px triangular head.
import test from 'node:test';
import assert from 'node:assert/strict';
import { captureDeck, SKIP } from './lib/paint-gate.mjs';

// Ink column span of a y-band: for each x, scan the band for a
// background-diff pixel (any channel |Δ| > tol from white); return
// last − first + 1 (0 when no ink).
function colSpan(png, y0, y1, bg = [255, 255, 255], tol = 16) {
  let first = -1, last = -1;
  const ya = Math.max(0, Math.floor(y0)), yb = Math.min(png.height, Math.ceil(y1));
  for (let x = 0; x < png.width; x++) {
    for (let y = ya; y < yb; y++) {
      const i = (png.width * y + x) * 4;
      if (bg.some((c, k) => Math.abs(png.data[i + k] - c) > tol)) {
        if (first < 0) first = x;
        last = x;
        break;
      }
    }
  }
  return first < 0 ? 0 : last - first + 1;
}

test('authored upArrow adj1=17262 reaches the pixels — hairline stem, triangular head (day4 p5 as authored)', { skip: SKIP }, () => {
  const W = 100, H = 200; // tall arrow: ss = w → head length 50px, stem 17.26px
  const X = 5715000, Y = 190500; // 600,20 px @96dpi
  const CX = W * 9525, CY = H * 9525;
  const { png } = captureDeck({
    masters: [{}],
    slides: [{
      texts: [{
        text: ' ', geom: 'upArrow', fill: 'FF0000',
        avLst: { adj1: 17262, adj2: 50000 }, // day4 p5 as authored
        x: X, y: Y, cx: CX, cy: CY,
      }],
    }],
  });
  const px = X / 9525, py = Y / 9525;
  // stem band: below the head (head length = ss×adj2/100000 = 50px), only
  // the stem paints — width 2×dx1 = w×adj1/100000 = 17.26px
  const stem = colSpan(png, py + 0.75 * H, py + 0.95 * H);
  const stemExpected = (W * 17262) / 100000;
  assert.ok(Math.abs(stem - stemExpected) <= 2,
    `stem band ≈ ${stemExpected.toFixed(2)}px (got ${stem}px) — the pre-fix swap painted a fat stem here`);
  // head band: the triangular head is wider than the stem near the tip
  // (head spans up to the full W at its base, y = py + 50)
  const head = colSpan(png, py + 0.10 * H, py + 0.30 * H);
  assert.ok(head > stem + 4, `head band ${head}px must be wider than stem ${stem}px near the tip`);
});