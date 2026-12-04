// ink.mjs — dark-pixel ("ink") fraction of a rect inside a decoded PNG.
// pngjs comes from the vendored PPTX2HTML toolchain (decision 13), loaded
// lazily so suites without scripts/setup-roundtrip.sh never import it.
// diffFraction/rowSpan: background-diff counters for bright-paint and glyph-row gates (06).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const VENDOR_PKG = resolve(fileURLToPath(new URL('../../../vendor/PPTX2HTML/package.json', import.meta.url)));

export function loadPng(path) {
  const { PNG } = createRequire(VENDOR_PKG)('pngjs');
  return PNG.sync.read(readFileSync(path));
}

// png: decoded {width, height, data(RGBA)}; rect: {x, y, w, h} in px;
// threshold: rec.701 luma below which a pixel counts as ink.
export function inkFraction(png, rect, threshold = 160) {
  const x0 = Math.max(0, Math.floor(rect.x)), y0 = Math.max(0, Math.floor(rect.y));
  const x1 = Math.min(png.width, Math.ceil(rect.x + rect.w));
  const y1 = Math.min(png.height, Math.ceil(rect.y + rect.h));
  let ink = 0, total = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = (png.width * y + x) * 4;
    const luma = 0.2126 * png.data[i] + 0.7152 * png.data[i + 1] + 0.0722 * png.data[i + 2];
    if (luma < threshold) ink++;
    total++;
  }
  return { ink, total, fraction: total ? ink / total : 0 };
}

// diffFraction(png, rect, bg, tol) — fraction of rect pixels differing from
// the background color beyond tol per channel (slide_diff.py's
// tolerance-16/255 semantics). inkFraction's luma<160 is blind to bright
// fills (the deck's first gradient stop #ffe600 has luma ≈ 212) —
// bright-paint gates must count background diffs, not dark ink.
// bg = [r, g, b]; the converter's default .pp-slide background is #fff.
export function diffFraction(png, rect, bg = [255, 255, 255], tol = 16) {
  const x0 = Math.max(0, Math.floor(rect.x)), y0 = Math.max(0, Math.floor(rect.y));
  const x1 = Math.min(png.width, Math.ceil(rect.x + rect.w));
  const y1 = Math.min(png.height, Math.ceil(rect.y + rect.h));
  let diff = 0, total = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = (png.width * y + x) * 4;
    if (Math.abs(png.data[i] - bg[0]) > tol ||
        Math.abs(png.data[i + 1] - bg[1]) > tol ||
        Math.abs(png.data[i + 2] - bg[2]) > tol) diff++;
    total++;
  }
  return { diff, total, fraction: total ? diff / total : 0 };
}

// rowSpan(png, rect, bg, tol) — first/last y (absolute px) containing a
// pixel that differs from bg beyond tol; { first: null, last: null } when
// the rect is clean. The glyph-row scanner for the text-placement gates
// (06-03): PowerPoint-vs-CSS row placement asserts read these.
export function rowSpan(png, rect, bg = [255, 255, 255], tol = 16) {
  const x0 = Math.max(0, Math.floor(rect.x)), y0 = Math.max(0, Math.floor(rect.y));
  const x1 = Math.min(png.width, Math.ceil(rect.x + rect.w));
  const y1 = Math.min(png.height, Math.ceil(rect.y + rect.h));
  let first = null, last = null;
  for (let y = y0; y < y1; y++) {
    let hit = false;
    for (let x = x0; x < x1 && !hit; x++) {
      const i = (png.width * y + x) * 4;
      if (Math.abs(png.data[i] - bg[0]) > tol ||
          Math.abs(png.data[i + 1] - bg[1]) > tol ||
          Math.abs(png.data[i + 2] - bg[2]) > tol) hit = true;
    }
    if (hit) { if (first === null) first = y; last = y; }
  }
  return { first, last };
}

// CLI: node scripts/test/lib/ink.mjs <file.png> <x> <y> <w> <h> [threshold] — prints the fraction.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [file, x, y, w, h, t] = process.argv.slice(2);
  const { fraction } = inkFraction(loadPng(file), { x: +x, y: +y, w: +w, h: +h }, t ? +t : 160);
  process.stdout.write(fraction.toFixed(5) + '\n');
}
