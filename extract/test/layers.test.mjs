// Layer semantics tests (phase 04, todo 07): shapes walked from the
// master/layout layers resolve their r:embed rIds against THAT layer's own
// rels — not the slide's. The real deck's defect: a layout background
// picture's rId2 hit the slide's rels, where rId2 is the slide's
// slideLayout relationship, so the raw slideLayout XML was embedded as a
// data-URI <img>. Fixtures mirror that collision exactly.

import test from 'node:test';
import assert from 'node:assert/strict';
import { convert } from '../src/index.js';
import { buildDeck } from './lib/deck.mjs';

const render = (spec) => convert(buildDeck(spec));

// 1x1 transparent PNG (magic bytes real so mime sniffing works)
const PNG_1PX = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c489' +
  '0000000d49444154789c62000100000500010d0a2db40000000049454e44ae426082', 'hex');

const REL_SLIDE_LAYOUT = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout';

// full-bleed background picture on an under-layer (the real deck's shape)
const bgPic = (id, name, rel) =>
  `<p:pic><p:nvPicPr><p:cNvPr id="${id}" name="${name}"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr>` +
  `<p:blipFill><a:blip r:embed="${rel}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>` +
  `<p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="12192000" cy="6858000"/></a:xfrm>` +
  `<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>`;

test('layout background picture resolves against the LAYOUT rels (rId collision with the slide)', () => {
  const { html, diagnostics } = render({
    masters: [{}],
    layouts: [{
      shapes: bgPic(9, 'Layout Background', 'rId2'),
      rels: [{ id: 'rId2', target: '../media/bg.png' }],
    }],
    ctDefaults: [{ ext: 'png', mime: 'image/png' }],
    extraParts: [{ name: 'ppt/media/bg.png', data: PNG_1PX }],
    slides: [{
      texts: [{ text: 'Content', title: true }],
      // the real deck's collision: the slide's own rId2 IS its slideLayout rel
      rels: [{ id: 'rId2', type: REL_SLIDE_LAYOUT, target: '../slideLayouts/slideLayout1.xml' }],
    }],
  });
  assert.ok(html.includes('data:image/png;base64,'), 'the layout background embeds the real image part');
  assert.ok(!html.includes('slideLayout+xml;base64'), 'never the slideLayout XML as a data URI');
  assert.equal(diagnostics.hasErrors, false, `unexpected errors: ${diagnostics.format().join('; ')}`);
});

test('master background picture resolves against the MASTER rels', () => {
  const { html, diagnostics } = render({
    masters: [{
      shapes: bgPic(8, 'Master Background', 'rId2'),
      rels: [{ id: 'rId2', target: '../media/mbg.png' }],
    }],
    layouts: [{}],
    ctDefaults: [{ ext: 'png', mime: 'image/png' }],
    extraParts: [{ name: 'ppt/media/mbg.png', data: PNG_1PX }],
    slides: [{ texts: [{ text: 'Content', title: true }] }],
  });
  assert.ok(html.includes('data:image/png;base64,'), 'the master background embeds the real image part');
  assert.ok(!html.includes('slideLayout+xml;base64') && !html.includes('slideMaster+xml;base64'),
    'never an XML part as a data URI');
  assert.equal(diagnostics.hasErrors, false, `unexpected errors: ${diagnostics.format().join('; ')}`);
});

test('slide-layer pictures still resolve against the slide rels (no regression)', () => {
  const { html } = render({
    masters: [{}],
    ctDefaults: [{ ext: 'png', mime: 'image/png' }],
    extraParts: [{ name: 'ppt/media/pic.png', data: PNG_1PX }],
    slides: [{
      texts: [{ text: 'Slide', title: true }],
      rels: [{ id: 'rIdP', target: '../media/pic.png' }],
      pictures: [{ rel: 'rIdP' }],
    }],
  });
  assert.ok(html.includes('data:image/png;base64,'));
});

test('image-part guard: a blip resolving to a non-media part is refused loudly, never embedded', () => {
  const { html, diagnostics } = render({
    masters: [{}],
    layouts: [{}],
    slides: [{
      texts: [{ text: 'Guarded', title: true }],
      rels: [{ id: 'rIdBad', target: '../slideLayouts/slideLayout1.xml' }],
      pictures: [{ rel: 'rIdBad' }],
    }],
  });
  assert.ok(!html.includes('slideLayout+xml;base64'), 'the XML part is never embedded');
  assert.ok(html.includes('pp-img-missing'), 'a visible gap marker replaces the broken image');
  const refused = diagnostics.items.filter(d => /refusing to embed non-media part/.test(d.msg));
  assert.ok(refused.length >= 1, 'the guard fires a loud diagnostic');
  assert.equal(diagnostics.hasErrors, true, 'refusal is an error-kind diagnostic');
});

