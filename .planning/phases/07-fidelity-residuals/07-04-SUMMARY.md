---
status: complete  # complete | blocked — finalised after Task 3
duration: ≈1h
key-files:
  created: []
  modified: []
requirements-completed:
  - FR-01
key-decisions:
  - "Lever A (fractional stroke widths, fill.js lineOf) implicated by the eight STROKE-ROUNDING families (C2/C5/C8/C11/C14/C15/C16/C19); Lever B (crispEdges) NOT implicated — no AA-BLEED component sits on a degenerate-axis solid ≤1px stroke."
  - "Lever A landed (2-decimal px + 0.75 floor; commits e98d7a1 fix + 16fcda2 test), fixtures green (convert asserts 1.33/0.75/2; paint ink-band ≈1.33 ±0.5 under nix, SKIP bare)."
  - "POST-fix day1 mean ROSE +0.0042pp (11.2808 → 11.2850; +1209 differing px of 23.7M) → the plan's regression law fired → Lever A REVERTED (commit 8433636, byte-exact restore; post-revert re-measurement identical to baseline: 11.2808 / 2,674,217 px, zero per-page differences)."
  - "Over-fire attribution: fractional widths AA-phase off where the witness renders thicker/integer (p4 1.67-class +1100px, p20 1.33/2.67-class +755px, p7 card row +679px, p16 RR25 +606px zone); the 0.75 floor is thinner than the witness's ~1.1px default render (p16 RR22 zone +369px). Genuine wins where the witness renders a true fractional width (p14 RR33 −758px, p1 agenda rule −259px, p10 −593px, p13 −739px, p25 Shape 18 top edge −928px)."
  - "FR-01 verdict ACCEPTED-FLOOR — the lever regressed and was reverted; attempt + numbers recorded below. Net repo effect: ZERO source change (baseline restored). The font-substitution floor stays accepted (CONTEXT decision 4)."
deviations:
  - "Worktree: executed in the orchestrator-assigned 02-worktrees/shippedd/implement/phase-07-fidelity-residuals (the plan names 02-worktrees/agent/07-fidelity-residuals/master); the assigned worktree carries the required 07-01/02/03 commits, satisfying the plan's intent."
---

# Plan 07-04 Summary: Thin-stroke outline offsets — classify, fix what the pipeline rounds, measure the reduction

Lever A (fractional stroke widths in `lineOf`) was implicated by eight STROKE-ROUNDING component families and **landed** (commits `e98d7a1` + `16fcda2`); Lever B was not implicated. POST-fix measurement showed the day1 mean **rose** +0.0042pp (11.2808 → 11.2850), so the plan's regression law fired and Lever A was **reverted** (commit `8433636`, byte-exact). FR-01 verdict: **ACCEPTED-FLOOR** — the lever over-fires on AA-phase/floor residuals; the attempt and full numbers are recorded below. Net repo effect: zero source change (baseline restored and re-measured identical).

## Task 1 — PRE-fix baseline + component classification

### (1) Baseline capture (tag `pre`)

Chain run from the worktree root (`node extract/pptx-to-html.js` → `/tmp/07-04-day1.html`; `render/export-slides.mjs` under nix chromium with `STEVEDORE_CHROMIUM_PATH` → `/tmp/07-04-day1-png`, 26 slides, hidden slide 27 skipped via the 07-01 default; `slide_diff.py` → `/tmp/07-04-diff-pre`). Exit 0.

**Mean 11.28% over 26 pages, 20 flagged** (tol 16/255 per channel, threshold 9.0%, notes-toggle corner masked). Per-page scores (pre):

| page | % | page | % | page | % | page | % |
|---|---|---|---|---|---|---|---|
| 1 | 5.41 | 8 | 13.42 | 14 | 15.46 | 20 | 10.04 |
| 2 | 8.06 | 9 | 6.74 | 15 | 8.21 | 21 | 12.86 |
| 3 | 12.31 | 10 | 9.36 | 16 | 14.66 | 22 | 10.74 |
| 4 | 11.81 | 11 | 13.17 | 17 | 10.10 | 23 | 8.71 |
| 5 | 12.54 | 12 | 12.26 | 18 | 10.28 | 24 | 12.39 |
| 6 | 12.89 | 13 | 13.67 | 19 | 11.74 | 25 | 9.05 |
| 7 | 19.82 | | | | | 26 | 7.60 |

