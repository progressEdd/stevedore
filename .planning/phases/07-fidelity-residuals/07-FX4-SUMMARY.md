---
status: complete
duration: ~75min
key-files:
  created: []
  modified:
    - extract/src/render/slide.js
    - extract/test/media.test.mjs
    - vendor/dom-to-pptx/src/index.js
    - render/test/offslide-export.test.mjs
    - vendor/dom-to-pptx/VENDORED.md
requirements-completed:
  - "VERIFICATION gap 2 (FR-04 partial): land-e slide 17 RESTORED 38.27% → 20.40% (bar ≤ 21.0; baseline 20.83 / no-clip 20.81) via the exact srcRect crop semantics + 07-FX2's crop policy re-landed"
key-decisions:
  - "Root cause corrected vs 07-FX2: the residual was the CONVERTER's broken cropStyle (object-fit:cover + p=100·l/(1000−l−r) percentage-positioning), not the crop and not LibreOffice — LibreOffice is not in the roundtrip loop (chromium renders our converter's html)"
  - "Exact PPTX stretch semantics implemented: window-mapped <img> (w·1000/wl × h·1000/ht, offset so the window's top-left sits at the frame origin) inside an overflow:hidden frame box — exact, independent of the image's natural size"
  - "07-FX2's crop policy re-landed by revert-of-revert (4c2fc8d), amended to the (07-FX4) prefix; verdict RESTORED — no revert path needed"
deviations:
  - "Task 2 expected 6 tests in render/test/offslide-export.test.mjs; the file carries 7 (07-FX3's border test landed on this shared branch after the plan's standing-facts snapshot) — (07-FX4) provenance: count 7 = 07-03's 3 + FX1's 1 + FX3's 1 + FX2's 2, all green; no test content changed beyond the revert"
  - "git revert 4c2fc8d conflicted in render/test/offslide-export.test.mjs (FX3's border test occupies the same file-end region FX2's tests were removed from); resolved by keeping both blocks — FX2's two tests and fixtures verified byte-exact to d5c4202, FX3's block untouched"
  - "Task 3's predicted left-picture offset was −85.61px; the emission computes −85.62px (2-dp rounding of −60·660·1000/794/660 — the plan's arithmetic rounded one step early); same value to within 0.01 px"
---

# Plan 07-FX4 Summary: srcRect round-trip fidelity — exact crop semantics in the converter + re-land the 07-FX2 a:srcRect crop, restore land-e slide 17

VERIFICATION gap 2 closed by measurement: slide 17 restored 38.27% → **20.40%** (≤ 21.0 bar) with `<a:srcRect` proven in slide17.xml and the window-mapped emission live in the roundtrip html; every other slide bit-identical; FR-04 holds deck-wide (327 pairs / 0 off-slide); media survival 15/15.

## Accomplishments

