---
status: complete  # complete | blocked — a blocked run still writes this record in full
duration: 45min
key-files:
  created: []
  modified:
    - vendor/dom-to-pptx/src/index.js  # Task 1 — half-stroke inset on the uniform-border shape rect (prepareRenderItem's plain-shape branch)
    - render/test/offslide-export.test.mjs  # Task 2 — border-alignment fixture + the clipped-slides count update (3 → 2, phantom-clamp provenance)
    - vendor/dom-to-pptx/VENDORED.md  # Task 3 — 07-FX3 divergence note, fork sync deferred
requirements-completed:
  - "FR-04 (VERIFICATION gap 1) — attacked to its decision point: the export-leg border fix landed (uniform-border shapes authored at the half-stroke-inset rect; fixture-pinned with a RED witness), land-e slide 9 went 9.17% FLAGGED → 8.93% ok (−0.24 pp) with recorded wins on 8/10/11, the y691–692 strip halved 1,168 → 585 (y692 fully retired) with the residual mechanism named (converter-leg integer-px quantization, recorded as the next lever — not chased), and the glyph-floor re-decision earned BY MEASUREMENT: pptx mono (Consolas) and the CSS stack (monospace) both fontconfig-resolve to Hack on this host, so the ~70k px code-region floor is rasterization-level BY CONSTRUCTION — no typeface lever exists here; the accept record is complete."
key-decisions:
  - "Verdict PARTIAL (slide 9 = 8.93% > the 8.0% SUCCESS bar; strip = 585 ≥ the 100 collapse target) — recorded per the plan's honest-verdict discipline, never papered over; the decomposition is complete and every residual band is accounted as a named class."
  - "The border fix STAYS LANDED: zero regressions (every non-border slide bit-identical or within −2 px), recorded wins on slides 8 (6.74→6.50), 10 (5.85→5.61), 11 (4.57→4.33), slide 9 FLAGGED→ok — the regression law (07-04) does not fire."
  - "Glyph floor = rasterization-level by construction (Task 3(4) decision tree branch (a) fired): slide 9's pptx carries Consolas ×326; fc-match Consolas → Hack AND fc-match monospace → Hack — the roundtrip already renders the reference's family, so the floor is not a family-substitution artifact. Regen skipped per the plan; CONTEXT decision 4's accepted font floor now stands on measured evidence, not assumption."
  - "The strip residual's lever is the CONVERTER leg's sub-px fidelity, not the export leg: the inset is correct in the pptx (slide 9 panel bottom = 691.49 px ≈ ideal 691.5), but extract/src/pptx/slide.js:23 quantizes shape geometry to integer px (Math.round(emu/9525)), landing the stroke center at 691.0 → row 691 renders ~50% coverage instead of crisp #999. Recorded as the next FX candidate (retires the border class ≈ 3,413 px ≈ 0.37 pp), not chased — stop-at-the-plan-boundary (the converter leg is outside this plan's scope)."
  - "≤ 8.0% on slide 9 is unreachable without font work: the measured code-region floor alone is 70,227 px = 7.70%, leaving ≤ 0.3% for everything else — the accept-vs-lever decision point for the next verification round is FR-04 → ## Accepted gaps (with this measured evidence) or a user decision to re-open CONTEXT decision 8."
  - "Vendor-direct per the CONTEXT decision; fork sync DEFERRED (VENDORED.md, as 07-03 records)."
