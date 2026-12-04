---
status: complete
duration: 40min
key-files:
  created:
    - render/test/paint-geometry.test.mjs
  modified:
    - extract/src/geometry/geometry.js
    - extract/src/geometry/presets.js
    - extract/test/geometry.test.mjs
requirements-completed:
  - SC3 (custGeom path-space normalization — declared path w/h scales into the px extent; the master-logo shapes fill their boxes, empty w/h stays raw)
  - SC4 (round-corner-family avLst adj — the badge's authored values emit the 4-arc stadium at r = ss/2; the roundRect half)
key-decisions:
  - "$REFERENCE_DECK was unset in this run's environment: task 1's unpack skipped cleanly (verify printed REFERENCE-DECK-SKIPPED) and both code fixes landed against the plan's expected-branch fixtures (badge = round2SameRect with adj1=50000/adj2=100000; bracket = empty path w/h; logo = path units ≪ extent) per the plan's unset-path instruction — the authored values are NOT guessed anywhere in this record; the unpack is pending for 06-06/review."
  - "Byte-stability held by construction, not by rebasing numbers: when a subpath's declared w/h equals the shape extent in EMU, (v/pw)·size.w reproduces px(v) exactly — the pre-existing custGeom fixtures (w=\"952500\" h=\"476250\" at 100×50, the bezier/arcTo and gdLst cases) run untouched and green, proving extent-space paths are byte-identical."
  - "The mirror ran from the main repo root (the worktree carries no .agents/ or .planning/ — the script resolves root from the cwd's git toplevel): all three progress flips landed on issue #135 (github.mirror true in .planning/config.json)."
deviations:
  - "Bracket fixture (Task 2): the plan's fixture input carried a stray <a:close/> while asserting the real deck's OPEN bracket path 'M0,0 L18,0 L18,300 L1,300' (no Z — the p05 evidence line 1767 path, stroked-only); custPath emits Z for a:close, so the plan's assertion as written could never pass. Dropped the <a:close/> from the fixture input in extract/test/geometry.test.mjs (noted in a comment at the test) — the asserted path, the acceptance criterion, and the raw-coordinate class coverage all stand unchanged. No other deviations: geometry.js, presets.js, and the paint gates match the plan's contracts exactly."
---

# Plan 06-04 Summary: Geometry-path classes — custGeom path-space normalization (the master logo) + round-corner-family avLst adj (the badge stadium)

Both geometry classes from the phase-05 manual gate are closed at emission: the master-logo custGeom shapes' paths normalize from their declared `a:path@w/@h` space into the shape's px extent (empty w/h stays raw — the bracket class byte-stable), and `round2SameRect` reads its spec adjustment names so the badge's authored values emit the reference's 4-arc stadium — each locked by a chromium paint gate on the 06-01 harness.

## Accomplishments

- **custGeom path-space normalization (SC3):** `custPath` computes per-subpath `mapX`/`mapY` from `a:path@w/@h` — `n((v/pw)·size.w)`, empty/zero w/h = the shape's own space (raw EMU→px) — and threads them through every coordinate read: moveTo/lnTo points, cubic/quad bezier point maps, and the arcTo radii (endpoint math unchanged). The master-logo wedge class (path units 3600×1300 against a 36×13 px extent) collapsed to ~0.4px specks before (`M0.38,0.14 L0,0.01…`); it now emits `M0,0 L36,13 L0,13 Z`. Pre-fix evidence confirmed read-only at `deck-vs-pdf/p04/conversion.html:2533` / `p05/conversion.html:2533` (badge) and `p05/conversion.html:1767` (bracket `M0,0 L18,0 L18,300 L1,300`, viewBox `0 0 1 300`).
- **Round-corner-family avLst adj (SC4, roundRect half):** `round2SameRect` reads `adj1` (radius) + `adj2` (corner set: 0/absent = the top pair, 50000 = the bottom pair, 100000 = all four corners — the expected-branch mapping; the task-1 unpack was skipped, see below). The badge's authored form (adj1=50000, adj2=100000 on the 71×286 box) now emits the 4-arc stadium `M35.5,0 H35.5 A35.5,35.5 0 0 1 71,35.5 V250.5 A35.5,35.5 0 0 1 35.5,286 H35.5 A35.5,35.5 0 0 1 0,250.5 V35.5 A35.5,35.5 0 0 1 35.5,0 Z` (r = 35.5 = ss/2) — the committed pre-fix evidence shows the 2-corner default-radius path `M11.83,0 H59.17 A11.83,11.83 0 0 1 71,11.83 V286 H0 V11.83 A11.83,11.83 0 0 1 11.83,0 Z` that the `adj`-named builder produced on the same box. The default (no avLst) stays the 2-top-corner same-side shape, radius now named adj1; the shared `roundRectPath` 4-arc machinery is reused for the stadium (the roundRect control group was already correct).
- **Paint gates (the class guards):** `render/test/paint-geometry.test.mjs` — 2 gates, green under `nix shell nixpkgs#chromium` (2 pass / 0 fail / 0 skipped, ~1.1s each — actually executed). Measured: **wedge** diffFraction over (200,200) 36×13 = **0.5363** (gate ≥ 0.5; ~0 pre-fix — the collapsed speck; the half-box triangle plus antialiasing); **badge** mid-band (100,200) 71×80 = **1.0000** (gate ≥ 0.9), bottom-left corner square (100,380) 6×6 = **0.0000** and bottom-right (165,380) 6×6 = **0.0000** (gate ≤ 0.05 — the 2-corner pre-fix path kept them filled; the discriminating check). The logo outcome is a PAINT check (diffFraction over the wedge region), never a jpeg grep — the phase-05 SC1 residual closes at the class level.
- **Suites:** full extract suite **187 pass / 0 fail / 0 skipped** (17 geometry tests — the pre-existing custGeom, bezier/arcTo, gdLst, and roundRect assertions untouched and green); full render suite under nix **25 pass / 0 fail / 0 skipped**. Task 3's optional real-deck smoke printed REFERENCE-DECK-SKIPPED ($REFERENCE_DECK unset).
- **Task 1 unpack (the evidence pin): PENDING for 06-06/review.** `$REFERENCE_DECK` was unset in this run's environment — the verify's skip path fired (`REFERENCE-DECK-SKIPPED (record pending for 06-06/review)`), so the authored badge `prstGeom@prst`/`avLst`, the bracket's `a:path` w/h, and the logo's path-space values were **not observed and are not guessed here**. Both fixes landed against the plan's expected-branch fixtures exactly as the plan's unset-path instruction directs. Confirmation point: 06-06's manual gate (SC3 logo region x1140–1235 y645–705; SC4 badge stadium region) plus the unpack there or in review — if the unpack contradicts the expected branch (different authored names, prst, or an avLst form `adjustments()` does not parse), the plan's own contingency applies: quote the unpack, adapt the parameter names / corner-set table / fixtures to the authored form, keep the outcome fixed (the 4-arc stadium at the authored radius, the raw bracket).

## Task commits

1. **Unpack the authored geometry XML (badge/bracket/logo) — the evidence pin** — no commit (findings only; $REFERENCE_DECK unset → REFERENCE-DECK-SKIPPED, pending for 06-06/review)
2. **custGeom path-space normalization — the master-logo wedge fills its box** — `4952288` fix(06-04): custGeom path-space normalization — the master-logo wedge fills its box (SC3)
3. **Round-corner-family spec adjustment names — the badge renders the authored stadium** — `8ffea2f` fix(06-04): round-corner-family spec adjustment names — the badge renders the authored stadium (SC4)

## Files created/modified

- `extract/src/geometry/geometry.js` — `custCoord(node, attr, state, map)` now maps the parsed value through the per-subpath normalizer (formula references still substitute 0 + flag approximated); `custPath` reads `pw`/`ph` from each `a:path@w/@h` and builds `mapX`/`mapY` (declared space scales into the px extent; empty/zero stays raw EMU→px), threaded into the moveTo/lnTo points, the bezier point maps, and the arcTo radii (`mapX(el.num('wR', 0))` / `mapY(el.num('hR', 0))`).
- `extract/src/geometry/presets.js` — `round2SameRect: ({ w, h, adj1 = 16667, adj2 = 0 })`: adj2 ≥ 100000 → the shared 4-arc `roundRectPath` (the stadium); adj2 ≥ 50000 → the bottom-pair path (top corners square); default → the 2-top-corner path (shape unchanged from the old `adj` builder, radius now the spec name adj1); r clamped to ss/2.
- `extract/test/geometry.test.mjs` — four new fixtures: the logo-class scaled wedge (`M0,0 L36,13 L0,13 Z` at 36×13 from a 3600×1300 path space), the raw bracket class (`M0,0 L18,0 L18,300 L1,300` from empty path w/h), the badge stadium (4 arcs, `A35.5,35.5`, opens `M35.5,0`), and the default 2-corner form.
- `render/test/paint-geometry.test.mjs` (new) — the two paint gates: the custGeom wedge fills its box (diffFraction ≥ 0.5, was ~0), and the badge's authored stadium rounds all four corners (mid-band ≥ 0.9, bottom corner squares ≤ 0.05 — filled pre-fix).

## Decisions & deviations

Decisions: with `$REFERENCE_DECK` unset, the plan's unset-path branch was followed verbatim — code fixes against the expected-branch fixtures, unpack recorded pending (not guessed), per the plan's own instruction. The pre-fix evidence anchors were read read-only from the gitignored comparison home and match the plan's standing facts exactly (badge 2-corner path at both p04/p05 line 2533, bracket raw path at p05 line 1767). The mirror progress calls ran from the main repo root (the worktree has no `.agents/`); all three tasklist flips landed on issue #135. Task 1 committed nothing by design (findings only); its REFERENCE-DECK-SKIPPED record is this section above.

Deviations: one — the Task 2 bracket fixture's input carried a stray `<a:close/>` while the plan asserted the real deck's open no-Z path (an internal contradiction in the plan itself; `custPath` has always emitted `Z` for `a:close`). The minimal unblocking deviation dropped the `<a:close/>` from the fixture input (with a comment at the test noting it); the asserted path, the acceptance criterion's exact string, and the class coverage are unchanged. Everything else — `geometry.js`, `presets.js`, both fixture sets, the paint gates — matches the plan's contracts exactly.

## Next phase readiness

- 06-05 (p:style theme-reference fills) is untouched by this plan and can proceed on top of these commits; the paint-gate harness pattern (converter fixture → chromium capture → diffFraction assert) now covers shapes (06-02), text placement (06-03), and geometry paths (06-04).
- 06-06's manual gate carries this plan's real-deck confirmation: the SC3 logo region (x1140–1235 y645–705) and the SC4 badge stadium region should now paint, and the pending task-1 unpack (authored badge avLst, bracket path w/h, logo path-space values) lands there or in review — with the plan's contingency (quote the unpack, adapt the mapping, keep the stadium/raw-bracket outcomes) if the authored form differs from the expected branch.