- **Converter fixed to exact PPTX crop semantics** (`extract/src/render/slide.js`): `cropStyle(srcRect, w, h)` now emits a window-mapped `<img>` — sized `w·1000/wl × h·1000/ht` with the window's top-left at the frame origin (`left:−(l/wl)·w`, `top:−(t/ht)·h`, 2-dp rounding, `Math.max(1,…)` degenerate guard), `object-fit:fill` — and `elementBox` clips the frame (`;overflow:hidden`) whenever a real nonzero, non-video, non-deferred srcRect exists. The old `object-fit:cover` + `object-position:${p}%` trick is gone.
- **Corrected root-cause diagnosis** (07-FX2's was wrong twice over): (1) LibreOffice is NOT in the roundtrip loop — the render is chromium through this converter; (2) the percentage formula `p = 100·l/(1000−l−r)` is not the cover-overflow alignment at all: the correct alignment is `p = 100·l·Wi/(Wi−Bw)`, which depends on the image's NATURAL size, so no static formula of the crop fractions can be right. Symmetric-crop arithmetic: a symmetric crop (l=r) must map to 50%, but the old formula yields `100·l/(1000−2·l)` — for the fixture's l=100: 12.5%, provably wrong. Slide 17's left picture (srcRect t=b=10329, wl=1000): old py = 100·10329/(1000·... ) rendered the window shifted ~42 source px (~63 rendered px) across the 640×660 region ≈ the +5.7 pp that left FX2 at 26.54%.
- **07-FX2's crop policy re-landed** by reverting its revert (`4c2fc8d`) — the clamp-branch `sizing:{type:'crop'}` and both gradient-bleed fixtures back byte-exact; vendor dist rebuilt; the export fixture green under the nix gate.
- **Slide 17 RESTORED**: 38.27% FLAGGED → **20.40%** FLAGGED (−17.87 pp), inside the 20.8% band's noise allowance (baseline 20.83 / no-clip 20.81, verify bar ≤ 21.0). Slide 17's clip warning unchanged: `dropped 0 clamped 4` — the same items clamp, now by crop. Every other slide bit-identical (±0.0 pp); slide 9 holds 07-FX3's 8.93% ok verdict.
- **Deck-wide contracts hold**: FR-04 sweep 327 pairs / 0 off-slide (count unchanged — the crop never authors out-of-bounds geometry); media survival 15/15 (the crop keeps the original blip bytes); roundtrip gate PASS (`mean 0.982 min 0.769`, ROUNDTRIP-OK).
- **VENDORED.md** records the re-land, the corrected root cause, and the deferred fork sync.

## Task commits

1. **Task 1 — Exact srcRect crop semantics in the converter** — `1543c75` fix(07-FX4): exact srcRect crop semantics — window-mapped img replaces the wrong percentage-positioning math (VERIFICATION gap 2)
2. **Task 2 — Re-land the 07-FX2 a:srcRect crop policy** — `7426253` fix(07-FX4): re-land 07-FX2's a:srcRect crop clamp — the revert's trigger was the converter's broken srcRect mapping, fixed in Task 1 (VERIFICATION gap 2)
3. **Task 3 — Canonical land-e regen + restoration + VENDORED note** — `159a825` docs(07-FX4): VENDORED.md — a:srcRect crop re-landed, root cause recorded (VERIFICATION gap 2) (the regen/measurement itself commits no data files — the data tree is gitignored)

## Files created/modified

- `extract/src/render/slide.js` — `cropStyle(srcRect, w, h)` rewritten to exact window-mapped semantics (PPTX a:stretch); `elementBox` adds the `imgCrop` gate + `;overflow:hidden` frame clip and passes the frame size to `cropStyle`
- `extract/test/media.test.mjs` — crop test rewritten (window-mapped 250×200 at −25/0, clipped frame, no `object-position`) + two new tests (symmetric-crop centering; uncropped pass-through unchanged)
- `vendor/dom-to-pptx/src/index.js` — 07-FX2's crop clamp re-landed (revert-of-revert; `type: 'crop'` for clamped non-rotated image items)
- `render/test/offslide-export.test.mjs` — FX2's two crop tests + fixtures restored (byte-exact to `d5c4202`); conflict with FX3's border test resolved by keeping both
- `vendor/dom-to-pptx/VENDORED.md` — 07-FX4 divergence note appended under 07-FX3's

## Decisions & deviations

- **Verdict: RESTORED** — the Task 3 revert path was not needed; slide 17 met the bar on the first measurement.
- RED witness (Task 1, pre-fix file from `1543c75^`, recorded per 02-FX4's discipline): both crop tests FAIL against the old converter —
  - `✖ crop: srcRect l=10000 t=0 r=10000 b=25000 -> window-mapped img 250x200 at left:-25 top:0, clipped frame` — `AssertionError [ERR_ASSERTION]: img sized w*1000/wl x h*1000/ht, window top-left at the frame origin`
  - `✖ crop: symmetric srcRect maps to the CENTERED window (the class the old formula broke)` — `AssertionError [ERR_ASSERTION]: symmetric crop -> symmetric offsets (the old formula emitted 12.5% — provably not 50%)`
  - (`pass 8 / fail 2`; the uncropped pass-through test passes pre-fix, as it must — the defect is crop-only.) The fixture reproduces the defect at the plan's given asymmetry; no growing was needed. FX2's own RED witness (`AssertionError: expected exactly 1 a:srcRect, found 0`) already proves the export fixture reproduces the policy — no re-witness for restored code.
- **XML proof**: slide17.xml carries `<a:srcRect l="0" r="0" t="10329" b="10329"/>` (left picture) and `<a:srcRect l="0" r="45523" t="0" b="0"/>` (right picture) — FX2's exact emission numbers, unchanged.
- **Roundtrip-html proof** (exactly 2 window-mapped emissions, lines 2170 + 2215 of `land-e-roundtrip.html`): left picture `style="position:absolute;left:0px;top:-85.62px;width:640px;height:831.23px;object-fit:fill"`, right picture `style="position:absolute;left:0px;top:0px;width:1174.31px;height:660px;object-fit:fill"` — the reference's own cover layout, now exact in the roundtrip html.
- **Deviation — revert conflict**: the plan predicted "no conflict"; in reality FX3's border test landed in the same file-end region, so `git revert 4c2fc8d` conflicted in `render/test/offslide-export.test.mjs`. Resolved minimally (keep both test blocks); byte-exactness of FX2's restored tests + fixtures to `d5c4202` verified by diff; FX3's block untouched (verified by diff against `2a16437`).
- **Deviation — fixture count**: 7 tests (not the plan's expected 6) — FX3's border test postdates the plan's snapshot; `(07-FX4)` provenance recorded here rather than as a code comment, per the plan's "commit nothing here beyond the revert".
- **Deviation — rounding**: left-picture `top` computes to −85.62px, the plan's prose predicted −85.61px (0.01 px, intermediate-rounding artifact of the plan's arithmetic); the emission follows the plan's code verbatim.
- gh-mirror progress flips ran from `$MAIN` (absent in the worktree), tasks 1–3, all ✓, never-block honored.

## Pre/post measurement

Pre state = the post-07-FX3 regen (`/tmp/land-e-fx3/DIFF-REPORT.md`, reused as instructed): slide 17 = 38.27 FLAGGED, slide 9 = 8.93 ok, deck mean 12.96%, flagged 4. Post state (`/tmp/land-e-fx4/DIFF-REPORT.md`):

| slide | pre % | post % | Δ | status |
|---|---|---|---|---|
| 1–16, 18–20 | (each below) | (identical) | ±0.00 | unchanged — bit-identical scores |
| 9 | 8.93 | 8.93 | 0.00 | ok — FX3's verdict HELD |
| **17** | **38.27** | **20.40** | **−17.87** | FLAGGED → in-band (≤ 21.0) |
| deck mean | 12.96 | 12.06 | −0.90 | — |
| flagged | 4 | 4 | 0 | (17 stays FLAGGED above the 9.0 threshold — restored into its baseline band, not below the diff threshold; the no-clip control 20.81 is also FLAGGED) |

Gate output verbatim: `mean 0.982   min 0.769`, `media survival: 15/15 (all source media present)`, `PASS`, `ROUNDTRIP-OK`. Clip warnings verbatim: slide 17 `dropped 0 fully off-slide shape(s), clamped 4 partially off-slide shape(s)`; slide 9 `dropped 20 fully off-slide shape(s), clamped 1 partially off-slide shape(s)` (07-03/FX1/FX3 counts kept). FR-04 sweep: `327 pairs, 0 off-slide`.

## Next phase readiness

- VERIFICATION gap 2 is closed on measurement: the crop route works end-to-end once the converter expresses srcRect exactly; the honest ladder's "user acceptance of the +17.4 pp flagged-floor trade" decision point did NOT need to be reached — the exact-converter fix beat the no-clip control's band.
- Remaining flagged slides (2: 60.40, 13: 57.98, 17: 20.40-in-band, 18: 56.26) are pre-existing classes outside this plan's scope.
- Fork sync of the vendor crop clamp remains DEFERRED as 07-03 records; the VENDORED.md note carries the re-land record for the eventual sync.
- Converter correctness is now general: any srcRect-bearing PowerPoint deck (authoring tools emit srcRect routinely) round-trips with exact crop-window semantics, not just the crop-policy path.