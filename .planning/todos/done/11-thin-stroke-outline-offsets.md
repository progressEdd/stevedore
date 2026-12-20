---
name: thin-stroke-outline-offsets
captured: 2026-12-08
what: "Post-phase-06 deck gate residual: thin-stroke decorative outlines (frame, card/panel borders, rules, bracket) sit 1–3px off the PDF witness — bounded ceiling ≈0.2–0.3% of the mean diff"
severity: low
context: "Forensics pass (2026-12-08, post-ship of phase 06) on the p06 gate artifacts (00-supporting-files/data/internal-tests/deck-vs-pdf/p06/diff/ — 26 pages, mean 7.94%, flagged {4,6,7,11,13,14,16,24} all ⊆ phase-05's set): the residual is ~95% the accepted font-substitution floor (block extents measured Δ≤4px on p14/p25/p7/p26 — placement is right; the red is intra-block glyph/line micro-offset). The one actionable class: stroke-outline offsets — title-slide slanted frame (~15K px, a third of page 1's diff; comps x51-649 y135-572 + x114-649 y149-593), page-7 card row (3× ~2000px, 290x77 @ y259-335), page-14 Repeat/Adjust/Avoid + dashed boxes, page-16/21/25 panel borders, page-1 agenda rules, page-6 bracket (1600px, x752-776 y222-523 — both columns red: ours x768-769 vs PDF x774-776). Toolkit: `analyze_regions.py`/`classify_regions.py`/`slide_diff.py` at the repo root of the pushed `image-diff-net` branch (hardcoded paths — patch HOME to the deck-vs-pdf dir and pass the version dir; slide_diff.py needs REPO_ROOT env). The p06 artifacts are gitignored and regenerable on any machine with $REFERENCE_DECK set via the deck-gate runbook in .planning/phases/06-render-residuals/06-06-SUMMARY.md (tracked)."
files:
  - extract/src/render/paint.js
  - extract/src/render/shape.js
  - reference/fidelity.md
---

## Problem

The phase-06 deck gate closed all nine residual gap classes and cleared pages 5/8/19/21, but the flagged set is still 8 pages (mean 7.94% vs phase-05's 8.79%). Forensic classification of the fresh p06 diffs shows the remaining red is ~95% the accepted font-substitution floor — every sampled text block sits within 4px of the PDF's envelope (p14 title Δ−3/−3, p25 column Δ−4/−2, p7 banner Δ0/0, p26 legal Δ0/0). The one class with fixable structure: thin-stroke decorative geometry paints but its outline sits 1–3px off (or renders at slightly different weight) versus the PDF's own render — every outline pixel red while fills match. Small absolute area (≈45–50K px total ≈ 0.2–0.3% of the mean) but it is the only remaining non-floor, non-accepted signal in the diff.

## Solution

Investigate the emission-side stroke pipeline: EMU→px stroke-width rounding (`parseFloat(v) * line.w` and the `svgPaint` stroke attributes in `paint.js`) and outline/box positioning rounding in `shape.js` (path coordinates vs the PDF's sub-pixel placement — border-box vs outline rendering). Candidate fixes: keep stroke widths in fractional px instead of rounding, and align emitted path coordinates to the half-pixel grid where the PDF's strokes land. Verify against the p06 diff artifacts (the component bboxes in the context line are the regression targets: the page-1 frame, page-7 card row, page-6 bracket column pair). Record the outcome in `reference/fidelity.md`'s tier table.

## Research

- Forensics run 2026-12-08 with the 05-05 toolkit (`analyze_regions.py`/`classify_regions.py`/`slide_diff.py`, committed at the repo root of the `image-diff-net` branch; run from /tmp with HOME patched to the deck-vs-pdf dir and a version argument p05/p06): unclassified components 325 (p05) → 338 (p06) while total differing px dropped −199,335 — the residual concentrated into diffuse intra-block noise plus the outline class.
- Block-extent measurements (ink-row scan, ours vs `pdf/page-NN.png`): p14 title block ours y30-76 / pdf y33-79; p25 right column ours y199-353 / pdf y203-355; p7 dark banner y123-204 both; p26 legal block y60-339 both (280 ink rows each).
- Diff-image eyeball of pages 1/7/14/26: text double-exposed = intra-block micro-offset (floor); outlines fully red = the stroke-offset class; footer band + pagenum corner behave per their accepted records.
- Quantified ceiling: even a perfect fix of the outline class moves the mean by ≈ −0.2 to −0.3% (7.94% → ~7.6–7.7%); everything else is decision-8 floor.
- A second candidate class (small-print line-spacing distribution, the p26 +0.26% regression) was examined and rejected — same block envelope and ink-row count; tuning inter-line distribution to match a substituted-font PDF contradicts authored-data-as-truth.

## Decisions

- The authored deck is the source of truth; the PDF is only a visual witness — never tune the render to match the substituted-font PDF's glyph/spacing choices (the reason the line-spacing candidate was rejected).
- The font-substitution floor stays accepted (CONTEXT decision 8; no font work).
- Parked at low severity: pursue only inside a future render-fidelity pass, never as a standalone hotfix.
