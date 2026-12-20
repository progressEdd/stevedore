---
name: bullet-hanging-indent
captured: 2026-12-19
what: "char/pic bullets are emitted as an inline marker span inside `padding-left:marL; text-indent:indent`, so the text starts right after the marker glyph (~12px) instead of at marL — day2 slide 3's bullet text sits at x=63 vs authored 76.3 (marL 252000 EMU + lIns 0) and the witness's x=78"
severity: low
context: "Found alongside the line-preset mirror during the PR #152 re-verification of day2 p3; a text-placement class in the 06-03 'list padding' family (the `ul` default reset landed, the hanging indent did not) — masked in the scores by the font floor."
files:
  - extract/src/render/text.js:254
  - extract/src/render/text.js:270
---

## Problem

`listItemHtml` (text.js:254) sets `list-style-type:none; padding-left:${marL}px; text-indent:${indent}px` — correct OOXML hanging-indent semantics for the block — but the marker is an inline `<span aria-hidden="true">▪ </span>` (text.js:270, char bullets; same shape for pic bullets), so the first line's text simply follows the marker's rendered width instead of starting at `marL`. The paragraph's `marL`/`indent` are honoured on paper, not in layout.

Day2 slide 3: `<a:pPr marL="252000" indent="-252000">` with `buFont Wingdings buChar="§"` in a shape at x=49.9px with `lIns="0"` → bullet at x≈50, text at x≈76.3. Deck: bullet 51–55, text from x=63. Witness: bullet 51, text from x=78. Scale: 69 slides / 212 hanging-indent paragraphs across the four scrambled-formatting decks (day1 25/92, day2 16/60, day3 14/32, day4 14/28) — every bulleted line is shifted left by `marL − marker width`.

## Solution

- Make the marker occupy the hanging zone rather than flow with the text: `display:inline-block; width:${Math.max(marL,0)}px; text-indent:0` on the marker span (and drop the trailing space), or use real `::marker`/`list-style-position:outside` with `padding-left:marL`. Pic bullets need the same width box.
- Fixture: a paragraph with `marL` 252000 / `indent` −252000 renders the marker at the block's left edge and the text at `marL` px (assertable on the li/marker markup; a paint-level check via the capture tool is the stronger form).
- Gate: re-run the 07-05 runbook; expect bullet-heavy pages to drop and no page to grow.

## Research

- Authored: `marL=252000` (26.46px), `indent=-252000`, shape off x=474927 EMU (49.86px), `bodyPr lIns="0"`.
- Emitted today (p07/html/day2.html): `<li style="list-style-type:none;padding-left:26px;text-indent:-26px;…"><span aria-hidden="true" style="font-family:'Wingdings', Calibri, sans-serif;…">▪ </span><span …>Tfem kuw yh…` — text ink x 63→827 vs witness 78→832 (ink bbox, day2 p3).
- Scratch probe on 2026-12-19 (inline-block marker of width marL, stacked on the line-preset fix, day2 only): text ink x 77→842 on p3 (matches the authored 76.3 / witness 78); deck-wide −6,241 px, 12 pages improve (p7 −1,193 → 9.01 FLAGGED → 8.87 ok; p12 −1,172; p5 −799; p11 −694), 6 pages |Δ| ≤ 50 px, none grow; day2 mean 9.94 → 9.90, flagged 13 → 12. On p3 itself only −210 px because the glyph-level font drift remains.

## Decisions

- none
