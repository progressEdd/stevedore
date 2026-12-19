---
status: complete
duration: 40min
key-files:
  created:
    - .planning/phases/07-fidelity-residuals/07-06-SUMMARY.md
  modified:
    - reference/fidelity.md
requirements-completed:
  - FR-01
  - FR-02
  - FR-03
  - FR-04
  - FR-05
key-decisions:
  - "Stroke-width row NOT added to reference/fidelity.md: 07-04's Lever A landed then was reverted under the regression law (mean 11.2808 → 11.2850, commit 8433636); FR-01 verdict is ACCEPTED-FLOOR, so the plan's conditional branch 'add NO row — the verdict lives in 07-04-SUMMARY' fired. Recorded here per the plan."
  - "fidelity.md edits extend, never contradict: the 06-02/06-04/06-05 row text, the Font substitution note, and the Footer band note are byte-unchanged (diff touches only the two target rows + the inserted Export-side note section)."
deviations:
  - "Worktree: executed in the orchestrator-assigned 02-worktrees/shippedd/implement/phase-07-fidelity-residuals (the plan's standing facts name 02-worktrees/agent/07-fidelity-residuals/master); the assigned worktree carries the required (07-01)…(07-05) commits, satisfying the plan's intent — same deviation 07-03/07-04 recorded."
  - "Task 3 asks for the SUMMARY to be committed on the planning branch; executor git law forbids any git command outside the implement worktree, so the file is written and left uncommitted for the gate/orchestrator's commit (same deviation 07-05 recorded)."
  - "Task 2's verify greps the SUMMARY (written in Task 3); the sweep itself ran fully before the SUMMARY write, and the verify passes against this file — ordering artifact of the plan, no content difference."
---

# Plan 07-06 Summary: reference/fidelity.md phase-07 rows + full-suite sweep + phase sign-off

Phase 07's documentation surface is closed (arrow adj semantics (07-02), hidden-slide capture default (07-01), export-side clip note (07-03) in `reference/fidelity.md`; no stroke row — 07-04 ACCEPTED-FLOOR), the full test sweep is green on all four commands with the strict zero-skip law holding on the gated run, and every ROADMAP success criterion (1–5) is mapped below to its evidence. Phase 07 is ready for the verify/ship step.

## Accomplishments

- `reference/fidelity.md` carries the three phase-07 rows/sections exactly per the plan's exact-string contracts; all pre-existing 06-xx rows and notes byte-unchanged; the conditional stroke-width row correctly omitted (07-04 Lever A reverted, verdict ACCEPTED-FLOOR).
- Full-suite sweep: extract 200 pass / 0 fail; scripts 14 pass / 0 fail; bare render 14 pass / 0 fail / 20 skipped (the committed chromium rule); gated render **34 pass / 0 fail / 0 skipped** with every phase-07 fixture (07-01 hidden-slides, 07-02 arrow-proportion, 07-03 offslide-export) actually running; strict skip grep → 0.
- Worktree hygiene verified: `origin/master..HEAD` carries only `(07-0N)`-prefixed commits; no STATE.md/ROADMAP.md in the diff; `vendor/dom-to-pptx/dist/dom-to-pptx.bundle.js` (22:58:03) newer than `src/index.js` (22:58:00) — 07-03 rebuild intact; only the known setup-roundtrip vendor noise (bin mode bits + package.json workspaces block) dirty in status, untouched per 07-01 standing facts.
- Phase sign-off: ROADMAP criteria 1–5 mapped to concrete evidence below, verdicts verbatim, nothing papered over.

## Task commits

