---
issue: "#156"
wave: 8
depends_on: []
target: master
fixes: 07-03
---

# Plan 07-FX4: srcRect round-trip fidelity — exact crop semantics in the converter + re-land the 07-FX2 a:srcRect crop, restore land-e slide 17

**Objective:** Close VERIFICATION.md gap 2 (FR-04 partial, clip-induced regression): land-e slide 17 stands at 38.27% FLAGGED vs baseline 20.83 / no-clip control 20.81, because the 07-03 clamp RESIZES the two cover-fit `.vs-image` pictures whose authored object-fit rects bleed past the slide. 07-FX2 attempted the gap's named crop route — clamped image items keep their authored `w/h` and express the clamp as a pptxgenjs `sizing: { type: 'crop' }` (`<a:srcRect>` + `a:ext` = the visible box) — it fired correctly (srcRect proven in slide17.xml, FR-04 held deck-wide, slide 17 improved 38.27 → 26.54) yet missed the ≤ 21.0 bar and was reverted per the regression law. This plan's diagnosis, verified at plan time and correcting 07-FX2's: **the residual was never the crop and never the renderer 07-FX2 suspected (LibreOffice is not in the loop — the roundtrip PNG is chromium rendering OUR converter's html); it is the converter's broken srcRect mapping.** `extract/src/render/slide.js` `cropStyle()` expresses srcRect as `object-fit:cover` + `object-position: p%` with `p = 100·l/(1000−l−r)` — mathematically wrong (the correct cover-overflow alignment depends on the rendered overflow, i.e. the image's natural size, not the crop fractions; a SYMMETRIC crop must map to 50%, the formula yields 100·l/(1000−2·l) ≠ 50). For 07-FX2's left slide-17 picture (srcRect t=b=10329), the roundtrip html showed the image window shifted ~42 source px — the +5.7 pp residual, misattributed. This plan: (1) fixes the converter to exact PPTX stretch semantics — the crop window `[l,1000−r]×[t,1000−b]` of the source stretches to the frame, expressed as a window-mapped `<img>` (sized `w·1000/wl × h·1000/ht`, offset so the window's top-left sits at the frame origin) inside an `overflow:hidden` frame box — exact, and independent of the image's natural size; (2) re-lands 07-FX2's crop policy by reverting its sanctioned revert (`4c2fc8d` restores the reviewed policy + fixtures byte-exact); (3) regenerates and measures. Canonical targets: slide 17 back in its 20.8% band (verify bar ≤ 21.0) with `<a:srcRect` present in slide17.xml and the window-mapped emission in the roundtrip html, FR-04 intact deck-wide (327 pairs / 0 off-slide), slide 9 holding FX1/FX3's verdict, every other slide ± 0.1 pp. The honest ladder and the revert law (07-04/FX2 precedent) cover the case the restoration still fails: never paper over a failed measurement.

