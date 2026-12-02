# Phase 04 conversion-fidelity Research

**Researched:** 2026-12-02 — background run inline

## Question

Three open questions from grilling:

1. Mine marp-to-editable-pptx's ~83 ADRs (`src/native-pptx/README.md`) for failure modes relevant to vendoring/adaptation.
2. Map the extension-extraction boundary: what of the native-pptx pipeline (`generateNativePptx`, walker IIFE bundling, renderer-profile selection) is extractable as a standalone engine, and what is coupled to the VS Code extension?
3. Census of their walker's Marp coupling (pagination → slide-number fields, `![bg]` background layers, fragments, bespoke SVG structure) vs its generic DOM-walking core — this sizes the `.slide`/`.pp-slide` adapter engine B needs to also accept stevedore-extracted decks.

Reference repo: KatsuYuzu/marp-to-editable-pptx, MIT, **v1.4.1 confirmed** (`/tmp/marp-to-editable-pptx/package.json` — the ephemeral clone survived; no re-clone needed). All upstream paths below are relative to `/tmp/marp-to-editable-pptx/`.

## Findings

### Q1 — ADR mining: failure modes relevant to vendoring/adaptation

The ADR log in `src/native-pptx/README.md` (3,461 lines) contains **82 ADR entries**: ADR-01…44, ADR-47…83, plus ADR-K01 (latent-bug observations). **ADR-45 and ADR-46 do not exist** — a numbering gap, not missing content. Clusters that matter for vendoring:

**A. Silent text loss / duplication / reordering in the DOM walker (the most frequent class).**
- Direct text nodes invisible to a children-only walk: flex/grid containers with mixed Element + Text children (ADR-15), block containers whose only "block" children are inline-block badges (ADR-22), `display: contents` wrappers with zero bounding boxes (ADR-51).
- Double `breakLine` from `<br>` + adjacent `\n` text node (ADR-07); `<br>` dropped inside tight `<li>` (ADR-16); `<pre>` inside `<li>` lost its background rectangle (ADR-43); `<ul>` inside `<blockquote>` lost bullets (ADR-44); linear-gradient highlight lost when `<strong>` is a direct `<li>` child (ADR-35); KaTeX hidden MathML duplicated (`.katex-mathml` hides via `clip`, not `display:none` — ADR-32).
- **Phase-ordering bug**: badges extracted as a separate pass before surrounding text reordered the editable stream `badge + prose` instead of `prose + badge` (ADR-74) — fixed by merging shapes and text while walking `childNodes` in DOM order.
- **Vendor relevance**: all fixed in v1.4.1's walker, but the *detection machinery* is the real asset: the text-completeness extraction contract ("every visible browser Text node survives into `SlideData`", ADR-52, `extraction-contract.test.ts` — now asserting **97 fixture slides**, not the 96 our prior art recorded) and the ordered, multiplicity-aware text oracle (ADR-70, `text-contract.test.ts`: substring presence hides duplicate loss and reordering; single-character runs must be counted). Port the contracts with the walker, or adapting the slide-discovery preamble (Q3) risks reintroducing this whole class invisibly.

