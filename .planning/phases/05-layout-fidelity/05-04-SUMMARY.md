---
status: complete
duration: 5min
key-files:
  created:
    - none
  modified:
    - extract/src/pptx/text.js
    - extract/src/render/text.js
    - extract/test/lib/deck.mjs
    - extract/test/render-text.test.mjs
requirements-completed:
  - SC3 (vertical/rotated text: bodyPr chain merge, inherited vert, own-vert precedence, xfrm rot, upright wordArt mapping)
  - minor-tier text share, promoted gating (CONTEXT decision 5): natural line-height, bullet marker font/size/color
key-decisions:
  - "bodyPr merge is first-defined-wins per attribute, own txBody most specific, scanned own → layout ph → master ph; non-ph shapes (null phChain) merge nothing — a no-op by construction"
  - "NATURAL_LINE = 1.2 as a calibrated constant: OOXML spcPct is relative to the font's natural single line, not the font size; residual drift under font substitution remains the documented floor (CONTEXT decision 8)"
  - "wordArtVert/wordArtVertRtl map to writing-mode:vertical-rl + text-orientation:upright (closest CSS analog, per-glyph upright stacking) and keep an approx-once diagnostic — still honestly approximated"
  - "bullet buSzPct renders as a parent-relative percentage on the marker span — an approximation when runs set their own sizes (documented in code)"
deviations:
  - "gh-mirror progress calls were run from the main checkout root instead of the agent worktree root: the worktree carries no .agents/ or .planning/ (both untracked in worktrees), and the script resolves its state dir from git's toplevel; same script, same arguments, both task flips succeeded (issue #120) — never-block honored"
  - "REFERENCE_DECK env var unset: the optional real-deck smoke skipped cleanly (REFERENCE-DECK-SKIPPED), pending for /skill:review"
---

# Plan 05-04 Summary: bodyPr chain merge, natural line-height, bullet markers, vertical-text mapping

Layout/master placeholder `a:bodyPr` attributes now merge down the ph chain (first-defined wins), spcPct line spacing maps to the font's natural ~1.2 line height, bullet markers carry their own buFont/buSz/buClr styling, and wordArtVert* stack upright per glyph with an honest approx diagnostic — plus the `rot` fixture knob locking SC3's already-correct xfrm rotation in tests.

## Accomplishments

- `bodyPrOf(txBodyNode, ctx)` scans the shape's own bodyPr → layout ph → master ph per attribute (insets, anchor, wrap, vert, cols, autofit): a layout ph's `lIns="0"`, `vert`, `anchor` etc. now reach slide ph's that omit them; the shape's own value always wins. Non-ph shapes merge nothing (null phChain). `buildTextBody` passes `ctx`.
- `a:spcPct` line spacing now multiplies by `NATURAL_LINE = 1.2` — 100% maps to `line-height:1.2` (the font's natural single line), undoing the systematic ~17–20% tightening; autofit `lnSpcReduction` still applies.
- Bullet markers: `bulletOf` parses `a:buClr` via `resolveColor`; `listItemHtml` styles the marker span with buFont's typeface (through `fontFamily`), buSzPts px / buSzPct %, and buClr color. Bullets with none of these still emit the identical attribute-free span.
- `wordArtVert`/`wordArtVertRtl` map to `writing-mode:vertical-rl;text-orientation:upright` with an approx-once diagnostic ("upright stacked") — all 7 ST_TextVerticalType values now have CSS mappings.
- Test fixture library: `spPrXml` gains a `rot` knob for xfrm rotation; 7 new committed tests cover the chain merge (lIns="0" inheritance, vert inheritance, own-vert precedence), `transform:rotate(270deg);transform-origin:center`, natural line-height, styled marker span, and upright wordArt.

## Task commits

1. **Merge bodyPr attributes down the ph chain (first-defined wins, own most specific) + the rot fixture knob** — `41b8224` feat(05-04): bodyPr attributes merge down the ph chain + the rot fixture knob (SC3)
2. **Natural line-height (spcPct ×1.2), bullet marker font/size/color, upright wordArt stacking** — `ddc628c` feat(05-04): natural line-height, bullet marker font/size/color, upright wordArt stacking (minor tier, decision 5)

## Files created/modified

- `extract/src/pptx/text.js` — `bodyPrOf` rewritten with the ph-chain merge (ctx param, first-defined-wins attr/intAttr/firstWith helpers); `buildTextBody` passes ctx; `bulletOf`'s buChar branch parses `a:buClr` through `resolveColor` into the bullet model
- `extract/src/render/text.js` — `NATURAL_LINE = 1.2` applied in `paraStyles` for pct lnSpc; `VERT_CSS` extended with upright wordArtVert/wordArtVertRtl; `bodyStyle` vert block fires the approx diagnostic for mapped wordArt modes; `listItemHtml` emits the styled marker span (font/size/color) while attribute-free bullets stay byte-identical
- `extract/test/lib/deck.mjs` — `spPrXml` emits `rot="${entry.rot}"` on `a:xfrm` when the entry carries `rot`
- `extract/test/render-text.test.mjs` — 7 new tests: lIns="0" chain inheritance (footer starts at the box edge), vert inheritance → writing-mode, own-vert precedence, xfrm rot 270°, natural line-height 1.2, buFont/buClr/buSzPct marker styling, wordArtVert upright + diagnostic

## Decisions & deviations

Followed the plan as written — every code block applied verbatim, all fixtures and verify commands exactly as specified. Deviations (both environmental, never blocking):

- gh-mirror progress calls ran from the main checkout root (the worktree has no untracked `.agents/`/`.planning/`, and the script resolves paths from git's toplevel); both flips succeeded — `[05-04] T1 ✓` and `[05-04] T2 ✓` on issue #120.
- REFERENCE_DECK unset: the optional real-deck smoke printed REFERENCE-DECK-SKIPPED and skipped cleanly, as the plan allows — pending for /skill:review.

Observation (not work): the worktree carries pre-existing uncommitted modifications under `vendor/dom-to-pptx/` (mode-bit changes on three bin scripts + a `workspaces` key in package.json) left by the environment; they are untouched and uncommitted by this run.

## Next phase readiness

Full extract suite green: 174 tests, 0 failures, including the pre-existing contracts (bare marker span, eaVert/wordArtVert diagnostic, bodyPr-knob survival under own-attribute precedence). SC3's rotated text is now locked by fixtures (`transform:rotate(270deg);transform-origin:center`), the ph-chain bodyPr merge closes the PDF page-11 footer-inset class of drift, and the minor text tier (line-height, bullet markers, upright stacking) is gated by committed tests. Remaining known floor for review: font substitution drift (CONTEXT decision 8, out of scope) and the wordArt upright approximation (diagnostic fires).
