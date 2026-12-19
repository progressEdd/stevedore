# Stack

**Mapped:** 2026-12-18

## Languages & runtimes

- **JavaScript (ESM), Node.js ≥ 18** — the stevedore converter engine, CLI, render tooling, verification scripts, and all tests under `.agents/skills/stevedore/` (`extract/package.json`: `"type": "module"`, `"description": "...zero-dep pptx-to-html converter (ESM)"`; `.agents/skills/stevedore/README.md`: "Requires Node ≥ 18"). Local runtime: Node v24.22.3 (`node --version`).
- **Bash** — every workflow and toolchain script: `.agents/skills/shippEdd/scripts/*.sh` (15 scripts: `dispatch.sh`, `runs-dir.sh`, `state-dir.sh`, `watch-run.sh`, `readout.sh`, `gh-mirror.sh`, `auto-selftest.sh`, …), `.agents/skills/shippEdd/{bootstrap,implement}/scripts/*.sh`, `.agents/skills/stevedore/scripts/{roundtrip,setup-roundtrip,vendor-sync}.sh`, `.agents/skills/stevedore/export/html-to-pptx.sh`.
- **Markdown** — the skills themselves (`SKILL.md` + `README.md` per capability), personas, templates, and all of `.planning/`. 212 of 518 tracked files are `.md`.
- **No Python, TypeScript, or Rust in the tracked tree.** The root `.gitignore` is a GitHub Python template (boilerplate only), and `01-dev-onboarding/python-environments/` is a gitignored embedded clone — neither carries repo code.

## Frameworks & key dependencies

- **Zero runtime dependencies — load-bearing.** The extract engine imports only `node:` builtins (`extract/src/index.js`, `extract/pptx-to-html.js`); `extract/package.json` has no `dependencies` block. Do not add runtime deps to `extract/`.
- **Node built-in test runner (`node --test`)** — the only test runner in the repo; no jest/vitest/mocha anywhere.
- **Playwright 1.63.0, pngjs 7.0.0, esbuild 0.25.10** — devDependencies of the *vendored* `vendor/PPTX2HTML/package.json`; pngjs is reused by this repo's verification tooling (`scripts/test/lib/ink.mjs` loads it via `createRequire` from the vendored package — "decision 13").
- **Vendored forks (not npm deps):** `vendor/dom-to-pptx/` (MIT fork, the html→pptx exporter half) and `vendor/PPTX2HTML/` (MIT reference copy, "solutions reference only, never shipped source") under `.agents/skills/stevedore/`.
- **bun + nix** — toolchain prerequisites, not libraries: `scripts/setup-roundtrip.sh` requires `bun` ("npm/npx are not installed on this machine") to build `vendor/dom-to-pptx`, and chromium comes from `nix shell nixpkgs#chromium` (passed to playwright via `STEVEDORE_CHROMIUM_PATH` / `executablePath`).

## Build & commands

Run from the repo root unless noted:

- **Convert deck → HTML:** `node .agents/skills/stevedore/extract/pptx-to-html.js deck.pptx -o deck.html` (options: `--split`, `--slides 1,3-5`, `--strict`, `-q`)
- **Export HTML → pptx:** `.agents/skills/stevedore/export/html-to-pptx.sh deck.html -o deck.pptx` — after one-time prep `bash .agents/skills/stevedore/scripts/setup-roundtrip.sh`
- **Render deck → PNGs:** `nix shell nixpkgs#chromium --command env STEVEDORE_CHROMIUM_PATH=$(command -v chromium) node .agents/skills/stevedore/render/export-slides.mjs deck.html -o outdir/`
- **Full round-trip + compare:** `bash .agents/skills/stevedore/scripts/roundtrip.sh <source.html> <outdir>`
- **Tests:** `cd .agents/skills/stevedore && node --test extract/test/*.test.mjs render/test/*.test.mjs scripts/test/*.test.mjs` (use globs — the directory form of `node --test` fails on current Node, per `.agents/skills/stevedore/README.md`)
- **Workflow self-test (shippEdd suite):** `bash .agents/skills/shippEdd/scripts/auto-selftest.sh` (run from anywhere; ends `SELFTEST PASSED/FAILED`)
- No install/build step for the engine itself — "Runnable with bare `node` — zero install, zero deps" (`extract/pptx-to-html.js` header).

## Where to add new code

- **New converter feature** (shape/text/table/chart/media handling): a module under `.agents/skills/stevedore/extract/src/<area>/` — `opc/` (zip/content-types/rels), `pptx/` (model builders), `geometry/`, `charts/`, `render/` (string emitters), `util/` — mirroring the existing per-area file split; library entry stays `extract/src/index.js`.
- **New CLI flag or output mode:** `extract/pptx-to-html.js` (`parseArgs`/`USAGE`/`fail` live there); keep the documented exit-code contract (0 ok, 1 error diagnostics, 2 usage/IO).
- **New verification machinery** (comparators, auditors, round-trip stages): `.agents/skills/stevedore/scripts/` as `<verb>-<noun>.mjs`; auditors must replicate `render/export-slides.mjs`'s capture recipe (KEEP IN SYNC note in `stevedore/README.md`).
- **New workflow behavior:** edit the relevant `SKILL.md` under `.agents/skills/shippEdd/{define,implement,review,todo,wayfind,bootstrap}/` and, for mechanics, the shared bash under `.agents/skills/shippEdd/scripts/` (suite root — one copy serves every skill, DISP-01; never place scripts under `.planning/`, DISP-02).
- **New persona/template:** `.agents/skills/shippEdd/bootstrap/personas/*.md` / `bootstrap/templates/` respectively; `.pi/agents/*.md` are the wired copies (`bootstrap/scripts/wire-agents.sh` wires them).
- **Vendored code:** never edit `vendor/dom-to-pptx` / `vendor/PPTX2HTML` internals except on their own fork branches; resync via `.agents/skills/stevedore/scripts/vendor-sync.sh`.