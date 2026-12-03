---
name: deck-render-residual-gaps
captured: 2026-12-03
what: "the render-fidelity gaps left after phase 05's layout fixes, found by the review-time manual gate: gradient-stroked zero-extent geometry paints nothing (title-underline rules, footer rules, page-8 vertical line — one root cause), the footer rule's emitted extent is 140px wider than the PDF's, and centered/anchored text sits ~8-9px lower than PowerPoint's render"
severity: high
context: "Phase 05 verified PASSED (11/11 decisions, 14/14 task verifies, 0 gaps) on synthetic evidence; the $REFERENCE_DECK manual gate then ran at review (05-06-SUMMARY runbook): fresh conversion on the phase-05 branch, 26 fresh captures, image-diff re-run. Pixel scores stayed flat (mean 8.79% vs baseline 8.77% — the font-substitution floor dominates), so the gaps were localized by region/connected-component analysis of the diff images plus a minimal chromium repro that PROVED the gradient root cause. These items are the decision-6 sign-off: banked here by user direction instead of a phase-05 fix loop. Comparison artifacts are filed by phase version in the gitignored internal comparison home: deck-vs-pdf/p04/ (post-phase-04/PR-#104 baseline — conversion.html, html/, diff/), deck-vs-pdf/p05/ (post-phase-05 — conversion.html, html/, diff/, research/ with the grad-test repro), deck-vs-pdf/pdf/ (static ground truth); the analysis scripts are committed on the image-diff-net branch (their hardcoded paths predate the filing — diff/ diff-fresh/ html/ html-fresh/ — update when re-running)."
files:
  - extract/src/render/shape.js
  - extract/src/pptx/fill.js
  - extract/src/render/text.js
  - extract/test/render-shape.test.mjs
---

## Problem

Phase 05's four gap classes closed on synthetic fixtures, but the real deck's manual
gate shows three render classes still open. Evidence per class, from the fresh diff
run (`deck-vs-pdf/p05/diff/` vs `pdf/`, region analysis over the 26 pages):

- **Gradient-stroked zero-extent geometry paints nothing (the big one).** The
  title-underline rule (slides 2–25), the bottom footer rule, and page 8's vertical
  line are all emitted, correctly positioned, and invisible:
  - title rule: `left:50;top:99;width:1230;height:0` → svg `viewBox="0 0 1230 1"`,
    path `M0,0 L1230,0`, `stroke="url(#…)" stroke-width="3"`, gradient
    `gradientUnits="objectBoundingBox" x1=0→x2=1`, stops `#ffe600@0.52 / #a420f8@0.8 /
    #ff32ff@1` — the PDF paints exactly this gradient at y97-100 (1230×4 ≈ 4920 px);
    ours paints **0 px**.
  - footer rule: `left:0;top:718;width:1280;height:0`, same class; PDF paints y717-719
    (≈ 3420 px/page).
  - page-8 vertical line: `left:766;top:122;height:482`, path `M0,482 L0,0`
    (zero-WIDTH bbox), vertical objectBoundingBox gradient, `stroke-width="4"`; PDF
    paints x764-768 y121-604 (2414-px component).
  - **Root cause, proven with a minimal chromium repro of the exact markup**: an
    `objectBoundingBox` gradient referenced by a stroke whose path bounding box is
    degenerate (zero height or width) renders nothing — the gradient cannot resolve
    and chromium disables the paint (SVG spec behavior). The same markup with
    `gradientUnits="userSpaceOnUse"` paints perfectly. 05-01's viewBox clamp fixed the
    SVG *viewport*, not the *paint source*; the phase-05 fixtures assert emitted
    markup (viewBox, path, stroke attributes), never painted pixels — that is the
    escape path this class took.
  - Recovery: ~8300 px/page across the 26 pages (≈ 0.9% each) plus page 8's 2414.
