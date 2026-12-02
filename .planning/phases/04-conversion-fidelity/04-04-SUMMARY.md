---
status: complete  # complete | blocked — a blocked run still writes this record in full
duration: 25min
key-files:
  created:
    - export/native-pptx.mjs
    - export/test/native-pptx.test.mjs
  modified:
    - vendor/marp-to-editable-pptx/src/native-pptx/dom-walker.ts
    - vendor/marp-to-editable-pptx/src/native-pptx/dom-walker-script.generated.ts
    - vendor/marp-to-editable-pptx/src/native-pptx/index.ts
    - vendor/marp-to-editable-pptx/src/native-pptx/types.ts
    - vendor/marp-to-editable-pptx/src/native-pptx/slide-builder.ts
    - vendor/marp-to-editable-pptx/VENDORED.md
    - export/html-to-pptx.sh
requirements-completed:
  - ROADMAP SC3 (selectable half) — engine B is a real, selectable export surface: `export/html-to-pptx.sh --engine dom|native` (dom default), the stevedore CLI `export/native-pptx.mjs` over the vendored bundle, and the `.pp-slide` adapter in the vendored walker
  - CONTEXT decision 8 — the bounded `.pp-slide` entry-dispatch layer in the vendored walker (auto-detected mode switch at the slide-discovery preamble: `.pp-slide` divs, notes from `.pp-notes` asides, hidden slides flagged) plus Node-side mode awareness (transform-none injection, readiness-geometry fallback, rasterizer origin by document order)
  - CONTEXT decision 12 — the hidden-slide policy end-to-end: walker flags (never drops), policy applied at render-plan build (jobs/rasterization stay document-aligned), `--hidden-slides exclude|hidden|visible` with default exclude, TTY-gated interactive prompt, non-interactive flag-equivalent default
  - CONTEXT decision 7 (completion) — engine selection is live at the export capability's single entry, with dom proven byte-stable (content-level; see deviations) and native proven end-to-end on both deck shapes
key-decisions:
  - "The hidden flag flows walker → SlideData → render-plan policy → slide-builder; pptxgenjs's installed types declare Slide.hidden, so the plan's `(slide as any)` cast was dropped per its own conditional instruction — `slide.hidden = true` compiles and emits <p:sld show=\"0\">"
  - "The adapter is a pure insertion before the Marp 'Main logic' block (44 added lines, zero Marp-path lines touched) — the vendored jest suite (474 passed) and scripts/verify-engine-b.sh (ENGINE-B-CONTRACTS-OK) re-ran green after it"
  - "Engine-A byte-stability is asserted at the content level (round-trip HTML cmp + canonicalized pptx equality) because the literal raw-pptx cmp is physically impossible across days on this toolchain — see deviations"