// prompt-text placeholder shape on an under-layer
const promptSp = (id, name, phXml, text) =>
  `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${name}"/><p:cNvSpPr txBox="1"/><p:nvPr>${phXml}</p:nvPr></p:nvSpPr>` +
  `<p:spPr><a:xfrm><a:off x="838200" y="365125"/><a:ext cx="9144000" cy="1325563"/></a:xfrm>` +
  `<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>` +
  `<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" dirty="0"/><a:t>${text}</a:t></a:r></a:p></p:txBody></p:sp>`;

test('master/layout placeholder prompt text never renders; non-placeholder decorations do', () => {
  const { html } = render({
    masters: [{
      shapes: promptSp(2, 'Title Placeholder 1', '<p:ph type="title"/>', 'Click to edit Master title style'),
    }],
    layouts: [{
      shapes:
        promptSp(3, 'Text Placeholder 1', '<p:ph type="body" idx="1"/>', 'Click to edit Master text styles') +
        promptSp(4, 'Decoration', '', 'Logo decoration'),
    }],
    slides: [{ texts: [{ text: 'Real Title', title: true }] }],
  });
  assert.ok(!html.includes('Click to edit'), 'prompt text is never slide content');
  assert.ok(html.includes('Real Title'), "the slide's own placeholder text renders");
  assert.ok(html.includes('Logo decoration'), 'non-placeholder layout decorations still render');
});

test('footer dedup: the layout prompt copy is dropped, the slide copy stays', () => {
  const { html } = render({
    masters: [{}],
    layouts: [{ shapes: promptSp(5, 'Footer Placeholder', '<p:ph type="ftr"/>', 'Click to edit Master footer') }],
    slides: [{ texts: [{ text: 'Real Footer', ph: '<p:ph type="ftr"/>' }] }],
  });
  assert.ok(!html.includes('Click to edit Master footer'));
  const hits = (html.match(/Real Footer/g) ?? []).length;
  assert.equal(hits, 1, "exactly one footer copy (the slide layer's)");
});

test("slide-layer placeholders are never filtered (they ARE the slide's content)", () => {
  const { html } = render({
    masters: [{}],
    layouts: [{ shapes: promptSp(2, 'Title Placeholder 1', '<p:ph type="title"/>', 'Click to edit Master title style') }],
    slides: [{ texts: [{ text: 'Slide Own Title', title: true }, { text: 'Plain body' }] }],
  });
  assert.ok(html.includes('Slide Own Title'));
  assert.ok(html.includes('Plain body'));
  assert.ok(!html.includes('Click to edit'));
});

// ---- (05-02) placeholder geometry inheritance fixtures ----------------------

// ph sp WITHOUT own xfrm by default (the texts knob always writes one — raw
// shapes XML is the seam); layout/master ph's use the same builder
const inhSp = (id, name, phXml, opts = {}) =>
  `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${name}"/><p:cNvSpPr txBox="1"/><p:nvPr>${phXml}</p:nvPr></p:nvSpPr>` +
  `<p:spPr>${opts.xfrm ?? ''}</p:spPr>` +
  `<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" dirty="0"/><a:t>${opts.text ?? 'Content'}</a:t></a:r></a:p></p:txBody></p:sp>`;
const inhXfrm = (x, y, cx, cy) => `<a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm>`;

test('footer ph with an empty layout match inherits the MASTER rect (type-only fallback, decision 9)', () => {
  const { html, diagnostics } = render({
    masters: [{
      shapes: inhSp(3, 'Footer Placeholder 3', '<p:ph type="ftr" idx="3"/>',
        { xfrm: inhXfrm(1504950, 6457950, 5572125, 171450), text: 'Master footer prompt' }), // the master ftr rect: 158, 678, 585×18 px
    }],
    layouts: [{
      shapes: inhSp(4, 'Footer Placeholder 12', '<p:ph type="ftr" idx="12"/>', { text: 'Layout prompt' }), // empty spPr — no xfrm
    }],
    slides: [{
      shapes: inhSp(5, 'Footer Placeholder 12', '<p:ph type="ftr" idx="12"/>', { text: 'Real footer' }),
    }],
  });
  assert.ok(html.includes('Real footer'), 'the slide ph content renders');
  assert.ok(html.includes('left:158px;top:678px'), 'the MASTER ftr rect — pure inheritance, no footer-class constants');
  assert.ok(!html.includes('left:0px;top:0px'), 'no origin pile and no phantom (0,0) copies');
  assert.equal((html.match(/Real footer/g) ?? []).length, 1, 'exactly one copy — lookup, never emit');
  assert.ok(!html.includes('Master footer prompt') && !html.includes('Layout prompt'),
    'under-layer ph nodes are looked up, never emitted (the 04-01 filter holds)');
  assert.ok(!diagnostics.items.some(d => /geometry unresolvable/.test(d.msg)),
    'the slide ph resolved — no unresolvable diagnostic');
});

