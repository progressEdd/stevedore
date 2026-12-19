---
status: complete
duration: ~55min
key-files:
  created:
    - render/test/offslide-export.test.mjs
  modified:
    - vendor/dom-to-pptx/src/index.js
    - vendor/dom-to-pptx/src/node-exporter.js
    - vendor/dom-to-pptx/VENDORED.md
requirements-completed:
  - "FR-04 (todo 14) — mechanism complete: clip chokepoint + per-slide warning + FR-04 fixture green; canonical pptx verified 330 pairs / 0 off-slide. Slide-9 diff target (≤8.5%, y691–719 band gone) NOT met — documented investigation below: the clip is slide-bounds-scoped (FR-04's contract) while the stray ink lives between the panel bottom (y691) and the slide bottom (y720); panel-level clipping is out of this plan's scope."
key-decisions:
  - "Vendor-direct patch of the fork per the CONTEXT decision; fork sync deferred and recorded in VENDORED.md (Task 3)."
  - "Console listener matches puppeteer 23's normalized 'warn' type in addition to CDP's 'warning' — without it the page-side warnings never reached stderr (deviation 1)."
  - "Slide-9 measurement isolated with a temporary no-clip build: the 12.41→10.76 improvement is phase 03–06 converter drift, not the clip; the clip's only canonical-deck movement is slide 17 (documented regression)."
deviations:
  - "Console listener accepts 'warn' as well as 'warning'/'error' (puppeteer 23 normalizes console.warn to 'warn'); the plan's snippet checked only 'warning'/'error' and silently forwarded nothing. Files: vendor/dom-to-pptx/src/node-exporter.js (+ dist rebuild). Commit 3b8dace."
  - "Test-2 fixture pre sized at font:9px/1.15 so the 60-line overflow ends inside the slide (≤720px): at 12px/1.4 the pre itself became a second clamped item (clamped=2), breaking the acceptance criteria's deterministic dropped=1/clamped=1. File: render/test/offslide-export.test.mjs."
  - "Chokepoint/warning variable names adapted where the plan's snippets disagreed with the bundle's scopes: processSlide's collect() has no local slideIndex (used globalOptions._slideIndex) and exportToPptx has no globalOptions binding (warning reads slideOptions._clipStats) — the plan explicitly sanctioned this adaptation."
  - "Task 3's action text says to commit 07-03-SUMMARY.md on the main checkout; the dispatching assignment's git contract forbids git commands outside the worktree (the gate owns the SUMMARY commit) — the file is written, not committed."
  - "Plan standing facts named worktree 02-worktrees/agent/07-fidelity-residuals/master; the assignment named 02-worktrees/shippedd/implement/phase-07-fidelity-residuals (branch shippedd/implement/phase-07-fidelity-residuals, carrying the 07-01/07-02 commits) — the assignment's worktree was used."
---

# Plan 07-03 Summary: Export leg — off-slide shape clipping in vendor/dom-to-pptx + FR-04 fixture + canonical land-e measurement

The vendored export leg can no longer author off-slide shapes: a `clipItemsToSlide` chokepoint drops fully off-slide items, clamps partial ones, and warns per slide through a new page-console forwarder; the FR-04 fixture is green; the canonical pptx verifies 330 geometry pairs / 0 off-slide. The slide-9 diff target was NOT reached (12.41% → 10.76%, y691–719 stray-ink band persists) — the isolation run below shows why, and that the clip itself is sound.

## Accomplishments

- **Clip chokepoint** (`src/index.js`): `clipItemsToSlide(items, widthIn, heightIn)` at module scope; the single `collect()` queue chokepoint clips every shape item to the slide bounds and accumulates per-slide dropped/clamped stats; one `console.warn` per slide with nonzero counts (`dom-to-pptx: slide N: dropped … clamped …`).
- **Console forwarding** (`src/node-exporter.js`): `page.on('console')` before the export evaluate forwards page warning/error output to the CLI's stderr with a `[page]` prefix (previously discarded silently).
- **FR-04 fixture** (`render/test/offslide-export.test.mjs`, 3 tests): bounds assert on every `<a:off>`/`<a:ext>` pair (≥3 pairs, non-vacuous), stderr warning naming slide 1 dropped=1/clamped=1, and in-frame pass-through within 1% EMU with no warning. All 3 SKIP on a bare run; full suite green both ways (bare: 34 tests, 0 fail, 20 skip; gated: 34 pass, 0 fail, 0 skip).
- **Canonical land-e regenerated + measured** (gates PASS, mean 0.982 / min 0.769 / media 15/15); clip warnings appeared in the roundtrip log: slide 9 dropped 17 clamped 1, slide 17 dropped 0 clamped 4. Regenerated `land-e-slides.pptx` verified: **330 pairs across 20 slides, 0 off-slide** (FR-04 holds on the canonical deck).
- **Isolation investigation** (temporary no-clip build, same converter/vendor): separates the clip's effect from phase 03–06 converter drift on the tracked phase-02 pair.

