---
status: complete
duration: 25min
key-files:
  created:
    - render/test/hidden-slides.test.mjs
  modified:
    - render/export-slides.mjs
    - render/SKILL.md
requirements-completed:
  - FR-03
  - todo-12
key-decisions:
  - "Default capture selector is .pp-slide:not([hidden]) on converter-shaped decks only; the section (Marp) branch is untouched — Marp hides inactive slides via CSS opacity, so [hidden] never matches there."
  - "--selector remains the sole escape hatch: an explicit selector does no filtering and prints no skip notice."
deviations:
  - "Task 2 fixture import paths adjusted one level up from the plan's literal text ('../../../extract/...' → '../../extract/...', ROOT '../../..' → '../..'): the plan's paths were copied from render/test/lib/paint-gate.mjs (one directory deeper); at render/test/hidden-slides.test.mjs the literal paths resolved outside the repo (ERR_MODULE_NOT_FOUND). Only the three path strings differed; all test logic, assertions, and content are verbatim."
---

# Plan 07-01 Summary: Hidden-slide capture — default `.pp-slide:not([hidden])` + stderr skip notice + regression fixture

`render/export-slides.mjs` now excludes hidden `.pp-slide` slides by default (exit 0 on hidden-slide decks, NN.png numbering pairs with the PDF witness), names the skipped slides on one stderr line, and a chromium-gated converter-output fixture locks the contract — no more hand-passing `--selector '.pp-slide:not([hidden])'` on every deck-gate run.

## Accomplishments

- Default capture on converter-shaped decks resolves to `.pp-slide:not([hidden])`; a hidden (`display:none`) slide no longer triggers playwright's 30 s visibility timeout (previously: exit 1, partial output). The `section` (Marp) branch and `parseArgs` are unchanged; everything downstream (locator loop, scale knob, `--pdf` bundling, stdout line) operates on whatever the locator returns, byte-identical.
- One stderr notice on the default path only — `export-slides: skipping N hidden slide(s): <numbers>` — preferring the emitted `data-slide-index`, falling back to the element's 1-based position for hand-authored decks. An explicit `--selector` filters nothing and prints nothing. No new flag added (per todo's settled scope).
- New regression fixture `render/test/hidden-slides.test.mjs`: converter-output deck (buildDeck `show="0"` → `data-hidden="true"` + `hidden`) captured through the production exporter; asserts exit 0, PNG count = slides − hidden, NN.png numbering, `exported 2 slides` stdout, the stderr skip notice, the escape hatch (no notice), and the hidden-free no-op path. Skips cleanly (3 SKIPPED, never failures) without `STEVEDORE_CHROMIUM_PATH`.

## Task commits

1. **Task 1: Default capture excludes hidden slides + stderr skip notice** — `0a023c5` fix(07-01): default capture excludes hidden slides + stderr skip notice (export-slides.mjs, todo 12)
2. **Task 2: The hidden-slide regression fixture** — `25966f0` test(07-01): hidden-slide capture regression fixture (exit 0, count, stderr notice, escape hatch)
3. **Task 3: render/SKILL.md — document the hidden-slide default** — `839bfbb` docs(07-01): render/SKILL.md — hidden-slide capture default + escape hatch

## Files created/modified

- `render/export-slides.mjs` — header usage block updated; selector resolution: `isPptxDeck` detection + `.pp-slide:not([hidden])` default + stderr skip notice gated on `isPptxDeck && !args.selector`.
- `render/test/hidden-slides.test.mjs` (new) — three chromium-gated tests: default-capture contract (exit 0 / count / stderr notice), escape hatch, hidden-free no-op. Fixture honesty asserted before capture (`data-hidden="true"` in converter html).
- `render/SKILL.md` — step 3 documents the hidden-slide default, witness pairing, stderr notice, `--selector` override; DESIGN_NOTES bullet carries the `(07-01, todo 12)` provenance marker.

## Decisions & deviations

- Decisions: none beyond the plan — implemented as written.
- Deviation (Task 2, path depth only): the plan's fixture text carried `render/test/lib/`-level relative imports (`../../../extract/src/index.js`, `new URL('../../..', …)`); at `render/test/hidden-slides.test.mjs` those resolve one directory above the repo root (ERR_MODULE_NOT_FOUND on first run). Adjusted the three path strings one level up (`../../extract/...`, `new URL('../..', …)`). No test logic, assertion, or content changed; verify gate passed unchanged.
- Observation (not work): `scripts/setup-roundtrip.sh` left pre-existing unstaged vendor changes (`vendor/dom-to-pptx/bin/*.js` mode bits, `package.json` workspaces block) — excluded from task commits per the plan's standing fact (05-01/06-xx precedent).
- GitHub mirror: progress pushed for T1/T2/T3 (issue #146).

## Next phase readiness

- The default capture path now handles hidden-slide decks unattended: every later plan's measurement and the ship gate can capture converter decks without hand-passing `--selector`. Existing render suites stay green under the nix shell (`export-ink` + `paint-gate`: 2 pass / 0 fail), so no capture-recipe regression on hidden-free decks. Extract/scripts suites green (0 fail) — untouched trees.
- Verify gate lines: Task 1 `SELECTOR-ON`; Task 2 `HIDDEN-GREEN` (3/3 pass under `nix shell nixpkgs#chromium`; bare run shows `skipped 3`); Task 3 `SKILL-DOC`; overall checklist all boxes checked.
- Pre-fix failure mode the fixture catches: the plain `.pp-slide` loop screenshotted the hidden slide's `display:none` box → playwright visibility timeout → exit 1 after ~30 s with partial output (the four scrambled-formatting decks' failure class).