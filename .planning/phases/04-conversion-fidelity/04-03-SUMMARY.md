---
status: complete
duration: 35min
key-files:
  created:
    - vendor/marp-to-editable-pptx/VENDORED.md
    - vendor/marp-to-editable-pptx/package.json
    - vendor/marp-to-editable-pptx/.gitignore
    - vendor/marp-to-editable-pptx/src/native-pptx/** (subset tree: code + tests + tools + scripts + renderer-profiles + test-fixtures + README.md)
    - vendor/marp-to-editable-pptx/src/abort.ts
    - vendor/marp-to-editable-pptx/src/abort.test.ts
    - vendor/marp-to-editable-pptx/jest.config.js
    - vendor/marp-to-editable-pptx/jest.setup.js
    - vendor/marp-to-editable-pptx/babel.config.js
    - vendor/marp-to-editable-pptx/tsconfig.json
    - vendor/marp-to-editable-pptx/LICENSE
    - scripts/verify-engine-b.sh
  modified:
    - scripts/setup-roundtrip.sh
requirements-completed:
  - ROADMAP SC3 (foundation half) — marp-to-editable-pptx vendored as engine B with the native-pptx pipeline, build wiring, and contract gates green
  - CONTEXT decision 7 — fork under progressEdd (github.com/progressEdd/marp-to-editable-pptx, pristine mirror), vendored MIT subset per the phase-02 pattern
  - CONTEXT decision 9 — all three raster fallback architectures arrived with the wholesale native-pptx module copy (CSS-filtered backgrounds, Mermaid foreignObject SVGs, overflow-clipped images)
  - CONTEXT decision 11 — renderer-profile values shipped verbatim (renderer-profiles/windows-powerpoint.json, byte-identical from upstream v1.4.1; no recalibration)
  - CONTEXT decision 12/CONTEXT decision 6 foundation — the verification architecture (97-slide fixture, 4 contract suites, ADR log) is vendored, runnable, and green; hidden-slide policy/adapter wiring lands in 04-04
key-decisions:
  - "Walker-regen wiring joined into one `&&`-chained line: the plan's action block wrote the two node commands on separate lines, but the plan's own verify command greps for the literal `generate-dom-walker-script.js &&` — the two could not both hold. Joining them preserves the ADR-79 regenerate-then-bundle order exactly (and makes a regen failure fail the bundle build, strictly stronger than the separate-line form)."
  - "puppeteer-core stayed at the upstream manifest's range (^24.40.0, resolved 24.43.1): the known-risk probe resolved clean on the first run — the vendored pipeline launched nix chromium, extracted all 97 slides, and wrote a 1974 KB PPTX. No 23.11.1 pin, no fallback needed."
deviations:
  - "Task 1 Step 2 clone URL: the plan's command block typo'd the upstream owner as `KatsuYizu` (missing a 'z'); cloned from the verified-correct `KatsuYizu`→`KatsuYuzu/marp-to-editable-pptx` — same repo the plan's standing facts name. No file impact."
  - "Task 2 Step 2 setup-roundtrip.sh step 3: the two node commands are joined with `&&` on one line (see key-decisions) because the plan's own verify command requires the literal `generate-dom-walker-script.js &&` to be grep-able in the file; order, semantics, and all other lines verbatim."
  - "Procedural: gh-mirror.sh and .planning/ do not exist inside the agent worktree (untracked in the main checkout), so the per-task mirror progress commands were run from the main checkout root (same as 04-02); all three flips succeeded ([04-03] T1/T2/T3 on issue #101)."
---

# Plan 04-03 Summary: Vendor marp-to-editable-pptx's native pipeline as engine B — fork, subset-vendor, build wiring, contract gates green

marp-to-editable-pptx v1.4.1 is vendored under `vendor/marp-to-editable-pptx/` (forked to progressEdd as the pristine git-history home, native-pptx subset only — extension shell and Markdown→HTML stage dropped), its ADR-79 build order is wired into `scripts/setup-roundtrip.sh` (regenerate walker IIFE, then bundle — byte-stable regeneration), and the new `scripts/verify-engine-b.sh` reproduces upstream's CI contract flow on nix chromium: 97-slide fixture (static + bespoke), SlideData JSON + 1974 KB PPTX through `gen-pptx`, all four contract suites green — the first-run puppeteer-vs-nix-chromium probe resolved clean with zero deviations to the dependency manifest.

## Accomplishments

- **Fork + vendored subset (Task 1):** `gh repo fork` landed `progressEdd/marp-to-editable-pptx` (decision 7's home, pristine mirror — our adaptations live in the vendored copy). Cloned upstream at tag v1.4.1 and vendored exactly the native-pptx subset: `src/native-pptx/**` (code, tests, tools, scripts, renderer-profiles, test-fixtures, the 82-ADR README), `src/abort.ts` + test, jest/babel/tsconfig configs, LICENSE, upstream `.gitignore` plus two stevedore-local entries (generated contract fixtures). Dropped: extension shell, Markdown→HTML stage, webpack/vsce packaging, `docs/`, `output-pptx/`, `.github/`, `.vscode/`, and the committed generated binary `slides-ci-native.pptx` (regenerable; recorded in VENDORED.md). Rewritten `package.json` carries upstream's dependency sets verbatim minus extension-only deps, with `jsdom` added explicitly (walker tests import it directly; upstream relied on hoisting). Fixture content scan: FIXTURE-CLEAN (decision 6 hygiene). `PUPPETEER_SKIP_DOWNLOAD=1 bun install`: 653 packages, jest 30.5.2, pptxgenjs/puppeteer-core/esbuild/jsdom all present; one blocked postinstall (`@parcel/watcher`, from mermaid's tree — file-watching only, irrelevant to the pipeline; esbuild's own install works, phase-02-proven).
- **Build wiring, ADR-79 order (Task 2):** Walker regeneration is byte-identical to the committed upstream file (same esbuild 0.27.x family — `git diff` empty after regen, no drift to record). Standalone bundle built: `lib/native-pptx.cjs` (207.4 KB, esbuild cjs/node/node18, externals resolved from the vendor dir's node_modules) and `require`s cleanly exporting `generateNativePptx`. `scripts/setup-roundtrip.sh` gained step 3 — engine B deps + walker regen + bundle, regenerate-then-bundle order, header comment updated to list all three steps; full run prints SETUP-OK. Full vendored jest suite: **exit 0 — 14/19 suites passed, 5 self-skipped (browser/fixture/visual gates: no CHROME_PATH, no generated fixtures, visual regression needs Windows PowerPoint COM — upstream's own gating, not ours); 474 passed + 13 skipped = 487 total** (research's "~494" was the whole-repo count including the dropped extension tests). `jszip` resolved transitively for the contract suites — no extra dep needed.
- **Contract gates on nix chromium (Task 3):** New `scripts/verify-engine-b.sh` reproduces upstream CI's fixture flow end-to-end and passed **on the first execution**: fixture manifest asserts 97 slides (unique ids); marp-cli rendered both fixture HTMLs on NixOS (static + bespoke, `--allow-local-files --html`); `gen-pptx.js` under `CHROME_PATH=nix chromium` + `MARP_PPTX_DEBUG=1` launched puppeteer-core 24.43.1 cleanly (187 ms launch), extracted 97 slides, wrote the 1974 KB PPTX + 97-entry SlideData JSON (SLIDEDATA-97); the four contract suites — extraction / pptx / active-slide / fixture — ran 11/11 green with the CI env wiring (`MARP_STRUCTURAL_HTML`/`MARP_BESPOKE_HTML`/`MARP_STRUCTURAL_DATA`/`MARP_PPTX_PATH`); ends ENGINE-B-CONTRACTS-OK. This is the standing engine-B regression gate for 04-04 (re-run after the `.pp-slide` adapter; the Marp path must stay green) and 04-05.
- **Repo purity:** nothing under `vendor/marp-to-editable-pptx/{node_modules,lib}` tracked (both `git ls-files` counts 0), no lockfile tracked (bun.lock ignored by the root .gitignore), no generated fixture files tracked (slides-ci.html / slides-bespoke-ci.html / slides-ci.json all gitignored). Worktree clean after the final setup + verify runs — regeneration byte-stable, no bun side effects on tracked files this time.

## Task commits

1. **Fork, clone v1.4.1, vendor the native-pptx subset + provenance + manifest, install** — `6b80e1d` feat(04-03): vendor marp-to-editable-pptx v1.4.1 native pipeline as engine B (MIT, subset) + progressEdd fork
2. **Build wiring — walker regen + standalone bundle + setup-roundtrip step 3 (ADR-79 order)** — `d0fe00f` feat(04-03): engine B build wiring — walker regen + standalone bundle + setup step 3 (ADR-79 order)
3. **verify-engine-b.sh — the CI-faithful contract gates on nix chromium** — `0201a6b` feat(04-03): verify-engine-b.sh — CI-faithful contract gates (97-slide fixture) on nix chromium

## Files created/modified

- `vendor/marp-to-editable-pptx/**` (created, 68 tracked files) — the engine B vendored subset: native-pptx pipeline source, walker + generated IIFE, renderer-profiles, tools (`gen-pptx.js`, `md-to-html.js`), build scripts, the 97-slide MIT fixture + manifest, the 82-ADR README, tests
- `vendor/marp-to-editable-pptx/package.json` (created) — rewritten manifest: upstream dep sets verbatim minus extension-only deps, jsdom explicit, marp-cli fixture-only
- `vendor/marp-to-editable-pptx/VENDORED.md` (created) — provenance: upstream URL, progressEdd fork URL, ref v1.4.1, subset inventory, exclusions, "Local deltas: none at vendoring time" (updated 2026-12-02)
- `vendor/marp-to-editable-pptx/.gitignore` (created) — upstream copy + two stevedore-local generated-fixture entries
- `scripts/setup-roundtrip.sh` (modified) — new step 3 (engine B prep, ADR-79 regenerate-then-bundle order) + header comment listing all three steps
- `scripts/verify-engine-b.sh` (created, executable) — the engine B contract gate: fixture manifest → marp-cli static+bespoke HTML → gen-pptx SlideData+PPTX on nix chromium → four contract suites; ends ENGINE-B-CONTRACTS-OK

## Decisions & deviations

Decisions: the `&&`-joined regen-then-bundle line (plan's action block vs its own verify grep disagreed; order preserved exactly, regen failure now fails the build — strictly stronger), and puppeteer-core left at ^24.40.0 (the probe passed first-run; the 23.11.1 contingency never fired).

Deviations: three, all recorded above in frontmatter — the plan's clone-URL typo (`KatsuYizu` → corrected to `KatsuYuzu`, no file impact), the `&&`-join in setup-roundtrip.sh (grep-contract-required, semantics identical), and the procedural mirror-from-main-checkout note (same as 04-02).

## Next phase readiness

- Engine B is fully load-bearing on this machine: bundle builds and exports `generateNativePptx`, the 97-slide contract flow is green under nix chromium, and `scripts/verify-engine-b.sh` is the standing regression gate.
- 04-04's inputs are in place: `generateNativePptx({ htmlPath, browserPath, … })` is the exact engine-B CLI surface; the `.pp-slide` adapter and `--engine native` selection wiring land there, then re-run verify-engine-b.sh (the Marp path must stay green).
- 04-05 runs end-to-end proofs (both engines on the real deck corpus) — engine B's raster fallbacks (decision 9) and verbatim renderer profiles (decision 11) are already in the vendored tree.
- Visual-regression calibration (LibreOffice/PowerPoint baselines, decision 11 follow-up) remains future work — the visual suite self-skips on Linux by upstream design.
