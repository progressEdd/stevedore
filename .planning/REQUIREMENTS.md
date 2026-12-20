# Requirements: stevedore

**Defined:** 2026-12-18

## v1 requirements (phase 07: fidelity-residuals)

| ID | Requirement | Phase | Status |
|-------|-------------------------------------------|---------|---------|
| FR-01 | Thin-stroke decorative outlines (frame, card/panel borders, rules, bracket) align with the PDF witness: the emission-side stroke pipeline is investigated, and if EMU→px rounding is the cause it is fixed (fractional stroke widths / half-pixel path alignment); reduction is measured against the p06 diff artifacts (page-1 frame, page-7 card row, page-6 bracket column pair); the accepted font-substitution floor stays accepted | 07-fidelity-residuals | Complete |
| FR-02 | Arrow-family presets read adj values per OOXML semantics (adj1 = stem thickness, adj2 = head length) in `arrow()` and `notchedRightArrow`; the rest of the arrow family is audited against the vendored PPTX2HTML preset table; rightArrow's head rear-corner slope is folded in; a non-default-adj fixture carries a paint-level proportion assert | 07-fidelity-residuals | Complete |
| FR-03 | `render/export-slides.mjs` completes with exit 0 on any deck carrying hidden slides: the default capture excludes `[hidden]` slides (NN.png numbering pairs with the PDF witness), one stderr line names the skipped slide numbers, `--selector` remains the escape hatch; a chromium-gated regression fixture asserts exit 0 and PNG count = slides minus hidden | 07-fidelity-residuals | Complete |
| FR-04 | The export leg no longer authors off-slide shapes: `vendor/dom-to-pptx` skips or clips elements whose rect falls outside the slide bounds and logs one exporter warning naming slide + count; a fixture asserts no exported shape has `top+height > 720`; the canonical pair round-trip regenerates and land-e slide 9 falls from 12.41% flagged into its siblings' 5–8% band with the y691–719 stray ink gone | 07-fidelity-residuals | Complete |
| FR-05 | The live deck-vs-pdf gate runs on the scrambled-formatting decks (`00-supporting-files/data/internal-tests/scrambled-formatting/`, Day1–4): captures complete on every deck, hidden-slide page numbering pairs 1:1 with PDF witness pages, and no page is newly flagged beyond the accepted font-substitution floor | 07-fidelity-residuals | Complete |

## Deferred (v2+)

- <REQ-NN>: <requirement> — deferred because <reason>
- Fork sync of the todo-14 vendor fix to `progressEdd/dom-to-pptx` — deferred because the user chose vendor-direct; sync is a separate follow-up

## Out of scope

| Feature | Reason |
|--------------|--------------------------------------|
| <feature> | <why explicitly excluded> |

<!--
Conventions:
- Statuses: Pending → In progress → Complete | Blocked.
- IDs are <CAT>-<NN> (e.g. AUTH-01) once categories emerge; plain REQ-NN is fine to start.
- Every v1 requirement maps to exactly one phase; unmapped = roadmap gap.
- /skill:review verifies each requirement and flips its status to Complete.
-->