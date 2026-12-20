---
name: hidden-slide-render-crash
captured: 2026-12-18
what: "render/export-slides.mjs crashes on any deck with a hidden slide — the default capture loop screenshots the display:none element and playwright times out (30s, exit 1, partial output); every gate runbook hand-passes --selector '.pp-slide:not([hidden])' instead"
severity: high
context: "Surfaced converting the scrambled-formatting fixture decks (4 decks, 1 hidden slide each, last position) and running the deck-vs-pdf diffnet: the plain documented invocation wrote 01-26.png then died on slide 27; the phase-05/06 gate runbooks already carry the same manual selector workaround (05-06-PLAN.md:164, 06-06-PLAN.md:111), so the class is real and recurring but the default path was never fixed."
files:
  - render/export-slides.mjs:125-153
  - render/SKILL.md
---

## Problem

The default capture loop (`render/export-slides.mjs:125` `locator(selector).all()` → `:152` per-element screenshot) includes hidden slides. The converter emits hidden slides with `data-hidden="true"` + the `hidden` attribute (`extract/src/render/document.js:32-40`; `display:none` via BASE_CSS), so playwright's `locator.screenshot()` waits for element visibility, times out after 30 s (`element is not visible`), and the run exits 1 with partial output — every slide before the hidden one already written. Any deck carrying a hidden slide hits this on the documented default invocation; the scrambled-formatting fixtures (1 hidden each) crashed all four first attempts. Split-mode decks don't hit it (the emitter opts out of the hidden attribute there), which is why it reads as intermittent.

## Solution

- Default the selector to visible slides: when the deck has any `[hidden]` `.pp-slide`, the auto-detect picks `.pp-slide:not([hidden])` (or the loop filters `[hidden]` elements) and prints one stderr line naming the skipped slide numbers — so NN.png numbering pairs with the PDF witness and PowerPoint's export convention, both of which exclude hidden slides.
- Optionally mirror the export capability's flag family (`export/html-to-pptx.sh:30` `--hidden-slides exclude|hidden|visible`, default exclude) for the include case; `--selector` stays as the escape hatch.
- Regression fixture in `render/test/` (STEVEDORE_CHROMIUM_PATH-gated, like export-ink.test.mjs): a `buildDeck` deck with a hidden slide → exit 0, PNG count = slides minus hidden.

## Research

- Repro (scrambled-formatting Day1): plain `node render/export-slides.mjs deck.html -o out/` wrote 01-26.png, then `locator.screenshot: Timeout 29996.551ms exceeded … element is not visible` on slide 27 (`<div class="pp-slide" data-hidden="true" hidden data-slide-index="27">`), exit 1.
- Workaround verified on all 4 fixture decks: `--selector '.pp-slide:not([hidden])'` → 26/18/16/16 PNGs at 1280×720; page numbering pairs 1:1 with the LibreOffice-rendered PDF witness pages (hidden excluded on both sides) — artifacts in `00-supporting-files/data/internal-tests/deck-vs-pdf/` (png/, pdf/, diff/, COMPARISON.md).
- Prior art in-repo: the phase-05/06 gate runbooks hand-pass the identical selector (`05-06-PLAN.md:164`, `06-06-PLAN.md:111`); the LAND.E deck also carries 1 hidden slide (`05-06-SUMMARY.md:101` asserts `data-hidden="true"` ×1) — every real-deck gate run needed it.
- The export capability already solved the same policy: `--hidden-slides exclude|hidden|visible` (default exclude, `export/html-to-pptx.sh:30`).

## Decisions

- Hidden slides stay excluded from the default capture — NN.png numbering must keep pairing with the PDF witness and PowerPoint's export convention (both exclude hidden slides).
- The `--selector '.pp-slide:not([hidden])'` escape hatch remains the documented workaround until the default is fixed.
