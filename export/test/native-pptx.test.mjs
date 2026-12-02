// Engine B end-to-end on a stevedore .pp-slide deck (phase 04, decisions
// 8+12): pptx → extract (.pp-slide HTML) → engine B → pptx, audited with
// the zero-dep zip reader. Exercises the walker's .pp-slide branch, the
// hidden-slide policies (exclude default / hidden flag / visible), notes
// round-trip through .pp-notes, and proves deck chrome (the 04-02 notes
// toggle) never leaks into the exported slides. Browser-gated.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDeck } from '../../extract/test/lib/deck.mjs';
import { convert } from '../../extract/src/index.js';
import { ZipReader } from '../../extract/src/util/zip.js';
import { parseXml } from '../../extract/src/util/xml.js';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const BUNDLE = join(ROOT, 'vendor/marp-to-editable-pptx/lib/native-pptx.cjs');
const canRun = !!process.env.STEVEDORE_CHROMIUM_PATH && existsSync(BUNDLE);
const skip = canRun ? false : 'needs STEVEDORE_CHROMIUM_PATH + engine B bundle (scripts/setup-roundtrip.sh)';

// 1x1 transparent PNG
const PNG_1PX = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c489' +
  '0000000d49444154789c62000100000500010d0a2db40000000049454e44ae426082', 'hex');

// 3 slides: one with text+picture+notes, one plain, one hidden with notes
const deck = buildDeck({
  masters: [{}],
  ctDefaults: [{ ext: 'png', mime: 'image/png' }],
  extraParts: [{ name: 'ppt/media/pic1.png', data: PNG_1PX }],
  slides: [
    { texts: [{ text: 'Alpha slide', title: true }], pictures: [{ rel: 'rIdP1' }],
      rels: [{ id: 'rIdP1', target: '../media/pic1.png' }], notes: 'note one' },
    { texts: [{ text: 'Beta slide' }] },
    { texts: [{ text: 'Hidden slide' }], hidden: true, notes: 'note three' },
  ],
});

const slideTexts = (zip, name) => {
  let out = '';
  const walk = (node) => {
    if (node.name === 'a:t') out += node.textOf();
    for (const c of node.children) walk(c);
  };
  walk(parseXml(Buffer.from(zip.read(name)).toString('utf8')));
  return out;
};

const run = (dir, html, extraArgs = []) => {
  const out = join(dir, 'out.pptx');
  const r = spawnSync(process.execPath, [join(ROOT, 'export/native-pptx.mjs'), html, '-o', out, ...extraArgs],
    { encoding: 'utf8', timeout: 180000, env: process.env });
  return { r, out, zip: () => new ZipReader(new Uint8Array(readFileSync(out))) };
};

test('the extract fixture is a .pp-slide deck with 3 slides, 1 hidden, 2 notes, toggle present', () => {
  const { html } = convert(deck);
  assert.equal((html.match(/class="pp-slide/g) ?? []).length, 3);
  assert.equal((html.match(/data-hidden="true"/g) ?? []).length, 1);
  assert.equal((html.match(/<aside class="pp-notes"/g) ?? []).length, 2);
  assert.ok(html.includes('pp-notes-toggle'), 'notes exist -> toggle emitted (04-02)');
});

test('engine B exports a .pp-slide deck as editable slides (default: hidden excluded)', { skip }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'engine-b-'));
  const src = join(dir, 'deck.html');
  writeFileSync(src, convert(deck).html);
  const { r, out, zip } = run(dir, src);
  assert.equal(r.status, 0, `CLI failed:\n${r.stderr}`);
  const z = zip();
  const slides = z.names().filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n));
  assert.equal(slides.length, 2, 'default policy excludes the hidden slide');
  const texts = slides.map(n => slideTexts(z, n)).join('');
  assert.match(texts, /Alpha slide/);
  assert.match(texts, /Beta slide/);
  assert.ok(!texts.includes('Hidden slide'), 'excluded slide text absent');
  // (04-04 deviation) pptxgenjs emits a notesSlide part for EVERY slide
  // (upstream's per-slide makeXmlNotesSlide loop — note-less slides get an
  // empty body + slide-number placeholder, which our extract reads back as
  // no notes). The plan's raw part count assumed notes-only emission; count
  // note-carrying parts instead — the round-trip semantics it names.
  const noteTexts = z.names().filter(n => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(n)).map(n => slideTexts(z, n));
  assert.equal(noteTexts.filter(t => /note (one|three)/.test(t)).length, 1,
    "only the visible slide's note (note one) round-trips under exclude");
  assert.match(noteTexts.find(t => /note (one|three)/.test(t)) ?? '', /note one/);
  assert.ok(!texts.includes('✎'), 'deck chrome (notes toggle) never leaks into slides');
});

test("policy 'hidden': 3 slides, the hidden one flagged show=\"0\", both notes round-trip", { skip }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'engine-b-'));
  const src = join(dir, 'deck.html');
  writeFileSync(src, convert(deck).html);
  const { r, out, zip } = run(dir, src, ['--hidden-slides', 'hidden']);
  assert.equal(r.status, 0, `CLI failed:\n${r.stderr}`);
  const z = zip();
  const slides = z.names().filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n));
  assert.equal(slides.length, 3);
  const hiddenFlags = slides.filter(n => parseXml(Buffer.from(z.read(n)).toString('utf8')).attr('show') === '0');
  assert.equal(hiddenFlags.length, 1, 'exactly one slide emitted hidden (p:sld show="0")');
  // (04-04 deviation, same as above) pptxgenjs emits one notesSlide part per
  // slide — count note-carrying parts, both notes must round-trip
  const noteTexts = z.names().filter(n => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(n)).map(n => slideTexts(z, n));
  assert.equal(noteTexts.filter(t => /note (one|three)/.test(t)).length, 2,
    'both notes round-trip (hidden slides carry their notes)');
  assert.ok(noteTexts.some(t => t.includes('note three')), 'the hidden slide\'s note round-trips');
  assert.ok(slideTexts(z, hiddenFlags[0]).includes('Hidden slide'), 'the hidden slide content is present');
});

test("policy 'visible': 3 slides, none flagged hidden", { skip }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'engine-b-'));
  const src = join(dir, 'deck.html');
  writeFileSync(src, convert(deck).html);
  const { r, out, zip } = run(dir, src, ['--hidden-slides', 'visible']);
  assert.equal(r.status, 0, `CLI failed:\n${r.stderr}`);
  const z = zip();
  const slides = z.names().filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n));
  assert.equal(slides.length, 3);
  assert.ok(slides.every(n => parseXml(Buffer.from(z.read(n)).toString('utf8')).attr('show') !== '0'));
});
