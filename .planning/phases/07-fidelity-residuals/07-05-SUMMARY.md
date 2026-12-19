---
status: complete
duration: 45min
key-files:
  created:
    - .planning/phases/07-fidelity-residuals/07-05-SUMMARY.md
  modified:
    - 00-supporting-files/data/internal-tests/deck-vs-pdf/COMPARISON.md
requirements-completed:
  - FR-05
  - ROADMAP criterion 5 (live deck-vs-pdf gate on the four scrambled-formatting decks)
key-decisions:
  - "Witness PNGs reused from the 2026-12-19 run — pptx inputs untouched by phase 07 (converter/exporter-side fixes); page counts paired 26/18/16/16 with no regeneration needed"
  - "Capture ran under the tool's documented nix recipe (STEVEDORE_CHROMIUM_PATH via nixpkgs#chromium) — the plan's bare `node render/export-slides.mjs` requires this env per export-slides.mjs's own header; 07-01 default selector, no --selector workaround anywhere"
deviations:
  - "Plan task 3 says commit COMPARISON.md + SUMMARY on the main checkout's planning branch; executor git law forbids any git command outside the implement worktree, so both files are written but left uncommitted for the gate/orchestrator to commit"
---

# Plan 07-05 Summary: Live deck-vs-pdf gate — scrambled-formatting Day1–4, full chain from scratch

The live deck-vs-pdf gate ran end-to-end on all four scrambled-formatting decks with the phase-07 stack (convert → 07-01-default capture → diff vs the 2026-12-19 LibreOffice witness): every convert and capture exited 0 with no `--selector` workaround, hidden-slide stderr notices named each deck's last slide, NN.png numbering paired with the witness at 26/18/16/16, and no NEW residual classes appeared vs the baseline.

## Accomplishments

- FR-03 live proof on real decks: capture exit 0 on all four decks via the 07-01 hidden-slide default (the pre-07 `--selector` manual workaround class — hidden-slide capture timeout since 2026-12-19 — is gone), with the stderr skip notice naming the last deck index per deck (27/19/17/17).
- Witness pairing verified: `pdf/day{N}` page counts equal capture counts (26/18/16/16); no SIZE-MISMATCH in any DIFF-REPORT; witnesses reused from 2026-12-19 (inputs untouched, counts matched — no regeneration).
- Four-deck diff recorded under `p07/diff/day{1..4}/` and compared against the 2026-12-19 baseline (delta table, de-flagged list, new-class audit below).

## Task commits

(no worktree commits — this plan is measurement + records only; all artifacts land in the gitignored `p07/` data tree and in this SUMMARY + COMPARISON.md on the main checkout)

## Files created/modified

- `.planning/phases/07-fidelity-residuals/07-05-SUMMARY.md` — this record
- `00-supporting-files/data/internal-tests/deck-vs-pdf/COMPARISON.md` — dated p07 run-log section appended (main checkout, gitignored data tree)
- `00-supporting-files/data/internal-tests/deck-vs-pdf/p07/{html,png,diff}/day{1..4}/` — regenerable gate artifacts (gitignored)

## Task 1 — Gate run: Day1 + Day2

### Day1

- **convert**: `node extract/pptx-to-html.js "$PPTX" -o p07/html/day1.html` → **exit 0**; slide count parsed from diagnostics: max slide index 27 (27 slides, one hidden at last position). Diagnostics: shape-without-xfrm ×25 (layout freeforms), text-outline approximated, gradient tileRect ignored, custGeom preset approximated, symbol glyph unmapped (Wingdings), group fill not inherited, shape effects ignored — same honest classes as 2026-12-19.
- **capture**: **exit 0** (FR-03 live proof — no hidden-slide timeout). PNG count `ls | wc -l` = **26**. stdout: `exported 26 slides (.pp-slide:not([hidden])) -> .../p07/png/day1`. Verbatim stderr notice:
  `export-slides: skipping 1 hidden slide(s): 27`
