// Text-placement paint gates (06-03, CONTEXT decision 3: "glyph-row
// fixtures guard each"). Expected rows derive from the PowerPoint block
// model on the fixture's DECLARED metrics; the PDF witnesses placement
// for text-metric classes (the file is silent on metrics).
import test from 'node:test';
import assert from 'node:assert/strict';
import { captureDeck, SKIP } from './lib/paint-gate.mjs';
import { diffFraction, rowSpan } from '../../scripts/test/lib/ink.mjs';

test('anchored ctr title: glyph rows land at the modeled PowerPoint rows', { skip: SKIP }, () => {
  // box (100,100) 400x82, default insets 5/10/5/10, anchor ctr, one 32px
  // line, lnSpc 100% -> lh 38.4. PowerPoint block = (N-1)*lh + A+D =
  // 1.0*32 = 32, centered in 82-10 = 72: block top = 105+(72-32)/2 =
  // 122.5; baseline = +0.75*32 = 146.5; ink = cap 0.64em -> ~126..147.
  // Ours (post-fix, Noto-substituted, nudge -3.2): line 38.4 centered ->
  // line top 121.8, shifted to 118.6; baseline = 118.6 + 34.2 - 2.55 =
  // 150.25; ink -> ~127..151. Both spans sit inside the windows below.
  // (deviation: sz 2400 — a:sz is hundredths-pt, so 32px runs carry
  // sz="2400"; the plan's 3200 emits 42.67px, overshooting the windows)
  const { png } = captureDeck({
    masters: [{}],
    slides: [{
      texts: [{
        text: 'Centered title', sz: 2400, x: 952500, y: 952500, cx: 3810000, cy: 781050,
        bodyPrAttrs: 'anchor="ctr"',
        paragraphs: [{ pPr: '<a:pPr><a:lnSpc><a:spcPct val="100000"/></a:lnSpc></a:pPr>', runs: [{ t: 'Centered title', sz: 2400 }] }],
      }],
    }],
  });
  const rows = rowSpan(png, { x: 105, y: 105, w: 380, h: 75 });
  assert.ok(rows.first != null, 'text paints at all');
  assert.ok(rows.first >= 122 && rows.first <= 130, `first row at the model: ${rows.first}`);
  assert.ok(rows.last >= 143 && rows.last <= 152, `last row at the model: ${rows.last}`);
});

test('tight boxes stay disjoint: a 19px bold title never paints into the body box', { skip: SKIP }, () => {
  // title box (100,300) 400x19, one bold line (a:sz 1600 -> 21.33px under
  // the hundredths-pt conversion); body box (100,322) 400x19. Pre-fix the
  // substituted face's uncapped line box spilled past the box bottom
  // (page-14's five collisions). Post-fix: the cap pins the line box to
  // the authored 19px and the clamp cuts ink at the box bottom (319) + AA.
  const { png } = captureDeck({
    masters: [{}],
    slides: [{
      texts: [
        { text: 'Bold title', sz: 1600, b: true, x: 952500, y: 2857500, cx: 3810000, cy: 180975,
          bodyPrAttrs: 'wrap="none"',
          paragraphs: [{ pPr: '<a:pPr><a:lnSpc><a:spcPct val="100000"/></a:lnSpc></a:pPr>', runs: [{ t: 'Bold title', sz: 1600, b: true }] }] },
        { text: 'Body line', sz: 1600, x: 952500, y: 3065100, cx: 3810000, cy: 180975,
          bodyPrAttrs: 'wrap="none"',
          paragraphs: [{ pPr: '<a:pPr><a:lnSpc><a:spcPct val="100000"/></a:lnSpc></a:pPr>', runs: [{ t: 'Body line', sz: 1600 }] }] },
      ],
    }],
  });
  const title = rowSpan(png, { x: 105, y: 296, w: 380, h: 32 });
  // (deviation: h:32, not the plan's h:60 — a 60-row window swallows the
  // body box's own ink (first ~329), so title.last could never pass; 32
  // rows stop before it while still catching the pre-fix spill ~326)
  // content top = 305 (tIns 5); the line's ink starts ~307
  assert.ok(title.first != null && title.first >= 298 && title.first <= 312, `title rows in its box: ${title.first}`);
  assert.ok(title.last <= 321, `title clamped above the body box (was ~338 pre-fix): ${title.last}`);
  const body = rowSpan(png, { x: 105, y: 322, w: 380, h: 30 });
  assert.ok(body.first != null && body.first >= 320, `body rows start in its own box: ${body.first}`);
});

test('bullet marker hangs at the box edge (no 40px UA shift)', { skip: SKIP }, () => {
  // box (100,500) 400x100, lIns 10: post-fix the marker sits at x≈110
  // (li content 136, hanging indent -26); pre-fix the default ul padding
  // pushed it to x≈150. The x105..117 window is marker-only (text ≥ ~120).
  const { png } = captureDeck({
    masters: [{}],
    slides: [{
      texts: [{
        text: 'Bulleted line', x: 952500, y: 4762500, cx: 3810000, cy: 952500,
        paragraphs: [{
          pPr: '<a:pPr marL="247650" indent="-247650"><a:buFont typeface="Arial"/><a:buChar char="•"/></a:pPr>',
          runs: [{ t: 'Bulleted line' }],
        }],
      }],
    }],
  });
  const marker = diffFraction(png, { x: 105, y: 502, w: 12, h: 90 });
  assert.ok(marker.fraction >= 0.008, `marker paints at the box edge: ${marker.fraction.toFixed(4)} (0 = the 40px UA shift)`);
});
