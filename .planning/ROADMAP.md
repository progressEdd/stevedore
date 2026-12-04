# Roadmap: stevedore

## Overview

<One paragraph describing the journey from start to finish.>

## Next up

**Phase 06: render-residuals** (minted from banked todos 09 `pstyle-theme-reference-fills` + 10 `deck-render-residual-gaps`)

## Phases

<!-- live phases only — shipped phases are archived to RELEASES.md at the archive cadence -->

- [ ] **Phase 06: render-residuals** — deliver the 2 pending todos: todo 09's latent `p:style` theme-reference fill resolution and todo 10's nine review-time render-fidelity gap classes (gradient-stroked zero-extent paint, footer-rule extent, anchored-text placement, custGeom path scaling, prstDash ratios, roundRect adj, tight-box overflow, list padding, connector viewport)

## Phase details

<!-- live phases only -->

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

<!-- Shipped: 01 pptx-to-html (2026-11-20) · 02 roundtrip-fidelity (2026-11-24) · 03 master-capabilities (2026-11-25) · 04 conversion-fidelity (2026-12-02) · 05 layout-fidelity (2026-12-03) — archived in RELEASES.md R1 -->

<!--
Conventions:
- Integer phases (1, 2, 3) are planned work; decimal phases (2.1) are urgent insertions.
- Phase numbering never restarts; completed milestones collapse into <details> blocks.
- Only /skill:review (ship) ticks boxes or edits history here.
-->
