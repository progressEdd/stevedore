# Roadmap: stevedore

## Overview

<One paragraph describing the journey from start to finish.>

## Next up

- [ ] **Phase 07: fidelity-residuals** — deliver the four banked pending todos (11–14)

## Phases

<!-- live phases only — shipped phases are archived to RELEASES.md at the archive cadence -->

- [x] **Phase 06: render-residuals** — deliver the 2 pending todos: todo 09's latent `p:style` theme-reference fill resolution and todo 10's nine review-time render-fidelity gap classes (gradient-stroked zero-extent paint, footer-rule extent, anchored-text placement, custGeom path scaling, prstDash ratios, roundRect adj, tight-box overflow, list padding, connector viewport)
- [ ] **Phase 07: fidelity-residuals** — deliver the four banked pending todos (11–14)

## Phase details

<!-- live phases only -->

### Phase 07: fidelity-residuals

- **Goal:** Deliver the four banked pending todos — 11 thin-stroke outline offsets, 12 hidden-slide render crash, 13 arrow-preset adj swap, 14 off-slide code export — closing the remaining non-floor deck-gate residual classes and fixing the export leg.
- **Depends on:** Phase 06 (rides its deck-gate machinery; p06 diff artifacts are the regression targets)
- **Requirements:** FR-01 … FR-05
- **Success criteria** (what must be TRUE):
  1. Thin-stroke outlines land at the PDF witness — page-1 frame, page-7 card row, page-6 bracket measured against the p06 diff artifacts; residual font-floor stays accepted (FR-01)
  2. Non-default-adj arrows render the authored shape — OOXML adj semantics in `arrow()`/`notchedRightArrow`, family audited, paint-level proportion fixture green (FR-02)
  3. `export-slides.mjs` exits 0 on hidden-slide decks by default, skipping hidden slides with a stderr notice; fixture green (FR-03)
  4. Exported pptx carries no off-slide shapes; land-e slide 9 drops from 12.41% to its siblings' 5–8% band on regeneration (FR-04)
  5. Live deck gate on Day1–4 runs clean — captures complete, numbering pairs with the PDF, no newly flagged pages beyond the floor (FR-05)