- **witness pairing**: `ls pdf/day1 | wc -l` = **26** = capture count → witness reused, no regeneration.
- **diff** (tolerance 16, threshold 9.0, notes-toggle corner masked): pages 26 · **mean 11.28%** · **flagged 20**. No SIZE-MISMATCH, no tolerance anomalies.
  - Flagged set: {3,4,5,6,7,8,10,11,12,13,14,16,17,18,19,20,21,22,24,25}
  - Per-page table (`p07/diff/day1/DIFF-REPORT.md`): p1 5.41 ok · p2 8.06 ok · p3 12.31 F · p4 11.81 F · p5 12.54 F · p6 12.89 F · p7 19.82 F (worst) · p8 13.42 F · p9 6.74 ok · p10 9.36 F · p11 13.17 F · p12 12.26 F · p13 13.67 F · p14 15.46 F · p15 8.21 ok · p16 14.66 F · p17 10.10 F · p18 10.28 F · p19 11.74 F · p20 10.04 F · p21 12.86 F · p22 10.74 F · p23 8.71 ok · p24 12.39 F · p25 9.05 F · p26 7.60 ok
  - vs baseline table: single delta — **p6 12.90 → 12.89 (−76 px)**, the day1 p6 rightArrow (adj2=58106, mild) from 07-02's adj-semantics fix. All other 25 pages match the 2026-12-19 table row-for-row. (The 07-04 fractional-stroke reduction is NOT expected here: it was reverted under the regression law, todo 11 — mean unchanged is the correct outcome.)

### Day2

- **convert**: exit **0**; 19 slides parsed from diagnostics (max slide index 19).
- **capture**: **exit 0**. PNG count = **18**. stdout: `exported 18 slides (.pp-slide:not([hidden])) -> .../p07/png/day2`. Verbatim stderr notice:
  `export-slides: skipping 1 hidden slide(s): 19`
- **witness pairing**: `ls pdf/day2 | wc -l` = **18** = capture count → witness reused.
- **diff**: pages 18 · **mean 9.96%** · **flagged 13**. No SIZE-MISMATCH.
  - Flagged set: {2,3,4,6,7,9,11,12,13,14,15,16,17}
  - Per-page table (`p07/diff/day2/DIFF-REPORT.md`): p1 4.91 ok · p2 9.54 F · p3 13.64 F · p4 12.35 F · p5 8.66 ok · p6 10.13 F · p7 9.01 F · p8 7.93 ok · p9 10.19 F · p10 6.79 ok · p11 11.85 F · p12 9.90 F · p13 11.40 F · p14 13.69 F · p15 11.88 F · p16 10.26 F · p17 9.56 F · p18 7.60 ok
  - vs baseline: table identical row-for-row (day2 carries no non-default-adj arrows and none of the 07-04 stroke class survived the revert) — mean 9.96, flagged 13, unchanged.

## Task 2 — Gate run: Day3 + Day4

### Day3

- **convert**: exit **0**; 17 slides parsed from diagnostics (max slide index 17).
- **capture**: **exit 0**. PNG count = **16**. stdout: `exported 16 slides (.pp-slide:not([hidden])) -> .../p07/png/day3`. Verbatim stderr notice:
  `export-slides: skipping 1 hidden slide(s): 17`
- **witness pairing**: `ls pdf/day3 | wc -l` = **16** = capture count → witness reused.
- **diff**: pages 16 · **mean 9.84%** · **flagged 11**. No SIZE-MISMATCH.
  - Flagged set: {3,4,5,6,7,8,9,10,11,13,14}
  - Per-page table (`p07/diff/day3/DIFF-REPORT.md`): p1 6.71 ok · p2 8.58 ok · p3 9.19 F · p4 11.76 F · p5 11.11 F · p6 11.32 F · p7 11.17 F · p8 11.20 F · p9 10.82 F · p10 12.20 F · p11 9.46 F · p12 8.28 ok · p13 10.66 F · p14 9.46 F · p15 7.87 ok · p16 7.60 ok
  - vs baseline: table identical row-for-row — mean 9.84, flagged 11, unchanged (day3 carries no phase-07 target shapes).

