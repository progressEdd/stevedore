---
status: complete
duration: 15min
key-files:
  created: []
  modified:
    - extract/src/pptx/slide.js
    - extract/test/layers.test.mjs
requirements-completed:
  - "Phase-05 requirement 1 (roadmap SC1): shapes positioned by layout/master placeholder inheritance render at their inherited positions — the worst gap class (35 origin-piled shapes) is closed by pure inheritance; synthetic deck-chain fixtures prove the placement mechanics ('Page N' at the master sldNum rect 48,678; footer text at the master ftr rect 158,678), real-deck confirmation pending the $REFERENCE_DECK smoke (env unset this run)"
key-decisions:
  - "Implemented exactly per decision 9: pure slide → layout → master inheritance at the walker seam — exact (type, idx) match first, type-only fallback, per-property (a:off/a:ext/@rot) resolution, lookup-and-copy of the rect only (under-layer ph nodes never emitted, walkLayer filter byte-unchanged); zero footer-class constants, zero bare-number rendering mode, zero render-side changes"
  - "Kept matchGeomPlaceholder module-local in slide.js — text.js's matchPlaceholder (type-first) untouched, per the plan's seam contract"
deviations:
  - "gh-mirror.sh invoked from the main repo root, not the worktree: the worktree branch carries neither .agents/ nor .planning/, so the prompt's literal cwd form (bash .agents/skills/shippEdd/scripts/gh-mirror.sh …) failed with exit 127; re-run from ~/…/stevedore where the script and .planning both live — both task flips succeeded (mirror progress: [05-02] T1 ✓ / T2 ✓, issue #118)"
  - "REFERENCE_DECK was unset: the optional real-deck smoke ran its documented skip path (REFERENCE-DECK-SKIPPED — pending for /skill:review); the plan's own expected outcome, recorded here for the reviewer"
  - "Observation (no action): the worktree carried pre-existing unstaged changes in vendor/dom-to-pptx/ (mode bits 100644→100755 on bin/cli-exporter.js, bin/cli-main.js, bin/cli-skills-installer.js; a workspaces block added to vendor/dom-to-pptx/package.json), mtime-stamped 00:51–00:53 before this run began — left untouched, excluded from both task commits (prior residue, not this plan's scope)"
---

# Plan 05-02 Summary: Placeholder geometry inheritance — pure slide → layout → master (decision 9)

Placeholder geometry now inherits pure slide → layout → master (exact (type, idx) match first, type-only fallback, per-property resolution) at the walker seam, closing the worst origin-pile gap class (35 shapes) without footer-class constants, a bare-number rendering mode, or any render-side change.

## Accomplishments

- `inheritPlaceholderGeometry` runs in `buildSlide` immediately after the slide walk: every slide-layer ph without its own xfrm resolves a rect through the chain [layout, master] via `matchGeomPlaceholder` (module-local; text.js's type-first `matchPlaceholder` untouched), copying a:off/a:ext/@rot per-property from the first layer's matching ph that provides each — the deck's authored footer row (master sldNum rect 48, 678; master ftr rect 158, 678) reproduces the pre-#104 placement with zero phantom copies.
- `geomOf` now defers the missing-xfrm diagnostic for slide-layer ph's — the pass fires `placeholder geometry unresolvable` only when nothing resolves anywhere in the chain; ph-less shapes keep the tolerated 0,0 + `shape without xfrm` diagnostic unchanged.
- 9 committed fixtures pin the mechanics: the deck's footer chain (empty layout match → master type-only), exact-idx precedence over type-only within a layer, layout-xfrm precedence, own-xfrm precedence, per-property partial-xfrm (off-only layout xfrm inheriting ext from the master), type-match no-idx title (idx 4294967295 = absent), non-ph tolerance, unresolvable-ph diagnostic, and the deck sldNum chain ("Page 2" — authored "Page " literal + live slidenum field — at `left:48px;top:678px`, exactly one copy, no (0,0) boxes, no under-layer prompt text).
- The phase-04 suppression is provably intact: `walkLayer`'s `.filter(el => el.ph == null)` is byte-unchanged (the only filter/walkLayer strings in the plan's diff are a new comment and an unchanged context line), and every fixture asserts under-layer prompt text ("Master footer prompt"/"Layout prompt"/"Layout title prompt"/"Master sldNum prompt"/"Layout sldNum prompt") never renders.
- Full extract suite green: 161 tests, 0 fail (16 in layers.test.mjs — 7 phase-04 + 9 new).

