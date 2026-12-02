---
status: complete
duration: 25min
key-files:
  created:
    - extract/test/layers.test.mjs
  modified:
    - extract/src/pptx/slide.js
    - extract/src/render/shape.js
    - extract/src/render/context.js
    - extract/src/render/slide.js
    - extract/src/render/text.js
    - extract/src/render/paint.js
    - extract/test/lib/deck.mjs
requirements-completed:
  - ROADMAP SC1 — layer-faithful relationships in the extract walker
  - CONTEXT decision 6 — synthetic fixture decks committed in-repo as regression cover (deck.mjs layout/master rels knobs + layers.test.mjs)
  - CONTEXT decision 10 — image-part guard in RenderContext.url (non-media parts refused with a loud error diagnostic)
  - todo 07 defect 1 — slideLayout-XML-as-image (under-layer rIds now resolve against the owning layer's rels)
  - todo 07 defect 2 — phantom master/layout placeholder prompt text suppressed, decorations intact
key-decisions:
  - "relsPart defaults to ctx.partName everywhere, so the SmartArt call site (walkSpTree(tree, {...ctx, partName: drawingName}, 'slide')) and every pre-existing test keep working unchanged."
  - "The url() guard admits image/* AND video/* — url() is also the video <source> emitter (02-05); guarding to images alone would have broken the video path. The defect class being fixed was XML parts, not media."
  - "Refusal degrades one element, not one slide: a refused part renders a visible .pp-img-missing gap marker (or falls back to the char bullet / no blip fill) instead of embedding garbage or throwing the slide to .pp-broken."
  - "Under-layer placeholder shapes are dropped at walk time via walkLayer's .filter(el => el.ph == null); the 01-04 phChain still reads slide.layoutRoot/masterRoot directly, so placeholder formatting inheritance is untouched."
deviations:
  - "Task 1 sequencing bridge: the plan threaded relsPart through the walker functions but left buildSlide's layer-walk call sites to Task 3's replacement block, so Task 1's own verify (rId-collision test in layers.test.mjs) could not pass at the Task 1 boundary. Minimum unblocking deviation: the two walkSpTree calls in buildSlide gained relsPart arguments (masterName/layoutName) in Task 1, in extract/src/pptx/slide.js — byte-for-byte the threading Task 3's walkLayer block then carries forward, so nothing was redone or reverted."
  - "Plan miscount, no code impact: Task 1's action says 'all four shapeElement(...) calls' but buildElement has three (p:sp / p:cxnSp / p:pic); all three were threaded, plus frameElement, groupElements, and the mc:AlternateContent flatMap."
  - "Procedural note: gh-mirror.sh and .planning/ do not exist inside the agent worktree (untracked in the repo), so the per-task mirror progress commands were run from the main checkout root, where the script resolves its config and phase dirs; all three flips succeeded ([04-01] T1/T2/T3 on issue #99)."
---

# Plan 04-01 Summary: Layer-faithful relationships in the extract walker — fix slideLayout-XML-as-image, add the image-part guard, suppress phantom placeholder text

Both silent rendering defects from todo 07 are fixed at their roots: under-layer shapes now resolve their rIds against their own layer's rels, non-media parts can never again be embedded as data URIs (loud error + visible gap marker instead), and master/layout placeholder prompt text never renders — with synthetic fixtures committed as regression cover and the full extract suite green (146/146).

## Accomplishments

- `relsPart` threaded through the whole element walker (imageOf, shapeElement, frameElement, buildElement, groupElements, walkSpTree) and recorded on every element; the master/layout walks in buildSlide now pass `masterName`/`layoutName`, so a layout background picture's `rId2` resolves against the layout's rels instead of the slide's (where it collided with the slide's own slideLayout relationship and embedded raw slideLayout XML as a data-URI `<img>`).
- `RenderContext.url()` refuses non-`image/*`/`video/*` parts with a cached `null` plus an `error` diagnostic (`refusing to embed non-media part …`); every consumer handles the null — render/slide.js emits a visible `pp-img-missing` gap marker for refused images/videos, render/text.js falls back to the character bullet for refused bullet pictures, render/paint.js returns no blip fill. No `src="null"`/`href="null"` can escape.
- Master/layout placeholder shapes (formatting templates carrying prompt text like "Click to edit Master title style") are filtered out of the under-layer walks at walk time; non-placeholder decorations (logos, background pictures) still render and the slide's own placeholders are untouched — footer dedup verified (exactly one copy, the slide layer's).
- `extract/test/lib/deck.mjs` gained `rels` knobs on layout and master specs (appending to each layer part's own rels after the rId1 master/theme rel), giving later plans the fixture seam for layer-carried media.
- Seven synthetic tests in the new `extract/test/layers.test.mjs` cover the exact defect mechanics: the rId collision (slide's rId2 IS its slideLayout rel), master-rels resolution, slide-layer regression, the non-media refusal (marker + error diagnostic + zero slideLayout data URIs), prompt-text suppression with decorations intact, footer dedup, and slide-layer placeholders never filtered.

## Task commits

1. **Thread the owning layer's rels part through the walker (relsPart)** — `049a9b0` fix(04-01): resolve under-layer rIds against the owning layer's rels (slideLayout-XML-as-image defect)
2. **Image-part guard in RenderContext.url** — `024039f` feat(04-01): RenderContext.url refuses non-media parts with a loud diagnostic (decision 10)
3. **Suppress master/layout placeholder shapes** — `c7f7461` fix(04-01): drop master/layout placeholder shapes — prompt text never renders on real slides

## Files created/modified

- `extract/test/layers.test.mjs` — new: seven layer-semantics tests mirroring the real deck's defect mechanics on synthetic fixtures
- `extract/src/pptx/slide.js` — relsPart threaded through every walker function and recorded on elements; buildSlide's layer walks pass each layer's own part (walkLayer + ph filter); element-contract comment records the new field
- `extract/src/render/shape.js` — geometrySvg's fill context resolves r:embed against the element's owning part (`element.relsPart ?? rctx.partName`)
- `extract/src/render/context.js` — the decision-10 guard in url(): non-media parts refused loudly, cached null
- `extract/src/render/slide.js` — both image branches of elementBox handle a refused url() with the shared missingImageBox gap marker
- `extract/src/render/text.js` — bullet-picture fallback to the character bullet when the part is refused
- `extract/src/render/paint.js` — blip fill returns null when the part is refused (callers already tolerate null)
- `extract/test/lib/deck.mjs` — rels knobs for layout/master specs (fixture seam for layer-carried media)

## Decisions & deviations

Key decisions are in the frontmatter; the plan's code was applied verbatim (exact identifiers, signatures, comments, and test bodies) with one sequencing deviation and two notes, all recorded under `deviations`. Nothing was redone or reverted: the Task 1 bridge is exactly the code Task 3's replacement block carries forward. The plan's verification checklist was run and every box demonstrably checked: all three task verify commands pass from the worktree root (RELS-THREADED / GUARD-ON / PH-SUPPRESSED), the full suite is 146 pass / 0 fail, the three defect mechanics are covered by committed synthetic fixtures, no existing media/text/table/timing/split test file was touched (git diff shows only the eight files above; the suites are green), and nothing in the commits or fixtures references the real deck by path or name — the only mentions are generic ("the real deck's defect") and real-deck gates stay in 04-02 behind `$REFERENCE_DECK`.

The LAND.E round-trip witness was not re-run here: the plan assigns byte-stability re-proof to 04-02, and pptxgenjs decks have shapeless master/layout spTrees, so none of the new paths fire on them (plan standing facts).

## Next phase readiness

04-02 can proceed directly: the walker is layer-faithful, the guard makes any future non-media embed attempt loud instead of silent, and `deck.mjs`'s new layout/master rels knobs give the real-deck comparison fixtures a ready seam. The `$REFERENCE_DECK` automated gates and the LAND.E witness re-proof belong to 04-02, as planned.
