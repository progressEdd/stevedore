---
name: offslide-code-export
captured: 2026-12-18
what: "dom-to-pptx exports overflow-clipped code lines as off-slide text boxes — land-e slide 9's left code block carries ~60 12px line boxes at y134–935 (panel bottom 692, slide bottom 720), so the round-trip render paints ~28px of stray code text + line tints below the panel where the Marp reference clips at y691 ('the code blocks seem broken' in the land-e-tests exports)"
severity: medium
context: "Verified during the 2026-12-18 scrambled-formatting session when the broken code blocks were reported in 'the tests' (00-supporting-files/data/land-e-tests/): current master renders BYTE-IDENTICAL to the tracked exports (08–11 cmp-identical), so nothing regressed — the class has been in the canonical pair since phase 02, absorbed unnamed into DRIFT-BREAKDOWN row 09's Δluma 9.3 ('fixed') and only the per-line text model was deferred (decision 8)."
files:
  - vendor/dom-to-pptx/src/index.js:1239
  - vendor/dom-to-pptx/src/index.js:1154
---

## Problem

The export leg (vendored dom-to-pptx fork) walks DOM rects (`node.getBoundingClientRect()`, `index.js:1239`; per-line ranges `:1154`) and emits every code line as an absolutely-positioned text box — including lines the reference deck clips. On land-e slide 9 the left `pre` holds ~60 lines (~12.2px pitch = ~730px of content) inside a 595px-tall panel; the Marp reference renders only the visible portion (ink stops at the panel bottom y691), but the exported pptx authors TextBox 13…69 at y134–935 — roughly a third of the code block sits below the panel and ~215px below the slide's 720px bounds. stevedore then faithfully converts the authored boxes, so the round-trip render paints ~28px of stray code text + zebra line-tints below the panel (the 15.6K-px red block x42–626 y691–719 in the diffnet run; slide 9 = 12.41% flagged vs 5–8% for slides 8/10/11 whose code fits). `getBoundingClientRect` returns layout rects that ignore clipping by ancestors (the marp `svg[data-marpit-svg]` foreignObject and the theme's `pre{overflow:…}`/`::part(auto-scaling){max-height:529px}`), which is why the exporter never sees the clip.

## Solution

- On the fork (progressEdd/dom-to-pptx, own branch per repo convention): when exporting an element whose rect falls outside the slide's rendered bounds (the section's box), skip it (or clip the box to the visible extent) and log one exporter warning naming the slide + count — the reference deck's visible content is the contract.
- Belt-and-braces alternative on the converter side if the fork route stalls: `render/export-slides.mjs` already captures only the `.pp-slide` box, so the visual bleed is bounded; no converter change is required by the authored-data-as-truth doctrine.
- Regression coverage: a fixture HTML with a slide-fitting panel + a `pre` whose content overflows below the slide → exported pptx contains NO shapes with `top+height > 720` (assertable by walking the slide XML's xfrm offsets), and the round-trip re-render's diffnet score for that slide drops to the mono floor.
- Verify against the canonical pair: regenerate `land-e-slides.pptx` → `land-e-roundtrip.html` and re-run the diffnet; slide 9 should fall from 12.41% to the 5–8% band of its siblings, and the y691–719 stray ink disappears.

## Research

- Byte-stability check (2026-12-18, master @ d600d94): re-rendered `land-e-roundtrip.html` slides 08–11 with `render/export-slides.mjs` — cmp-identical to `tests/exports/roundtrip/{08..11}.png`; the class is in the tracked canonical pair, not a regression.
- Diffnet on the canonical pair (`slide_diff.py --html-dir tests/exports/roundtrip --pdf-dir tests/exports/reference`): slide 9 = 12.41% flagged; component analysis shows the 15,640px block x42–626 y691–719 (stray code area below the left panel) plus systematic thin red strips at the panel borders/edges (the todo-11 thin-stroke class, below) and thousands of mono-glyph micro components (the accepted mono font-substitution floor).
- Authored geometry: `land-e-slides.pptx` slide 9 left-column shapes — panel `roundRect x=36 y=97 w=597 h=595` (bottom 692, `a:ln 9525 #999999`), then TextBox 13 at y134.2 … TextBox 69 at y923.3 (12.2px each, x=47.9 w=558); slides 8/10/11 carry no boxes below y680 — only slide 9's code overflows. Our emitted HTML places them 1:1 (elements at x48 y679…935).
- Reference behavior: `reference/slides.html` slide 9's ink ends at y691 (46 line clusters, ~12px pitch); the Marp theme rules `pre{border:1px solid; line-height:1.15; overflow:visible}` + `::part(auto-scaling){max-height:529px}` and the `svg[data-marpit-svg]` foreignObject clipping bound what is visibly rendered — `getBoundingClientRect` ignores that clipping.
- Border half-pixel (co-observed, already banked): the panel's authored `0.75pt #999` border renders on our side centered at x35.5/y96.5 → 2–3 columns of ~#204 AA blend instead of the reference's crisp single #999 column — todo 11's thin-stroke-outline class, not a new capture.
- Existing records: DRIFT-BREAKDOWN row 09 is marked "fixed … Δluma 9.3" with the dark-theme claim refuted; the deferred list carries "per-line text layout on code slides (08/10/11) — structural to the html→pptx text model (decision 8)" — the off-slide overflow itself was never named anywhere.

## Decisions

- The reference HTML is the source of truth for the round-trip loop: content the reference does not visibly render (clipped/overflow-hidden) must not be exported as off-slide shapes — the fix belongs on the export leg (the dom-to-pptx fork), not the converter.
- The converter needs no change: it renders the authored pptx faithfully; authored-data-as-truth stands (the pptx is simply authored wrong for this class).
- No backfill of the tracked canonical pair: the exports are the phase-02 witness; regeneration happens when the fix lands (the DRIFT-BREAKDOWN regeneration pattern: fix round → regenerate → re-check).
