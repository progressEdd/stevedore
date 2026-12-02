# Phase 04 conversion-fidelity Context

**Gathered:** 2026-12-02 — via `/skill:define` grilling

**GitHub parent:** #86

## Goal

Deliver the 2 pending todos: selectively adopt marp-to-editable-pptx fidelity ideas into the dom-to-pptx round-trip, and fix the pptx-to-html conversion defects (layout-as-image, phantom placeholder text, invisible notes).

## Decisions

| # | Question | Decision | Why | Issue |
|---|---|---|------|
| 1 | Marp adoption scope? (todo 06) | Selective, not wholesale — keep our font embedding (`fntdata`), animations/transitions/notes/video media, byte-exact media embed; take their text-metric compensation, measured-line preservation, and verification architecture | They lack the levers we have; we lack the metrics discipline they have | #87 |
| 2 | Fixtures in version control? (todo 07) | Local conversion fixtures (source decks, reference PDFs, outputs) stay out — gitignored | Ground-truth decks are heavyweight and rights-bearing | #88 |
| 3 | Ground truth for the defect fixes? (todo 07) | A PDF export of the source deck (slides only, no notes pages) | PDF export is the intended render's truth | #89 |
| 4 | Hidden-slide emission? (todo 07) | Correct as-is (render + flag; PDF-export mismatch by design) — do not reopen | Verified correct against the source PPTX | #90 |
| 5 | How do notes surface in single-file output? | A toggle — small control reveals the already-extracted hidden `pp-notes` asides; deck stays clean by default, matching split mode's ✎ flag | Notes are facilitator material; the deck stays presentation-first | #91 |
| 6 | Regression strategy for the extract defect fixes? | Synthetic minimal fixture decks committed in-repo (layout-background rIds, placeholder prompt text, hidden slides, notes) driving automated tests, plus the real gitignored deck as a final manual md5-verified re-run | Real decks stay out of VCS (todo 07 decision); synthetic fixtures are tiny, rights-free, and CI-runnable | #92 |
| 7 | What shape does the marp adoption take? | A second, switchable export engine: vendor marp-to-editable-pptx's native pipeline as engine B (Phase 02 pattern — fork under progressEdd, MIT-attributed, vendored), wired into `export/` with dom-to-pptx as the byte-stable default. Engine B must emit **editable native elements** (per-line text boxes, native shapes/images) — never a flat-image deck; raster only as targeted per-element fallback | Techniques arrive working as a coherent unit (profiles, measured lines, typed IR, contract tests); our fork stays clean; per-deck engine choice matches the asymmetric feature sets. Supersedes todo 06's "into our dom-to-pptx round-trip" carrier — selectivity kept, carrier changed | #93 |
| 8 | Which decks must engine B accept this phase? | Both: Marp decks near-native + a generic `.slide`/`.pp-slide` adapter so engine B also eats stevedore's own extract output; research sizes the adapter before the planner commits tasks (can slip to a later wave if Marp-coupling runs deep) | Per-deck engine switching becomes real for our own decks; LAND.E itself is a Marp deck, so engine B is immediately exercised by the canonical round-trip | #94 |
| 9 | Their raster fallbacks (CSS-filtered backgrounds, Mermaid foreignObject SVGs, overflow-clipped images) — in phase? | In-phase, port all three | Our real deck corpus is Marp decks — exactly where those fallback patterns occur | #95 |
| 10 | Image-part guard on `RenderContext.url()` beyond the rId-resolution fix? | Yes — guard + diagnostic: verify the resolved part is an image part (content type) before building a data URI; non-image parts are skipped with a loud diagnostic | The original defect was completely silent — visible degradation beats invisible garbage, without making one bad element fatal to the whole conversion | #96 |
| 11 | Renderer-profile values? | Ship verbatim (their calibrated windows-powerpoint.json); recalibration is follow-up tuning | Nothing to calibrate against until engine B runs; recalibrating pre-flight is guesswork | #97 |
| 12 | Hidden `.pp-slide[hidden]` slides through engine B? | Interactive prompt on detection: ask how to export them — exclude / emit-as-hidden / emit-visible — defaulting to exclude; non-interactive invocations get the flag equivalent (`--hidden-slides=…`), same default | One policy can't fit every deck; the default (exclude) keeps output lean, and the prompt surfaces the choice only when it matters | #98 |

## Constraints

- Adoption is selective, not wholesale — our font embedder, animations, and media features are retained (todo 06 decision)
- Local conversion fixtures (source decks, reference PDFs, outputs) stay out of version control — gitignored
- A PDF export of the source deck is the ground-truth reference for the intended render; slides only, no notes pages
- Hidden-slide emission (render + flag) is correct as-is — do not reopen
- The real deck may be used **locally** for running tests and verification (e.g. the `paginate:hold` check, the final md5 re-run) — but neither its filepath nor any reference to the deck may appear in commits, documentation, or the planning folder. Plans and verify commands must address it via an environment variable (e.g. `$REFERENCE_DECK`), never a literal path or name
- Engine B output is editable native elements — a flat-image deck is not an acceptable engine B outcome; raster is per-element fallback only, where CSS cannot be expressed natively
- dom-to-pptx remains the default engine; its output stays byte-stable (Phase 03 doctrine) — the new engine never changes the default path's bytes

## Open questions

- (research) Mine marp-to-editable-pptx's ~83 ADRs (src/native-pptx/README.md) for failure modes relevant to vendoring/adaptation
- (research) Map the extension-extraction boundary: what of the native-pptx pipeline (generateNativePptx, walker IIFE bundling, profile selection) is extractable as a standalone engine
- (research) Census of their walker's Marp coupling (pagination → slide-number fields, `![bg]` layers, fragments, bespoke SVG) vs its generic DOM-walking core — sizes the `.slide`/`.pp-slide` adapter
