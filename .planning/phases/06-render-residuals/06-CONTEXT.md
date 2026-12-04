# Phase 06 render-residuals Context

**Gathered:** 2026-12-03 — via `/skill:define` grilling

**GitHub parent:** #125

## Goal

Close the two banked render-fidelity todos (09 `p:style` theme-reference fills, 10 the nine residual gap classes) so the deck renders faithfully — every authored paint actually paints — verified against the PDF witness.

## Decisions

| # | Question | Decision | Why | Issue |
|---|-----------------------------------|-------------------|---------------------------|
| 1 | Phase scope? | Both pending todos — 09 `pstyle-theme-reference-fills` + 10 `deck-render-residual-gaps` (all nine classes) | the minting directive: "make the pending todos our next phase" | #126 |
| 2 | Ship gate — what must be TRUE? | All nine classes + todo 09 closed with committed fixtures, **and** the `$REFERENCE_DECK` manual gate re-run gates on region-level per-class outcomes (rules/logo/badge paint, page-14 collisions gone); the floor-dominated mean diff score stays advisory | phase 05's escape was markup-asserts-pass-while-pixels-fail — the gate must look at paint, not emitted words | #127 |
| 3 | Text-metrics depth? | Pragmatic per-class compensations at emission — half-leading nudge for anchored text, metrics-aware line-height + box clamp for tight boxes, `ul` reset; glyph-row fixtures guard each | cheapest path that still meets the Q1 gate without re-engineering the text renderer 05-04 just got right | #128 |
| 4 | Paint-level regression home? | A paint gate in the `render/` capability (fixture HTML → chromium capture → pixel assert), one fixture per gap class (~10, never per-instance); `extract/` stays zero-dep and untouched | the browser lives where the browser already lives; keeps extract's suite fast and class-level coverage is what would have caught the phase-05 escape | #129 |
| 5 | Footer rule: authored full-bleed (1280) vs PDF's 1140 — which is target? | Authored OOXML is the target — emit 1280; executor first verifies the authored `a:ext` by unpacking the layout XML (python3 zipfile); if truly full-bleed, the 140 px tail is accepted drift (decision-9 footer-band frame) | the deck is the source of truth; the PDF was only ever a visual comparison, not ground truth for authored values | #130 |
| 6 | Font-metrics source for text compensations? | Model constants — extend the `NATURAL_LINE = 1.2` family (optionally one ratio per face class: mono/serif/sans); no font-file parsing or metrics tables | OOXML declares no ascent/descent; model ratios are deck-agnostic and satisfy the scaling guard's spirit | #131 |

## Constraints

- Ship evidence is region-level paint outcomes on the real deck, never the mean diff score
- Compensations must be computed from declared OOXML metrics (font size, `lnSpc`, insets, authored box height) plus deck-agnostic model constants (the `NATURAL_LINE` family) — never hardcoded pixel constants tuned to this deck (user's scaling guard)
- **The .pptx deck's authored data is the source of truth; the reference PDF is a visual comparison witness** — where they conflict on an authored value, emit the authored value and record the divergence as accepted drift (the PDF still witnesses *placement* for classes the file is silent on, e.g. text metrics)
- `extract/` stays zero-dependency — no browser/chromium devDependency enters the converter or its test suite
- Paint gates run in `render/` on the committed `export-ink.test.mjs` skeleton; the ship runbook must run them under `nix shell nixpkgs#chromium` (`STEVEDORE_CHROMIUM_PATH`) and review must check the skip count, not just the pass count
- Accepted residuals stay accepted: the font-substitution text-row drift (the ~8.8% mean-diff floor), the footer band / page-number corner — and, per decision 5, the footer rule's 140 px tail if the authored extent is confirmed full-bleed

## Open questions

- none — frontier is clear (research resolved the parked facts; residual unknowns live in 06-RESEARCH.md's Risks)
