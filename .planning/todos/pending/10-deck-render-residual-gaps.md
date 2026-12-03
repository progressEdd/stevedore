---
name: deck-render-residual-gaps
captured: 2026-12-03
what: "the render-fidelity gaps left after phase 05's layout fixes, found by the review-time manual gate (pixel forensics + direct visual inspection of generated-vs-reference pairs): gradient-stroked zero-extent geometry paints nothing (title/footer rules, page-8 vertical line — one root cause), the footer rule's emitted extent is 140px wider than the PDF's, centered/anchored text sits ~8-9px lower than PowerPoint's render, the master-logo custGeom shapes collapse to invisible specks on every content page, prstDash ratios are emitted as raw pixels instead of ×stroke-width, the roundRect default-adj path renders 2-corner with default radius instead of the authored stadium, tight single-line text boxes overflow into their neighbors under the substituted font (246 boxes deck-wide; page 14's five title/body collisions), bulleted lists inherit the browser's default ul padding (markers ~40px too far right, 30 lists deck-wide), and degenerate-extent connector brackets clip their own path (page 6's chevron bracket)"
severity: high
context: "Phase 05 verified PASSED (11/11 decisions, 14/14 task verifies, 0 gaps) on synthetic evidence; the $REFERENCE_DECK manual gate then ran at review (05-06-SUMMARY runbook): fresh conversion on the phase-05 branch, 26 fresh captures, image-diff re-run. Pixel scores stayed flat (mean 8.79% vs baseline 8.77% — the font-substitution floor dominates), so the gaps were localized by region/connected-component analysis of the diff images plus a minimal chromium repro that PROVED the gradient root cause. These items are the decision-6 sign-off: banked here by user direction instead of a phase-05 fix loop. Comparison artifacts are filed by phase version in the gitignored internal comparison home: deck-vs-pdf/p04/ (post-phase-04/PR-#104 baseline — conversion.html, html/, diff/), deck-vs-pdf/p05/ (post-phase-05 — conversion.html, html/, diff/, research/ with the grad-test repro), deck-vs-pdf/pdf/ (static ground truth); the analysis scripts are committed on the image-diff-net branch (their hardcoded paths predate the filing — diff/ diff-fresh/ html/ html-fresh/ — update when re-running)."
files:
  - extract/src/render/shape.js
  - extract/src/geometry/presets.js
  - extract/src/pptx/slide.js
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
  - More instances from the visual pass: the per-card "Friday:" gradient accent bars
    (page 21, three per page) and page 6's 25×302 vertical strip.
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
  Worse sibling (same class, new from the visual pass): when a substituted font runs
  wider and a fixed-height card title wraps, the wrapped line **overlaps the body
  text** (page 16, "Evidence — stakeholder input needed" card) — fixed blocks don't
  reflow; the reference keeps title and body disjoint.