- **Footer-rule extent mismatch.** Ours emits `width:1280` (left:0) where the PDF
  paints 1140 wide — 140 px of residual red at the right end even once the gradient
  paints. (The title rule's 1230 matches exactly, so this is specific to the footer
  rule's extent resolution — authored `a:ext` vs our degenerate-extent fallback.)
- **Anchored/centered text sits low.** The title (box `top:17 height:82`,
  `justify-content:center`, `line-height:1.2/1.3`) renders its glyph rows at y73-89
  where the PDF has y65-80 — the pre-phase-05 render sat at y64-80, on top of the PDF.
  Mechanism: CSS centers *line boxes* (line-height × font), PowerPoint centers the
  text *block* by font ascent/descent + `lnSpc`; 05-04's `NATURAL_LINE = 1.2` improved
  multi-line body spacing but pushed single-/few-line anchored text down ~8-9 px.
  Affects every titled page (~2-3k px/page of the y58-100 band growth).

Accepted residual (decision 8/9 sign-offs, not new work): text-row substitution drift
(the font floor — includes page 7's flow-band card interiors, whose fills match at
±2/255; the ~2000 px/card red is text rows) and the footer band / page-number corner
(ours at the master rects vs the PDF renderer's own footer defaults).

## Solution

Not stated; diagnosis implies, per class:

1. **Gradient paint**: at geometry emission, convert `objectBoundingBox` gradients to
   `userSpaceOnUse` whenever the referencing path's bbox is degenerate (map the
   gradient vector onto the path's real axis: x1=0→x2=path-width for horizontal lines,
   y for vertical). Add the missing test class: a paint-level regression that renders
   a gradient-stroked zero-extent fixture through the exporter/headless chromium and
   asserts non-background pixels — markup-asserting fixtures cannot catch this.
2. **Footer-rule extent**: diff the authored `a:ext` of the layout's footer rule
   against what the walker emits for degenerate-extent shapes; fixture pinning the
   1140-wide emission.
3. **Anchored text**: place anchored text blocks by PowerPoint metrics (ascent/descent
   + `lnSpc`) rather than CSS line-height centering — or compensate half-leading per
   anchor; fixture asserting glyph-row placement of a centered single-line title.

Verify with the phase-04/05 pattern: committed synthetic fixtures per class plus the
`$REFERENCE_DECK` manual gate; expected diff movement ≈ −0.9%/page (rules), −140 px
(footer), −2-3k px (title rows) on flagged pages.

## Research

- Fresh-gate run (review-time, phase-05 branch `agent/05-layout-fidelity/master` @
  `04f292f`): `node extract/pptx-to-html.js "$REFERENCE_DECK" -q` → durable output
  `deck-vs-pdf/p05/conversion.html` (all 11 runbook gates green — determinism, no
  phantom text, no layout-as-image, slides-27, notes-26, hidden-flagged,
  logo-present, origin-pile-gone, no-degenerate-viewBox, master-rects-inherited,
  page-number-authored); captures via `render/export-slides.mjs` →
  `deck-vs-pdf/p05/html/`; `slide_diff.py` fresh re-run → `deck-vs-pdf/p05/diff/` →
  mean 8.79%, 12 pages flagged (4, 5, 6, 7, 8, 11, 13, 14, 16, 19, 21, 24) vs
  baseline (`deck-vs-pdf/p04/`) mean 8.77% — flat scores, floor-dominated.
- Region analysis (committed on the image-diff-net branch, review-time):
  `analyze_regions.py` (red-row bands + ≥400-px connected components, baseline vs
  fresh), `scan_regions.py` (column/row paint scans across ours-base / ours-fresh /
  pdf), `sample_regions.py` (pixel color samples). Key finds: the 1230×4 and 1140×3
  rule bands unchanged baseline→fresh; page-8's 5×484 line identical in both; flow-band
  cards paint identical spans with matching fills (±2/255) — interiors differ only in
  text rows; page 14's 380×117 block is text-row drift (sparse border edges match).
- Minimal gradient repro (chromium; preserved at
  `deck-vs-pdf/p05/research/grad-test.html` with its capture
  `p05/research/grad-test-out/01.png` — the exact emitted markup):
  objectBoundingBox stroke on `M0,0 L1230,0` → 0 painted px; userSpaceOnUse → 1080 px
  over 4 rows. Same result for the vertical orientation (page-8 markup).
- Title glyph rows: base y64-80 ≈ pdf y65-80; fresh y73-89 — the only regression vs
  the PDF introduced by the phase (05-04's natural line-height), mechanism per the
  block-centering analysis above.
- The 05-03 preset census ran clean on the deck (zero approximated presets) — no
  preset-class gaps remain.