1. **Task 1: reference/fidelity.md — phase-07 rows** — `7b824f4` docs(07-06): fidelity.md phase-07 rows — arrow adj semantics (07-02), hidden-slide capture default (07-01), export-side clip note (07-03)
2. **Task 2: Full-suite sweep + strict skip check + worktree hygiene** — no commit (verification-only; nothing changed)
3. **Task 3: 07-06-SUMMARY.md — phase sign-off** — no worktree commit (file lives on the main checkout's planning tree; the gate owns its commit)

## Files created/modified

- `reference/fidelity.md` (worktree) — preset-geometries row extended with the arrow adj-semantics sentence (07-02); hidden-slide row extended with the capture-default sentence (07-01); new `## Export-side note (07-03)` section after the Font substitution note (clip semantics + VENDORED.md pointer); **no** stroke-width row (conditional not fired).
- `.planning/phases/07-fidelity-residuals/07-06-SUMMARY.md` (main checkout, this file) — phase sign-off.

## ROADMAP success criteria → evidence (phase sign-off)

### 1. Thin-stroke outlines land at the PDF witness (FR-01)

**Verdict: ACCEPTED-FLOOR** (07-04-SUMMARY, verbatim: *"FR-01 verdict ACCEPTED-FLOOR — the lever regressed and was reverted; attempt + numbers recorded below. Net repo effect: ZERO source change (baseline restored). The font-substitution floor stays accepted (CONTEXT decision 4)."*).

- Lever A (fractional stroke widths in `lineOf`) was implicated by eight STROKE-ROUNDING component families (C2/C5/C8/C11/C14/C15/C16/C19) and landed (`e98d7a1` + `16fcda2`); POST-fix day1 mean **rose +0.0042 pp (11.2808 → 11.2850, +1209 px of 23.7M)** → the regression law fired → reverted byte-exact (`8433636`); post-revert re-measurement identical to baseline (11.2808 / 2,674,217 px, zero per-page differences).
- Per-component before/after (07-04-SUMMARY Task 3 (2)): genuine reductions where the witness renders a true fractional width — RR33 green −758 px (−18%), agenda rule 1 −259 px, p10 −593 px, p13 −739 px, Shape 18 top edge −928 px (component vanished) — outweighed by AA-phase/floor losses (p4 1.67-class +1100 px, p20 1.33/2.67-class +755 px, p7 card row +679 px, RR25 zone +606 px, RR22 zone +369 px).
- The p06 headline targets are not stroke-width components (recorded, not fixed): page-6 bracket = POSITION-OFFSET (ours x768-769 vs authored/witness x749-755); page-1 frame stroke is `<a:ln><a:noFill/>` — never painted (residual = gradient-fill mis-resolution + 1px offsets).
- The font floor stays accepted — `reference/fidelity.md` Font substitution note: *"pixel-exact text was never the contract; image-diff thresholds sit above the measured floor."*

### 2. Non-default-adj arrows render the authored shape (FR-02)

**Green** (07-02-SUMMARY):

- Oracle matrix: all five fixed members (rightArrow/leftArrow/upArrow/downArrow base + notchedRightArrow) × 5 adj sets × 3 dims = **75 matrix points**, within 0.011 px of the vendored ECMA-376 polyline — bare-node fixture `extract/test/arrow-preset.test.mjs` (runs in the bare sweep).
- **bentArrow outcome: DEFERRED (outcome C)** — vendored guide is arc-cornered (15 oracle points) vs our 9-point square-cornered polygon; no adj swap closes a structural gap; zero authored census instances.
- **Default-adj lock green**: `M0,25 L50,25 L50,0 L100,50 L50,100 L50,75 L0,75 Z` — census-aligned arrows do not move (the 41 default-adj census arrows never exposed the swap).
- Proportion fixture (`render/test/arrow-proportion.test.mjs`): stem band asserted within 2 px of **17.26 px** = 2×(w×adj1/200000) — the plan's 8.63 px figure was the half-width; the vendored upArrow guide builds dx1 per side, so the painted stem is 2×dx1; the oracle matrix is the arbiter and the assertion still discriminates (pre-fix painted 50 px).
- Family-audit verdicts: curvedRightArrow + circularArrow DEFERRED (formula-level; adj values are not stem/head pairs, swap class N/A; no authored census instances). notchedRightArrow notch formula replaced per the oracle-arbiter clause (`x1 = dy1×dx2/hd2`).
- Live proof (07-05): day4 p5 upArrow adj1=17262 9.75 → 9.74% (−13 px), p6 downArrow adj1=14286 11.25 → 11.25% (−3 px) — improved, floor-bound; day1 p6 rightArrow adj2=58106 12.90 → 12.89% (−76 px).

### 3. export-slides.mjs exits 0 on hidden-slide decks by default (FR-03)

**Green** (07-01-SUMMARY + 07-05-SUMMARY):

- Fixture `render/test/hidden-slides.test.mjs` — 3 chromium-gated tests (default-capture contract exit 0 / count / stderr notice; escape hatch; hidden-free no-op); runs in today's gated sweep (0 skip).
- Live proof (07-05): all four decks capture exit 0 via the 07-01 default, no `--selector` workaround; stderr notices name the last slide per deck — **27/19/17/17** — verbatim e.g. `export-slides: skipping 1 hidden slide(s): 27`.

### 4. No off-slide shapes; land-e slide 9 drops 12.41% → 5-8% (FR-04)

**Mechanism landed + fixture-guarded; the 5–8% numeric target NOT met — recorded, not papered over** (07-03-SUMMARY):

- Baseline: slide 9 = **12.41%** (113,116 px; todo-14 block 15,640 red px at x42–626 y691–719). Post-fix: **10.76%** (98,102 px) — still FLAGGED; target ≤8.5% NOT met.
- **y691–719 band: PERSISTS** (15,632 red px vs baseline 15,640) — the stray ink survives by geometry: FR-04 clips at slide bounds (y720), the reference clips at the panel bottom (y691); retiring the band needs ancestor-clip-aware export (recorded as follow-up).
- Isolation run proves the 12.41→10.76 improvement is phase 03–06 converter drift, not the clip (no-clip regen reproduces 10.76 exactly); the clip's dropped slide-9 items were all below y720.
- **Slide 17 regression +17 pp is clip-induced** (gradient-filled design-bleed panels resized by the clamp → gradient coordinate-space distortion; PowerPoint would clip natively) — recorded as follow-up candidate (gradient-preserving clamp policy). In-frame stability holds: clipped vs no-clip identical on every slide except 9 (2 px noise) and 17.
- FR-04 core contract holds: regenerated `land-e-slides.pptx` — **330 pairs across 20 slides, 0 off-slide**; fixture `render/test/offslide-export.test.mjs` asserts bounds + per-slide stderr warning + pass-through (runs in today's gated sweep); clip warnings verbatim in the roundtrip log (slide 9 dropped 17 clamped 1; slide 17 dropped 0 clamped 4).
- Comparator verdict context: roundtrip gates PASS / ROUNDTRIP-OK, mean 0.982 / min 0.769 / media 15/15. Divergence recorded in `vendor/dom-to-pptx/VENDORED.md`; upstream fork sync DEFERRED.

### 5. Live deck gate on Day1-4 runs clean (FR-05)

**Green** (07-05-SUMMARY):

- Four-deck delta table (baseline 2026-12-19 vs p07): day1 11.28/11.28 (flagged 20/20), day2 9.96/9.96 (13/13), day3 9.84/9.84 (11/11), day4 10.78/10.78 (13/13) — **zero pages grew, zero de-flags, flagged sets identical**.
- New-class audit: every changed pixel confined to the fixed shape's bbox — day1 p6 net −76 px, day4 p5 net −13 px, day4 p6 net −3 px — all **ATTRIBUTED** to the known 07-02 arrow-preset class; **OPEN: none**.
- Invariant pages: closing ≈ **7.60%** on all four decks (day1 p26 / day3 p16 / day4 p16 byte-identical at 69,287 px; day2 p18 69,274 px = its baseline row); text-heavy floor ≈ **8.62%** bracketed by day3 p2 8.58 / day2 p5 8.66 / day1 p23 8.71, all baseline-identical.
- Artifacts: `00-supporting-files/data/internal-tests/deck-vs-pdf/p07/{html,png,diff}/day{1..4}/`; run-log section `## p07 — phase 07-fidelity-residuals gate (2026-12-19)` in COMPARISON.md.

## Task 2 sweep results (verbatim runner summaries)

1. `node --test extract/test/*.test.mjs` — **tests 200 · pass 200 · fail 0 · cancelled 0 · skipped 0 · duration_ms 521.689154** (the 07-02 oracle runs here, bare node).
2. `node --test scripts/test/*.test.mjs` — **tests 14 · pass 14 · fail 0 · cancelled 0 · skipped 0 · duration_ms 265.000089**.
3. `node --test render/test/*.test.mjs` (bare) — **tests 34 · pass 14 · fail 0 · cancelled 0 · skipped 20 · duration_ms 160.037276** — the 20 skips are the committed chromium rule (`process.env.STEVEDORE_CHROMIUM_PATH ? false : 'requires …'`), recorded as the rule, not failures.
4. Gated: `nix shell nixpkgs#chromium --command env STEVEDORE_CHROMIUM_PATH=$(command -v chromium) node --test render/test/*.test.mjs` — **tests 34 · pass 34 · fail 0 · cancelled 0 · skipped 0 · duration_ms 9092.307723**.
   Strict skip law (phase-06, 06-06-SUMMARY authoritative): `grep -cE '^﹣|^ℹ skipped [1-9]'` on the captured gated output → **0**. Every chromium-gated fixture actually ran: hidden-slides (07-01 — *"default capture excludes hidden slides: exit 0, PNG count = slides − hidden, stderr names the skip"*, *"hidden-free decks are unchanged"*, escape hatch), arrow-proportion (07-02 — *"authored upArrow adj1=17262 reaches the pixels — hairline stem, triangular head (day4 p5 as authored)"*), offslide-export (07-03 — *"exported pptx contains no off-slide shapes"*, *"stderr names the clipped slides"*), plus all pre-existing paint gates. 07-04's stroke paint fixture is absent by design (reverted, commit `8433636`).

## Stroke-row decision (explicit)

The stroke-width row was **NOT** added to `reference/fidelity.md`. The plan's condition — 07-04 Lever A landed — did not survive measurement: Lever A landed (`e98d7a1`/`16fcda2`) but the regression law fired (day1 mean rose 11.2808 → 11.2850) and it was reverted byte-exact (`8433636`); the FR-01 verdict is **ACCEPTED-FLOOR**. Per the plan: *"If Lever A did NOT land … add NO row — the verdict lives in 07-04-SUMMARY; record the decision in 07-06-SUMMARY instead."* This paragraph is that record.

## Deferrals (explicit, per plan)

- **Todo closure** — `.planning/todos/pending/11…14` (thin-stroke outline offsets, hidden-slide render crash, arrow-preset adj swap, off-slide code export) remain in `pending/`; closing them is the **ship/verify step's job**, not this plan's.
- **Branch merge / PR** — merging `shippedd/implement/phase-07-fidelity-residuals` back is the ship step's job. This phase's plans touched no state files: `git diff origin/master..HEAD --stat` on the implement branch contains no STATE.md/ROADMAP.md, and no `(07-0N)` commit in either tree modified them.

## Next phase readiness

- Phase 07 is ready for verify/ship: the implement branch carries all `(07-01)`…`(07-06)` commits; the full suite is green bare and gated with the strict zero-skip law holding; `p07/` gate artifacts are regenerable via the 07-05 runbook (standing-facts chain from the worktree root, capture under the nix chromium recipe).
- Follow-ups recorded (not this phase's scope, worth todos): ancestor-clip-aware export to retire land-e's y691–719 band; gradient-preserving clamp policy for design-bleed decorations (slide 17 +17 pp); a phase-aligned fractional-stroke lever if todo 11 is ever re-attempted (07-04-SUMMARY carries the knowledge).
- Deferred arrow-family residuals (bentArrow structure, curved-member formulas, circularArrow default-adj1 divergence) have no authored census instances — revisit only if a future deck exercises them.