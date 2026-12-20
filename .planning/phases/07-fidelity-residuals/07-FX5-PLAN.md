---
issue: "#157"
wave: 9
depends_on: []
target: master
fixes: 07-03
---

# Plan 07-FX5: Sub-px roundtrip geometry + the font-floor re-open — fractional-px converter emission, metric-true mono substitution, land-e slide 9 into the siblings' band

**Objective:** Close VERIFICATION.md round-3 gap 1 (FR-04 partial): land-e slide 9 measures 8.93% ok — FLAGGED retired, the y693–719 stray ink gone, wins on 8/10/11 — but the requirement's numeric clause still fails: "falls from 12.41% flagged into its siblings' **5–8% band**" (REQUIREMENTS.md:12; ROADMAP criterion 4) at 8.93 > 8.0, and no user accept record exists anywhere in the planning tree. The user has chosen the fix-plan route and explicitly re-opened CONTEXT decision 4's font floor for this round. The gap's decomposition (07-FX3-SUMMARY, re-verified round 3 — bands sum exactly to 81,426): mono-glyph floor 70,227 px = 7.70% + panel top/bottom border class 3,413 px (converter-leg integer-px quantization, worth ≈ 0.37 pp) + panel chrome/fade ≈ 7,786 px. This plan attacks both levers the gap names, in dependency order. **(a) The converter sub-px geometry lever** — `extract/src/pptx/slide.js:23` quantizes every authored rect to integer px (`Math.round(emu/9525)`): it ate 07-FX3's half-stroke inset (the panel-bottom stroke re-centered at 691.0 instead of the authored 691.49 → the surviving 585-px strip and the 2,338-px top-border class) and shifts every `.pp-el` text box up to 0.5 px off its authored position — the glyph floor's position component, which FX3's font-attributed accounting never examined. Fix: 2-dp fractional px end-to-end (parse, emission, SVG viewport) — the recorded cap for the border class alone is ≈ 8.56%; the text-position effect is measured, not promised. **(b) The font-floor re-open the user authorized** — the roundtrip's mono runs render through a different font-family chain than the reference: slides.html's code rule resolves `--fontStack-monospace` = `ui-monospace, SFMono-Regular, SF Mono, Menlo, Consolas, Liberation Mono, monospace`; the export leg maps the leading token to pptx `Consolas` (×326 on slide 9); the converter re-renders those runs as `'Consolas', 'Liberation Mono', 'Courier New', monospace` — an invented chain that never walks the reference's stack. Whether the two chains resolve to the same actual font in THIS chromium is unmeasured: 07-FX3's A/B probed the fontconfig CLI layer (fc-match Consolas → Hack, fc-match monospace → Hack), while the repo's own committed 02-FX9 probe measured this exact chromium build resolving family names differently (Consolas ≠ monospace ≠ sans for the same string). The lever: an in-chromium A/B probe (02-FX9's method, same build + launch flags as both sides' renders) decides; if the chains diverge, the **metric-true mono substitution** lands — the converter's mono emission walks the reference's own class stack, host-agnostically (no host font name baked in; the walk can only move the roundtrip toward the reference's rendering); if they collide, the measured no-op is recorded — decision 4's re-open answered by measurement either way. **SUCCESS bar = the requirement's own clause: slide 9 ≤ 8.0%, into the band**, under the phase's regression law (no slide moves ± 0.1 pp except slide 9's improvement — 07-04 precedent; understood improvements are recorded wins, FX3's 8/10/11 precedent; a real regression reverts the lever that caused it, byte-exact), with the honest-verdict PARTIAL/accept-record discipline if the bar still cannot be reached.

