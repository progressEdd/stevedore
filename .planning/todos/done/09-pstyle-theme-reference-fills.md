---
name: pstyle-theme-reference-fills
captured: 2026-12-02
what: "shapes styled only via p:style/fillRef/lnRef theme references render invisible — resolveFill/resolveLine read only spPr/a:ln fill elements; nothing in extract/src parses p:style or the theme fmtScheme"
severity: low
context: "Found during phase-05 research (05-RESEARCH.md Q2, decision 11 banked it): latent correctness gap with zero instances in the reference deck — its rules carry explicit a:ln gradient fills. A synthetic probe verified a p:style-only shape emits fill=none and no stroke. theme.js documents fmtScheme: null // parsed lazily in 01-04 but grep shows zero consumers. Any deck whose layout/shape styling rides the theme matrix renders blank."
files:
  - extract/src/pptx/fill.js
  - extract/src/render/shape.js
  - extract/src/pptx/theme.js
---

## Problem

`resolveFill`/`resolveLine` (`extract/src/pptx/fill.js`) resolve fills and strokes only
from `spPr`/`a:ln` elements. Shapes whose styling comes solely from `p:style`
(`a:fillRef`/`a:lnRef`/`a:fontRef` theme-matrix references) get `fill="none"` and no
stroke — invisible output. The theme's `fmtScheme` is never parsed (documented as
lazily parsed, zero consumers).

## Solution

Not stated; implies: parse `p:style` refs, resolve `fillRef`/`lnRef` indices through
the theme `fmtScheme` (matrix + line styles), and merge them as the lowest-priority
layer under explicit `spPr`/`a:ln` fills per OOXML precedence. Verify with a
synthetic fixture (a `p:style`-only shape asserting a visible themed fill) extending
the phase-04/05 fixture suite pattern.

## Research

- Probe-verified on the post-#104 engine (05-RESEARCH.md Q2): synthetic shape with
  only `p:style` refs → `fill="none"`, no stroke, invisible.
- This deck escapes the gap (rules carry explicit `a:ln` gradient fills); severity
  low for current corpora, correctness-relevant for theme-styled decks.
