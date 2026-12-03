---
status: complete
duration: 45min
key-files:
  created:
    - slide_diff.py
  modified:
    - README.md
requirements-completed:
  - "CONTEXT decision 7 — the comparison instrument exists: a zero-dependency (stdlib-only) Python image-diff net on the experiments track, committed to the image-diff-net branch, comparing the deck's HTML render PNGs against the ground-truth PDF page PNGs per slide"
  - "Baseline captured — 26/26 page pairs scored (zero MISSING/SIZE-MISMATCH; both sides 1280×720), 26 diff images + DIFF-REPORT.md in the gitignored internal comparison home, recording the post-#104 drift the master-track fix plans are measured against"
  - "Threshold calibrated above the measured font-substitution floor — 9.0% (floor max 8.62%), reasoning below; the notes-toggle corner masked by default for old/new capture comparability"
key-decisions:
  - "Threshold default raised 8.0 → 9.0: the baseline distribution has no clean gap (floor cluster tops at 7.84 for light pages; text-heavy near-clean pages reach 8.62), and the plan's rule — text-heavy near-clean pages scoring above the start value — triggered; 9.0 is the whole value above the floor max, and every page it flags (12 pages, all ≥ 9.53%) carries shape-sized or column-pattern red blocks, while the pages it spares (8.35–8.89) show only text-row-shaped red"
  - "Calibration judged by programmatic region/contiguity analysis of the differing pixels (footer-band row profile, connected-component sizes), not eyeballing — see deviations"
deviations:
  - "Self-test vector fix (slide_diff.py, one byte): the plan's hand-computed Up-filter test byte was arithmetically wrong — the Up delta was computed against row 0 [10,20] instead of the previous decoded row [11,22] (byte 3 → 2, `13-10` → `13-11`), so the decoded row read [14,26] and cascaded into the Average/Paeth expectations; the decoder logic and all five expected rows are unchanged and spec-correct — only the test-vector arithmetic was corrected, unblocking the verify command"
  - "Step 3's 'open two or three diff images' was performed programmatically (the session model cannot render images): the diff PNGs on disk were decoded and checked pixel-exactly — red counts match the report's differing-px column exactly, the masked corner is fully painted gray (9800/9800 px), everything outside is grayscale — plus the region/contiguity analysis recorded below stands in for the visual read"
---

# Plan 05-05 Summary: The image-diff net — a zero-dep Python pixel-compare on the experiments track

The phase-05 comparison instrument is built and its baseline is on record: 26/26 page pairs scored against the ground-truth PDF, diff images and report exported into the gitignored comparison home, and the flag threshold calibrated (9.0%) above the measured font-substitution floor — ready for 05-06's post-fix re-run.

## Accomplishments

- **The instrument (decision 7).** `slide_diff.py` on the `image-diff-net` branch (forked from `00-experiments`): a stdlib-only PNG codec (decode: scanline filters 0–4, color types 0/2/3/4/6, 8-bit, non-interlaced; encode: filter 0, RGB) driving a per-slide pixel compare — diff score (% of unmasked pixels differing beyond a 16/255 per-channel tolerance), a per-page diff image (grayscale = render, red = differing, gray corner = masked notes-toggle), and a markdown report. `--self-test` proves the codec (round-trip + all five filters) with zero external inputs; clean exit-1 failure naming the missing directory; `--fail-over` gives review an opt-in exit-2 gate.
- **The baseline run.** 26 pairs found via `html/NN.png` × `pdf/page-NN.png`, both sides 1280×720 — zero `MISSING`/`SIZE-MISMATCH` rows. Mean score 8.77%; artifacts in `00-supporting-files/data/internal-tests/deck-vs-pdf/diff/` (gitignored, never committed — worktree `git status` clean apart from the two intended commits). This is the post-#104 drift record the 05-01..04 fixes are measured against.
- **The mask works.** The 140×70 bottom-right corner is painted gray and excluded from scoring on every page (9800/9800 px in the checked diff images) — the 04-02 ✎ button on the old captures never enters a score, and 05-01's exporter fix (clean fresh captures) keeps old and new pairs comparable under the same mask.
- **Threshold calibrated.** Default raised 8.0 → 9.0 after measuring the floor (details below); re-run confirmed the report updates and the flagged set sharpens to the pages with genuine geometry-candidate drift.

## Baseline table (threshold 9.0%; tolerance 16/255; corner masked)

| page | score % | status | | page | score % | status |
|---|---|---|---|---|---|---|
| 1 | 5.76 | ok | | 14 | 13.22 | FLAGGED |
| 2 | 5.90 | ok | | 15 | 6.87 | ok |
| 3 | 8.89 | ok | | 16 | 11.42 | FLAGGED |
| 4 | 9.94 | FLAGGED | | 17 | 7.18 | ok |
| 5 | 9.58 | FLAGGED | | 18 | 8.62 | ok |
| 6 | 9.98 | FLAGGED | | 19 | 9.53 | FLAGGED |
| 7 | 11.77 | FLAGGED | | 20 | 8.38 | ok |
| 8 | 9.93 | FLAGGED | | 21 | 9.88 | FLAGGED |
| 9 | 5.62 | ok | | 22 | 7.84 | ok |
| 10 | 7.41 | ok | | 23 | 6.50 | ok |
| 11 | 10.89 | FLAGGED | | 24 | 9.80 | FLAGGED |
| 12 | 8.35 | ok | | 25 | 7.42 | ok |
| 13 | 10.70 | FLAGGED | | 26 | 6.61 | ok |

