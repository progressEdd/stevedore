---
name: diffnet-folder-structure
captured: 2026-12-19
what: "restructure the deck-vs-pdf diffnet data tree: diffs organized phase-first (`diffs/<phase # | one-off>/<slide deck>/`), with html output and reference pngs as their own trees — today a phase run scatters across `p07/{html,png,diff}`, the pre-07 baseline sits in `diff/`, deck captures in `png/`, and the witness PNGs in `pdf/` beside the source PDFs"
severity: low
context: "Banked during the phase-07 re-verification session: navigating a phase's artifacts means knowing three conventions, `diff/` (baseline) collides by name with every phase's `diff/` subdir, and `pdf/` holds PNGs — the phase-06 artifacts are already gone (regenerable data, no p06 dir exists), so the layout cost repeats every phase"
files:
  - 00-supporting-files/data/internal-tests/deck-vs-pdf/ (whole tree)
  - 02-worktrees/image-diff-net/slide_diff.py:270-305 (out-dir writing)
  - .planning/phases/07-fidelity-residuals/07-05-PLAN.md (gate runbook standing facts)
  - 00-supporting-files/data/internal-tests/deck-vs-pdf/COMPARISON.md (artifact pointers)
---

## Problem

The deck-vs-pdf tree mixes four conventions at the top level, none of them phase-scoped consistently:

```
deck-vs-pdf/
  COMPARISON.md            run log (tracked? no — gitignored with the rest)
  diff/day{1..4}/          the 2026-12-19 BASELINE: NN-diff.png + DIFF-REPORT.md  (76 png, 4 reports)
  html/*.html              baseline-phase html (4 decks)
  png/day{1..4}/NN.png     baseline deck-side captures  (76 png)
  pdf/day{1..4}/page-NN.png  the reference/witness PNGs (76 png) + the 4 source .pdf files
  p07/                     phase-07 re-run: html/ + png/dayN/ + diff/dayN/  (152 png, 8 docs)
```

- A phase run duplicates the whole `{html,png,diff}` trio under `pNN/` while the baseline trio sits unpackaged at top level — cross-phase comparison (the 07-05 delta tables) requires knowing both layouts.
- `diff/` (baseline) name-collides with every phase's own `diff/` subdir; nothing marks it as "the pre-07 baseline" except prose.
- `pdf/` is a misnomer: it holds the witness PNGs (`day{N}/page-NN.png`), with the actual PDFs beside them.
- One-off runs outside a phase (ad-hoc re-verifications like the /tmp probes this session) have no in-tree home at all.

## Solution

Target layout (settled shape; exact dir names for the two sibling trees are plan-time detail):

```
deck-vs-pdf/
  diffs/
    <phase # | one-off name>/        e.g. p07/ · one-offs get a name, not a number
      <slide deck>/                  e.g. day1 … day4 (deck basename or short name)
        NN-diff.png (+ DIFF-REPORT.md)
  html output/                       the converter's deck html
  reference png/                     the witness PNGs (LibreOffice → pdftoppm)
```

Settle at plan time: exact names (`diffs` vs `diff`, `html-output` vs `html`, `reference` vs `witness-png`); where DIFF-REPORT.md lands (deck level, as today, or phase level); the home for deck-side captures (with the html per phase, or their own tree); where the source `.pdf` files go; migration (gitignored data is regenerable — the baseline `diff/` can move in place as a one-off-named entry) vs regeneration; and updating the gate runbook + COMPARISON.md pointers. `slide_diff.py` itself needs no change — `--html-dir/--pdf-dir/--out` are plain dirs (writes `NN-diff.png` + `DIFF-REPORT.md` into `--out`, lines 270–305) — a convenience flag (`--phase/--deck`) is optional sugar. Check the phase-05/06 plan texts that embed old paths when their runbooks are next used.

## Research

- Current tree verified 2026-12-19 (dir listing + counts): `diff/` 76 png/4 reports, `html/` 4 html, `png/` 76 png, `pdf/` 76 png + 4 pdf, `p07/` 152 png/8 docs (html+png+diff per deck); no `p06/` dir exists (phase-06 artifacts already cleaned — regenerable data).
- Everything under the tree is gitignored (`.gitignore:7` `00-supporting-files/data/internal-tests/` — COMPARISON.md included, 0 tracked files), so a restructure is a data-move + doc-pointer update, not a tracked-file rename.
- `slide_diff.py` interface: `--html-dir` + `--html-pattern '{n:02d}.png'` (deck captures), `--pdf-dir` + `--pdf-pattern 'page-{n:02d}.png'` (witness), `--out` (diffs + report). Dir-agnostic — no code change required by the restructure.
- COMPARISON.md currently points at both conventions: `diff/day{1..4}/DIFF-REPORT.md` (baseline) and `p07/diff/day{1..4}/DIFF-REPORT.md` (phase rows) — both need re-pointing after the move; the 07-05-PLAN.md standing-facts chain (mkdir `$G/p07/{html,png,diff}` …) is the runbook to rewrite.
- Witness regeneration recipe (if regenerating instead of moving): `nix shell nixpkgs#libreoffice --command libreoffice --headless --convert-to pdf` + `nix shell nixpkgs#poppler-utils --command pdftoppm -scale-to-x 1280 -scale-to-y 720` (plain `-r 96` lands 1281×720 = SIZE-MISMATCH).
- Other `slide_diff.py` consumers (phase-05/06 plans and land-e-tests `tests/exports/{roundtrip,reference}`) pass their own dirs — unaffected by a deck-vs-pdf-only restructure.

## Decisions

- Diffs are organized phase-first, deck-second: `diffs/<phase # | one-off>/<slide deck>/` holds the diff PNGs.
- Runs outside a phase get a one-off name in place of the phase number.
- Html output and reference pngs are separate top-level trees, outside `diffs/`.
- (Naming of the two sibling trees, DIFF-REPORT placement, capture/witness-pdf homes: left to the plan.)
