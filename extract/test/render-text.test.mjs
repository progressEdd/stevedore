// Semantic text render tests (adapted from PPTX2HTML, MIT) — bulleted char
// lists as real <ul> with the char in an aria-hidden marL hanging-zone box, auto numbers as
// <ol>, fields resolve to the live slide index, the 18-variant underline map,
// autofit fontScale at emit time, javascript: links never reach href, and
// vertical text maps to writing-mode.

import test from 'node:test';
import assert from 'node:assert/strict';
import { convert } from '../src/index.js';
import { buildDeck } from './lib/deck.mjs';

const render = (spec, opts) => convert(buildDeck(spec), opts);

const BU = '<a:pPr marL="228600" indent="-228600">';

test('char bullets: <ul> + list-style-type:none + the bullet char, hanging indent', () => {
  const { html } = render({
    masters: [{}],
    slides: [{
      rels: [],
      texts: [{ paragraphs: [
        { pPr: `${BU}<a:buChar char="•"/></a:pPr>`, runs: [{ t: 'first' }] },
        { pPr: `${BU}<a:buChar char="•"/></a:pPr>`, runs: [{ t: 'second' }] },
      ] }],
    }],
  });
  assert.ok(html.includes('<ul>'), 'real <ul> container');
  assert.ok(html.includes('list-style-type:none'), 'native markers off for char bullets');
  // the BU fixture sets no buFont/buSz/buClr, so the box is the span's
  // only style; a styled marker (05-04) carries its styles after the box on the
  // same span (pinned by the line-313 test, which stays green)
  assert.ok(html.includes('<span aria-hidden="true" style="display:inline-block;width:24px;margin-left:-24px">•</span>'),
    'the bullet char in the marL hanging-zone box, aria-hidden, no trailing space (08-03)');
  assert.ok(/padding-left:24px/.test(html), 'marL -> 24px block indent');
  assert.ok(/text-indent:0/.test(html) && !/text-indent:\s*-\d/.test(html), 'no negative first-line indent — text starts at marL (08-03)');
  assert.ok(/<li[^>]*>.*first/.test(html.replace(/\n/g, '')), 'items are semantic <li>');
  assert.ok(html.includes('</ul>'), 'list closes');
});

