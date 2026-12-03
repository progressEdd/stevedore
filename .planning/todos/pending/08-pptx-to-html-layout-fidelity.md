---
name: pptx-to-html-layout-fidelity
captured: 2026-12-02
what: "pptx→html fidelity gaps vs the ground-truth PDF after phase 04's defect fixes: layout/master placeholder geometry not inherited (footer/brand elements pile at the origin), layout decoration rules dropped, rotated text rendered horizontal, chevron glyph misalignment inside grouped shapes"
severity: high
context: "Post-PR-104 comparison of the real deck (27 slides; addressed only via $REFERENCE_DECK per phase-04 CONTEXT decisions 2/6) converted with the fixed extractor, rendered to per-slide PNGs with render/export-slides.mjs, and compared page-by-page against the PDF export (decision 3 ground truth; 26 pages — hidden slide 27 has no counterpart by design). Phase 04's three defects are confirmed fixed (no phantom prompt text, no layout-XML-as-image, notes toggle present); what remains is layout-geometry fidelity. Comparison artifacts live in the gitignored internal-tests area, filed by phase version (deck-vs-pdf/p04/: html/*.png + conversion.html — the post-PR-104 state this todo captured; deck-vs-pdf/pdf/: ground-truth pages; re-filed from the flat layout at phase-05 review)."
files:
  - extract/src/pptx/slide.js
  - extract/src/render/context.js
  - extract/src/render/slide.js
  - extract/src/render/shape.js
---

## Problem

With the phase-04 defect fixes in place (PR #104), the conversion is content-complete —
backgrounds, gradients, images, text, colors, and most shapes match the ground-truth PDF
closely (slides 10, 17, 26 are near-identical apart from the items below). Four gap
classes remain, reproducible on every affected slide:

- **Placeholder geometry not inherited (worst)** — elements positioned by layout/master
  placeholder inheritance render at the origin (0,0) instead of their inherited spot:
  the "Page N" footer piles on the top-left corner, and the interior-page EY logo
  picture placeholder is missing entirely (title slide's logo, which is in the
  background image, shows fine). The bottom-left "AI-Native Build Principles" footer
  renders at roughly the right spot but without the page number beside it.
- **Layout decoration shapes dropped** — the gradient title-underline rule and the
  bottom footer rule lines (thin purple/yellow borders) are absent on every content
  slide. These are non-placeholder shapes in the layout layer; suspect they fall
  outside the walk/render path (or are caught by the phase-04 placeholder suppression).
- **Rotated text horizontalized** — vertical text boxes (e.g. the "Capability" axis
  label on the pattern-ladder slide, `vert`/`rot` in the xfrm/bodyPr) render as
  horizontal text, overlapping neighboring shapes instead of running along the axis.
- **Chevron/glyph alignment inside groups** — in the flow band (Passenger case › AI
  classification › Team or human review), the yellow chevron shapes render at wrong
  offsets, overlapping the band text rather than sitting between items.

Minor tier (fix opportunistically, not gating): bullet indent/marker shape drift, slightly
tighter line-height in body text, small box-geometry offsets on diagram slides.

## Solution

Not stated; diagnosis implies: inherit placeholder geometry from layout/master when the
slide-level shape has no xfrm (or `ph` with no explicit position); walk and render
non-placeholder decoration shapes from the layout layer; honor `bodyPr` vertical-text
modes and xfrm `rot` on text boxes; fix group/child-shape offset math for the chevron
case. Verify with the synthetic-fixture pattern from phase 04 (committed fixtures +
`$REFERENCE_DECK` manual gate), comparing renders to the PDF ground truth.

## Research

- Comparison method: `$REFERENCE_DECK` → `extract/pptx-to-html.js` (PR #104 head,
  `ad76926`) → single-file HTML → `render/export-slides.mjs --selector
  '.pp-slide:not([hidden])'` → 26 PNGs; PDF ground truth → `pdftoppm -png -r 96` →
  26 PNGs; read side-by-side (samples: 1, 3, 10, 17, 26 + the full exported set on disk).
- Origin pile-up affects exactly the elements the PDF places in the footer band
  ("Page N", brand logo) — consistent with placeholder-inheritance being unimplemented
  (slide.js layer walk emits shapes; a placeholder with no own xfrm has no position to
  render from → defaults to 0,0).
- The hidden slide 27 renders with `data-hidden="true"` and is correctly excluded from
  the comparison set (decision 4: render + flag; PDF skips hidden slides).