### (2)+(3) Target-component inventory and classification

Method: red mask `r > 140 && r - max(g,b) > 60` on `/tmp/07-04-diff-pre/NN-diff.png`, row bands ≥ 50 px, 4-neighbour components ≥ 400 px (inventory script `/tmp/07-04-components.py`, output `/tmp/07-04-pre-components.txt`). Three evidence sources per component: authored geometry (pptx unpacked with `zipfile` + regex — `<a:ln>` `@w` EMU, `<a:prstDash>`, fill element, `<a:off>/<a:ext>`), our emission (grep of `/tmp/07-04-day1.html`), witness ink thickness (pixel slicing of `pdf/day1/page-NN.png` vs ours via `slide_diff.read_png`).

EMU→px conversions: 9525 EMU = 1 px; 12700 = 1.333 px (1pt); 15875 = 1.667 px (1.25pt); 19050 = 2.0 px (1.5pt); 28575 = 3.0 px; no-@w default = 7143.75 EMU = 0.75 px.

#### Page 1 (p06 target: slanted frame ~15K px; agenda rules)

| comp | bbox (px) | red px | class | evidence |
|---|---|---|---|---|
| C1a frame half 1 | x51-649 y135-572 | 7838 | not-stroke (gradient-fill family) | `slideLayout2.xml` `Freeform 292`: off(51,136) 599×458, custGeom path w=5706109 h=4359275, `<a:ln w="8181" cap="flat"><a:noFill/>` — **stroke never painted**; gradFill stops 46% FFE600 / 73% A420F8 / 100% FF32FF. Ribbon segment at y235: ours magenta (224,44,253)→(240,216,247) vs witness yellow (255,230,0)/(202,116,141) — gradient stop mis-resolution, not width. Left vertical + bottom band positions match (1px AA/band offsets). |
| C1b frame half 2 | x114-649 y149-593 | 7552 | not-stroke (POSITION-OFFSET + FONT-FLOOR) | same freeform; bottom yellow band ours y583-593 vs witness y582-592 (1px vertical offset, same 11px height); left yellow bar 1px AA column (ours x51 (253,233,48) vs witness x51 full (255,230,0)); interior text bands = FONT-FLOOR. |
| C2 agenda rules ×2 | x680-938 y315-320; x680-938 y406-409 | 1548 + 1032 | **STROKE-ROUNDING** | `Straight Connector 38/39` (cxnSp), solidFill C4C4CC, `@w="12700"` = 1.333 px; our emission `viewBox="0 0 259 1" … stroke="#c4c4cc" stroke-width="1"` (degenerate-axis rule class); witness ink: y315 full (196,196,204) + AA y314/y316 ≈ 1.33 px vs ours y314-315 split (219/218) = 1 px. Rounded down, moved 0.33 px ≥ 0.25. |

#### Page 6 (p06 target: bracket 1600 px)

