---
name: slide9-text-rasterization-floor
captured: 2026-12-20
what: "land-e slide 9 sits at 8.93% ok vs FR-04's promised 5–8% siblings' band; the 0.93-pp / ~8,500-px overshoot is glyph rasterization inside correctly-positioned, correctly-fonted boxes — sub-pixel text placement, in-box line metrics, and AA-phase differences between the PDF witness's flow layout and the converter's fixed boxes; every other lever is measured closed"
severity: low
context: "Accepted at phase-07 ship (VERIFICATION.md round 4, ## Accepted gaps): the user chose to bank the lever rather than fix in-phase. Complete measured record: 07-FX3-SUMMARY (decomposition), 07-FX5-SUMMARY (both levers closed by measurement — fractional-px geometry REVERTED per the regression law, font-family probe = measured no-op)."
files:
  - extract/src/render/text.js
  - extract/src/render/fonts.js
  - extract/src/pptx/text.js
  - extract/src/pptx/slide.js
---

## Problem

Phase 07 closed FR-04's mechanism, stray-ink, and flagged-class clauses (off-slide clip + ancestor clip + a:srcRect crop + border-area stroke alignment; deck-wide 327 pairs / 0 off-slide; slide 9 FLAGGED→ok at 8.93%, y693–719 stray ink 0 px), but the numeric band clause ("slide 9 falls into its siblings' 5–8% band") fails at 8.93% > 8.0. The residual is fully decomposed (bands sum exactly to slide 9's 81,426 differing px, round-4 re-measured):

- glyph rasterization y160–675 = 70,227 px (7.70%) — the same font (in-chromium probe: reference mono stack ≡ converter chain, identical fractional widths), same boxes, different AA/sub-pixel phase
- panel top/bottom border class = 3,413 px (0.37 pp) — NOT converter integer-px quantization (07-FX5 disproved that: fractional-px emission left it pixel-identical)
- panel chrome/fade ≈ 7,786 px

Both levers the gap ever named are measured closed: (a) fractional-px converter geometry regressed the gates and was reverted byte-exact (`6588974`); (b) the font-family re-open is a measured no-op (family component = zero). What remains needs ~8,500 px (~12% of the glyph band). The 07-FX5 lesson that scopes this todo: the glyph component is phase-sensitive in BOTH directions (+1,601 px under a geometry shift) — it must be measured per-slide per-lever, never predicted.

Hard caveat: the reference render is chromium's PDF text path and the roundtrip is chromium's DOM text path — different rasterization kernels. Some of the 70,227 px is irreducible at any positioning; the reducible fraction has never been measured.

## Solution

Probe-first, then a conditional lever, under the phase-07 regression law:

1. **Probe**: measure per-line baseline/advance deltas between the reference render and the roundtrip render on slide 9 (same method family as the 02-FX9 / 07-FX5 in-chromium probes) — quantify how much of the 70,227-px band is sub-pixel placement (movable) vs kernel AA (irreducible). If the movable fraction × achievable alignment < ~8,500 px, record the measured no-op and close the todo — never paper over.
2. **Conditional lever**: sub-pixel baseline alignment in `extract/src/render/text.js` (fractional line-box positioning matching the reference's flow-layout baselines; in-box line metrics/half-leading already exist from phase 06 — extend to sub-px). Per-slide measured on land-e AND the four scrambled-formatting Day decks (the Day gates are the regression law's guard: no page newly flagged, no mean rising).
3. Success bar = the requirement's own clause: land-e slide 9 ≤ 8.0% with the strip class not regressing; honest PARTIAL verdict + accept record if the measured floor caps above it.

## Evidence (preserved)

- `00-supporting-files/images/18-slide9-text-rasterization-floor/20261220073850/` — slide 9 and slide 17 reference/roundtrip/diff trios from the round-4 verification (`/tmp/land-e-verify4/`, transient) plus DIFF-REPORT.md
- `.planning/phases/07-fidelity-residuals/07-FX3-SUMMARY.md` (decomposition + border lever)
- `.planning/phases/07-fidelity-residuals/07-FX5-SUMMARY.md` (both levers measured to closure; the +1,601-px phase-sensitivity lesson)
- `.planning/phases/07-fidelity-residuals/VERIFICATION.md` round 4 (gap 1 + the accepted-gaps record)

Canonical loop: source `00-supporting-files/data/land-e-tests/reference/slides.html`; regen + gates + diff per the 07-FX plan standing facts (`scripts/roundtrip.sh`, `slide_diff.py`, the python3-zipfile FR-04 sweep).