test('exact (type, idx) match beats type-only within a layer: master ftr idx 12 wins over the first-in-order ftr idx 3', () => {
  const { html } = render({
    masters: [{
      shapes:
        inhSp(3, 'Footer Placeholder 3', '<p:ph type="ftr" idx="3"/>',
          { xfrm: inhXfrm(1504950, 6457950, 5572125, 171450) }) +  // first in doc order: 158, 678
        inhSp(9, 'Footer Placeholder 12', '<p:ph type="ftr" idx="12"/>',
          { xfrm: inhXfrm(2286000, 6457950, 5572125, 171450) }),   // 240, 678
    }],
    layouts: [{}],
    slides: [{ shapes: inhSp(5, 'Footer Placeholder 12', '<p:ph type="ftr" idx="12"/>', { text: 'Exact wins' }) }],
  });
  assert.ok(html.includes('left:240px;top:678px'), 'exact (ftr, idx 12) match at the master level');
  assert.ok(!html.includes('left:158px'), 'type-only fallback does NOT preempt the exact match');
});

test('title ph without xfrm inherits the layout title box (type match, idx 4294967295 = absent)', () => {
  const { html } = render({
    masters: [{}],
    layouts: [{
      shapes: inhSp(2, 'Title 4', '<p:ph type="title"/>',
        { xfrm: inhXfrm(1143000, 1365250, 9906000, 1325563), text: 'Layout title prompt' }), // 120, 143 px
    }],
    slides: [{
      shapes: inhSp(6, 'Title 5', '<p:ph type="title" idx="4294967295"/>', { text: 'Real title' }),
    }],
  });
  assert.ok(html.includes('Real title'));
  // (07-FX5) authored y 1365250 EMU = 143.33 px at 2-dp (was Math.round → 143)
  assert.ok(html.includes('left:120px;top:143.33px'), 'the layout title rect inherited');
  assert.ok(!html.includes('Layout title prompt'));
});

test("the slide ph's own xfrm always wins over inheritance", () => {
  const { html } = render({
    masters: [{}],
    layouts: [{
      shapes: inhSp(2, 'Title 4', '<p:ph type="title"/>', { xfrm: inhXfrm(1143000, 1365250, 9906000, 1325563) }),
    }],
    slides: [{
      shapes: inhSp(6, 'Title 5', '<p:ph type="title"/>',
        { xfrm: inhXfrm(190500, 190500, 2857500, 1905000), text: 'Own box' }), // 20, 20, 300×200 px
    }],
  });
  assert.ok(html.includes('left:20px;top:20px'), 'own xfrm, not the inherited layout rect');
});

test('a layout ph carrying xfrm positions the inheriting slide ph (authored layout geometry beats the master)', () => {
  const { html } = render({
    masters: [{
      shapes: inhSp(3, 'Footer Placeholder 3', '<p:ph type="ftr" idx="3"/>',
        { xfrm: inhXfrm(1504950, 6457950, 5572125, 171450), text: 'Master footer prompt' }), // 158, 678
    }],
    layouts: [{
      shapes: inhSp(4, 'Footer Placeholder 12', '<p:ph type="ftr" idx="12"/>',
        { xfrm: inhXfrm(2286000, 6457950, 5572125, 171450) }), // 240, 678 — layout 7's shape class
    }],
    slides: [{
      shapes: inhSp(5, 'Footer Placeholder 12', '<p:ph type="ftr" idx="12"/>', { text: 'Authored spot' }),
    }],
  });
  assert.ok(html.includes('left:240px;top:678px'), 'the layout ph rect wins — the chain stops at the first provider');
  assert.ok(!html.includes('left:158px'), 'the master is never consulted once the layout provides geometry');
});

