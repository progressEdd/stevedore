---
status: complete
duration: 55min
key-files:
  created: []
  modified: []
requirements-completed:
  - "FR-04 (VERIFICATION gap 1): PARTIAL — slide 9 holds 8.93% (> the 8.0 band top); both named levers measured at the render layer and closed (lever (a) reverted per the regression law, lever (b) measured no-op); the accept record for the next verification round is complete below"
  - "FR-05: Day-gate exposure re-run holds — all four scrambled-formatting decks match the recorded 07-05 rows exactly (means 11.28/9.96/9.84/10.78, flagged sets identical, none newly flagged, no mean rising)"
key-decisions:
  - "Lever (a) fractional-px geometry REVERTED per the plan's regression law: slide 8 regressed +0.15 pp (reproducible across two full regens — not AA jitter), the target slide 9 regressed +0.21 pp to FLAGGED 9.14, and the strip did not collapse (585 → 585 byte-identical) — the integer-px quantization mechanism is DISPROVED at the render layer"
  - "Lever (b) metric-true mono substitution NOT landed: the in-chromium probe measured reference stack ≡ roundtrip chain (identical fractional widths on every string at both sizes) — a measured no-op on this host; CONTEXT decision 4's font-floor re-open is answered by measurement: the family component of the glyph floor is zero"
  - "pptx-side font embedding recorded REJECTED (derive-not-guess): PowerPoint is not in the roundtrip loop; roundtrip-side @font-face would bake host-specific paths into every export"
deviations:
  - "The plan's sweep prediction ('exactly ONE assert changes … every other geometry-pinned assert uses exact-9525-multiple EMU') was factually wrong: 6 additional asserts moved (teapot bbox regex, vertical zero-extent connector, grad-VRULE, bentConnector3 — all 2876425/1325563 EMU; layers title-ph 1365250 EMU; smartart child 1000000 EMU). Investigated per the plan's own clause — one understood mechanism (integer-rounding-era asserts vs 2-dp authored truth), updated with (07-FX5) provenance, then reverted together with lever (a)"
  - "The plan's fixture EMU 924892 is arithmetically 97.10 px, not the stated 97.07 (the plan's own comment 'Math.round(97.0701)=97' pins 924593 EMU); the fixture used 924593 — recorded in the test's comment"
  - "Task 1's verify block (GEOMETRY-SUBPX) encodes the not-reverted path; the task concluded via the plan's own revert clause, so the grep checks against the fix code are not satisfiable in the final state. Task 3's SLIDE9-BAND python gate exits 1 honestly (8.93 > 8.0, strip 585 ≥ 100) — recorded as the PARTIAL verdict per the plan's Verification section, never papered over"
---

# Plan 07-FX5 Summary: Sub-px roundtrip geometry + the font-floor re-open

Both levers the gap decomposition named were implemented and measured at the only layer that paints the diff — lever (a) regressed the law's gates and was reverted byte-exact, lever (b) measured as a chromium-layer no-op — leaving slide 9 at 8.93% and the verdict PARTIAL with a complete measured accept record; the net worktree diff vs `159a825` is zero.

## Accomplishments

