# Phase 07 fidelity-residuals Context

**Gathered:** 2026-12-18 — via `/skill:define` grilling

**GitHub parent:** #139

**GitHub parent:** #139
**Landing branch:** master

## Goal

Deliver the four banked pending todos (11–14): thin-stroke outline offsets, the hidden-slide capture crash, the arrow-preset adj swap, and off-slide code export clipping — closing the remaining non-floor residual classes in the deck-vs-pdf gates and fixing the export leg's off-slide bleed.

## Decisions

| # | Question | Decision | Why | Issue |
|---|-----------------------------------|-------------------|---------------------------|
| 1 | Scope source | Phase 07 delivers all four pending todos (11–14) | User directive — consolidate the banked residuals | #140 |
| 2 | One phase or split (render vs export/tooling)? | One phase — all four ship together | They share the deck-gate verify loop (Q1: 1) | #141 |
| 3 | Todo 14 fix route: fork-branch + vendor sync vs vendor-direct vs converter-side | Vendor-direct — branch off master, fix `vendor/dom-to-pptx` on this repo's phase branch; fork sync deferred | User: "just branch off of master and fix on the vendor branch" | #142 |
| 4 | Todo 11 acceptance bar | Investigate + fix if the stroke pipeline rounds; measure against p06 diff artifacts (p1 frame, p7 card row, p6 bracket); whatever reduction lands is the win, font-floor residual stays accepted | Low severity, ~0.2–0.3% ceiling under the accepted floor | #143 |
| 5 | Landing branch | master | Default — grilling settles no deviation | #144 |
| 6 | Ship gate shape | Live deck gate IN scope — reference deck is `00-supporting-files/data/internal-tests/scrambled-formatting/` (Day1–4 pptx); no REFERENCE-DECK-SKIPPED skip path needed | User pointed at the deck; todo 11–13 forensics all ran on these decks | #145 |

## Constraints

- Model override in effect for this phase's runs: `maya/qwen4-35b-a3b` (`.pi/planning.json` models.researcher/executor/verifier) — temporary, per user request.

## Open questions

- none — frontier is clear
