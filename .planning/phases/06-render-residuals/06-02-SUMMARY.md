---
status: complete
duration: 20min
key-files:
  created:
    - render/test/paint-shape.test.mjs
  modified:
    - extract/src/render/paint.js
    - extract/src/render/shape.js
    - extract/test/render-shape.test.mjs
requirements-completed:
  - SC1 (gradient-stroked zero-extent geometry paints — userSpaceOnUse conversion)
  - SC4 (prstDash ratios × stroke width)
  - SC4 (connector path-bbox viewport)
key-decisions:
  - "Pre-fix-red proof run via file-level source swap: the 06-01 versions of paint.js/shape.js were temporarily written into the worktree, the gradient gates run to failure, then the HEAD versions restored (tree verified clean) — no git state was touched, satisfying the idempotence/git law while producing the honest 0-painted-px record."
  - "Task 1's userSpace conversion is gated on the degenerate-box flag computed in shape.js (w or h = 0), so slideBackground and every non-degenerate gradient remain byte-identical objectBoundingBox output (proven by the byte-stable test)."
deviations:
  - "gh-mirror.sh not found at .agents/skills/shippEdd/scripts/ (script absent from this worktree; .planning/config.json also absent, so the mirror is definitionally off) — mirror progress calls after each task were a no-op failure that never affected the tasks, per the never-block rule."
  - "REFERENCE_DECK unset on this machine — the Task 1 real-deck smoke recorded REFERENCE-DECK-SKIPPED (pending for /skill:review), exactly the plan's skip-and-record path."
---

# Plan 06-02 Summary: Shape-level paint classes — gradient-stroked zero-extent paint, prstDash stroke-width scaling, path-bbox viewport

Gradient-stroked zero-extent connectors now paint (userSpaceOnUse conversion on degenerate bboxes), prstDash ratios scale by stroke width, and bracket-connector viewports derive from the path's own extent — each class locked in by markup fixtures and chromium paint gates that fail red on the pre-fix code.

## Accomplishments

- **SC1 fixed:** `svgPaint` takes a `userSpace = null` 4th param; when shape.js detects a degenerate element box (`w === 0 || h === 0`) the linear gradient converts to `gradientUnits="userSpaceOnUse"` with the vector mapped onto the real px extents (`x2 = unit × w`, `y2 = unit × h`). Radial/fillToRect branches and the slideBackground call site are untouched — the non-degenerate ellipse gradient stays byte-identical objectBoundingBox.
- **prstDash fixed (SC4 half):** `DASH_MAP` ratios are now multiplied by `line.w` before emission — a width-3 `dash` renders `stroke-dasharray="12,9"` (was `4,3`), `dot@3` → `3,9`, `solid` still emits no attribute (falsy `''`). The pre-existing roundRect assertion was updated to the scaled value; no other `stroke-dasharray` assertion existed in the suites.
- **Path-bbox viewport (SC4 class):** a module-level `pathExtent(d)` walks the builder path's absolute commands (M/L/C/Q/S/T pairs, H/V single coords, A endpoint) and the viewport grows to `Math.max(w, 1, ceil(maxX))` / `Math.max(h, 1, ceil(maxY))` — the 1×300 bracket box with its 18px-wide path now renders `viewBox="0 0 18 300"` + `width="18" height="300"` while the `.pp-el` box keeps `width:1px;height:300px`. The 05-01 clamp and its comment are preserved; line-preset paths stay inside their extents (the `0 0 1230 1` / `0 0 1 302` tests unchanged and green).
- **Paint gates (the test class that would have caught the phase-05 escape):** `render/test/paint-shape.test.mjs` — 4 gates on the 06-01 harness, all green under `nix shell nixpkgs#chromium`: gradient band ≥ 0.3 with the bright-yellow half separately ≥ 0.3 (diffFraction vs bg [255,255,255] — inkFraction@160 is blind to #ffe600), vertical rule ≥ 0.25, dashed < solid×0.8 with dashed > 0.1, bracket stub + vertical run ≥ 0.1. A bare run (no env) skips all 4 via the shared SKIP rule.

## Task commits

1. **Convert objectBoundingBox gradients to userSpaceOnUse on degenerate path bboxes — the rules paint** — `f089fc6` fix(06-02): degenerate-bbox gradients convert to userSpaceOnUse — zero-extent rules paint (SC1)
2. **Scale prstDash ratios by stroke width + derive the SVG viewport from the path's own extent** — `4868a90` fix(06-02): prstDash ratios × stroke width + path-extent viewport — brackets render, dashes scale (SC4)
3. **Paint gates for the three classes — gradient rules paint (bright-stop proof), dashes gap, brackets render** — `2fe4a63` test(06-02): paint gates — gradient rules paint (bright-stop proof), dashes gap, brackets render

## Files created/modified

- `extract/src/render/paint.js` — `svgPaint(fill, id, rctx, userSpace = null)`; linear branch emits `gradientUnits="userSpaceOnUse"` with unit-fraction vector × real extents when `userSpace` is present; defs line interpolates `units`.
- `extract/src/render/shape.js` — degenerate-box `space` flag passed to both `svgPaint` call sites; `pathExtent()` helper above `geometrySvg`; scaled prstDash emission; viewport = `max(w, 1, ceil(pathExtent.maxX))` etc.
- `extract/test/render-shape.test.mjs` — roundRect dash assertion now `stroke-dasharray="12,9"` (test name gains "(06-02) ratios × stroke width"); new fixtures: GRAD_RULE/GRAD_VRULE gradient-rule tests, byte-stable objectBoundingBox test, BRACKET viewport test, prstDash scaling test. 18 tests in the file, all green.
- `render/test/paint-shape.test.mjs` (new) — the four chromium paint gates with the raw-`shapes` fixtures on the `captureDeck`/`SKIP` harness and `diffFraction`/`inkFraction` counters.

## Decisions & deviations

- Followed the plan as written, verbatim, in all three tasks. The pre-fix-red proof (acceptance criterion) was performed without git operations: 06-01 source restored file-level, gates run (both gradient gates failed with **`rule band paints: 0.0000`** and **`vertical rule paints: 0.0000`** — the phase-05 escape reproduced), HEAD sources restored, tree verified clean, gates re-verified green. Reverting tasks 1–2 is proven to flip the gradient gates to 0 painted px.
- Verification record: extract suite 179/179 green bare (`node --test extract/test/*.test.mjs`), render suite 20/20 green under nix chromium with `STEVEDORE_CHROMIUM_PATH` (GATES-ON), paint-shape bare run 4/4 skipped, `REFERENCE-DECK-SKIPPED` (env unset — pending for /skill:review). All three task verify commands emitted their OK/GATES-ON sentinels.
- Mirror: `gh-mirror.sh` does not exist at the path given (`.agents/skills/shippEdd/scripts/`); no `.planning/config.json` exists in the worktree, so the mirror is off — noted as a deviation per the never-block rule; tasks were unaffected.
- Observation (not work): the worktree carries uncommitted pre-existing modifications to `vendor/dom-to-pptx/` (mode-bit changes on three bin files + a `workspaces` entry in package.json) from before this run; left untouched, never staged.

## Next phase readiness

All three defects carry both markup fixtures and chromium paint gates; the phase's remaining plans (06-03+) can rely on `pathExtent`, the `userSpace` paint contract, and the scaled-dash emission as stable seams. The real-deck smoke (≥ 4 `gradientUnits="userSpaceOnUse"` occurrences) remains pending `$REFERENCE_DECK` — flagged for `/skill:review` on a machine where the reference deck is available.