- **Lever (a) implemented, measured, and reverted per the regression law.** 2-dp fractional-px geometry landed end-to-end (parse `px`, `withTf`/`groupElements` group rounding, `elementBox`/rotated-group emission `fmt`, shape-SVG viewport tracking the box); fixtures + RED witness recorded; regen-A measured. Result: the strip did NOT collapse (585 → 585 px, byte-identical), the border bands did not move AT ALL (rows y96: 1168→1168, y97: 1170→1170 — the panel rect emitted at the authored 97.07/691.49 changed zero border-class diff pixels), the glyph band ROSE +1,601 px (70,227 → 71,828), slide 9 rose 8.93 → 9.14 (FLAGGED), and slide 8 regressed +0.15 pp — reproducible across two full regen+diff cycles, so not AA jitter. Reverted (`6588974`), re-regen'd, rows recorded returning to the pre state (every row identical; slide 2's 550762→550760 is a 2-px sub-threshold jitter on a re-rendered reference PNG, score identical at 60.40).
- **Lever (b) measured at the chromium layer — decision 4's re-open answered by measurement.** The 02-FX9-method in-chromium probe (same build + launch flags as both sides' renders) shows the reference's `--fontStack-monospace` walk and the converter's `'Consolas', 'Liberation Mono', 'Courier New', monospace` chain resolve to IDENTICAL fractional widths on every string at both sizes — both skip the unresolved heads (ui-monospace/SFMono-Regular/SF Mono/Menlo/Consolas are all absent in this chromium) and land on the same actual face (Liberation Mono metrics). The mono substitution would be a no-op: NOT landed (never land a no-op). `fonts.js` untouched, Task 2 commits nothing.
- **FR-04 holds deck-wide**: 327 pairs / 0 off-slide (expected count recorded).
- **FR-05 Day-gate re-run in fresh `dayN-fx5` artifacts**: all four decks match the recorded 07-05 rows exactly — no page newly flagged, no deck mean rising (the final-state converter is byte-identical to the recorded state, so this is now measured, not inferred).
- **The decomposition re-measured and complete**: bands sum exactly to the differing-px count (81,426) in both pre and final states; the glyph-floor band y160–675 holds 70,227 px (86.2% of slide 9's diff).

## Task commits

1. **Task 1 — lever (a) fractional-px geometry** — `81c8943` fix(07-FX5): fractional-px converter geometry — 2-dp parse + emission, SVG viewport tracks the box (VERIFICATION gap 1)
2. **Task 1 — fixtures** — `e675135` test(07-FX5): fractional-geometry fixture + integer-px-era asserts updated to 2-dp authored truth (VERIFICATION gap 1)
3. **Task 1 — revert per the regression law** — `6588974` revert(07-FX5): fractional-px converter geometry + fixtures — regression law: slide 8 6.50->6.65 (+0.15 pp, reproducible, non-jitter), target slide 9 8.93->9.14 FLAGGED, strip NOT collapsed (585->585); deck mean 12.06->11.93 and slides 3/6 ->0.00 recorded as wins lost with the lever
4. **Task 2 — lever (b) probe** — no commit (branch (a): measured no-op; `fonts.js` untouched by law)
5. **Task 3 — final measurement + contracts** — no commit (data + this SUMMARY live outside the worktree; the gate owns their commits)

## Files created/modified

Net-zero vs `159a825` (the revert is byte-exact). Touched during the run, then reverted:

- `extract/src/pptx/slide.js` — 2-dp `px` helper + group-emission routing (reverted)
- `extract/src/render/slide.js` — 2-dp `fmt` emission in `elementBox` + rotated-group wrapper (reverted)
- `extract/src/render/shape.js` — SVG viewport tracks the fractional box, no `Math.ceil` (reverted)
- `extract/test/render-shape.test.mjs`, `groups.test.mjs`, `geometry.test.mjs`, `layers.test.mjs`, `smartart.test.mjs` — fixture + 2-dp assert updates (reverted)

No `VENDORED.md` change — both levers were converter-side (`extract/src/`); no vendor src touched; the fork-sync record stands as 07-03/FX4 left it. No `bun run build` (dist current). STATE.md/ROADMAP.md untouched. The executor never merged, pushed, or PR'd — landing is the user's hand-merge on top of the already-merged #152.

## Measurements

### Land-e rows — pre / regen-A / reverted-final

| state | slide 9 | slide 17 | deck mean | flagged | strip (x42–626, y691–692) |
|---|---|---|---|---|---|
| pre (post-07-FX4 witness) | 8.93 / 81,426 / ok | 20.40 / FLAGGED | 12.06 | 4 | 585 |
| regen-A (lever (a) alone) | **9.14 / 83,295 / FLAGGED** | 20.40 / FLAGGED | 11.93 | 5 | **585 (unchanged)** |
| reverted final (`/tmp/land-e-fx5`) | 8.93 / 81,426 / ok | 20.40 / FLAGGED | 12.06 | 4 | 585 |

Regen gates (every regen): PASS — mean 0.982 / min 0.769 / media survival 15/15. Clip warnings unchanged (vendor untouched): slide 9 `dropped 20 clamped 1`, slide 17 `dropped 0 clamped 4`.

### Per-slide delta, regen-A vs pre (the lever-(a) effect — reproducible across two regens)

```
  1    2.37 ->   2.42  D +0.05 pp        8    6.50 ->   6.65  D +0.15 pp  * REGRESSION
  2   60.40 ->  60.40  D +0.00 pp        9    8.93 ->   9.14  D +0.21 pp  * REGRESSION (target slide)
  3    1.48 ->   0.00  D -1.48 pp  * WIN 10    5.61 ->   5.64  D +0.03 pp
  4    0.00 ->   0.00  D +0.00 pp        11    4.33 ->   4.23  D -0.10 pp
  5    1.95 ->   1.95  D +0.00 pp        12    0.62 ->   0.62  D +0.00 pp
  6    1.54 ->   0.00  D -1.54 pp  * WIN 13   57.98 ->  57.98  D +0.00 pp
  7    8.11 ->   8.08  D -0.03 pp        14    0.00 ->   0.00  D +0.00 pp
 15    1.51 ->   1.60  D +0.09 pp        17   20.40 ->  20.40  D +0.00 pp
 16    1.13 ->   1.13  D +0.00 pp        18   56.26 ->  56.26  D +0.00 pp
 19    1.95 ->   1.93  D -0.02 pp        20    0.19 ->   0.19  D +0.00 pp
```

Investigated movements: slides 3/6 → 0.00 are understood wins (fractional text-box positions eliminating whole diff classes) — recorded, lost with the revert per the law. Slides 8 (+0.15) and 9 (+0.21) are reproducible regressions: fractional box positions shift glyph rasterization phase; on code-dense slides the net is adverse — the "fractional emission cannot raise the score" prediction falsified, mechanism understood (the reference's flow-laid text does not rasterize identically inside a shifted box because the roundtrip's in-box text metrics differ). Slide 8 > 0.1 pp fires the revert trigger; the lever also failed its own primary purpose (strip + target slide).

### Slide-9 band decomposition (full width, mask `r>140 && r-max(g,b)>60`)

| band | pre / final | regen-A | Δ (lever a) |
|---|---|---|---|
| y0–95 | 2,684 | 2,684 | 0 |
| y96–97 (panel top border class) | 2,338 | 2,338 | **0 — did not move** |
| y98–133 | 2,321 | 2,295 | −26 |
| y134–159 | 2,072 | 2,326 | +254 |
| y160–675 (glyph floor) | **70,227** | **71,828** | **+1,601** |
| y676–690 | 709 | 750 | +41 |
| y691–692 (incl. 585-px strip) | 1,075 | 1,074 | −1 |
| y693–719 | 0 | 0 | 0 |
| sum | **81,426 ✓** | **83,295 ✓** | +1,869 |

The headline: the glyph-floor band moved the WRONG way under fractional geometry (+1,601), and the border class is pixel-identical — the 07-FX3 strip diagnosis (stroke re-centered at 691.0 vs authored 691.49) is **disproved at the render layer**: emitting the panel at the authored 97.07/594.42 (bottom 691.49) changed zero border-class diff pixels. The 585-px strip and the y96–97 class have a cause that is NOT converter integer-px quantization.

### The mono probe (Task 2) — `/tmp/fx5-probe/probe-output.txt`

11 stacks × 3 strings × 2 sizes, fractional `getBoundingClientRect` widths, same chromium build + launch flags as both render sides:

```
reference-slides.html       16px  57.61  115.22  67.22      single:ui-monospace    16px  48.00  149.31  47.66
reference-slides.html      9.57px  34.44   68.88  40.17      single:SFMono-Regular  16px  48.00  149.31  47.66
roundtrip-today             16px  57.61  115.22  67.22      single:SF Mono          16px  48.00  149.31  47.66
roundtrip-today             9.57px  34.44   68.88  40.17      single:Menlo            16px  48.00  149.31  47.66
                                                              single:Consolas         16px  48.00  149.31  47.66
                                                              single:Liberation Mono  16px  57.61  115.22  67.22
                                                              single:Courier New      16px  57.61  115.22  67.22
                                                              generic:monospace       16px  57.80  115.59  67.44
                                                              generic:sans-serif      16px  45.33  149.31  50.41
```

fc-match cross-reference (the CLI layer, not the render layer): `ui-monospace → Noto Sans, SFMono-Regular/SF Mono/Consolas → Hack, Menlo → Noto Sans, Liberation Mono → Liberation Mono, Courier New → Liberation Mono, monospace → Hack, sans-serif → Noto Sans` — the CLI answers diverge from the browser's, which is exactly why this probe exists (07-FX3's fc-match A/B could not decide this).

