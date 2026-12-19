---
status: complete  # complete | blocked — a blocked run still writes this record in full
duration: ~40min
key-files:
  created:
    - extract/test/arrow-preset.test.mjs
    - render/test/arrow-proportion.test.mjs
  modified:
    - extract/src/geometry/presets.js
    - extract/test/lib/deck.mjs
requirements-completed:
  - FR-02
  - todo-13
key-decisions:
  - "arrow() reads adj1=stem/adj2=head per the vendored ECMA table (the pre-fix swap was silent at 50000/50000); rightArrow registrations inherit the corrected arrow()"
  - "notchedRightArrow notch follows the vendored x1 = dy1×dx2/hd2 guide instead of ss×adj3/100000 — identical at OOXML defaults (ss/4), oracle-mandated at authored values"
  - "bentArrow DEFERRED (outcome C): vendored guide is arc-cornered (15 oracle points), ours is a 9-point square-cornered polygon — no adj swap closes the gap; zero authored instances in census"
  - "curvedRightArrow/circularArrow verdicts are formula-level, not oracle-level: their adj values are not stem/head pairs, the todo-13 swap class does not apply"
deviations:
  - "Oracle fixture pts() regex accepts space separators as well as commas — the vendored segsToSvg emits 'x y', our emitter 'x,y'; the plan's comma-only regex could not parse oracle output (extract/test/arrow-preset.test.mjs)"
  - "assertArrow aligns cyclic rotations in both windings before point-by-point compare — our leftArrow mirrors rightArrow (reversed winding) and each vendored guide starts at its own canonical vertex; the plan's literal point-for-point compare fails on identical polygons (extract/test/arrow-preset.test.mjs)"
  - "presetGeometry() returns { paths, textRect, cxn } — the fixture reads .paths[0].segs before segsToSvg (plan's Standing-facts API sketch omitted the wrapper)"
  - "notchedRightArrow notch formula replaced per Task 1's oracle-arbiter clause (vendored table = spec): ss×adj3/100000 diverged from the vendored x1 guide at every non-default matrix row; adj3 accepted but unused (extract/src/geometry/presets.js)"
  - "Proportion fixture asserts the stem band within 2px of 2×(w×adj1/200000) = 17.26px, not the plan's 8.63px: the vendored upArrow guide builds dx1 = w×adj1/200000 PER SIDE (x1 = hc−dx1, x2 = hc+dx1), so the painted stem is 2×dx1 — the oracle matrix (green) is the arbiter, and the plan's figure was the half-width; the assertion still discriminates (pre-fix painted 50px here) (render/test/arrow-proportion.test.mjs)"
  - "Plan's fixture comment 'X = 5715000, Y = 190500 EMU (450,15 px @96dpi)' is arithmetically off — those EMU are 600,20 px at /9525; the code contract (px = X/9525) is self-consistent and the fixture uses it"
  - "gh-mirror.sh lives in the main checkout (.agents/ is not in the worktree) — mirror calls run from $MAIN"
---

# Plan 07-02 Summary: Arrow-family adj semantics — OOXML stem/head reading + vendored-table oracle + family audit

The arrow-family builders read adj1/adj2 swapped against OOXML; fixed to adj1=stem/adj2=head, proven green against the vendored ECMA-376 preset table across a 5-member × 5-adj × 3-dim oracle matrix, with a paint-level proportion fixture proving the authored day4 p5 stem reaches the pixels.

## Accomplishments

