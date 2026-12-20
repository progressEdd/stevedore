# Vendored copy: dom-to-pptx

- Upstream: https://github.com/atharva9167j/dom-to-pptx (MIT — LICENSE in this dir, carried verbatim)
- Fork (git-history home): https://github.com/progressEdd/dom-to-pptx
- Integration branch vendored: stevedore-combined (off pin/puppeteer-23.11.1)
- Fork branches merged in:
  - pin/puppeteer-23.11.1 — off upstream tag v2.1.2; puppeteer pinned to
    23.11.1 in package.json (v2.1.2's sync ensureBrowser check is broken by
    puppeteer 25; the pin lives on its own fork branch so an upstream PR
    stays one-click)
  - fix/media-byte-embed — off v2.1.2; `<img>` embeds the browser-fetched
    ORIGINAL bytes via pptxgenjs `addImage({data})` (object-fit/position
    become geometry via `getObjectFitRect`, rounded corners keep the canvas
    fallback), `<video>` becomes a real media object via
    `addMedia({type:'video', data})` (mp4 part byte-exact, poster auto).
    Closes byte-exact media survival: raster, svg and mp4 all round-trip
    verbatim (plan 02-05, decision 9).
  - fix/gradient-svg-stop — off v2.1.2; generateGradientSVG extracts the
    first complete linear-gradient(…) by balanced parens (multi-background
    strings previously smeared "), linear-gradient(to top" into a
    stop-color attribute — slide 17's malformed image-17-2.svg) and skips
    non-color stops, bailing when <2 survive.
  - fix/font-design-viewport — off v2.1.2; capture viewport now defaults to
    the first slide element's own design rect (explicit --bw/--bh still
    wins). Decks sizing type against the viewport (Marp `@auto-scaling`,
    vw/rem themes) previously resolved every computed font size at the CLI
    default (slideWidth × 192 = 2560px for LAND.E) and exported sz at
    ~44–47% of the true design size. Closes VERIFICATION gap 2 (plan 02-FX2).
  - fix/pseudo-z-index — off v2.1.2; ::before/::after pseudo-element items
    sort by the pseudo's OWN computed z-index (pseudoSortKey in src/utils.js)
    instead of a hardcoded below/above-everything level. An overlay like
    .panel::after{z-index:2} previously sorted below any in-flow child with
    z-index >= 1 (.panel .img{z-index:1}), exporting the gradient overlay
    under the photo it visually covers — slide 17's half-panel gradients
    invisible in the round-trip. Closes VERIFICATION addendum #4 gap 7
    (plan 02-FX7).
  - fix/real-mono-typeface — off v2.1.2; getTextStyle maps a leading ui-*
    keyword family to a real font (resolveRealTypeface in src/utils.js;
    ui-monospace -> Consolas) before writing the run's <a:latin typeface>.
    font-family resolution is a browser concept — PowerPoint renders
    `typeface="ui-monospace"` with a proportional default, so code exported
    from decks using CSS keyword font stacks rendered proportionally. Closes
    VERIFICATION addendum #5 gap 10 (plan 02-FX9).
- Local deltas vs upstream v2.1.2: the union of the branches above
- Excluded from this copy: node_modules/, dist/ (built by scripts/setup-roundtrip.sh), lockfiles
- Synced: 2026-11-24 via scripts/vendor-sync.sh (02-FX9: fix/real-mono-typeface)

### 07-03 (phase 07-fidelity-residuals): off-slide clipping — vendor-direct

`clipItemsToSlide` chokepoint in `src/index.js` + per-slide warning +
`node-exporter.js` console forwarding (todo 14, FR-04). Landed directly on
this repo's phase branch; upstream fork sync (progressEdd/dom-to-pptx,
`stevedore-combined`) DEFERRED — record here until synced. Fixture:
`render/test/offslide-export.test.mjs`; canonical evidence: land-e slide 9.

### 07-FX1 (phase 07-fidelity-residuals fix loop): ancestor-clip-aware export — vendor-direct

`collect()` tracks the accumulated ancestor overflow-clip rect (computed
overflow non-visible → border-box rect, slide-inch space) and
`clipItemsToSlide` clips at the effective rect (slide ∩ ancestor) —
VERIFICATION gap 1 (FR-04 partial: land-e slide 9's y691–719 stray-ink band
survived the slide-bounds clip). Landed on this repo's phase branch; fork
sync DEFERRED as 07-03 records. Fixture: the ancestor-clip test in
`render/test/offslide-export.test.mjs`; canonical evidence: land-e slide 9.

### 07-FX2 (phase 07-fidelity-residuals fix loop): gradient-preserving clamp — vendor-direct — REVERTED

Attempted clamp-by-crop for image items (pptxgenjs `sizing:{type:'crop'}`,
`<a:srcRect>` relative to the authored w/h, `a:ext` = the visible box) to
retire VERIFICATION gap 2 (FR-04 partial: the 07-03 clamp resized land-e
slide 17's two .vs-side::after gradient overlays, 20.83% → 37.80%). The
crop landed and fired correctly (a:srcRect in slide17.xml; FR-04 held, 327
pairs / 0 off-slide) and improved slide 17 38.27% → 26.54%, but NOT the
≤ 21.0 restoration bar (baseline 20.83 / no-clip 20.81): the crop faithfully
expresses the post-07-FX1 EFFECTIVE clip (slide ∩ .vs-side ancestor rect,
authored 60 px above the visible box), which the no-clip control's native
slide-edge crop does not. REVERTED per the regression law (07-04 precedent);
the gap's alternative (drop-vs-clamp for fully-bleed decorations) is the
recorded follow-up. Fork sync remains DEFERRED as 07-03 records.

### 07-FX3 (phase 07-fidelity-residuals fix loop): border-area stroke alignment — vendor-direct

Uniform CSS borders render as the border AREA, not a stroke centered on the
border-box edge: the uniform-border shape rect insets by half the stroke
width, so the PPTX stroke covers exactly the CSS border's box — VERIFICATION
gap 1 (FR-04 partial: land-e slide 9's y691–692 panel-border strip, 1,168
red px at 1px stroke-render offset). Text/bg items keep the un-inset rect;
the pseudo-element and list-shape border paths are recorded follow-ups.
Landed on this repo's phase branch; fork sync DEFERRED as 07-03 records.
Fixture: the border-alignment test in render/test/offslide-export.test.mjs;
canonical evidence: land-e slide 9.

### 07-FX4 (phase 07-fidelity-residuals fix loop): a:srcRect crop RE-LANDED — vendor-direct

07-FX2's crop policy (clamped image items crop via pptxgenjs
sizing:{type:'crop'} / <a:srcRect>, authored w/h preserved) is re-landed by
reverting 07-FX2's revert (4c2fc8d): the revert's trigger — land-e slide 17
stuck at 26.54% vs the 20.81% no-clip control — was NOT the crop; it was the
roundtrip converter's broken srcRect->object-position math (the window
rendered shifted), fixed in extract/src/render/slide.js in the same plan
(07-FX4 Task 1 — this repo's code, not the vendor fork). Rotated images and
non-image items keep the resize clamp. VERIFICATION gap 2. Fork sync
DEFERRED as 07-03 records. Fixture: the gradient-bleed crop tests in
render/test/offslide-export.test.mjs; canonical evidence: land-e slide 17.
