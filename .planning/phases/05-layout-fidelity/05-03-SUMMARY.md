---
status: complete
duration: 15min
key-files:
  created:
    - extract/test/groups.test.mjs
  modified:
    - extract/src/pptx/slide.js
    - extract/src/render/slide.js
    - extract/src/geometry/presets.js
    - extract/test/geometry.test.mjs
requirements-completed:
  - "Phase-05 requirement (roadmap SC4): the four Q4 group defects closed at the walker seam — (1) px-rounding-before-scaling eliminated (EMU-float step lists, one rounding at emission: a 1905×1905 EMU chExt now scales its children 1000× instead of collapsing them 0×0), (2) group flipH/flipV mirror children about the child-space box center, (3) the rotated .pp-group wrapper pivots on the group's mapped rect, not the children's bbox, (4) zero-extent children already fixed by 05-01 and re-verified green"
  - "CONTEXT decision 10's deck-census tier: bentConnector3 implemented as a general reusable PRESETS builder (adj1 per-100000, default 50000) + exact-path fixture (M0,0 L12,0 L12,302 L24,302 on the deck's slide-6 elbow box, zero approx diagnostics); real-deck census itself PENDING — $REFERENCE_DECK unset this run, per the plan's standing facts"
key-decisions:
  - "Group math moved wholly into EMU floats: groupTransform returns an EMU-domain step {kx, ky, dx, dy, rot, flipH, flipV, mirX, mirY, rect}; applySteps composes steps innermost-first with mirror planes (flip mirrors about the child-space box center BEFORE the affine); px rounding happens exactly once, in withTf at emission — composeTf deleted, dispatch signatures unchanged (tf is now null or a step list)"
  - "groupElements stamps groupId/groupRot/groupRect innermost-wins and maps the group's own off/ext rect through the OUTER steps only; renderElements' rotated branch reads el.groupRect with the children-bbox fallback for pre-groupRect elements (none today), child offsetting mechanism byte-identical"
  - "bentConnector3 landed per decision 10 as a census-bounded general builder next to `line` (H→V→H elbow, adj1 splitting the horizontal runs); bentConnector4+ and the other ~90 presets stay box-fallback + diagnostic until a deck needs them"
deviations:
  - "geometry.test.mjs render seam: the plan's parenthetical said the suite already renders via convert/buildDeck — it did not (imports were parseXml/PRESETS/shapePath/Diagnostics only); added the two imports (`convert` from ../src/index.js, `buildDeck` from ./lib/deck.mjs) plus the suite-standard one-line helper `const render = (spec) => convert(buildDeck(spec));` so the plan's verbatim fixture runs — the fixture body itself is byte-identical to the plan"
  - "Census pending: $REFERENCE_DECK unset (verified at run time) — the task-3 census command took its documented skip path; reported pending for plan 05-06/review per the plan's standing facts; bentConnector3 + fixture still landed (the known instance). The reviewer should run: node extract/pptx-to-html.js \"$REFERENCE_DECK\" -o /tmp/05-03-census.html 2>&1 | grep -oE 'geometry preset [A-Za-z0-9]+ approximated' | sort | uniq -c | sort -rn — every preset it lists needs a builder + fixture (or an accepted-drift record), none may stay a silent box fallback"
  - "gh-mirror.sh invoked from the main repo root, not the worktree: the worktree branch carries neither .agents/ nor .planning/ (same situation as 05-01/05-02); all three task flips succeeded ([05-03] T1 ✓ / T2 ✓ / T3 ✓ → issue #119)"
  - "Observation (no action): the worktree carried pre-existing unstaged changes in vendor/dom-to-pptx/ (mode bits on bin/cli-*.js, a workspaces block in package.json), present before this run began — left untouched and excluded from all three task commits"
---

# Plan 05-03 Summary: EMU-domain group math + connector preset geometry — the diagram box-geometry class

Group child-coordinate math now composes in EMU floats with a single px rounding at emission, group flips mirror their children, and the rotated-group wrapper pivots on the group's own rect — closing Q4 defects 1–3 — while bentConnector3 lands as a real preset, killing the slide-6 elbow's 24×302 px box-fallback drift.

## Accomplishments