**DECISION: measured no-op — reference stack ≡ roundtrip chain in this chromium** (identical fractional widths on every string at both sizes; both walks skip the five absent heads and land on the same actual face). The family component of the glyph floor is zero. Decision 4's font-floor re-open is answered by measurement: the residual floor is position/rasterization, not family substitution. Branch (a) taken: `fonts.js` untouched, no commit, no landed no-op.

### Embedding route — REJECTED (derive-not-guess, recorded not implemented)

pptx-side font embedding (`p:embeddedFontLst`) cannot touch the measured floor: PowerPoint is not in the roundtrip loop (07-FX4's standing fact — both sides render in one chromium through this converter). Roundtrip-side `@font-face` embedding of this host's font files would bake machine-specific paths/bytes into every export — the host-specificity tradeoff 07-FX3's plan named — while the (measured-no-op) class-stack substitution was the host-agnostic alternative. Both routes closed by derivation; neither implemented.

### RED witness (Task 1, 02-FX4's discipline)

Pre-fix source (HEAD `159a825` files restored over the fix), `node --test extract/test/render-shape.test.mjs`:

```
✖ fractional-px geometry survives emission — VERIFICATION gap 1 (07-FX5)
  AssertionError [ERR_ASSERTION]: the .pp-el box carries the authored fractional rect
ℹ pass 16 / fail 3   (the 2 extra fails are the updated 301.99 asserts against pre-fix integer source)
```

Post-fix restore: `pass 19 / fail 0`. The fixture reproduces the class (pre-fix emits `left:97px…width:594px`, viewport `width="594"`; the old `Math.ceil` would have grown a fractional box's viewport to 595).

### FR-05 Day-gate table (fresh `dayN-fx5` dirs; recorded `p07/` artifacts untouched)

| deck | mean (recorded) | flagged (recorded) | newly flagged | retired |
|---|---|---|---|---|
| day1 | 11.28 (11.28) | 20 (20) | none | none |
| day2 | 9.96 (9.96) | 13 (13) | none | none |
| day3 | 9.84 (9.84) | 11 (11) | none | none |
| day4 | 10.78 (10.78) | 13 (13) | none | none |

Flagged sets identical to 07-05's recorded sets page-for-page. FR-05's contract holds — measured on fresh artifacts, as the plan's exposure clause demanded (the exposure was real for lever (a); with the lever reverted the Day decks are provably unchanged, and now demonstrably so).

## Verdict: PARTIAL (honest) — the accept record

**SUCCESS bar missed**: slide 9 = 8.93% > 8.0 (the requirement's band top). The SLIDE9-BAND gate exits 1 honestly (8.93 > 8.0; strip 585 ≥ 100) — recorded, never papered over (07-FX3 precedent). Slide 17 holds 20.40 ≤ 21.0; the regression law's final audit is clean (every row identical to the pre state; deck mean unchanged at 12.06; no lever landed that moves any slide).

Note the plan's PARTIAL definition clause (i) — "the strip retired (< 100)" — is NOT met: the strip-retirement lever was measured, found to regress the law's gates, and reverted; the strip's cause is re-diagnosed below.

**The complete measured record for the next verification round:**

1. **The decomposition stands and is complete** (bands sum to 81,426): glyph floor y160–675 = 70,227 px (86.2%), panel border class 3,413 px (y96–97: 2,338 + y691–692: 1,075, incl. the 585-px comparand strip), chrome/fade ≈ 7,786 px.
2. **The font-family lever is closed by measurement**: reference stack ≡ converter chain in the rendering chromium (probe table + DECISION above). No mono substitution can move this floor on this host. CONTEXT decision 4's re-open is answered.
3. **The integer-px quantization lever is closed by measurement AND revert**: emitting authored fractional geometry (verified in the roundtrip html — panel at 97.07/594.42, bottom 691.49) leaves the border class pixel-identical and worsens the glyph band. The 07-FX3 stroke-re-centering diagnosis is disproved at the render layer; the strip's true cause remains unidentified but is NOT converter px quantization.
4. **What remains is glyph rasterization inside correctly-positioned, correctly-fonted boxes** — sub-pixel text placement, in-box line metrics, and AA phase between the reference's flow layout and the converter's fixed boxes. The measured +1,601 px glyph-band movement under fractional boxes shows this component is phase-sensitive in BOTH directions; any next lever must be measured per-slide, not predicted.
5. **Decision point**: FR-04 → `## Accepted gaps` is now defensible with this record (both named levers measured and closed at the only layer that paints the diff; the numeric clause's 0.93-pp residual is 8,500 px, 86% of it glyph rasterization), or commission a next lever targeting text rasterization directly — the plan boundary stops here.

## Decisions & deviations

- Lever (a) reverted per the plan's own regression law (slide 8 +0.15 pp > 0.1, reproducible; target slide 9 regressed; strip mechanism disproved) — the plan's revert clause, executed byte-exact (net diff vs `159a825` is zero), with the wins it forfeits (slides 3/6 → 0.00, mean 12.06 → 11.93) recorded above.
- Lever (b) not landed — measured no-op; never land a no-op.
- Deviation: the plan's sweep prediction was wrong (6 extra asserts moved, not 1) — investigated per the plan's clause, one understood mechanism, updated with provenance, reverted with the lever. All reverted; no trace in the final tree.
- Deviation: the plan's fixture EMU 924892 is 97.10 px, not 97.07 — corrected to 924593 per the plan's own comment arithmetic.
- Deviation: Task 1's verify block encodes the not-reverted path (GEOMETRY-SUBPX unsatisfiable in the final state); Task 3's gate exits 1 honestly — both recorded per the plan's honest-verdict discipline.
- Mirror: `gh-mirror.sh` progress flips for T1/T2 ran from `$MAIN` (absent from the worktree — 07-FX1's precedent); both succeeded.

## Next phase readiness

Nothing in the worktree blocks landing — the branch tip is the revert commit on top of `159a825`, net-zero against it; the user's hand-merge (or a fast-forward discard) both land cleanly. VERIFICATION gap 1 / FR-04 stays open at 8.93% with the accept record above; the next verification round's decision (accept vs commission a rasterization-targeted lever) is fully informed by this round's measurements. The four Day gates and slide 17 (20.40 ≤ 21.0) hold unchanged.