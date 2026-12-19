---
issue: "#154"
wave: 7
depends_on: []
target: master
fixes: 07-03
---

# Plan 07-FX2: Gradient-preserving clamp — crop partially-off-slide image items via a:srcRect, restore land-e slide 17

**Objective:** Close VERIFICATION.md gap 2 (FR-04 partial, clip-induced regression): the 07-03 clamp RESIZES partially-off-slide items, and resizing an image item distorts its content — on land-e slide 17 the two `.vs-side::after` gradient overlay panels (exported as gradient-SVG image items whose authored rects deliberately bleed past the slide) went 20.83% → 37.80% flagged (+17 pp), violating 07-03-PLAN Task 3's acceptance criterion "the clip must not have moved anything already in-frame … ± 0.1%". This plan lands the off-slide-crop route the gap names: a clamped IMAGE item keeps its authored `w/h` (its content's coordinate space — the gradient SVG is generated at the element's own pixel size) and expresses the clamp as a pptxgenjs `sizing: { type: 'crop' }` — `<a:srcRect>` percentages relative to the full item plus `a:ext` = the visible box — so the renderer shows exactly the sub-rectangle the authored rect intersects with the effective bounds, pixel-for-pixel the crop PowerPoint applies natively to off-slide content, while every emitted `<a:off>`/`<a:ext>` pair stays in bounds (FR-04 intact). Text/shape/table items keep the 07-03 clamp — their content has no intrinsic scale to distort. Canonical targets: slide 17 back in its 20.8% band (baseline 20.83 / no-clip control 20.81; verify bar ≤ 21.0) with `<a:srcRect` present in `ppt/slides/slide17.xml`, and every other slide stable ± 0.1 pp vs the post-07-FX1 state — including slide 9 holding 07-FX1's verdict. Task 3's revert law (07-04 precedent) covers the case the crop cannot win: never paper over a failed measurement.

