// (07-03, todo 14, FR-04) off-slide export fixture: every <a:off>/<a:ext>
// pair the vendored dom-to-pptx export leg writes must stay within the slide
// bounds (12192000 × 6858000 EMU), the clip warning must name the clipped
// slides on stderr, and in-frame shapes must pass through untouched.
//
// FIXTURE-HONESTY EXCEPTION (07-03): this fixture is HAND-AUTHORED by design.
// The stevedore converter's geometry pass keeps everything in-frame, so it
// never emits off-slide boxes — the vendored exporter's contract with
// ARBITRARY HTML is the only honest witness for the clip chokepoint. The
// canonical land-e pair (00-supporting-files/data/land-e-tests, slide 9:
// TextBoxes y134-935 on a 720px slide, 12.41% flagged ink pre-fix) remains
// the live evidence; see 07-03-SUMMARY.md.
//
// Skipped unless STEVEDORE_CHROMIUM_PATH is set — run under:
//     nix shell nixpkgs#chromium --command env \
//       STEVEDORE_CHROMIUM_PATH=$(command -v chromium) \
//       node --test render/test/offslide-export.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const VENDOR_ROOT = join(ROOT, 'vendor/dom-to-pptx');
const SKIP = process.env.STEVEDORE_CHROMIUM_PATH
  ? false
  : 'requires STEVEDORE_CHROMIUM_PATH (nix shell nixpkgs#chromium)';

// 13.333in × 7.5in slide = 1280 × 720 px at the exporter's 96 px/in.
const SLIDE_W_EMU = 12192000;
const SLIDE_H_EMU = 6858000;
const EMU_PER_PX = SLIDE_W_EMU / 1280; // 9525

function writeFixture(html) {
  const dir = mkdtempSync(join(tmpdir(), 'stevedore-offslide-'));
  const path = join(dir, 'fixture.html');
  writeFileSync(path, html);
  return path;
}

