---
status: complete
duration: ~80min
key-files:
  created: []
  modified:
    - vendor/dom-to-pptx/src/index.js
    - render/test/offslide-export.test.mjs
    - vendor/dom-to-pptx/VENDORED.md
requirements-completed:
  - "VERIFICATION gap 1 (FR-04 partial) — mechanism complete: ancestor-clip-aware export landed (collect() tracks the accumulated overflow-clip rect; clipItemsToSlide clips at slide ∩ ancestor), FR-04 fixture extended with the ancestor-clip test (RED witness recorded), canonical land-e regenerated (gates PASS) and measured: slide 9 10.76% → 9.17% (PARTIAL, ≤ 9.2% bar met) with the y691–719 code-line band ink 100% retired; deck-wide FR-04 holds (327 pairs / 0 off-slide). The plan's band < 500 px figure was NOT met (1,168 px) — the residual is entirely the pre-existing panel-border strip, an accepted component class the plan's own accounting names; see deviations."
key-decisions:
  - "Verdict PARTIAL per the plan's honest-verdict discipline: slide 9 = 9.17% ≤ 9.2% PARTIAL ceiling with component-level accounting (mono-glyph floor + panel-border strip); the 8.5% SUCCESS bar was not reached and is not claimed."
  - "Slide 17's +0.47 pp movement (37.80 → 38.27) investigated to a single shape and recorded, not reverted: chrome computes overflow: clip on replaced <img> elements, so the new clip clamps a cover-fit image's own oversize render rect to its element box — browser-accurate semantics the plan's '.vs-side rects coincide' premise did not anticipate. 07-FX2 owns slide 17's restoration."
  - "The 2-row band residual (y691–692, 1,168 px) is pixel-count-identical pre and post (583/585) — the ancestor clip cannot and must not remove it (the reference draws the panel border); it is 1px stroke-render offset, out of this plan's scope. Recorded rather than chased."
  - "Vendor-direct per the CONTEXT decision; fork sync deferred (VENDORED.md)."
deviations:
  - "Task 3's verify band clause (n < 500 red px) fails mechanically at n = 1,168: the plan under-estimated the panel-border strip it itself lists as an accepted residual class. All other verify conjuncts pass (DIFF-REPORT present, slide 9 pct 9.17 ≤ 9.2, VENDORED.md/SUMMARY greps). Verdict recorded PARTIAL with full accounting; the gate/reviewer owns accept-vs-extend. Files: measurement only, no code change."
  - "07-03's 'stderr names the clipped slides' fixture count changed clamped 1 → 3 (the fixture's panel carries overflow:hidden with an overflowing <pre>; the ancestor clip now clamps the pre runs at the panel rect) — updated with a (07-FX1) provenance comment per Task 2(3), as the plan anticipated."
  - "gh-mirror.sh is absent from the implement worktree (no .agents/ there); each progress flip was run from the main checkout against MAIN's .planning (mirror on): T1 ✓ T2 ✓ T3 ✓ on issue #153."
  - "setup-roundtrip.sh (fresh worktree, per standing facts) left incidental edits in vendor/dom-to-pptx/package.json (bun 'workspaces' field) and bin/ file modes — reverted, not committed (not this plan's files)."
---

# Plan 07-FX1 Summary: Ancestor-clip-aware export — clip items at their overflow container, retire land-e slide 9's y691–719 band

The export leg now clips at the ancestor too: `collect()` accumulates an overflow-clip rect in slide-inch space through the DOM walk and the 07-03 chokepoint clips at the effective rect (slide ∩ ancestor). Land-e slide 9 drops 10.76% → 9.17% (PARTIAL) with every y691–719 code-line box retired; the band's only residual is the pre-existing 2-row panel-border strip (1,168 px, pixel-identical pre/post); FR-04 holds deck-wide (327 pairs / 0 off-slide); every slide except 9 and 17 is bit-identical to the pre state.

## Accomplishments