### Day4

- **convert**: exit **0**; 17 slides parsed from diagnostics (max slide index 17).
- **capture**: **exit 0**. PNG count = **16**. stdout: `exported 16 slides (.pp-slide:not([hidden])) -> .../p07/png/day4`. Verbatim stderr notice:
  `export-slides: skipping 1 hidden slide(s): 17`
- **witness pairing**: `ls pdf/day4 | wc -l` = **16** = capture count → witness reused.
- **diff**: pages 16 · **mean 10.78%** · **flagged 13**. No SIZE-MISMATCH.
  - Flagged set: {2,3,4,5,6,7,8,9,11,12,13,14,15}
  - Per-page table (`p07/diff/day4/DIFF-REPORT.md`): p1 6.96 ok · p2 13.51 F · p3 12.78 F · p4 12.31 F · p5 9.74 F · p6 11.25 F · p7 11.92 F · p8 9.83 F · p9 11.86 F · p10 7.94 ok · p11 12.09 F · p12 11.97 F · p13 11.61 F · p14 11.93 F · p15 9.14 F · p16 7.60 ok
  - **Arrow pages vs the 2026-12-19 baseline (the two non-default-adj arrows, 07-02 class):**
    - **p5** (upArrow adj1=17262): **9.75% → 9.74%** (88,861 → 88,848 px, −13 px) — improved, floor-bound: the arrow distortion class is fixed at the preset level, but the page's flagged mass is dominated by the font-substitution floor + witness gradient-line divergence, so the visible delta is sub-threshold.
    - **p6** (downArrow adj1=14286): **11.25% → 11.25%** (102,554 → 102,551 px, −3 px) — floor-bound, same reasoning; the pixel delta is nonzero in the fix direction.
    - Recorded either way per the plan: improvement, floor-bound, no regression. Both pages remain flagged at baseline levels — the residual is the accepted font floor (CONTEXT decision 8), not the arrow class.
  - All other 14 pages match the baseline table row-for-row.

## Task 3 — Cross-deck comparison, new-class audit, COMPARISON.md run-log

### (1) Per-deck delta table (baseline 2026-12-19 vs p07)

| deck | baseline mean % | p07 mean % | baseline flagged | p07 flagged | worst page (p07) |
|---|---|---|---|---|---|
| day1 | 11.28 | 11.28 | 20 | 20 | p7 19.82 (unchanged) |
| day2 | 9.96 | 9.96 | 13 | 13 | p14 13.69 (unchanged) |
| day3 | 9.84 | 9.84 | 11 | 11 | p10 12.20 (unchanged) |
| day4 | 10.78 | 10.78 | 13 | 13 | p2 13.51 (unchanged) |

- **De-flagged pages: none.** The plan's expected de-flag candidates improved but stayed flagged — floor-bound, recorded per Task 2: day1 p6 12.90→12.89, day4 p5 9.75→9.74, day4 p6 11.25→11.25 (−3 px, 2-dp rounding flat). The pages' flagged mass is the font-substitution floor (CONTEXT decision 8) + witness gradient-line divergence; the arrow-class distortion the 07-02 fix removes is a few dozen px on these pages, sub-threshold for de-flagging.
- **07-04 stroke targets: absent by design** — the fractional-stroke-width fix was reverted on this branch under the regression law (commit `8433636`, todo 11) before this gate ran; no stroke deltas are expected or observed.
- **Pages that GREW: none.** Every per-page delta vs the baseline is ≤ 0 (day1 p6 −76 px, day4 p5 −13 px, day4 p6 −3 px; the other 73 pages are row-for-row identical to the baseline tables). No growth to investigate → no growth-driven new class.

### (2) New-class audit