- `arrow()` (rightArrow/leftArrow/upArrow/downArrow base) and `notchedRightArrow` now read **adj1 = stem thickness** (`hh = h×adj1/200000`) and **adj2 = head length** (`L = min(ss×adj2/100000, maxAdj2 clamp)`), per the vendored PPTX2HTML ECMA-376 guide table — the pre-07-02 builder had the two swapped, silent at the 50000/50000 default (why the census's 41 default-adj arrows never exposed it) and fatal at authored values (day4 p5 upArrow adj1=17262 rendered a 6.7px stem + stubby head instead of the authored 1.2px stem + triangular head).
- New oracle fixture `extract/test/arrow-preset.test.mjs`: all five fixed members × 5 adj sets (default + the three census-authored values + an extreme) × 3 dims (square/wide/tall) match the vendored ECMA polyline within 0.011px — 75 matrix points green, in the bare node sweep (no chromium).
- Default-adj lock green: `M0,25 L50,25 L50,0 L100,50 L50,100 L50,75 L0,75 Z` — the 41 census-aligned arrows do not move. The rear-corner-slope caveat did not fire: the vendored rightArrow path uses the vertical rear edge (`x1`); its `dx2`/`x2` guides are dead formulas.
- Family audit (todo 13 full scope) completed: bentArrow DEFERRED (outcome C), curvedRightArrow + circularArrow formula-level verdicts below.
- Paint-level proportion fixture `render/test/arrow-proportion.test.mjs`: the authored day4 p5 upArrow (adj1=17262 at 100px width) captures through the production exporter with its stem band within 2px of the ECMA stem proportion `2×w×adj1/200000` = 17.26px (the vendored guide's per-side dx1 — see deviations) and the head band wider than the stem — the class the geometry-only tests missed. `extract/test/lib/deck.mjs` gains the `avLst` knob (existing decks byte-unchanged).

## Task commits

1. **Task 1: OOXML adj semantics in arrow() + notchedRightArrow** — `4c4680d` fix(07-02): arrow family reads adj1=stem/adj2=head per OOXML (todo 13, presets.js)
2. **Task 2: vendored-table oracle fixture + family audit** — `eed37d0` test(07-02): vendored-table oracle fixture + notchedRightArrow notch per ECMA x1 guide (todo 13)
3. **Task 3: deck.mjs avLst knob + paint-level proportion fixture** — `cff121e` test(07-02): deck.mjs avLst knob + arrow proportion paint fixture (todo 13)

## Files created/modified

- `extract/src/geometry/presets.js` — `arrow()` corrected to OOXML stem/head reading with the maxAdj2 clamp; `notchedRightArrow` shares `arrow()` and takes the vendored `x1 = dy1×dx2/hd2` notch guide.
- `extract/test/arrow-preset.test.mjs` — new: the vendored-table oracle fixture (75-point matrix, default-adj lock, adjust-name metadata).
- `extract/test/lib/deck.mjs` — `avLst` entry knob + `avLstXml` helper (absent → `<a:avLst/>`, byte-identical legacy output).
- `render/test/arrow-proportion.test.mjs` — new: paint-level stem/head proportion gate through the production exporter (SKIPs without chromium).

## Family-audit verdicts (todo 13 full scope)

- **bentArrow — DEFERRED (outcome C).** Vendored guide (vendor/PPTX2HTML/src/geometry/presets.js @offset 13182): av = adj1 25000/adj2 25000/adj3 25000/adj4 43750; `th */ ss a1 100000` (thickness from adj1), `aw2 */ ss a2 100000`, arc-cornered path (`A bd bd cd2 cd4` …). Our builder emits a 9-point square-cornered polygon reading adj1=head-length/adj2=thickness — probe (plan's exact adj list × dims) shows 9 vs 15 oracle points at every matrix cell and arc-derived coordinates ours cannot produce; no adj swap closes a structural gap. Zero authored bentArrow instances in the census → DEFERRED, guide dump cited.
- **curvedRightArrow — DEFERRED (formula-level verdict).** Vendored (offset 33564): av = adj1 25000/adj2 50000/adj3 25000 — `th */ ss a1 100000` band thickness, `aw */ ss a2 100000` arm width, `ah */ ss a3 100000` head length, three subpaths (fill/darkenLess/stroke) over true arcs. Ours: two adj values (adj1→head length, adj2→band thickness), single arc-approximated path, no adj3. Not a stem/head pair — the todo-13 swap class does not mechanically apply; formula-level divergence recorded, oracle comparison meaningless (arc-approximated). No authored instances in census.
- **circularArrow — DEFERRED (formula-level verdict).** Vendored (offset 22425): av = adj1 12500/adj2 1142319/adj3 20457681/adj4 10800000/adj5 12500 — `th */ ss a1 100000` + `thh */ ss a5 100000` dual thicknesses, adj2..adj4 angles in 60000ths-of-degree. Ours defaults adj1=125000 (vs ECMA 12500 — order-of-magnitude divergence) and composes thickness as `min(((adj1+adj5)/2)×ss/2, ss/4)` rather than the vendored dual-radius construction. Angles/radii, not stem/head — swap class N/A; divergence recorded. No authored instances in census.

## Decisions & deviations

- Followed the plan's Task-1 oracle-arbiter clause for `notchedRightArrow`: the vendored notch point `x1 = dy1×dx2/hd2` (stem half-height × head length ÷ half-height) replaced `ss×adj3/100000` — identical at OOXML defaults (both ss/4, default-adj behavior unchanged) but diverging at every authored-adj matrix row (e.g. day4 p5's adj1=17262 → 8.63px vendored notch vs 25px old). adj3 remains in the signature, accepted but unused (the vendored av carries only adj1/adj2).
- The proportion fixture asserts the stem band within 2px of **17.26px** (`2×w×adj1/200000`), not the plan's 8.63px: the vendored upArrow guide builds `dx1 = w×a1/200000` per side (`x1 = hc−dx1, x2 = hc+dx1`), so the painted stem is `2×dx1` — the same half-width/full-width factor-of-2 the plan's census prose ("1.2px stem") carries. The oracle matrix (green, Task 2) is the arbiter; the corrected assertion still discriminates the swap class (pre-fix painted a 50px stem at this fixture).
- Fixture reality adaptations (all in `extract/test/arrow-preset.test.mjs`): pts() accepts space-or-comma separators (vendored `segsToSvg` emits spaces); point comparison aligns cyclic rotations in both windings (our leftArrow mirrors rightArrow → reversed winding; vendored guides start at their own canonical vertex — the polygons are identical, the traversal is not); `presetGeometry(...)` returns `{ paths, textRect, cxn }` so the fixture reads `.paths[0].segs`.
- The plan's node-slice probe searched `name + ':'`; the vendored presets.js is JSON with quoted keys — probe used `"name":` instead.
- gh-mirror.sh runs from `$MAIN` (the worktree has no `.agents/`); mirror reported `[07-02] T1 ✓`.
- Pre-existing uncommitted vendor/dom-to-pptx changes (mode bits + workspaces field) in the worktree predate this plan and were left untouched.

## Verify-gate output

- Task 1: `ARROW-FIXED` (193/193 bare-sweep pass)
- Task 2: `ORACLE-AUDIT-GREEN` (7 fixture tests; 200/200 bare sweep)
- Task 3: `PROPORTION-GREEN` (proportion fixture 1/1 pass under nix chromium; SKIPs on bare run; 200/200 bare sweep; scripts/test 14/14)

## Verification checklist

- [x] All three task verify commands pass from the worktree root (T1-OK / T2-OK / T3-OK)
- [x] `node --test extract/test/*.test.mjs` fully green (200 pass / 0 fail) — the oracle runs in the bare sweep; `node --test scripts/test/*.test.mjs` green (14/14)
- [x] The proportion fixture is green under `nix shell nixpkgs#chromium` + `STEVEDORE_CHROMIUM_PATH` and SKIPS (not fails) on a bare run (skipped 1)
- [x] The default-adj lock is green: `M0,25 L50,25 L50,0 L100,50 L50,100 L50,75 L0,75 Z` — the rear-corner-slope caveat did not fire (vendored rightArrow path uses the vertical rear edge; `dx2`/`x2` are dead guides); census-aligned arrows do not move
- [x] 07-02-SUMMARY.md (main checkout) carries the family-audit verdicts (bentArrow outcome C + both curved members)
- [x] No default-adj fixture output changed anywhere — `git diff` on extract/test/lib/deck.mjs shows only the avLst knob (header comment, `avLstXml` helper, one template line); existing test expectations untouched

## Next phase readiness

FR-02/todo-13 closed for the authored census instances (day4 p5/p6, day1 p6) with an oracle-green regression net. Remaining arrow-family residuals (bentArrow structure, curved-member formulas, circularArrow default-adj1 divergence) are recorded above as DEFERRED verdicts — none have authored census instances; revisit only if a future deck exercises them.