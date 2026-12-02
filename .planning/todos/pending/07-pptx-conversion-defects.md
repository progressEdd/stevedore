---
name: pptx-conversion-defects
captured: 2026-12-02
what: "pptx-to-html conversion defects: speaker notes read as not captured; layout placeholder prompt text rendered as slide content; slideLayout XML embedded as an image"
severity: high
context: "Verified against the source PPTX and a PDF export of it: notes ARE captured (26/26 notes-carrying slides) but invisible in single-file output; real defects are master/layout placeholder prompt text rendered on every slide and slideLayout XML embedded as a full-bleed image; both reproduce byte-identically"
files:
  - .agents/skills/stevedore/extract/src/pptx/slide.js:125-145
  - .agents/skills/stevedore/extract/src/pptx/slide.js:319-340
  - .agents/skills/stevedore/extract/src/render/document.js:38-47
  - .agents/skills/stevedore/extract/src/render/context.js:9-15
---

## Problem

A deck converted via pptx-to-html rendered badly and the speaker notes read
as not captured. Verified against the source PPTX and a PDF export of it
(ground truth of the intended render), the output has three real defects:

- **Phantom placeholder text on every slide** — master/layout placeholder
  prompt text ("Click to edit Master title style", "Click to edit Master text
  styles / Second level / Third level…") is emitted as visible `pp-el` text
  elements. The reference PDF's 26 pages contain **zero** occurrences of
  "Click to edit" — PowerPoint never renders layout prompt text on real
  slides, so this is converter-introduced junk overlapping/polluting every
  slide.
- **slideLayout XML embedded as an image** — every slide carries a full-bleed
  1280×720 `<img class="pp-img" src="data:application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml;base64,…">`
  whose payload is the raw `p:sldLayout` XML — unrenderable in any browser, so
  the layout's background image is lost.
- **Speaker notes invisible** — notes ARE extracted (26 of 27 slides carry real
  facilitator notes in `<aside class="pp-notes" hidden>`), but single-file
  output has no notes pane or toggle, so they read as "not captured". (Split
  mode at least shows a ✎ flag in the index nav.)

Also observed, all verified correct/expected: the output has 27 slides vs the
reference PDF's 26 pages because slide 27 is hidden in the source
(`show="0"` in slide27.xml) and correctly flagged `data-hidden="true" hidden`
— PowerPoint's PDF export skips hidden slides; slide N ↔ PDF page N for 1–26.
Slide 26 has no notesSlide part in the PPTX — genuinely notes-less, so the
conversion's 26 notes is complete (slide 27 carries notesSlide26.xml). Footer
placeholders are emitted twice per slide (layout prompt copy + real copy).

## Solution

Not stated; the diagnosis implies three fixes:

- Resolve image `r:embed` rIds against the rels of the part the shape was
  walked from (layout/master), not the slide's `ctx.partName` — see root cause
  below. Consider also verifying the resolved part is an image part before
  building a data URI (`RenderContext.url` currently embeds any part with its
  package MIME).
- Suppress text shapes inherited from master/layout layers when the slide
  carries the matching placeholder (prompt text is never rendered content).
- Surface notes in single-file output (notes pane or toggle), or at minimum
  document that notes live in the hidden `pp-notes` asides.

Reproduction is deterministic: re-running the current tool on the source deck
regenerates the broken HTML md5-identically (see Research).

## Research

- **Source-deck verification** (184 parts: 27 slides, 26 notesSlides, 7
  layouts, 1 master) — every hypothesis confirmed:
  - Slide 27 is hidden: `show="0"` in `ppt/slides/slide27.xml`.
  - Notes are complete in the conversion: 26 notesSlide parts for 27 slides;
    slide 26 (layout5) has NO notesSlide relationship; slide 27 →
    notesSlide26.xml. The mapping is 1:1 by rels, and the captured asides
    carry the source text verbatim — including zero-width-space noise, which
    is authored in the source, not converter-introduced.
  - "Click to edit" text exists ONLY in slideMaster1.xml and slideLayouts
    1,2,3,4,6,7 — zero occurrences in any slideN.xml.
  - Layout usage: 25 slides → layout3, slide1 → layout2, slide26 → layout5.
  - **Bug mechanics, exact**: layout3's background picture is
    `<a:blip r:embed="rId2"/>`; in layout3's OWN rels rId2 →
    `../media/image3.jpeg` (a real image), but slide3's rels map rId2 →
    `../slideLayouts/slideLayout3.xml`. `imageOf` resolves the layout pic's
    rId against the SLIDE's rels → lands on the layout part →
    `RenderContext.url()` embeds it with its package MIME. Decoded the
    emitted data URI: payload is literally `<?xml …><p:sldLayout …`.
  - **Re-run reproduced byte-identically**: `node
    .agents/skills/stevedore/extract/pptx-to-html.js <deck> -o <out>.html` →
    exit 0, output md5 `a0810b33a1cb0c00d85a48845b57e3f6` == the original
    conversion's output. Diagnostics: only 85× `missing: shape without
    xfrm` — both real defects (layout-as-image, placeholder-text emission)
    are completely silent; no diagnostic fires for either.
- **Comparison method** — reference-PDF text extracted per page with
  pdfjs-dist 4.10.38 via bun (scratch install, ephemeral); output slides
  parsed by splitting on `<div class="pp-slide"` and reading
  `pp-el`/`pp-text` contents.
- **Slide↔page mapping** — output slide N ↔ PDF page N for N=1..26; the
  hidden slide 27 is flagged `data-hidden="true" hidden` at output line 8320
  and has no PDF counterpart.
- **Notes** — 26 of 27 slides carry `<aside class="pp-notes" hidden>` with
  real facilitator content; the notes-less slide is the one with no
  notesSlide part in the source. The reference PDF has no notes pages (0 hits
  for notes vocabulary across all 26 pages).
- **Placeholder text is converter-introduced** — 0 hits for "Click to edit"
  in the reference PDF.
- **Root cause of the layout-as-image bug** — `imageOf`
  (src/pptx/slide.js:125-145) resolves blip `r:embed` via
  `ctx.pkg.rels(ctx.partName)`, i.e. the *slide's* rels, for shapes walked
  from *any* layer. A layout background picture's rId (e.g. rId2) then hits
  the slide's own rels, where rId2 is the slide's slideLayout relationship →
  `RenderContext.url()` (src/render/context.js:9-15) embeds it as
  `data:<mimeOf(part)>;base64` → the observed slideLayout-XML data URI on
  every slide.
- **Root cause of the phantom text** — the layer walk
  (src/pptx/slide.js:2-9, 319-340) emits every shape from master spTree →
  layout spTree → slide spTree; layout/master placeholder prompt text and
  footer placeholders get emitted alongside (and duplicating) the slide's own.
- **Hidden-slide + notes machinery** — `decorateSlideHtml`
  (src/render/document.js:38-47) sets `data-hidden="true"` + `hidden` attr
  when `slide.hidden` (works — slide 27 proves it) and appends the notes
  aside always `hidden`; split-mode index nav adds a ✎ notes flag
  (src/index.js:91-99).

## Decisions

- Local conversion fixtures (source decks, reference PDFs, outputs) stay out
  of version control — gitignored.
- A PDF export of the source deck is the ground-truth reference for the
  intended render; slides only, no notes pages.
- Hidden-slide emission (render + flag, PDF-export mismatch by design) is
  correct as-is — do not reopen.
