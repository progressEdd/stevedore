---
status: complete
duration: 15min
key-files:
  created:
    - render/test/lib/paint-gate.mjs
    - render/test/paint-gate.test.mjs
  modified:
    - scripts/test/lib/ink.mjs
    - .gitignore
requirements-completed:
  - 06-01-T1
  - 06-01-T2
key-decisions:
  - "Fixture HTML for phase-06 paint gates is always convert(buildDeck(spec)) output captured through the production exporter — never hand-inlined markup (CONTEXT decision 4; the phase-05 escape lesson)"
  - "Bright-paint gates count background diffs (per-channel |Δ| > 16, slide_diff.py tolerance semantics), not inkFraction's luma<160 — blind to bright fills like #ffe600 (luma ≈ 212)"
deviations:
  - ".gitignore: added `!render/test/lib/` (one line + comment) — the global `lib/` rule (line 22) ignored render/test/lib/paint-gate.mjs and blocked Task 2's commit. Minimum deviation following the exact precedent of the existing `!scripts/test/lib/` / `!extract/test/lib/` exceptions for test-fixture-builder source trees."
---

# Plan 06-01 Summary: The paint-gate harness — background-diff counters + converter-fixture capture

The phase-06 paint-gate groundwork landed: ink.mjs grew the background-diff counters inkFraction cannot be (bright fills, glyph rows), and a converter-fixture capture helper + proof gate now exercise buildDeck → convert → exporter → pngjs → counters end-to-end, green under the nix chromium shell.

## Accomplishments

- `diffFraction` + `rowSpan` added to `scripts/test/lib/ink.mjs` — per-channel `|Δ| > tol` (default 16, slide_diff.py's tolerance) against a bg color, so bright-paint gates (gradient stop #ffe600, luma ≈ 212, invisible to inkFraction@160) and glyph-row gates have their counters. `inkFraction`/`loadPng`/CLI byte-identical (git diff shows zero removed lines).
- `render/test/lib/paint-gate.mjs` — the shared harness: `captureDeck(spec)` builds the deck in-process, converts it, writes the converter's HTML to a tmpdir, spawns the production exporter (`render/export-slides.mjs`), and decodes the per-slide PNGs; `SKIP` mirrors export-ink's 02-FX4 rule (skipped without STEVEDORE_CHROMIUM_PATH).
- `render/test/paint-gate.test.mjs` — the committed proof gate: one converter-built deck with a filled FF6600 box and a plain text box, asserting fixture honesty (converter `.pp-slide`/`.pp-el` markup in the captured html), 1280×720 capture, fill fraction ≥ 0.9, control region ≤ 0.01, and glyph rows within the box band. Passes under `nix shell nixpkgs#chromium`; SKIPS on a bare run.

## Task commits

1. **Task 1: background-diff counter + row-span scanner in ink.mjs** — `c85b815` feat(06-01): diffFraction + rowSpan background-diff counters in the ink lib (paint-gate groundwork)
2. **Task 2: converter-fixture capture helper + harness proof gate** — `62e759d` feat(06-01): converter-fixture paint-gate harness + proof gate (render/test)

## Files created/modified

- `scripts/test/lib/ink.mjs` — added `diffFraction(png, rect, bg, tol)` and `rowSpan(png, rect, bg, tol)` (background-diff counters); module doc line appended; existing exports byte-identical
- `render/test/lib/paint-gate.mjs` — new: `captureDeck(spec)` + `SKIP`, the shared capture harness every phase-06 paint gate imports
- `render/test/paint-gate.test.mjs` — new: the proof gate exercising the whole pipeline end-to-end
- `.gitignore` — `!render/test/lib/` exception (deviation, see below)

## Decisions & deviations

Deviation (one): `.gitignore`'s global `lib/` rule (line 22) matched `render/test/lib/paint-gate.mjs`, so `git add` refused Task 2's file. Added the `!render/test/lib/` exception with a comment matching the existing `!scripts/test/lib/` (01-02) / `!extract/test/lib/` (03-01) precedent for test-fixture-builder source trees — the minimal change that unblocked the plan's commit, included in Task 2's atomic commit. Everything else followed the plan verbatim: exact code, exact commit messages, exact verify commands.

Setup notes: ran `scripts/setup-roundtrip.sh` once in the fresh worktree (playwright + pngjs under vendor/PPTX2HTML — SETUP-OK); its expected pre-existing unstaged `vendor/dom-to-pptx/` changes were left untouched and excluded from both commits. The gh-mirror progress flips ran from the main checkout (the worktree has no `.agents/` — it is not tracked) and succeeded for both tasks (issue #132, T1 + T2 ✓).

## Next phase readiness

The paint gate is in place BEFORE the fixes: phase-06 fix tasks (06-02…) can now ship paint-gate tests via `captureDeck` + `diffFraction`/`rowSpan` — the test class that would have caught the phase-05 markup-asserts-pass-while-pixels-fail escape. No engine code was touched (both commits touch only test lib/test/gitignore); `node --test extract/test/*.test.mjs` (174 pass) and `node --test scripts/test/*.test.mjs` (14 pass) are fully green, and a bare render-suite run shows the paint tests SKIPPED (skip rule holds for the 06-06 ship runbook's skip-count check).
