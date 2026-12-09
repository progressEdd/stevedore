// Paint-gate harness proof (06-01, CONTEXT decision 4): the capture
// pipeline is converter output through the production exporter, and the
// counters see paint. Every phase-06 paint gate rides this harness.
import test from 'node:test';
import assert from 'node:assert/strict';
import { captureDeck, SKIP } from './lib/paint-gate.mjs';
import { diffFraction, rowSpan } from '../../scripts/test/lib/ink.mjs';

test('paint-gate harness: converter fixture captures; counters see fill, background, and rows',
  { skip: SKIP },
  () => {
    // 300x48 filled text box at (100, 20); a plain 24px text box at (600, 20)
    const { png, html } = captureDeck({
      masters: [{}],
      slides: [{
        texts: [
          { text: 'Paint gate', sz: 3200, x: 952500, y: 190500, cx: 2857500, cy: 457200, fill: 'FF6600' },
          { text: 'Row scanner', sz: 2400, x: 5715000, y: 190500, cx: 2857500, cy: 457200 },
        ],
      }],
    });
    // fixture honesty: converter output, not hand-inlined markup
    assert.ok(html.includes('class="pp-slide"'), 'converter .pp-slide markup');
    assert.ok(html.includes('class="pp-el"'), 'converter .pp-el boxes');
    assert.equal(png.width, 1280); assert.equal(png.height, 720);
    // the filled box paints (bright orange — invisible to inkFraction@160)
    const fill = diffFraction(png, { x: 100, y: 20, w: 300, h: 48 });
    assert.ok(fill.fraction >= 0.9, `fill region paints: ${fill.fraction}`);
    // a known-empty region stays background — the counter actually counts
    const control = diffFraction(png, { x: 700, y: 500, w: 200, h: 100 });
    assert.ok(control.fraction <= 0.01, `control region clean: ${control.fraction}`);
    // glyph rows appear inside the second box's band (top-aligned today)
    const rows = rowSpan(png, { x: 605, y: 20, w: 280, h: 48 });
    assert.ok(rows.first != null && rows.first >= 20 && rows.last <= 68,
      `text rows within the box band: ${rows.first}-${rows.last}`);
  });