- **Master-logo custGeom shapes collapse to invisible specks (SC1 miss on the real
  deck).** The interior-page EY logo is three master-layer custGeom shapes — yellow
  wedge (36×13) + "E" (15×18) + "Y" (18×18) — emitted at the correct positions with
  the correct fill (#ffe600) but with collapsed paths: `M0.02,0 L0,0.01 L0.02,0 Z`
  for a shape that must fill 36×13. Root cause: the custGeom path coordinate space —
  `<a:path w="" h="">` declares its own guide-scale units, and the walker/renderer
  treats raw point coordinates at face value (or scales by the wrong denominator),
  collapsing any custGeom whose path units ≠ its pixel extent. The title slide's big
  logo (an image + text, not custGeom) renders fine, and the \$REFERENCE_DECK greps
  never caught it: `LOGO-PRESENT` tested "a jpeg exists anywhere in the HTML" (the
  title-slide background) — not "the master logo paints on content pages". Reference
  shows the logo on every content page (x≈1140-1235, y≈645-705); ours paints nothing
  there. Phase-05 roadmap SC1 says "logo present" — this is the residual half of SC1.
- **prstDash presets emit raw ratios as pixels.** The trust-boundary vertical line
  (page 20: `left:353;top:179;height:322`) emits
  `stroke="#ff736a" stroke-width="3" stroke-dasharray="4,3"` — the OOXML `dash`
  preset's 4-on/3-off ratios are unit-less (multiples of line width), so the correct
  CSS is `stroke-dasharray="12,9"` (4×3px, 3×3px). Ours renders ~4px dots where the
  reference shows ~12px dashes. Same class likely behind page 6's vertical strip and
  any other dashed/dotted authored line.
- **roundRect with default adjustment renders a 2-corner, default-radius path.** The
  top-right badge pill (pages 9, 15, 18 — authored 71×286, `rotate(270deg)`,
  adj = 50% → stadium in the reference) emits r = 11.83 = 71 × 16.67% (the spec
  DEFAULT — the authored adj was not applied) and a path that rounds only the
  start/end corners (`M11.83,0 H59.17 A…71,11.83 V286 H0 V11.83 A…Z` — bottom edge
  `V286 H0` is square). Control group proves the split: roundRects with explicit adj
  emit correct 4-arc paths (the p20 stack at r=8, the badge's own 252×45 text box at
  r=22.5 = full stadium). Fix target: the avLst adj read + the default-adj branch of
  the roundRect path builder.
- **Tight single-line text boxes overflow into their neighbors (text-metric class,
  distinct from the wrap-overlap).** Page 14's left list is authored as
  bold-title + indented-body *pairs*, each line its own text box (`top:205;
  height:19`, `top:227`, `white-space:nowrap`, flex column, `font-size:16`). The
  substituted font's ascent+descent exceed 19px, so the bold line's glyphs paint
  y223-243 — spilling ~18px below its box and directly over the body line at
  top:227 (the PDF keeps them disjoint at 209-219 / 231-242). Five collisions on
  that page alone; the same mechanism paints the page-6 "Will it survive…" /
  "Needs both pillars" and page-16 "Evidence…" collisions. Deck-wide census of the
  fresh HTML: **246 text boxes with height < 1.35 × font-size** (86 at 23px/18.67,
  66 at 19px/16, 27 at 26px/21.33, 19 at 29px/24) — all overflow-prone under
  substitution. Root cause is two-fold: the renderer maps OOXML `a:lnSpc` /
  `spcPct` onto CSS line-height (which centers glyphs *inside* a line box that is
  already taller than the authored one) and never clamps the text block to the
  authored box height (no `overflow` or `max-height` policy), so oversize line
  boxes paint past the box bottom. PowerPoint instead fits the line by font metrics
  and clips/overflows visually only when the text truly cannot fit.
- **Bulleted lists inherit the browser's default `ul` padding (list-indent class).**
  The stylesheet has NO rule for `ul`/`ol`/`li`, and none of the 30 `<ul>` elements
  carry an inline reset — each list gets Chromium's default `padding-inline-start:
  40px; margin: 1em 0` on top of the `li`'s own `padding-left:26px; text-indent:
  -26px`. Measured: page 13's bullet marker at x99-102 vs the reference's x59-63
  (box left:58 — the reference hangs the marker at the box edge); page 6 and page
  14 bullets show the same ~40px shift. The stray 1em top/bottom margins also
  feed the "text sits low" symptom on list-bearing boxes. Fix: emit `ul { margin:0;
  padding:0 }` in the deck CSS (or inline on each `<ul>`), keeping the `li`'s own
  hanging-indent mechanics.
- **Degenerate-extent connector brackets clip their own path (viewport class).** The
  page-6 chevron bracket (a thin gray connector joining the two arrows) is emitted
  as `left:751; top:223; width:1px; height:300px` with svg `viewBox="0 0 1 300"`
  and path `M0,0 L18,0 L18,300 L1,300` — an 18px-wide bracket drawn inside a 1px-wide
  viewport. With `preserveAspectRatio="none"` the x-axis scale is 1:1 but the
  viewport clips at x=1, so only a 1px sliver survives; the reference shows the full
  bracket (vertical run at x≈766 with 18px stubs top and bottom). Same shape family
  as gap 1's zero-extent lines (the `a:ext cx=1` connector), but a different
  mechanism: here the stroke is solid (no gradient), and the fix is the *viewport*
  sizing — derive the SVG width/height from the path's bounding box (plus stroke)
  rather than from the degenerate `a:ext`, so the clamp from 05-01 becomes a
  bbox-based viewport instead of a hard-coded 1.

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
   Cover the wrap-overlap sibling: when a title wraps in a fixed-height block, the
   body must start below the last title line (assert disjoint boxes).
4. **custGeom path scaling**: normalize each `<a:path>`'s point coordinates from its
   declared `w`/`h` space into the shape's pixel extent before emitting; fixture with
   a custGeom whose path units ≠ pixel extent (the master-logo wedge is the real-deck
   instance) asserting the emitted path fills the shape box; the manual-gate check
   becomes: the logo region paints non-background pixels on a content page (not a
   grep for a jpeg anywhere).
5. **prstDash scaling**: convert dash presets to CSS by multiplying the preset ratios
   by the stroke width (`dash` → `4×sw,3×sw`); fixture asserting `stroke-dasharray
   ="12,9"` for a width-3 dashed line.
6. **roundRect adj**: read `avLst` adjustments (all formula forms) into the corner
   radius, and fix the default-adj path branch to emit all four arcs; fixture for
   both the stadium case (adj 50%) and the default case (adj absent → 16.67%, four
   rounded corners).
7. **Tight-box overflow**: fit line boxes by font metrics (not CSS line-height alone)
   and clamp the text block to the authored box (`overflow:hidden` on the `.pp-text`
   wrapper, or a metrics-based line-height that keeps ascent+descent inside the
   authored height); fixture: a 19px-tall box at 16px font must paint its glyphs
   within 19px under a wide/tall substituted font (pixel gate via the exporter).
8. **List padding**: add `ul, ol { margin:0; padding:0 }` to the deck stylesheet;
   fixture asserting a bullet marker's x equals the box's left edge.
9. **Connector viewport**: derive the SVG viewport from the path bbox + stroke width
   (not from the degenerate `a:ext`); fixture: a 1px-wide connector whose path spans
   18px must emit a viewport that contains the whole path.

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
- Direct visual inspection of generated-vs-reference pairs (p05/html/NN.png vs
  pdf/page-NN.png, read as images): pages 1, 6, 7, 8, 9, 13, 14, 16, 20, 21 — title
  slide near-identical (gradient frame paints; diff blob = stroke AA/gradient
  distribution); page 9/15/18 badge pill square vs stadium; page 6 missing chevron
  bracket + "Will it survive…"/"Needs both pillars" overlap; page 7 structurally
  identical (flow band, chevrons, cards, down-arrow all match) apart from known
  classes; page 8 red-box text confirmed centered in both (false alarm); page 13
  bullet markers ~40px right of the reference; page 14 five bold-title/body-line
  collisions (19px boxes, glyphs painted y223-243); page 16 concentric diagram
  correct with ~6px offsets + the Evidence-card title/body overlap; page 20 stack
  offsets + dotted-vs-dashed trust boundary + missing EY logo; page 21 cards
  correct, Friday accent bars missing.
- Overflow census (fresh HTML): 246 text boxes with height < 1.35 × font-size — the
  substituted-font overflow class; glyph-row scan on page 14's "Written conventions"
  box: ours y223-243 (box top:205 h:19) vs PDF 209-219 — spills 18px onto the next
  box. Bullet-marker scan: page 13 ours x99-102 vs PDF x59-63 (box left:58); the
  stylesheet has zero `ul`/`ol`/`li` rules and 0 of 30 `<ul>` carry an inline reset.
  The remaining unclassified diff bands (13/22/23/24 full-width rows, 18/25 blocks,
  4's web, 12's pair) classify as minor-offset + inner-text floor: painted counts
  within 1-2%, solid-row counts within 1 row — no missing structure.
- Markup evidence (p05/conversion.html): badge pill path `M11.83,0 …V286 H0 V11.83…`
  (2 arcs, default radius) vs the correct 4-arc stadium on its own 252×45 text box;
  logo custGeom paths `M0.02,0 L0,0.01 L0.02,0 Z` (36×13 wedge); trust line
  `stroke-dasharray="4,3"` at `stroke-width="3"`.
- The 05-03 preset census ran clean on the deck (zero approximated presets) — no
  preset-class gaps remain (custGeom scaling and prstDash are path/line-style
  fidelity, not missing presets).
