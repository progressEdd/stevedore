# Roadmap: stevedore

## Overview

<One paragraph describing the journey from start to finish.>

## Next up

**Phase 05: layout-fidelity** (minted from banked todo 08 `pptx-to-html-layout-fidelity`)

## Phases

- [x] **Phase 01: pptx-to-html** — an agent skill that converts `.pptx` decks to HTML — our own implementation (PPTX2HTML as reference), living on a clean `stevedore` branch, consumed via git subtree
- [x] **Phase 02: roundtrip-fidelity** — fix the LAND.E round-trip (images, media slides, formatting drift) with per-slide PNG export built into the flow
- [x] **Phase 03: master-capabilities** — deliver the 2 promoted todos: master capability folders, multi-format export
- [x] **Phase 04: conversion-fidelity** — deliver the 2 pending todos: vendor marp-to-editable-pptx as a switchable editable-elements export engine, fix the pptx-to-html conversion defects
- [ ] **Phase 05: layout-fidelity** — fix the pptx→html layout-geometry gaps vs the PDF ground truth: placeholder geometry inheritance, layout decoration shapes, rotated text, grouped-shape offsets

## Phase details

### Phase 01: pptx-to-html

- **Goal:** Deliver an agent skill (the inverse of dom-to-pptx) that converts `.pptx` files to HTML, as our own implementation informed by PPTX2HTML — living on a clean `stevedore` branch (README + `src/` only), distributed via git subtree, no npm packaging.
- **Depends on:** nothing
- **Requirements:** from grilling
- **Success criteria** (what must be TRUE):
  1. A command runnable from the skill converts a `.pptx` file to an HTML rendering of the deck
  2. The skill is consumable by git subtree and starts running without npm packaging
  3. The conversion code is our own implementation, not vendored PPTX2HTML source

Plans:
- [x] 01-01: Zero-dep foundation — ZIP reader, XML light DOM, OPC package
- [x] 01-02: Minimal end-to-end pipeline — model, renderer, CLI
- [x] 01-03: Styling engine — theme, colors, fills, geometry
- [x] 01-04: Text engine, media, groups
- [x] 01-05: Tables, charts, SmartArt
- [x] 01-06: Timing JSON, notes, --split mode
- [x] 01-07: Round-trip verification + hardening
- [x] 01-08: Skills layer, examples, subtree proof, README + credits

### Phase 02: roundtrip-fidelity

- **Goal:** Fork PPTX2HTML and dom-to-pptx under progressEdd and assemble them with our own pptx→html engine into one combined repo in stevedore (wave 1), then make the LAND.E round-trip visually faithful end-to-end — re-run from `reference/slides.html`, all 20 slides exported as PNGs (media slides included), per-slide drift breakdown with each drift fixed or explicitly deferred.
- **Depends on:** Phase 01
- **Requirements:** from grilling (consolidates pending todos 01–03: roundtrip-images-formatting, roundtrip-rerun-image-export, reference-vs-generated-breakdown)
- **Success criteria** (what must be TRUE):
  1. Stevedore contains both forked codebases (MIT-attributed, our changes applied) and the whole round-trip runs from it — one setup script, no /tmp scratch cloning
  2. The round-trip flow exports a PNG per slide (all 20) — export tooling in stevedore's scripts/ — so comparison never requires opening the pptx
  3. Media slides survive the loop: present in the export, rendering in the output HTML (re-run on `reference/slides.html` comes first — may reframe this as a staging artifact)
  4. The generated pptx, opened in PowerPoint, looks like the reference HTML
  5. Comparator passes with its images metric redefined to survival counting — 15/15 source media files present in the round-trip output — and every drift in the per-slide breakdown is fixed or explicitly deferred per the agreed policy

Plans:
- [x] 02-01: Fork + vendor — dom-to-pptx and PPTX2HTML forked under progressEdd, vendored into stevedore with MIT provenance, setup-roundtrip.sh + roundtrip.sh, loop proven from a clean checkout
- [x] 02-02: Fix the mergeProps cascade inversion (text.js first-set-wins) + regression tests + suite sweep
- [x] 02-03: Deterministic per-slide PNG export — scripts/export-slides.mjs via playwright on nix chromium, 1280×720, wired into roundtrip.sh, proven 20+20
- [x] 02-04: Comparator images gate → media survival counting (byte-exact 15/15; raw counts report-only)
- [x] 02-05: Re-run from reference/slides.html, gap census, converter-side video rendering, dom-to-pptx fixes as fork branches + vendor sync, defer valve
- [x] 02-06: Canonical artifacts on progressEdd (pptx + HTML + 40 PNGs), DRIFT-BREAKDOWN.md all 20 slides, user sign-off package

### Phase 03: master-capabilities

- **Goal:** Deliver the 2 promoted todos: master capability folders, multi-format export.
- **Depends on:** nothing
- **Requirements:** none recorded — promoted from todos
- **Success criteria** (what must be TRUE):
  1. restructure the master branch with shippEdd-style capability folders — extract (pptx→html), export (html→pptx), render (deck→PNG) — with verification machinery (compare/audit/roundtrip) in a top-level scripts/
  2. export whole decks to PDF and PNG at any requested resolution (currently PNG-only, hardcoded 1280×720)

