// paint-gate.mjs — the phase-06 paint-gate harness (CONTEXT decision 4).
// Converter-generated fixture HTML (convert(buildDeck(spec)) — never
// hand-inlined markup: hand-inlined markup only tests chromium, a
// constant), captured through the production exporter, decoded with the
// vendored pngjs. Skipped without STEVEDORE_CHROMIUM_PATH — the ship
// runbook (06-06) runs the suite under nix shell nixpkgs#chromium and
// checks the SKIP COUNT, not just the pass count.
import { mkdtempSync, writeFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { convert } from '../../../extract/src/index.js';
import { buildDeck } from '../../../extract/test/lib/deck.mjs';
import { loadPng } from '../../../scripts/test/lib/ink.mjs';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));

// captureDeck(spec) -> { png, pngs, dir, html }: builds the deck in-process,
// converts it, writes the converter's HTML to a tmpdir, spawns the exporter,
// and decodes the per-slide PNGs. `png` is slide 1's PNG.
export function captureDeck(spec) {
  const dir = mkdtempSync(join(tmpdir(), 'stevedore-paint-gate-'));
  const htmlPath = join(dir, 'fixture.html');
  const out = join(dir, 'out');
  const { html } = convert(buildDeck(spec));
  writeFileSync(htmlPath, html);
  const r = spawnSync(process.execPath,
    [join(ROOT, 'render/export-slides.mjs'), htmlPath, '-o', out],
    { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`exporter failed: ${r.stderr}`);
  const pngs = readdirSync(out).filter(f => f.endsWith('.png')).sort()
    .map(f => loadPng(join(out, f)));
  if (!pngs.length) throw new Error('exporter produced no PNGs');
  return { png: pngs[0], pngs, dir, html };
}

// the suite-wide skip rule (export-ink.test.mjs's 02-FX4 pattern)
export const SKIP = process.env.STEVEDORE_CHROMIUM_PATH
  ? false
  : 'requires STEVEDORE_CHROMIUM_PATH (nix shell nixpkgs#chromium)';
