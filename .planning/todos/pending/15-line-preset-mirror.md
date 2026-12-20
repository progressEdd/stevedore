---
name: line-preset-mirror
captured: 2026-12-19
what: "the `line` preset builder emits the anti-diagonal (`M0,h Lw,0`) instead of OOXML's main diagonal (`M0,0 Lw,h`), so every diagonal straight connector renders as its vertical mirror — day2 slide 3's five-way fan converges at the bottom-centre (640,283) instead of the callout's bottom edge (640,222); the render layer's flipH/flipV mirror then double-applies"
severity: medium
context: "Found during the PR #152 re-verification when day2 p3 (13.64% FLAGGED) looked unchanged after phase 07 — it was: the 07-05 gate recorded day2 row-for-row identical to the baseline, and this class was never banked; its diff mass was absorbed unnamed into the 'font-substitution floor' attribution."
files:
  - extract/src/geometry/presets.js:92
  - extract/src/render/shape.js:83
  - extract/test/media.test.mjs:215
  - extract/test/render-shape.test.mjs:174
---

## Problem

OOXML `presetShapeDefinitions` defines `line` as `moveTo (0,0) → lnTo (w,h)` — top-left to bottom-right; `flipH`/`flipV` on `a:xfrm` mirror that geometry. `presets.js:92` builds `M0,${h} L${w},0` (the other diagonal) and `shape.js:83-84` applies `translate(w,0) scale(-1,1)` / `translate(0,h) scale(1,-1)` for flips on top. Result: a flipped connector is double-mirrored (lands un-flipped) and an un-flipped diagonal connector is mirrored — every diagonal straight line is the vertical mirror of the authored one. Horizontal/vertical lines (the header/footer rules, the box-to-box stubs — 70 of 83 `line` shapes in the gate decks) are unchanged; the 13 diagonal ones are wrong.

Day2 slide 3 (the page that prompted this): Connector 5 is authored `flipH="1"`, off (1577340, 2116134) ext (4521708, 585216) → px (640,222)→(165.6,283.4) — callout bottom-centre to box 1's top. The LibreOffice witness shows exactly that. Our HTML emits `d="M0,61 L475,0" transform="translate(475,0) scale(-1,1)"` → (165,222)→(640,283): the fan inverts, converging just above the box row and floating its outer ends at callout-height (visually a line running out of the italic label "Yhhyksuv ipry…"). Column scan of the two PNGs confirms it to the pixel: at x=520 deck ink y=252/267 vs witness y=237/252; at x=600 deck 272/277 vs witness 226/231; at x=1000 deck 236 vs witness 268.

Blast radius in the four scrambled-formatting decks (slide-level `prst="line"` with cx>1px and cy>1px): day2 slide3 ×4 (2 flipH, 2 none), day2 slide5 ×2 (flipV, none), day3 slide3 ×5 (2 none, 3 flipV), day4 slide4 ×2 (flipH, none). Gate pages: day2 p3, day2 p5, day3 p3, day4 p4. Unknown in other decks (layout/master lines were not scanned; day4 p1 moved −136 px at x1197–1198 y292–416 under the fix, so at least one layout-level line exists).

The wrong path is pinned by a fixture: `extract/test/media.test.mjs:215` asserts `'M0,40 L100,0'` ("line preset path 952500x381000 EMU -> 100x40 px") — the test must move with the fix. `render-shape.test.mjs:174` asserts the vertical `'M0,302 L0,0'` (same segment reversed — update the string only).

## Solution

- `presets.js:92`: `line: ({ w, h }) => \`M0,0 L${w},${h}\`` (one line; the render layer's existing flipH/flipV transform then produces the authored orientation for every combination).
- Fixtures: change `media.test.mjs:215-216` to the main diagonal and add a case with one flipH, one flipV and one un-flipped diagonal connector asserting the END orientation (after transform) — `transform="translate(w,0) scale(-1,1)"` + `M0,0 Lw,h` for flipH, `translate(0,h) scale(1,-1)` for flipV, no transform for none.
- Re-run the 07-05 gate runbook (convert ×4 → capture ×4 → diffnet ×4) on the fix branch and record per-page deltas; regression law as usual (no page may grow beyond AA jitter).

## Research

- OOXML: `presetShapeDefinitions.xml` `<line>` path `moveTo(0,0) lnTo(r,b)`; the witness agrees (Connector 8/9, no flip, render as (640,222)→(877,283)/(1114,283) in the PDF).
- Emitted SVG today (p07/html/day2.html = base @159a825, byte-identical): Connector 5 `d="M0,61 L475,0" transform="translate(475,0) scale(-1,1)"`; Connector 8 `d="M0,61 L237,0"` (no transform).
- Scratch A/B on 2026-12-19, scratch copy of `extract/` (nothing applied to any branch): base recapture vs the p07 record — max |Δ px| = 0 on day2/3/4 (every page), so the p07 artifact is the PR head. With the one-line fix: day2 p3 13.64→13.35 (−2,660 px), day2 p5 8.66→8.55 (−1,021), day3 p3 9.19→9.04 (−1,390), day4 p4 12.31→11.93 (−3,540), day4 p1 6.96→6.94 (−136); all 44 other pages |Δ| ≤ 50 px; means day2 9.96→9.94, day3 9.84→9.83, day4 10.78→10.75; flagged counts unchanged (the remaining mass is the font floor + the accepted gradient-rule class). Crop of the fixed render: fan converges at the callout edge and lands on each box top — matches the witness.
- Provenance: `git log -S'M0,${h} L${w},0'` → `ffba7dc` (03-01, the extract/ move) — present since the converter's first phase; the phase-05/06 class lists never name diagonal straight connectors (06-02 covered custGeom bracket viewport + zero-extent rules only).
- Reproduce: `cp -r <phase-worktree>/extract /tmp/x/extract`, sed the preset, `node extract/pptx-to-html.js <pptx> -o /tmp/x/day2.html`, capture with the `export-slides.mjs` nix recipe, `python3 02-worktrees/image-diff-net/slide_diff.py --html-dir … --pdf-dir 00-supporting-files/data/internal-tests/deck-vs-pdf/pdf/day2 …`.

## Decisions

- none — (noted, not decided: the scratch fix was not applied to any branch; whether it rides the PR #152 fix loop or a new phase is the user's call.)