deviations:
  - "Strip target MISSED: 585 red px at the 07-FX1 comparand window (x42–626, y691–692) vs the < 100 collapse target — from 1,168, so halved, with y692 fully retired (0 px) and y691 remaining at ~50% stroke coverage ((207,211,214) vs the reference's crisp (153,153,153)). Mechanism named: the export-leg inset is correct in the pptx (bottom edge 691.49 px), but the converter leg (extract/src/pptx/slide.js:23, px = Math.round(emu/9525)) quantizes the authored rect to integer px (top 97.07→97, height 594.42→594 → stroke center 691.0 instead of 691.5), so the roundtrip render straddles row 691 at partial intensity; row 690's 50% bleed is masked by the fade band. The same mechanism shows at the panel TOP border (y96–97 = 2,338 px: stroke centered at 97.0 straddling 96/97 vs the reference's crisp y97). Lever recorded (converter sub-px geometry fidelity), not chased — the converter leg is outside this plan's scope."
  - "Clip counts DID change on the border slides, contra the plan's 'the inset changes no clip counts' premise — but only in the honest direction: slide 9 clamped 5 → 1 (slide 17 kept dropped 0 clamped 4 exactly as predicted; slide 9 kept dropped 20). Instrumented pre/post runs (FX3CLAMP at the clip chokepoint, both builds): deck-wide clamp events 29 → 12, and EVERY retired event is a PHANTOM — a bordered shape whose rect coincided with its own clip bounds (gx==cx, gy==cy, gw==cw, gh==ch to 6 dp), tripping the !== comparison on float noise without any geometry change; the inset moved those rects strictly inside their bounds, retiring the phantoms. Every REAL clamp (rect actually changed) survives; every dropped count is unchanged. Same class as the fixture count change recorded in Task 2. Slides 8/10/11 went clamped 4 → 0 (warnings retired) and slide 5 3 → 2 — same mechanism, all corroborated by score wins and zero regressions."
  - "Task 2's pre-existing 'stderr names the clipped slides' test expected clamped 3 and saw 2 — the same phantom-clamp class in the fixture (the centerX-path shape rect coinciding with the rect.left-path clip bounds to ~1e-17). Expected count updated 3 → 2 with an (07-FX3) provenance comment in the fixture; the pre-fix RED witness was re-confirmed after the change."
  - "Slide 5 moved −2 px (17,764 → 17,762; 1.95% → 1.95%, 0.00 pp) — a 1px-bordered element's phantom clamp resolved; within the ± 0.1 pp tolerance, recorded."
  - "The Task 3 verify conjunct (BORDER-MEASURED) exits 1 mechanically: its python gate encodes the SUCCESS bar (n < 100 AND pct ≤ 9.2) and the strip missed at 585 — the pct conjunct passes (8.93 ≤ 9.2, no debug trigger). Per the plan's own discipline ('a miss is a recorded deviation, never a silent pass') this is recorded, not passed; BORDER-ALIGN and BORDER-ALIGN-FIXTURE both pass."
---

# Plan 07-FX3 Summary: Border-area stroke alignment + measured glyph-floor re-decision

The export-leg border fix landed exactly as designed — the pptx now authors uniform-border shapes at the half-stroke-inset rect, slide 9 went FLAGGED → ok (9.17 → 8.93%) with wins on 8/10/11, and the strip halved (1,168 → 585, y692 retired) — but the collapse target missed because the CONVERTER leg quantizes shape geometry to integer px, eating the 0.5 px inset downstream; and the glyph-floor re-decision came back rasterization-level BY MEASUREMENT (Consolas and monospace both resolve to Hack on this host), completing the FR-04 accept record. Verdict: PARTIAL with the full component accounting below.

## Accomplishments

- **Half-stroke inset landed** (Task 1, `7272fc4`): uniform-border shapes in `prepareRenderItem`'s plain-shape branch are authored at the inset rect (`borderWidth/2` px → inch at `config.scale`), so fill + stroke cover exactly the border-box and the stroke covers exactly the CSS border area. Text/bg items keep the un-inset rect; pseudo-element and list-shape border paths recorded as follow-ups. Border info, fill, radius handling, clip chokepoint, warning text, and stats byte-identical.
- **Border-alignment fixture with RED witness** (Task 2, `2a16437`): 4px-border panel asserted at the inset rect (971550, 971550 / 3771900, 2819400 EMU ±0.5%) with a positive `a:ln` width, in-bounds pairs, and no clip warning. Pre-fix RED: `off.x: 952476 vs 971550 (0.5%)`. Guard pass: 5/5 green nix-gated; the one count change (clamped 3 → 2) is the phantom-clamp class, provenance-commented.
- **Canonical land-e regen + measurement** (Task 3): gates PASS verbatim — `mean 0.982   min 0.769`, `media survival: 15/15 (all source media present)`, `ROUNDTRIP-OK`. Slide 9 9.17% FLAGGED → **8.93% ok**; slides 8/10/11 −0.24 pp each; every other slide bit-identical or −2 px; mean 13.00 → 12.96; flagged 5 → 4. FR-04 deck-wide sweep: **327 pairs, 0 off-slide** (count unchanged).
- **Glyph-floor re-decision by measurement**: probe recorded — slide 9 latin typefaces `{Consolas: 326, -apple-system: 3}`; `fc-match monospace → Hack`; `fc-match Consolas → Hack`. Decision tree branch (a): same family → the floor is rasterization-level by construction; regen skipped per the plan; no typeface lever on this host.
- **VENDORED.md divergence note** (Task 3, `8afe56e`): border-area stroke alignment recorded vendor-direct, fork sync deferred as 07-03 records.
- **Suite green both ways**: nix-gated 36/36 pass, 0 fail, 0 skipped; bare 36 tests, 14 pass, 0 fail, 22 skipped (chromium-gated, the committed rule).

## Task commits