Plans:
- [x] 03-01: Restructure master into shippEdd-style capability folders — extract/render/export + top-level scripts machinery, clean break, ESM+gitignore landmines defused, witness byte-stability proof
- [x] 03-02: Multi-format render — `--scale` (any resolution via deviceScaleFactor + natural-size viewport tracking) + `--pdf` (zero-dep IDAT-passthrough bundler, 540pt × aspect pages), defaults byte-stable
- [x] 03-FX1: fix round-1 verification gaps — render/README byte-stability doctrine aligned to the exporter header; SCALE2 stochastic caveat recorded on 03-02-SUMMARY

### Phase 04: conversion-fidelity

- **Goal:** Deliver the 2 pending todos: vendor marp-to-editable-pptx's native pipeline as a second, switchable export engine emitting editable native elements (renderer profiles, measured line boxes, verification architecture; dom-to-pptx stays the byte-stable default), and fix the pptx-to-html conversion defects (slideLayout XML embedded as image, phantom master/layout placeholder prompt text, invisible speaker notes in single-file output).
- **Depends on:** nothing
- **Requirements:** from grilling (consolidates pending todos 06–07: adopt-marp-pptx-ideas, pptx-conversion-defects)
- **Success criteria** (what must be TRUE):
  1. The two extract defects are fixed: blip `r:embed` rIds resolve against the rels of the part the shape was walked from (no slideLayout-XML data-URI images), and master/layout placeholder prompt text is never rendered as slide content
  2. Speaker notes are surfaced in single-file output (pane or toggle) rather than hidden-only
  3. The export path offers engine selection: dom-to-pptx (default, byte-stable, keeps font-embedding/animations/media) and the vendored marp engine emitting editable native elements — per-line text boxes, native shapes and images, never a flat-image deck

Plans:
- [x] 04-01: Layer-faithful relationships in the extract walker — relsPart threading, image-part guard, placeholder suppression + synthetic fixture suite
- [x] 04-02: Notes toggle in single-file output + real-deck re-verification gate ($REFERENCE_DECK) + LAND.E witness byte-stability
- [x] 04-03: Vendor marp-to-editable-pptx v1.4.1 as engine B — progressEdd fork, curated subset, ADR-79 build wiring, CI-faithful contract gates
- [x] 04-04: Engine selection in export/ + the .pp-slide adapter + hidden-slide policy (prompt/flag, default exclude)
- [x] 04-05: Engine B proofs — native-elements auditor, roundtrip.sh --engine, canonical LAND.E loop, docs

### Phase 05: layout-fidelity

- **Goal:** Close the pptx→html layout-geometry fidelity gaps found against the ground-truth PDF after phase 04's defect fixes — placeholder geometry inherited from layout/master, layout decoration shapes rendered, rotated/vertical text honored, grouped-shape child offsets fixed.
- **Depends on:** Phase 04 (rides its defect fixes and `$REFERENCE_DECK` gate; render/compare machinery from 02–03)
- **Requirements:** from grilling (consolidates banked todo 08: pptx-to-html-layout-fidelity)
- **Success criteria** (what must be TRUE):
  1. Shapes positioned by layout/master placeholder inheritance render at their inherited positions — the "Page N" footer and interior-page logo placeholder no longer pile at the origin (logo present, page number beside the footer text)
  2. Non-placeholder layout decoration shapes render on content slides — the gradient title-underline rule and bottom footer rule lines present
  3. Vertical/rotated text (bodyPr `vert`, xfrm `rot`) renders along its axis instead of horizontalized
  4. Grouped-shape child offsets are correct — the flow-band chevrons sit between band items, not overlapping them
  5. Verified with the phase-04 pattern — committed synthetic fixtures plus the `$REFERENCE_DECK` manual gate compared page-by-page against the PDF ground truth; minor-tier drift (bullets, line-height, small box offsets) fixed opportunistically, not gating

Plans:
- [x] 05-01: Degenerate-viewBox restoration + capture-instrument clean-up (wave 1)
- [x] 05-02: Placeholder geometry inheritance — pure slide → layout → master (wave 2)
- [x] 05-03: EMU-domain group math + connector preset geometry (wave 3)
- [x] 05-04: bodyPr chain merge, natural line-height, bullet markers, vertical-text mapping (wave 4)
- [x] 05-05: The image-diff net — zero-dep Python pixel-compare on the experiments track (wave 1, parallel)
- [x] 05-06: Ship-time regression sweep, witness re-baseline manifest, reference-deck sign-off package (wave 5)

## Progress

| Phase | Plans complete | Status | Completed |
|-------|----------------|--------|-----------|
| 01 `pptx-to-html` | 8/8 | Shipped | 2026-11-20 |
| 02 `roundtrip-fidelity` | 6/6 | Shipped | 2026-11-24 |
| 03 `master-capabilities` | 3/3 | Shipped | 2026-11-25 |
| 04 `conversion-fidelity` | 5/5 | Shipped | 2026-12-02 |

<!--
Conventions:
- Integer phases (1, 2, 3) are planned work; decimal phases (2.1) are urgent insertions.
- Phase numbering never restarts; completed milestones collapse into <details> blocks.
- Only /skill:review (ship) ticks boxes or edits history here.
-->
