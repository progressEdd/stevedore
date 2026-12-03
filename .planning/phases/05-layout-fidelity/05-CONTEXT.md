# Phase 05 layout-fidelity Context

**Gathered:** 2026-12-02 — via `/skill:define` grilling

**GitHub parent:** #105

## Goal

Close the pptx→html layout-geometry gaps found against the ground-truth PDF after phase 04's defect fixes: placeholder geometry inherited from layout/master, layout decoration shapes rendered, rotated/vertical text honored, grouped-shape child offsets fixed.

## Decisions

| # | Question | Decision | Why | Issue |
|---|-----------------------------------|-------------------|---------------------------|
| 1 | Which gap classes gate the phase? | All four — placeholder geometry inheritance, layout decoration shapes, rotated/vertical text, grouped-shape offsets | They are one coherent layout-fidelity layer; fixing only the worst still leaves the deck visibly broken | #106 |
| 2 | Acceptance evidence per gap class? | Both synthetic and reference deck — committed synthetic fixtures per gap class with automated geometry assertions, plus the `$REFERENCE_DECK` manual gate with side-by-side PNG pairs (render vs PDF) in the gitignored internal area and a per-slide sign-off checklist at review | The phase-04 pattern proven there; fixtures are tiny/rights-free/CI-runnable, the real deck is the ground truth | #107 |
| 3 | Witness byte-stability policy for intentionally-changed output? | Re-baseline at ship — update affected witness snapshots (LAND.E witness set, round-trip artifacts) once, with the expected drift documented; run-to-run determinism stays required; byte alarms still catch accidents afterward | The phase's purpose is changed output — an un-rebaselined witness would ring on every intentional fix | #108 |
| 4 | Roundtrip / engine-B in verification? | Extract-render gates the phase; one ship-time regression sweep re-runs the canonical LAND.E roundtrip (both engines) to confirm nothing downstream broke and refreshes witnesses | The changes are extract-side; the roundtrip is the regression net, not the gate | #109 |
| 5 | Minor tier and the fidelity bar? | Promoted to gating — all identified drift classes (four major + the minor tier) must be resolved; keep going until the HTML is a 1:1 copy of the source deck's render | User call: the deliverable is fidelity, not partial fidelity | #110 |
| 6 | Escape hatch for practically-unfixable drift? | Hard bar with a sign-off escape hatch — every known item gets fixed; the only way one doesn't is explicit user acceptance at review, recorded as accepted-drift with a reason; no silent deferrals | Absolute bars make phases unshippable; silent deferrals betray the 1:1 promise | #111 |
| 7 | Comparison instrument under the 1:1 bar? | A small zero-dep image-diff net — per-slide pixel-compare of render PNG vs PDF PNG (diff score + diff image) feeding the review sign-off checklist — built on a **separate branch off `00-experiments`**, runnable in parallel with the fix work, **exporting its diff artifacts into the gitignored internal-tests folder** (the deck-vs-pdf comparison home) so review reads from one place; human sign-off stays the final judge | Eyes-only across 26 page pairs misses fine geometry; parallel experiments-track build keeps it off the master code path; artifacts stay out of VCS per the fixture doctrine | #112 |
| 8 | Font-substitution floor? | No font work at all — no Carlito install, no embedding; the emitted font stacks render with browser-available defaults; diff thresholds sit above the measured substitution floor and the 1:1 claim states the font caveat | Machine stays untouched; the PDF is itself a substituted render, so pixel-exact text was never on the table | #113 |
| 9 | Footer-class rendering when the inheritance chain is empty? | Inherit from the master — full placeholder geometry inheritance (slide → layout → master, exact (type, idx) match first, type-only fallback), no calibrated PDF-matching constants: "Page N" lands at the master's rect (bottom-left x≈48), footer text at x≈158, matching the deck's authored layout; the ground-truth PDF's footer-band placement (text at x≈48, bare number bottom-right) is expected drift, signed off at review | The user validated the pre-#104 output's master-inherited footer placement as "the right place" — the deck's authored layout (and PowerPoint's master consultation) is the target, not the PDF renderer's own defaults | #114 |
| 10 | Missing connector/geometry presets? | Census the deck's missing presets and implement each as a general reusable geometry (bentConnector3 at minimum); the remaining ~90 stay box-fallback + diagnostic until a deck needs them | Presets are permanent general capabilities; the deck's needs bound the scope | #115 |
| 11 | Latent `p:style`-only shapes render invisible (zero instances in this deck)? | Bank as a todo — out of this phase's 1:1 bar (the deck doesn't exercise it); follow-up work with its own synthetic fixture | Scope discipline: the bar is fidelity to this deck; latent correctness gaps get their own tracked work | #116 |

## Constraints

- Carried from phase 04: the real deck is addressed only via `$REFERENCE_DECK` — its filepath and name never appear in commits, docs, or the planning folder; conversion fixtures/comparison artifacts stay gitignored; a PDF export of the source deck (slides only) is ground truth; hidden-slide emission (render + flag) is locked — do not reopen
- Extract output changes are intentional this phase: affected witnesses re-baseline once at ship with the drift documented (decision 3); run-to-run determinism stays required; dom-to-pptx output for fixed inputs stays byte-stable
- No silent deferrals — a drift item escapes the 1:1 bar only via explicit user sign-off at review, recorded as accepted-drift (decision 6)
- The image-diff net lives on a branch forked from `00-experiments`, developed and run in parallel — it is not part of the master code path this phase (decision 7)
- Extract render-output changes must not break downstream consumers — `render/export-slides.mjs` PNG capture, engine-B's `.pp-slide` adapter, `roundtrip.sh` — covered by the ship-time regression sweep (decision 4)

## Open questions

- (research) OOXML placeholder-inheritance semantics — how slide shapes with `ph` and no `xfrm` inherit geometry from layout, the layout→master chain, `idx`/type matching rules
- (research) Which layout-layer non-placeholder decoration shapes must render, their z-order relative to slide background/content, and how rendering them avoids re-introducing the phase-04 phantom-prompt-text defect
- (research) Inventory of `bodyPr` vertical-text modes and `xfrm` `rot`, and their correct CSS mapping (writing-mode / transform) through our text engine
- (research) Group offset math (`chOff`/`chExt` child-coordinate scaling) behind the chevron misalignment
- (research) Root causes of the minor tier — bullet indent/marker shape, line-height tightness, diagram box-geometry offsets
- (research) Current structure of the four named files (`extract/src/pptx/slide.js`, `render/context.js`, `render/slide.js`, `render/shape.js`) — where the walk emits shapes, where positions are computed, where the phase-04 placeholder suppression lives; phase-04 synthetic-fixture suite shape to extend
- (research) Witness inventory — exactly which stored artifacts pin extract-derived output bytes (LAND.E witness set, md5 gates) so the ship-time re-baseline sweep has a complete list
- (research) `00-experiments` branch state — baseline and conventions for the image-diff branch
