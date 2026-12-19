---
issue: "#153"
wave: 7
depends_on: []
target: master
fixes: 07-03
---

# Plan 07-FX1: Ancestor-clip-aware export — clip items at their overflow container, retire land-e slide 9's y691–719 band

**Objective:** Close VERIFICATION.md gap 1 (FR-04 partial): the slide-bounds clip 07-03 landed is sound and fixture-guarded (canonical 330 pairs / 0 off-slide), but it cannot deliver FR-04's numeric clause — land-e slide 9 sits at 10.76% flagged (promised 5–8%) and the y691–719 stray-ink band persists (15,632 red px vs baseline 15,640), because the stray ink lives between the panel bottom (y691) and the slide bottom (y720): the reference (the chromium render of `slides.html`) clips the code lines at their ancestor overflow container — `.diff-panel { overflow: hidden }` and `.diff-panel pre { overflow-x: hidden; overflow-y: auto }` — while `clipItemsToSlide` only knows the slide bounds (07-03-SUMMARY finding 2 and its no-clip isolation run: 10.76 = 10.76). This plan makes the export leg clip at the ancestor too: `collect()` tracks an accumulated clip rect in slide-inch space through the DOM walk (every element whose computed overflow is non-visible contributes its border-box rect), and the 07-03 chokepoint clips against the effective rect (slide ∩ ancestor). Canonical targets: slide 9 into its siblings' band (≤ 8.5% success bar — Task 3 carries the honest-verdict discipline) with the y691–719 band collapsed (< 500 red px), and nothing else moving ± 0.1 pp (slide 17 is 07-FX2's — its `.vs-side` rects coincide with the slide halves, so this plan must not move it). This is the ancestor-clip-aware export leg 07-03-SUMMARY names as its follow-up candidate.

**Standing facts (verified at plan time; this machine, on top of 07-01…07-06 — the verified post-state, implement branch tip):**
- Executor works in the phase's ONE implement worktree — branch `shippedd/implement/phase-07-fidelity-residuals` @ `7b824f4`, carrying all six plans' `(07-0N)` commits (the phase's plan texts call this worktree `02-worktrees/agent/07-fidelity-residuals/master`; the dispatch assignment names the authoritative checkout — whichever path it names, ALL commands run from that worktree root, and the dispatch machinery shares it sequentially, so 07-FX2 lands on top of this plan's commits). The worktree has NO `.planning/` — export `MAIN=~/Documents/development_projects/progressEdd_projects/stevedore` (main checkout; SUMMARY files + the land-e data tree live there). Commit prefix `(07-FX1)`. Do not touch `STATE.md`/`ROADMAP.md`. A fresh worktree (empty `vendor/dom-to-pptx/dist`) needs `scripts/setup-roundtrip.sh` once (idempotent, prints SETUP-OK).
- The 07-03 code as landed (line numbers drift — the greppable anchors are the names): `clipItemsToSlide(items, widthIn, heightIn)` at module scope in `vendor/dom-to-pptx/src/index.js` (~:416) — drops fully-outside items, clamps partial ones, returns per-slide `{dropped, clamped}` stats; its single call site is the queue chokepoint inside `processSlide`'s `collect()` (~:502) — `const clipped = clipItemsToSlide(result.items, PPTX_WIDTH_IN, PPTX_HEIGHT_IN); renderQueue.push(...clipped.items);` plus the per-slide stats accumulation. The per-slide warning (`dom-to-pptx: slide N: dropped … clamped … to the slide bounds`) and the `node-exporter.js` console forwarder (warn/warning/error → stderr `[page] …`, ~:339/:342) are NOT touched by this plan.
- The traversal seam (verified in `src/index.js`): `processSlide` (~:405) computes `PPTX_WIDTH_IN`/`PPTX_HEIGHT_IN` (~:408–409) and `layoutConfig = { rootX, rootY, scale, offX, offY }`; its inner `collect(node, parentSortKey, parentOpacity = 1, inheritedAnimation = null)` walks the DOM — element nodes get `nodeStyle = window.getComputedStyle(node)` and early-return on `display:none`/`visibility:hidden`/opacity 0; recursion is the loop `collect(childNodes[i], currentSortKey, currentOpacity, nextInheritedAnimation)`; the root call is `collect(root, [])`. Item geometry uses one transform (`x = config.offX + (centerX - config.rootX) * PX_TO_INCH * config.scale - w/2`, prepareRenderItem ~:1255; `PX_TO_INCH` is module scope), so ANY element's `getBoundingClientRect()` rect maps into slide-inch space the same way.
- The land-e evidence (why the ancestor clip is THE fix — `$MAIN/00-supporting-files/data/land-e-tests/reference/slides.html`): slide 9 is `section.side-diff` — `.diff-grid { overflow: hidden }` → `.diff-panel { border: 1px solid #999; border-radius: 8px; overflow: hidden; background: #f7f8f9 }` → `pre { flex: 1 1 auto; min-height: 0; overflow-x: hidden; overflow-y: auto }` (grep the file's per-slide `data-style` blocks for `side-diff .diff-panel`). The reference's code ink stops at y691 (the panel/pre bottom) while the export authors every line box down to y935 — the y691–719 ones are in-slide, so the slide-bounds clip passes them through. Slide 17 is `section.vs-slide` — `.vs-side { position: absolute; top: 0; bottom: 0; width: 50%; overflow: hidden }` left/right halves whose rects coincide with the slide halves, so ancestor clipping there is geometrically identical to the slide-bounds clip — this plan must leave slide 17 at its post-07 number (≈ 37.80) for 07-FX2 to restore.
- CSS semantics adopted (record the approximations in the SUMMARY): computed `overflow-x`/`overflow-y` anything other than `visible` clips descendants at the node's border-box rect (matches the browser for `hidden`/`clip`/`auto`/`scroll` at scroll 0 — land-e's pre is `overflow-y: auto`, so `auto` MUST clip); border-box stands in for the padding box; border-radius and the abs-pos containing-block escape (a static overflow ancestor cannot clip an abs-pos descendant whose containing block is higher) are accepted approximations — Task 3's regression law is the backstop.
- Build: `cd vendor/dom-to-pptx && PUPPETEER_SKIP_DOWNLOAD=1 bun run build` regenerates `dist/` (gitignored) — always rebuild after src changes; a stale bundle silently fails the fixture.
- Canonical land-e loop (from 07-03, unchanged): source `$MAIN/00-supporting-files/data/land-e-tests/reference/slides.html`; outputs under `$MAIN/00-supporting-files/data/land-e-tests/tests/` (regen via `scripts/roundtrip.sh <src> <outdir>` — refuses an empty dist; gates mean ≥ 0.70 / min ≥ 0.30 / media survival N/N via compare-decks.mjs). Diff: `python3 "$MAIN/02-worktrees/image-diff-net/slide_diff.py" --html-dir …/tests/exports/roundtrip --pdf-dir …/tests/exports/reference --html-pattern '{n:02d}.png' --pdf-pattern '{n:02d}.png' --out /tmp/<tag>` (defaults tolerance 16 / threshold 9.0; report rows `| n | score | differing | counted | status |`; `NN-diff.png` diff images, red = differing; `read_png(bytes) -> (w, h, rows of RGB tuples)` is importable).
- The controls (phase record; /tmp may be wiped — Task 3 re-derives): post-07 `/tmp/land-e-post07/` slide 9 = 10.76% (98,102 px) / slide 17 = 37.80% / mean 13.06% / flagged 5; tracked baseline `/tmp/land-e-baseline-post07/` slide 9 = 12.41% / slide 17 = 20.83%; no-clip `/tmp/land-e-noclip-diff/` slide 17 = 20.81%. The current on-disk pair is the post-07-03 regen — re-measure expects slide 9 ≈ 10.76 / slide 17 ≈ 37.80.
- The y691–719 band metric (07-03-SUMMARY's method): red px in `09-diff.png` at x42–626 y691–719 with the red mask `r > 140 && r - max(g, b) > 60` — 15,632 post-07 (15,640 baseline).
- Fixture: `render/test/offslide-export.test.mjs` (07-03's FR-04 fixture, 3 tests, chromium-gated via the `STEVEDORE_CHROMIUM_PATH` skip guard; hand-authored HTML exported through `vendor/dom-to-pptx/bin/cli-exporter.js` with `-s section --width 13.333 --height 7.5`, `PUPPETEER_EXECUTABLE_PATH` taken from `STEVEDORE_CHROMIUM_PATH`; pptx inspected with python3+zipfile — `unzip`/`file` are absent on this host). Extend it in Task 2 — reuse the file's existing helpers verbatim; do not fork a second harness.
- Environment: bun only (`npm`/`npx` NOT installed); Node v24 glob form `node --test render/test/*.test.mjs`; chromium via `nix shell nixpkgs#chromium` + `STEVEDORE_CHROMIUM_PATH`; `PUPPETEER_SKIP_DOWNLOAD=1` everywhere; python3 present.

## Tasks

<task>
<name>Task 1: Ancestor-clip tracking in collect() + effective-rect clipItemsToSlide + rebuild</name>
<files>vendor/dom-to-pptx/src/index.js, vendor/dom-to-pptx/dist (rebuilt)</files>
<action>
**(1)** Module scope, next to `clipItemsToSlide` — add the rect helper:

```js
// (07-FX1, VERIFICATION gap 1) intersection of two rects in slide-inch
// space; null when disjoint (a fully-clipped subtree — its items then all
// drop at the chokepoint's bounds check).
function intersectRects(a, b) {
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  const w = Math.min(a.x + a.w, b.x + b.w) - x;
  const h = Math.min(a.y + a.h, b.y + b.h) - y;
  return w > 0 && h > 0 ? { x, y, w, h } : null;
}
```

**(2)** Extend `clipItemsToSlide` — keep its 07-03 header comment (append the 07-FX1 note to it) and change the clip target from the slide bounds to the effective rect:

```js
// (07-FX1, VERIFICATION gap 1) the clip target is now the EFFECTIVE rect:
// slide bounds ∩ the accumulated ancestor overflow-clip rect. The slide-
// bounds-only clip could not retire land-e slide 9's y691–719 band — the
// reference clips code lines at the .diff-panel/pre bottom, 29 px above the
// slide bottom. ancestorClip null/absent = slide bounds only (07-03 behavior).
function clipItemsToSlide(items, widthIn, heightIn, ancestorClip) {
  const stats = { dropped: 0, clamped: 0 };
  const out = [];
  let bounds = { x: 0, y: 0, w: widthIn, h: heightIn };
  if (ancestorClip) {
    bounds = intersectRects(bounds, ancestorClip) || { x: 0, y: 0, w: 0, h: 0 };
  }
  for (const item of items) {
    const g = item.options;
    if (!g || !Number.isFinite(g.x) || !Number.isFinite(g.y) ||
        !Number.isFinite(g.w) || !Number.isFinite(g.h)) { out.push(item); continue; }
    if (g.x >= bounds.x + bounds.w || g.y >= bounds.y + bounds.h ||
        g.x + g.w <= bounds.x || g.y + g.h <= bounds.y) {
      stats.dropped++;
      continue;
    }
    const cx = Math.max(bounds.x, Math.min(g.x, bounds.x + bounds.w));
    const cy = Math.max(bounds.y, Math.min(g.y, bounds.y + bounds.h));
    const cw = Math.min(g.w, bounds.x + bounds.w - cx);
    const ch = Math.min(g.h, bounds.y + bounds.h - cy);
    if (cw <= 0 || ch <= 0) { stats.dropped++; continue; }
    if (cx !== g.x || cy !== g.y || cw !== g.w || ch !== g.h) {
      stats.clamped++;
      g.x = cx; g.y = cy; g.w = cw; g.h = ch;
    }
    out.push(item);
  }
  return { items: out, stats };
}
```

(Everything is the 07-03 logic with `0/widthIn/heightIn` replaced by the effective `bounds`; the degenerate empty rect makes a fully-clipped subtree drop through the existing bounds check.)

**(3)** Track the clip through the walk — three edits inside `processSlide` (use the 07-03-landed local names at the seam; adapt names only where the bundle disagrees — the intent is fixed):

signature:
```js
  function collect(node, parentSortKey, parentOpacity = 1, inheritedAnimation = null, parentClip = null) {
```

after the element-node block that sets `nodeStyle` (and after its display/visibility early return), before `prepareRenderItem`:
```js
    // (07-FX1, VERIFICATION gap 1) ancestor clipping: an element whose
    // computed overflow is non-visible on either axis clips its descendants
    // (and its own text-container/pseudo items) at its border-box rect —
    // browser semantics. The node's OWN items clip at nodeClip too: its
    // background/border items coincide with its rect (no-op), while its
    // overflowing text-container runs and ::before/::after boxes are exactly
    // what the node's own overflow must clip (the land-e pre class).
    let nodeClip = parentClip;
    if (nodeType === 1 && nodeStyle) {
      const clipsDescendants =
        nodeStyle.overflowX !== 'visible' || nodeStyle.overflowY !== 'visible';
      if (clipsDescendants) {
        const r = node.getBoundingClientRect();
        if (r.width >= 0.5 && r.height >= 0.5) {
          const own = {
            x: layoutConfig.offX + (r.left - layoutConfig.rootX) * PX_TO_INCH * layoutConfig.scale,
            y: layoutConfig.offY + (r.top - layoutConfig.rootY) * PX_TO_INCH * layoutConfig.scale,
            w: r.width * PX_TO_INCH * layoutConfig.scale,
            h: r.height * PX_TO_INCH * layoutConfig.scale,
          };
          nodeClip = parentClip ? intersectRects(parentClip, own) : own;
        }
      }
    }
```

chokepoint (the 07-03 call inside `collect`):
```js
        const clipped = clipItemsToSlide(result.items, PPTX_WIDTH_IN, PPTX_HEIGHT_IN, nodeClip);
```

recursion loop:
```js
      collect(childNodes[i], currentSortKey, currentOpacity, nextInheritedAnimation, nodeClip);
```

The root call `collect(root, [])` stays unchanged (null parentClip = slide bounds only, exactly 07-03 for decks with no overflow containers). A disjoint intersection returns null → `bounds` degrades to the empty rect → every descendant item fails the bounds check and drops (counted into the existing warning). The per-slide warning text, the stats accumulation, and `node-exporter.js` forwarding stay byte-identical.

**(4)** Rebuild and commit (dist is gitignored — commit only src):
`cd vendor/dom-to-pptx && PUPPETEER_SKIP_DOWNLOAD=1 bun run build`, then `git add vendor/dom-to-pptx/src/index.js && git commit -m "fix(07-FX1): ancestor-clip-aware export — clip items at their overflow container (VERIFICATION gap 1)"` — commit body notes vendor-direct per the CONTEXT decision, fork sync deferred (Task 3 records it in VENDORED.md).
</action>
<verify>cd "$(git rev-parse --show-toplevel)/vendor/dom-to-pptx" && PUPPETEER_SKIP_DOWNLOAD=1 bun run build && grep -q 'function intersectRects' src/index.js && grep -q 'ancestorClip' src/index.js && grep -q 'overflowX' src/index.js && ls -la dist/ | grep -q bundle && echo ANCESTOR-CLIP</verify>
<acceptance_criteria>
- `src/index.js` carries `function intersectRects(a, b)` at module scope; `collect` takes `parentClip` and its recursion passes `nodeClip`; the chokepoint calls `clipItemsToSlide(result.items, PPTX_WIDTH_IN, PPTX_HEIGHT_IN, nodeClip)`
- `clipItemsToSlide` clips against the effective rect (slide ∩ ancestor; disjoint → empty rect → items drop) and keeps the 07-03 drop/clamp/stats semantics and the warning text byte-identical
- The clip contribution fires on computed `overflow-x`/`overflow-y` ≠ `visible` with a valid (≥ 0.5 px) rect; text nodes, styled-hidden elements, and zero-rect elements never contribute
- `bun run build` succeeds; `dist/` bundle timestamp newer than `src/index.js`
</acceptance_criteria>
</task>

<task>
<name>Task 2: FR-04 fixture extension — ancestor-clip test + pre-fix RED witness</name>
<files>render/test/offslide-export.test.mjs</files>
<action>
Extend 07-03's fixture (reuse the file's existing CLI-spawn export helper, temp-dir handling, skip guard, and python3-zipfile inspection pattern verbatim). One new test plus a guard pass over the existing three:

**(1) New test — `ancestor overflow container clips its overflowing children — VERIFICATION gap 1 (07-FX1)`.** Fixture HTML (hand-authored — covered by the file's existing fixture-honesty header note): one `<section>` 1280×720 (`position:relative`, mirroring the file's existing section shape) containing a panel div — `position:absolute; left:100px; top:100px; width:400px; height:300px; box-sizing:border-box; overflow:hidden; background:#f7f8f9; border:1px solid #999999` — holding 20 line divs `style="height:20px; font-size:14px; line-height:20px"` with text `line 01`…`line 20` (400 px of content in a 300 px clip box — the land-e slide-9 class reproduced minimally: the panel clips, the slide doesn't, lines 16–20 live below the panel bottom at y400). Export through the file's existing CLI call. Assert via python3+zipfile on `ppt/slides/slide1.xml`:

```python
python3 -c "
import zipfile, re, sys
z = zipfile.ZipFile(sys.argv[1])
xml = z.read('ppt/slides/slide1.xml').decode()
offs = re.findall(r'<a:off x=\"(-?\d+)\" y=\"(-?\d+)\"/>\s*<a:ext cx=\"(\d+)\" cy=\"(\d+)\"/>', xml)
pairs = [(int(x), int(y), int(cx), int(cy)) for x, y, cx, cy in offs]
bad = [p for p in pairs if p[0] + p[2] > 12192000 or p[1] + p[3] > 6858000 or p[0] < 0 or p[1] < 0]
assert not bad, f'{len(bad)} off-slide pairs (FR-04)'
# panel x-band 100..500 px -> EMU 952500..4762500 (96 px/in, 914400 EMU/in)
in_band = [p for p in pairs if p[0] >= 952500 - 20000 and p[0] + p[2] <= 4762500 + 20000]
assert len(in_band) >= 3, f'non-vacuous: only {len(in_band)} panel-x pairs'
worst = max(p[1] + p[3] for p in in_band)
print(f'{len(pairs)} pairs, {len(in_band)} in panel x-band, worst bottom {worst} EMU (panel bottom 3810000)')
sys.exit(0 if worst <= 3810000 + 30000 else 1)
" "$outPptx"
```

(3810000 EMU = the panel bottom 400 px; the +30000 ≈ 31 px slack absorbs the border-shape rects. Pre-fix, lines 16–20 reach y501 px = 4,785,375 EMU — the assert fails, which is the point.) Also assert the captured stderr matches `/dropped \d+ fully off-slide/` (the ancestor-clipped lines count into the existing warning) and record the verbatim warning line in the SUMMARY.

**(2) RED witness — the fixture must reproduce the gap (02-FX4's discipline; a test that never failed proves nothing).** The Task 1 fix is already committed, so build the pre-fix bundle from the fix commit's PARENT (history untouched — restore the working file from HEAD afterwards):

```bash
FIXCOMMIT="$(git log --format=%H -1 --grep='ancestor-clip-aware')"
git show "${FIXCOMMIT}^:vendor/dom-to-pptx/src/index.js" > vendor/dom-to-pptx/src/index.js
(cd vendor/dom-to-pptx && PUPPETEER_SKIP_DOWNLOAD=1 bun run build)
nix shell nixpkgs#chromium --command env STEVEDORE_CHROMIUM_PATH=$(command -v chromium) \
  node --test render/test/offslide-export.test.mjs     # the new test FAILS — record the failing assertion
git checkout -- vendor/dom-to-pptx/src/index.js
(cd vendor/dom-to-pptx && PUPPETEER_SKIP_DOWNLOAD=1 bun run build)
```

Record the RED line in the SUMMARY. If it PASSES pre-fix, the fixture does not reproduce the gap — do not fake the threshold: grow the overflow (more lines / shorter panel) until it fails, and record what it took.

**(3) Guard the existing three tests:** run the file's 07-03 tests with the fix in effect. If their fixture HTML carries a non-visible overflow on its panel or pre (inspect the fixture source — 07-03's Task 2 authored a panel with an overflowing pre), the ancestor clip changes the observed dropped/clamped counts; update the expected counts with a `(07-FX1)` provenance comment and record the before/after counts in the SUMMARY. Tests whose fixture has no overflow ancestor must pass byte-unchanged.

Commit: `test(07-FX1): ancestor-clip fixture — overflow container clips its overflowing children (VERIFICATION gap 1)`.
</action>
<verify>cd "$(git rev-parse --show-toplevel)" && nix shell nixpkgs#chromium --command env STEVEDORE_CHROMIUM_PATH=$(command -v chromium) node --test render/test/offslide-export.test.mjs && grep -q 'ancestor overflow container' render/test/offslide-export.test.mjs && echo ANCESTOR-CLIP-FIXTURE</verify>
<acceptance_criteria>
- The new test passes under the nix-gated run and SKIPS on a bare run (same skip guard); its pre-fix RED run is recorded in the SUMMARY
- The test asserts: 0 off-slide pairs (FR-04), ≥ 3 pairs in the panel x-band (non-vacuous), and no panel-x pair's bottom beyond panel bottom + 30000 EMU; stderr shows the dropped count
- The existing three 07-03 tests stay green; any count change is provenance-commented `(07-FX1)` and recorded
- The whole file under the nix shell: 0 fail, 0 skipped; bare run: 0 fail, chromium tests SKIP (the committed rule)
</acceptance_criteria>
</task>

<task>
<name>Task 3: Canonical land-e regen + slide-9 measurement + VENDORED.md note + SUMMARY</name>
<files>vendor/dom-to-pptx/VENDORED.md, $MAIN/00-supporting-files/data/land-e-tests/** (regenerated data, not committed), $MAIN/.planning/phases/07-fidelity-residuals/07-FX1-SUMMARY.md</files>
<action>
Run in order (all land-e paths under `$MAIN/00-supporting-files/data/land-e-tests/`; the data tree is gitignored — never commit data files):

**(1) Pre-state (BEFORE any regen — the on-disk pair is the post-07-03 witness).** If `/tmp/land-e-post07/DIFF-REPORT.md` survives, reuse its numbers as the pre-state and record them; otherwise re-measure the current pair:

```bash
python3 "$MAIN/02-worktrees/image-diff-net/slide_diff.py" \
  --html-dir "$MAIN/00-supporting-files/data/land-e-tests/tests/exports/roundtrip" \
  --pdf-dir "$MAIN/00-supporting-files/data/land-e-tests/tests/exports/reference" \
  --html-pattern '{n:02d}.png' --pdf-pattern '{n:02d}.png' \
  --out /tmp/land-e-fx1-pre
```

Record slide 9 / slide 17 / deck mean / flagged count (expected ≈ 10.76 / 37.80 / 13.06 / 5 — the phase record; material drift means the pair moved since — investigate before proceeding) and the pre-fix band count on the pre diff image (the step-3 command, tag `-pre`; expected ≈ 15,632 red px).

**(2) Regen with the ancestor clip in effect** (Task 1 rebuilt dist; on a fresh worktree run `scripts/setup-roundtrip.sh` first):

```bash
scripts/roundtrip.sh "$MAIN/00-supporting-files/data/land-e-tests/reference/slides.html" \
  "$MAIN/00-supporting-files/data/land-e-tests/tests"
```

Record the gate output verbatim (mean ≥ 0.70 / min ≥ 0.30 / media survival N/N — a gate FAILURE means the clip broke something structural: stop and investigate, never paper over) and the clip-warning lines verbatim from the log (slide 9's dropped count GROWS — the ancestor-clipped lines now count; slide 17's line keeps its 07-03 shape, `dropped 0 clamped 4`).

**(3) Post-fix measurement** — the same diff invocation with `--out /tmp/land-e-fx1`; record slide 9's row verbatim, the band measurement, slide 17's row, and a per-slide delta table vs the pre state:

```bash
python3 -c "
import sys
sys.path.insert(0, '$MAIN/02-worktrees/image-diff-net')
from slide_diff import read_png
w, h, rows = read_png(open('/tmp/land-e-fx1/09-diff.png', 'rb').read())
n = sum(1 for y in range(691, 720) for x in range(42, 627)
        if rows[y][x][0] > 140 and rows[y][x][0] - max(rows[y][x][1], rows[y][x][2]) > 60)
print('band red px (x42-626, y691-719):', n)
"
```

Targets, with the honest-verdict discipline: band < 500 red px (collapsed — 15,632 today); slide 9 into its siblings' band — `SUCCESS` = ≤ 8.5%; `PARTIAL` = band gone and slide 9 ≤ 9.2% — the arithmetic floor (10.76% − 15,632/911,800 ≈ 9.04%) with the remaining ink accounted for at component level (mono-glyph floor + panel-border strips — the accepted classes; compare siblings 8/10/11 at 8.11/6.74/5.85 in the post-07 regen); a value > 9.2% means the clip under- or over-fired — debug the chokepoint before writing any verdict. Slide 17 must stay at its pre value ± 0.1 pp (≈ 37.80; if it moves, record why — 07-FX2 restores it). Every other slide within ± 0.1 pp of the pre state — improvements recorded as wins; a regression > 0.1 pp on any non-9/17 slide is over-clipping: investigate before proceeding.

**(4) FR-04 contract re-verified on the regenerated deck** (the ancestor clip must not break 07-03's bounds contract):

```bash
python3 -c "
import zipfile, re, sys
z = zipfile.ZipFile('$MAIN/00-supporting-files/data/land-e-tests/tests/land-e-slides.pptx')
pairs = bad = 0
for n in z.namelist():
    if not re.match(r'ppt/slides/slide\d+\.xml$', n): continue
    for x, y, cx, cy in ((int(a), int(b), int(c), int(d)) for a, b, c, d in
        re.findall(r'<a:off x=\"(-?\d+)\" y=\"(-?\d+)\"/>\s*<a:ext cx=\"(\d+)\" cy=\"(\d+)\"/>', z.read(n).decode())):
        pairs += 1
        if x + cx > 12192000 or y + cy > 6858000 or x < 0 or y < 0: bad += 1
print(f'{pairs} pairs, {bad} off-slide')
sys.exit(1 if bad else 0)
"
```

(Expect 0 off-slide; the pair count drops vs 07-03's 330 — the ancestor-clipped lines no longer author boxes — record the new count.)

**(5) VENDORED.md note** — append under 07-03's divergence note, matching its format:

```
### 07-FX1 (phase 07-fidelity-residuals fix loop): ancestor-clip-aware export — vendor-direct

`collect()` tracks the accumulated ancestor overflow-clip rect (computed
overflow non-visible → border-box rect, slide-inch space) and
`clipItemsToSlide` clips at the effective rect (slide ∩ ancestor) —
VERIFICATION gap 1 (FR-04 partial: land-e slide 9's y691–719 stray-ink band
survived the slide-bounds clip). Landed on this repo's phase branch; fork
sync DEFERRED as 07-03 records. Fixture: the ancestor-clip test in
`render/test/offslide-export.test.mjs`; canonical evidence: land-e slide 9.
```

Commit the VENDORED.md change: `docs(07-FX1): VENDORED.md — ancestor-clip-aware export, fork sync deferred (VERIFICATION gap 1)`.

**(6) SUMMARY** — write `$MAIN/.planning/phases/07-fidelity-residuals/07-FX1-SUMMARY.md` (main checkout, outside the worktree — the one sanctioned cross-tree write; write it, NEVER commit it — the gate owns its commit). Frontmatter keys exactly: status (complete|blocked) / duration / key-files (created + modified, worktree-relative) / requirements-completed / key-decisions / deviations; the body carries the task-commit hashes from the worktree's git log, the pre/post tables (slide 9, slide 17, mean, flagged), the band measurement, the RED witness line, the verdict (SUCCESS / PARTIAL with the component accounting), the per-slide delta table, and the recorded approximations (border-box clip, abs-pos escape).
</action>
<verify>ls /tmp/land-e-fx1/DIFF-REPORT.md && python3 -c "
import sys
sys.path.insert(0, '$MAIN/02-worktrees/image-diff-net')
from slide_diff import read_png
w, h, rows = read_png(open('/tmp/land-e-fx1/09-diff.png', 'rb').read())
n = sum(1 for y in range(691, 720) for x in range(42, 627)
        if rows[y][x][0] > 140 and rows[y][x][0] - max(rows[y][x][1], rows[y][x][2]) > 60)
row = [l for l in open('/tmp/land-e-fx1/DIFF-REPORT.md') if l.startswith('| 9 |')][0]
pct = float(row.split('|')[2])
print('slide 9:', pct, '% · band red px:', n)
sys.exit(0 if (n < 500 and pct <= 9.2) else 1)
" && grep -q '07-FX1' "$(git rev-parse --show-toplevel)/vendor/dom-to-pptx/VENDORED.md" && grep -qE 'slide 9|y691' "$MAIN/.planning/phases/07-fidelity-residuals/07-FX1-SUMMARY.md" && echo ANCESTOR-MEASURED</verify>
<acceptance_criteria>
- Pre-state, gate output, warning lines, post rows, band measurement, per-slide delta table, and the deck-wide FR-04 sweep (0 off-slide) are all recorded in 07-FX1-SUMMARY
- The y691–719 band is collapsed (< 500 red px vs 15,632); slide 9 ≤ 8.5% = SUCCESS, or ≤ 9.2% with the band gone plus a component-level accounting of the remaining ink = PARTIAL — verdict recorded either way; > 9.2% is a debug trigger, never a verdict
- Slide 17 unchanged ± 0.1 pp (07-FX2's target); every other slide within ± 0.1 pp of the pre state or the movement is investigated and recorded
- VENDORED.md carries the 07-FX1 divergence note with the deferred-sync record; commits are `(07-FX1)`-prefixed; data files not committed; STATE.md/ROADMAP.md untouched; the SUMMARY is written to `$MAIN/.planning/phases/07-fidelity-residuals/07-FX1-SUMMARY.md`, never committed
</acceptance_criteria>
</task>

## Verification

Before declaring this plan complete:

- [ ] Task 1–3 verify commands pass from the worktree root with `MAIN` exported (ANCESTOR-CLIP, ANCESTOR-CLIP-FIXTURE, ANCESTOR-MEASURED)
- [ ] `node --test render/test/*.test.mjs` green both ways: bare (0 fail, chromium tests SKIP per the committed rule) and nix-gated (0 fail, 0 skipped in this file)
- [ ] FR-04 holds on the canonical deck (deck-wide 0 off-slide pairs) AND slide 9's y691–719 band is gone with the honest verdict recorded
- [ ] Slide 17 and every non-9 slide within ± 0.1 pp of the pre state (movements investigated and recorded — over-clipping is a regression, improvements are recorded wins)
- [ ] VENDORED.md records the divergence; 07-FX1-SUMMARY.md written to `$MAIN/.planning/phases/07-fidelity-residuals/07-FX1-SUMMARY.md` (write-only — the gate commits it); no STATE.md/ROADMAP.md/data files touched