**B. Cross-renderer font metrics: DirectWrite (PowerPoint) measures 2–5% wider than Skia (Chromium).**
- Empirically tabled in ADR-28 (full-width heading ~2–3%, table `colW` bold header ~3–5%, flex-child paragraph ~2–3px, nowrap box ~2–3%). Triggered repeatedly: ADR-10, 22, 23, 24, 26, 53, 75, 81, 82.
- Policy (ADR-28): wrapping in ordinary paragraphs is *accepted*; compensation only on **structural breaks**, via named constants, guarded by structural conditions, each stating observed gap + triggering slides. All compensations are now data in `src/native-pptx/renderer-profiles/windows-powerpoint.json` (verified values: `cjkFontSizeScale: 0.98`, `columnWidthScale: 1.05`, `nowrapWidthScale: 1.15`, `listCjkFontSizeScale: 0.94`, `badgeAverageGlyphWidthEm: 0.58`, `defaultBulletIndentPt: 18`, `code.lineSpacing: 1.2`, leading divisors 1.15/1.2).
- The structural answer for CJK: **measured line boxes** — per-line text boxes with wrapping disabled from DOM `Range` geometry (ADR-72 badges, ADR-77 CJK paragraphs, ADR-83 general multiline incl. explicit `<br>`), excluded from grouping/collapse so PowerPoint cannot re-wrap browser-measured lines.
- **Vendor relevance**: profiles ship verbatim (decision 11) — these are Windows-PowerPoint-calibrated empirical values, not derivable. Our font embedding attacks the root cause their compensation patches around (todo 06 decision), so expectation: fewer compensations fire on our decks, but keep them active.

