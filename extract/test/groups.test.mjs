// Group child-coordinate math tests (phase 05, SC4): the affine composes in
// EMU floats and rounds once at emission — sub-pixel child spaces survive
// (the layout-3 Group-4 shape class), group flips mirror children, and
// nested composition stays exact.

import test from 'node:test';
import assert from 'node:assert/strict';
import { convert } from '../src/index.js';
import { buildDeck } from './lib/deck.mjs';

const render = (spec) => convert(buildDeck(spec));

const leaf = (x, y, cx, cy, label) =>
  `<p:sp><p:nvSpPr><p:cNvPr id="30" name="${label}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>` +
  `<p:spPr><a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm>` +
  `<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>` +
  `<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US"/><a:t>${label}</a:t></a:r></a:p></p:txBody></p:sp>`;

const grp = (id, off, ext, chOff, chExt, extra = '', inner = '') =>
  `<p:grpSp><p:nvGrpSpPr><p:cNvPr id="${id}" name="Group ${id}"/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>` +
  `<p:grpSpPr><a:xfrm${extra}><a:off x="${off[0]}" y="${off[1]}"/><a:ext cx="${ext[0]}" cy="${ext[1]}"/>` +
  `<a:chOff x="${chOff[0]}" y="${chOff[1]}"/><a:chExt cx="${chExt[0]}" cy="${chExt[1]}"/></a:xfrm></p:grpSpPr>${inner}</p:grpSp>`;

test('sub-pixel child space survives: a 1905×1905 EMU chExt scales its children (was 0×0)', () => {
  // the reference deck's layout-3 Group-4 shape class: chExt ≈ 0.2 px — the
  // old px-first math rounded it to 0, k fell back to 1, children landed
  // 0×0 at the group's off; the correct scale here is 1000×
  const { html } = render({
    masters: [{}],
    slides: [{
      rels: [],
      shapes: grp(20, [952500, 952500], [1905000, 1905000], [0, 0], [1905, 1905], '',
        leaf(476, 476, 952, 952, 'flourish')),
    }],
  });
  // kx = 1905000/1905 = 1000, dx = 952500 − 0; child (476,476) 952×952 EMU
  // → x' = 952500 + 476000 = 1428500 EMU → 149.97 px emitted at 2-dp (07-FX5);
  // w' = 952000 EMU → 99.95 px (was Math.round → 150/100 integer px)
  assert.ok(html.includes('left:149.97px;top:149.97px;width:99.95px;height:99.95px'),
    'child maps through the sub-pixel scale, rounded once at 2-dp (07-FX5)');
  assert.ok(!html.includes('width:0px;height:0px'), 'no collapsed children');
});

test('group flipH mirrors children about the group center (was unmirrored)', () => {
  const { html } = render({
    masters: [{}],
    slides: [{
      rels: [],
      shapes: grp(21, [0, 0], [1905000, 952500], [0, 0], [1905000, 952500], ' flipH="1"',
        leaf(285750, 285750, 285750, 190500, 'A') +   // 30,30 30×20 px
        leaf(1333500, 285750, 190500, 285750, 'B')),  // 140,30 20×30 px
    }],
  });
  // mirrored: A → x' = 1905000 − 285750 − 285750 = 1333500 → 140 px (30×20)
  //           B → x' = 1905000 − 1333500 − 190500 = 381000 → 40 px (20×30)
  assert.ok(html.includes('left:140px;top:30px;width:30px;height:20px'), 'A mirrored to the right half');
  assert.ok(html.includes('left:40px;top:30px;width:20px;height:30px'), 'B mirrored to the left half');
});

test('group flipV mirrors children vertically', () => {
  const { html } = render({
    masters: [{}],
    slides: [{
      rels: [],
      shapes: grp(22, [0, 0], [1905000, 952500], [0, 0], [1905000, 952500], ' flipV="1"',
        leaf(285750, 285750, 285750, 190500, 'C')),   // 30,30 30×20 px
    }],
  });
  // y' = 952500 − 285750 − 190500 = 476250 → 50 px
  assert.ok(html.includes('left:30px;top:50px;width:30px;height:20px'), 'C mirrored to the lower half');
});

test('nested groups still compose exactly (step list matches the old composed affine)', () => {
  // outer: ext 200px, chExt 100px → k=2; inner: off 10px, ext 50px, chExt
  // 100px → k=0.5, d=10; leaf 40px 10px → final 60px, 10px (media.test's math)
  const { html } = render({
    masters: [{}],
    slides: [{
      rels: [],
      shapes: grp(23, [0, 0], [1905000, 1905000], [0, 0], [952500, 952500], '',
        grp(24, [95250, 95250], [476250, 476250], [0, 0], [952500, 952500], '',
          leaf(381000, 381000, 95250, 95250, 'deep'))),
    }],
  });
  assert.ok(html.includes('left:60px;top:60px;width:10px;height:10px'),
    'grandchild maps through both steps: 60,60 / 10×10');
  assert.ok(!html.includes('class="pp-group"'), 'non-rotated groups emit no wrapper');
});

test('rotated group: wrapper uses the group rect; children offset inside it (SC4)', () => {
  // group rect (100,100) 200×80 px, rotated 45°; child at (120,120) 100×50 px
  // (identity child space) — the child box must render at 20,20 inside the
  // wrapper (absolute paint position 120,120, unchanged by wrapping)
  const { html } = render({
    masters: [{}],
    slides: [{
      rels: [],
      shapes: grp(25, [952500, 952500], [1905000, 762000], [952500, 952500], [1905000, 762000], ' rot="2700000"',
        leaf(1143000, 1143000, 952500, 476250, 'r')),
    }],
  });
  assert.ok(html.includes('left:100px;top:100px;width:200px;height:80px;transform:rotate(45deg)'),
    'the wrapper IS the group rect, rotating about the group center');
  assert.ok(html.includes('left:20px;top:20px;width:100px;height:50px'),
    'the child offsets by the wrapper origin (paints at 120,120 as authored)');
});