test('per-property resolution: a partial layout xfrm (off only) inherits ext from the master', () => {
  const { html } = render({
    masters: [{
      shapes: inhSp(3, 'Footer Placeholder 3', '<p:ph type="ftr" idx="3"/>',
        { xfrm: inhXfrm(1504950, 6457950, 5572125, 171450) }), // full: 158, 678, 585×18
    }],
    layouts: [{
      shapes: `<p:sp><p:nvSpPr><p:cNvPr id="4" name="Footer Placeholder 12"/><p:cNvSpPr txBox="1"/>` +
        `<p:nvPr><p:ph type="ftr" idx="12"/></p:nvPr></p:nvSpPr>` +
        `<p:spPr><a:xfrm><a:off x="2286000" y="6457950"/></a:xfrm></p:spPr>` + // partial: off only (240, 678)
        `<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" dirty="0"/><a:t>Layout prompt</a:t></a:r></a:p></p:txBody></p:sp>`,
    }],
    slides: [{ shapes: inhSp(5, 'Footer Placeholder 12', '<p:ph type="ftr" idx="12"/>', { text: 'Partial chain' }) }],
  });
  assert.ok(html.includes('left:240px;top:678px;width:585px;height:18px'),
    'x/y from the layout off, w/h from the master ext — ECMA-376 per-property inheritance');
  assert.ok(!html.includes('Layout prompt'), 'lookup, never emit');
});

test('a non-placeholder shape without xfrm keeps the tolerated 0,0 + missing diagnostic', () => {
  const { html, diagnostics } = render({
    masters: [{}],
    slides: [{
      shapes: `<p:sp><p:nvSpPr><p:cNvPr id="7" name="Bare"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>` +
        `<p:spPr/><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" dirty="0"/><a:t>Bare</a:t></a:r></a:p></p:txBody></p:sp>`,
    }],
  });
  assert.ok(html.includes('left:0px;top:0px'), 'unchanged tolerance for ph-less shapes');
  assert.ok(diagnostics.items.some(d => d.msg === 'shape without xfrm'));
});

test('a ph whose whole chain is empty keeps a missing diagnostic', () => {
  const { html, diagnostics } = render({
    masters: [{}],
    layouts: [{}],
    slides: [{ shapes: inhSp(8, 'Body 9', '<p:ph type="body" idx="9"/>', { text: 'B' }) }],
  });
  assert.ok(html.includes('left:0px;top:0px'));
  assert.ok(diagnostics.items.some(d => /geometry unresolvable/.test(d.msg)));
});

test('the deck sldNum chain: "Page N" (authored content) at the master rect — pre-#104 placement, zero duplicate copies', () => {
  const { html } = render({
    masters: [{
      shapes: inhSp(4, 'Slide Number Placeholder 4', '<p:ph type="sldNum" idx="4"/>',
        { xfrm: inhXfrm(457200, 6457950, 857250, 171450), text: 'Master sldNum prompt' }), // the master sldNum rect: 48, 678, 90×18 px
    }],
    layouts: [{
      shapes: inhSp(13, 'Slide Number Placeholder 13', '<p:ph type="sldNum" idx="13"/>', { text: 'Layout sldNum prompt' }), // empty spPr — no xfrm
    }],
    slides: [
      { texts: [{ text: 'One', title: true }] },
      {
        shapes: `<p:sp><p:nvSpPr><p:cNvPr id="9" name="Slide Number 13"/><p:cNvSpPr txBox="1"/>` +
          `<p:nvPr><p:ph type="sldNum" sz="quarter" idx="13"/></p:nvPr></p:nvSpPr><p:spPr/>` +
          `<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" dirty="0"/><a:t>Page </a:t></a:r>` +
          `<a:fld id="{3C3BF2AC-BA61-4360-8A5C-54733A427FAD}" type="slidenum"><a:rPr lang="en-US" dirty="0"/><a:t>2</a:t></a:fld>` +
          `</a:p></p:txBody></p:sp>`,
      },
    ],
  });
  assert.ok(html.includes('left:48px;top:678px'), 'the master sldNum rect (48, 678) — decision 9 pure inheritance');
  assert.ok(html.includes('Page 2'), 'authored content: the "Page " literal + the live slidenum field (slideIndex 2)');
  assert.equal((html.match(/Page 2/g) ?? []).length, 1, 'exactly one copy — the pre-#104 phantom duplicates stay gone');
  assert.ok(!html.includes('left:0px;top:0px'), 'no (0,0) junk copies');
  assert.ok(!html.includes('Master sldNum prompt') && !html.includes('Layout sldNum prompt'),
    'under-layer prompt text never renders');
});