**Standing facts (verified at plan time; this machine, on top of 07-01…07-06 + 07-FX1 — same implement branch, dispatched after it):**
- Same execution context as 07-FX1: the phase's ONE implement worktree — branch `shippedd/implement/phase-07-fidelity-residuals`, sequentially shared, so this plan lands on top of 07-FX1's commits (the dispatch assignment names the authoritative checkout; the phase's plan texts call it `02-worktrees/agent/07-fidelity-residuals/master` — ALL commands run from that worktree root). The worktree has NO `.planning/` — export `MAIN=~/Documents/development_projects/progressEdd_projects/stevedore`. Commit prefix `(07-FX2)`. Never touch `STATE.md`/`ROADMAP.md`. A fresh worktree (empty `vendor/dom-to-pptx/dist`) needs `scripts/setup-roundtrip.sh` once (SETUP-OK). Build after every src change: `cd vendor/dom-to-pptx && PUPPETEER_SKIP_DOWNLOAD=1 bun run build` (dist gitignored — a stale bundle silently fails the fixture).
- The seam: the clamp branch inside `clipItemsToSlide` (`vendor/dom-to-pptx/src/index.js` — the `stats.clamped++` block mutating `g.x/g.y/g.w/g.h`). Post-07-FX1 the helper clips against the effective rect (slide ∩ ancestor); this plan's replacement applies identically before or after 07-FX1 — the crop math only needs the clamped box vs the authored rect. With both landed, the crop expresses the effective intersection.
- pptxgenjs 4.0.1 mechanics (verified in `vendor/dom-to-pptx/node_modules/pptxgenjs/dist/pptxgen.cjs.js` + `types/index.d.ts` — the vendored dependency, unchanged by this plan): `addImage({ …, sizing })` passes `opt.sizing` through untouched (addImageDefinition ~:1937/:1989); at XML emission (~:5560–5576) a set `sizing.type` emits `ImageSizingXml[type](imgSize, boxDim)` and then OVERRIDES the picture's ext with the sizing box — `crop` (~:5076) emits `<a:srcRect l t r b/>` with percentages computed from `boxDim.{x,y,w,h}` (inches) relative to `imgSize` = the item's FULL `w/h`, and the emitted `<a:ext cx cy>` becomes the box's `w/h` while `<a:off>` stays the item's `x/y` (`ImageProps.sizing` is typed `{ type: 'contain'|'cover'|'crop', w, h, x?, y? }` in inches, ~:1352). SVG data-URI images take the same `p:blipFill` path — the svg/png dual-rel branch shares the sizing emission — so gradient SVGs crop like any raster.
- Therefore the crop policy at the chokepoint is: keep `g.w/g.h` AUTHORED (they feed the srcRect percentages), set `g.x/g.y` to the clamped position, and set `g.sizing = { type: 'crop', x: cx - g.x, y: cy - g.y, w: cw, h: ch }` — emitted geometry `a:off = (cx, cy)`, `a:ext = (cw, ch)` (in bounds — FR-04), content = the authored image's visible sub-rect at 1:1 (the gradient's coordinate space untouched). dom-to-pptx never sets `options.sizing` today, so no collision.
- The land-e slide-17 evidence (07-03-SUMMARY finding 3): the clamped items are the `.vs-side::after` gradient overlays — CSS gradients export as SVG image items (`preparePseudoElementItem` → `generateGradientSVG`, `src/index.js` ~:1003/:1906), never pptxgenjs gradient shapes; the recorded clamps: left `(0, -246844, 6095848, 7923174) → (0, 0, 6095848, 6858000)` and a right-half panel extending to x=17,285,538. The no-clip control (20.81%) is what PowerPoint's native slide-edge crop renders — the srcRect crop reproduces exactly that, in-bounds. Post-07-FX1 the effective clip for these items is the `.vs-side` rect, which coincides with the slide halves — the same visible sub-rect.
- Guard: rotated image items (`options.rotate` truthy) keep the 07-03 resize clamp — the crop math assumes axis-aligned rects (no such item in land-e; recorded as a limitation). Media items never take sizing. The per-slide warning/stats stay byte-identical — a cropped image still counts `clamped` (the item is still constrained to the bounds; only the means changed), so 07-03's fixture warning contract holds.
- Canonical loop + controls: same as 07-FX1 (roundtrip.sh regen → gates → slide_diff.py; band metric; the FR-04 deck-wide python3-zipfile sweep). `/tmp/land-e-fx1/` is the pre state if it survives; else re-measure the on-disk pair (post-07-FX1) — expected slide 17 ≈ 37.80 and slide 9 at 07-FX1's verdict number. Targets: slide 17 ≤ 21.0 with `<a:srcRect` in `ppt/slides/slide17.xml`; every other slide ± 0.1 pp vs the pre state; slide 9 must hold (band stays gone).
- Fixture: `render/test/offslide-export.test.mjs` — extend again, reusing its helpers verbatim. 07-03's tests 1–3 assert EMU geometry within 1% and warning counts: the crop leaves `a:off`/`a:ext` numerically identical to the old clamp's values for any image item (only `<a:srcRect` appears), so they stay green — run them and record. 07-FX1's ancestor test has no image items — unaffected.
- Environment: bun only (npm/npx NOT installed); Node v24 glob form `node --test render/test/*.test.mjs`; chromium via `nix shell nixpkgs#chromium` + `STEVEDORE_CHROMIUM_PATH`; `PUPPETEER_SKIP_DOWNLOAD=1` everywhere; python3+zipfile for pptx inspection (`unzip`/`file` absent).

## Tasks

<task>
<name>Task 1: Crop-instead-of-resize clamp policy for image items + rebuild</name>
<files>vendor/dom-to-pptx/src/index.js, vendor/dom-to-pptx/dist (rebuilt)</files>
<action>
**(1)** In `clipItemsToSlide`, replace the clamp mutation — the block

```js
    if (cx !== g.x || cy !== g.y || cw !== g.w || ch !== g.h) {
      stats.clamped++;
      g.x = cx; g.y = cy; g.w = cw; g.h = ch;
    }
```

(whatever the surrounding bounds source — 07-03's slide bounds or 07-FX1's effective rect) — with:

