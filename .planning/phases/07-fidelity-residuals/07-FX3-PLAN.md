---
issue: "#155"
wave: 8
depends_on: []
target: master
fixes: 07-03
---

# Plan 07-FX3: Border-area stroke alignment + measured glyph-floor re-decision — retire land-e slide 9's panel-border strip, earn the FR-04 accept record

**Objective:** Close VERIFICATION.md gap 1 (FR-04 partial) to its decision point. 07-FX1 retired the y693–719 code-line ink and left slide 9 at 9.17% FLAGGED — above FR-04's 5–8% siblings' band — with the residual accounted as mono-glyph floor (~61k px) + panel chrome including the 1,168 px y691–692 border strip. This plan attacks the two classes the gap names. (1) The **panel-border strip** — a real, mechanical export-leg defect: CSS draws a uniform border INSIDE the border-box (land-e slide 9's 1px `#999` panel border = one crisp row at y691), while the vendored exporter authors the shape outline AT the border-box edge and lets the renderer center the stroke on it — the stroke straddles the edge, rendering 2px antialiased at y691–692 (583/585 red px, pixel-identical pre/post 07-FX1). Fix: the uniform-border shape rect insets by half the stroke width, so fill + stroke cover exactly the border-box and the stroke covers exactly the CSS border area (the half-pixel alignment class FR-01 names for the render leg — this is the export leg's seam, untouched by 07-04). (2) The **glyph-floor re-decision, as a measurement**: the gap says ≤ 8% "would require retiring the mono-glyph floor" — this plan EARNS that claim instead of assuming it, with an A/B isolation run (07-03's no-clip precedent) that probes whether the pptx's mono typeface resolves, on this host, to the family the reference renderer uses — metric-level floor (a real lever, recorded for the user's land-vs-accept decision) or rasterization-level floor (no lever; the accept record is complete). Canonical targets: the strip collapsed (< 100 red px at y691–692 vs 1,168), slide 9 ≤ 8.0% = SUCCESS (the requirement text is the bar), every other slide ± 0.1 pp, and either way a fully-decomposed component accounting + verdict in the SUMMARY — the record the next verification round needs to move FR-04 to `## Accepted gaps` or commission the next lever. The revert law (07-04/FX2 precedent) covers the border fix: a lever that regresses is reverted and recorded, never left in.

**Standing facts (verified at plan time; this machine, on top of 07-01…07-06 + 07-FX1 + 07-FX2-reverted — the verified post-state, implement branch tip):**
- Executor works in the phase's ONE implement worktree — branch `shippedd/implement/phase-07-fidelity-residuals` @ `203b216`, sequentially shared: this plan lands on top of 07-FX2's commits (`203b216` = the FX2 VENDORED note; the vendor src is byte-identical to post-07-FX1 — VERIFICATION round 2's git cross-check: `git diff 1810c56..HEAD` = `vendor/dom-to-pptx/VENDORED.md` only). ALL commands run from that worktree root (`02-worktrees/shippedd/implement/phase-07-fidelity-residuals` under the main checkout). The worktree has NO `.planning/` — export `MAIN=~/Documents/development_projects/progressEdd_projects/stevedore` (main checkout; SUMMARY files + the land-e data tree live there). Commit prefix `(07-FX3)`. Do not touch `STATE.md`/`ROADMAP.md`. A fresh worktree (empty `vendor/dom-to-pptx/dist`) needs `scripts/setup-roundtrip.sh` once (idempotent, prints SETUP-OK). Rebuild after every src change: `cd vendor/dom-to-pptx && PUPPETEER_SKIP_DOWNLOAD=1 bun run build` (dist gitignored — a stale bundle silently fails the fixture). `gh-mirror.sh`/`.agents/` are absent from the worktree — mirror progress flips run from `$MAIN` (07-FX1's recorded precedent; never-block).
- The seam (verified in `vendor/dom-to-pptx/src/index.js`; line numbers drift — the greppable anchors are the names): `prepareRenderItem`'s plain-shape branch — the `else if ((bgColorObj.hex && !isImageWrapper) || hasUniformBorder || …)` block — builds `const shapeOpts = { x, y, w, h, rotate: rotation, …(useSolidFill && { fill: {…} }), line: hasUniformBorder ? borderInfo.options : null }` (~:2089). In scope there: `borderInfo = getBorderInfo(style, config.scale)` (~:1887) → `{ type: 'uniform', options: { width: top.width * 0.75 * scale /* pt */, color, transparency, dashType } }` (utils.js ~:270); `borderWidth = parseFloat(style.borderWidth)` (~:1884); `config.scale`; module-scope `PX_TO_INCH` (:47). land-e's `.diff-panel` (`border: 1px solid #999; border-radius: 8px; overflow: hidden; background: #f7f8f9` — slides.html `section.side-diff .diff-panel`) takes exactly this branch: solid bg + uniform border → the else-branch shape (text/bg items in the same branch keep the un-inset element rect). The pseudo-element border paths (`preparePseudoElementItem` ~:1140/:1176) and the list-shape path (~:1597) emit borders the same centered-stroke way — OUT OF SCOPE here (no land-e slide-9 item uses them; recorded as follow-ups, stop-at-the-plan-boundary).
- The renderer chain (why the export-side inset alone fixes the roundtrip): `scripts/roundtrip.sh` runs html → pptx (`export/html-to-pptx.sh`, dom engine) → html (`extract/pptx-to-html.js`) → PNGs of BOTH sides via `render/export-slides.mjs` in chromium → `scripts/compare-decks.mjs`. The roundtrip PNG is chromium rendering OUR converter's html — the pptx shape geometry reaches the comparison through the converter, which draws shapes faithfully at their authored rects with centered SVG strokes; insetting the authored rect therefore lands the stroke on the CSS border rows in the roundtrip render too. LibreOffice is not in the loop.
- The typeface seam (Task 3's A/B): `vendor/dom-to-pptx/src/utils.js` `UI_TYPEFACE_MAP` (~:688) maps `ui-monospace` → `Consolas` (also ui-sans-serif → Calibri, ui-serif → Georgia, ui-rounded → Calibri); `getTextStyle` (~:603) emits `fontFace: resolveRealTypeface(style.fontFamily.split(',')[0])` and `fontSize: fontSizePx * 0.75 * scale` (no rounding). The converter leg re-renders the runs in chromium with the pptx's typeface names — so the roundtrip's mono is whatever THIS host's chromium resolves for the authored name, and the reference's mono is whatever it resolves for the CSS stack: the A/B measures whether those differ.
- The land-e evidence: slide 9 = `section.side-diff` — `.diff-panel` ×2, each with a `pre` of mono code (font-size 0.33rem) and a `::after` bottom fade. Current row (VERIFICATION round 2, `/tmp/land-e-fx2-reverted/DIFF-REPORT.md`, bit-identical to the on-disk deck): `| 9 | 9.17 | 83638 | 911800 | FLAGGED |`; siblings `| 7 | 8.11 … ok |`, `| 8 | 6.74 … ok |`, `| 10 | 5.85 … ok |`, `| 11 | 4.57 … ok |`. Strip composition (07-FX1-SUMMARY): y691 = 583, y692 = 585 red px (x42–626), y693–719 = 0 — pixel-identical pre/post 07-FX1 (the reference draws the #999 border crisp at y691; the roundtrip renders the centered stroke 2px antialiased at y691–692). 07-FX1's component accounting: ~61k px mono-glyph floor spread over the code region (y160–679) + panel chrome incl. the 1,168 strip + the y680–690 fade band.
- The controls (phase record; /tmp may be wiped — Task 3 re-derives): post-state `/tmp/land-e-fx2-reverted/` slide 9 = 9.17 / slide 17 = 38.27 / mean 13.00 / flagged 5; tracked baseline `/tmp/land-e-baseline-post07/` slide 9 = 12.41; no-clip `/tmp/land-e-noclip-diff/` slide 17 = 20.81. Slide 17 is 07-FX4's — this plan must not move it (± 0.1 pp).
- Canonical land-e loop (from 07-03, unchanged; FX1/FX2 reuse verbatim): source `$MAIN/00-supporting-files/data/land-e-tests/reference/slides.html`; outputs under `$MAIN/00-supporting-files/data/land-e-tests/tests/` (regen via `scripts/roundtrip.sh <src> <outdir>` — refuses an empty dist; gates mean ≥ 0.70 / min ≥ 0.30 / media survival N/N via compare-decks.mjs). Diff: `python3 "$MAIN/02-worktrees/image-diff-net/slide_diff.py" --html-dir …/tests/exports/roundtrip --pdf-dir …/tests/exports/reference --html-pattern '{n:02d}.png' --pdf-pattern '{n:02d}.png' --out /tmp/<tag>` (defaults tolerance 16 / threshold 9.0; report rows `| n | score | differing | counted | status |`; `NN-diff.png` diff images, red = differing; `read_png(bytes) -> (w, h, rows of RGB tuples)` is importable). The band metric (07-03-SUMMARY's method): red px in `09-diff.png` with the mask `r > 140 && r - max(g, b) > 60`. The deck-wide FR-04 sweep: python3+zipfile over `ppt/slides/slideN.xml` `<a:off>`/`<a:ext>` pairs vs 12192000×6858000 EMU (expect 327 pairs / 0 off-slide).
- Fixture: `render/test/offslide-export.test.mjs` (07-03's FR-04 fixture + 07-FX1's ancestor-clip test, 4 tests, chromium-gated via the `STEVEDORE_CHROMIUM_PATH` skip guard; hand-authored HTML exported through `vendor/dom-to-pptx/bin/cli-exporter.js` with `-s section --width 13.333 --height 7.5`, `PUPPETEER_EXECUTABLE_PATH` from `STEVEDORE_CHROMIUM_PATH`; pptx inspected with python3+zipfile — `unzip`/`file` are absent on this host). Extend it in Task 2 — reuse the file's existing helpers verbatim; do not fork a second harness. FX1's ancestor fixture carries a 1px-bordered panel — the border fix moves that shape's rect by 0.5 px; its asserts tolerate it (panel bottom + 30000 EMU slack) — run the guard pass and record.
- Environment: bun only (`npm`/`npx` NOT installed); Node v24 glob form `node --test render/test/*.test.mjs`; chromium via `nix shell nixpkgs#chromium` + `STEVEDORE_CHROMIUM_PATH`; `PUPPETEER_SKIP_DOWNLOAD=1` everywhere; python3 present; fc-match via fontconfig (`nix shell nixpkgs#fontconfig` if the bare binary is absent).

## Tasks

<task>
<name>Task 1: Uniform-border stroke alignment — half-stroke inset in prepareRenderItem + rebuild</name>
<files>vendor/dom-to-pptx/src/index.js, vendor/dom-to-pptx/dist (rebuilt)</files>
<action>
**(1)** In `prepareRenderItem`'s plain-shape branch, replace the `shapeOpts` construction — the block

```js
      const shapeOpts = {
        x,
        y,
        w,
        h,
        rotate: rotation,
        ...(useSolidFill && {
          fill: { color: bgColorObj.hex || 'FFFFFF', transparency: transparency },
        }),
        line: hasUniformBorder ? borderInfo.options : null,
      };
```

(whatever the surrounding guards — the anchors are `useSolidFill`, `hasUniformBorder`, `borderInfo.options`) — with:

```js
      // (07-FX3, VERIFICATION gap 1) CSS border semantics for uniform
      // borders: the border occupies the OUTER w of the border-box, while a
      // PPTX/SVG stroke renders centered on the shape outline — so the shape
      // rect insets by half the stroke width: the stroke then covers exactly
      // the border area, and fill+stroke still cover the full border-box
      // (stroke [edge-w, edge], fill from edge-w/2 inward — overlapping, no
      // gap). Without the inset the stroke straddles the border-box edge:
      // land-e slide 9's 1px #999 panel border renders 2px antialiased at
      // y691-692 (583/585 red px) where chromium draws one crisp row at
      // y691 — the panel-border strip class VERIFICATION gap 1 names.
      // Text/bg items keep the un-inset element rect (the w/2 difference is
      // sub-tolerance; text sits inside padding anyway). The pseudo-element
      // and list-shape border paths are follow-ups (no land-e slide-9 item
      // uses them).
      let shapeX = x, shapeY = y, shapeW = w, shapeH = h;
      if (hasUniformBorder) {
        const halfBorderIn = (borderWidth / 2) * PX_TO_INCH * config.scale;
        shapeX += halfBorderIn;
        shapeY += halfBorderIn;
        shapeW = Math.max(0, shapeW - 2 * halfBorderIn);
        shapeH = Math.max(0, shapeH - 2 * halfBorderIn);
      }
      const shapeOpts = {
        x: shapeX,
        y: shapeY,
        w: shapeW,
        h: shapeH,
        rotate: rotation,
        ...(useSolidFill && {
          fill: { color: bgColorObj.hex || 'FFFFFF', transparency: transparency },
        }),
        line: hasUniformBorder ? borderInfo.options : null,
      };
```

(`borderWidth` is `parseFloat(style.borderWidth)` in scope (~:1884); for a uniform border it equals every side's width; `config.scale` is the same one `getBorderInfo(style, config.scale)` uses; `PX_TO_INCH` is module scope. Nothing else in the branch changes — the drop/clamp chokepoint, the warning text, the stats, the roundRect radius handling stay byte-identical. The inset only shrinks rects, so no item newly crosses the slide bounds and the 07-03 clip counts cannot grow.)

**(2)** Rebuild and commit (dist is gitignored — commit only src):
`cd vendor/dom-to-pptx && PUPPETEER_SKIP_DOWNLOAD=1 bun run build`, then `git add vendor/dom-to-pptx/src/index.js && git commit -m "fix(07-FX3): uniform borders render as the border area — half-stroke inset on the shape rect (VERIFICATION gap 1)"` — commit body notes vendor-direct per the CONTEXT decision, fork sync deferred (Task 3 records it in VENDORED.md).
</action>
<verify>cd "$(git rev-parse --show-toplevel)/vendor/dom-to-pptx" && PUPPETEER_SKIP_DOWNLOAD=1 bun run build && grep -q '07-FX3' src/index.js && grep -q 'halfBorderIn' src/index.js && grep -q 'shapeX' src/index.js && ls -la dist/ | grep -q bundle && echo BORDER-ALIGN</verify>
<acceptance_criteria>
- `src/index.js` carries the `(07-FX3…)` comment; the shape item is authored at the inset rect when `hasUniformBorder` (inset = `borderWidth/2` px → inch at `config.scale`), and at the raw element rect otherwise
- `borderInfo.options`, the fill, the roundRect/radius handling, the clip chokepoint, the per-slide warning text, and the stats are byte-identical to 07-03/07-FX1
- Text items, bg-image items, and the pseudo/list border paths keep the un-inset rect (scoped edit — recorded follow-ups)
- `bun run build` succeeds; `dist/` bundle timestamp newer than `src/index.js`
</acceptance_criteria>
</task>

<task>
<name>Task 2: Fixture extension — border-alignment test + pre-fix RED witness + guard pass</name>
<files>render/test/offslide-export.test.mjs</files>
<action>
Extend the fixture (reuse the file's existing CLI-spawn export helper, temp-dir handling, skip guard, and python3-zipfile inspection pattern verbatim — the file's fixture-honesty header note covers it). One new test plus a guard pass:

**(1) New test — `uniform border stroke covers the CSS border area — VERIFICATION gap 1 (07-FX3)`.** Fixture HTML: one `<section>` 1280×720 (`position:relative`, mirroring the file's existing section shape) containing one div `style="position:absolute; left:100px; top:100px; width:400px; height:300px; box-sizing:border-box; background:#f7f8f9; border:4px solid #999999"` (a 4px border → a 2px inset, chosen so the pre-fix geometry differs by 2% — distinguishable at a 0.5% assert tolerance; 1px would sit at the tolerance edge). Export through the file's existing CLI call. Assert via python3+zipfile on `ppt/slides/slide1.xml`:

```python
python3 -c "
import zipfile, re, sys
z = zipfile.ZipFile(sys.argv[1])
xml = z.read('ppt/slides/slide1.xml').decode()
# the panel is the only shape carrying the 999999 stroke
blocks = [b for b in re.findall(r'<p:sp>.*?</p:sp>', xml, re.S) if '999999' in b]
assert len(blocks) == 1, f'expected exactly 1 bordered shape, found {len(blocks)}'
sp = blocks[0]
off = re.search(r'<a:off x=\"(-?\d+)\" y=\"(-?\d+)\"/>', sp)
ext = re.search(r'<a:ext cx=\"(\d+)\" cy=\"(\d+)\"/>', sp)
x, y = int(off.group(1)), int(off.group(2))
cx, cy = int(ext.group(1)), int(ext.group(2))
# authored border-box (100,100,400,300)px with a 4px border insets 2px:
# (102,102,396,296)px; px * 9525 = EMU
for got, want, what in ((x, 971550, 'off.x'), (y, 971550, 'off.y'),
                        (cx, 3771900, 'ext.cx'), (cy, 2819400, 'ext.cy')):
    assert abs(got - want) <= want * 0.005, f'{what}: {got} vs {want} (0.5%)'
ln = re.search(r'<a:ln[^>]*\bw=\"(\d+)\"', sp)
assert ln and int(ln.group(1)) > 0, 'stroke width missing'
print(f'bordered shape off=({x},{y}) ext=({cx},{cy}) ln w={ln.group(1)} EMU')
" "$outPptx"
```

Pre-fix, `off` = (952500, 952500) and `ext` = (3810000, 2857500) — the un-inset border-box — which fails the 0.5% asserts by 2% (that is the point). Also assert, reusing the file's existing bounds check, that every `<a:off>`/`<a:ext>` pair is in bounds (FR-04 unaffected), and that no clip warning fires (the panel is in-frame; the inset only shrinks).

**(2) RED witness (02-FX4's discipline — the fixture must reproduce the gap).** Task 1's fix is already committed, so build the pre-fix bundle from the fix commit's PARENT (history untouched — restore the working file from HEAD afterwards):

```bash
FIXCOMMIT="$(git log --format=%H -1 --grep='07-FX3')"
git show "${FIXCOMMIT}^:vendor/dom-to-pptx/src/index.js" > vendor/dom-to-pptx/src/index.js
(cd vendor/dom-to-pptx && PUPPETEER_SKIP_DOWNLOAD=1 bun run build)
nix shell nixpkgs#chromium --command env STEVEDORE_CHROMIUM_PATH=$(command -v chromium) \
  node --test render/test/offslide-export.test.mjs     # the new test FAILS on off/ext — record the failing assertion
git checkout -- vendor/dom-to-pptx/src/index.js
(cd vendor/dom-to-pptx && PUPPETEER_SKIP_DOWNLOAD=1 bun run build)
```

Record the RED line in the SUMMARY. If it PASSES pre-fix, the fixture does not reproduce the gap — do not fake the tolerance: grow the border width until it fails, and record what it took.

**(3) Guard the existing four tests:** run the whole file with the fix in effect. 07-03's three tests have unbordered fixtures — must pass byte-unchanged. 07-FX1's ancestor test has a 1px-bordered panel: the border shape moves 0.5 px inward; its `panel bottom 3810000 + 30000` slack absorbs it — expected green with no count changes. Any count or assertion change gets a `(07-FX3)` provenance comment and a SUMMARY record.

Commit: `git add render/test/offslide-export.test.mjs && git commit -m "test(07-FX3): border-alignment fixture — uniform-border stroke covers the CSS border area (VERIFICATION gap 1)"`.
</action>
<verify>cd "$(git rev-parse --show-toplevel)" && nix shell nixpkgs#chromium --command env STEVEDORE_CHROMIUM_PATH=$(command -v chromium) node --test render/test/offslide-export.test.mjs && grep -q 'uniform border stroke covers' render/test/offslide-export.test.mjs && echo BORDER-ALIGN-FIXTURE</verify>
<acceptance_criteria>
- The new test passes under the nix-gated run and SKIPS on a bare run (same skip guard); its pre-fix RED run is recorded in the SUMMARY
- The test asserts: exactly one `999999`-stroked shape, `a:off`/`a:ext` at the inset rect within 0.5% (102/102/396/296 px in EMU), a positive `a:ln` width, all pairs in bounds, no clip warning
- The existing four tests stay green; any change is provenance-commented `(07-FX3)` and recorded
- The whole file under the nix shell: 0 fail, 0 skipped; bare run: 0 fail, chromium tests SKIP (the committed rule)
</acceptance_criteria>
</task>

<task>
<name>Task 3: Canonical land-e regen + slide-9 strip measurement + residual decomposition + mono-typeface A/B + VENDORED.md note + SUMMARY</name>
<files>vendor/dom-to-pptx/VENDORED.md, $MAIN/00-supporting-files/data/land-e-tests/** (regenerated data, not committed), $MAIN/.planning/phases/07-fidelity-residuals/07-FX3-SUMMARY.md</files>
<action>
Run in order (all land-e paths under `$MAIN/00-supporting-files/data/land-e-tests/`; the data tree is gitignored — never commit data files):

**(1) Pre-state (BEFORE any regen — the on-disk pair is the post-07-FX2-revert witness).** If `/tmp/land-e-fx2-reverted/DIFF-REPORT.md` survives, reuse its rows; otherwise re-measure the current pair with the same diff invocation 07-FX1 Task 3 used, `--out /tmp/land-e-fx3-pre`. Record slide 9 (expected 9.17 / 83,638 px), slide 17 (expected 38.27 — 07-FX4's), deck mean (13.00), flagged (5) — material drift means the pair moved since; investigate before proceeding. Record the pre strip count on the pre diff image (step-3 command; expected 1,168 = y691 583 + y692 585).

**(2) Regen with the border fix in effect** (Task 1 rebuilt dist; on a fresh worktree run `scripts/setup-roundtrip.sh` first):

```bash
scripts/roundtrip.sh "$MAIN/00-supporting-files/data/land-e-tests/reference/slides.html" \
  "$MAIN/00-supporting-files/data/land-e-tests/tests"
```

Record the gate output verbatim (mean ≥ 0.70 / min ≥ 0.30 / media survival N/N — a gate FAILURE means the inset broke something structural: stop and investigate, never paper over) and the clip-warning lines verbatim (slide 9 keeps `dropped 20 clamped 5`, slide 17 keeps `dropped 0 clamped 4` — the inset changes no clip counts).

**(3) Post-fix measurement + decomposition** — the same diff invocation with `--out /tmp/land-e-fx3`; record slide 9's row verbatim, slide 17's row, and a per-slide delta table vs the pre state. Strip + band decomposition on `09-diff.png`:

```bash
python3 -c "
import sys
sys.path.insert(0, '$MAIN/02-worktrees/image-diff-net')
from slide_diff import read_png
w, h, rows = read_png(open('/tmp/land-e-fx3/09-diff.png', 'rb').read())
mask = lambda p: p[0] > 140 and p[0] - max(p[1], p[2]) > 60
bands = [('y134-159 panel top/h1', range(134, 160)),
         ('y160-675 code/glyph region', range(160, 676)),
         ('y676-690 fade band', range(676, 691)),
         ('y691-692 border strip', range(691, 693))]
for name, ys in bands:
    print(name, sum(1 for y in ys for x in range(0, 1280) if mask(rows[y][x])), 'px (full width)')
strip = sum(1 for y in (691, 692) for x in range(42, 627) if mask(rows[y][x]))
print('strip red px (x42-626, y691-692; 07-FX1 comparand):', strip)
"
```

Targets, with the honest-verdict discipline: **strip < 100 red px** (collapsed; 1,168 today — a miss is a recorded deviation, 07-FX1's precedent, never a silent pass); slide 9 ≤ 8.0% = `SUCCESS` (the requirement's band); otherwise `PARTIAL` = strip retired + the decomposition table complete + every residual band accounted as a named class (glyph floor / fade / chrome — the fade band's count is recorded and, if it carries ≥ 10k px, named as the next lever candidate for a future FX plan — recorded, not chased: stop-at-the-plan-boundary); slide 9 > 9.2% is a debug trigger (the inset cannot raise the score — investigate the chokepoint before any verdict). Slide 17 must stay 38.27 ± 0.1 pp (07-FX4's); every other slide within ± 0.1 pp of the pre state — border-inset improvements on 8/10/11 (their own `.diff-panel` borders) are recorded wins; a regression > 0.1 pp on any non-9 slide means the inset over-fired somewhere — investigate, and if it is a real regression, revert Task 1 per the regression law (07-04 precedent) and record.

**(4) The mono-typeface A/B isolation run — the glyph-floor re-decision, as measurement.** First probe (record verbatim):

```bash
python3 -c "
import zipfile, re, collections
z = zipfile.ZipFile('$MAIN/00-supporting-files/data/land-e-tests/tests/land-e-slides.pptx')
xml = z.read('ppt/slides/slide9.xml').decode()
faces = collections.Counter(re.findall(r'<a:latin typeface=\"([^\"]+)\"', xml))
print('slide 9 latin typefaces:', dict(faces))
"
fc-match monospace --format='monospace alias -> %{family}\n'   # nix shell nixpkgs#fontconfig if the bare binary is absent
fc-match Consolas --format='Consolas -> %{family}\n'           # the fontconfig substitute for the mapped name
```

Decision tree: (a) if the pptx's dominant slide-9 mono typeface and `fc-match monospace` resolve to the SAME family, the roundtrip already renders the reference's family — the glyph floor is rasterization-level BY CONSTRUCTION; record the probe as the re-decision evidence and skip the regen. (b) if they differ, run the A/B: temporarily patch `UI_TYPEFACE_MAP` in `vendor/dom-to-pptx/src/utils.js` (map the token the probe identified — `ui-monospace` if the pptx says Consolas; otherwise add the pass-through token → the `fc-match monospace` family), rebuild, regen, re-diff to `/tmp/land-e-fx3-ab` (slide 9 + siblings 8/10/11 rows), then restore (`git checkout -- vendor/dom-to-pptx/src/utils.js`), rebuild, regen — the on-disk deck must return to the landed state (rows bit-identical to step 3; record). Record the A/B delta. If the A/B moves slide 9 by ≥ 1.0 pp, record it as a PROVEN-BUT-UNLANDED lever with the host-specificity tradeoff named (baking this host's font name into every export) — the land decision belongs to the user/next round, because CONTEXT decision 4 keeps the font floor accepted and this plan does not unilaterally re-decide it; if < 1.0 pp, the floor is rasterization-level — record that. Either way the accept record is complete: the next verification round can move FR-04 to `## Accepted gaps` with measured evidence, or commission the typeface land as a new lever.

**(5) FR-04 contract re-verified on the regenerated deck** (the inset must not break 07-03's bounds contract) — reuse 07-FX1 Task 3's python3-zipfile loop verbatim: expect **327 pairs, 0 off-slide** (the inset only shrinks rects; record the count).

**(6) VENDORED.md note** — append under 07-FX2's divergence note, matching its format:

```
### 07-FX3 (phase 07-fidelity-residuals fix loop): border-area stroke alignment — vendor-direct

Uniform CSS borders render as the border AREA, not a stroke centered on the
border-box edge: the uniform-border shape rect insets by half the stroke
width, so the PPTX stroke covers exactly the CSS border's box — VERIFICATION
gap 1 (FR-04 partial: land-e slide 9's y691–692 panel-border strip, 1,168
red px at 1px stroke-render offset). Text/bg items keep the un-inset rect;
the pseudo-element and list-shape border paths are recorded follow-ups.
Landed on this repo's phase branch; fork sync DEFERRED as 07-03 records.
Fixture: the border-alignment test in render/test/offslide-export.test.mjs;
canonical evidence: land-e slide 9.
```

Commit the VENDORED.md change: `git add vendor/dom-to-pptx/VENDORED.md && git commit -m "docs(07-FX3): VENDORED.md — border-area stroke alignment, fork sync deferred (VERIFICATION gap 1)"`.

**(7) SUMMARY** — write `$MAIN/.planning/phases/07-fidelity-residuals/07-FX3-SUMMARY.md` (main checkout, outside the worktree — the one sanctioned cross-tree write; write it, NEVER commit it — the gate owns its commit). Frontmatter keys exactly: status (complete|blocked) / duration / key-files (created + modified, worktree-relative) / requirements-completed / key-decisions / deviations; the body carries the task-commit hashes from the worktree's git log, the pre/post tables (slide 9, slide 17, mean, flagged), the strip measurement, the band decomposition table, the A/B probe + delta + verdict (metric-level vs rasterization-level), the per-slide delta table, the RED witness line, and the verdict (SUCCESS / PARTIAL with the component accounting and the accept-vs-lever decision point spelled out for the next verification round).
</action>
<verify>ls /tmp/land-e-fx3/DIFF-REPORT.md && python3 -c "
import sys
sys.path.insert(0, '$MAIN/02-worktrees/image-diff-net')
from slide_diff import read_png
w, h, rows = read_png(open('/tmp/land-e-fx3/09-diff.png', 'rb').read())
n = sum(1 for y in (691, 692) for x in range(42, 627)
        if rows[y][x][0] > 140 and rows[y][x][0] - max(rows[y][x][1], rows[y][x][2]) > 60)
row = [l for l in open('/tmp/land-e-fx3/DIFF-REPORT.md') if l.startswith('| 9 |')][0]
pct = float(row.split('|')[2])
print('slide 9:', pct, '% · strip red px (x42-626, y691-692):', n)
sys.exit(0 if (n < 100 and pct <= 9.2) else 1)
" && grep -q '07-FX3' "$(git rev-parse --show-toplevel)/vendor/dom-to-pptx/VENDORED.md" && grep -qE 'slide 9' "$MAIN/.planning/phases/07-fidelity-residuals/07-FX3-SUMMARY.md" && echo BORDER-MEASURED</verify>
<acceptance_criteria>
- Pre-state, gate output, warning lines, post rows, strip measurement, band decomposition table, per-slide delta table, the A/B probe + verdict, and the deck-wide FR-04 sweep (0 off-slide) are all recorded in 07-FX3-SUMMARY
- The y691–692 strip is collapsed (< 100 red px vs 1,168) — or the miss is recorded as a deviation with the mechanism named (07-FX1's precedent), never papered over
- Slide 9 ≤ 8.0% = SUCCESS; otherwise PARTIAL with the strip retired, the decomposition complete, and the glyph-floor re-decision recorded as measurement (the accept record the next round needs); > 9.2% is a debug trigger, never a verdict
- Slide 17 unchanged ± 0.1 pp (07-FX4's target); every other slide within ± 0.1 pp of the pre state or the movement is investigated and recorded (improvements = recorded wins; a real regression = revert per the law and record)
- The A/B never lands without the user's decision (CONTEXT decision 4's accepted floor is not unilaterally re-opened); the on-disk deck ends at the landed state
- VENDORED.md carries the 07-FX3 divergence note with the deferred-sync record; commits are `(07-FX3)`-prefixed; data files not committed; STATE.md/ROADMAP.md untouched; the SUMMARY is written to `$MAIN/.planning/phases/07-fidelity-residuals/07-FX3-SUMMARY.md`, never committed
</acceptance_criteria>
</task>

## Verification

Before declaring this plan complete:

- [ ] Task 1–3 verify commands pass from the worktree root with `MAIN` exported (BORDER-ALIGN, BORDER-ALIGN-FIXTURE, BORDER-MEASURED)
- [ ] `node --test render/test/*.test.mjs` green both ways: bare (0 fail, chromium tests SKIP per the committed rule) and nix-gated (0 fail, 0 skipped in this file)
- [ ] land-e slide 9's y691–692 border strip is collapsed with the honest verdict recorded (SUCCESS ≤ 8.0%, or PARTIAL with the full decomposition + the measured glyph-floor re-decision)
- [ ] Slide 17 and every other slide within ± 0.1 pp of the pre state (movements investigated and recorded — improvements are recorded wins, a real regression is reverted per the law)
- [ ] FR-04 holds on the canonical deck (deck-wide 0 off-slide pairs, count recorded)
- [ ] VENDORED.md records the divergence; 07-FX3-SUMMARY.md written to `$MAIN/.planning/phases/07-fidelity-residuals/07-FX3-SUMMARY.md` (write-only — the gate commits it); no STATE.md/ROADMAP.md/data files touched
