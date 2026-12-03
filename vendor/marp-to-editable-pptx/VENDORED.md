# Vendored copy: marp-to-editable-pptx

- Upstream: https://github.com/KatsuYuzu/marp-to-editable-pptx (MIT — LICENSE in this dir, carried verbatim)
- Fork (git-history home, pristine mirror): https://github.com/progressEdd/marp-to-editable-pptx
- Vendored from ref: tag v1.4.1 (upstream master tip at pin time)
- What this copy is: **engine B** — the native-pptx pipeline (`generateNativePptx`:
  puppeteer-core → injected DOM-walker IIFE → `SlideData[]` → render plan →
  pptxgenjs), emitting editable native elements (per-line text boxes, native
  shapes and images) with renderer-profile metric compensation
  (`renderer-profiles/windows-powerpoint.json`, shipped verbatim per phase-04
  decision 11 — Windows-PowerPoint-calibrated empirical values, never
  recalibrated pre-flight). Opt-in via `export/html-to-pptx.sh --engine native`
  (04-04); dom-to-pptx stays the byte-stable DEFAULT engine.
- Vendored subset: `src/native-pptx/**` (code + tests + tools + scripts +
  renderer-profiles + test-fixtures + README.md — the 82-ADR fidelity log),
  `src/abort.ts` + `src/abort.test.ts`, `jest.config.js`, `jest.setup.js`,
  `babel.config.js`, `tsconfig.json`, `.gitignore`. Dropped: the VS Code
  extension shell (`extension.ts`, `marp-cli-config.ts`, their tests,
  `src/build-tools.test.ts` — it checks VS Code's tasks.json ordering; our
  ADR-79 ordering lives in `scripts/setup-roundtrip.sh`), the Markdown→HTML
  stage (stevedore's input is already HTML), webpack/vsce packaging, `docs/`,
  `output-pptx/`, `.github/`, `.vscode*`.
- package.json: rewritten manifest — upstream dependency sets verbatim minus
  the extension-only deps (cosmiconfig, nanoid, @types/vscode, @vscode/vsce,
  esbuild-loader, webpack, webpack-cli); `jsdom` added explicitly (the walker
  tests import it directly; upstream relied on hoisting). `@marp-team/marp-cli`
  stays: fixture generation for the contract tests only, never at engine
  runtime.
- Excluded from this copy: `node_modules/`, `lib/` (the bundle — built by
  `scripts/setup-roundtrip.sh`), `test-fixtures/slides-ci-native.pptx`
  (regenerable generated artifact), lockfiles
- Local deltas vs upstream v1.4.1 (all stevedore-owned, decisions 8 + 12):
  - `src/native-pptx/dom-walker.ts` + `dom-walker-script.generated.ts`
    (regenerated): a `.pp-slide` mode branch at the slide-discovery preamble
    (auto-detected; Marp path untouched) — notes from `.pp-notes`, hidden
    slides flagged `hidden: true`
  - `src/native-pptx/index.ts`: `NativePptxOptions.hiddenSlides`
    ('exclude' default | 'hidden' | 'visible'), `.pp-slide{transform:none}`
    + hidden-reveal CSS injections, pp-slide raster-origin fallback
    (document order, ADR-27 absolute coords), readiness-signature fallback,
    policy applied at `createPptxRenderPlan`
  - `src/native-pptx/types.ts`: `SlideData.hidden?: boolean`
  - `src/native-pptx/slide-builder.ts`: hidden flag → `slide.hidden` (emits
    `<p:sld show="0">`)
- Synced: 2026-12-02 — curated subset copy, not a whole-tree mirror
  (`scripts/vendor-sync.sh` does not apply; re-vendor by re-running the plan
  04-03 copy block)