| comp | bbox (px) | red px | class | evidence |
|---|---|---|---|---|
| C3 bracket | x709-756 y224-552 | 2558 | **POSITION-OFFSET** (record, do not fix) | `bentConnector3` "Connector: Elbow 89", off x=7152121 EMU = **750.9 px**, default @w (0.75 px clamp), solidFill C4C4CC; our ink renders at **x768-769** (222,222,226); witness ink band **x749-755** — witness matches the authored 750.9, ours is offset ≈ +17 px along x, independent of stroke width. (Plan's standing figures "ours x768-769 vs PDF x774-776" — measured witness band x749-755.) |
| C4 header/footer rules | x50-1279 y97-105; x0-1139 y716-719 | 10828 + 4421 | not-stroke (gradient-stroke family; NOT a p06 target) | `Straight Connector 2/13`, `@w="28575"` = 3.0 exact → emitted `stroke-width="3"` ✓ integer unchanged; gradFill stroke 52% FFE600 / 80% A420F8 / 100% FF32FF lin ang=0. At x600 (46.9% along) ours renders first stop FFE600 (spec-legal SVG spread) vs witness A420F8 (164,32,248) — gradient mapping differs. Template rule present on every page; recorded, no lever. |
| other p6 comps | x841-1233 y130-637 etc. | 6410 / 4259 / 3994 + text comps | FONT-FLOOR / fill family | content cards + text; not p06 targets. |

#### Page 7 (p06 target: card row 3× ~2000 px)

| comp | bbox (px) | red px | class | evidence |
|---|---|---|---|---|
| C5 card row-1 ×3 | x249-541 / x583-876 / x917-1210, y259-339 | 19255 / 23186 / 22309 | **STROKE-ROUNDING** (edge band) + FONT-FLOOR (card text) | row-1 roundRects off y=2477534 = 260.1, 288×74, fill C4C4CD `alpha 25000`, `<a:ln w="12700">` solidFill 2E2E38 = 1.333 px; our emission `viewBox="0 0 288 74" stroke="#2e2e38" stroke-width="1"` ×3; witness top edge y259 (113,113,119) + y260 (46,46,56) ≈ 1.33-1.5 px vs ours y259 (148,…) y260 (140,…) 1 px split. |
| C6 card row-2 ×3 | x250-541 / x584-877 / x918-1211, y386-465 | 2371 / 2370 / 2370 | AA-BLEED (fill edge; not a stroke component) | `Rounded Rectangle 10/14/16` off y=3682491 = 386.6, fill 2E2E38 solid, `<a:ln w="12700"><a:noFill/>` — **stroke invisible**; interiors match exactly (46,46,56 both); residual = fill-edge AA: witness top edge y386 (167,167,171) partial (AA at the 386.6 boundary) + left edge x250-251 vs ours crisp (bg at y386, full fill at y387). Recorded — Lever B cannot apply (no stroke emitted). |
| C7 y122 bar | x53-1225 y122-125 | 1177 | AA-BLEED (fill edge; observation) | dark bar; witness AA top row y122 (177,177,182) vs ours crisp (bg at y122, full at y123). Template element; recorded. |
| other p7 comps | x445-828 y486-627 etc. | 4443 / 2585 / 2564 | FONT-FLOOR family | bottom text/shape regions. |

Note (observation): row-1 card interior fill — ours (235,235,237) = C4C4CD@25% on bg 249 (correct per authored alpha 25000) vs witness (219,219,221) ≈ @55% — delta sits exactly at tol 16 (`d > tol` excludes it, unflagged). Witness fill-alpha rendering quirk; recorded, no lever.

#### Page 14 (p06 target: Repeat/Adjust/Avoid + dashed boxes)

| comp | bbox (px) | red px | class | evidence |
|---|---|---|---|---|
| C8 RR33 green | x48-430 y469-579 | 4180 | **STROKE-ROUNDING** | `@w="12700"` solidFill 34C768 = 1.333 px; our emission `377 104 #34c768 w=1`; witness @x200: y469 (116,211,149) + y470 (52,199,104) ≈ 1.33 px (y470 near-full) vs ours y469 (151,223,176) y470 (149,223,177) 1 px split. |
| C9 RR36 yellow | x445-828 y471-579 | 2676 | AA-BLEED | `@w="19050"` = 2.0 exact → emitted w=2 ✓ integer matches; witness y469-470 full + **y471 AA tail (247,243,218)** vs ours y471 crisp bg (246,246,250). Lever B guard does not fire (w=2 > 1, non-degenerate box) — recorded. |
| C10 RR39 red | x842-1225 y473-579 | 2568 | AA-BLEED | `@w="19050"` = 2.0 exact; witness y471 AA tail (247,229,231) vs ours crisp. Same as C9. |
| C11 RR28 dashed | x646-1222 y327-432 | fragments < 400 px (no component recorded — dashes fragment the outline) | **STROKE-ROUNDING** (width + dash scaling) | `@w="15875"` = 1.667 px, prstDash `dash` (4,3); our emission `576 105 #8c9ba5 w=2 dash=8,6` (period 14 px); witness ink y325-327 (≈1.667 px: y325 (206,211,214) / y326 (140,155,165) / y327 (201,206,210)) with dash period ≈ 11.67 px (6.67+5). Dash phase drift along the perimeter; width rounded up 0.33 px. Lever A yields w=1.67 → dash "7,5" ≈ witness 6.67/5. |

#### Page 16 (p06 target: panel borders)

| comp | bbox (px) | red px | class | evidence |
|---|---|---|---|---|
| C12 RR3 top panel | x49-1217 y131-207 | 8535 | AA-BLEED (fill edge) + FONT-FLOOR (title) | RR3: fill 747480 solid, `<a:ln><a:noFill/>` — no stroke. Witness left edge @y165: AA ramp x47-49 (245/237/228) + x50 (148,148,157) partial vs ours hard edge x50 full (116,116,128), x49 bg. Witness soft / ours crisp. |
| C13 nested panels | x48-552 y218-465 | 6004 | AA-BLEED (panel edge/corner AA) + FONT-FLOOR | RR6/RR10/14/18 region. RR6 (ln 12700 #747480 — stroke colour = fill colour, invisible): fill ink matches (ours 25390 px vs PDF 25358 px, bbox x80-589 y230-460 identical). Red samples: (60,460) ours (145,145,155) vs PDF (116,116,128); (126,272) ours (46,46,56) vs PDF (113,113,122) — edge/corner AA bands. |
| C14 RR22 | x48-430 y487-626 | 3070 | **STROKE-ROUNDING** (default-@w clamp) + FONT-FLOOR | RR22: fill F2F2FA, `<a:ln>` solidFill C4C4CD **no @w** → default 7143.75 EMU = 0.75 px → our `Math.round` → 1, `Math.max(w,1)` → emitted `377 138 #c4c4cd w=1`. Left edge @y550: ours x49 (223,218,217) x50 (219,219,228) partial vs PDF x48-50 ramp (224/205/196) with x50 full (196,196,205) — red band x48-50 (d = 25/24/23). Plan class definition: default-@w clamp (0.75 → 1) moved it. Caveat recorded: witness edge ink measures ≈1.1 px (top edge) — the witness itself renders above the authored 0.75 default; Task 3 measures whether the 0.75 floor helps or regresses this component (regression law applies). |
| C15 RR25 | x445-827 y484-627 | 3429 | **STROKE-ROUNDING** + FONT-FLOOR | `<a:ln w="15875">` solidFill FF736A = 1.667 px → our round → **2** (rounded UP, +0.33); emitted `377 138 #ff736a w=2`. Witness @x600: y483 full (255,115,106) + y484 (255,163,158) ≈ 1.67 px vs ours y483-484 both full — **ours thicker than witness** (the plan's root-cause wording, verbatim case). |
| C16 RR28 dashed | x842-1225 y490-627 | 3434 | **STROKE-ROUNDING** (width + dash scaling) | `<a:ln w="15875">` prstDash `dash` → emitted `377 138 #747480 w=2 dash=8,6`; witness dash period ≈ 11.67 px vs ours 14 px. Phase mismatch measured @y483-484 x980-1030: ours 139/116/225/249 (period ~14) vs PDF 116/116/242 (period ~12); y484 ours 140/230/255 vs PDF 164/255. |

#### Page 21 (p06 target: panel borders)

| comp | bbox (px) | red px | class | evidence |
|---|---|---|---|---|
| C17 panels ×3 | x48-430 / x447-830 / x847-1230, y131-498 | 3847 / 3870 / 3858 | AA-BLEED (fill edge) + FONT-FLOOR | RR3/RR10/RR17: fill 2E2E38 solid, `<a:ln><a:noFill/>` — no stroke. Witness left edge @y300: AA ramp x47-49 (244/238/224) + x50 (101,101,108) partial vs ours hard x50 full (46,46,56), x49 bg. |
| C18 bottom band | x47-1228 y513-583 | 11140 | FONT-FLOOR / fill family | RR24 region + text; observation. |
| (conn 31) yellow connector | x79 y436, 0×32 | fragments < 400 px | not-stroke (gradient-stroke family) | `Straight Connector 31`, `<a:ln w="19050">` = 2.0 exact (width matches) with `<a:gradFill>` stops 43% FFE600 / 77% A420F8 / 100% FF32FF lin ang=5400000. @y450 x78-79: ours FFE600 yellow (248,216,16) vs witness A420F8 purple (164,32,248) — gradient stroke mis-resolution, same family as C4. Zero-extent path class (07-01/06-02). Recorded. |

#### Page 25 (p06 target: panel borders)

| comp | bbox (px) | red px | class | evidence |
|---|---|---|---|---|
| C19 Shape 18 | x742-743 y186-533 (left edge) + x753-1217 y175-176 (top edge) | 694 + 928 | **STROKE-ROUNDING** | Shape 18: off (743,176) 485×368, `<a:ln w="12700">` solidFill C4C4CC = 1.333 px; emitted `485 368 #c4c4cc w=1`; witness left edge @y300: x743 full (196,196,204) vs ours x742 (222,222,227) x743 (225,225,229) split across 2 columns. Cleanest witness-thicker case. |
| C20 Shape 3 | x53-532 y180-547 | 1688 | AA-BLEED (edge-spread family; driver is a missing effect — recorded, no lever) | Shape 3: fill 2E2E38 `alpha 96000`, `<a:ln w="10160"><a:noFill/>`, `<a:outerShdw blurRad="13970" dist="5080" dir="2700000" algn="bl">` black@16% — our pipeline ignores effectLst ("shape effects ignored" diagnostic). Witness right edge @y300: x531-532 shadow ramp (215,215,217)/(232,232,234) vs ours bg (249,249,251) immediately after the fill edge (x524-530 (54,54,64) vs PDF (52,52,62), d=2-3 unflagged). Fill-body match; residual = witness shadow edge-spread vs ours crisp. No effect lever exists in this plan. |
| chevrons/ellipses | — | no components | n/a | 12700 noFill decorations — invisible in both renders ✓. |

### Lever determination (Task 1 verdict)

- **STROKE-ROUNDING components exist → Lever A (fractional stroke widths, `fill.js lineOf`) is implicated**: C2 (agenda rules ×2, 1.333→1), C5 (card row-1 ×3, 1.333→1), C8 (RR33, 1.333→1), C11 (RR28 p14 dashed, 1.667→2 + dash scaling), C14 (RR22, default 0.75→1 clamp), C15 (RR25, 1.667→2 — ours thicker), C16 (RR28 p16 dashed, 1.667→2 + dash scaling), C19 (Shape 18, 1.333→1).
- **Lever B (crispEdges hairlines) is NOT implicated**: the AA-BLEED components found (C6 row-2 fill edges, C9/C10 RR36/39 AA tails at w=2.0 non-degenerate, C12/C13/C17 panel fill edges, C20 shadow edge, C7 template bar) — none sits on a degenerate-axis solid ≤1px stroke rule. The only degenerate-axis rule class in the deck (agenda rules, 259×1) is STROKE-ROUNDING, not AA-BLEED, and post-Lever-A it emits w=1.33 > 1, so the Lever B guard would not fire anyway.
- Not-stroke observations recorded (no lever, out of scope): gradient fill/stroke mis-resolution (C1 p1 frame ribbon, C4 p6 header/footer rules, p21 conn 31), missing outerShdw (C20), witness card-fill alpha rendering at tol boundary (p7 row-1 interior), POSITION-OFFSET bracket (C3) and p1 bottom band 1px offset.
- The p06 "page-6 bracket" and "page-1 slanted frame" headline targets are therefore NOT stroke-width components: the bracket is POSITION-OFFSET (ours x768-769 vs authored/witness x749-755) and the frame's stroke is `<a:noFill/>` (never painted; residual is gradient-fill mis-resolution + 1px offsets). This is recorded, not fixed here, per the plan's classification law.

## Task 2 — The implicated lever: fractional stroke widths

> **Status: landed, then reverted in Task 3 by the regression law.** This section records the attempt (commits `e98d7a1` fix + `16fcda2` test); the revert is `8433636`. Net source effect: zero.

### Lever A applied — `extract/src/pptx/fill.js` `lineOf`

The plan's pre-written code, verbatim at the seam (replacing `const w = Math.round(ln.num('w', 9525 * 0.75) / 9525);` and `w: Math.max(w, 1)`):

```js
  // (07-04, todo 11) fractional stroke widths: integer EMU→px rounding
  // quantized a 1pt stroke (12700 EMU = 1.333px) to 1px and the no-@w
  // default (7143.75 EMU = 0.75px) to 1px — thin decorative outlines
  // rendered off the PDF witness. Keep 2-decimal px; floor 0.75 (the
  // default) instead of 1 — zero/negative authored widths still clamp.
  const w = Math.round((ln.num('w', 9525 * 0.75) / 9525) * 100) / 100;
  const line = {
    w: Math.max(w, 0.75), // zero-width strokes render nothing; clamp to the 0.75px default floor
```

**Consumer audit (fractional-tolerance verified before applying):** `line.w` is consumed at `extract/src/render/shape.js` — dash scaling `Math.round(parseFloat(v) * line.w)` (per-value rounding, :104), `stroke-width="${line.w}"` (SVG-native, :108), compound offsets `±line.w / 3` (arithmetic, :112-116), and the viewBox clamp `Math.max(w,1,Math.ceil(ext.maxX))` uses box dims, not `line.w` (:139). `extract/src/charts/render.js` and `extract/src/render/paint.js` emit hardcoded width literals (never `line.w`). No consumer breaks on a fractional width. **Lever B untouched** (`shape.js` SVG emission unmodified — not implicated per Task 1).

### Fixtures (fixture-honest: `convert(buildDeck(spec))` / `captureDeck`)

- **Convert-level** (`extract/test/render-shape.test.mjs`, new test, `(07-04)` provenance): a `line:{w:12700}` entry asserts `stroke-width="1.33"`; a no-@w `line:{color}` entry asserts `stroke-width="0.75"` (the new default floor); a `line:{w:19050}` entry asserts `stroke-width="2"` (19050/9525 = 2.0 exact — integer emissions byte-stable). `render` in that file is `convert(buildDeck(spec))` (:13) — the plan's required path.
- **Paint-level** (new `render/test/paint-stroke-width.test.mjs`, `captureDeck` + `SKIP`): a 1pt-stroked rect (`<a:ln w="12700">`, at (100,100) 200×100 px) captured through the production exporter; the top-edge ink band is measured as a coverage-weighted thickness (per-row mean background coverage summed over inked rows — the 07-02 proportion fixture's band pattern with a weight instead of a span, since a plain row span cannot distinguish a 1px from a 1.33px stroke). Asserts `|weight − 1.33| ≤ 0.5` (the plan's band) **plus** a `weight > 1.15` floor that actually gates the fix (pre-fix rounding measures 1.0 — inside the ±0.5 band but 0.33px under the authored width). Green under nix (1949 ms); SKIPs on a bare run.
- **Old-default expectation count:** grepped both suites for expectations keyed to the OLD default clamp (`stroke-width="1"` on a no-@w line) — **zero found**. The only hard stroke-width assertions in the suite are exact-integer EMU cases (`render-shape.test.mjs:28` 28575 → `"3"`; `style-refs.test.mjs:50` 9525 → `"1"`), both unchanged. So **0** old expectations updated; the new fixtures add the 1.33/0.75/2 coverage.

### Task 2 verify

`{ grep -q '07-04, todo 11' extract/src/pptx/fill.js || … || grep ACCEPTED-FLOOR SUMMARY } && node --test extract/test/*.test.mjs && node --test scripts/test/*.test.mjs && echo LEVER-LANDED` → **LEVER-LANDED** (marker present; extract 201 pass / 0 fail; scripts 14 pass / 0 fail). Render suite under nix: **35 pass / 0 fail / 0 skip** (incl. the new 1pt paint gate).

### Commits + mirror

- `e98d7a1 fix(07-04): fractional stroke widths (todo 11)`
- `16fcda2 test(07-04): fractional stroke-width fixtures (todo 11)`
- gh-mirror: `mirror progress: [07-04] T2 ✓ (issue #149)` (run from `$MAIN`; the worktree has no `.agents/`).

## Task 3 — Post-fix measurement + reduction verdict

### (1) POST-fix baseline (tag `post`)

Same chain, lever landed. **Mean 11.2850% (reported 11.29), 20 flagged** over 26 pages. Per-page deltas vs the Task 1 baseline (pre → post, differing-px):

| page | pre % | post % | Δ pp | Δ px | page | pre % | post % | Δ pp | Δ px |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 5.41 | 5.38 | −0.03 | −257 | 14 | 15.46 | 15.45 | −0.01 | −19 |
| 4 | 11.81 | 11.93 | **+0.12** | **+1100** | 16 | 14.66 | 14.71 | **+0.05** | **+455** |
| 6 | 12.89 | 12.88 | −0.01 | −85 | 20 | 10.04 | 10.12 | **+0.08** | **+755** |
| 7 | 19.82 | 19.89 | **+0.07** | **+679** | 25 | 9.05 | 9.04 | −0.01 | −118 |
| 10 | 9.36 | 9.29 | −0.07 | −593 | 21 | 12.86 | 12.86 | 0 | 0 |
| 13 | 13.67 | 13.59 | −0.08 | −739 | (rest) | — | — | 0 | 0 |

Exact means: pre **11.2808** (2,674,217 differing px), post **11.2850** (2,675,426 px) → **Δ +0.0042 pp, +1209 px** of 23.7M counted.

### (2) Component-level before/after (stroke-class components)

Method: same red-component extraction on `/tmp/07-04-diff-post/NN-diff.png` (`/tmp/07-04-post-components.txt`), plus targeted zone/ink probes via `slide_diff.read_png`.

| comp | page | class | pre px | post px | Δ | outcome |
|---|---|---|---|---|---|---|
| C2 agenda rule 1 | 1 | STROKE-ROUNDING | 1548 | 1289 | −259 | **reduced** (w=1→1.33 matches witness) |
| C2 agenda rule 2 | 1 | STROKE-ROUNDING | 1032 | 1034 | +2 | flat |
| C5 card row-1 ×3 | 7 | STROKE-ROUNDING+FONT | 19255 / 23186 / 22309 | 19532 / 23180 / 22711 | +277 / −6 / +402 | **grew** (AA-phase + interior-alpha quirk dominates) |
| C8 RR33 green | 14 | STROKE-ROUNDING | 4180 | 3422 | **−758** | **reduced** (−18%) |
| C11 RR28 dashed | 14 | STROKE-ROUNDING | fragments <400 | fragments | ~flat | flat (dash-phase drift persists) |
| C14 RR22 | 16 | STROKE-ROUNDING (default clamp) | 3070 (zone 10283) | 3079 (zone 10652) | +9 comp / **+369 zone** | **regressed** (0.75 floor < witness ~1.1px default render) |
| C15 RR25 | 16 | STROKE-ROUNDING | 3429 (zone 10771) | 4661 (zone 11377) | **+1232 comp / +606 zone** | **regressed** (AA-band swap y484→y483; witness 1.667px renders at a phase/coverage ours does not match) |
| C16 RR28 dashed | 16 | STROKE-ROUNDING | 3434 | 3719 | +285 comp / +125 zone | grew (dash scaling 13,10 vs witness period ~11.67) |
| C19 Shape 18 top edge | 25 | STROKE-ROUNDING | 928 | <400 (vanished) | −928+ | **reduced** (top-edge component gone) |
| C19 Shape 18 left edge | 25 | STROKE-ROUNDING | 694 | 699 | +5 | flat (AA redistributed to a new 696px right-edge component) |

Non-target fractional classes (witness renders these **thicker/integer** — fractional emission AA-phases off them):

| class | page | pre emission | post emission | page Δ px |
|---|---|---|---|---|
| 1.67-class ×3 | 4 | `stroke-width="2"` | `stroke-width="1.67"` | **+1100** |
| 1.33-class ×5 + 2.67-class ×1 | 20 | `"1"` ×5 + `"3"` ×1 | `"1.33"` ×5 + `"2.67"` ×1 | **+755** |

**FONT-FLOOR / POSITION-OFFSET confirmation (regression law for out-of-scope classes):** C3 bracket unchanged (2558 → 2558, POSITION-OFFSET, out of scope ✓); C13 nested-panel fill-edge decomposed differently (6004 → 3651 + 2957 — a component-split artefact, fill ink unchanged); text/FONT-FLOOR components flat or explained by the above. No FONT-FLOOR component moved for stroke-independent reasons.

### (3) Regression law → REVERT

The plan's regression law: *"the day1 MEAN flagged % must not increase vs the Task 1 baseline, and no page outside the target set may regress > 0.5 pp. A regression means the lever over-fires — revert that lever's commit and record why."*

- **Mean condition: VIOLATED.** 11.2808 → 11.2850 (+0.0042 pp). The lever over-fired.
- Non-target >0.5 pp condition: satisfied (p4 +0.12, p20 +0.08 — both < 0.5).
- **Action taken:** reverted Lever A — commit **`8433636 revert(07-04): fractional stroke widths + fixtures — regression law, mean 11.2808->11.2850 (todo 11)`** (reverts both `16fcda2` and `e98d7a1`). Byte-exact restore verified: `git diff d7d089b HEAD -- extract/src/pptx/fill.js extract/test/render-shape.test.mjs render/test/paint-stroke-width.test.mjs` → **empty**; the paint fixture is removed; `lineOf` back to `Math.round(ln.num('w', 9525*0.75)/9525)` + `Math.max(w, 1)`.
- **Post-revert re-measurement (tag `post-revert`):** mean **11.2808**, 2,674,217 differing px — **byte-identical to the Task 1 baseline, zero per-page differences.** Baseline fully restored.
- Post-revert suites green: extract 200 pass / 0 fail, scripts 14 pass / 0 fail, render 14 pass / 0 fail + 20 paint skips (bare).

**Why the lever over-fired (record):** fractional emission helps only where the witness PDF renders a *true* fractional stroke width at a compatible subpixel phase. Where the witness renders thicker or integer (p4 1.67-class, p20 1.33/2.67-class, p7 card row, p16 RR25) or where the authored default is rendered above 0.75px (RR22 ≈1.1px), the fractional/0.75 emission lands at a different AA phase and *adds* diff pixels. The genuine wins (RR33 −758, agenda rule −259, p10 −593, p13 −739, p25 top edge) are outweighed by the AA-phase/floor losses (+1100 p4, +755 p20, +679 p7, +606 RR25 zone, +369 RR22 zone). Net +1209 px → mean up.

### (4) FR-01 verdict

# ACCEPTED-FLOOR

The lever regressed and was reverted (regression law, Task 3 (3)); attempt + numbers recorded above. This is the plan's valid sign-off path — *"a no-implication outcome is a valid sign-off (ACCEPTED-FLOOR verdict with evidence — the todo's own bar)"* — reached via the revert branch rather than the Task-1 no-implication branch (Task 1 **did** implicate Lever A; it over-fired on measurement).

**Net repo effect: ZERO source change** (baseline restored and re-measured identical). The font-substitution floor stays accepted (CONTEXT decision 4).

**Knowledge for a future refined lever (not attempted here — the plan pre-wrote Lever A only, and the regression law prescribes revert, not refinement):** fractional stroke widths reduced the components where the witness renders a true fractional width (RR33, agenda rules, p10/p13, Shape 18 top edge) but need (a) the original `Math.max(w, 1)` floor restored (the 0.75 floor over-fires vs the witness's ~1.1px default render) and (b) subpixel phase alignment to beat the AA floor on the witness-thicker classes (p4/p20/p7/RR25). A width-only lever without phase alignment is net-negative on this deck.

### Task 3 verify

`ls /tmp/07-04-diff-post/DIFF-REPORT.md && grep -qE 'REDUCED|PARTIAL|ACCEPTED-FLOOR' 07-04-SUMMARY.md && echo MEASURED` → **MEASURED** (verdict `ACCEPTED-FLOOR` recorded above).