- `extract/src/pptx/slide.js`: every shape/frame element now carries `geomEmu` (unrounded EMU floats via new `geomEmuOf`); `groupTransform` returns an EMU-domain step carrying `flipH`/`flipV`, child-space mirror planes `mirX`/`mirY`, and the group's own parent-space `rect`; `applySteps` (new, replacing `composeTf`) walks a step list innermost-first with mirrors; `withTf` re-derives the px geom with ONE rounding; `groupElements` builds `[t, ...outer]` step lists and stamps `groupRect` (the group's slide-space rect, mapped through the outer steps) innermost-wins. The `buildElement`/`shapeElement`/`frameElement`/`groupElements` dispatch signatures are unchanged — only what `tf` IS changed (null or a step list).
- `extract/src/render/slide.js`: `renderElements`' rotated-group branch sizes the `.pp-group` wrapper from `el.groupRect` (children-bbox fallback for elements predating groupRect — none today); the wrapper emission and the `{ x: x + bx, y: y + by }` child offsetting are unchanged, so the absolute paint position of every child is preserved while rotation pivots on the group's center per OOXML semantics. SmartArt groups gain `groupRect` through the same `groupElements` path.
- `extract/src/geometry/presets.js`: `bentConnector3` added next to `line` — the H→V→H elbow route with `adj1` (per-100000, default 50000) splitting the horizontal runs; per-shape flipH/flipV mirroring in render/shape.js handles the routed variants.
- 6 new committed fixtures pin the class end-to-end (walker → element geom → elementBox → HTML): the sub-pixel chExt (was 0×0, now 150,150 100×100), flipH (two children swap halves: 140/30 30×20 and 40/30 20×30), flipV (30/50), nested compose exactness (60,60 10×10 — media.test's math reproduced), and the rotated wrapper (group rect 100,100 200×80 at 45°, child offset to 20,20 painting at 120,120 as authored). The bentConnector3 fixture asserts the exact elbow path `M0,0 L12,0 L12,302 L24,302` on the deck's slide-6 elbow box (24×302 px) and ZERO `geometry preset bentConnector3 approximated` diagnostics.
- Full extract suite green: 167 tests, 0 fail — including media.test.mjs's pre-existing nested-group (exact px) and rotated-group tests, and 05-01's zero-extent connector fixtures (Q4 defect 4).

## Task commits

1. **EMU-domain affine with step lists — sub-pixel child spaces survive, group flips honored** — `bdfdc06` fix(05-03): EMU-domain group affine with step lists — sub-pixel child spaces survive, group flips honored (SC4)
2. **The rotated-group wrapper pivots on the group rect, not the children's bbox** — `0a4f624` fix(05-03): rotated-group wrapper pivots on the group rect (Q4 defect 3)
3. **bentConnector3 preset + the deck's missing-preset census (decision 10)** — `6d42492` feat(05-03): bentConnector3 preset + the deck's missing-preset census (decision 10)

## Files created/modified

- `extract/src/pptx/slide.js` — `geomEmuOf` added next to `geomOf`; `geomEmu` on shape and frame elements; `groupTransform` rewritten EMU-float with flips/mirror planes/rect; `composeTf` deleted, replaced by `applySteps` + single-rounding `withTf`; `groupElements` builds step lists and stamps `groupRect`; the file-top element-contract comment documents `geomEmu`/`groupRect`.
- `extract/src/render/slide.js` — `renderElements`' rotated-group branch: group-rect-first wrapper sizing (`el.groupRect ?? null` with the children-bbox fallback), child offsetting mechanism unchanged.
- `extract/src/geometry/presets.js` — `bentConnector3` builder in `PRESETS` (next to `line`), reading `adj1` per-100000 with default 50000.
- `extract/test/groups.test.mjs` — new: the phase's group-coordinate fixture suite (sub-pixel, flipH, flipV, nested compose, rotated wrapper — 5 tests).
- `extract/test/geometry.test.mjs` — bentConnector3 fixture appended + the `render` seam (convert/buildDeck imports and one-line helper) so the fixture runs end-to-end.

## Decisions & deviations

Implemented verbatim per the plan (identifiers, comments, fixture XML, commit subjects); all three verify commands printed their sentinels (`EMU-AFFINE-ON`, `WRAPPER-RECT-ON`, `PRESET-ON`) and the full suite is 167/0. Deviations, all procedural except the first:

- geometry.test.mjs lacked the `render`/`convert`/`buildDeck` seam the plan's fixture assumes — added the suite-standard imports + one-line helper (fixture body verbatim). See frontmatter.
- Census PENDING: `$REFERENCE_DECK` unset — bentConnector3 (the only known deck-exercised missing preset at plan time) landed anyway; the reviewer must run the census command (frontmatter) to enumerate any further presets, each of which then needs a builder + fixture or an accepted-drift record (decision 6).
- gh-mirror invocation relocated to the main repo root (worktree branch carries neither `.agents/` nor `.planning/`); all three task flips succeeded on issue #119.
- Pre-existing unstaged `vendor/dom-to-pptx/` residue observed and left strictly alone — see frontmatter.

## Next phase readiness

- The group/geometry seam is complete for 05-06's diff net: sub-pixel child spaces, group flips, and group-rect rotation are all deterministic px now, so slide-level image diffs re-verify the restored band around the chevrons (invisible connectors + the elbow + the Group-54 line).
- The element contract grew `geomEmu` (unrounded EMU floats) and `groupRect` (mapped group rect, px) — both consumed inside the walker/renderer pair; no other consumer reads them yet, and the frozen contract fields are untouched.
- The one unverified claim is the real-deck census (pending `$REFERENCE_DECK` at review time, alongside 05-01/05-02's real-deck smokes); the synthetic fixtures already pin the mechanics end-to-end, and nothing in the committed tree references the real deck by path or name.