```js
    if (cx !== g.x || cy !== g.y || cw !== g.w || ch !== g.h) {
      stats.clamped++;
      if (item.type === 'image' && !g.rotate) {
        // (07-FX2, VERIFICATION gap 2) clamp by cropping, not resizing.
        // Image items carry content in their own coordinate space (gradient
        // SVGs, photos) — resizing distorts it: land-e slide 17's two
        // .vs-side::after gradient overlays went 20.83% -> 37.80% when the
        // 07-03 clamp resized them. pptxgenjs sizing crop emits <a:srcRect>
        // percentages relative to the item's FULL w/h and sets a:ext to the
        // crop box — so keep g.w/g.h AUTHORED (they feed the percentages),
        // move x/y to the clamped corner, and the crop selects the visible
        // sub-rect at 1:1: a:off=(cx,cy), a:ext=(cw,ch) — in bounds (FR-04),
        // content undistorted (PowerPoint's native slide-edge crop, in-file).
        // Rotated images keep the resize clamp (crop math is axis-aligned).
        g.sizing = { type: 'crop', x: cx - g.x, y: cy - g.y, w: cw, h: ch };
        g.x = cx; g.y = cy;
      } else {
        g.x = cx; g.y = cy; g.w = cw; g.h = ch;
      }
    }
```

Nothing else in the helper changes (drop check, degenerate guard, stats, warning). `cx/cy/cw/ch` are the clamped corner and visible extents computed against the effective bounds; `cx - g.x` / `cy - g.y` are ≥ 0 and `cx - g.x + cw ≤ g.w` by construction, so the crop box is always a valid sub-rect of the authored item.

**(2)** Rebuild and commit: `cd vendor/dom-to-pptx && PUPPETEER_SKIP_DOWNLOAD=1 bun run build`, then `git add vendor/dom-to-pptx/src/index.js && git commit -m "fix(07-FX2): gradient-preserving clamp — crop clamped image items via a:srcRect (VERIFICATION gap 2)"` — commit body notes vendor-direct per the CONTEXT decision, fork sync deferred (Task 3 records it in VENDORED.md).
</action>
<verify>cd "$(git rev-parse --show-toplevel)/vendor/dom-to-pptx" && PUPPETEER_SKIP_DOWNLOAD=1 bun run build && grep -q "type: 'crop'" src/index.js && grep -q '07-FX2' src/index.js && ls -la dist/ | grep -q bundle && echo GRADIENT-CLAMP</verify>
<acceptance_criteria>
- The clamp branch crops image items: `g.sizing = { type: 'crop', x: cx - g.x, y: cy - g.y, w: cw, h: ch }`, `g.w/g.h` stay authored, `g.x/g.y` move to the clamped corner; rotated images and non-image items keep the resize clamp
- The drop check, degenerate guard, stats, and warning text are byte-identical to 07-03/07-FX1
- `bun run build` succeeds; `dist/` bundle timestamp newer than `src/index.js`
</acceptance_criteria>
</task>

<task>
<name>Task 2: Fixture extension — gradient-bleed crop test + in-frame control + pre-fix RED witness</name>
<files>render/test/offslide-export.test.mjs</files>
<action>
Extend the fixture file (reuse its CLI-spawn export helper, temp-dir handling, skip guard, and python3-zipfile inspection pattern verbatim). Two new tests, each with its own hand-authored fixture HTML (the file's header honesty note covers them — arbitrary HTML is the exporter's contract):