**C. PptxGenJS emission quirks (all live in `slide-builder.ts`; port wholesale, don't re-derive).**
- `breakLine: true` on a run closes the `<a:p>` and starts a new one (ADR-16 supplement); list continuation lines need an invisible `U+200B` bullet to keep indent (ADR-16).
- PptxGenJS v4 emits a `<a:pPr>` per TextProp entry; LibreOffice honors the *last* one — bullet/indentLevel must be on **all** runs of an item, not just the first, or bullets vanish in LibreOffice while looking fine in PowerPoint COM (ADR-29). Direct lesson for our LibreOffice-based verification.
- Dashed/dotted border shapes must **omit** `fill` entirely (falsy → `<a:noFill/>`); `fill: { type: 'none' }` is truthy and falls through to theme default fill (ADR-26).
- Table `colW` needs `× 1.05` scale-up; PptxGenJS's 27pt list indent is wider than the browser's measured 18pt (ADR-82); table cell padding must come from extracted CSS padding, not fixed 0.1in/0.05in (ADR-22); row heights must be carried explicitly or PowerPoint infers them from text (ADR-82).

**D. Pipeline mechanics failure modes.**
- **The IIFE trap**: `page.evaluate(fn)` serializes `fn.toString()`; webpack/esbuild `keepNames` minification injects module-scope helpers that die in the browser context. The walker is therefore compiled separately by esbuild into a standalone IIFE string (`generate-dom-walker-script.js` → `dom-walker-script.generated.ts`) injected via `addScriptTag`. **Stale generated file is a silent failure mode**: any `dom-walker.ts` edit must be followed by regeneration — ADR-79 records a real incident where VS Code build tasks bundled the native module *before* regenerating the walker it embeds. Our vendoring must keep the generate script and wire it into the build; ADR-63/66 show the module boundary (`dom-reader.ts` imports) is a *bundler* boundary, not an architectural constraint.
- **Readiness contract** (ADR-54, `waitForRenderReady` in `index.ts`): `document.readyState` + `document.fonts.status` + all images `complete` + **stable slide geometry** (signature polled at 50ms until unchanged for 300ms, 10s timeout) — replaces fixed sleeps; re-checked after every slide navigation. Note: the geometry signature polls `svg[data-marpit-svg]` — Marp-specific (see Q3).
- **Rasterization coordinate frames** (ADR-27): slides must be located by *absolute page coordinates* (`getElementById(n)` + `rect.top + scrollY`), not viewport visibility; hash navigation only works in bespoke.js HTML. ADR-25/27 record the static-vs-bespoke divergence that made backgrounds capture slide 1 for slides 12/13/35/50/51.
- **Image resolution**: local paths must become data URIs before `pptx.write` (PptxGenJS does a synchronous `fs.readFileSync` that throws ENOENT mid-write); missing content images → screenshot of Chromium's own broken-image icon; missing backgrounds → pruned to fall back to solid fill (ADR-14); conversions cached by URL (ADR-73). Relative image paths resolve against the **HTML file's directory** (ADR-04: temp HTML in `os.tmpdir()` broke `./attachments/...`; ADR-78: CI `/tmp` output broke fixture images again — same failure twice).
- **Cancellation as a pipeline contract** (ADR-73/76/79): abort must race browser waits, screenshots, `pptx.write`, temp writes, and the final rename (rename itself is not abortable — backup + rollback restore). All this plumbing is already inside `generateNativePptx`/`extension.ts`.

**E. Verification-oracle failure modes (the deepest lessons for our verification port).**
- Image similarity is **not** content completeness: both sides clipping the same content passes; a missing text node stays under threshold (ADR-52, ADR-77 — fixture slides contained out-of-canvas elements and shared hidden content that only passed because HTML and PPTX hid the same things).
- Substring-presence oracles hide duplicate loss and reordering (ADR-70); OOXML oracles derived from the same render plan are circular — validate against raw `SlideData` instead (ADR-76).
- Visual thresholds: 3% WARN / 6% FAIL whole-slide, plus a **16×9 regional diff** so a small damaged region doesn't vanish into the average (ADR-54); page-specific baselines with at most +1 point growth, grandfathered slides (ADR-52); **renderer-local baselines** — LibreOffice and Windows PowerPoint differ per page (ADR-58/78); **canvas normalization before comparison** — different-DPI renders were being compared as a cropped top-left corner, and the stored baseline had captured the same bug, so repeated runs were stably wrong (ADR-79).
- Inactive Marp fragments must be revealed before extraction or the PPTX represents only the first fragment state (ADR-77).
- Debug escape hatch: `MARP_PPTX_DEBUG=1` dumps full `SlideData` JSON + `.plan.json` (index.ts + `tools/gen-pptx.js`).

**Prior-art cross-check** (`.planning/todos/pending/06-adopt-marp-pptx-ideas.md` Research section): pipeline shape, profile path + values, IIFE rationale, readiness contract, plan/executor split — all **verified**. Two corrections: the fixture is now **97 slides** (slide 97 added by ADR-83), and the ADR count is **82 entries** (45/46 absent), not "~83". The "~494 tests" count is **unverified** — I cannot run jest in this session; what I verified is the test-file inventory below. The prior art's "their walker is Marp-specific … ours is generic" overstates — the census (Q3) shows a Marp-coupled *entry* over a genuinely generic *core*.

### Q2 — The extension-extraction boundary

**The entire `src/native-pptx/` module is already a standalone engine.** Evidence:

- `generateNativePptx(opts)` in `src/native-pptx/index.ts` (≈1,000 lines) is a pure Node function: `NativePptxOptions = { htmlPath, browserPath, width?, height?, debugJsonPath?, signal?, onProgress?, onTiming? }` → `Promise<Buffer>`. Pipeline: puppeteer-core launch → `file://` navigation (`networkidle0`) → readiness wait → CSS injections (freeze animations, reveal fragments, hide OSC/notes) → `addScriptTag(DOM_WALKER_SCRIPT)` → `page.evaluate(() => globalThis.extractSlides())` → missing-image handling → 6 rasterization passes → `resolveImageUrls` → `createPptxRenderPlan` → `executePptxRenderPlan` → `pptx.write({outputType:'nodebuffer'})`.
- **Zero `vscode` imports anywhere in `native-pptx/`**: grep for `marp|bespoke|marpit` in `slide-builder.ts` finds only the cosmetic presentation name/layout string `'MARP'` (lines 402/406 — renamable); `pptx-plan.ts`, `dom-reader.ts`, `types.ts`, `utils.ts`, `browser.ts` have none at all. The module's only import outside its folder is `../abort` (`src/abort.ts`) — a 30-line pure utility.
- **A standalone-bundle precedent already exists**: `src/native-pptx/scripts/build-native-pptx-bundle.js` esbuilds `index.ts` into `lib/native-pptx.cjs` (format cjs, platform node, target node18, external: `puppeteer-core`, `pptxgenjs`), and `tools/gen-pptx.js` is a thin CLI over it (`node gen-pptx.js <html> <out.pptx> [chrome]`, env `CHROME_PATH`, `MARP_PPTX_DEBUG`). ADR-06 documents `lib/native-pptx.cjs` as a gitignored, on-demand regenerated artifact — the extraction was a supported mode, not an accident.
- **Walker IIFE bundling**: `scripts/generate-dom-walker-script.js` esbuilds `dom-walker.ts` → IIFE with `globalName: 'DomWalker'`, appends `globalThis.extractSlides = DomWalker.extractSlides`, and writes the result as a JSON string constant into `dom-walker-script.generated.ts`. Fully mechanical and portable; stevedore doesn't use webpack, but keeping the generated-file mechanism (rather than switching to `page.evaluate(fn)`) is the safe choice — it is immune to any future minification of our own bundle, at the cost of the regenerate-after-edit discipline.
- **Renderer-profile selection**: `renderer-profile.ts` statically imports `renderer-profiles/windows-powerpoint.json` and exposes `resolveRendererProfile(renderer = 'windows-powerpoint')`; consumed by `slide-builder.ts` compensations. Pure data + loader, zero coupling — ships verbatim per decision 11.

**What the extension owns (drop or re-home when vendoring)** — all in `src/extension.ts` + `src/marp-cli-config.ts`, all VS Code- or Markdown-side:
- Command registration, save dialog, dirty-file save, progress/cancellation UI (ADR-62).
- The entire **Markdown → HTML stage**: `marpCli()` invocation, VS Code-settings-driven config (`buildMarpConfig`/`mergeMarpConfig`/`resolveThemeSet`, cosmiconfig project-config discovery, remote theme download with 5s timeout, trusted-workspace guards — ADR-47/48/49). **For stevedore this stage is unnecessary**: our input is already HTML (Marp decks via marp-cli upstream, and our own `.pp-slide` extract output).
- Temp-HTML placement next to the source Markdown (ADR-04 relative-path fix) — moot for us.
- Browser-preference settings forwarding (ADR-50) — `detectBrowserPath` itself lives in `native-pptx/browser.ts` and is extractable, but stevedore already owns chromium discovery (nix chromium / `STEVEDORE_CHROMIUM_PATH`, `render/export-slides.mjs`); engine B just needs `browserPath` passed in.
- Atomic output publication with backup/rollback (ADR-79 `publishOutput`) — replaceable with a simple CLI write, or worth porting if we want cancel-safe writes.

**Runtime deps the vendored engine brings** (`package.json`): `pptxgenjs ^4.0.1`, `puppeteer-core ^24.40.0`, `@puppeteer/browsers ^2.13.0` (dev-side: esbuild, jest, jsdom, pixelmatch/pngjs for the verification port). Considerations: engine B introduces a **second browser-automation stack** alongside playwright (render/export machinery) — both can point at the same nix chromium via explicit executablePath, but the planner should confirm the vendored engine never tries to download its own browser (`puppeteer-core` never does; `@puppeteer/browsers` is only used by `detectBrowserPath`, which we can bypass). Node ≥18 target.

**Also extractable, and per decision 1 part of the adoption**: the verification architecture — `extraction-contract.test.ts`, `active-slide-contract.test.ts`, `pptx-contract.test.ts`, `text-contract.test.ts`, `pptx-plan.test.ts`, `geometry-contract.test.ts`, `performance.test.ts`, `visual-gate.ts`/`visual-regression.test.ts`, plus `tools/compare-visuals.js` and `tools/visual-diff-metrics.js` (16×9 regional metric). These depend on the canonical fixture `src/native-pptx/test-fixtures/pptx-export.md` (97 slides, committed in-repo, deliberately neutral vocabulary per ADR-77/82) and `test-fixtures/visual-baselines.json` (windows-powerpoint-edge profile, 1280×720, 6% absolute fail) — MIT-licensed, rights-free, so unlike our real-deck fixtures (decision 2) these *can* be committed.

### Q3 — Marp coupling census of the walker vs its generic core

Files: `src/native-pptx/dom-walker.ts` (**3,704 lines**), `src/native-pptx/dom-reader.ts` (source tracking + transform-scale + code auto-scale — **zero Marp references**, verified by grep), `src/native-pptx/index.ts` (Node side).

**Marp-coupled walker surface (≈230 lines of preamble + scattered guards):**

| Coupling | Location | What it does |
|---|---|---|
| Slide discovery | `dom-walker.ts` ~3477–3505 | outermost `section` elements accepted only under `svg > foreignObject` (Marp inline-SVG mode) or carrying `data-marpit-pagination` (test fixtures) |
| Slide grouping | ~3506–3556 | groups sections by parent `svg[data-marpit-svg]` index (ADR-33: immune to `paginate:hold` collisions and `paginate:false` gaps); splits 3-layer `data-marpit-advanced-background` = background/content/pseudo |
| Slide rect / coordinate frame | ~3566–3590 | split-background slides use the parent SVG's rect as the 1280×720 coordinate frame |
| `![bg]` background layers | ~3592–3660 | `figure` elements in the background layer → `BgImageData` (url/x/y/w/h, `cssFilter`, `backgroundSizeContain` for `![bg fit]`); fallback reads the section's own `background-image` (`_backgroundImage` directive → `fromCssFallback: true`, full-slide rasterize); gradients → empty-URL rasterize placeholder |
| Pagination flag | ~3685 | `sourceHasPagination` = any layer has `data-marpit-pagination` (ADR-18: deck-wide native slide-number field, never reconstructed from HTML) |
| Presenter notes | ~3697 | `section.querySelector('[data-marpit-presenter-notes]') ?? root.querySelector('.bespoke-marp-note[data-index="N"]')` |
| Inline walk guards | ~1637–1646 | `walkElement` skips `data-marpit-presenter-notes` and `data-marpit-advanced-background-container` dataset elements |
| Fragment guard | ~998 | `extractMeasuredParagraphLayout` bails if the element contains `[data-bespoke-marp-fragment]` |
| `marp-pre` tag | 651, 1947, 2213, 2308, 2421 | code-block tag accepted alongside `pre` at 5 sites (marp-cli bespoke HTML custom element) |
| globalPseudoSignatures | ~3558–3573 | classless-section pseudo-element backgrounds registered as global theme rules (rationale: Marp's scoped CSS shares `data-marpit-scope-*` attributes) |

**Marp-coupled Node-side touch points in `index.ts`:**
1. `waitForRenderReady` geometry signature polls `svg[data-marpit-svg]` rects/counts (readiness itself is generic; the signature selector is Marp).
2. CSS injection: `[data-bespoke-marp-fragment="inactive"]` → visible (fragment reveal, ADR-77); `.bespoke-marp-osc,[data-bespoke-marp-osc],.bespoke-marp-note` → hidden (OSC overlay + notes panels).
3. Pagination pseudo-text transparency: matches `section[data-marpit-pagination]` `::after` content against page/total patterns (`shouldHidePaginationPseudoText`) so rasterized backgrounds don't burn in duplicate numbers — skipped entirely when `sourceHasPagination` is false.
4. Rasterizer navigation: `window.location.hash = '#N'` (bespoke hash routing) + `getElementById(String(n))` + foreignObject→SVG parent origin resolution, with a most-visible-section viewport fallback (ADR-27).
5. `ADVANCED_LAYERS_SELECTOR` hide/restore (`section[data-marpit-advanced-background="content"|"pseudo"]`) as raster setup/teardown.
6. `buildCssFallbackBgJobs` setup hides the target section's children.

The six job builders themselves (`buildBrokenContentImageJobs`, `buildFilteredBgJobs`, `buildCssFallbackBgJobs`, `buildFilteredContentImageJobs`, `buildRasterizeImageJobs`, `buildPartialBgJobs`) are **data-driven** — they key off `SlideData` flags (`cssFilter`, `fromCssFallback`, `backgroundSizeContain`, `rasterize`, partial geometry), so they work for any deck once the walker fills the flags.

**The generic DOM-walking core (~3,100 lines, runs unchanged on any HTML):** `findBackgroundColor`, `extractTextStyle`, `walkElements`/`walkElement`/`walkSectionNodes`/`walkDisplayContents` (incl. `display: contents` handling, flex/grid child walking, zero-rect filtering), `extractTextRuns` (inline runs, effective backgrounds, sub/sup, ZWJ), `extractListItems`/`extractListItemEl` (nesting, start numbers, list-style-type, badges in items), `extractTableData` (per-cell style/padding/borders, colspan/rowspan, row heights), `extractCodeRuns` (syntax-highlight runs, blank lines), `extractInlineBadgeShapes` (structure-first detection, ADR-19), `extractEffectiveBg`, `extractPseudoElements`/`extractDescendantPseudoElements` (generic, host-local paint order per ADR-83), `extractNestedImages`, measured-line machinery (badge lines and CJK per-line paragraphs via DOM `Range`, ADR-72/77/83), width-override guards (`emojiWidthOverride`, `nowrapWidthOverride`, flex/grid +16px). Plus `dom-reader.ts` entirely, `slide-builder.ts` (except the `'MARP'` name string), `pptx-plan.ts`, `render-plan-helpers.ts`, `renderer-profile.ts`, `types.ts`, `utils.ts`.

**What stevedore-extracted decks actually look like** (from `02-worktrees/master/extract/src/render/document.js` + `slide.js` + `extract/test/document.test.mjs`):
- Slides are `<div class="pp-slide" data-slide-index="N" role="group" aria-label="Slide N">` stacked in a `.pp-viewport` flex column — **divs, not sections; no SVG wrapper; no `id` attributes** (the index rides on `data-slide-index`).
- Each slide has `transform: scale(var(--pp-k, 1))` for viewport-fit — post-transform `getBoundingClientRect()` vs pre-transform computed styles, **exactly ADR-71's problem**; the walker already handles ancestor transforms (`computeElementTransformScale`), and our own render exporter neutralizes it with `.pp-slide{transform:none!important}` (`render/export-slides.mjs:105`) — same one-line fix applies to engine B.
- Elements are `.pp-el` absolute boxes containing semantic `h1/h2/p`; shape geometry renders as inline SVG behind text; images are data URIs (self-contained — `findMissingLocalUrls`/`resolveImageUrls` become no-ops); tables are semantic HTML tables.
- Backgrounds: solid → CSS `background:` on the slide div (walker's `findBackgroundColor` and the `fromCssFallback` background-image path both work as-is); gradient/pattern/picture → an SVG child element (walker classifies as image).
- Notes: `<aside class="pp-notes" hidden>` as the slide's last child — `display:none`, so the generic walk correctly skips it; the adapter's notes lookup is `slide.querySelector('.pp-notes')` instead of the two Marp selectors.
- Hidden slides: `data-hidden="true"` + `hidden` attr → `display:none` → **zero rect** → the walker's zero-rect filter drops them and they vanish from engine B output. Marp has no hidden-slide concept; the walker has no handling. Needs an explicit adapter decision (skip vs emit).
- No pagination metadata (→ `sourceHasPagination` false → no native slide-number field — fine, stevedore decks carry their own number text as content); no fragments/OSC/bespoke (→ the Marp CSS injections are harmless no-ops); no `marp-pre`.

**Adapter size estimate (answers decision 8's "research sizes the adapter"):**
- Walker side: replace the ~230-line discovery/grouping/notes/pagination preamble with a deck-shape-aware slide enumerator — a mode switch between "Marp inline-SVG sections" and "`.pp-slide` divs by selector". The ~3,100-line generic core and the whole builder side run unchanged. Add one injected CSS line to neutralize `--pp-k` scaling.
- Node side: the rasterizer's slide-origin resolution and the readiness signature need the same mode switch (~50–100 lines): hash routing and `getElementById(String(n))` both fail on `.pp-slide` decks (no ids, no bespoke), and the most-visible-viewport fallback misfires on a scaled stacked column — the fix mirrors ADR-27 (locate by attribute selector + `rect.top + scrollY` absolute page coords). Pagination-hiding block self-disables.
- Net: the adapter is a bounded **entry-dispatch layer** (slide discovery + coordinate frame + notes + hidden-slide policy + raster navigation), not a walker rewrite. The Marp coupling is concentrated at the entry; per decision 8, this does *not* need to slip to a later wave, though the planner may still sequence it after the Marp path is proven.

## Recommendation

Vendor `src/native-pptx/` whole (minus nothing — it is already a self-contained engine with a proven standalone-bundle path), re-home only `extension.ts`/`marp-cli-config.ts` concerns into a thin stevedore CLI that takes HTML + browserPath; port the verification architecture and 97-slide fixture together with the code (the contracts are what keep adaptation honest); and build the `.pp-slide` adapter as a mode switch at the walker's slide-discovery preamble plus the rasterizer's slide-origin resolution, reusing the render exporter's `transform:none` neutralization. Keep the generate-dom-walker-script step wired into the build and treat a stale `dom-walker-script.generated.ts` as a build-order bug, not a runtime one.

## Risks / unknowns

- **Stale generated walker file** (ADR-79 class): the single most likely silent-failure mode after vendoring — any `dom-walker.ts` edit without regeneration ships old extraction logic that still runs. Mitigation: build-order check (their `build-tools.test.ts` pattern) in our CI.
- **Two browser stacks**: engine B (puppeteer-core) alongside our playwright render/export machinery — both must resolve the same nix chromium; `detectBrowserPath`'s `@puppeteer/browsers` lookup should be bypassed in favor of our existing `STEVEDORE_CHROMIUM_PATH` discovery. Unverified: whether puppeteer-core ^24.40 launches cleanly against the nix chromium build (version skew risk).
- **Hidden slides through engine B**: `.pp-slide[hidden]` decks lose hidden slides to the zero-rect filter — the adapter needs an explicit policy (skip-and-diagnose vs emit-as-hidden). Marp-side there is no precedent to copy. Unresolved; planner must pick.
- **`paginate:hold` in real Marp decks** remains unsupported upstream (README "Unsupported Marp features") and additionally desyncs their compare tooling's slide counting — our canonical LAND.E deck should be checked for it before relying on visual comparisons.
- **Test count "~494" unverified**: jest cannot be run in this research session; verified instead is the test-file inventory (20 test files in `src/native-pptx/` + 5 at `src/`) and the 97-slide fixture. Re-count after vendoring.
- **Visual baselines are renderer- and machine-calibrated** (windows-powerpoint-edge, 1280×720): if our verification renders via LibreOffice, their LibreOffice baseline lives in CI workflows, not in `renderer-profiles/` — the JSON we ship verbatim covers PowerPoint typography compensation only. Calibrating our own LibreOffice baseline is follow-up work (consistent with decision 11's "recalibration is follow-up tuning").
- **Fixture licensing**: `pptx-export.md` is their own MIT-licensed content with deliberately neutral vocabulary (ADR-77/82) — committable; but double-check slide text for any residual proprietary strings before committing our copy (not verified line-by-line here).
- **`output-pptx/` and `docs/` directories in the upstream repo** were not inspected (out of the three questions' scope); if the vendored tree is copied wholesale, review them for stray artifacts first.
