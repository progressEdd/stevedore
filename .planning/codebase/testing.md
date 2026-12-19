# Testing

**Mapped:** 2026-12-18

## Runner & commands

- **Runner:** Node's built-in test runner, `node --test` (Node ≥ 18). No test framework, no config file (no jest/vitest/mocha config, no `test` script in any repo-owned `package.json` — the only npm `test` script is the vendored `vendor/PPTX2HTML/package.json`). Use the **glob form** — "the directory form of `node --test` fails on current Node" (`.agents/skills/stevedore/README.md`).
- **Run all** (from `.agents/skills/stevedore/`):

      node --test extract/test/*.test.mjs render/test/*.test.mjs scripts/test/*.test.mjs

  Verified live 2026-12-18: extract suite 139/139 pass (~0.5s); scripts+render 25 pass / 1 skip.
- **Run one file:** `node --test extract/test/chart.test.mjs` (from `.agents/skills/stevedore/`). **Run one test by name:** `node --test --test-name-pattern '<pattern>' extract/test/chart.test.mjs`.
- **Browser-dependent test:** `render/test/export-ink.test.mjs` skips unless `STEVEDORE_CHROMIUM_PATH` is set — run under `nix shell nixpkgs#chromium --command env STEVEDORE_CHROMIUM_PATH=$(command -v chromium) node --test render/test/*.test.mjs` (header comment in the test file; `render/export-slides.mjs` exits 2 with a nix hint when unset).
- **Coverage: none configured.** No coverage tooling, no `--coverage` wrapper, no CI config for repo-owned code (`.github/` does not exist at repo root; the only workflow yml is vendored: `vendor/PPTX2HTML/.github/workflows/ci.yml`).
- **Workflow-suite self-test (shippEdd itself):** `bash .agents/skills/shippEdd/scripts/auto-selftest.sh` — run from anywhere, needs git + bash; simulates the dispatch loop in a sandbox and prints one line per check, ending `SELFTEST PASSED/FAILED` (header + tail of the script).
- **Deck-level verification (not a unit-test runner):** `bash .agents/skills/stevedore/scripts/roundtrip.sh <source.html> <outdir>` (html → pptx → html → PNG both sides → `scripts/compare-decks.mjs`), plus the four `scripts/audit-*.mjs` auditors; phase-level verdicts are recorded in `.planning/phases/NN-slug/VERIFICATION.md`.

## Location & naming

- **Unit/E2E tests live beside their capability:** `.agents/skills/stevedore/extract/test/*.test.mjs` (18 suites — `chart`, `color`, `document`, `e2e`, `geometry`, `media`, `opc`, `presentation`, `render-shape`, `render-text`, `smartart`, `split`, `table`, `text`, `timing`, `xml`, `zip`), `.agents/skills/stevedore/render/test/*.test.mjs` (3 suites), `.agents/skills/stevedore/scripts/test/*.test.mjs` (1 suite). Pattern: `<area>.test.mjs`, one file per source area.
- **Test helpers:** `extract/test/lib/deck.mjs` (in-memory .pptx deck builder — "fixtures are generated, not committed binaries", `stevedore/README.md`); `scripts/test/lib/ink.mjs` (dark-pixel fraction of a PNG rect, pngjs loaded lazily from the vendored toolchain). Both `lib/` dirs are explicitly un-ignored in `.agents/skills/stevedore/.gitignore`.
- **E2E tests write only to temp dirs** (`mkdtempSync(path.join(tmpdir(), 'pptx-'))` in `extract/test/e2e.test.mjs`) — the suite leaves the repo tree clean.
- **Vendored tests** (not part of this repo's suite): `vendor/PPTX2HTML/test/unit/*.test.mjs` + fixture builders under `vendor/PPTX2HTML/test/fixtures/`.
- **Canonical verification fixtures:** `00-supporting-files/data/land-e-tests/` — reference deck artifacts + committed round-trip/exports comparison pairs, compared by `scripts/compare-decks.mjs` and documented in `DRIFT-BREAKDOWN.md`; `00-supporting-files/data/internal-tests/` is local-only (gitignored).

## Where to add new code (tests)

- **New converter behavior:** a new or extended suite at `.agents/skills/stevedore/extract/test/<area>.test.mjs` matching the source area under `extract/src/`; build inputs with `extract/test/lib/deck.mjs` rather than committing binary .pptx fixtures; assert against diagnostics and emitted HTML strings, per the existing suites.
- **New verification tooling:** `.agents/skills/stevedore/scripts/test/<tool>.test.mjs`; PNG-based checks reuse `scripts/test/lib/ink.mjs` (and therefore require `scripts/setup-roundtrip.sh` to have been run once).
- **New render/export capability:** `.agents/skills/stevedore/render/test/`; anything needing a browser must gate on `STEVEDORE_CHROMIUM_PATH` with a `skip` reason, per `render/test/export-ink.test.mjs`.
- **New workflow mechanics:** cases go into `.agents/skills/shippEdd/scripts/auto-selftest.sh` (the suite's cumulative selftest — one `ok`/`bad` check per case, numbered and decision-referenced in the header comment list); there is no other test harness for the bash skills.
- **New fixtures for deck-gates:** generated artifacts land under `00-supporting-files/data/` (`land-e-tests/` for the canonical set; anything large goes under the gitignored `internal-tests/`), and regression comparisons ride `scripts/roundtrip.sh` + `compare-decks.mjs`, recorded in the phase's `VERIFICATION.md`.