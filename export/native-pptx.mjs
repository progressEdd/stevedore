#!/usr/bin/env node
// export/native-pptx.mjs — engine B: HTML deck → editable .pptx via the
// vendored marp-to-editable-pptx native pipeline (phase 04, decision 7).
// Deck shape auto-detects in the walker: Marp section decks (near-native)
// and stevedore .pp-slide decks (adapter, decision 8). dom-to-pptx stays
// the DEFAULT engine (export/html-to-pptx.sh, byte-stable) — this is the
// opt-in editable-elements engine.
// Requires: the vendor bundle (scripts/setup-roundtrip.sh step 3) and
// STEVEDORE_CHROMIUM_PATH (nixpkgs chromium — the wrapper sets it; or
// --browser).
// Hidden slides (decision 12): .pp-slide[hidden] slides are detected by
// pre-scanning the HTML for data-hidden="true" (the converter's stable
// marker). Interactive runs PROMPT (exclude/hidden/visible, default
// exclude); non-interactive runs default to exclude with a stderr note;
// --hidden-slides always overrides. MARP_PPTX_DEBUG=1 dumps the extracted
// SlideData JSON next to the output (upstream's debug hook).

import { readFileSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import readline from 'node:readline/promises';

const USAGE = `Usage: node export/native-pptx.mjs <input.html> -o <output.pptx> [options]

Options:
  -o, --output <path>          Output .pptx file (required)
      --title <text>           Presentation title metadata (default: input basename)
      --width <in>             Slide width in inches (default: 13.333)
      --height <in>            Slide height in inches (default: 7.5)
      --hidden-slides <mode>   exclude (default) | hidden | visible
      --browser <path>         Chromium executable (default: $STEVEDORE_CHROMIUM_PATH)
  -h, --help                   Show this help
`;

function fail(msg, code = 2) {
  process.stderr.write(`native-pptx: ${msg}\n`);
  process.exit(code);
}

function parseArgs(argv) {
  const a = { input: null, output: null, title: null, width: 13.333, height: 7.5, hiddenSlides: null, browser: null, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') a.help = true;
    else if (arg === '-o' || arg === '--output') { if (++i >= argv.length) fail(`option ${arg} requires a value\n\n${USAGE}`); a.output = argv[i]; }
    else if (arg === '--title') { if (++i >= argv.length) fail(`option ${arg} requires a value\n\n${USAGE}`); a.title = argv[i]; }
    else if (arg === '--width') { if (++i >= argv.length) fail(`option ${arg} requires a value\n\n${USAGE}`); a.width = Number(argv[i]); }
    else if (arg === '--height') { if (++i >= argv.length) fail(`option ${arg} requires a value\n\n${USAGE}`); a.height = Number(argv[i]); }
    else if (arg === '--hidden-slides') { if (++i >= argv.length) fail(`option ${arg} requires a value\n\n${USAGE}`); a.hiddenSlides = argv[i]; }
    else if (arg === '--browser') { if (++i >= argv.length) fail(`option ${arg} requires a value\n\n${USAGE}`); a.browser = argv[i]; }
    else if (arg.startsWith('-')) fail(`unknown option ${arg}\n\n${USAGE}`);
    else if (a.input === null) a.input = arg;
    else fail(`unexpected argument ${arg}`);
  }
  return a;
}

const args = parseArgs(process.argv.slice(2));
if (args.help) { process.stdout.write(USAGE); process.exit(0); }
if (args.input === null) fail(`missing <input.html>\n\n${USAGE}`);
if (args.output === null) fail(`missing -o <output.pptx>\n\n${USAGE}`);
if (!(args.width > 0)) fail(`--width must be positive (got ${args.width})`);
if (!(args.height > 0)) fail(`--height must be positive (got ${args.height})`);
if (args.hiddenSlides && !['exclude', 'hidden', 'visible'].includes(args.hiddenSlides))
  fail(`--hidden-slides must be exclude|hidden|visible (got ${args.hiddenSlides})`);

const here = fileURLToPath(new URL('.', import.meta.url));
const BUNDLE = resolve(here, '../vendor/marp-to-editable-pptx/lib/native-pptx.cjs');
const browserPath = args.browser ?? process.env.STEVEDORE_CHROMIUM_PATH;
if (!browserPath) fail('STEVEDORE_CHROMIUM_PATH is not set — run under nix shell nixpkgs#chromium or pass --browser');

// hidden-slide pre-scan (data-hidden="true" is the converter's stable marker;
// a text node quoting the attribute can over-count — the prompt defaults to
// exclude, so a spurious prompt is harmless)
const html = readFileSync(args.input, 'utf8');
const hiddenCount = (html.match(/data-hidden="true"/g) ?? []).length;
let policy = args.hiddenSlides;
if (!policy && hiddenCount > 0) {
  if (process.stdin.isTTY) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const answer = (await rl.question(
      `native-pptx: ${hiddenCount} hidden slide(s) detected — export how? [e]xclude (default) / [h]idden / [v]isible: `)).trim().toLowerCase();
    rl.close();
    policy = answer.startsWith('h') ? 'hidden' : answer.startsWith('v') ? 'visible' : 'exclude';
  } else {
    policy = 'exclude';
    process.stderr.write(`native-pptx: ${hiddenCount} hidden slide(s) — non-interactive default: exclude (pass --hidden-slides to override)\n`);
  }
}
policy ??= 'exclude';

let bundle;
try { bundle = await import(pathToFileURL(BUNDLE).href); }
catch { fail(`engine bundle not found at ${BUNDLE} — run scripts/setup-roundtrip.sh first`, 1); }
const { generateNativePptx } = bundle;

const title = args.title ?? basename(args.input).replace(/\.[^.]*$/, '');
const buffer = await generateNativePptx({
  htmlPath: resolve(args.input),
  browserPath,
  width: Math.round(args.width * 96),   // 13.333in → 1280px
  height: Math.round(args.height * 96), // 7.5in → 720px
  hiddenSlides: policy,
  onProgress: (m) => process.stderr.write(`native-pptx: ${m}\n`),
  debugJsonPath: process.env.MARP_PPTX_DEBUG ? args.output.replace(/\.pptx$/i, '.json') : undefined,
});
writeFileSync(args.output, buffer);
process.stderr.write(`native-pptx: wrote ${args.output} (${(buffer.length / 1024).toFixed(0)} KB; hidden slides: ${policy})\n`);