**(1) `gradient-bleed image crops instead of resizing — VERIFICATION gap 2 (07-FX2)`.** Fixture: one `<section>` 1280×720 (`position:relative`, mirroring the file's section shape) containing a single div `style="position:absolute; left:1000px; top:600px; width:400px; height:250px; background:linear-gradient(90deg, #ff0000, #0000ff)"` — a gradient bleed straddling the right and bottom edges (authored (1000, 600, 400, 250) px; visible (1000, 600, 280, 120) px; CSS gradients export as image items via `generateGradientSVG`). Export through the file's existing CLI call, then inspect `ppt/slides/slide1.xml`:

```python
python3 -c "
import zipfile, re, sys
z = zipfile.ZipFile(sys.argv[1])
xml = z.read('ppt/slides/slide1.xml').decode()
n = xml.count('<a:srcRect')
assert n == 1, f'expected exactly 1 a:srcRect, found {n}'
assert xml.count('<p:pic>') == 1, 'expected exactly one picture'
pic = re.search(r'<p:pic>.*?</p:pic>', xml, re.S).group(0)
off = re.search(r'<a:off x=\"(-?\d+)\" y=\"(-?\d+)\"/>', pic)
ext = re.search(r'<a:ext cx=\"(\d+)\" cy=\"(\d+)\"/>', pic)
src = re.search(r'<a:srcRect l=\"(-?\d+)\" r=\"(-?\d+)\" t=\"(-?\d+)\" b=\"(-?\d+)\"/>', pic)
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
" "$outPptx"
```

Also assert, reusing the file's existing bounds check, that every `<a:off>`/`<a:ext>` pair is within slide bounds — FR-04 holds under the crop — and that the captured stderr matches `/clamped 1 partially off-slide/` (the warning still fires; the item still counts as clamped).

**(2) `in-frame gradient passes through uncropped — VERIFICATION gap 2 control (07-FX2)`.** Same fixture shape with the div at `left:100px; top:100px; width:400px; height:250px` (fully in-frame): assert the XML contains NO `<a:srcRect`, NO clip warning in stderr, and the picture's `a:off`/`a:ext` match the authored box within 1% ((952500, 952500) / (3810000, 2381250) EMU — px × 9525).

**(3) RED witness (02-FX4's discipline — the fixture must reproduce the gap).** The Task 1 fix is already committed, so build the pre-fix bundle from the fix commit's PARENT (history untouched — restore the working file from HEAD afterwards):

```bash
FIXCOMMIT="$(git log --format=%H -1 --grep='gradient-preserving')"
git show "${FIXCOMMIT}^:vendor/dom-to-pptx/src/index.js" > vendor/dom-to-pptx/src/index.js
(cd vendor/dom-to-pptx && PUPPETEER_SKIP_DOWNLOAD=1 bun run build)
nix shell nixpkgs#chromium --command env STEVEDORE_CHROMIUM_PATH=$(command -v chromium) \
  node --test render/test/offslide-export.test.mjs     # the crop test FAILS on the srcRect count — record the line
git checkout -- vendor/dom-to-pptx/src/index.js
(cd vendor/dom-to-pptx && PUPPETEER_SKIP_DOWNLOAD=1 bun run build)
```

The crop test must fail pre-fix on the `a:srcRect` count (0 found) while its geometry asserts still pass — the old clamp produced the same off/ext, which is exactly the isolation: the fixture pins the distortion fix, not the geometry. Record the RED line in the SUMMARY.

**(4) Guard the existing tests:** run the whole file (07-03's 1–3, 07-FX1's 4, the two new ones) — all green under the nix shell; record any count changes with a `(07-FX2)` provenance comment (none expected: the old clamp's off/ext equal the crop's, and no pre-existing test asserts `a:srcRect` absence).

Commit: `test(07-FX2): gradient-bleed crop fixture — a:srcRect crop + in-frame control (VERIFICATION gap 2)`.
</action>
<verify>cd "$(git rev-parse --show-toplevel)" && nix shell nixpkgs#chromium --command env STEVEDORE_CHROMIUM_PATH=$(command -v chromium) node --test render/test/offslide-export.test.mjs && grep -q 'gradient-bleed image crops' render/test/offslide-export.test.mjs && echo GRADIENT-CLAMP-FIXTURE</verify>
<acceptance_criteria>
- Both new tests pass under the nix-gated run and SKIP on a bare run (same skip guard); the pre-fix RED run of the crop test is recorded in the SUMMARY
- The crop test asserts: exactly one `<a:srcRect`, exactly one picture, off/ext at the visible box within 1%, srcRect r/b within ±500 of 30000/52000, all pairs in bounds, stderr `clamped 1`
- The control test asserts: no `<a:srcRect`, no clip warning, authored off/ext within 1%
- The whole file under the nix shell: 0 fail, 0 skipped; bare run: 0 fail, chromium tests SKIP (the committed rule); existing tests unchanged unless provenance-commented `(07-FX2)`
</acceptance_criteria>
</task>

<task>
<name>Task 3: Canonical land-e regen + slide-17 restoration + VENDORED.md note + SUMMARY</name>
<files>vendor/dom-to-pptx/VENDORED.md, $MAIN/00-supporting-files/data/land-e-tests/** (regenerated data, not committed), $MAIN/.planning/phases/07-fidelity-residuals/07-FX2-SUMMARY.md</files>
<action>
Run in order (all land-e paths under `$MAIN/00-supporting-files/data/land-e-tests/`; the data tree is gitignored — never commit data files):

**(1) Pre-state (BEFORE any regen — the on-disk pair is the post-07-FX1 witness).** If `/tmp/land-e-fx1/DIFF-REPORT.md` survives, reuse it as the pre state (record the rows); otherwise re-measure the current pair with the same diff invocation 07-FX1 Task 3 used, `--out /tmp/land-e-fx2-pre`. Record slide 17 (expected ≈ 37.80), slide 9 (07-FX1's verdict number — from `$MAIN/.planning/phases/07-fidelity-residuals/07-FX1-SUMMARY.md`), and the deck mean; material drift = investigate before proceeding.

**(2) Regen with the crop policy in effect** (Task 1 rebuilt dist; on a fresh worktree `scripts/setup-roundtrip.sh` first):

```bash
scripts/roundtrip.sh "$MAIN/00-supporting-files/data/land-e-tests/reference/slides.html" \
  "$MAIN/00-supporting-files/data/land-e-tests/tests"
```

Record the gate output verbatim (mean ≥ 0.70 / min ≥ 0.30 / media survival N/N — a gate FAILURE means the crop broke something structural: stop and investigate) and the clip-warning lines verbatim (slide 17's line keeps its 07-03 counts — the items still clamp, now by crop).

**(3) Post measurement** — the same diff invocation with `--out /tmp/land-e-fx2`; record slide 17's row verbatim (target: back in the 20.8 band — baseline 20.83 / no-clip 20.81; the verify bar is ≤ 21.0, the noise allowance over the controls), slide 9's row (must hold 07-FX1's verdict — the band stays gone), and the per-slide delta table vs the pre state. Every slide except 17 within ± 0.1 pp; a movement elsewhere means the crop changed an in-frame image — debug before proceeding.

**(4) XML proof:**

```bash
python3 -c "
import zipfile
z = zipfile.ZipFile('$MAIN/00-supporting-files/data/land-e-tests/tests/land-e-slides.pptx')
xml = z.read('ppt/slides/slide17.xml').decode()
print('a:srcRect in slide17.xml:', '<a:srcRect' in xml)
"
```

(the crop landed on the canonical deck), plus the deck-wide FR-04 sweep — reuse 07-FX1 Task 3's python3-zipfile loop verbatim — still reporting 0 off-slide pairs (record the pair count; the crop never authors out-of-bounds geometry, so the count should not change vs the post-07-FX1 sweep).

**(5) Decision rule if slide 17 is NOT restored (> 21.0):** (a) if `<a:srcRect` is absent from slide17.xml, the policy did not fire — debug the clamp branch first (is the item image-typed? rotated? which branch took the mutation?); (b) if `<a:srcRect` is present but the render still diverges, LibreOffice is mishandling the crop on the svg/png dual blip — revert this plan's Task 1 commit per the regression law (07-04 precedent: a lever that regresses is reverted and recorded, never left in), record the attempt with the numbers, and leave the gap's alternative (drop-vs-clamp for fully-bleed decorations) as the recorded follow-up in the SUMMARY. Never paper over a failed measurement.

**(6) VENDORED.md note** — append under 07-FX1's divergence note, matching its format:

```
### 07-FX2 (phase 07-fidelity-residuals fix loop): gradient-preserving clamp — vendor-direct

Clamped image items crop instead of resize: pptxgenjs `sizing:{type:'crop'}`
(`<a:srcRect>` relative to the authored w/h, `a:ext` = the visible box) —
VERIFICATION gap 2 (FR-04 partial: the 07-03 clamp resized land-e slide 17's
two .vs-side::after gradient overlays, 20.83% → 37.80%). Rotated images and
non-image items keep the resize clamp. Landed on this repo's phase branch;
fork sync DEFERRED as 07-03 records. Fixture: the gradient-bleed crop tests
in `render/test/offslide-export.test.mjs`; canonical evidence: land-e slide 17.
```

Commit the VENDORED.md change: `docs(07-FX2): VENDORED.md — gradient-preserving clamp via a:srcRect, fork sync deferred (VERIFICATION gap 2)`.

**(7) SUMMARY** — write `$MAIN/.planning/phases/07-fidelity-residuals/07-FX2-SUMMARY.md` (main checkout, outside the worktree — the one sanctioned cross-tree write; write it, NEVER commit it — the gate owns its commit). Frontmatter keys exactly: status (complete|blocked) / duration / key-files (created + modified, worktree-relative) / requirements-completed / key-decisions / deviations; the body carries the task-commit hashes from the worktree's git log, the pre/post tables (slide 17 restored; slide 9 holding), the srcRect proof, the RED witness line, the verdict (RESTORED / REVERTED with the numbers and, if reverted, the recorded drop-vs-clamp follow-up), and the per-slide delta table.
</action>
<verify>ls /tmp/land-e-fx2/DIFF-REPORT.md && python3 -c "
import sys, zipfile
row = [l for l in open('/tmp/land-e-fx2/DIFF-REPORT.md') if l.startswith('| 17 |')][0]
pct = float(row.split('|')[2])
z = zipfile.ZipFile('$MAIN/00-supporting-files/data/land-e-tests/tests/land-e-slides.pptx')
xml = z.read('ppt/slides/slide17.xml').decode()
print('slide 17:', pct, '% · a:srcRect in slide17.xml:', '<a:srcRect' in xml)
sys.exit(0 if (pct <= 21.0 and '<a:srcRect' in xml) else 1)
" && grep -q '07-FX2' "$(git rev-parse --show-toplevel)/vendor/dom-to-pptx/VENDORED.md" && grep -qE 'slide 17' "$MAIN/.planning/phases/07-fidelity-residuals/07-FX2-SUMMARY.md" && echo GRADIENT-MEASURED</verify>
<acceptance_criteria>
- Slide 17 restored to the 20.8% band (≤ 21.0; baseline 20.83 / no-clip 20.81) with `<a:srcRect` present in slide17.xml — or the Task 3 revert path taken with the attempt, the numbers, and the drop-vs-clamp follow-up recorded (never a silent pass)
- Every other slide within ± 0.1 pp of the pre state; slide 9 holds 07-FX1's verdict (the y691–719 band stays gone)
- The deck-wide FR-04 sweep reports 0 off-slide pairs (pair count recorded; the crop never authors out-of-bounds geometry)
- VENDORED.md carries the 07-FX2 divergence note with the deferred-sync record; commits are `(07-FX2)`-prefixed; data files not committed; STATE.md/ROADMAP.md untouched; the SUMMARY is written to `$MAIN/.planning/phases/07-fidelity-residuals/07-FX2-SUMMARY.md`, never committed
</acceptance_criteria>
</task>

## Verification

Before declaring this plan complete:

- [ ] Task 1–3 verify commands pass from the worktree root with `MAIN` exported (GRADIENT-CLAMP, GRADIENT-CLAMP-FIXTURE, GRADIENT-MEASURED)
- [ ] `node --test render/test/*.test.mjs` green both ways: bare (0 fail, chromium tests SKIP per the committed rule) and nix-gated (0 fail, 0 skipped in this file)
- [ ] land-e slide 17 back in its 20.8% baseline band with the srcRect proof in slide17.xml; slides 9 and every other slide stable ± 0.1 pp — or the revert recorded with the numbers and the follow-up
- [ ] FR-04's bounds contract holds deck-wide (0 off-slide) — the crop constrains geometry, never breaks it
- [ ] VENDORED.md records the divergence; 07-FX2-SUMMARY.md written to `$MAIN/.planning/phases/07-fidelity-residuals/07-FX2-SUMMARY.md` (write-only — the gate commits it); no STATE.md/ROADMAP.md/data files touched