Mean 8.77% · 12 flagged (pages 4, 5, 6, 7, 8, 11, 13, 14, 16, 19, 21, 24 — all ≥ 9.53%). At the original 8.0 default the flagged set was 16 (pages 3, 12, 18, 20 additionally).

## Threshold reasoning

- **Floor measurement.** Pages with no footer band (title/closing pages) sit at 5.62–6.61% — the pure font-substitution floor. Every other page carries the decision-9 expected drift: a constant footer-text row (rows ~670–703) plus a full-width bottom-edge line (rows 717–719, present on all footer pages), together ~0.9% — plus a constant ~4920 px full-width rule line at rows 97–100 on every footer page. Light content pages floor at 7.18–7.84%. The text-heaviest near-clean pages reach **8.62%** — the floor's max.
- **Why 9.0.** The plan's calibration rule — "if text-heavy near-clean pages score above [8.0], raise" — triggered: pages 12 (8.35), 20 (8.38), 18 (8.62) score above 8.0 but their red is text-row-shaped (title blocks ~y58–87 of the same class as light page 15's, text lines 20–30 px tall), i.e. substitution noise, not geometry. 9.0 is the whole value comfortably above the 8.62 floor max. Every page 9.0 flags carries shape-sized red blocks — e.g. a 2414 px vertical line 483 px tall (p8), three ~2000 px column-band blocks (p7), 2100–3600 px multi-hundred-pixel-tall regions (p14, p16, p21) — the geometry candidates (missing connector/line renders, band-column drift) a human must eyeball. Margin: 0.38 above the floor max, 0.53 below the lowest flagged page.
- **The goal holds.** FLAGGED = eyeball list, not substitution noise; the footer band and page-number corner are decision-9 expected drift (never a tuning target), and the font floor itself is decision 8 (no font work — the PDF is a substituted render too).

## Diff-image observations (programmatic, pages 9, 22, 12, 14, 7)

- The red pixel count in each `NN-diff.png` matches the report's differing-px column exactly (51216/71449/76112/120553/107312 for pages 9/22/12/14/7); everything outside red and the gray corner is pure grayscale — the diff images are structurally correct.
- Low-scoring page 9 (5.62): red is diffuse — the constant rule line, scattered glyph-scale runs, small text-line blocks; no shape-sized component.
- Highest-flagged page 14 (13.22): dense multi-region drift — large contiguous blocks (3595 px over y459–575, 2353 px, 2187 px) beyond the text-row scale.
- Band page 7 (11.77): three parallel ~2000 px blocks spanning y259–335 across three column x-ranges — the flow-band column drift the plan predicted as a red region class.
- The constant footer row and bottom-edge line light up on every footer page — the expected-drift signature; the gray corner sits bottom-right on all pages.

## Task commits

1. **Task 1: slide_diff.py — stdlib PNG codec, per-pixel diff, diff images, report, self-test** — `86e4f90` feat(05-05): the image-diff net — zero-dep stdlib PNG codec + per-slide diff scores/images/report (decision 7)
2. **Task 2: The baseline run against the real comparison home + threshold calibration above the font floor** — `eeb8c6a` chore(05-05): calibrate the diff threshold above the font-substitution floor

## Files created/modified

- `slide_diff.py` — the image-diff net: embedded PNG codec, per-pair diff with corner mask, self-test, report writer, CLI (created in Task 1; threshold default edited 8.0 → 9.0 in Task 2)
- `README.md` — template placeholders replaced with the instrument's run instructions, defaults, and the mask/floor rationale

## Decisions & deviations

Decisions: the 9.0 threshold calibration (reasoning above) is the run's one substantive judgment call, taken exactly per the plan's calibration rule. The mask stays on by default so pre- and post-05-01 captures compare cleanly (05-01 hides the toggle in fresh captures; the on-disk baseline captures still carry it — the mask covers both).

Deviations: two, both recorded in the frontmatter — (1) a one-byte arithmetic fix to the plan's self-test Up-filter vector (the decoder and all expected values are unchanged; only the plan's hand-computed delta referenced the wrong prior row), and (2) Step 3's visual diff-image check performed as pixel-exact programmatic verification plus region/component analysis because this session's model cannot render images. The GitHub mirror ran clean for both tasks (`[05-05] T1 ✓`, `[05-05] T2 ✓`).

## Next phase readiness

- 05-06 can re-run `uv run --no-project python slide_diff.py` (defaults point at the same comparison home) after the master-track fixes land and re-render captures; for the fresh side it writes to its own `diff-fresh/` via `--out`. The before/after comparison reads this SUMMARY's baseline table against the fresh report.
- The branch is PR-ready against `00-experiments` (the plan's pr disposition — opening it is the orchestrator/reviewer's call, not this run's).
- Nothing committed references the deck by path or name; all artifacts live in the gitignored internal area; the master-track worktree was never touched by this run.
