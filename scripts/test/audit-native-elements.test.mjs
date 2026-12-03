// audit-native-elements tests (phase 04, SC3): the auditor reads real pptx
// bytes via the extract fixture builder (buildDeck emits genuine parts) and
// gates on native text vs flat-image decks.

import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildDeck } from '../../extract/test/lib/deck.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const AUDIT = join(ROOT, 'scripts/audit-native-elements.mjs');

// flat deck: every slide is one picture, no text shapes
const flatDeck = buildDeck({
  masters: [{}],
  ctDefaults: [{ ext: 'png', mime: 'image/png' }],
  extraParts: [{ name: 'ppt/media/pic1.png', data: Buffer.from(
    '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c489' +
    '0000000d49444154789c62000100000500010d0a2db40000000049454e44ae426082', 'hex') }],
  slides: [
    { rels: [{ id: 'rIdP1', target: '../media/pic1.png' }], pictures: [{ rel: 'rIdP1' }] },
    { rels: [{ id: 'rIdP1', target: '../media/pic1.png' }], pictures: [{ rel: 'rIdP1' }] },
  ],
});

const textDeck = buildDeck({
  masters: [{}],
  slides: [
    { texts: [{ text: 'Alpha', title: true }] },
    { texts: [{ text: 'Beta' }] },
  ],
});

const dir = () => mkdtempSync(join(tmpdir(), 'audit-native-'));

test('an editable deck passes: native text shapes counted per slide', () => {
  const d = dir();
  const pptx = join(d, 'text.pptx');
  writeFileSync(pptx, textDeck);
  const r = spawnSync(process.execPath, [AUDIT, pptx], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /NATIVE-ELEMENTS-OK/);
  assert.match(r.stdout, /2 slides, 2 with native text/);
  assert.match(r.stdout, /slide 1: text=1/);
});

test('a flat-image deck FAILS the gate (exit 1, named reason)', () => {
  const d = dir();
  const pptx = join(d, 'flat.pptx');
  writeFileSync(pptx, flatDeck);
  const r = spawnSync(process.execPath, [AUDIT, pptx], { encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /FLAT-IMAGE DECK/);
});

test('--json emits the machine-readable report', () => {
  const d = dir();
  const pptx = join(d, 'text.pptx');
  writeFileSync(pptx, textDeck);
  const out = execFileSync(process.execPath, [AUDIT, pptx, '--json'], { encoding: 'utf8' });
  const j = JSON.parse(out);
  assert.equal(j.slides, 2);
  assert.equal(j.totalTextShapes, 2);
  assert.equal(j.flatImageDeck, false);
});