Plans:
- [x] 07-01: Hidden-slide capture — default `.pp-slide:not([hidden])` + stderr skip notice + regression fixture (wave 1)
- [x] 07-02: Arrow-family adj semantics — OOXML stem/head reading + vendored-table oracle + family audit (wave 2)
- [x] 07-03: Export leg — off-slide shape clipping in vendor/dom-to-pptx + FR-04 fixture + canonical land-e measurement (wave 3)
- [x] 07-04: Thin-stroke outline offsets — classify, fix what the pipeline rounds, measure the reduction (wave 4)
- [x] 07-05: Live deck-vs-pdf gate — scrambled-formatting Day1–4, full chain from scratch (wave 5)
- [x] 07-06: reference/fidelity.md phase-07 rows + full-suite sweep + phase sign-off (wave 6)
- [x] 07-FX1: fix round-1 gap 1 — ancestor-clip-aware export: collect() tracks the overflow-clip rect, clipItemsToSlide clips at slide ∩ ancestor; land-e slide 9 10.76 → 9.17% (PARTIAL, honest-verdict discipline), y691–719 code-line ink retired, FR-04 holds deck-wide (wave 7)
- [x] 07-FX2: fix round-1 gap 2 — gradient-preserving a:srcRect crop attempted, measured (slide 17 38.27 → 26.54, bar ≤ 21.0) and REVERTED per the regression law; drop-vs-clamp follow-up recorded (wave 7)
- [x] 07-FX3: fix round-2 gap 1 — border-area stroke alignment (half-stroke inset on uniform-border shape rects, fixture-pinned): land-e slide 9 9.17 → 8.93% FLAGGED→ok, strip 1,168 → 585, glyph floor proven rasterization-level by construction (PARTIAL, accept record complete) (wave 8)
- [x] 07-FX4: fix round-2 gap 2 — converter srcRect crop semantics fixed (window-mapped img, root cause of FX2's miss) + 07-FX2's a:srcRect crop re-landed: land-e slide 17 38.27 → 20.40% (bar ≤ 21.0, baseline 20.83) RESTORED (wave 8)
- [x] 07-FX5: fix round-3 gap 1 — both remaining levers closed by measurement: fractional-px converter geometry landed then REVERTED per the regression law (slide 8 +0.15 pp reproducible; quantization mechanism disproved) + in-chromium font probe = measured no-op (family component of the glyph floor is zero); accept record complete, net diff empty (wave 9)

### Phase 06: render-residuals

- **Goal:** Close the two banked render-fidelity todos — todo 10's nine residual gap classes from the phase-05 real-deck manual gate and todo 09's latent `p:style` theme-reference fill resolution — so the deck renders faithfully: every authored paint actually paints, verified against the PDF witness (the deck's authored data is the source of truth; the PDF is the visual comparison).
- **Depends on:** Phase 05 (rides its layout-geometry fixes and the `$REFERENCE_DECK` gate; image-diff and capture machinery from 02–05)
- **Requirements:** from grilling (consolidates banked todos 09 + 10)
- **Success criteria** (what must be TRUE):
  1. Gradient-stroked zero-extent geometry paints — title/footer rules, page-8 vertical line, Friday accent bars all visible; guarded by paint-level (pixel) regression fixtures, not markup asserts
  2. `p:style`-only shapes resolve `fillRef`/`lnRef` through the theme `fmtScheme` as the lowest-precedence layer under explicit `spPr`/`a:ln` — the synthetic probe paints
  3. custGeom paths normalize from declared `w`/`h` into pixel extent — the interior-page master logo paints on content pages (paint check, not a jpeg grep)
  4. prstDash emits stroke-width-scaled dash arrays and roundRect reads `avLst` adj with 4-corner paths — the badge pill renders the authored stadium
  5. Text-block metrics match PowerPoint placement — anchored/centered text at PDF glyph rows, tight boxes don't overflow into neighbors, bulleted lists drop the browser default `ul` padding
  6. The `$REFERENCE_DECK` manual gate shows the per-class outcomes — rules/logo/badge paint, page-14 collisions gone, title rows at the PDF's glyph rows — with no newly flagged pages; the footer rule paints at its authored extent (any 140 px tail vs the PDF's own render is accepted drift); the accepted font-substitution floor stays accepted

Plans:
- [x] 06-01: The paint-gate harness — background-diff counters + converter-fixture capture (wave 1)
- [x] 06-02: Shape-level paint classes — gradient zero-extent paint, prstDash scaling, path-bbox viewport (wave 2)
- [x] 06-03: Text-placement classes — real anchoring + half-leading nudge, tight-box clamp, `ul` reset (wave 2)
- [x] 06-04: Geometry-path classes — custGeom path-space normalization + round-corner `avLst` adj (wave 2)
- [x] 06-05: `p:style` theme-reference fills — fmtScheme parse, phClr, lowest-layer merge (wave 3)
- [x] 06-06: The ship gate — manual-gate region outcomes, footer verification, regression sweep (wave 4)

## Progress

| Phase | Plans complete | Status | Completed |
|-------|----------------|--------|-----------|
| 06 render-residuals | 6/6 | Shipped | 2026-12-08 |

<!-- Shipped: 01 pptx-to-html (2026-11-20) · 02 roundtrip-fidelity (2026-11-24) · 03 master-capabilities (2026-11-25) · 04 conversion-fidelity (2026-12-02) · 05 layout-fidelity (2026-12-03) — archived in RELEASES.md R1 -->

<!--
Conventions:
- Integer phases (1, 2, 3) are planned work; decimal phases (2.1) are urgent insertions.
- Phase numbering never restarts; completed milestones collapse into <details> blocks.
- Only /skill:review (ship) ticks boxes or edits history here.
-->