- **Ancestor-clip tracking** (`vendor/dom-to-pptx/src/index.js`): module-scope `intersectRects(a, b)`; `clipItemsToSlide(items, widthIn, heightIn, ancestorClip)` clips at the effective rect (slide ∩ ancestor; disjoint → empty rect → items drop through the existing bounds check) with 07-03's drop/clamp/stats semantics and warning text byte-identical; `collect(node, …, parentClip = null)` contributes each element's border-box rect when computed `overflow-x`/`overflow-y` ≠ `visible` (≥ 0.5 px rect guard; text nodes / hidden elements never contribute) and passes `nodeClip` down the recursion. Root call unchanged (null = slide bounds only).
- **FR-04 fixture extended** (`render/test/offslide-export.test.mjs`, 4 tests): new `ancestor overflow container clips its overflowing children — VERIFICATION gap 1 (07-FX1)` — 400 px of line divs in a 300 px `overflow:hidden` panel; asserts 0 off-slide pairs, ≥ 3 panel-x-band pairs, no panel-x bottom beyond 3,810,000 + 30,000 EMU, and the dropped-count warning. Suite green both ways: bare 35 tests / 0 fail / 21 skip (chromium-gated rule intact); nix-gated 35 pass / 0 fail / 0 skip.
- **RED witness** (02-FX4 discipline): with `src/index.js` restored to the fix commit's parent (`638cc25^`) and rebuilt, the new test FAILS — `AssertionError: panel-clipped lines must not extend past the panel bottom — python said: 23 pairs, 21 in panel x-band, worst bottom 4771991 EMU (panel bottom 3810000)` — the fixture reproduces the gap; history untouched, working file restored and rebuilt afterwards.
- **Canonical land-e regenerated + measured** (gates PASS: mean 0.982 / min 0.769 / media 15/15). Slide 9's warning GROWS as predicted (07-03: dropped 17 clamped 1 → dropped 20 clamped 5); slide 17 keeps its 07-03 shape (dropped 0 clamped 4). Deck-wide FR-04 sweep: **327 pairs, 0 off-slide** (was 330 in 07-03 — the ancestor-clipped lines no longer author boxes).
- **VENDORED.md** carries the 07-FX1 divergence note with the deferred fork-sync record.

## Task commits

1. **Task 1: ancestor-clip tracking + effective-rect clipItemsToSlide + rebuild** — `638cc25` fix(07-FX1): ancestor-clip-aware export — clip items at their overflow container (VERIFICATION gap 1)
2. **Task 2: FR-04 fixture extension + RED witness** — `f67bb2c` test(07-FX1): ancestor-clip fixture — overflow container clips its overflowing children (VERIFICATION gap 1)
3. **Task 3: canonical regen + measurement + VENDORED.md** — `1810c56` docs(07-FX1): VENDORED.md — ancestor-clip-aware export, fork sync deferred (VERIFICATION gap 1)

## Files created/modified

- `vendor/dom-to-pptx/src/index.js` — `intersectRects`; ancestor-clip-aware `clipItemsToSlide`; `collect()` parentClip/nodeClip threading and the chokepoint call (dist rebuilt, gitignored)
- `render/test/offslide-export.test.mjs` — ancestor-clip test + `(07-FX1)` provenance comment on the changed clamped count (1 → 3)
- `vendor/dom-to-pptx/VENDORED.md` — 07-FX1 divergence note (vendor-direct, fork sync deferred)

## Pre/post measurement

Pre state: `/tmp/land-e-post07/DIFF-REPORT.md` (survived; reused per Task 3(1)) — slide 9 = 10.76% (98,102 px), slide 17 = 37.80%, mean 13.06%, flagged 5; pre band = **15,632** red px (x42–626, y691–719). Post: `/tmp/land-e-fx1/`.

Roundtrip clip warnings (verbatim, from `/tmp/fx1-roundtrip.log`):

```
[page] dom-to-pptx: slide 9: dropped 20 fully off-slide shape(s), clamped 5 partially off-slide shape(s) to the slide bounds
[page] dom-to-pptx: slide 17: dropped 0 fully off-slide shape(s), clamped 4 partially off-slide shape(s) to the slide bounds
```