**Standing facts (verified at plan time; this machine, on top of 07-01…07-FX2 + 07-FX3 — same implement branch `shippedd/implement/phase-07-fidelity-residuals` @ `203b216` at plan time, sequentially shared, so this plan lands on top of 07-FX3's commits):**
- Same execution context as 07-FX1/FX2/FX3: the phase's ONE implement worktree, ALL commands from its root; it has NO `.planning/` — export `MAIN=~/Documents/development_projects/progressEdd_projects/stevedore` (main checkout; SUMMARY files + the land-e data tree live there). Commit prefix `(07-FX4)`. Never touch `STATE.md`/`ROADMAP.md`. A fresh worktree (empty `vendor/dom-to-pptx/dist`) needs `scripts/setup-roundtrip.sh` once (SETUP-OK). Rebuild the vendor dist after every vendor src change: `cd vendor/dom-to-pptx && PUPPETEER_SKIP_DOWNLOAD=1 bun run build` (gitignored — a stale bundle silently fails the fixture); the extract converter runs straight from `extract/src/` via node (no build). `gh-mirror.sh`/`.agents/` are absent from the worktree — mirror progress flips run from `$MAIN` (never-block).
- The renderer chain (verified in `scripts/roundtrip.sh`): html → pptx (`export/html-to-pptx.sh`, dom engine) → html (`extract/pptx-to-html.js`) → PNGs of BOTH sides via `render/export-slides.mjs` under chromium → `scripts/compare-decks.mjs` (gates mean ≥ 0.70 / min ≥ 0.30 / media survival N/N). **LibreOffice is not in the loop** — the roundtrip render is chromium through OUR converter; 07-FX2's revert-rule hypothesis ("LibreOffice is mishandling the crop") was misattributed, and its other diagnosis ("the effective-bounds choice … the .vs-side rect starts 60 px below") describes the IMG element-box clip (`overflow: clip` on replaced `<img>`, 07-FX1's recorded finding) — which is browser-accurate AND visually identical to the no-clip control under the topbar (see the z-order fact below): the effective-bounds choice was never the residual.
- The converter's crop seam (the root cause, verified in `extract/src/render/slide.js`): `cropStyle(srcRect)` (~:49) returns `width:100%;height:100%;object-fit:cover;object-position:${px}% ${py}%` with `px = 100·l/(1000−l−r)`, `py = 100·t/(1000−t−b)` — wrong for cover semantics (the correct alignment for a window `[l,1−r]` is `p = 100·l·Wi/(Wi−Bw)`, which needs the rendered overflow — the image's natural size — and no static formula of the crop fractions alone can be right; a symmetric crop must land at 50%, this one yields 100·l/(1000−2·l)). Pinned by `extract/test/media.test.mjs`'s crop test asserting `object-position:12.5% 0%` — the test pins the wrong behavior. The call site: `elementBox` (~:73) builds the box style `left/top/width/height (+transform)` and emits `<img class="pp-img" … style="${cropped ? cropStyle(s) : 'width:100%;height:100%;object-fit:fill'}">`; `cropped` = any nonzero `l/t/r/b`. srcRect parse: `extract/src/pptx/slide.js` `finishImage` (~:133) → per-mille ints `{l,t,r,b}` (0..1000, `Math.round(x/100)` — 0.1% quantization ≈ sub-pixel on land-e's sizes). Base CSS (verified in `extract/src/render/document.js` ~:108–115): `.pp-el { position: absolute; }`, `.pp-slide { position: relative; … overflow: hidden; }` (the slide-edge clip — exactly what the no-clip control renders), `.pp-slide img { max-width: none; }` (oversized imgs are never clamped).
- The FX2 record (the reverted attempt — the lever this plan re-lands): the crop policy in `clipItemsToSlide`'s clamp branch (`item.type === 'image' && !g.rotate` → `g.sizing = { type: 'crop', x: cx − g.x, y: cy − g.y, w: cw, h: ch }`, authored `g.w/g.h` preserved) landed as `9ccb645`, its fixtures as `d5c4202`, both reverted by `4c2fc8d` (the regression law), VENDORED note `203b216`. All three commits sit on this branch — `git revert 4c2fc8d` re-lands policy + fixtures in one step, byte-exact (the current vendor src is byte-identical to post-07-FX1 except 07-FX3's Task 1 inset, which touches only the shape-emission block, not the clamp). pptxgenjs 4.0.1 mechanics (verified in the vendored dep, unchanged): `addImage` sizing `crop` emits `<a:srcRect l t r b>` percentages relative to the item's FULL `w/h` and sets `a:ext` = the box, `a:off` = the clamped `x/y` — in bounds (FR-04), original bytes untouched (media survival).
- The land-e slide-17 structure (verified in slides.html `section.vs-slide` + the recorded numbers): `.vs-side` left/right halves (`position:absolute; top:0; bottom:0; width:50%; overflow:hidden`); each holds `.vs-topbar` (top:0; height:78px; opaque `#020612`; CSS z-index 4) then `.vs-image` (top:60px; bottom:0; z1) with `img { width:100%; height:100%; object-fit:cover }` — the left img is a PNG (natural 427×555 portrait → cover rect 640×831.8 at y −25.9..805.9), the right is `terminal.svg` (cover rect 1173×660 at x 640..1813, `object-position: 0% center`). The export's z-sort is faithful (the img's key `[…, 1, …]` sorts under the topbar's `[…, 4, …]`): the topbar paints over the image strip above y60 in the pptx exactly as in the browser — which is why the element-box crop and PowerPoint's native slide-edge crop render the same visible content, and only the crop's ROUNDTRIP expression (cropStyle) could differ. FX2's crop run emitted, on slide 17: left picture `a:off (0, 571571) a:ext (6095848, 6286343) srcRect l=0 r=0 t=b=10329`, right `a:off (6095848, 571571) a:ext (6095848, 6286343) srcRect l=0 r=45523 t=0 b=0`; slide 17 = 26.54% (bar ≤ 21.0); every other slide bit-identical; deck sweep 327 pairs / 0 off-slide; slide 9 held 9.17.
- The wrong-window arithmetic (why 26.54 — record in the SUMMARY): with the old cropStyle, the left picture's `object-position:0% 13.02%` under cover (scale 1.4988, vertical overflow 171.8 px) showed source rows [14.9, 455.3] instead of the authored window [57.3, 497.7] — shifted ~42 source px (~63 rendered px) across a 640×660 region ≈ the +5.7 pp; the right picture's `l=0, t=0` made its positions 0%/0% — accidentally correct. The exact emission (Task 1) reproduces the authored window at 1:1: for the left picture, img `640 × 660·1000/794 ≈ 640×831.23` at `left:0;top:−85.61px`; for the right, img `640·1000/545 ≈ 1174.31 × 660` at `left:0;top:0` — the reference's own cover layout.
- The controls (phase record; /tmp may be wiped — Task 3 re-derives): pre-state = the post-07-FX3 regen (`/tmp/land-e-fx3/` if it survives — slide 17 = 38.27, slide 9 at 07-FX3's landed number, mean/flagged from 07-FX3-SUMMARY; the deck on disk is the truth, read the last FX SUMMARY); slide-17 restoration bar ≤ 21.0 (baseline 20.83 / no-clip 20.81, the noise allowance); the deck-wide FR-04 sweep expects 327 pairs / 0 off-slide.
- Canonical land-e loop + diff controls (from 07-03, unchanged; FX1/FX2/FX3 reuse verbatim): source `$MAIN/00-supporting-files/data/land-e-tests/reference/slides.html`; outputs under `$MAIN/00-supporting-files/data/land-e-tests/tests/` (regen via `scripts/roundtrip.sh <src> <outdir>`; gates mean ≥ 0.70 / min ≥ 0.30 / media survival N/N). Diff: `python3 "$MAIN/02-worktrees/image-diff-net/slide_diff.py" --html-dir …/tests/exports/roundtrip --pdf-dir …/tests/exports/reference --html-pattern '{n:02d}.png' --pdf-pattern '{n:02d}.png' --out /tmp/<tag>` (tolerance 16 / threshold 9.0; rows `| n | score | differing | counted | status |`; `read_png(bytes) -> (w, h, rows of RGB tuples)` importable). The deck-wide FR-04 sweep: python3+zipfile over `ppt/slides/slideN.xml` `<a:off>`/`<a:ext>` pairs vs 12192000×6858000 EMU. `python3` present; `unzip`/`file` absent.
- Fixtures: `extract/test/media.test.mjs` (the media-fidelity tests — `render(spec)` = `convert(buildDeck(spec))`, hand-built pptx XML via `extract/test/lib/deck.mjs`; the picture builder `picXml` defaults the frame to `a:off (914400, 914400)` / `a:ext (1905000, 1428750)` = 96,96 / 200×150 px, EMU/9525 = px) and `render/test/offslide-export.test.mjs` (07-03's + 07-FX1's + FX2's reverted two = 6 tests post-re-land; chromium-gated via the `STEVEDORE_CHROMIUM_PATH` skip guard; CLI export with `-s section --width 13.333 --height 7.5`; python3+zipfile inspection). Extend media.test.mjs in Task 1, re-green offslide-export.test.mjs in Task 2 — reuse each file's existing helpers verbatim; no second harness.
- Environment: bun only (`npm`/`npx` NOT installed); Node v24 glob form `node --test extract/test/*.test.mjs` / `node --test render/test/*.test.mjs`; chromium via `nix shell nixpkgs#chromium` + `STEVEDORE_CHROMIUM_PATH`; `PUPPETEER_SKIP_DOWNLOAD=1` everywhere.

## Tasks

<task>
<name>Task 1: Exact srcRect crop semantics in the converter — window-mapped img replaces the object-position trick</name>
<files>extract/src/render/slide.js, extract/test/media.test.mjs</files>
<action>
**(1)** In `extract/src/render/slide.js`, replace `cropStyle` and its call site. New `cropStyle` (same location, ~:49):

```js
// (07-FX4, VERIFICATION gap 2) srcRect l/t/r/b per-mille (0..1000). PPTX
// semantics: the crop window [l,1000-r] x [t,1000-b] of the SOURCE image
// stretches to fill the picture frame (a:stretch) — the frame shows exactly
// that sub-rect, non-uniformly if the window and frame aspects differ.
// Exact CSS expression, independent of the image's natural size: an img
// sized so the window maps 1:1 onto the frame (w*1000/wl x h*1000/ht),
// absolutely positioned so the window's top-left sits at the frame origin
// (left:-(l/wl)*w, top:-(t/ht)*h); the caller's frame box carries
// overflow:hidden and clips the rest. The previous object-fit:cover +
// percentage-positioning trick was mathematically wrong: its
// p = 100*l/(1000-l-r) is not the cover-overflow alignment (which depends
// on the rendered overflow, i.e. the image's natural size; a symmetric crop
// must land at 50%, not 100*l/(1000-2*l)) — the window rendered shifted,
// which is the residual that left 07-FX2's slide-17 crop at 26.54% vs the
// 20.81% no-clip control (misattributed there to LibreOffice; the roundtrip
// renders in chromium through this converter).
function cropStyle(srcRect, w, h) {
  const { l = 0, t = 0, r = 0, b = 0 } = srcRect ?? {};
  const wl = Math.max(1, 1000 - l - r); // degenerate (fully cropped) axis: guarded, never NaN
  const ht = Math.max(1, 1000 - t - b);
  const px = (v) => Math.round(v * 100) / 100;
  return `position:absolute;left:${px(-(l / wl) * w)}px;top:${px(-(t / ht) * h)}px` +
    `;width:${px((w * 1000) / wl)}px;height:${px((h * 1000) / ht)}px;object-fit:fill`;
}
```

**(2)** In `elementBox` (~:73): compute the crop early and clip the box. After the `const g = el.geom …` line, add:

```js
  // (07-FX4, VERIFICATION gap 2) a srcRect-cropped picture clips at its
  // frame: the window-mapped img (cropStyle) is larger than the box and
  // offset negatively — the box must clip it (PPTX frame semantics).
  const imgCrop = el.image && !el.image.unsupported && !el.image.videoPart &&
    el.image.srcRect && (el.image.srcRect.l || el.image.srcRect.t ||
      el.image.srcRect.r || el.image.srcRect.b) ? el.image.srcRect : null;
```

then extend the box style right after the `transform` line:

```js
  if (imgCrop) style += ';overflow:hidden';
```

and pass the frame size at the img emission (the existing `cropped` ternary):

```js
      const srcUri = rctx.url(el.image.partName);
      const s = el.image.srcRect;
      const cropped = s && (s.l || s.t || s.r || s.b);
      inner = srcUri
        ? `<img class="pp-img" src="${srcUri}" alt="" style="${cropped ? cropStyle(s, g.w, g.h) : 'width:100%;height:100%;object-fit:fill'}">`
        : missingImageBox();
```

(`.pp-el` is `position:absolute` (document.js), so the absolutely-positioned img anchors to the frame box; `.pp-slide img { max-width: none }` never clamps the oversized img. Uncropped pictures, videos, deferred/missing images are untouched — the crop path only fires on nonzero srcRect, which no current canonical deck carries: the fix is provably a no-op until Task 2 re-lands the crop.)

**(3)** Rewrite the crop tests in `extract/test/media.test.mjs` — the existing test pins the wrong formula. Replace it with three (reuse the file's `render`/`buildDeck` helpers verbatim):

`crop: srcRect l=10000 t=0 r=10000 b=25000 -> window-mapped img 250x200 at left:-25 top:0, clipped frame` — the same deck spec as today's test (frame 200×150 px; per-mille l=100 r=100 t=0 b=250 → wl=800, ht=750 → img 250×200, left −25, top 0):
```js
assert.ok(html.includes('left:-25px;top:0px;width:250px;height:200px'),
  'img sized w*1000/wl x h*1000/ht, window top-left at the frame origin');
assert.ok(html.includes('height:150px;overflow:hidden'), 'the frame box clips the oversized img');
assert.ok(!html.includes('object-position'), 'the percentage-positioning trick is gone (07-FX4: it was mathematically wrong)');
assert.equal(diagnostics.hasErrors, false);
```

`crop: symmetric srcRect maps to the CENTERED window (the class the old formula broke)` — `srcRect: { l: 10000, t: 10000, r: 10000, b: 10000 }` (wl=ht=800 → img 250×187.5, left −25, top −18.75):
```js
assert.ok(html.includes('left:-25px;top:-18.75px;width:250px;height:187.5px'),
  'symmetric crop -> symmetric offsets (the old formula emitted 12.5% — provably not 50%)');
```

`uncropped picture passes through unchanged` — `pictures: [{ rel: 'rIdP1' }]` (no srcRect):
```js
assert.ok(html.includes('width:100%;height:100%;object-fit:fill'), 'uncropped emission unchanged');
assert.ok(!html.includes('height:150px;overflow:hidden'), 'no crop -> no clip on the frame');
```

**(4) RED witness (02-FX4's discipline).** The fix is already committed, so restore the pre-fix file from the fix commit's PARENT (no build — the converter runs from src):

```bash
FIXCOMMIT="$(git log --format=%H -1 --grep='07-FX4')"
git show "${FIXCOMMIT}^:extract/src/render/slide.js" > extract/src/render/slide.js
node --test extract/test/media.test.mjs     # both crop tests FAIL (percentage-positioning emission, no wrapper) — record the lines
git checkout -- extract/src/render/slide.js
```

Record the RED lines in the SUMMARY. If a crop test passes pre-fix, the fixture does not reproduce the defect — grow the crop asymmetry until it fails and record what it took.

**(5)** Commit (fix + rewritten tests, one atomic contract — the old test asserted the wrong behavior and must not survive the fix): `git add extract/src/render/slide.js extract/test/media.test.mjs && git commit -m "fix(07-FX4): exact srcRect crop semantics — window-mapped img replaces the wrong percentage-positioning math (VERIFICATION gap 2)"`.
</action>
<verify>cd "$(git rev-parse --show-toplevel)" && node --test extract/test/media.test.mjs && grep -q '07-FX4' extract/src/render/slide.js && grep -q 'overflow:hidden' extract/src/render/slide.js && ! grep -q 'object-position:' extract/src/render/slide.js && echo SRCRECT-EXACT</verify>
<acceptance_criteria>
- `cropStyle(srcRect, w, h)` emits `position:absolute;left/top/width/height` (2-dp rounding, `Math.max(1,…)` degenerate guard) with `object-fit:fill`; no `object-position:` CSS emission remains in `extract/src/render/slide.js` (the code comment names the removed trick — prose, not an emission)
- `elementBox` appends `;overflow:hidden` to the frame style only when a real (nonzero, non-video, non-deferred) srcRect crop exists; uncropped pictures, videos, and missing/deferred images render exactly as before
- The three media.test.mjs tests pass; the pre-fix RED run of the two crop tests is recorded in the SUMMARY; the full extract sweep stays green (`node --test extract/test/*.test.mjs`, 0 fail)
</acceptance_criteria>
</task>

<task>
<name>Task 2: Re-land the 07-FX2 a:srcRect crop policy — revert the sanctioned revert + rebuild + fixture re-green</name>
<files>vendor/dom-to-pptx/src/index.js, render/test/offslide-export.test.mjs (both restored by the revert), vendor/dom-to-pptx/dist (rebuilt)</files>
<action>
**(1)** Re-land the reviewed crop policy by reverting 07-FX2's revert commit (restores `9ccb645`'s clamp-branch crop + `d5c4202`'s two fixtures byte-exact in one step; the current tree's only intervening vendor change is 07-FX3's shape-emission inset — different block, no conflict):

```bash
git revert --no-edit 4c2fc8d
git commit --amend -m "fix(07-FX4): re-land 07-FX2's a:srcRect crop clamp — the revert's trigger was the converter's broken srcRect mapping, fixed in Task 1 (VERIFICATION gap 2)"
```

(The amend keeps the branch's `(07-*)`-prefix hygiene — the mirror/verify greps `git log d600d94..HEAD` for prefixed commits.)

**(2)** Rebuild the vendor dist: `cd vendor/dom-to-pptx && PUPPETEER_SKIP_DOWNLOAD=1 bun run build`.

**(3)** Re-green the export fixture: run `render/test/offslide-export.test.mjs` under the nix gate — expect 6 tests, 0 fail, 0 skipped: 07-03's three (unbordered/unaffected), 07-FX1's ancestor-clip test (its clamps are text/line items — the image-crop policy does not touch them), and FX2's two restored crop tests (green at `d5c4202`, re-verified: the gradient-bleed crop test asserts exactly one `<a:srcRect`, off/ext at the visible box within 1%, srcRect r/b within ±500 of 30000/52000, stderr `clamped 1`; the in-frame control asserts no srcRect, no warning, authored geometry within 1%). Record any count change with a `(07-FX4)` provenance comment (none expected — the revert-of-revert restores the exact green state 07-FX2-SUMMARY recorded). Note in the SUMMARY: FX2's own RED witness (`AssertionError: expected exactly 1 a:srcRect, found 0`) already proves the fixture reproduces the policy — no re-witness needed for restored code; Task 1's RED covers this plan's new code.

Commit nothing here beyond the revert (the fixtures come back inside it).
</action>
<verify>cd "$(git rev-parse --show-toplevel)/vendor/dom-to-pptx" && PUPPETEER_SKIP_DOWNLOAD=1 bun run build && grep -q "type: 'crop'" src/index.js && grep -q '07-FX2' src/index.js && cd ../.. && grep -q 'gradient-bleed image crops' render/test/offslide-export.test.mjs && nix shell nixpkgs#chromium --command env STEVEDORE_CHROMIUM_PATH=$(command -v chromium) node --test render/test/offslide-export.test.mjs && echo CROP-RELANDED</verify>
<acceptance_criteria>
- `git log -1` shows the `(07-FX4)`-prefixed revert-of-revert; `vendor/dom-to-pptx/src/index.js` carries the crop clamp (`type: 'crop'`, the `(07-FX2…)` comment block) and `render/test/offslide-export.test.mjs` carries FX2's two crop tests — both byte-exact to `9ccb645`/`d5c4202`
- 07-FX3's border inset is untouched (the revert restored only the clamp branch + fixtures); `bun run build` succeeds, dist newer than src
- The fixture file under the nix gate: 6 tests, 0 fail, 0 skipped; bare run: 0 fail, chromium tests SKIP (the committed rule)
</acceptance_criteria>
</task>

<task>
<name>Task 3: Canonical land-e regen + slide-17 restoration + FR-04 sweep + VENDORED.md note + SUMMARY</name>
<files>vendor/dom-to-pptx/VENDORED.md, $MAIN/00-supporting-files/data/land-e-tests/** (regenerated data, not committed), $MAIN/.planning/phases/07-fidelity-residuals/07-FX4-SUMMARY.md</files>
<action>
Run in order (all land-e paths under `$MAIN/00-supporting-files/data/land-e-tests/`; the data tree is gitignored — never commit data files):

**(1) Pre-state (BEFORE any regen — the on-disk pair is the post-07-FX3 witness).** If `/tmp/land-e-fx3/DIFF-REPORT.md` survives, reuse its rows; otherwise re-measure the current pair with the standard diff invocation, `--out /tmp/land-e-fx4-pre`. Record slide 17 (expected 38.27), slide 9 (07-FX3's landed number — read it from `$MAIN/.planning/phases/07-fidelity-residuals/07-FX3-SUMMARY.md`; 9.17 if FX3 landed PARTIAL, ~9.04 if the strip collapsed), deck mean and flagged count — material drift = investigate before proceeding (the deck on disk is the truth).

**(2) Regen with the crop re-landed + the exact converter semantics** (Task 2 rebuilt dist; on a fresh worktree run `scripts/setup-roundtrip.sh` first):

```bash
scripts/roundtrip.sh "$MAIN/00-supporting-files/data/land-e-tests/reference/slides.html" \
  "$MAIN/00-supporting-files/data/land-e-tests/tests"
```

Record the gate output verbatim (mean ≥ 0.70 / min ≥ 0.30 / media survival N/N — the crop keeps the original blip bytes, so survival must stay 15/15; a FAILURE means something structural broke: stop and investigate) and the clip-warning lines verbatim (slide 17 keeps `dropped 0 clamped 4` — the same items clamp, now by crop; slide 9 keeps its 07-03/FX1 counts).

**(3) Post measurement** — the same diff invocation with `--out /tmp/land-e-fx4`; record slide 17's row verbatim (target: back in the 20.8 band — baseline 20.83 / no-clip 20.81; the verify bar is ≤ 21.0), slide 9's row (must hold 07-FX3's verdict — the crop does not touch slide 9: its clamped items are text/shape items), and the per-slide delta table vs the pre state. Every slide except 17 within ± 0.1 pp; a movement elsewhere means the crop changed an in-frame image — debug before proceeding.

**(4) XML + html proofs:**

```bash
python3 -c "
import zipfile
z = zipfile.ZipFile('$MAIN/00-supporting-files/data/land-e-tests/tests/land-e-slides.pptx')
xml = z.read('ppt/slides/slide17.xml').decode()
print('a:srcRect in slide17.xml:', '<a:srcRect' in xml)
"
```

(the crop landed on the canonical deck), plus the deck-wide FR-04 sweep — reuse 07-FX1 Task 3's python3-zipfile loop verbatim — reporting 0 off-slide pairs (expect 327 pairs, unchanged: the crop never authors out-of-bounds geometry). Then the roundtrip-html proof — the window-mapped emission is live for slide 17's two cropped pictures (cropStyle is the only px-dimensioned `object-fit:fill` emission in the converter — the plain path emits `width:100%`):

```bash
grep -n 'width:[0-9.]*px;height:[0-9.]*px;object-fit:fill' \
  "$MAIN/00-supporting-files/data/land-e-tests/tests/land-e-roundtrip.html"
```

(expect exactly 2 lines; record them verbatim — the left picture re-derives as `width:640px;height:831.23px` at `left:0px;top:-85.61px`, the right as `width:1174.31px;height:660px` at `left:0px;top:0px` — the reference's own cover layout, now in the roundtrip html).

**(5) Decision rule if slide 17 is NOT restored (> 21.0):** (a) if `<a:srcRect` is absent from slide17.xml, the policy did not fire — debug the clamp branch first (item image-typed? rotated? which branch took the mutation?); (b) if srcRect is present, inspect the roundtrip html's slide-17 picture emission first (is the window-mapped img there? are the offsets the Task 1 math predicts?) — a wrong emission is a converter bug, debug it; (c) if the emission is exact and the render still diverges, revert the Task 2 re-land per the regression law (07-04/FX2 precedent: a lever that cannot win its canonical target is reverted and recorded, never left in) — a new `(07-FX4)`-prefixed revert commit restoring the post-07-FX3 vendor src — and KEEP Task 1's converter fix (it is a pure correctness fix for any srcRect-bearing deck — PowerPoint decks author srcRect routinely — and provably a no-op on a srcRect-free deck: re-regen after the revert and record the rows bit-identical to the pre state). Record the attempt, the numbers, and the standing decision point (user acceptance of the +17.4 pp flagged-floor trade vs a new lever) — the gap's own alternative. Never paper over a failed measurement.

**(6) VENDORED.md note** — append under 07-FX3's divergence note, matching its format:

```
### 07-FX4 (phase 07-fidelity-residuals fix loop): a:srcRect crop RE-LANDED — vendor-direct

07-FX2's crop policy (clamped image items crop via pptxgenjs
sizing:{type:'crop'} / <a:srcRect>, authored w/h preserved) is re-landed by
reverting 07-FX2's revert (4c2fc8d): the revert's trigger — land-e slide 17
stuck at 26.54% vs the 20.81% no-clip control — was NOT the crop; it was the
roundtrip converter's broken srcRect->object-position math (the window
rendered shifted), fixed in extract/src/render/slide.js in the same plan
(07-FX4 Task 1 — this repo's code, not the vendor fork). Rotated images and
non-image items keep the resize clamp. VERIFICATION gap 2. Fork sync
DEFERRED as 07-03 records. Fixture: the gradient-bleed crop tests in
render/test/offslide-export.test.mjs; canonical evidence: land-e slide 17.
```

Commit the VENDORED.md change: `git add vendor/dom-to-pptx/VENDORED.md && git commit -m "docs(07-FX4): VENDORED.md — a:srcRect crop re-landed, root cause recorded (VERIFICATION gap 2)"`.

**(7) SUMMARY** — write `$MAIN/.planning/phases/07-fidelity-residuals/07-FX4-SUMMARY.md` (main checkout, outside the worktree — the one sanctioned cross-tree write; write it, NEVER commit it — the gate owns its commit). Frontmatter keys exactly: status (complete|blocked) / duration / key-files (created + modified, worktree-relative) / requirements-completed / key-decisions / deviations; the body carries the task-commit hashes from the worktree's git log, the pre/post tables (slide 17 restored; slide 9 holding), the srcRect + roundtrip-html proofs, the RED witness lines, the corrected root-cause diagnosis (converter cropStyle, with the symmetric-crop arithmetic — LibreOffice was never in the loop), the per-slide delta table, and the verdict (RESTORED / REVERTED with the numbers and the recorded follow-up).
</action>
<verify>ls /tmp/land-e-fx4/DIFF-REPORT.md && python3 -c "
import sys, zipfile
row = [l for l in open('/tmp/land-e-fx4/DIFF-REPORT.md') if l.startswith('| 17 |')][0]
pct = float(row.split('|')[2])
z = zipfile.ZipFile('$MAIN/00-supporting-files/data/land-e-tests/tests/land-e-slides.pptx')
xml = z.read('ppt/slides/slide17.xml').decode()
print('slide 17:', pct, '% · a:srcRect in slide17.xml:', '<a:srcRect' in xml)
sys.exit(0 if (pct <= 21.0 and '<a:srcRect' in xml) else 1)
" && grep -q '07-FX4' "$(git rev-parse --show-toplevel)/vendor/dom-to-pptx/VENDORED.md" && grep -qE 'slide 17' "$MAIN/.planning/phases/07-fidelity-residuals/07-FX4-SUMMARY.md" && echo SLIDE17-RESTORED</verify>
<acceptance_criteria>
- Slide 17 restored to the 20.8% band (≤ 21.0; baseline 20.83 / no-clip 20.81) with `<a:srcRect` present in slide17.xml and the window-mapped emission in the roundtrip html — or the Task 3 revert path taken with the attempt, the numbers, and the decision point recorded (never a silent pass)
- Every other slide within ± 0.1 pp of the pre state; slide 9 holds 07-FX3's verdict; the deck-wide FR-04 sweep reports 0 off-slide pairs (327 expected, count recorded); media survival 15/15 in the gate output
- VENDORED.md carries the 07-FX4 divergence note (crop re-landed, root cause, deferred sync); commits are `(07-FX4)`-prefixed; data files not committed; STATE.md/ROADMAP.md untouched; the SUMMARY is written to `$MAIN/.planning/phases/07-fidelity-residuals/07-FX4-SUMMARY.md`, never committed
</acceptance_criteria>
</task>

## Verification

Before declaring this plan complete:

- [ ] Task 1–3 verify commands pass from the worktree root with `MAIN` exported (SRCRECT-EXACT, CROP-RELANDED, SLIDE17-RESTORED)
- [ ] `node --test extract/test/*.test.mjs` and `node --test render/test/*.test.mjs` green: bare (0 fail, chromium tests SKIP per the committed rule) and nix-gated (0 fail, 0 skipped in the touched files)
- [ ] land-e slide 17 back in its 20.8% baseline band with the srcRect proof in slide17.xml and the window-mapped emission in the roundtrip html; slide 9 and every other slide stable ± 0.1 pp — or the revert recorded with the numbers and the decision point
- [ ] FR-04's bounds contract holds deck-wide (0 off-slide, count recorded) and media survival stays 15/15 — the crop constrains geometry and never breaks the byte-exact media contract
- [ ] VENDORED.md records the re-land + root cause; 07-FX4-SUMMARY.md written to `$MAIN/.planning/phases/07-fidelity-residuals/07-FX4-SUMMARY.md` (write-only — the gate commits it); no STATE.md/ROADMAP.md/data files touched