- **Flagged-set diff per deck:** p07 flagged sets are **identical** to the baseline's on all four decks (day1 {3,4,5,6,7,8,10,11,12,13,14,16,17,18,19,20,21,22,24,25}, day2 {2,3,4,6,7,9,11,12,13,14,15,16,17}, day3 {3,4,5,6,7,8,9,10,11,13,14}, day4 {2,3,4,5,6,7,8,9,11,12,13,14,15}). **Zero p07-flagged-but-not-baseline pages → zero NEW-CLASS candidates.**
- **Component evidence on the changed pages** (red-mask XOR between the baseline and p07 diff images, connected-region analysis): every changed pixel is confined to a single small region at the fixed shape's bbox — day1 p6: 93 px red removed / 17 px added within x776–815 y354–390 (net −76, the rightArrow adj2=58106 fix); day4 p5: 24 removed / 11 added within x208–220 y327–344 (net −13, the upArrow adj1=17262 fix); day4 p6: 13 removed / 10 added within x176–188 y202–218 (net −3, the downArrow adj1=14286 fix). All three deltas are **ATTRIBUTED** to the known 07-02 arrow-preset class; no component appeared outside an existing class region. **OPEN: none.**
- **Invariant pages:** closing page 7.60% on all four decks (day1 p26 / day3 p16 / day4 p16 at 69,287 px each — byte-identical to baseline; day2 p18 at 69,274 px, the same as its baseline row — chromium AA jitter on the shared closing slide, the never-gate-on-byte-equality law) ✓ ≈7.60. Text-heavy near-clean floor ≈8.62%: near-clean pages bracket it — day3 p2 8.58 ok, day2 p5 8.66 ok, day1 p23 8.71 ok, all identical to baseline ✓.
- **Criterion-5 answer:** explicit — **no NEW residual classes** appeared; the only movement vs the baseline is the 07-02 arrow-class fix landing (three localized, fix-direction pixel reductions), and everything else is the accepted font-substitution floor.

### (3) COMPARISON.md run-log

Appended the dated `## p07 — phase 07-fidelity-residuals gate (2026-12-19)` section to `00-supporting-files/data/internal-tests/deck-vs-pdf/COMPARISON.md`, following the file's results-table convention: pipeline note (convert ×4 exit 0; capture via the 07-01 default with hidden slides excluded + stderr notices; witness reused from 2026-12-19, inputs untouched), the four-deck results table (mean / flagged / worst page), the delta + de-flagged record, the new-class audit verdict, and pointers to `p07/diff/day{1..4}/` + this SUMMARY. Not committed — see the git-scope deviation below.

## Next phase readiness

- FR-05 / ROADMAP criterion 5 is answered: the live deck-vs-pdf gate runs clean on all four scrambled-formatting decks with the phase-07 stack — no hidden-slide crash (the 2026-12-19 `--selector` workaround class is dead), witness pairing intact, no new residual classes, expected 07-02 arrow improvements recorded component-level.
- The residual is the accepted floor: font substitution (CONTEXT decision 8) + witness gradient-line divergence; the 07-04 stroke class remains parked (reverted, todo 11) — nothing in this gate contradicts that.
- The gate is reproducible: the Standing-facts chain, run from the worktree root with the capture leg under the tool's nix chromium recipe (`STEVEDORE_CHROMIUM_PATH`), regenerates every artifact under `p07/`.

## Decisions & deviations

- Deviation (git scope): plan task 3 asks for the COMPARISON.md + SUMMARY commit on the main checkout; the executor's git law forbids git commands outside the implement worktree, so both files are written and left for the gate/orchestrator's commit. Files and content follow the plan exactly.
- Reproducibility note: the plan's per-deck chain lists `node render/export-slides.mjs ...` bare; on this machine chromium must come from nixpkgs via the tool's documented header recipe: `nix shell nixpkgs#chromium --command env STEVEDORE_CHROMIUM_PATH=$(command -v chromium) node render/export-slides.mjs ...`. This is the tool's own contract, not a workaround — the 07-01 default selector was used everywhere (no `--selector`).