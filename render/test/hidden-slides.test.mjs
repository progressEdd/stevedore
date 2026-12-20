// (07-01, todo 12) hidden-slide capture regression: a deck carrying hidden
// slides captures with exit 0 BY DEFAULT. Before this fix the plain
// .pp-slide loop screenshotted the hidden slide's display:none box — a 30 s
// visibility timeout, exit 1, partial output — and every deck-gate run had
// to pass --selector '.pp-slide:not([hidden])' by hand (COMPARISON.md step 2).
// Contract: PNG count = slides − hidden, NN.png numbering pairs with the PDF
// witness, one stderr line names the skipped slide numbers, --selector stays
// the escape hatch (explicit selector = no filtering, no notice).
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { convert } from '../../extract/src/index.js';
import { buildDeck } from '../../extract/test/lib/deck.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const SKIP = process.env.STEVEDORE_CHROMIUM_PATH
  ? false
  : 'requires STEVEDORE_CHROMIUM_PATH (nix shell nixpkgs#chromium)';

const slide = (text) => ({ texts: [{ text, x: 952500, y: 365125, cx: 2857500, cy: 457200 }] });

// 3 slides, slide 2 hidden — converter output, not hand-inlined markup.
function hiddenDeck() {
  const { html } = convert(buildDeck({
    masters: [{}],
    slides: [slide('one'), { ...slide('two'), hidden: true }, slide('three')],
  }));
  assert.ok(html.includes('data-hidden="true"'), 'fixture honesty: converter marks the hidden slide');
  return html;
}

function runExporter(htmlPath, extraArgs = []) {
  const out = mkdtempSync(join(tmpdir(), 'stevedore-hidden-out-'));
  const r = spawnSync(process.execPath,
    [join(ROOT, 'render/export-slides.mjs'), htmlPath, '-o', out, ...extraArgs],
    { encoding: 'utf8', timeout: 90000 });
  const pngs = readdirSync(out).filter((f) => f.endsWith('.png')).sort();
  return { r, pngs };
}

test('default capture excludes hidden slides: exit 0, PNG count = slides − hidden, stderr names the skip',
  { skip: SKIP },
  () => {
    const dir = mkdtempSync(join(tmpdir(), 'stevedore-hidden-'));
    const htmlPath = join(dir, 'deck.html');
    writeFileSync(htmlPath, hiddenDeck());
    const { r, pngs } = runExporter(htmlPath);
    assert.equal(r.status, 0, `exit 0 on a hidden-slide deck (got ${r.status}): ${r.stderr}`);
    assert.deepEqual(pngs, ['01.png', '02.png'], 'visible slides only, NN.png numbering');
    assert.match(r.stdout, /exported 2 slides/);
    assert.match(r.stderr, /skipping 1 hidden slide\(s\): 2\b/,
      `stderr names the skipped slide number: ${r.stderr}`);
  });

test('escape hatch: an explicit --selector filters nothing and prints no notice',
  { skip: SKIP },
  () => {
    const dir = mkdtempSync(join(tmpdir(), 'stevedore-hidden-'));
    const htmlPath = join(dir, 'deck.html');
    writeFileSync(htmlPath, hiddenDeck());
    // the hand-written workaround spelled out = identical result, no notice
    const explicit = runExporter(htmlPath, ['--selector', '.pp-slide:not([hidden])']);
    assert.equal(explicit.r.status, 0);
    assert.deepEqual(explicit.pngs, ['01.png', '02.png']);
    assert.doesNotMatch(explicit.r.stderr, /hidden slide/, 'explicit selector: no skip notice');
  });

test('hidden-free decks are unchanged: 3 slides in, 3 PNGs out, no notice',
  { skip: SKIP },
  () => {
    const dir = mkdtempSync(join(tmpdir(), 'stevedore-hidden-'));
    const htmlPath = join(dir, 'deck.html');
    const { html } = convert(buildDeck({
      masters: [{}],
      slides: [slide('one'), slide('two'), slide('three')],
    }));
    writeFileSync(htmlPath, html);
    const { r, pngs } = runExporter(htmlPath);
    assert.equal(r.status, 0);
    assert.deepEqual(pngs, ['01.png', '02.png', '03.png']);
    assert.doesNotMatch(r.stderr, /hidden slide/);
  });