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
