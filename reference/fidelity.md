# Fidelity — what renders fully, what is approximated, what is deferred

Paths on this page are relative to the skill root. The parity target is
PPTX2HTML's feature set, staged across phases: every deferred row below is a
candidate for a later phase, and the diagnostics channel
(`reference/usage.md`) names each one at conversion time.

## Tier table

| Tier | Feature | Notes |
|---|---|---|
| Fully rendered | Text + full placeholder inheritance chain (master → layout → slide), runs, fields, links, lists, autofit, vertical-text variants | Semantic HTML markup (`pp-slide`, `pp-shape`, real `<li>`, `<a>`, `<span>` elements) — not a canvas of positioned bytes. Placeholder **geometry** inheritance included (slide → layout → master, exact (type, idx) match first with type-only fallback — decision 9). |
| Fully rendered | Fills: solid, gradient, pattern; no-fill | Inline SVG `<defs>` per slide. Gradients on degenerate (zero-extent) shapes convert to `userSpaceOnUse` — full-bleed gradient rules paint (06-02). |
| Fully rendered | 40+ preset geometries | Full path data emitted via the preset geometry path engine; round-corner-family `avLst` adjustment names render the authored corner set (06-04). Arrow-family presets read `avLst` per OOXML semantics — adj1 = stem thickness, adj2 = head length — oracle-checked against the vendored ECMA table across an adj matrix (07-02). |
| Fully rendered | Pictures, including crop and SVG blips | Inlined as data URIs — the output file is self-contained. |
| Fully rendered | Tables | Merged cells, borders, tableStyles banding. |
| Fully rendered | Groups and connectors | Group child transforms composed. |
| Fully rendered | Speaker notes, p14 sections, hidden-slide flags | Rendered as metadata in the output; `render/export-slides.mjs` excludes hidden slides from default capture (`.pp-slide:not([hidden])`, one stderr line names the skips, NN.png numbering pairs with the PDF witness — 07-01). |
| Fully rendered | Timing and transitions | Parsed and embedded as per-slide JSON data in the HTML — recorded, not played. |
| Fully rendered | Custom geometry (`custGeom`) path space | Declared `a:path` w/h normalizes into the px extent — the path fills its box (06-04); empty path w/h stays raw. |
| Fully rendered | Line dash presets (`prstDash`) | Preset dash ratios scale with the stroke width (06-02). |
| Fully rendered | Shape style references (`p:style`) | fillRef/lnRef resolve through the theme fmtScheme as the lowest layer of the fill cascade — no silent gap (06-05). |
| Approximated | Charts | Rendered as minimal SVG from the **cached** values stored in the pptx (not recomputed from the workbook). |
| Approximated | Exotic preset geometries | Not in the preset set → bounding-box rectangle. bentConnector3 and the reference deck's census presets are real paths (05-03). |
| Approximated | Compound lines | Simplified to single-stroke. |
| Approximated | Scatter charts | Plotted by rank, not by value axis. |
| Approximated | Vertical-text variants | vert/vert270/eaVert/mongolianVert map to writing-mode; WordArt stacked modes approximated (upright stacking). |
| Approximated | Line spacing (a:spcPct) | Mapped against the 1.2 NATURAL_LINE constant — font-metric ratios only; the half-leading model's CONTENT_AREA input is 1.0 (06-03). Residual drift under font substitution is the documented floor. |
| Approximated | Text placement (anchoring, tight boxes, list markers) | ctr/b boxes compensate the modeled half-leading; tight boxes clamp overflow at a font-metric ratio; bullet markers hang at the authored box edge (scoped ul/ol reset) — all 06-03. Residual: the substituted font-metric floor. |
| Deferred | EMF/WMF images | Placeholder emitted; `unsupported` diagnostic. |
| Deferred | TIFF images | Placeholder emitted; `unsupported` diagnostic. |
| Deferred | EOT embedded fonts | Placeholder; text renders in fallback fonts. |
| Deferred | SmartArt layout engine (without a pre-rendered drawing) | When the deck carries a pre-rendered `dsp` drawing it is used; otherwise placeholder fallback. |
| Deferred | Animation playback | Timing data is embedded as JSON (see above) but not animated. |
| Deferred | 3D effects | Not rendered. |

## How to read a diagnostic against this table

- `approx` → the row is in the Approximated tier: it rendered, simplified.
  The output is complete; report it in one sentence and move on.
- `unsupported` → Deferred tier: placeholder emitted, `--strict` will flag it.
- `missing` → the deck referenced a part that is not in the package; tolerated.
- `error` → a part failed to load; check whether the content matters.

Nothing in the Deferred tier blocks conversion — the converter's contract is
to always produce a complete, viewable HTML deck and *tell you* what was
tiered down.

## Font substitution note

Local renders use browser-available fonts (no installs, no embedding —
phase-05 decision); the ground-truth PDF is itself a substituted render, so
pixel-exact text was never the contract; image-diff thresholds sit above the
measured floor.

## Export-side note (07-03)

The vendored `dom-to-pptx` export leg clips off-slide shapes: items fully
outside the slide bounds are dropped, partially-outside items are clamped to
the bounds, and one warning per slide names the counts (surfaced through the
CLI into the round-trip log). The fix lives only on this repo's phase branch
(`vendor/dom-to-pptx/VENDORED.md` records the divergence; upstream fork sync
deferred). No exported shape exceeds the slide — FR-04 fixture-asserted.

## Footer band note

The footer band and page-number corner are accepted drift (phase-05
decision 9): the PDF renderer's own footer paint is not the target. The
reference deck's footer rule emits its authored `a:ext` width verbatim
(geomOf reads the extent — no fallback constant); where the PDF's own
render stops ~140 px short of the authored full-bleed width, the tail is
accepted drift per the pre-signed phase-06 decision 5 — pending review's
authored-extent confirmation (cx="12192000" expected), never a tuned
constant.
