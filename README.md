# deck image-diff net

**branch:** image-diff-net (forked from 00-experiments)
**created:** 2026-12-02
**phase:** 05-layout-fidelity — the comparison instrument of CONTEXT decision 7

A zero-dependency (stdlib-only) Python image-diff net: per-slide pixel
comparison of the pptx→html render PNGs against the ground-truth PDF page
PNGs, producing a per-page diff score, a per-page diff image, and a
markdown report that feeds the phase-05 review sign-off checklist. Human
sign-off stays the final judge.

## Run

    uv run --no-project python slide_diff.py --self-test   # codec self-test
    uv run --no-project python slide_diff.py               # baseline run (defaults below)

Defaults read the gitignored internal comparison home (four levels up):
`00-supporting-files/data/internal-tests/deck-vs-pdf/{html,pdf}` with
outputs in `…/deck-vs-pdf/diff`. Override with `--html-dir`, `--pdf-dir`,
`--out`, `--html-pattern`, `--pdf-pattern`, `--tolerance`, `--threshold`,
`--no-mask`, `--fail-over`. The notes-toggle corner (the 04-02 ✎ button)
is masked by default.

The PNG codec (decode: filters 0-4, color types 0/2/3/4/6; encode: RGB
filter 0) is embedded — no Pillow, no installs. Thresholds sit above the
measured font-substitution floor (the PDF itself is a substituted render;
the phase made the no-font-work call).