Ancestor-fixture warning (verbatim, for the new test's stderr assert):

```
[page] dom-to-pptx: slide 1: dropped 5 fully off-slide shape(s), clamped 2 partially off-slide shape(s) to the slide bounds
```

Slide 9 row (verbatim): `| 9 | 9.17 | 83638 | 911800 | FLAGGED |`

Band measurement: **1,168 red px** (target < 500 — see verdict). Composition: y691 = 583, y692 = 585, y693–719 = 0 — and the y691/y692 counts are **pixel-identical to the pre state** (583/585): the residual is the panel's bottom-border strip (ref draws #999 crisp at y691; the export renders it 2px antialiased at y691–692 — 1px stroke-render offset), a rendering-floor artifact of the panel shape the clip legitimately preserves. All 26 rows (~555 px each) of y693–719 code-line ink are gone (14,464 px removed = the 10.76 → 9.17 drop).

Per-slide delta table (pre `/tmp/land-e-post07` → post `/tmp/land-e-fx1`):

| slide | pre % | post % | Δ pp | note |
|---|---|---|---|---|
| 1 | 2.37 | 2.37 | 0 | |
| 2 | 60.40 | 60.40 | 0 | |
| 3 | 1.48 | 1.48 | 0 | |
| 4 | 0.00 | 0.00 | 0 | |
| 5 | 1.95 | 1.95 | 0 | |
| 6 | 1.54 | 1.54 | 0 | |
| 7 | 8.11 | 8.11 | 0 | |
| 8 | 6.74 | 6.74 | 0 | |
| 9 | 10.76 | 9.17 | **−1.59** | the fix — WIN |
| 10 | 5.85 | 5.85 | 0 | |
| 11 | 4.57 | 4.57 | 0 | |
| 12 | 0.62 | 0.62 | 0 | |
| 13 | 57.98 | 57.98 | 0 | |
| 14 | 0.00 | 0.00 | 0 | |
| 15 | 1.51 | 1.51 | 0 | |
| 16 | 1.13 | 1.13 | 0 | |
| 17 | 37.80 | 38.27 | **+0.47** | investigated below — 07-FX2's |
| 18 | 56.26 | 56.26 | 0 | |
| 19 | 1.95 | 1.95 | 0 | |
| 20 | 0.19 | 0.19 | 0 | |

Mean 13.06 → 13.00; flagged 5 → 5. Every slide except 9 and 17 is bit-identical (Δ = 0.00, no over-clipping anywhere).

## Verdict — PARTIAL (honest-verdict discipline)

Slide 9 = **9.17%** — inside the plan's PARTIAL ceiling (≤ 9.2%), above the SUCCESS bar (8.5%), far below the debug trigger (> 9.2% — the clip fired correctly). Component accounting of the remaining 83,638 px: mono-glyph floor spread across the code region (y160–679 carries ~61k px, the same rendering-floor class as siblings 8/10/11 at 6.74/5.85/4.57 with their own code panels) + panel chrome including the 1,168 px border strip + the y680–690 header edge. The band's target class — the stray code-line ink — is 100% retired.

The band < 500 figure was missed because the plan under-estimated the border strip it names as an accepted residual class (its own PARTIAL ceiling of 9.2% — 0.16 pp above the 9.04% arithmetic floor — budgets ≈ 1,457 px of residual ink, which the 1,168 px strip fits inside). Removing the strip would mean changing panel-border stroke rendering, outside this plan's boundary (standing stop-at-the-plan-boundary rule).

## Slide 17 investigation (+0.47 pp, recorded — 07-FX2 restores it)

Pre-fix vs post-fix pptx shape diff isolates the movement to exactly ONE shape: `Picture 16`, the left `.vs-image` img (natural 427×555 portrait, `object-fit: cover; object-position: center center` in a 640×660 box at y60). Cover math authors an oversize render rect (y ≈ −26..806 px):

- pre: clamped at the slide bounds → (0, 0, 6095848, 6858000) — the image strip bleeds over the topbar region above y60;
- post: chrome computes `overflow: clip` on replaced `<img>` elements, so the node's own clip (its border-box rect) clamps it to the element box → (0, 571571, 6095848, 6286343) — exactly what the browser renders.

Both sides deterministic (re-probed twice each). The plan's premise (".vs-side rects coincide with the slide halves → ancestor clipping geometrically identical") held for the containers but did not anticipate replaced elements' computed `overflow: clip` clipping their OWN cover-rendered items — a browser-accurate consequence of the adopted CSS semantics, not an over-clip bug. The warning line keeps its 07-03 shape (dropped 0 clamped 4 — the same item clamps, at a different rect). Movement recorded; restoration belongs to 07-FX2, which owns slide 17.

## Decisions & deviations

- Verdict PARTIAL recorded per the plan's ladder (SUCCESS not claimed; 9.17 ≤ 9.2 with component accounting).
- Deviation (recorded, not papered over): Task 3's verify band clause (n < 500) fails mechanically at 1,168 px — the accepted-class border strip; every other verify conjunct passes. The gate/reviewer owns accept-vs-extend; a retry reproduces these numbers exactly (deterministic).
- The 07-03 fixture's clamped count 1 → 3 updated with a `(07-FX1)` provenance comment (Task 2(3) anticipated this class of change).
- Approximations recorded per the plan: border-box stands in for the padding box; border-radius and the abs-pos containing-block escape accepted (Task 3's regression law backstopped them — all non-9/17 slides bit-identical); NEW observed class: replaced elements report computed `overflow: clip` and now clip their own object-fit render rects (browser-accurate; moved slide 17, recorded above).
- gh-mirror progress flips ran from the main checkout (the script and `.planning` are absent from the worktree): T1/T2/T3 ✓ on issue #153.
- `scripts/setup-roundtrip.sh` (fresh worktree) incidental edits to `vendor/dom-to-pptx/package.json` + bin modes reverted, not committed.

## Next phase readiness

- 07-FX2 (slide 17): ready to start on top of `1810c56`. Note the new slide-17 baseline is 38.27% with `Picture 16` now browser-accurate (element-box clipped) — the restoration target and the pseudo-element z-index sort (VENDORED 02-FX7 note territory) interact there.
- VERIFICATION gap 1's numeric clause (5–8% band) still does not hold at 9.17% — the review/verify loop should judge PARTIAL-with-accounting against the requirement; the residual is rendering-floor (mono glyphs + border strip), not stray ink.
- FR-04's bounds contract is strengthened, not weakened: deck-wide 327 pairs / 0 off-slide with ancestor clipping in effect.