## Task commits

1. **The inheritance pass in buildSlide — exact (type, idx) match first, type-only fallback, per-property resolution, lookup-never-emit** — `63077d5` feat(05-02): placeholder geometry inheritance — exact (type, idx) first, type-only fallback, slide → layout → master (SC1, decision 9)
2. **The deck-chain reproduction — "Page N" and the footer text at the master rects, authored content intact, zero duplicates + the real-deck origin-pile smoke** — `f45503a` test(05-02): the deck footer/sldNum chains land at the master rects — pre-#104 placement without duplicates (decision 9)

## Files created/modified

- `extract/src/pptx/slide.js` — `geomOf(node, xfrmPath, ctx, ph = null)` defers the missing-xfrm diagnostic for slide-layer ph's; `shapeElement` passes `layer === 'slide' ? phNode : null`; new `matchGeomPlaceholder` (exact (type, idx) first, idx normalized 4294967295/absent = no idx, type-only fallback = first same-type ph in doc order) and `inheritPlaceholderGeometry` (chain [layout, master], per-property off/ext/rot resolution, unresolvable ⇒ `placeholder geometry unresolvable` diagnostic) placed after `groupElements`; `buildSlide` calls `inheritPlaceholderGeometry(elements, ctx, layoutRoot, masterRoot)` right after the slide walk.
- `extract/test/layers.test.mjs` — `inhSp`/`inhXfrm` fixture builders + 9 inheritance fixtures appended (8 mechanics tests + the deck sldNum-chain test with the authored "Page " literal + slidenum field).

## Decisions & deviations

Followed the plan as written — both tasks implemented verbatim (identifiers, comments, fixture XML, commit subjects); both verify commands printed their sentinels (`INHERITANCE-ON`, `INHERITANCE-PROVEN`). Deviations, all procedural (none touch implementation shape):

- gh-mirror invocation relocated to the main repo root (worktree branch carries neither `.agents/` nor `.planning/`); both task flips succeeded on issue #118 — see frontmatter.
- `$REFERENCE_DECK` unset ⇒ the optional smoke printed `REFERENCE-DECK-SKIPPED (env var unset — pending for /skill:review)` — the plan's documented skip path; the reviewer should run the Task-2 smoke with the env var set to assert `ORIGIN-PILE-GONE`, `SLDNUM-AT-MASTER-RECT`, `FTR-AT-MASTER-RECT`, `LOGO-PRESENT` on the real deck.
- Pre-existing unstaged `vendor/dom-to-pptx/` residue in the worktree observed and left strictly alone — see frontmatter.

## Next phase readiness

- The inheritance seam is in place for 05-03 (EMU-domain group math + connector preset geometry): the pass only touches slide-layer top-level ph's, so group-space geometry remains 05-03's scope; any non-ph 0×0 remainder in the real-deck smoke belongs to 05-03's sub-pixel group-space collapse, per the plan's own drift note.
- The real-deck origin-pile assertion (35 → 0 boxes) is the one unverified claim, pending `$REFERENCE_DECK` at review time; the synthetic deck-chain fixtures already pin the mechanics end-to-end (walker → element geom → `elementBox` → HTML box string).
- The element contract gained no new fields; `renderText`'s slidenum field already resolves the live 1-based index, so no render-side work is queued.