test('pic bullet: the marker img sits in the same marL hanging-zone box as char bullets (RC-02, 08-03)', () => {
  // 1x1 transparent PNG (same bytes as media.test.mjs's PNG_1PX)
  const PNG_1PX = Buffer.from(
    '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c489' +
    '0000000d49444154789c62000100000500010d0a2db40000000049454e44ae426082', 'hex');
  const { html, diagnostics } = render({
    masters: [{}],
    layouts: [{}],   // slideLayout1.xml exists — the refusal rel below points at it
    extraParts: [{ name: 'ppt/media/bu1.png', data: PNG_1PX }],
    slides: [{
      rels: [
        { id: 'rIdBu', target: '../media/bu1.png',
          type: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image' },
        // (04-01) a buBlip rel at a NON-media part: rctx.url() refuses it and
        // the marker falls back to the char bullet — same box, no img
        { id: 'rIdBuBad', target: '../slideLayouts/slideLayout1.xml' },
      ],
      texts: [{ paragraphs: [
        { pPr: '<a:pPr marL="228600" indent="-228600"><a:buSzPts val="1200"/><a:buBlip><a:blip r:embed="rIdBu"/></a:buBlip></a:pPr>',
          runs: [{ t: 'img bullet' }] },
        { pPr: '<a:pPr marL="228600" indent="-228600"><a:buBlip><a:blip r:embed="rIdBuBad"/></a:buBlip></a:pPr>',
          runs: [{ t: 'refused bullet' }] },
      ] }],
    }],
  });
  assert.ok(html.includes('<span aria-hidden="true" style="display:inline-block;width:24px;margin-left:-24px"><img class="pp-bu-img"'),
    'the pic marker is wrapped in the same hanging-zone box');
  assert.ok(html.includes('style="width:16px"'), 'buSzPts 1200 (12pt) -> 16px image width preserved inside the box (96/72 pt->px; the plan\'s 9px figure used 0.75 px/pt)');
  assert.ok(html.includes('<span aria-hidden="true" style="display:inline-block;width:24px;margin-left:-24px">•</span>'),
    '(04-01) the refused part falls back to the char bullet in the same box');
  assert.ok(diagnostics.items.some(d => /refusing to embed non-media part/.test(d.msg)),
    'the refusal fires its loud error diagnostic (04-01, decision 10)');
  assert.ok(/padding-left:24px/.test(html) && /text-indent:0/.test(html), 'li carries marL padding + zero indent');
});

test('auto bullets: <ol> with decimal type attr and native numbering', () => {
  const { html } = render({
    masters: [{}],
    slides: [{
      rels: [],
      texts: [{ paragraphs: [
        { pPr: '<a:pPr marL="228600"><a:buAutoNum type="arabicPeriod"/></a:pPr>', runs: [{ t: 'one' }] },
        { pPr: '<a:pPr marL="228600"><a:buAutoNum type="romanUcPeriod"/></a:pPr>', runs: [{ t: 'two' }] },
      ] }],
    }],
  });
  assert.ok(html.includes('<ol'), 'auto bullets render as <ol');
  assert.ok(html.includes('<ol type="1"'), 'arabicPeriod -> type 1');
  assert.ok(html.includes('<ol type="I"'), 'romanUcPeriod -> type I');
  assert.ok(!html.includes('list-style-type:none;'), 'auto items keep native markers');
});

test('slidenum field on slide 3 of 5 renders the live index 3', () => {
  const slides = [1, 2, 3, 4, 5].map(n => n === 3
    ? { rels: [], texts: [{ paragraphs: [{ runs: [{ t: 'Page ' }, { field: 'slidenum', t: '9' }] }] }] }
    : { rels: [], texts: [{ paragraphs: [{ runs: [{ t: `s${n}` }] }] }] });
  const { html } = render({ masters: [{}], slides });
  assert.ok(html.includes('Page 3'), 'field resolves to slideIndex 3, not the stored "9"');
  assert.ok(!html.includes('Page 9'), 'stored fallback text not used');
});

test('underline wavyHeavy renders wavy + 2px thickness; dbl gets the border-bottom fallback', () => {
  const { html } = render({
    masters: [{}],
    slides: [{
      rels: [],
      texts: [{ paragraphs: [{ runs: [
        { t: 'wavy', u: 'wavyHeavy', sz: 2400 },
        { t: 'dbl', u: 'dbl', sz: 2400 },
      ] }] }],
    }],
  });
  assert.ok(/text-decoration:underline wavy/.test(html), 'wavy underline');
  assert.ok(html.includes('text-decoration-thickness:2px'), 'heavy variant thickness');
  assert.ok(html.includes('border-bottom:3px double currentColor'), 'dbl -> border-bottom fallback');
  assert.ok(html.includes('display:inline-block'), 'inline-block so the border hugs the run');
});

test('autofit fontScale 0.75 scales a 32px run to font-size:24px', () => {
  const { html } = render({
    masters: [{}],
    slides: [{
      rels: [],
      texts: [{
        bodyPr: '<a:normAutofit fontScale="75000"/>',
        paragraphs: [{ runs: [{ t: 'shrunk', sz: 2400 }] }],
      }],
    }],
  });
  assert.ok(html.includes('font-size:24px'), '32px * 0.75 at emit time');
});

test('javascript: hyperlink never reaches href; https does with target=_blank', () => {
  const { html, diagnostics } = render({
    masters: [{}],
    slides: [{
      rels: [
        { id: 'rIdEvil', target: 'javascript:alert(1)', external: true },
        { id: 'rIdGood', target: 'https://example.com/x', external: true },
      ],
      texts: [{ paragraphs: [{ runs: [
        { t: 'evil', linkId: 'rIdEvil', color: '0000FF' },
        { t: 'good', linkId: 'rIdGood', color: '0000FF' },
      ] }] }],
    }],
  });
  assert.ok(!html.includes('javascript:'), 'scheme never emitted');
  assert.equal((html.match(/<a href=/g) ?? []).length, 1, 'exactly one anchor — the whitelisted link');
  assert.ok(html.includes('<a href="https://example.com/x" target="_blank" rel="noopener">'), 'whitelisted link is an anchor');
  assert.ok(diagnostics.items.some(d => d.kind === 'approx' && /scheme not allowed/.test(d.msg)), 'approx diagnostic');
});

test('vertical eaVert maps to writing-mode:vertical-rl; wordArtVert degrades with diagnostic', () => {
  const { html, diagnostics } = render({
    masters: [{}],
    slides: [{
      rels: [],
      texts: [
        { bodyPrAttrs: 'vert="eaVert"', paragraphs: [{ runs: [{ t: 'vtext' }] }] },
        { bodyPrAttrs: 'vert="wordArtVert"', paragraphs: [{ runs: [{ t: 'wa' }] }] },
      ],
    }],
  });
  assert.ok(html.includes('writing-mode:vertical-rl'), 'eaVert -> vertical-rl');
  assert.ok(diagnostics.items.some(d => d.kind === 'approx' && /wordArtVert/.test(d.msg)), 'wordArtVert approximated');
});

test('titles render as <h1>/<h2> via titleLevel; blank paragraphs survive as <p><br></p>', () => {
  const { html } = render({
    masters: [{}],
    layouts: [{ shapes: '' }],
    slides: [{
      rels: [],
      texts: [
        { title: true, paragraphs: [{ runs: [{ t: 'Big Title' }] }] },
        { ph: '<p:ph type="subTitle" idx="1"/>', paragraphs: [{ runs: [{ t: 'Sub' }] }] },
        { paragraphs: [{ pPr: '', runs: [] }, { pPr: '', runs: [{ t: 'after blank' }] }] },
      ],
    }],
  });
  assert.match(html.replace(/\n/g, ''), /<h1[^>]*>Big Title<\/h1>/);
  assert.match(html.replace(/\n/g, ''), /<h2[^>]*>Sub<\/h2>/);
  assert.ok(html.includes('<p style="margin:0"><br></p>'), 'blank line preserved');
});

test('styled run carries every property inline, self-contained (no classes)', () => {
  const { html } = render({
    masters: [{}],
    slides: [{
      rels: [],
      texts: [{ paragraphs: [{ runs: [{
        t: 'full', sz: 1800, b: true, i: true, u: 'sng', cap: 'small',
        baseline: 30000, spc: 300, color: 'FF0000', latin: 'Calibri', strike: 'sngStrike',
      }] }] }],
    }],
  });
  const span = html.slice(html.indexOf('<span'), html.indexOf('</span>'));
  for (const frag of ['font-size:24px', 'font-family:', 'font-weight:700', 'font-style:italic',
    'color:#ff0000', 'text-decoration:underline line-through', 'font-variant:small-caps',
    'letter-spacing:4px', // (02-FX6) 3pt spc -> 4px (pt->px)
    'vertical-align:30%', 'top:-12px'])
    assert.ok(span.includes(frag), `${frag} in span: ${span}`);
});

test('run properties merge through the chain into render: layout bullet, slide run style', () => {
  const { html } = render({
    masters: [{}],
    layouts: [{
      shapes: `<p:sp><p:nvSpPr><p:cNvPr id="2" name="Body"/><p:cNvSpPr/><p:nvPr>` +
        `<p:ph type="body" idx="1"/></p:nvPr></p:nvSpPr><p:txBody><a:bodyPr/><a:lstStyle/>` +
        `<a:p><a:pPr marL="228600" indent="-228600"><a:buChar char="•"/></a:pPr></a:p></p:txBody></p:sp>`,
    }],
    slides: [{
      rels: [],
      texts: [{ ph: '<p:ph type="body" idx="1"/>', paragraphs: [{ runs: [{ t: 'merged', sz: 2400 }] }] }],
    }],
  });
  assert.ok(html.includes('<ul>'), 'layout-level bullet produced a real list');
  assert.ok(html.includes('<span aria-hidden="true" style="display:inline-block;width:24px;margin-left:-24px">•</span>'),
    'layout-level bullet char in the hanging-zone box');
  assert.ok(html.includes('font-size:32px'), 'slide-level run size on the same paragraph');
});

test('quoted font stack survives style-attribute emission — VERIFICATION gap 1 (02-FX1)', () => {
  const { html } = render({
    masters: [{}],
    slides: [{
      rels: [],
      texts: [{ paragraphs: [{ runs: [
        { t: 'title', sz: 4000, b: true, latin: '-apple-system', color: '1F2328' },
      ] }] }],
    }],
  });
  const m = html.match(/<span style="([^"]*)"/);
  assert.ok(m, 'styled span present');
  const style = m[1];
  assert.ok(style.includes("font-family:'-apple-system'"), 'single-quoted stack inside the attribute');
  assert.ok(/font-weight:700/.test(style), 'font-weight survives (emitted after font-family)');
  assert.ok(/font-style:normal/.test(style), 'font-style survives');
  assert.ok(/color:#1f2328/.test(style), 'color survives');
  assert.ok(style.indexOf('font-family:') < style.indexOf('font-weight:700'),
    'declarations after font-family stay inside the same attribute');
});

test('no emitted attribute carries a raw double-quoted family — document sweep (02-FX1)', () => {
  const { html } = render({
    masters: [{}],
    slides: [{
      rels: [],
      texts: [{ paragraphs: [{ runs: [
        { t: 'code', sz: 1100, latin: 'ui-monospace', color: '4B5563' },
        { t: ' plain', sz: 1100, latin: '-apple-system' },
      ] }] }],
    }],
  });
  assert.ok(!/font-family:"/.test(html), 'attribute-breaking signature: font-family:"');
  assert.ok(html.includes("font-family:ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace"), 'monospace keyword emits the real stack'); // (02-FX9)
  assert.ok(html.includes("font-family:'-apple-system'"), 'sans stack single-quoted');
});

test('fractional run sizes survive emission — VERIFICATION addendum #4 gap 6 (02-FX6)', () => {
  const { html } = render({
    masters: [{}],
    slides: [{ rels: [], texts: [{ paragraphs: [{ runs: [
      { t: 'x = 1', sz: 718, latin: 'ui-monospace', color: '4B5563' },
    ] }] }] }],
  });
  assert.ok(html.includes('font-size:9.57px'), 'sz 718 -> 9.57px emitted, not the integer-snapped 10px');
});

test('ui-monospace emits the real resolvable mono stack — VERIFICATION addendum #5 gap 10 (02-FX9)', () => {
  const { html } = render({
    masters: [{}],
    slides: [{ rels: [], texts: [{ paragraphs: [{ runs: [
      { t: 'code', sz: 718, latin: 'ui-monospace', color: '4B5563' },
    ] }] }] }],
  });
  assert.ok(html.includes(
    "font-family:ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace"),
    'the keyword maps to the probe-verified real stack');
  assert.ok(!html.includes("font-family:'ui-monospace',"),
    'the old theme-fallback stack (falls through to proportional sans) is gone');
});

test('mono faces carry a mono fallback chain and monospace generic — (02-FX9)', () => {
  const { html } = render({
    masters: [{}],
    slides: [{ rels: [], texts: [{ paragraphs: [{ runs: [
      { t: 'code', sz: 718, latin: 'Consolas', color: '4B5563' },
    ] }] }] }],
  });
  assert.ok(html.includes("font-family:'Consolas', 'Liberation Mono', 'Courier New', monospace"),
    'Consolas falls back to real mono faces, not the theme sans');
  assert.ok(!html.includes("font-family:'Consolas', Calibri"),
    'no proportional fallback inside a mono stack');
});

// ---- (05-04) bodyPr chain merge + xfrm rot ----------------------------------

const bodyPhSp = (id, name, phXml, bodyAttrs, text) =>
  `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${name}"/><p:cNvSpPr txBox="1"/><p:nvPr>${phXml}</p:nvPr></p:nvSpPr>` +
  `<p:spPr><a:xfrm><a:off x="190500" y="190500"/><a:ext cx="2857500" cy="1905000"/></a:xfrm>` +
  `<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>` +
  `<p:txBody><a:bodyPr ${bodyAttrs}/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" dirty="0"/><a:t>${text}</a:t></a:r></a:p></p:txBody></p:sp>`;

test('a layout ph bodyPr inset reaches the slide ph that omits it (lIns="0")', () => {
  const { html } = render({
    masters: [{}],
    layouts: [{ shapes: bodyPhSp(2, 'Footer 12', '<p:ph type="ftr" idx="12"/>', 'lIns="0"', 'Layout prompt') }],
    slides: [{ shapes: bodyPhSp(3, 'Footer 12', '<p:ph type="ftr" idx="12"/>', '', 'Edge text') }],
  });
  assert.match(html, /padding:\d+px \d+px \d+px 0px/, 'left inset inherited: text starts at the box edge');
  assert.ok(!html.includes('Layout prompt'), 'the layout ph node itself never renders');
});

test('a layout ph bodyPr vert="vert" reaches the slide ph that omits it', () => {
  const { html } = render({
    masters: [{}],
    layouts: [{ shapes: bodyPhSp(2, 'Body 1', '<p:ph type="body" idx="1"/>', 'vert="vert"', 'Layout prompt') }],
    slides: [{ shapes: bodyPhSp(3, 'Body 1', '<p:ph type="body" idx="1"/>', '', 'Runs the axis') }],
  });
  assert.ok(html.includes('writing-mode:vertical-rl'), 'inherited vert maps to writing-mode');
});

test("the shape's own bodyPr attribute beats the layout ph's (vert=horz overrides)", () => {
  const { html } = render({
    masters: [{}],
    layouts: [{ shapes: bodyPhSp(2, 'Body 1', '<p:ph type="body" idx="1"/>', 'vert="vert"', 'p') }],
    slides: [{ shapes: bodyPhSp(3, 'Body 1', '<p:ph type="body" idx="1"/>', 'vert="horz"', 'q') }],
  });
  assert.ok(!html.includes('writing-mode'), 'own horz wins over the inherited vert');
});

test('xfrm rot renders as transform:rotate on the element box (SC3)', () => {
  const { html } = render({
    masters: [{}],
    slides: [{ texts: [{ text: 'axis', rot: 16200000 }] }],
  });
  assert.ok(html.includes('transform:rotate(270deg);transform-origin:center'), '270° = 16200000 60000ths, center origin');
});

// ---- (05-04) line-height + bullet markers + upright stacking ----------------

test('spcPct 100% maps to the font natural line height (~1.2), not 1.0', () => {
  const { html } = render({
    masters: [{}],
    slides: [{
      texts: [{ paragraphs: [{ pPr: '<a:pPr><a:lnSpc><a:spcPct val="100000"/></a:lnSpc></a:pPr>', runs: [{ t: 'tight' }] }] }],
    }],
  });
  assert.ok(/line-height:1\.2/.test(html), '100% -> 1.2 (natural), was 1.0');
});

test('bullet marker carries buFont/buClr/buSzPct (font, color, size on the marker span)', () => {
  const { html } = render({
    masters: [{}],
    slides: [{
      texts: [{
        paragraphs: [{
          pPr: '<a:pPr marL="228600" indent="-228600">' +
            '<a:buFont typeface="Arial"/><a:buSzPct val="90000"/>' +
            '<a:buClr><a:srgbClr val="FFC000"/></a:buClr><a:buChar char="»"/></a:pPr>',
          runs: [{ t: 'item' }],
        }],
      }],
    }],
  });
  assert.ok(html.includes("font-family:'Arial'"), 'buFont typeface on the marker span');
  assert.ok(/font-size:90%/.test(html), 'buSzPct 90% on the marker');
  assert.ok(/color:#ffc000/.test(html), 'buClr color on the marker');
  assert.ok(html.includes('aria-hidden="true" style='), 'the styled marker is still aria-hidden');
});

test('wordArtVert now stacks upright (writing-mode + text-orientation) with an approx diagnostic', () => {
  const { html, diagnostics } = render({
    masters: [{}],
    slides: [{ texts: [{ bodyPrAttrs: 'vert="wordArtVert"', paragraphs: [{ runs: [{ t: 'wa' }] }] }] }],
  });
  assert.ok(html.includes('text-orientation:upright'), 'upright stacked glyphs');
  assert.ok(html.includes('writing-mode:vertical-rl'), 'vertical writing mode');
  assert.ok(diagnostics.items.some(d => d.kind === 'approx' && /wordArtVert/.test(d.msg)), 'still honestly approximated');
});

// ---- (06-03) text-placement classes ----------------------------------------

// (06-03) anchored text: the .pp-text container gets a definite height
// (justify-content becomes real), paragraphs declare their largest run's
// font-size (strut normalization), and anchored boxes carry the
// half-leading nudge.
test('anchored ctr box: height:100%, paragraph font-size, half-leading nudge', () => {
  const { html } = render({
    masters: [{}],
    slides: [{
      texts: [{
        // (deviation: sz 2400 — the converter reads a:sz in hundredths-pt, so
        // 32px runs carry sz="2400"; the plan's 3200 emits 42.67px)
        text: 'Centered title', sz: 2400, x: 952500, y: 952500, cx: 3810000, cy: 781050,
        bodyPrAttrs: 'anchor="ctr"',
        paragraphs: [{ pPr: '<a:pPr><a:lnSpc><a:spcPct val="100000"/></a:lnSpc></a:pPr>', runs: [{ t: 'Centered title', sz: 2400 }] }],
      }],
    }],
  });
  assert.ok(/class="pp-text" style="[^"]*height:100%/.test(html), 'definite height — the anchor distributes');
  assert.ok(/<p style="margin:0;font-size:32px;/.test(html), 'paragraph font-size = the run size (strut)');
  // lh = 1.2×32 = 38.4; half = (38.4 − 1.0×32)/2 = 3.2 → up 3.2px
  assert.ok(/class="pp-text" style="[^"]*position:relative;top:-3\.2px/.test(html), 'half-leading nudge (ctr lifts)');
  assert.ok(html.includes('line-height:1.2'), 'unitless line-height from spcPct');
});

test('tight box: capped line-height + overflow clamp', () => {
  const { html } = render({
    masters: [{}],
    slides: [{
      texts: [{
        // (deviation: sz 1200 — 16px runs carry sz="1200"; the plan's 1600 emits 21.33px)
        text: 'Bold title', sz: 1200, b: true, x: 952500, y: 2857500, cx: 3810000, cy: 180975,
        bodyPrAttrs: 'wrap="none"',
        paragraphs: [{ pPr: '<a:pPr><a:lnSpc><a:spcPct val="100000"/></a:lnSpc></a:pPr>', runs: [{ t: 'Bold title', sz: 1200, b: true }] }],
      }],
    }],
  });
  // 19px box < 1.35×16 = 21.6 → tight; 1.2×16 = 19.2 > 19 → cap at 19
  assert.ok(/class="pp-text" style="[^"]*overflow:hidden/.test(html), 'the clamp');
  assert.ok(html.includes('line-height:19px'), 'line-height capped to the authored box height');
});

test('run-less paragraphs keep the bare margin style (blank lines byte-stable)', () => {
  // (deviation: runs:[] — buildDeck turns text:'' into ONE empty-text run;
  // the run-less <br> path needs an explicit empty runs array, as in the
  // pre-existing blank-line fixture)
  const { html } = render({ masters: [{}], slides: [{ texts: [{ paragraphs: [{ pPr: '', runs: [] }] }] }] });
  assert.ok(html.includes('<p style="margin:0"><br></p>'), 'no font-size on run-less paragraphs');
});

// (06-03) the ul reset: the li's own hanging-indent mechanics (marL block
// indent + the marL-wide hanging-zone box on the marker) place the marker at
// the box edge; the browser's default ul padding must never shift it.
test('deck stylesheet resets ul/ol margins and padding', () => {
  const { html } = render({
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
  assert.ok(html.includes('.pp-text ul, .pp-text ol { margin: 0; padding: 0; }'), 'the reset rule in BASE_CSS');
  assert.ok(html.includes('<ul>'), 'the list still renders semantically');
  // the li keeps marL as the block indent; the hang box (not a negative
  // first-line indent) places the marker (08-03)
  assert.ok(/<li style="list-style-type:none;padding-left:26px;text-indent:0/.test(html),
    'the li keeps its authored marL indent — text starts at marL (08-03)');
});