// Land-e slide-9 class reproduced minimally: a 597×595 panel at (40,60)
// whose 60-line <pre> overflows the panel bottom (655px), plus one
// fully-off-slide div (left:1400px, beyond the 1280px slide) and one
// partially-off-slide div straddling the right AND bottom edges
// (1200,650 200×150). The pre's line boxes are sized so its overflow ends
// inside the slide (≤720px) — the deterministic clip counts (dropped 1,
// clamped 1) come from the two probe divs, the panel class from the pre.
const OFFSLIDE_FIXTURE = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
  body { margin: 0; }
  section.slide { width: 1280px; height: 720px; position: relative; background: #fff; }
</style></head>
<body>
<section class="slide">
  <div style="position:absolute; left:40px; top:60px; width:597px; height:595px; background:#f8f8f8; border:1px solid #ccc; overflow:hidden;">
    <pre style="margin:0; font:9px/1.15 monospace;">${Array.from({ length: 60 }, (_, i) => `line ${String(i).padStart(2, '0')} — const value${i} = compute(${i});`).join('\n')}</pre>
  </div>
  <div style="position:absolute; left:1400px; top:100px; width:120px; height:90px; background:#f00;"></div>
  <div style="position:absolute; left:1200px; top:650px; width:200px; height:150px; background:#00f;"></div>
</section>
</body></html>`;

// (07-FX1, VERIFICATION gap 1) the land-e slide-9 class, minimal: a panel
// (absolute 100,100 400×300, overflow:hidden, border-box) holding 20 line
// divs — 400px of content in a 300px clip box. Lines 16–20 live below the
// panel bottom (y400 abs) but INSIDE the slide: the slide-bounds clip (07-03)
// passes them; the ancestor clip must drop/clamp them at the panel rect.
// Hand-authored per the fixture-honesty header above.
const ANCESTOR_CLIP_FIXTURE = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
  body { margin: 0; }
  section.slide { width: 1280px; height: 720px; position: relative; background: #fff; }
</style></head>
<body>
<section class="slide">
  <div style="position:absolute; left:100px; top:100px; width:400px; height:300px; box-sizing:border-box; overflow:hidden; background:#f7f8f9; border:1px solid #999999;">
${Array.from({ length: 20 }, (_, i) => `    <div style="height:20px; font-size:14px; line-height:20px">line ${String(i + 1).padStart(2, '0')}</div>`).join('\n')}
  </div>
</section>
</body></html>`;

// (07-FX2, VERIFICATION gap 2) the land-e slide-17 class, minimal: a gradient
// overlay (CSS gradients export as SVG image items via generateGradientSVG)
// authored to bleed past the right AND bottom edges — (1000,600 400×250) px
// against the 1280×720 slide, visible (1000,600 280×120) px. The clamp must
// CROP it (a:srcRect, content in the authored coordinate space), not resize
// it. Hand-authored per the fixture-honesty header above.
const GRADIENT_BLEED_FIXTURE = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
  body { margin: 0; }
  section.slide { width: 1280px; height: 720px; position: relative; background: #fff; }
</style></head>
<body>
<section class="slide">
  <div style="position:absolute; left:1000px; top:600px; width:400px; height:250px; background:linear-gradient(90deg, #ff0000, #0000ff)"></div>
</section>
</body></html>`;

// (07-FX2) the same gradient shape fully in-frame — the control: no crop,
// no warning, authored geometry untouched.
const GRADIENT_INFRAME_FIXTURE = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
  body { margin: 0; }
  section.slide { width: 1280px; height: 720px; position: relative; background: #fff; }
</style></head>
<body>
<section class="slide">
  <div style="position:absolute; left:100px; top:100px; width:400px; height:250px; background:linear-gradient(90deg, #ff0000, #0000ff)"></div>
</section>
</body></html>`;

const INSIDE_FIXTURE = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
  body { margin: 0; }
  section.slide { width: 1280px; height: 720px; position: relative; background: #fff; }
</style></head>
<body>
<section class="slide">
  <div style="position:absolute; left:100px; top:100px; width:300px; height:200px; background:#f00;"></div>
</section>
</body></html>`;

// (07-FX3, VERIFICATION gap 1) uniform-border stroke alignment, minimal:
// one bordered panel. CSS draws the border INSIDE the border-box; a PPTX
// stroke renders CENTERED on the shape outline — so the exporter insets the
// uniform-border shape rect by half the stroke width and the stroke covers
// exactly the CSS border area. 4px border → a 2px inset: the pre-fix
// geometry (un-inset border-box) differs by 2% — distinguishable at the
// 0.5% assert tolerance (a 1px border would sit at the tolerance edge).
// Hand-authored per the fixture-honesty header above.
const BORDER_ALIGN_FIXTURE = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
  body { margin: 0; }
  section.slide { width: 1280px; height: 720px; position: relative; background: #fff; }
</style></head>
<body>
<section class="slide">
  <div style="position:absolute; left:100px; top:100px; width:400px; height:300px; box-sizing:border-box; background:#f7f8f9; border:4px solid #999999;"></div>
</section>
</body></html>`;

function exportFixture(html) {
  const fixturePath = writeFixture(html);
  const outDir = mkdtempSync(join(tmpdir(), 'stevedore-offslide-out-'));
  const outPptx = join(outDir, 'out.pptx');
  const r = spawnSync(process.execPath,
    [join(VENDOR_ROOT, 'bin/cli-exporter.js'), fixturePath,
      '-o', outPptx, '-s', 'section', '--width', '13.333', '--height', '7.5'],
    { cwd: VENDOR_ROOT, encoding: 'utf8', timeout: 180000,
      env: { ...process.env, PUPPETEER_SKIP_DOWNLOAD: '1',
             PUPPETEER_EXECUTABLE_PATH: process.env.STEVEDORE_CHROMIUM_PATH } });
  assert.equal(r.status, 0, `exporter exit 0 (got ${r.status})\nstdout: ${r.stdout}\nstderr: ${r.stderr}`);
  return { outPptx, stderr: r.stderr, stdout: r.stdout };
}

// Reads every <a:off>/<a:ext> pair out of slide1.xml; exits 1 if any pair is
// off-slide (the FR-04 assert), prints the counts otherwise.
function parseSlideGeometry(outPptx) {
  const script = `
import zipfile, re, sys
z = zipfile.ZipFile(sys.argv[1])
xml = z.read('ppt/slides/slide1.xml').decode()
offs = re.findall(r'<a:off x="(-?\\d+)" y="(-?\\d+)"/>\\s*<a:ext cx="(\\d+)" cy="(\\d+)"/>', xml)
bad = [(x, y, cx, cy) for x, y, cx, cy in ((int(a), int(b), int(c), int(d)) for a, b, c, d in offs)
       if x + cx > ${SLIDE_W_EMU} or y + cy > ${SLIDE_H_EMU} or x < 0 or y < 0]
print(f'{len(offs)} pairs, {len(bad)} off-slide')
sys.exit(1 if bad else 0)
`;
  const r = spawnSync('python3', ['-c', script, outPptx], { encoding: 'utf8' });
  return r;
}

test('exported pptx contains no off-slide shapes', { skip: SKIP }, () => {
  const { outPptx } = exportFixture(OFFSLIDE_FIXTURE);
  const r = parseSlideGeometry(outPptx);
  assert.equal(r.status, 0,
    `FR-04: every <a:off>/<a:ext> within slide bounds — python said: ${r.stdout}${r.stderr}`);
  const m = r.stdout.match(/(\d+) pairs/);
  assert.ok(m, `python reported pair counts: ${r.stdout}`);
  assert.ok(Number(m[1]) >= 3,
    `non-vacuous export: panel + clipped items produce ≥ 3 shape pairs (got ${m[1]})`);
});

test('stderr names the clipped slides', { skip: SKIP }, () => {
  const { stderr } = exportFixture(OFFSLIDE_FIXTURE);
  // (07-FX1) clamped 1 -> 3: the fixture's panel carries overflow:hidden and
  // its <pre> overflows the panel bottom; the ancestor-clip-aware export now
  // clamps the overflowing pre runs at the panel rect (was: only the
  // bottom-straddling probe div clamped). dropped stays 1 (the probe div
  // fully off-slide).
  // (07-FX3) clamped 3 -> 2: the panel's own shape item was a PHANTOM
  // clamp pre-fix — its rect (authored via the centerX path) coincided with
  // the clip bounds (computed via the rect.left path) to within float noise
  // (~1e-17 in), tripping the cx !== g.x clamp counter without changing the
  // rect. The half-stroke border inset (VERIFICATION gap 1) moves the shape
  // rect strictly inside its own clip bounds, retiring the phantom; the
  // true clamped count is 2 (the overflowing pre + the bottom-straddling
  // probe div). Recorded per the plan's guard-pass contract.
  assert.match(stderr,
    /\[page\] dom-to-pptx: slide 1: dropped 1 fully off-slide shape\(s\), clamped 2 partially off-slide shape\(s\)/,
    `the silent off-slide class is now loud on stderr: ${stderr}`);
});

test('ancestor overflow container clips its overflowing children — VERIFICATION gap 1 (07-FX1)', { skip: SKIP }, () => {
  const { outPptx, stderr } = exportFixture(ANCESTOR_CLIP_FIXTURE);
  const script = `
import zipfile, re, sys
z = zipfile.ZipFile(sys.argv[1])
xml = z.read('ppt/slides/slide1.xml').decode()
offs = re.findall(r'<a:off x="(-?\\d+)" y="(-?\\d+)"/>\\s*<a:ext cx="(\\d+)" cy="(\\d+)"/>', xml)
pairs = [(int(x), int(y), int(cx), int(cy)) for x, y, cx, cy in offs]
bad = [p for p in pairs if p[0] + p[2] > ${SLIDE_W_EMU} or p[1] + p[3] > ${SLIDE_H_EMU} or p[0] < 0 or p[1] < 0]
assert not bad, f'{len(bad)} off-slide pairs (FR-04)'
# panel x-band 100..500 px -> EMU 952500..4762500 (96 px/in, 914400 EMU/in)
in_band = [p for p in pairs if p[0] >= 952500 - 20000 and p[0] + p[2] <= 4762500 + 20000]
assert len(in_band) >= 3, f'non-vacuous: only {len(in_band)} panel-x pairs'
worst = max(p[1] + p[3] for p in in_band)
print(f'{len(pairs)} pairs, {len(in_band)} in panel x-band, worst bottom {worst} EMU (panel bottom 3810000)')
sys.exit(0 if worst <= 3810000 + 30000 else 1)
`;
  const r = spawnSync('python3', ['-c', script, outPptx], { encoding: 'utf8' });
  assert.equal(r.status, 0,
    `panel-clipped lines must not extend past the panel bottom — python said: ${r.stdout}${r.stderr}`);
  assert.match(stderr, /dropped \d+ fully off-slide/,
    `the ancestor-clipped lines count into the existing warning: ${stderr}`);
});

test('fully inside shapes pass through untouched', { skip: SKIP }, () => {
  const { outPptx, stderr } = exportFixture(INSIDE_FIXTURE);
  const r = parseSlideGeometry(outPptx);
  assert.equal(r.status, 0, `inside fixture: no off-slide pairs — ${r.stdout}${r.stderr}`);
  // Authored box (100,100 300×200 px) → EMU within 1% (inch rounding is
  // legitimate; clipping is not).
  const expected = { x: 100 * EMU_PER_PX, y: 100 * EMU_PER_PX, cx: 300 * EMU_PER_PX, cy: 200 * EMU_PER_PX };
  const script = `
import zipfile, re, sys
z = zipfile.ZipFile(sys.argv[1])
xml = z.read('ppt/slides/slide1.xml').decode()
offs = re.findall(r'<a:off x="(-?\\d+)" y="(-?\\d+)"/>\\s*<a:ext cx="(\\d+)" cy="(\\d+)"/>', xml)
print('\\n'.join(f'{a} {b} {c} {d}' for a, b, c, d in offs))
`;
  const pr = spawnSync('python3', ['-c', script, outPptx], { encoding: 'utf8' });
  const pairs = pr.stdout.trim().split('\n').filter(Boolean).map((l) => l.split(' ').map(Number));
  const tol = 0.01;
  const found = pairs.some(([x, y, cx, cy]) =>
    Math.abs(x - expected.x) <= tol * expected.x &&
    Math.abs(y - expected.y) <= tol * expected.y &&
    Math.abs(cx - expected.cx) <= tol * expected.cx &&
    Math.abs(cy - expected.cy) <= tol * expected.cy);
  assert.ok(found,
    `authored box survives within 1%: expected ≈ ${JSON.stringify(expected)}, got ${JSON.stringify(pairs)}`);
  assert.doesNotMatch(stderr, /dropped \d+ fully off-slide/,
    `no clip warning when counts are zero: ${stderr}`);
});

test('uniform border stroke covers the CSS border area — VERIFICATION gap 1 (07-FX3)', { skip: SKIP }, () => {
  const { outPptx, stderr } = exportFixture(BORDER_ALIGN_FIXTURE);
  const script = `
import zipfile, re, sys
z = zipfile.ZipFile(sys.argv[1])
xml = z.read('ppt/slides/slide1.xml').decode()
# the panel is the only shape carrying the 999999 stroke
blocks = [b for b in re.findall(r'<p:sp>.*?</p:sp>', xml, re.S) if '999999' in b]
assert len(blocks) == 1, f'expected exactly 1 bordered shape, found {len(blocks)}'
sp = blocks[0]
off = re.search(r'<a:off x="(-?\\d+)" y="(-?\\d+)"/>', sp)
ext = re.search(r'<a:ext cx="(\\d+)" cy="(\\d+)"/>', sp)
x, y = int(off.group(1)), int(off.group(2))
cx, cy = int(ext.group(1)), int(ext.group(2))
# authored border-box (100,100,400,300)px with a 4px border insets 2px:
# (102,102,396,296)px; px * 9525 = EMU
for got, want, what in ((x, 971550, 'off.x'), (y, 971550, 'off.y'),
                        (cx, 3771900, 'ext.cx'), (cy, 2819400, 'ext.cy')):
    assert abs(got - want) <= want * 0.005, f'{what}: {got} vs {want} (0.5%)'
ln = re.search(r'<a:ln[^>]*\\bw="(\\d+)"', sp)
assert ln and int(ln.group(1)) > 0, 'stroke width missing'
# (07-FX3) the inset only shrinks rects — FR-04's bounds contract is
# unaffected (reusing this file's existing bounds check)
offs = re.findall(r'<a:off x="(-?\\d+)" y="(-?\\d+)"/>\\s*<a:ext cx="(\\d+)" cy="(\\d+)"/>', xml)
pairs = [(int(a), int(b), int(c), int(d)) for a, b, c, d in offs]
bad = [p for p in pairs if p[0] + p[2] > ${SLIDE_W_EMU} or p[1] + p[3] > ${SLIDE_H_EMU} or p[0] < 0 or p[1] < 0]
assert not bad, f'{len(bad)} off-slide pairs (FR-04)'
print(f'bordered shape off=({x},{y}) ext=({cx},{cy}) ln w={ln.group(1)} EMU')
`;
  const r = spawnSync('python3', ['-c', script, outPptx], { encoding: 'utf8' });
  assert.equal(r.status, 0,
    `uniform-border shape must sit at the half-stroke-inset rect — python said: ${r.stdout}${r.stderr}`);
  // (07-FX3) the panel is in-frame and the inset only shrinks: no clip
  // warning may fire.
  assert.doesNotMatch(stderr, /dropped \d+ fully off-slide/,
    `no clip warning when counts are zero: ${stderr}`);
});

test('gradient-bleed image crops instead of resizing — VERIFICATION gap 2 (07-FX2)', { skip: SKIP }, () => {
  const { outPptx, stderr } = exportFixture(GRADIENT_BLEED_FIXTURE);
  const script = `
import zipfile, re, sys
z = zipfile.ZipFile(sys.argv[1])
xml = z.read('ppt/slides/slide1.xml').decode()
n = xml.count('<a:srcRect')
assert n == 1, f'expected exactly 1 a:srcRect, found {n}'
assert xml.count('<p:pic>') == 1, 'expected exactly one picture'
pic = re.search(r'<p:pic>.*?</p:pic>', xml, re.S).group(0)
off = re.search(r'<a:off x="(-?\\d+)" y="(-?\\d+)"/>', pic)
ext = re.search(r'<a:ext cx="(\\d+)" cy="(\\d+)"/>', pic)
src = re.search(r'<a:srcRect l="(-?\\d+)" r="(-?\\d+)" t="(-?\\d+)" b="(-?\\d+)"/>', pic)
x, y = int(off.group(1)), int(off.group(2))
cx, cy = int(ext.group(1)), int(ext.group(2))
# authored (1000,600,400,250)px ∩ slide (1280,720) -> visible (1000,600,280,120)px; px × 9525 = EMU
for got, want, what in ((x, 9525000, 'off.x'), (y, 5715000, 'off.y'),
                        (cx, 2667000, 'ext.cx'), (cy, 1143000, 'ext.cy')):
    assert abs(got - want) <= want * 0.01, f'{what}: {got} vs {want} (1%)'
# crop fractions: right 120px of 400 -> r=30000; bottom 130px of 250 -> b=52000
assert abs(int(src.group(2)) - 30000) <= 500, f'srcRect r: {src.group(2)}'
assert abs(int(src.group(4)) - 52000) <= 500, f'srcRect b: {src.group(4)}'
print(f'pic off=({x},{y}) ext=({cx},{cy}) srcRect l={src.group(1)} r={src.group(2)} t={src.group(3)} b={src.group(4)}')
`;
  const r = spawnSync('python3', ['-c', script, outPptx], { encoding: 'utf8' });
  assert.equal(r.status, 0,
    `gradient-bleed crop — python said: ${r.stdout}${r.stderr}`);
  // FR-04 under the crop: every emitted off/ext pair stays in bounds.
  const b = parseSlideGeometry(outPptx);
  assert.equal(b.status, 0,
    `FR-04 holds under the crop — python said: ${b.stdout}${b.stderr}`);
  // The item still counts as clamped — the per-slide warning is unchanged.
  assert.match(stderr, /clamped 1 partially off-slide/,
    `the warning still fires for the cropped item: ${stderr}`);
});

test('in-frame gradient passes through uncropped — VERIFICATION gap 2 control (07-FX2)', { skip: SKIP }, () => {
  const { outPptx, stderr } = exportFixture(GRADIENT_INFRAME_FIXTURE);
  const script = `
import zipfile, re, sys
z = zipfile.ZipFile(sys.argv[1])
xml = z.read('ppt/slides/slide1.xml').decode()
assert '<a:srcRect' not in xml, 'in-frame gradient must not carry a crop'
assert xml.count('<p:pic>') == 1, 'expected exactly one picture'
pic = re.search(r'<p:pic>.*?</p:pic>', xml, re.S).group(0)
off = re.search(r'<a:off x="(-?\\d+)" y="(-?\\d+)"/>', pic)
ext = re.search(r'<a:ext cx="(\\d+)" cy="(\\d+)"/>', pic)
x, y = int(off.group(1)), int(off.group(2))
cx, cy = int(ext.group(1)), int(ext.group(2))
# authored (100,100 400×250)px; px × 9525 = EMU, within 1%
for got, want, what in ((x, 952500, 'off.x'), (y, 952500, 'off.y'),
                        (cx, 3810000, 'ext.cx'), (cy, 2381250, 'ext.cy')):
    assert abs(got - want) <= want * 0.01, f'{what}: {got} vs {want} (1%)'
print(f'pic off=({x},{y}) ext=({cx},{cy})')
`;
  const r = spawnSync('python3', ['-c', script, outPptx], { encoding: 'utf8' });
  assert.equal(r.status, 0,
    `in-frame gradient control — python said: ${r.stdout}${r.stderr}`);
  assert.doesNotMatch(stderr, /off-slide/,
    `no clip warning when the gradient is fully in-frame: ${stderr}`);
});
