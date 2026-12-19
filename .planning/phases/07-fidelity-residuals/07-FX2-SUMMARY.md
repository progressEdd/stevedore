---
status: complete  # complete | blocked — a blocked run still writes this record in full
duration: 30min
key-files:
  created: []
  modified:
    - vendor/dom-to-pptx/VENDORED.md  # 07-FX2 divergence note — attempted + REVERTED record (the fix/fixture commits were reverted by the regression law; only the note survives on the branch)
requirements-completed:
  - "VERIFICATION gap 2 (FR-04 partial) — crop route ATTEMPTED and MEASURED, not restored: clamped image items cropped via pptxgenjs sizing <a:srcRect> landed correctly (a:srcRect present in land-e slide17.xml; FR-04 held deck-wide, 327 pairs / 0 off-slide) and improved slide 17 38.27% → 26.54%, but NOT the ≤ 21.0 restoration bar (baseline 20.83 / no-clip 20.81). Task 3's decision rule (b) fired: reverted per the regression law (07-04 precedent), attempt + numbers recorded here, drop-vs-clamp for fully-bleed decorations recorded as the follow-up."
key-decisions:
  - "Verdict REVERTED per Task 3(5)(b): the crop policy fired correctly (srcRect present, geometry in bounds, all non-17 slides bit-stable) but slide 17 stayed above the verify bar at 26.54% — never papered over; a lever that cannot win its canonical target is reverted and recorded, not left in."
  - "Mechanism of the residual (recorded as observation for the follow-up, not re-decided): the crop faithfully expresses the post-07-FX1 EFFECTIVE clip (slide ∩ .vs-side ancestor rect). The emitted crop for the left overlay is a:off=(0, 571571) a:ext=(6095848, 6286343) srcRect t=b=10329 — the .vs-side rect starts 60 px BELOW the gradient's authored top, while the no-clip control (20.81%) is PowerPoint's native SLIDE-edge crop showing the full authored bleed. The 07-FX1 SUMMARY already anticipated this ('chrome computes overflow:clip on replaced <img> elements … the plan's .vs-side rects coincide premise did not anticipate'). Crop correctness is not the failure; the effective-bounds choice is — that is the drop-vs-clamp follow-up's territory."
  - "Revert scope follows the 07-04 precedent (one revert commit covering fix + fixtures): the Task 2 crop tests pin the reverted policy and would fail against it, so both commits (9ccb645, d5c4202) were reverted together in 4c2fc8d; the working tree is byte-identical to post-07-FX1 (git diff vs 1810c56 = empty) and the canonical pair re-measured bit-identical to the pre state."
  - "Vendor-direct per the CONTEXT decision; fork sync remains DEFERRED (VENDORED.md)."
deviations:
  - "Task 3's prescribed VENDORED.md note text described the crop policy as landed; since the plan's own decision rule (b) reverted it, the note was adapted to record the attempt + REVERT + follow-up honestly (files: vendor/dom-to-pptx/VENDORED.md; commit 203b216). A note claiming a landed policy that was reverted would be a false record."
  - "The plan-level verify commands GRADIENT-CLAMP (grep \"type: 'crop'\" in src/index.js) and GRADIENT-CLAMP-FIXTURE (grep 'gradient-bleed image crops' in the fixture) passed at their task's completion but no longer match the tree after the sanctioned revert — the Task 3 acceptance criterion explicitly contemplates the revert path ('or the Task 3 revert path taken with the attempt, the numbers, and the drop-vs-clamp follow-up recorded'), and Task 3's verify conjunct pct ≤ 21.0 fails mechanically at 26.54 — recorded, not passed."
  - "Pre-state expected slide 17 ≈ 37.80 per the plan; the surviving /tmp/land-e-fx1 report (the authoritative post-07-FX1 witness, reused per Task 3(1)) reads 38.27 — matching 07-FX1-SUMMARY's recorded +0.47 pp movement. Not material drift: same cause, already investigated and recorded by 07-FX1."
---

# Plan 07-FX2 Summary: Gradient-preserving clamp — crop partially-off-slide image items via a:srcRect, restore land-e slide 17

The crop route landed and worked exactly as designed at the XML level — `<a:srcRect>` in land-e slide17.xml, in-bounds geometry, FR-04 intact, slide 17 improved 38.27% → 26.54% — but missed the ≤ 21.0 restoration bar because the crop expresses the post-07-FX1 effective clip (slide ∩ .vs-side ancestor), not the no-clip control's native slide-edge crop. Task 3's decision rule (b) fired: reverted per the regression law, with the attempt, the numbers, and the drop-vs-clamp follow-up recorded here.

## Accomplishments