**Standing facts (verified at plan time; this machine, on top of 07-01…07-06 + 07-FX1…FX4 — the verified post-state, implement branch tip):**
- Executor works in the phase's ONE implement worktree — branch `shippedd/implement/phase-07-fidelity-residuals` @ `159a825`, clean. ALL commands run from that worktree root (`02-worktrees/shippedd/implement/phase-07-fidelity-residuals` under the main checkout). The worktree has NO `.planning/` — export `MAIN=~/Documents/development_projects/progressEdd_projects/stevedore` (main checkout; SUMMARY files + the land-e and deck-vs-pdf data trees live there). Commit prefix `(07-FX5)`. Do not touch `STATE.md`/`ROADMAP.md`. **Landing state (verified):** PR #152 was MERGED by the user — a true merge; origin/master tip `f168663`, and the branch's commits are ancestors of master. This plan's commits build on the branch tip `159a825` in the SAME worktree; landing afterwards is the user's hand-merge ("we can always re open the pr and merge") — the executor NEVER merges, pushes, or PRs; the orchestrator owns landing. **No vendor change in this plan** — both levers are converter-side (`extract/src/`), so NO `VENDORED.md` note (the fork-sync record stands as 07-03/FX4 left it) and NO `bun run build` (the dist at `159a825` is current; `scripts/roundtrip.sh` refuses an empty dist — only a fresh worktree needs `scripts/setup-roundtrip.sh` once, SETUP-OK). `gh-mirror.sh`/`.agents/` are absent from the worktree — mirror progress flips run from `$MAIN` (07-FX1's recorded precedent; never-block).
- The renderer chain (verified in `scripts/roundtrip.sh`): html → pptx (`export/html-to-pptx.sh`, dom engine — byte-stable) → html (`extract/pptx-to-html.js`, OUR converter) → PNGs of BOTH sides via `render/export-slides.mjs` in ONE chromium → `scripts/compare-decks.mjs` (gates mean ≥ 0.70 / min ≥ 0.30 / media survival N/N — word-Jaccard + media fingerprints, blind to CSS). **LibreOffice/PowerPoint is not in the loop** (07-FX4's standing fact) — so pptx-side font EMBEDDING (`p:embeddedFontLst`) cannot touch the measured floor: only the chromium render of the converter's html paints the diff. `render/export-slides.mjs` launches chromium with `--force-color-profile=srgb --hide-scrollbars --disable-lcd-text --font-render-hinting=none` at viewport 1280×720 / deviceScaleFactor 1, and its capture-mode flatten neutralizes the converter's fit-scaler (`.pp-slide{transform:none!important;margin:0!important}`) and the Marp viewer chrome — both sides render as plain 1280×720 boxes with unhinted grayscale text AA. Determinism never promises byte-identical PNGs across runs (chromium AA may jitter) — never gate on byte equality; the ± 0.1 pp law absorbs it.
- The geometry seam (verified in the worktree's src; line numbers drift — the greppable anchors are the names): `extract/src/pptx/slide.js:23` `const px = (emu) => Math.round(emu / EMU_PER_PX);` (`EMU_PER_PX = 9525`) feeds `geomOf` (every sp/pic/cxnSp/graphicFrame `a:off`/`a:ext` → the frozen element contract `geom {x,y,w,h px}`) and `inheritPlaceholderGeometry`; group children round once at emission (05-03): `withTf`'s `el.geom = { x: Math.round(m.x / EMU_PER_PX), … }` and `groupElements`' wrapper `rect = { x: Math.round(r.x / EMU_PER_PX), … }`. Emission: `extract/src/render/slide.js` `elementBox` writes raw numbers — `left:${g.x - (off?.x ?? 0)}px;top:…;width:${g.w}px;height:${g.h}px` — and `renderElements`' rotated-group wrapper the same; `extract/src/render/shape.js` derives the geometry-SVG viewport `vw = Math.max(w, 1, Math.ceil(ext.maxX))` — the ceil is harmless while boxes are integer (a closed preset's path touches the box edges, so ceil(ext) ≤ box) but would grow a fractional box's viewport past the box by up to 1 px, re-quantizing the very geometry this lever recovers. The text path rides the same seam: each pptx text box renders as one `.pp-el` box (land-e slide 9's code region today: `left:48px;top:134px;width:558px;height:59px`, `left:48px;top:193px;width:558px;height:12px`, … — `land-e-roundtrip.html:276+`) holding `<p style="margin:0;font-size:9.57px;line-height:11.68px…">` — the glyph origins move with the box.
- The font seam + the evidence chain (all verified by grep at plan time): the reference's code rule resolves `--fontStack-monospace`, defined in slides.html's head as `ui-monospace, SFMono-Regular, SF Mono, Menlo, Consolas, Liberation Mono, monospace` (grep the literals `--fontStack-monospace:ui-monospace, SFMono-Regular, SF Mono, Menlo, Consolas, Liberation Mono, monospace` — line 1 defines, line 10 uses `font-family:var(--fontStack-monospace, ui-monospace…`); the per-slide `data-style`'s `section.side-diff pre` sets size/line-height/overflow only, no font-family. The export leg maps the computed stack's leading token `ui-monospace` → pptx `Consolas` (`vendor/dom-to-pptx/src/utils.js` `UI_TYPEFACE_MAP`, `getTextStyle`'s `style.fontFamily.split(',')[0]` — slide 9 carries Consolas ×326 + `-apple-system` ×3, 07-FX3-SUMMARY's probe); the pptx itself is therefore CORRECT for PowerPoint (a real face, the map's whole point) and stays untouched. The converter re-renders those runs via `extract/src/render/fonts.js` `fontFamily()` — the MONO_FACES branch emits `'Consolas', 'Liberation Mono', 'Courier New', monospace` (recorded verbatim in `land-e-roundtrip.html:280+`, at 9.57px). **No `@font-face` and no webfont `<link>` exists in either deck** (grepped) — both sides resolve purely through the host's fonts in the same chromium. The committed 02-FX9 probe (fonts.js's header comment) measured THIS nix chromium resolving `ui-monospace` → nothing ("iiiwww" 45.3px = the sans default), `monospace` 47.0, `Consolas` 57.8 — family names are resolution-sensitive in the rendering browser, and fc-match's answers (Consolas → Hack, monospace → Hack — 07-FX3-SUMMARY) are the CLI layer, not the browser's: whether the reference's stack and the converter's chain collide in the render is exactly what Task 2's probe measures.
- The land-e slide-9 record (07-FX3-SUMMARY, re-verified round 3): row `| 9 | 8.93 | 81426 | 911800 | ok |`; siblings 7/8/10/11 at 8.11/6.50/5.61/4.33; slide 17 = 20.40 FLAGGED (07-FX4's, bar ≤ 21.0); deck mean 12.06, flagged 4. Decomposition bands (full-width red-px counts, mask `r > 140 && r - max(g,b) > 60` on `09-diff.png`): y0–95 2,684 / y96–97 2,338 / y98–133 2,321 / y134–159 2,072 / y160–675 **70,227** / y676–690 709 / y691–692 1,075 (585 at the 07-FX1 comparand x42–626) / y693–719 0 — sum 81,426 ✓. FX3's strip diagnosis: the pptx authors the inset rect correctly (panel bottom 691.49 px), the converter's `Math.round` lands the stroke center at 691.0 → row 691 at ~50% coverage where the reference draws one crisp row; the same mechanism at the panel top (y96–97, 2,338 px). Recorded lever cap: retiring the border class ≈ 3,413 px ≈ 0.37 pp → ≈ 8.56%.
- The controls (phase record; /tmp may be wiped — every task re-derives): pre-state = the on-disk pair, the post-07-FX4 witness (`/tmp/land-e-fx4/` or `/tmp/land-e-verify3/` if either survives — rows identical apart from the header); slide-9 SUCCESS bar ≤ 8.0 (the requirement's band top), debug trigger > 9.2 (FX3's — never a verdict); slide 17 holds 20.40 ± 0.1 (bar ≤ 21.0); strip comparand x42–626 y691–692 (585 today, collapse target < 100); the FR-04 deck-wide sweep expects 327 pairs / 0 off-slide; the roundtrip gates (mean ≥ 0.70 / min ≥ 0.30 / media survival 15/15) and the clip-warning lines are export-leg outputs — the vendor is untouched, so expect them unchanged (slide 9 `dropped 20 clamped 1`, slide 17 `dropped 0 clamped 4`).
- Canonical land-e loop + diff controls (from 07-03, unchanged; FX1–FX4 reuse verbatim): source `$MAIN/00-supporting-files/data/land-e-tests/reference/slides.html`; outputs under `$MAIN/00-supporting-files/data/land-e-tests/tests/` (regen via `scripts/roundtrip.sh <src> <outdir>`). Diff: `python3 "$MAIN/02-worktrees/image-diff-net/slide_diff.py" --html-dir …/tests/exports/roundtrip --pdf-dir …/tests/exports/reference --html-pattern '{n:02d}.png' --pdf-pattern '{n:02d}.png' --out /tmp/<tag>` (defaults tolerance 16 / threshold 9.0; rows `| n | score | differing | counted | status |`; `read_png(bytes) -> (w, h, rows of RGB tuples)` importable). The deck-wide FR-04 sweep: python3+zipfile over `ppt/slides/slideN.xml` `<a:off>`/`<a:ext>` pairs vs 12192000×6858000 EMU. Chromium AA jitter is real but sub-threshold.
- The Day-gate exposure (FR-05, CONTEXT decision 6): unlike 07-FX3 (export-leg only, invisible to the Day decks) and 07-FX4 (srcRect-gated, provably a no-op on srcRect-free decks), lever (a) re-rounds EVERY element rect on EVERY converted deck — the scrambled-formatting Day1–4 gates ride the same converter, so their recorded artifacts (07-05-SUMMARY: day1 11.28%/flagged 20, day2 9.96%/13, day3 9.84%/11, day4 10.78%/13; flagged sets day1 {3,4,5,6,7,8,10,11,12,13,14,16,17,18,19,20,21,22,24,25}, day2 {2,3,4,6,7,9,11,12,13,14,15,16,17}, day3 {3,4,5,6,7,8,9,10,11,13,14}, day4 {2,3,4,5,6,7,8,9,11,12,13,14,15}) go stale the moment lever (a) lands. Task 3 therefore re-runs all four gates into FRESH `dayN-fx5` dirs (never overwrite the recorded `p07/` artifacts): convert → capture under nix chromium → diff vs the untouched `pdf/dayN` witnesses (`page-{n:02d}.png` pattern); contract: no page newly flagged (FR-05's own clause) and no deck mean rising.
- Fixtures (extract/test conventions, verified): `render(spec)` = `convert(buildDeck(spec))`; the deck lib authors `a:off x="${entry.x ?? 838200}"` / `a:ext cx="${entry.cx ?? …}"` straight from the spec (custom EMU supported). Geometry-pinned asserts use exact-9525-multiple EMU (layers.test.mjs's 1504950/6457950 = 158/678 px — byte-identical under 2-dp) EXCEPT groups.test.mjs's (05-03) sub-pixel-scale test, whose authored child maps to 1428500/952000 EMU = 149.97/99.95 px and is pinned as `left:150px…width:100px` (Math.round today) — that ONE assert updates under lever (a) with `(07-FX5)` provenance, the single pre-declared sweep change. `render-text.test.mjs` carries the 02-FX9 font-stack tests (`:244` pins `'Consolas', 'Liberation Mono', 'Courier New', monospace`; `:230` pins the literal-ui-monospace `UI_MONO_STACK` — the literal keyword path is untouched by this plan). media.test.mjs's fractional values are cropStyle's own (07-FX4, untouched).
- Environment: bun only (`npm`/`npx` NOT installed); Node v24 glob form `node --test extract/test/*.test.mjs` / `node --test render/test/*.test.mjs`; chromium via `nix shell nixpkgs#chromium` + `STEVEDORE_CHROMIUM_PATH`; `PUPPETEER_SKIP_DOWNLOAD=1` everywhere; python3 present; fc-match via fontconfig (`nix shell nixpkgs#fontconfig` if the bare binary is absent); playwright is vendored under `vendor/PPTX2HTML` (load it exactly like export-slides.mjs does: `createRequire(resolve(process.cwd(), 'vendor/PPTX2HTML/package.json'))('playwright')`, run from the worktree root); `unzip`/`file` absent — pptx inspection via python3+zipfile.

## Tasks

<task>
<name>Task 1: Lever (a) — fractional-px geometry end-to-end (2-dp parse + 2-dp emission + SVG viewport tracks the box) + fixture + regen-A measurement</name>
<files>extract/src/pptx/slide.js, extract/src/render/slide.js, extract/src/render/shape.js, extract/test/render-shape.test.mjs, extract/test/groups.test.mjs, $MAIN/00-supporting-files/data/land-e-tests/** (regenerated data, not committed)</files>
<action>
**(0) Pre-state (BEFORE any regen — the on-disk pair is the post-07-FX4 witness).** If `/tmp/land-e-fx4/DIFF-REPORT.md` (or `/tmp/land-e-verify3/`) survives, reuse its rows; otherwise re-measure the current pair with the standard diff invocation, `--out /tmp/land-e-fx5-pre`. Record slide 9 (expected `8.93 / 81,426 / ok`), slide 17 (20.40 FLAGGED), deck mean (12.06), flagged (4) — material drift means the pair moved since; investigate before proceeding.

**(1)** In `extract/src/pptx/slide.js`, replace the helper at ~:20-23:

```js
const EMU_PER_PX = 9525;
// (07-FX5, VERIFICATION gap 1) 2-dp fractional px: the authored EMU carry
// sub-pixel geometry — the export leg's 07-FX3 half-stroke border insets
// (land-e slide 9's panel: top 97.07, height 594.42, bottom 691.49 px) and
// every fractional text line-box rect — and Math.round(emu/9525) quantized
// them to integer px: the roundtrip re-centered the panel-bottom stroke at
// 691.0 instead of the authored 691.49, rendering row 691 at ~50% coverage
// where the reference draws one crisp row (07-FX3-SUMMARY's border class,
// 3,413 px ≈ 0.37 pp), and every .pp-el text box sat up to 0.5 px off its
// authored position (the glyph floor's position component). The (05-03)
// round-once-at-emission policy is unchanged — the rounding grain refines
// from 1 px to 0.01 px.
const px = (emu) => Math.round((emu / EMU_PER_PX) * 100) / 100;
```

and route the two group-emission rounding sites through it — in `withTf`:

```js
  el.geom = {
    x: px(m.x), y: px(m.y), w: px(m.w), h: px(m.h),
    rot: el.geom.rot,
  };
```

and in `groupElements`:

```js
  const rect = {
    x: px(r.x), y: px(r.y), w: px(r.w), h: px(r.h),
  };
```

`geomEmuOf`, `applySteps`, `groupTransform`, `finishImage` (srcRect per-mille), and the placeholder-inheritance call sites are untouched — they already flow through `px`/EMU floats and inherit the new grain.

**(2)** In `extract/src/render/slide.js`, add the emission formatter at module scope (next to `cropStyle`):

```js
// (07-FX5, VERIFICATION gap 1) 2-dp px emission: geom now carries fractional
// px (pptx/slide.js's px helper), and the box arithmetic (SmartArt off
// subtraction, group bbox fallbacks) can leave float tails (97.49 − 42.37 =
// 55.120000000000005) — round every emitted dimension to 2 dp so the html
// stays stable and the sub-px geometry survives exactly.
const fmt = (v) => Math.round(v * 100) / 100;
```

then use it in `elementBox`'s box style:

```js
  let style = `left:${fmt(g.x - (off?.x ?? 0))}px;top:${fmt(g.y - (off?.y ?? 0))}px;width:${fmt(g.w)}px;height:${fmt(g.h)}px`;
```

and in `renderElements`' rotated-group wrapper:

```js
    out.push(`  <div class="pp-group" style="position:absolute;left:${fmt(x)}px;top:${fmt(y)}px;width:${fmt(w)}px;height:${fmt(h)}px;transform:rotate(${el.groupRot / 60000}deg);transform-origin:center">` +
```

`cropStyle` already formats 2-dp itself (07-FX4) — untouched.

**(3)** In `extract/src/render/shape.js`, replace the viewport derivation — the line `const vw = Math.max(w, 1, Math.ceil(ext.maxX)), vh = Math.max(h, 1, Math.ceil(ext.maxY));` becomes:

```js
  // (07-FX5, VERIFICATION gap 1) the viewport tracks the (now fractional)
  // box exactly: the Math.ceil on the path extent was harmless while boxes
  // were integer (a closed preset's path touches the box edges, so
  // ceil(ext) <= box) but would grow a fractional box's viewport past the
  // box by up to 1 px, re-quantizing the very geometry this lever recovers.
  // Integer boxes and the (05-01) degenerate clamp are byte-identical (their
  // path extents are integers); the (06-02) bracket class keeps its
  // over-extent viewport.
  const vw = Math.max(w, 1, ext.maxX), vh = Math.max(h, 1, ext.maxY);
```

**(4) Fixture — `extract/test/render-shape.test.mjs`** (reuse the file's `render`/`buildDeck` helpers verbatim), one new test:

```js
test('fractional-px geometry survives emission — VERIFICATION gap 1 (07-FX5)', () => {
  // 924892/9525 = 97.07 px; 5661851/9525 = 594.42 px — the 07-FX3
  // half-stroke-inset class (authored bottom 691.49): integer-px rounding
  // re-centered the stroke at 691.0; 2-dp emission reproduces the rect.
  const { html, diagnostics } = render({
    masters: [{}],
    slides: [{
      texts: [{
        text: 'panel', geom: 'roundRect', fill: 'F7F8F9',
        line: { w: 9525, color: '999999' },
        x: 924892, y: 924892, cx: 5661851, cy: 5661851,
      }],
    }],
  });
  assert.ok(html.includes('left:97.07px;top:97.07px;width:594.42px;height:594.42px'),
    'the .pp-el box carries the authored fractional rect');
  assert.ok(html.includes('width="594.42" height="594.42"'),
    'the geometry SVG viewport tracks the fractional box (the old Math.ceil grew it to 595)');
  assert.equal(diagnostics.hasErrors, false);
});
```

**(5) RED witness (02-FX4's discipline — the fixture must reproduce the class).** The fix is already committed, so restore the pre-fix files from the fix commit's PARENT (the converter runs from src — no build):

```bash
FIXCOMMIT="$(git log --format=%H -1 --grep='fractional-px converter geometry')"
git show "${FIXCOMMIT}^:extract/src/pptx/slide.js" > extract/src/pptx/slide.js
git show "${FIXCOMMIT}^:extract/src/render/slide.js" > extract/src/render/slide.js
git show "${FIXCOMMIT}^:extract/src/render/shape.js" > extract/src/render/shape.js
node --test extract/test/render-shape.test.mjs   # the new test FAILS — record the lines
git checkout -- extract/src/pptx/slide.js extract/src/render/slide.js extract/src/render/shape.js
```

Pre-fix both asserts fail (`left:97px…width:594px`, `width="594" height="594"` — Math.round(97.0701)=97, Math.round(594.4206)=594). If a test passes pre-fix, the fixture does not reproduce the class — grow the fractional offset until it fails and record what it took.

**(6) Sweep guard + commits.** Run `node --test extract/test/*.test.mjs`. Expected: exactly ONE assert changes — groups.test.mjs's (05-03) sub-pixel-scale test (`left:150px;top:150px;width:100px;height:100px` → `left:149.97px;top:149.97px;width:99.95px;height:99.95px` — the authored truth, 1428500/952000 EMU; update its comment to "→ 149.97 px emitted at 2-dp (07-FX5)") with an `(07-FX5)` provenance comment; every other geometry-pinned assert uses exact-9525-multiple EMU and stays byte-identical. Any OTHER movement: investigate before proceeding (an unexpected assert change means a fractional path this plan did not pre-declare). Commit the fix, then the tests:

```bash
git add extract/src/pptx/slide.js extract/src/render/slide.js extract/src/render/shape.js
git commit -m "fix(07-FX5): fractional-px converter geometry — 2-dp parse + emission, SVG viewport tracks the box (VERIFICATION gap 1)"
git add extract/test/render-shape.test.mjs extract/test/groups.test.mjs
git commit -m "test(07-FX5): fractional-geometry fixture + the (05-03) sub-pixel assert at 2-dp (VERIFICATION gap 1)"
```

**(7) Regen-A + measurement (lever (a) ALONE — lever (b) is not yet touched):**

```bash
scripts/roundtrip.sh "$MAIN/00-supporting-files/data/land-e-tests/reference/slides.html" \
  "$MAIN/00-supporting-files/data/land-e-tests/tests"
```

Record the gate output verbatim (mean ≥ 0.70 / min ≥ 0.30 / media survival 15/15 — a gate FAILURE means something structural broke: stop and investigate, never paper over) and the clip-warning lines verbatim (unchanged counts expected — the vendor is untouched: slide 9 `dropped 20 clamped 1`, slide 17 `dropped 0 clamped 4`). Then the diff, `--out /tmp/land-e-fx5-a`, and:

```bash
python3 -c "
import sys
sys.path.insert(0, '$MAIN/02-worktrees/image-diff-net')
from slide_diff import read_png
w, h, rows = read_png(open('/tmp/land-e-fx5-a/09-diff.png', 'rb').read())
n = sum(1 for y in (691, 692) for x in range(42, 627)
        if rows[y][x][0] > 140 and rows[y][x][0] - max(rows[y][x][1], rows[y][x][2]) > 60)
row = [l for l in open('/tmp/land-e-fx5-a/DIFF-REPORT.md') if l.startswith('| 9 |')][0]
pct = float(row.split('|')[2])
print('slide 9:', pct, '% · strip red px (x42-626, y691-692):', n)
"
```

plus the band decomposition (07-FX3's bands verbatim — y0-95 / y96-97 / y98-133 / y134-159 / y160-675 / y676-690 / y691-692 / y693-719, full width, same mask) and the per-slide delta table:

```bash
python3 -c "
def rows(p):
    out = {}
    for l in open(p):
        c = [x.strip() for x in l.split('|')]
        if len(c) > 5 and c[1].isdigit():
            out[int(c[1])] = (float(c[2]), int(c[3]))
    return out
pre, post = rows('/tmp/land-e-fx5-pre/DIFF-REPORT.md'), rows('/tmp/land-e-fx5-a/DIFF-REPORT.md')
for n in sorted(pre):
    p0, d0 = pre[n]; p1, d1 = post.get(n, (0, 0))
    print(f'{n:>3}  {p0:>6.2f} -> {p1:>6.2f}  D {p1-p0:+.2f} pp  ({d0} -> {d1} px)' + (' *' if abs(p1-p0) > 0.1 else ''))
"
```

Targets, with the honest-verdict discipline: **strip < 100** (collapsed — the quantization mechanism retired; a miss is a recorded deviation with the mechanism re-diagnosed, never a silent pass); slide 9 ≤ 9.2 at this checkpoint (FX3's debug trigger — fractional emission cannot raise the score; investigate before proceeding if it does); the glyph-floor band (y160–675) delta is THE mechanism-extension measurement — FX3's accounting attributed all 70,227 px to fonts; if any of it was integer-px text positions, it moves here — recorded either way, promised nowhere. The law at this checkpoint: any non-9 slide moving > 0.1 pp is investigated NOW (understood improvement = recorded win, FX3's 8/10/11 precedent; a real regression > 0.1 pp, or a rising deck mean = revert lever (a) per 07-04's law — `git revert` the two Task-1 commits, re-regen, record the rows returning to the pre state — and the plan continues with lever (b) alone; Task 3's ladder then measures (b) only).
</action>
<verify>cd "$(git rev-parse --show-toplevel)" && node --test extract/test/*.test.mjs && grep -q 'fractional-px geometry survives emission' extract/test/render-shape.test.mjs && grep -q '07-FX5' extract/src/pptx/slide.js && grep -q 'const fmt' extract/src/render/slide.js && ! grep -q 'Math.ceil(ext' extract/src/render/shape.js && grep -q 'Math.max(w, 1, ext.maxX)' extract/src/render/shape.js && ls /tmp/land-e-fx5-a/DIFF-REPORT.md && echo GEOMETRY-SUBPX</verify>
<acceptance_criteria>
- `px` rounds to 2-dp; `withTf`/`groupElements` route through it; `elementBox` and the rotated-group wrapper emit via the 2-dp `fmt`; the shape-SVG viewport tracks the box (`Math.max(w, 1, ext.maxX)` — no ceil)
- The fractional-geometry fixture passes and its pre-fix RED run is recorded; the (05-03) sub-pixel assert updates with `(07-FX5)` provenance; the full extract sweep is green (0 fail, no other assert changes)
- The land-e regen gates PASS (mean ≥ 0.70 / min ≥ 0.30 / media 15/15); the clip-warning counts are unchanged; the strip measurement, band decomposition, and per-slide delta table are recorded (worktree notes, carried into the Task 3 SUMMARY)
- The strip is collapsed (< 100 red px at x42–626 y691–692 vs 585) or the miss is recorded with the mechanism re-diagnosed; slide 9 ≤ 9.2 (above that = debug trigger, investigate); slide 17 within ± 0.1 pp of 20.40; every non-9 movement > 0.1 pp investigated — a real regression reverts lever (a) per the law and is recorded
</acceptance_criteria>
</task>

<task>
<name>Task 2: Lever (b) — the font-floor re-open: in-chromium mono A/B probe + metric-true class-stack substitution (conditional land) + fixture + regen-B</name>
<files>extract/src/render/fonts.js, extract/test/render-text.test.mjs (both only if the probe diverges), /tmp/fx5-probe/probe.mjs (scratch — never committed)</files>
<action>
**(1) The probe — 02-FX9's method at the rendering layer.** Run from the worktree root:

```bash
mkdir -p /tmp/fx5-probe
cat > /tmp/fx5-probe/probe.mjs <<'EOF'
// (07-FX5, VERIFICATION gap 1) in-chromium mono-family resolution probe —
// 02-FX9's method (fonts.js's committed probe comment), run in the SAME
// chromium build + launch flags render/export-slides.mjs uses for BOTH
// sides of the land-e diff. fc-match (07-FX3's A/B layer) answers what the
// fontconfig CLI substitutes; this probe answers what the RENDERING BROWSER
// resolves per family name — the only layer that paints the diff.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
const { chromium } = createRequire(resolve(process.cwd(), 'vendor/PPTX2HTML/package.json'))('playwright');
const STACKS = [
  ['reference-slides.html', 'ui-monospace, SFMono-Regular, SF Mono, Menlo, Consolas, Liberation Mono, monospace'],
  ['roundtrip-today', "'Consolas', 'Liberation Mono', 'Courier New', monospace"],
  ['single:ui-monospace', 'ui-monospace'],
  ['single:SFMono-Regular', 'SFMono-Regular'],
  ['single:SF Mono', 'SF Mono'],
  ['single:Menlo', 'Menlo'],
  ['single:Consolas', 'Consolas'],
  ['single:Liberation Mono', "'Liberation Mono'"],
  ['single:Courier New', "'Courier New'"],
  ['generic:monospace', 'monospace'],
  ['generic:sans-serif', 'sans-serif'],
];
const STRINGS = ['iiiwww', 'MMMMWWWW0000', 'il1|0Oo'];
const SIZES = [16, 9.57];
const body = STACKS.map(([, fam], i) =>
  SIZES.map((sz, j) =>
    `<div style="font-family:${fam};font-size:${sz}px;white-space:nowrap">` +
    STRINGS.map((s, k) => `<span id="s${i}-${j}-${k}">${s}</span>`).join('') + `</div>`).join('')).join('');
const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{margin:0}</style></head><body>${body}</body></html>`;
const browser = await chromium.launch({
  executablePath: process.env.STEVEDORE_CHROMIUM_PATH,
  args: ['--force-color-profile=srgb', '--hide-scrollbars', '--disable-lcd-text', '--font-render-hinting=none'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.setContent(html, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const widths = await page.evaluate(() => {
    const out = {};
    for (const el of document.querySelectorAll('span[id]')) out[el.id] = el.getBoundingClientRect().width;
    return out;
  });
  for (const [i, [label]] of STACKS.entries())
    for (const [j, sz] of SIZES.entries())
      console.log(`${label.padEnd(24)} ${String(sz).padStart(5)}px  ` +
        STRINGS.map((_, k) => widths[`s${i}-${j}-${k}`].toFixed(2)).join('  '));
} finally { await browser.close(); }
EOF
nix shell nixpkgs#chromium --command env STEVEDORE_CHROMIUM_PATH=$(command -v chromium) \
  node /tmp/fx5-probe/probe.mjs | tee /tmp/fx5-probe/probe-output.txt
for f in 'ui-monospace' 'SFMono-Regular' 'SF Mono' 'Menlo' 'Consolas' 'Liberation Mono' 'Courier New' 'monospace' 'sans-serif'; do
  fc-match "$f" --format="$f -> %{family}\n"    # nix shell nixpkgs#fontconfig if the bare binary is absent
done | tee -a /tmp/fx5-probe/probe-output.txt
```

Decision rule — compare the `reference-slides.html` row with the `roundtrip-today` row and append one line: `echo "DECISION: <see below>" >> /tmp/fx5-probe/probe-output.txt`:

- **(a) equal on every string at both sizes (±0.01 px):** the two chains resolve the SAME actual font in this chromium → the family lever is a measured NO-OP on this host → **do not land it** (never land a no-op: the emission strings would churn every mono run's html for zero render change). Record `DECISION: measured no-op — reference stack ≡ roundtrip chain in this chromium; family component of the glyph floor is zero`. This is decision 4's re-open answered by measurement: FX3's fc-match conclusion now proven at the only layer that paints the diff; whatever floor remains after lever (a) is position/rasterization. Task 2 commits NOTHING; Task 3 carries regen-A as the final state.
- **(b) they differ:** some pre-Consolas family resolves in this chromium — the reference renders it while the roundtrip renders the Consolas substitute → land the substitution (step 2). Record `DECISION: chains diverge in this chromium — metric-true substitution landed`.

**(2) The metric-true substitution — `extract/src/render/fonts.js`** (branch (b) only). Add at module scope, next to `MONO_FACES`:

```js
// (07-FX5, VERIFICATION gap 1 — CONTEXT decision 4's font floor re-opened
// by the user) metric-true mono round-trip: the export leg's UI_TYPEFACE_MAP
// maps a leading ui-monospace token to 'Consolas' (vendor utils.js —
// PowerPoint needs a real face), so a web deck's mono class reaches the
// roundtrip as a bare Consolas run. The old emission re-rendered it through
// an invented chain ('Consolas', 'Liberation Mono', 'Courier New',
// monospace) that never walks the reference deck's own stack
// (slides.html --fontStack-monospace: ui-monospace, SFMono-Regular,
// SF Mono, Menlo, Consolas, Liberation Mono, monospace) — on hosts where
// any pre-Consolas family resolves in chromium, the two chains pick
// different actual fonts and every code glyph rasterizes off the reference
// (02-FX9's committed probe: this build resolves family names differently —
// Consolas ≠ monospace ≠ sans). Emit the ui-mono CLASS stack with the
// pptx's own face folded in at its position in that chain (deduped): the
// roundtrip then performs the identical family walk as the reference
// render, whatever this host's chromium substitutes — host-agnostic (no
// host font name baked in), and the walk can only ever move the roundtrip
// TOWARD the reference's rendering.
const UI_MONO_CLASS_STACK = ['ui-monospace', 'SFMono-Regular', 'SF Mono', 'Menlo'];
```

then in `fontFamily()`, after `const mono = MONO_FACES.has(name);`, insert the early return and drop the now-dead mono arms from the tail:

```js
  if (mono) {
    const quoted = `'${name.replace(/'/g, "\\'")}'`;
    const lead = UI_MONO_CLASS_STACK.filter(f => f !== name);
    return `${lead.join(', ')}, ${quoted}, 'Liberation Mono', monospace`;
  }
  const fallback = ctx?.theme?.fontScheme?.minor?.latin ?? 'sans-serif';
  const generic = SERIF_FACES.has(name) ? 'serif' : 'sans-serif';
  return `'${name.replace(/'/g, "\\'")}', ${fallback}, ${generic}`;
```

Then in `extract/test/render-text.test.mjs`: update the (02-FX9)-pinned assert (~:244) to `font-family:ui-monospace, SFMono-Regular, SF Mono, Menlo, 'Consolas', 'Liberation Mono', monospace` with an `(07-FX5)` provenance comment, and add one new test (reuse the file's `render` helper verbatim):

```js
test("mono faces walk the reference deck's ui-mono class stack — VERIFICATION gap 1 (07-FX5)", () => {
  const { html } = render({
    masters: [{}],
    slides: [{ rels: [], texts: [{ paragraphs: [{ runs: [
      { t: 'code', sz: 718, latin: 'Consolas', color: '4B5563' },
      { t: ' ', sz: 718, latin: 'Menlo', color: '4B5563' },
    ] }] }] }],
  });
  assert.ok(html.includes("font-family:ui-monospace, SFMono-Regular, SF Mono, Menlo, 'Consolas', 'Liberation Mono', monospace"),
    'Consolas walks the reference stack with the pptx face at its position');
  assert.ok(html.includes("font-family:ui-monospace, SFMono-Regular, SF Mono, 'Menlo', 'Liberation Mono', monospace"),
    'Menlo dedupes against the class stack, never emitted twice');
  assert.ok(!html.includes("'Courier New'"), 'the invented Courier New chain is gone');
});
```

RED witness (the fix is committed, so restore the pre-fix file from the fix commit's PARENT — no build, the converter runs from src):

```bash
FIXCOMMIT="$(git log --format=%H -1 --grep='metric-true mono round-trip')"
git show "${FIXCOMMIT}^:extract/src/render/fonts.js" > extract/src/render/fonts.js
node --test extract/test/render-text.test.mjs   # the new test FAILS on the old chain — record the line
git checkout -- extract/src/render/fonts.js
```

Sweep: `node --test extract/test/*.test.mjs` — the literal-ui-monospace test (~:230) pins `UI_MONO_STACK` and is untouched (the literal keyword path is unchanged). Commit fix + tests atomically (07-FX4's shape): `git add extract/src/render/fonts.js extract/test/render-text.test.mjs && git commit -m "fix(07-FX5): metric-true mono round-trip — pptx mono faces walk the reference's ui-mono class stack (VERIFICATION gap 1; CONTEXT decision 4 re-opened)"`.

**(3) Regen-B + measurement (branch (b) only):** `scripts/roundtrip.sh` again (same gates/clip-count expectations), diff `--out /tmp/land-e-fx5-b`; record slide 9 + siblings 8/10/11 rows and the per-slide delta vs the regen-A state — the (b)-only delta, the isolation the phase's method demands. The law: any slide regressing > 0.1 pp or a rising deck mean → `git revert` the Task-2 commit (byte-exact), re-regen, record the rows returning to regen-A — the substitution's own revert path, 07-04 precedent.

**(4) The embedding route, recorded as REJECTED (derive-not-guess):** pptx-side font embedding (`p:embeddedFontLst`) cannot touch the measured floor — PowerPoint is not in the roundtrip loop (07-FX4's standing fact; both sides render in one chromium through our converter). Roundtrip-side `@font-face` embedding of this host's font files would bake machine-specific paths/bytes into every export — exactly the host-specificity tradeoff 07-FX3's plan named — while the class-stack substitution is host-agnostic and lands the same metric truth. Recorded in the SUMMARY, not implemented.
</action>
<verify>cd "$(git rev-parse --show-toplevel)" && node --test extract/test/render-text.test.mjs && node --test extract/test/*.test.mjs && grep -q 'DECISION:' /tmp/fx5-probe/probe-output.txt && { grep -q '07-FX5' extract/src/render/fonts.js || grep -qi 'no-op' /tmp/fx5-probe/probe-output.txt; } && echo MONO-PROBED</verify>
<acceptance_criteria>
- The probe table (11 stacks × 3 strings × 2 sizes, fractional widths via getBoundingClientRect) + the fc-match cross-reference + the DECISION line are recorded in `/tmp/fx5-probe/probe-output.txt` (re-runnable in seconds if /tmp was wiped; carried verbatim into the Task 3 SUMMARY)
- Branch (a): `fonts.js` untouched, NO commit, the measured no-op recorded with the reference ≡ roundtrip evidence — never a landed no-op
- Branch (b): the substitution lands (mono faces walk the class stack with the face deduped at its position; the literal `ui-monospace`/`UI_MONO_STACK` path untouched); the (02-FX9) assert updated with `(07-FX5)` provenance; the new test + its pre-fix RED witness recorded; the full extract sweep green; regen-B measured with the (b)-only per-slide delta; the revert law armed
- Either way: the 70,227-px glyph-floor re-decision is MEASURED at the chromium layer — the record the re-opened CONTEXT decision 4 needs
</acceptance_criteria>
</task>

<task>
<name>Task 3: Final measurement + honest verdict + contracts (FR-04 sweep, FR-05 Day-gate re-run) + SUMMARY</name>
<files>$MAIN/00-supporting-files/data/land-e-tests/**, $MAIN/00-supporting-files/data/internal-tests/deck-vs-pdf/p07/** (regenerated data, not committed), $MAIN/.planning/phases/07-fidelity-residuals/07-FX5-SUMMARY.md</files>
<action>
**(1) Final state.** The on-disk pair is regen-A's (branch a) or regen-B's (branch b). Re-diff it with the standard invocation, `--out /tmp/land-e-fx5` (the canonical final tag — rows must match the last regen's tag; a mismatch = investigate). Record slide 9's row verbatim, slide 17's row, deck mean, flagged count, the strip count (Task 1's command, tag `/tmp/land-e-fx5`), the band decomposition (07-FX3's bands, full width, same mask — the glyph-floor band y160–675 delta vs 70,227 is the headline), and the per-slide delta table vs the pre state (Task 1's python, final tag).

**(2) The honest ladder.** `SUCCESS` = slide 9 ≤ 8.0% (into the siblings' 5–8% band — the requirement's own clause) with the regression law holding. `PARTIAL` = slide 9 > 8.0% with (i) the strip retired (< 100 at the comparand), (ii) the decomposition re-measured and complete (bands sum to the differing-px count), (iii) the glyph-floor re-decision MEASURED at the chromium layer (the probe + DECISION), (iv) the accept record complete — the exact record the next verification round needs to move FR-04 to `## Accepted gaps` or commission the next lever. Slide 9 > 9.2 = debug trigger — investigate before any verdict. The law (final audit): no slide moves ± 0.1 pp except slide 9's improvement — every movement beyond it investigated and recorded (an improvement whose mechanism is understood = a recorded win; a real regression = revert the lever that caused it per 07-04's law — `git revert`, byte-exact restore, re-regen, rows recorded, the attempt + numbers in the SUMMARY); slide 17 holds ≤ 21.0 (± 0.1 of 20.40); the deck mean does not rise vs the pre state.

**(3) FR-04 contract.** The deck-wide sweep — reuse 07-FX1 Task 3's python3-zipfile loop verbatim — expect **327 pairs, 0 off-slide** (the pptx's slide XML is unchanged: no vendor change this plan; record the count).

**(4) The FR-05 exposure re-gate (the four scrambled-formatting decks, 07-05's loop, FRESH artifacts — never overwrite the recorded `p07/` tree):**

```bash
DVP="$MAIN/00-supporting-files/data/internal-tests/deck-vs-pdf"
SF="$MAIN/00-supporting-files/data/internal-tests/scrambled-formatting"
for N in 1 2 3 4; do
  node extract/pptx-to-html.js "$SF/Slide deck-Day${N}_Enterprise AI Systems Development with Claude Code.pptx" \
    -o "$DVP/p07/html/day${N}-fx5.html"
  nix shell nixpkgs#chromium --command env STEVEDORE_CHROMIUM_PATH=$(command -v chromium) \
    node render/export-slides.mjs "$DVP/p07/html/day${N}-fx5.html" -o "$DVP/p07/png/day${N}-fx5"
  python3 "$MAIN/02-worktrees/image-diff-net/slide_diff.py" \
    --html-dir "$DVP/p07/png/day${N}-fx5" --pdf-dir "$DVP/pdf/day${N}" \
    --html-pattern '{n:02d}.png' --pdf-pattern 'page-{n:02d}.png' \
    --out "$DVP/p07/diff/day${N}-fx5"
done
```

Record each deck's mean/flagged + the flagged-set diff vs 07-05's recorded rows and sets (standing facts above — day1 11.28/20, day2 9.96/13, day3 9.84/11, day4 10.78/13). The contract: **no page newly flagged** (FR-05's own clause; the set-diff audit is 07-05's method) and no deck mean rising — improvements are recorded wins; a real regression (new flagged page or mean rising beyond AA jitter) feeds the Task 3 revert decision — the Day decks are the phase's live gate (CONTEXT decision 6), not collateral: investigate, and if lever (a) genuinely regressed a deck, revert it per the law and record.

**(5) SUMMARY** — write `$MAIN/.planning/phases/07-fidelity-residuals/07-FX5-SUMMARY.md` (main checkout, outside the worktree — the one sanctioned cross-tree write; write it, NEVER commit it — the gate owns its commit). Frontmatter keys exactly: status (complete|blocked) / duration / key-files (created + modified, worktree-relative) / requirements-completed / key-decisions / deviations. The body carries: the task-commit hashes from the worktree's git log; the pre / regen-A / (regen-B) / final tables (slide 9, slide 17, mean, flagged, strip, the band decomposition with the glyph-floor delta); the probe table + DECISION + the embedding-route rejection derivation; the per-slide delta table; the Day-gate table + flagged-set audit; the RED witness lines; the verdict (SUCCESS / PARTIAL with the accept record spelled out); and the decision point for the next verification round (FR-04 → `## Accepted gaps` with the now-complete measured record, vs further levers). Also record: no VENDORED.md note (no vendor src touched — both levers are converter-side; the fork-sync record stands as 07-03/FX4 left it), and that the executor never merged/pushed/PR'd (landing is the user's hand-merge on top of the already-merged #152).
</action>
<verify>ls /tmp/land-e-fx5/DIFF-REPORT.md && python3 -c "
import sys
sys.path.insert(0, '$MAIN/02-worktrees/image-diff-net')
from slide_diff import read_png
w, h, rows = read_png(open('/tmp/land-e-fx5/09-diff.png', 'rb').read())
n = sum(1 for y in (691, 692) for x in range(42, 627)
        if rows[y][x][0] > 140 and rows[y][x][0] - max(rows[y][x][1], rows[y][x][2]) > 60)
row = [l for l in open('/tmp/land-e-fx5/DIFF-REPORT.md') if l.startswith('| 9 |')][0]
pct = float(row.split('|')[2])
row17 = [l for l in open('/tmp/land-e-fx5/DIFF-REPORT.md') if l.startswith('| 17 |')][0]
p17 = float(row17.split('|')[2])
print('slide 9:', pct, '% · strip:', n, 'px · slide 17:', p17, '%')
sys.exit(0 if (pct <= 8.0 and n < 100 and p17 <= 21.0) else 1)
" && for d in 1 2 3 4; do ls "$MAIN/00-supporting-files/data/internal-tests/deck-vs-pdf/p07/diff/day$d-fx5/DIFF-REPORT.md" >/dev/null || exit 1; done && grep -qE 'slide 9' "$MAIN/.planning/phases/07-fidelity-residuals/07-FX5-SUMMARY.md" && grep -q 'DECISION' /tmp/fx5-probe/probe-output.txt && echo SLIDE9-BAND</verify>
<acceptance_criteria>
- Slide 9 ≤ 8.0% = SUCCESS (into the siblings' band); otherwise PARTIAL with the strip retired, the decomposition complete, the chromium-layer glyph-floor re-decision recorded, and the accept record complete — never a silent pass; > 9.2 is a debug trigger, never a verdict (the verify gate encodes the SUCCESS bar; an honest miss exits 1 and is recorded as the PARTIAL verdict with the mechanism named, FX3's precedent)
- The regression law audited: slide 17 ≤ 21.0 (± 0.1 of 20.40); no non-9 slide beyond ± 0.1 pp except investigated/recorded movements (wins kept, real regressions reverted per the law and recorded); the deck mean does not rise vs the pre state
- FR-04 holds deck-wide (327 pairs / 0 off-slide expected, count recorded); the four Day-gate DIFF-REPORTs exist in fresh `dayN-fx5` dirs with the flagged-set audit recorded — no page newly flagged, no deck mean rising (or the regression investigated/reverted and recorded)
- The probe table + DECISION recorded; commits are `(07-FX5)`-prefixed; data files not committed; STATE.md/ROADMAP.md untouched; the SUMMARY written to `$MAIN/.planning/phases/07-fidelity-residuals/07-FX5-SUMMARY.md`, never committed; no VENDORED.md change (converter-only plan); the executor never merges, pushes, or PRs
</acceptance_criteria>
</task>

## Verification

Before declaring this plan complete:

- [ ] Task 1–3 verify commands pass from the worktree root with `MAIN` exported (GEOMETRY-SUBPX, MONO-PROBED, SLIDE9-BAND) — SLIDE9-BAND's python gate encodes the SUCCESS bar; an honest miss exits 1 and is recorded as the PARTIAL verdict with the mechanism named (07-FX3's precedent), never papered over
- [ ] `node --test extract/test/*.test.mjs` and `node --test render/test/*.test.mjs` green: bare (0 fail, chromium tests SKIP per the committed rule) and nix-gated (0 fail, 0 skipped in the touched files)
- [ ] land-e slide 9 ≤ 8.0% into the siblings' band with the y691–692 strip collapsed and the honest ladder recorded — or PARTIAL with the full re-measured decomposition, the chromium-layer glyph-floor re-decision, and the complete accept record (the user's re-opened decision 4 answered by measurement either way)
- [ ] Slide 17 and every other slide within ± 0.1 pp of the pre state (movements investigated and recorded — improvements are recorded wins, a real regression reverts the lever that caused it and is recorded with the numbers)
- [ ] FR-04 holds deck-wide (0 off-slide, 327 expected, count recorded); the FR-05 Day gates re-run in fresh `dayN-fx5` artifacts with no page newly flagged and no deck mean rising
- [ ] 07-FX5-SUMMARY.md written to `$MAIN/.planning/phases/07-fidelity-residuals/07-FX5-SUMMARY.md` (write-only — the gate commits it); no STATE.md/ROADMAP.md/data files touched; no VENDORED.md change (converter-only); no merge, push, or PR — landing is the user's hand-merge on top of the already-merged #152
