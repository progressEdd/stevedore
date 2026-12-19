---
name: arrow-preset-adj-swap
captured: 2026-12-18
what: "the arrow-family presets (rightArrow/leftArrow/upArrow/downArrow, notchedRightArrow) read adj1/adj2 swapped vs OOXML — adj1 is the stem thickness and adj2 the head length in OOXML, ours inverts them, so any non-default-adj arrow renders the wrong shape (reads as 'the arrows aren't aligned' in the deck-vs-pdf diffs)"
severity: medium
context: "Found forensically during the first scrambled-formatting deck-vs-pdf run (2026-12-18, 00-supporting-files/data/internal-tests/deck-vs-pdf/): all 41 default-adj arrows measured aligned within 0-3px, but exactly the 3 authored non-default-adj arrows distort — the two readings coincide at the OOXML default adj 50000/50000, which is why every earlier gate (LAND.E carries default-adj arrows only) passed clean."
files:
  - extract/src/geometry/presets.js:49-54
  - extract/src/geometry/presets.js:126-131
  - extract/src/geometry/presets.js:304-310
---

## Problem

`arrow()` (the base builder for rightArrow/leftArrow/upArrow/downArrow, `extract/src/geometry/presets.js:49-54`) maps the two adjustment values opposite to the OOXML preset definitions:

- **OOXML** (authoritative formulas in the vendored `vendor/PPTX2HTML/src/geometry/presets.js`): `adj1` = **stem thickness** — rightArrow `dy1 = h×adj1/200000` (stem half-height), upArrow `dx1 = w×adj1/200000` (stem half-width); `adj2` = **head length** — rightArrow `dx1 = ss×adj2/100000`, upArrow `dy2 = ss×adj2/100000`, each clamped by `maxAdj2`.
- **ours**: `L = min(ss×adj1/100000, w/2)` (head length from **adj1**) and `hh = h×adj2/200000` (head half-height from **adj2**, i.e. the stem/head width split).

At the default `50000/50000` the two readings produce the identical shape — every default-adj arrow renders exactly right — but any authored non-default adj distorts the geometry. `notchedRightArrow` (`:304-310`) shares the same swapped mapping (its adj3 notch is separate). In the scrambled-formatting run the distortion is plain: day4 slide5's upArrow (13.44×19.2px, adj1=17262, adj2=50000) renders in our capture as a 6.7px-wide stem with a 2.3px stubby head, where the authored shape (and the LibreOffice PDF witness) has a 1.2px stem under a 6.7px triangular head spanning the full 13.44px width. In the diff images this reads as "the arrows aren't aligned".

## Solution

- Swap the mapping in `arrow()` to the OOXML semantics: head length `L = ss×adj2/100000` clamped by `maxAdj2` (rightArrow: `100000×w/ss`; upArrow: `100000×h/ss`), stem half-height `hh = h×adj1/200000`; apply the same fix to `notchedRightArrow` (keep its adj3 notch).
- Audit the rest of the arrow family against the vendored preset table (`bentArrow`, `circularArrow`, `curvedRightArrow`, `upDownArrow` …) — their own formulas may have the same inversion or different ss-scaling.
- Secondary fidelity detail worth folding in: OOXML rightArrow slopes the head's rear corners (`dx2 = dy1×dx1/hd2`, `x2 = x1−dx2`); ours emits a vertical back edge.
- Regression coverage: a non-default-adj fixture (e.g. upArrow adj1=17262/adj2=50000) with a **paint-level** proportion assert (stem ≈1px, head ≈7px) rather than a path-string snapshot; verify against the deck-vs-pdf day4 artifacts (`png/day4/05.png` vs `pdf/day4/page-05.png`).

## Research

- Authoritative semantics, vendored `vendor/PPTX2HTML/src/geometry/presets.js` (OOXML presetShapeDefinitions as data): `rightArrow` gd `maxAdj2 */ 100000 w ss; … dx1 */ ss a2 100000; x1 +- r 0 dx1; dy1 */ h a1 200000` — adj2 = head length, adj1 = stem half-height; `upArrow` gd `dy2 */ ss a2 100000; y2 +- t dy2 0; dx1 */ w a1 200000; x1 +- hc 0 dx1` — adj2 = head height, adj1 = stem half-width; `notchedRightArrow` same mapping + notch; `bentArrow` `th */ ss a1 100000` (adj1 = shaft thickness).
- Empirical witness (day4 slide5, deck-vs-pdf run): authored upArrow x208 y326 13.44×19.2px fill #747480, `avLst adj1=17262 adj2=50000`, no enclosing group scaling (grpSp is identity: chOff==off, chExt==ext); a separate 1.75pt vertical connector (x215 y328 h63, same gray) shares the region and accounts for the 2px column below. Pixel maps: the PDF paints a 7-row triangular head (1→12px wide, base = full box width) + ~1.2px stem = exactly `ss×adj2` and `w×adj1/200000`; ours paints a 2-row 7px cap + 6.7px-wide 16-row stem = exactly the swapped reading (`ss×adj1`, `w×adj2/100000`).
- Full-deck census (connected-component blob bboxes by authored fill color, 44 arrows across the four decks): every default-adj arrow sits within 0-3px of both its authored box and the PDF blob — genuinely aligned; the only outliers are the 3 non-default-adj arrows: day4 s5 upArrow (adj1=17262, badly distorted), day4 s6 downArrow (adj1=14286, badly distorted), day1 s6 rightArrow (adj2=58106, mild: ours 42×37 vs pdf 44×41).
- The bug is silent at defaults, so the phase-05/06 real-deck gates (LAND.E: default-adj arrows only) and the 54-preset test fixtures (presumably default adj) never exercised it.
- Distinguished from the same run's other red: the recurring full-width band diffs are witness-side (LibreOffice paints gradient-stroked connectors flat `A420F8` and adds a theme-shadow halo; our render is faithful to the authored 3-stop gradient) — not this class; and the 1px edge offsets are the banked todo-11 thin-stroke class.

## Decisions

- The OOXML preset definitions (as carried by the vendored PPTX2HTML presets table) are the source of truth for adj semantics; the LibreOffice PDF witness corroborates but is not the authority.
- "Arrows aren't aligned" in this run decomposes into this adj-swap distortion (ours to fix) plus the already-banked thin-stroke 1px floor (todo 11) — there is no separate alignment/placement bug to chase.
- Default-adj arrows need no backfill; all prior gate results stand.