## Task commits

1. **Task 1: clipItemsToSlide chokepoint + per-slide warning + console forwarding + rebuild** — `c21e2cc` fix(07-03): clip off-slide shapes in the export leg + per-slide warning (todo 14)
2. **Task 2: FR-04 fixture — render/test/offslide-export.test.mjs** — `8183dba` test(07-03): FR-04 off-slide export fixture — bounds assert + stderr warning + pass-through (todo 14); follow-up `3b8dace` fix(07-03): console listener accepts puppeteer 23's 'warn' type (todo 14)
3. **Task 3: Canonical land-e — baseline evidence, regen, measurement, VENDORED.md note** — `d7d089b` docs(07-03): VENDORED.md — vendor-direct off-slide clipping, fork sync deferred (todo 14)

## Files created/modified

- `render/test/offslide-export.test.mjs` — FR-04 fixture (hand-authored by design; header records the fixture-honesty exception: the converter never emits off-slide boxes, so the vendored exporter's contract with arbitrary HTML is the only honest witness; land-e is the live evidence).
- `vendor/dom-to-pptx/src/index.js` — `clipItemsToSlide` helper, chokepoint wrap in `collect()`, per-slide warning after `processSlide`.
- `vendor/dom-to-pptx/src/node-exporter.js` — page console forwarder (warn/warning/error → stderr `[page] …`).
- `vendor/dom-to-pptx/VENDORED.md` — vendor-direct divergence note; upstream fork sync (progressEdd/dom-to-pptx, `stevedore-combined`) DEFERRED.
- `dist/` rebuilt (`bun run build`, gitignored — not committed). Regenerated land-e data (`$MAIN/00-supporting-files/data/land-e-tests/tests/`) — gitignored data tree, not committed.

## Baseline + post numbers

**Baseline (pre-regen, tracked phase-02 pair — the on-disk state was the pre-07 witness):**
- Recorded (DRIFT-BREAKDOWN / todo 14): slide 9 = 12.41% flagged, red block x42–626 y691–719, TextBoxes y134–935.
- Re-measured (`/tmp/land-e-baseline-post07/DIFF-REPORT.md`): slide 9 = **12.41%** (113,116 px) — reproduces the recorded baseline exactly. Deck: 20 pages, mean 12.50%, flagged 6. Todo-14 block measured in the baseline diff image: **15,640 red px** at x42–626 y691–719.

**Roundtrip gates (regen, verbatim):**
```
mean 0.982   min 0.769
images: source 12   converted 55  (458% of source)
media survival: 15/15 (all source media present)
PASS
ROUNDTRIP-OK
```
(slide jaccards: all 1.000 except 5 → 0.769 — the known comparator artifact — and 9 → 0.872 with 506/441 words; the 65 missing words are the dropped off-slide code lines.)

**Clip warnings in the roundtrip log (verbatim):**
```
[page] dom-to-pptx: slide 9: dropped 17 fully off-slide shape(s), clamped 1 partially off-slide shape(s) to the slide bounds
[page] dom-to-pptx: slide 17: dropped 0 fully off-slide shape(s), clamped 4 partially off-slide shape(s) to the slide bounds
```

**Post-fix measurement (`/tmp/land-e-post07/DIFF-REPORT.md`):**
- Slide 9: **10.76%** (98,102 px) — still FLAGGED. Target ≤8.5% NOT met; not >12%, so the chokepoint did take effect on the canonical deck (17 TextBoxes y>720 dropped from the pptx — verified 0 off-slide pairs deck-wide).
- **y691–719 band status: PERSISTS** — 15,632 red px at x42–626 (baseline 15,640). The stray-ink class is NOT collapsed by a slide-bounds clip.
- Deck mean: 13.06% (baseline 12.50%), flagged 5 (was 6 — slide 7 fell below threshold at 8.11%).

**Investigation (isolation run — temporary no-clip build, same converter/vendor, `/tmp/land-e-noclip-diff/`):**

| slide | tracked baseline | no-clip regen | clip regen | clip effect |
|---|---|---|---|---|
| 9 | 12.41 | 10.76 | 10.76 | none (98,104 vs 98,102 px — noise) |
| 17 | 20.83 | 20.81 | 37.80 | **+17pp regression** |
| 7 | 9.04 | 8.11 | 8.11 | none |
| 8 | 7.99 | 6.74 | 6.74 | none |
| 10 | 6.62 | 5.85 | 5.85 | none |
| 11 | 5.13 | 4.57 | 4.57 | none |
| 15 | 1.71 | 1.51 | 1.51 | none |
| 19 | 2.37 | 1.95 | 1.95 | none |
| mean | 12.50 | 12.21 | 13.06 | +0.85pp (all slide 17) |

Findings:
1. **The 12.41→10.76 slide-9 improvement is phase 03–06 converter drift, not the clip** — the no-clip run reproduces 10.76 exactly. The tracked canonical pair dates from phase 02; converter changes landed since (04-01, 05-xx, 06-xx anchoring/text/gradients). The clip's dropped slide-9 items were all below y720 — outside the 1280×720 capture — so they were never visible in the PNG diff anyway.
2. **The y691–719 stray ink survives by geometry, not by failure**: the reference clips at the panel bottom (y691); FR-04's clip is at the slide bounds (y720). Code lines between 691 and 720 are in-slide, export normally, and paint below the panel. Todo 14's 5–8% prediction requires clipping at the ancestor clip container (`pre{overflow}` / Marp foreignObject) — a different, larger change than this plan's slide-bounds contract. **Follow-up candidate**: ancestor-clip-aware export (or per-container clipping) to retire the band.
3. **Slide 17 regression (+17pp) is clip-induced**: the clip clamped two design-bleed gradient overlay panels — `(0, -246844, 6095848, 7923174) → (0, 0, 6095848, 6858000)` and a right-half panel extending to x=17,285,538 — and resizing a gradient-filled shape distorts its gradient coordinate space (pptxgenjs gradients are shape-rect-relative). PowerPoint would clip these natively without distortion; FR-04's authored-bounds contract forces the resize. **Follow-up candidate**: a clamp policy that preserves gradient space (e.g., drop-vs-clamp for decorative bleeds, or off-slide-crop via a:srcRect), recorded here rather than re-decided inside this plan.
4. **In-frame stability holds for the clip**: clipped vs no-clip runs are identical on every slide except 9 (2px noise) and 17 — the clip moved nothing already in-frame. The non-±0.1% movements vs the tracked baseline (slides 7/8/10/11/15/17/19) are pre-existing converter drift from phases 03–06, visible only because this regen is the first since the tracked pair was cut.

## Decisions & deviations

- Vendor-direct per the CONTEXT decision; fork sync deferred, recorded in `VENDORED.md` (Task 3).
- Deviations (frontmatter, repeated here): puppeteer 23's `'warn'` type (3b8dace); fixture pre font sized for deterministic clip counts; chokepoint/warning variable-name adaptations the plan sanctioned; SUMMARY written-not-committed per the dispatch git contract; assignment worktree used over the plan's standing-facts path.
- Pre-existing uncommitted artifacts in the worktree (vendor `bin/*.js` mode bits, `package.json` workspaces field) were left untouched — not plan files.

## Next phase readiness

- FR-04's mechanism is landed and fixture-guarded; the phase branch carries 07-01/07-02/07-03 ready for the ship-step merge. Fork sync (progressEdd/dom-to-pptx `stevedore-combined`) remains deferred per VENDORED.md.
- Two follow-ups worth todos (observations, not this plan's scope): (a) ancestor-clip-aware export to retire land-e slide 9's y691–719 band and reach todo 14's 5–8% prediction; (b) a gradient-preserving clamp policy for design-bleed decorations (slide 17's +17pp regression).
- The canonical pair on disk is now the post-07-03 regeneration (clip in effect); future diffnet runs should treat 12.21–13.06 mean / slide 9 = 10.76 as the new reference points, and the phase 03–06 converter drift is now baked into the tracked exports.