deviations:
  - Task 2's literal `cmp /tmp/04-04-dom.pptx $DATA/tests/land-e-slides.pptx` (ENGINE-A-BYTE-STABLE) cannot pass on any day other than the witness's creation moment: pptxgenjs stamps docProps/core.xml dcterms:created/modified with the current UTC second and the zip writer stamps DOS mtime/mdate in all 165 local + 165 central headers (plus the 2 CRCs derived from core.xml). Proven not-a-regression: the PRE-EDIT wrapper (HEAD:export/html-to-pptx.sh, run from a temp copy in export/) fails the same cmp at the same byte 11; two same-wrapper runs minutes apart also differ. Byte-level proof the content is unchanged: all 165 entries have identical names/sizes and byte-identical compressed data except core.xml, whose only text difference is the two clock stamps (canonicalized comparison EQUAL); the new pptx's extract round-trip HTML is byte-identical to the committed witness land-e-roundtrip.html (the phase-02/03 doctrine gate, also used by 04-05's plan for the same assertion). No production file changed for this — a verification-level deviation only. Recommend 04-05+/review treat pptx-level byte gates as round-trip-HTML cmps (as all prior plans did); no prior plan ever cmp'd the raw pptx.
  - Task 3's test file (export/test/native-pptx.test.mjs): the plan's two notesSlide part-count assertions (1 under exclude, 2 under hidden) assumed pptxgenjs emits notesSlide parts only for slides with notes; upstream pptxgenjs emits one notesSlide part per slide unconditionally (dist/pptxgen.cjs.js:7055 — note-less slides get an empty body + slide-number placeholder, which stevedore's extract reads back as no notes via notesOf's empty-filter). Minimum fix: those two assertions count note-carrying parts (text matching the fixture's note texts) instead of raw part count — the round-trip semantics the plan names ("note one round-trips; note three doesn't") is exactly what is asserted. All other assertions verbatim.
  - gh-mirror.sh is not present inside the agent worktree (.agents/ is untracked, main-tree-only), so the post-task progress flips ran from the main tree root (stevedore/) with the plan's exact arguments; all three landed (issue #102 T1/T2/T3 ✓) — outcome identical, invocation path differed.
---

# Plan 04-04 Summary: Engine selection in export/ + the .pp-slide adapter + the hidden-slide policy

Engine B is now a real, selectable export surface — `--engine native` runs both deck shapes end-to-end (Marp sections near-native, stevedore `.pp-slide` via the new adapter), the dom default's content is proven byte-stable, and decision 12's hidden-slide policy is enforced end-to-end with all three policies E2E-proven.

## Accomplishments

- **The `.pp-slide` adapter (decision 8)** — a 44-line auto-detected mode branch at the vendored walker's slide-discovery preamble (`.pp-slide` divs stacked in a viewport column → slide discovery, `.pp-notes` textContent → notes, `[hidden]`/`data-hidden` → flagged, never dropped). The generic walking core below it runs unchanged; the Marp path is untouched (diff purely additive). Regenerated `dom-walker-script.generated.ts` (ADR-79 discipline) and recorded all four adaptation files in VENDORED.md's local-deltas entry.
- **Node-side mode awareness** — `index.ts` gained the `.pp-slide{transform:none!important}` scaler-neutralizer (the same one-line fix as render/export-slides.mjs), the policy-gated `.pp-slide[hidden]{display:block!important}` reveal, a `.pp-slide` raster-origin fallback (Nth element in document order, absolute page coords per ADR-27), and a readiness-signature fallback to `.pp-slide` rects when no marpit SVG exists.
- **The hidden-slide policy (decision 12)** — applied at render-plan build (`planSlides` normalization before `createPptxRenderPlan`), so raster job indices stay document-aligned; `slide-builder.ts` sets `slide.hidden` on flagged slides under 'hidden' (pptxgenjs emits `<p:sld show="0">` — exactly what stevedore's extract reads back). The CLI adds `hiddenSlides?: 'exclude' | 'hidden' | 'visible'` to `NativePptxOptions`.
- **Engine selection (decision 7)** — `export/html-to-pptx.sh --engine dom|native` (dom default, byte-stable, invocation unchanged) + the new `export/native-pptx.mjs` CLI over the vendored bundle: inches→px, `STEVEDORE_CHROMIUM_PATH`/`--browser`, the TTY-gated interactive prompt (manually verified once via a PTY: prompt shown, "h" accepted, policy `hidden` applied, 2 slides kept), the non-interactive exclude default with its stderr note (verified: no prompt, note printed, hidden slide excluded), and `MARP_PPTX_DEBUG` debugJsonPath passthrough.
- **Proofs** — vendored jest suite 474 passed (5 suites self-skipped, upstream's own gating, unchanged from 04-03) + `ENGINE-B-CONTRACTS-OK`; engine A on the LAND.E reference: content byte-stable (round-trip HTML `cmp`-identical to the committed witness + canonicalized pptx equality modulo clock stamps — see deviations; the pre-edit wrapper control rules out any drift from this task's edit); engine B on the LAND.E Marp deck: 20 slides back through extract, ≥1 notes aside, progress lines on stderr.
- **E2E suite** — `export/test/native-pptx.test.mjs` (browser-gated, skips cleanly without chromium): a synthetic pptx → our extract (post-04-02 output, toggle present) → engine B → audited with the zero-dep zip reader. Default → 2 slides, hidden excluded, note one round-trips, no ✎ chrome leak; `--hidden-slides hidden` → 3 slides, exactly 1 `p:sld show="0"` carrying "Hidden slide", both notes round-trip; `--hidden-slides visible` → 3 slides, none flagged. Full extract suite stays green (150/150).

## Task commits

1. **The .pp-slide adapter in engine B (walker mode switch, Node-side mode awareness, hidden flag end-to-end)** — `23b9389` feat(04-04): .pp-slide adapter in engine B — walker mode switch, Node-side mode awareness, hidden-slide policy (decisions 8+12)
2. **export/native-pptx.mjs + html-to-pptx.sh --engine wiring + engine-A byte-stability proof** — `a1a2bf3` feat(04-04): engine selection — export/native-pptx.mjs (engine B CLI) + html-to-pptx.sh --engine dom|native (dom default, byte-stable)
3. **End-to-end test on a stevedore .pp-slide deck** — `5518071` test(04-04): engine B end-to-end on stevedore .pp-slide decks — policies, hidden flag, notes, chrome non-leak

## Files created/modified

- `vendor/marp-to-editable-pptx/src/native-pptx/dom-walker.ts` — the `.pp-slide` auto-detect branch before the Marp "Main logic" block (notes from `.pp-notes`, hidden flagged, transform-none assumed injected)
- `vendor/marp-to-editable-pptx/src/native-pptx/dom-walker-script.generated.ts` — regenerated from the walker source (content changed with it; committed)
- `vendor/marp-to-editable-pptx/src/native-pptx/index.ts` — `hiddenSlides` option, the two `.pp-slide` CSS injections, raster-origin fallback, readiness-signature fallback, `planSlides` policy at render-plan build
- `vendor/marp-to-editable-pptx/src/native-pptx/types.ts` — `SlideData.hidden?: boolean`
- `vendor/marp-to-editable-pptx/src/native-pptx/slide-builder.ts` — hidden flag → `slide.hidden = true` (cast dropped: installed pptxgenjs types declare it)
- `vendor/marp-to-editable-pptx/VENDORED.md` — local-deltas entry now lists the four stevedore-owned adaptation files (decisions 8 + 12)
- `export/html-to-pptx.sh` — engine selection: `--engine dom|native` (dom default, invocation unchanged), `--hidden-slides` passthrough, validation, native dispatch via `export/native-pptx.mjs` under nix chromium
- `export/native-pptx.mjs` — NEW: the engine B CLI (args, hidden pre-scan + TTY prompt / non-interactive default, bundle import, MARP_PPTX_DEBUG passthrough)
- `export/test/native-pptx.test.mjs` — NEW: the browser-gated E2E suite over the synthetic .pp-slide fixture

## Decisions & deviations

Decisions are in the frontmatter (cast dropped per the plan's own conditional; adapter purely additive; engine-A stability asserted at the content level). Two real deviations, both recorded in the frontmatter: (1) Task 2's literal raw-pptx `cmp` gate is physically impossible across days (wall clock embedded in DOS mtimes, core.xml dcterms, and their derived CRCs — proven by the pre-edit-wrapper control and two-runs-minutes-apart control; satisfied instead by the round-trip-HTML cmp, canonicalized pptx equality, and identical entry inventory — the phase-03 doctrine's actual form, which every prior plan used and 04-05's plan uses for the same assertion); (2) Task 3's two notesSlide part-count assertions adapted to note-carrying-part counts because pptxgenjs emits one notesSlide part per slide unconditionally (upstream dist line 7055) — the semantics the plan names is preserved exactly. A minor mirror-path note is also recorded (script absent from the worktree; run from the main tree; all three flips landed).

## Next phase readiness

04-05 (roundtrip --engine native + the native-elements auditor) has everything it builds on: the selectable wrapper, the CLI, the adapter, the policy, and the E2E suite. Its dom byte-stability gate is already in the achievable form (round-trip HTML `cmp` against `land-e-roundtrip.html`) — unaffected by this plan's raw-pptx-cmp finding, but any future plan that writes a pptx-level byte gate should follow the round-trip-HTML form (or canonicalize timestamps) rather than raw `cmp`. The 04-06/CI-facing work can reuse `scripts/verify-engine-b.sh` unchanged (green) and the browser-gated skip pattern in the new test.
