// (07-02, todo 13) Arrow-family OOXML adj semantics — the vendored-table
// oracle. The vendored PPTX2HTML preset table (vendor/PPTX2HTML/src/
// geometry/presets.js, generated from ECMA-376 presetShapeDefinitions.xml)
// carries the ECMA guide formulas verbatim and IS the OOXML reference —
// this fixture compares our emitted paths against its polylines instead of
// re-deriving expected coordinates. Census evidence driving the matrix:
// day4 p5 upArrow 13.44×19.2px adj1=17262/adj2=50000 (the pre-fix swap
// painted a 6.7px stem + stubby head instead of the authored 1.2px stem +
// triangular head), day4 p6 downArrow adj1=14286, day1 p6 rightArrow
// adj2=58106, and the 41 default-adj arrows that measured aligned within
// 0-3px (the swap was silent at 50000/50000). Pure geometry — no chromium,
// no deck; runs in the bare node --test sweep.

import test from 'node:test';
import assert from 'node:assert/strict';
import { parseXml } from '../src/util/xml.js';
import { shapePath } from '../src/geometry/geometry.js';
import { Diagnostics } from '../src/pptx/context.js';
import { presetGeometry, presetAdjustNames, segsToSvg } from '../../vendor/PPTX2HTML/src/geometry/geometry.js';

const EMU = 9525;
const spPr = (xml) => parseXml(`<a:spPr xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">${xml}</a:spPr>`);
const run = (xml, w, h) => shapePath(spPr(xml), { diag: new Diagnostics() }, { w, h });
const geomXml = (prst, avLst) =>
  `<a:prstGeom prst="${prst}"><a:avLst>${Object.entries(avLst)
    .map(([name, v]) => `<a:gd name="${name}" fmla="val ${v}"/>`).join('')}</a:avLst></a:prstGeom>`;
// The vendored segsToSvg separates coordinates with spaces, ours with commas
// — the pair regex accepts either separator.
const pts = (svg) => Array.from(svg.matchAll(/(-?\d+(?:\.\d+)?)[,\s](-?\d+(?:\.\d+)?)/g), (m) => [Number(m[1]), Number(m[2])]);

// presetGeometry returns { paths, textRect, cxn }; the polygon is paths[0].
const oracleSegs = (prst, wEmu, hEmu, adj) => presetGeometry(prst, wEmu, hEmu, adj, 1 / EMU).paths[0].segs;

const TOL = 0.011; // our emitters round to 2 decimals

function assertArrow(prst, w, h, avLst, label) {
  const ours = pts(run(geomXml(prst, avLst), w, h).path);
  const oracle = pts(segsToSvg(oracleSegs(prst, w * EMU, h * EMU, avLst)));
  const where = `${prst} @${w}x${h} adj ${JSON.stringify(avLst)} (${label})`;
  assert.equal(ours.length, oracle.length, `${where}: point count ${ours.length} vs vendored ${oracle.length}`);
  // The two emitters agree on shape but not on start vertex or winding:
  // our leftArrow mirrors rightArrow (reversed winding), and each vendored
  // guide starts at its own canonical point. Align cyclic rotations in both
  // windings, then compare point-by-point within TOL.
  for (const flipped of [false, true]) {
    const o = flipped ? [...ours].reverse() : ours;
    for (let r = 0; r < o.length; r++) {
      let bad = null;
      for (let i = 0; i < o.length; i++) {
        const e = oracle[(i + r) % oracle.length];
        if (Math.abs(o[i][0] - e[0]) > TOL || Math.abs(o[i][1] - e[1]) > TOL) { bad = { got: o[i], want: e }; break; }
      }
      if (!bad) return; // this rotation/winding matches the vendored polyline
    }
  }
  assert.fail(`${where}: no rotation/winding of our polyline matches the vendored oracle\n  ours:   ${JSON.stringify(ours)}\n  oracle: ${JSON.stringify(oracle)}`);
}

const ADJ_MATRIX = [
  [{}, 'OOXML default 50000/50000 — the census\'s 41 default-adj arrows'],
  [{ adj1: 17262, adj2: 50000 }, 'day4 p5 upArrow as authored'],
  [{ adj1: 14286, adj2: 50000 }, 'day4 p6 downArrow as authored'],
  [{ adj1: 50000, adj2: 58106 }, 'day1 p6 rightArrow as authored (long head)'],
  [{ adj1: 10000, adj2: 90000 }, 'extreme: hairline stem, max head'],
];
const DIMS = [[100, 100], [200, 50], [50, 200]]; // square/wide/tall

for (const prst of ['rightArrow', 'leftArrow', 'upArrow', 'downArrow', 'notchedRightArrow']) {
  test(`${prst} matches the vendored ECMA polyline across the adj matrix`, () => {
    for (const [w, h] of DIMS) {
      for (const [avLst, label] of ADJ_MATRIX) {
        assertArrow(prst, w, h, avLst, label);
      }
    }
  });
}

// Default-adj lock: the 41 census-aligned arrows must not move — at
// 50000/50000 the fixed builder reproduces the pre-fix path exactly. (If
// the oracle had demanded a different default structure — the rightArrow
// rear-corner slope — the lock would be REPLACED by the oracle-green
// default case; it did not: the vendored rightArrow path uses the vertical
// rear edge x1, and the matrix is green with this lock intact. Delta
// recorded in 07-02-SUMMARY.)
test('default-adj rightArrow is byte-identical to the pre-fix path', () => {
  assert.equal(run(geomXml('rightArrow', {}), 100, 100).path, 'M0,25 L50,25 L50,0 L100,50 L50,100 L50,75 L0,75 Z');
});

test('vendored adjust-name metadata: rightArrow/notchedRightArrow carry adj1/adj2', () => {
  assert.deepEqual(presetAdjustNames('rightArrow'), ['adj1', 'adj2']);
  assert.deepEqual(presetAdjustNames('notchedRightArrow').slice(0, 2), ['adj1', 'adj2']);
});