- **Crop-instead-of-resize clamp implemented and verified** (Task 1): clamped non-rotated image items keep authored `w/h` and express the clamp as `sizing:{type:'crop'}` — `a:off`/`a:ext` in bounds, content at 1:1; rotated/non-image items keep the resize clamp; warning/stats byte-identical.
- **Gradient-bleed crop fixture with RED witness** (Task 2): the crop test failed pre-fix on the srcRect count (`AssertionError: expected exactly 1 a:srcRect, found 0`) while the in-frame control passed — the fixture pinned the distortion fix, not the geometry. All 6 tests green nix-gated post-fix; the file's pre-existing tests stayed green with no count changes.
- **Canonical land-e regen + measurement** (Task 3): gates PASS (mean 0.982 / min 0.769 / media 15/15); crop fired on slide 17 (srcRect proof below); slide 17 38.27 → 26.54 (−11.73 pp, real improvement) but > 21.0; every other slide bit-identical; slide 9 held 9.17% (07-FX1's verdict); FR-04 deck-wide 327 pairs / 0 off-slide (unchanged).
- **Revert per the regression law**: Tasks 1+2 reverted in one commit (07-04 precedent), working tree byte-identical to post-07-FX1, canonical deck regenerated and re-measured bit-identical to the pre state (all 20 rows), suite green both ways (35/35 nix-gated; bare 0 fail / 21 skipped).
- **Honest follow-up recorded**: the residual is the effective-bounds choice (ancestor rect vs slide edge) inherited from 07-FX1, not crop correctness — the drop-vs-clamp alternative for fully-bleed decorations (named by the gap) is the recorded next lever, and any future crop attempt must also revisit where the clamp bounds come from for overlay bleed.

## Task commits

1. **Task 1: Crop-instead-of-resize clamp policy for image items + rebuild** — `9ccb645` fix(07-FX2): gradient-preserving clamp — crop clamped image items via a:srcRect (VERIFICATION gap 2) — *reverted by `4c2fc8d`*
2. **Task 2: Fixture extension — gradient-bleed crop test + in-frame control + pre-fix RED witness** — `d5c4202` test(07-FX2): gradient-bleed crop fixture — a:srcRect crop + in-frame control (VERIFICATION gap 2) — *reverted by `4c2fc8d`*
3. **Task 3: Canonical land-e regen + slide-17 restoration + VENDORED.md note + SUMMARY** — `4c2fc8d` revert(07-FX2): gradient-preserving clamp + fixture — crop did not restore land-e slide 17 (38.27 → 26.54, bar ≤ 21.0; a:srcRect present), regression law per 07-04 precedent; `203b216` docs(07-FX2): VENDORED.md — gradient-preserving clamp via a:srcRect attempted, REVERTED per regression law (VERIFICATION gap 2)

## Files created/modified

- `vendor/dom-to-pptx/src/index.js` — clamp branch crop policy (Task 1, `9ccb645`); reverted (`4c2fc8d`), now byte-identical to post-07-FX1
- `render/test/offslide-export.test.mjs` — gradient-bleed crop test + in-frame control (Task 2, `d5c4202`); reverted (`4c2fc8d`)
- `vendor/dom-to-pptx/VENDORED.md` — 07-FX2 divergence note: attempt, numbers, revert, deferred fork sync, follow-up (`203b216`)
- `vendor/dom-to-pptx/dist/` — rebuilt after every src change (gitignored)
- `$MAIN/00-supporting-files/data/land-e-tests/**` — regenerated twice (crop policy, then post-revert); gitignored data, never committed

## Decisions & deviations

Decision rule (5)(b) fired and was followed exactly: srcRect present + slide 17 still diverging → revert, record, follow-up. Deviations: the VENDORED.md note text was adapted from the plan's verbatim "landed" wording to an honest "attempted, REVERTED" record (a reverted policy must not be recorded as landed); the plan-level verify greps no longer match the post-revert tree (expected consequence, recorded above); the pre-state slide 17 read 38.27 (the surviving FX1 witness) rather than the plan's ≈ 37.80 estimate — 07-FX1's recorded +0.47 pp movement, not drift.

## Measurements (the record)

**Pre state** (Task 3(1) — `/tmp/land-e-fx1/DIFF-REPORT.md` survived, reused): slide 17 = 38.27% (348,968 px, FLAGGED), slide 9 = 9.17% (83,638 px, FLAGGED — 07-FX1's PARTIAL verdict), mean 13.00%, flagged 5.

**Gate output (crop regen, verbatim):** `mean 0.982   min 0.769` · `media survival: 15/15 (all source media present)` · `PASS` / `ROUNDTRIP-OK` (slide 9 jaccard 0.866, slide 5 0.769, all others 1.000).

**Clip warnings (crop regen, verbatim; slide 17 keeps its 07-03 counts):**
```
[page] dom-to-pptx: slide 2: dropped 0 fully off-slide shape(s), clamped 1 partially off-slide shape(s) to the slide bounds
[page] dom-to-pptx: slide 5: dropped 0 fully off-slide shape(s), clamped 3 partially off-slide shape(s) to the slide bounds
[page] dom-to-pptx: slide 8: dropped 0 fully off-slide shape(s), clamped 4 partially off-slide shape(s) to the slide bounds
[page] dom-to-pptx: slide 9: dropped 20 fully off-slide shape(s), clamped 5 partially off-slide shape(s) to the slide bounds
[page] dom-to-pptx: slide 10: dropped 0 fully off-slide shape(s), clamped 4 partially off-slide shape(s) to the slide bounds
[page] dom-to-pptx: slide 11: dropped 0 fully off-slide shape(s), clamped 4 partially off-slide shape(s) to the slide bounds
[page] dom-to-pptx: slide 14: dropped 0 fully off-slide shape(s), clamped 1 partially off-slide shape(s) to the slide bounds
[page] dom-to-pptx: slide 15: dropped 0 fully off-slide shape(s), clamped 2 partially off-slide shape(s) to the slide bounds
[page] dom-to-pptx: slide 17: dropped 0 fully off-slide shape(s), clamped 4 partially off-slide shape(s) to the slide bounds
[page] dom-to-pptx: slide 18: dropped 0 fully off-slide shape(s), clamped 1 partially off-slide shape(s) to the slide bounds
```

**srcRect proof (crop deck, before revert):** `a:srcRect in slide17.xml: True` — the two overlay pictures: `off (0, 571571) ext (6095848, 6286343) srcRect l=0 r=0 t=10329 b=10329` and `off (6095848, 571571) ext (6095848, 6286343) srcRect l=0 r=45523 t=0 b=0`. Post-revert: `False` (revert is real).

**Per-slide delta table (pre `/tmp/land-e-fx1` → crop `/tmp/land-e-fx2`):**

| page | pre % | crop % | Δ pp | status |
|---|---|---|---|---|
| 1–16, 18–20 | — | — | 0.00 (all rows identical) | stable ✓ |
| 9 | 9.17 | 9.17 | 0.00 | holds 07-FX1's verdict ✓ |
| **17** | **38.27** | **26.54** | **−11.73** | FLAGGED — improved, NOT restored (> 21.0 bar) |
| mean | 13.00 | 12.42 | −0.58 | — |

Slide 17 row verbatim (crop): `| 17 | 26.54 | 242022 | 911800 | FLAGGED |`.

**FR-04 sweep:** crop deck 327 pairs / 0 off-slide (unchanged vs post-07-FX1); post-revert deck re-swept: 327 pairs / 0 off-slide. The crop never authored out-of-bounds geometry.

**RED witness (Task 2(3), verbatim line):** `AssertionError: expected exactly 1 a:srcRect, found 0` — the crop test failed pre-fix on the srcRect count while the in-frame control passed; the old clamp's off/ext equal the crop's, so the fixture pinned the distortion fix, not the geometry.

**Post-revert confirmation:** full regen + re-measure (`/tmp/land-e-fx2-reverted/`) — all 20 report rows byte-identical to the pre state (`diff` of the table rows empty); suite 35/35 nix-gated (0 fail, 0 skipped), bare 0 fail / 21 skipped.

## Verdict — REVERTED (regression law, 07-04 precedent)

The crop cannot win: slide 17 at 26.54% is 5.5 pp above the ≤ 21.0 bar despite the crop firing correctly and improving the slide by 11.73 pp. The residual is structural — the clamp bounds for these overlay items are the post-07-FX1 effective rect (slide ∩ `.vs-side` ancestor, whose top sits ~60 px below the gradients' authored top), while the no-clip control's 20.81% comes from a native SLIDE-edge crop of the full bleed. **Recorded follow-up (the gap's named alternative): drop-vs-clamp for fully-bleed decorations** — and any future restoration attempt must reconcile the effective-bounds question for overlay bleed (07-FX1's own SUMMARY already flagged that its clip semantics on replaced `<img>` elements did not anticipate the ".vs-side rects coincide" premise). Numbers, mechanism, and proof above; the failed measurement is not papered over.

## Next phase readiness

- Branch state: post-07-FX1 behavior intact (byte-identical source), VENDORED.md carries the attempt record, fork sync still deferred.
- VERIFICATION gap 2 remains OPEN with a sharper diagnosis than before: crop mechanics work (fixture-proven, srcRect-proven, FR-04-safe) — the open question is the clamp bounds for decorative bleed (drop-vs-clamp, or slide-edge semantics for full-bleed overlays), not the crop itself.
- The revert commit and this record give the next attempt a clean baseline and the exact failure mode to avoid re-learning.