1. **Task 1: Uniform-border stroke alignment — half-stroke inset in prepareRenderItem + rebuild** — `7272fc4` fix(07-FX3): uniform borders render as the border area — half-stroke inset on the shape rect (VERIFICATION gap 1)
2. **Task 2: Fixture extension — border-alignment test + pre-fix RED witness + guard pass** — `2a16437` test(07-FX3): border-alignment fixture — uniform-border stroke covers the CSS border area (VERIFICATION gap 1)
3. **Task 3: Canonical land-e regen + strip measurement + decomposition + mono-typeface A/B + VENDORED.md + SUMMARY** — `8afe56e` docs(07-FX3): VENDORED.md — border-area stroke alignment, fork sync deferred (VERIFICATION gap 1)

## Pre / post tables

Pre-state (reused `/tmp/land-e-fx2-reverted/DIFF-REPORT.md` per Task 3(1); the on-disk pair was the post-07-FX2-revert witness, bit-identical to expectations):

| metric | pre | post |
|---|---|---|
| slide 9 | 9.17% / 83,638 px / **FLAGGED** | **8.93% / 81,426 px / ok** |
| slide 17 (07-FX4's) | 38.27% / FLAGGED | 38.27% / FLAGGED — **unchanged** ✓ |
| deck mean | 13.00% | 12.96% |
| flagged | 5 | 4 |
| strip red px (x42–626, y691–692) | **1,168** (y691 583 + y692 585) | **585** (y691 585 + y692 0) |

Per-slide delta (post vs pre; tolerance ±0.1 pp):

| slide | pre % | post % | Δ | note |
|---|---|---|---|---|
| 1 | 2.37 | 2.37 | 0 | bit-identical |
| 2 | 60.40 | 60.40 | 0 | FLAGGED (not this plan's) |
| 3 | 1.48 | 1.48 | 0 | |
| 4 | 0.00 | 0.00 | 0 | |
| 5 | 1.95 | 1.95 | −2 px | 1px-bordered element's phantom clamp retired (recorded) |
| 6 | 1.54 | 1.54 | 0 | |
| 7 | 8.11 | 8.11 | 0 | |
| 8 | 6.74 | 6.50 | **−0.24** | recorded win (.diff-panel border) |
| 9 | 9.17 | 8.93 | **−0.24** | FLAGGED → ok |
| 10 | 5.85 | 5.61 | **−0.24** | recorded win |
| 11 | 4.57 | 4.33 | **−0.24** | recorded win |
| 12 | 0.62 | 0.62 | 0 | |
| 13 | 57.98 | 57.98 | 0 | FLAGGED (not this plan's) |
| 14 | 0.00 | 0.00 | 0 | |
| 15 | 1.51 | 1.51 | 0 | |
| 16 | 1.13 | 1.13 | 0 | |
| 17 | 38.27 | 38.27 | 0 | 07-FX4's — unchanged ✓ |
| 18 | 56.26 | 56.26 | 0 | FLAGGED (not this plan's) |
| 19 | 1.95 | 1.95 | 0 | |
| 20 | 0.19 | 0.19 | 0 | |

No regression anywhere; the > 0.1 pp movements are all improvements on bordered-panel slides (the plan's anticipated wins).

## Strip measurement + band decomposition (09-diff.png, post)

Strip (07-FX1 comparand, x42–626 / y691–692): **585** red px vs the < 100 target — MISSED, recorded as a deviation with the mechanism named (frontmatter): the pptx authors the correct inset rect (bottom 691.49 px ≈ ideal 691.5), but the converter leg's `Math.round(emu/9525)` quantization lands the roundtrip stroke center at 691.0 → row 691 renders at ~50% coverage ((207,211,214)) vs the reference's crisp (153,153,153). y692's bleed is fully retired (0 px).

Full decomposition (bands sum exactly to the total — every residual px accounted):

| band | red px | class |
|---|---|---|
| y0–95 above panel | 2,684 | slide chrome above the panel |
| y96–97 top border rows | 2,338 | border class — same converter-quantization mechanism at the panel top (stroke centered at 97.0 straddles 96/97 vs reference crisp y97) |
| y98–133 panel head | 2,321 | panel chrome |
| y134–159 panel top/h1 | 2,072 | panel chrome / h1 |
| y160–675 code/glyph region | **70,227** | **mono-glyph floor — rasterization-level by measurement** (07-FX1's accounting: ~61k over y160–679) |
| y676–690 fade band | 709 | ::after fade (< 10k px — NOT named as a lever candidate per the plan's rule) |
| y691–692 border strip | 1,075 full-width (585 comparand) | border class — bottom edge, intensity residual |
| y693–719 below panel | 0 | (07-FX1 retired this band) |
| **total** | **81,426** | = the diff report's differing-px count ✓ |

## Mono-typeface A/B probe (Task 3(4)) — the glyph-floor re-decision

Probe output verbatim:

```
slide 9 latin typefaces: {'-apple-system': 3, 'Consolas': 326}
monospace alias -> Hack
Consolas -> Hack
```

Decision tree branch **(a)**: the pptx's dominant slide-9 mono typeface (Consolas) and the CSS stack's `monospace` alias resolve to the SAME family (Hack) through this host's fontconfig — the roundtrip already renders the reference's family. The glyph floor is **rasterization-level BY CONSTRUCTION**: no family-substitution lever exists on this host, so the A/B regen was skipped per the plan and the probe stands as the re-decision evidence. The ~70k px code-region floor is the accepted font floor (CONTEXT decisions 4/8) with measured evidence — the next verification round can move FR-04 to `## Accepted gaps`, or the user can commission font work as a new lever (this plan does not unilaterally re-decide it).

## Clip warnings (verbatim, post-regen) + the phantom-clamp record

```
[page] dom-to-pptx: slide 2: dropped 0 fully off-slide shape(s), clamped 1 partially off-slide shape(s) to the slide bounds
[page] dom-to-pptx: slide 5: dropped 0 fully off-slide shape(s), clamped 2 partially off-slide shape(s) to the slide bounds
[page] dom-to-pptx: slide 9: dropped 20 fully off-slide shape(s), clamped 1 partially off-slide shape(s) to the slide bounds
[page] dom-to-pptx: slide 14: dropped 0 fully off-slide shape(s), clamped 1 partially off-slide shape(s) to the slide bounds
[page] dom-to-pptx: slide 15: dropped 0 fully off-slide shape(s), clamped 2 partially off-slide shape(s) to the slide bounds
[page] dom-to-pptx: slide 17: dropped 0 fully off-slide shape(s), clamped 4 partially off-slide shape(s) to the slide bounds
[page] dom-to-pptx: slide 18: dropped 0 fully off-slide shape(s), clamped 1 partially off-slide shape(s) to the slide bounds
```

Pre-state (captured from the pre-fix build for the record): slide 5 clamped 3, slide 8 clamped 4, slide 9 clamped 5, slide 10 clamped 4, slide 11 clamped 4 (rest identical). Slide 17 kept `dropped 0 clamped 4` exactly as the plan predicted; slide 9 kept `dropped 20`. The clamp-count drops (9: 5→1, 8/10/11: 4→0, 5: 3→2) are ALL phantom float-noise clamps — verified by instrumenting the chokepoint in both builds (FX3CLAMP): deck-wide 29 → 12 events, every retired event has an identical rect (gx==cx etc. to 6 dp — the bordered shape coinciding with its own clip bounds), and every real clamp survives. The inset moved bordered shape rects strictly inside their own bounds, retiring the phantoms — count honesty improved, geometry unchanged, scores corroborate (wins, zero regressions).

## RED witness (Task 2)

Pre-fix bundle (built from `7272fc4^`): the new test failed with `off.x: 952476 vs 971550 (0.5%)` — the un-inset border-box rect; the fixture reproduces the gap. Post-fix: 5/5 pass nix-gated, bare run skips per the committed rule.

## Verdict: PARTIAL

Slide 9 = **8.93%** — above the 8.0% SUCCESS bar, below the 9.2% debug trigger; FLAGGED → ok. The strip halved (1,168 → 585) with y692 retired; the collapse target (< 100) missed with the mechanism named (converter-leg integer-px quantization) and the lever recorded (converter sub-px geometry fidelity — would retire the border class ≈ 3,413 px ≈ 0.37 pp, landing slide 9 at ≈ 8.56%). The decomposition is complete and every band is accounted.

**The accept-vs-lever decision point for the next verification round:** the measured code-region floor alone is 70,227 px = 7.70% of the counted pixels, and it is rasterization-level by construction (the A/B probe) — so slide 9 ≤ 8.0% is unreachable without font work, which CONTEXT decision 8 accepts as the floor. Even a landed converter-fidelity lever cannot reach 8.0%. The evidence supports moving FR-04 to `## Accepted gaps` (slide 9's residual = accepted font floor + panel chrome + the named converter lever), or a user decision to commission font work / the converter lever as new FX plans. Slide 17 is untouched for 07-FX4 (38.27 ± 0.0 ✓).

## Next phase readiness

- The border fix is landed, fixture-pinned, and regression-free; FR-04 holds deck-wide (327 pairs / 0 off-slide).
- 07-FX4 (slide 17) starts from the unchanged 38.27% state; the drop-vs-clamp follow-up (07-FX2's record) remains the named lever there.
- Recorded follow-ups: pseudo-element and list-shape border paths keep the centered-stroke treatment (no land-e slide-9 item uses them); converter sub-px geometry fidelity as the next border-class lever.
- Suite green both ways (36/36 nix-gated; bare 0 fail / 22 skipped). Data tree regenerated at the landed state (`/tmp/land-e-fx3` is the post witness; `/tmp/land-e-fx2-reverted` the pre witness).