# Architecture

**Mapped:** 2026-12-18

## Shape

Single-repo **development workspace**, not a monorepo tool and not services. The checked-out branch (`progressEdd`) is the development copy of the stevedore project: it carries the shipped skill tree as two git-subtree copies under `.agents/skills/` (the `shippEdd` workflow suite from `progressEdd/shippEdd`, and the `stevedore` pptx⇄html skill from `progressEdd/stevedore` master), the workflow state in `.planning/`, and fixtures in `00-supporting-files/`. The shipped artifact itself lives on `master`/`stevedore` branches (root `README.md`); parallel per-phase work happens in git worktrees under `02-worktrees/` (`02-worktrees/README.md`, `.planning/config.json` `"runs": {"mode": "worktrees"}`).

## Key directories

- `.agents/skills/shippEdd/` — the phase-loop workflow suite: per-phase skills `define/`, `implement/`, `review/`, `todo/`, `wayfind/`, `bootstrap/` (each `SKILL.md` + `README.md`), shared bash in `scripts/` (`dispatch.sh`, `runs-dir.sh`, `state-dir.sh`, `watch-run.sh`, `readout.sh`, `gh-mirror.sh`, `auto-selftest.sh`), personas in `bootstrap/personas/`, artifact templates in `bootstrap/templates/`, dispatch prompts in `prompts/`.
- `.agents/skills/stevedore/` — the product skill tree, one folder per capability: `extract/` (pptx→HTML: `pptx-to-html.js` CLI + `src/` library), `export/` (HTML→pptx: `html-to-pptx.sh` wrapping `vendor/dom-to-pptx`), `render/` (HTML→PNG: `export-slides.mjs`, playwright + nix chromium), `scripts/` (shared verification: `compare-decks.mjs`, four `audit-*.mjs`, `roundtrip.sh`, `setup-roundtrip.sh`, `vendor-sync.sh`), `reference/` (usage/fidelity/validation docs), `vendor/dom-to-pptx/` + `vendor/PPTX2HTML/` (vendored forks).
- `.agents/skills/stevedore/extract/src/` — converter library internals: `opc/` (zip + content-types + rels), `pptx/` (presentation/theme/slide/text/table/chart/smartart model builders), `geometry/`, `charts/`, `render/` (string emitters), `util/` (xml/zip/png/emf/units).
- `.planning/` — shippEdd workflow state: `ROADMAP.md` (source of truth for what's next), `STATE.md` (frontmatter `next_action`/`progress` is the only machine-read surface), `REQUIREMENTS.md`, `RELEASES.md` (archived shipped phases), `config.json` (workflow/runs/github/disposition), `phases/NN-slug/` (per phase: `NN-CONTEXT.md`, `NN-RESEARCH.md`, `NN-0N-PLAN.md`, `NN-0N-SUMMARY.md`, `VERIFICATION.md`), `todos/{pending,done}/`, `codebase/` (this map).
- `.pi/agents/` — wired persona copies (researcher/planner/executor/verifier `.md`); `.pi/planning.json` (per-role model pins); `.pi/settings.json` (harness packages); `.pi/git/` holds harness tool clones — untracked local tooling, not repo content.
- `00-supporting-files/data/land-e-tests/` — the canonical LAND.E round-trip artifact set (`reference/` — authored deck sources incl. `slides.pptx`/`slides.html`/`slides.pdf`; `tests/` — round-trip outputs + `exports/` comparison pairs; `DRIFT-BREAKDOWN.md`). `00-supporting-files/data/internal-tests/` exists locally but is gitignored (large local fixtures).
- `02-worktrees/` — home of all git worktrees; contents gitignored except `README.md`.
- `01-dev-onboarding/` — gitignored embedded clone (own `.git`), parked local material, not repo content.

## Data flow

One request — converting a deck, `node .agents/skills/stevedore/extract/pptx-to-html.js deck.pptx -o deck.html`:

1. **Entry:** `extract/pptx-to-html.js` — `parseArgs` (flags) and `expandSlides` ("1,3-5" → indices) in the CLI; usage/IO errors exit 2 via `fail()`.
2. **Library entry:** `extract/src/index.js` `convert(data, options)` (or `convertSplit` for `--split`).
3. **Open:** `openDeck()` in `index.js` — `ZipReader` (`src/util/zip.js`) reads the .pptx bytes → `OpcPackage.open` (`src/opc/package.js`) resolves parts/content-types/rels → `loadPresentation` (`src/pptx/presentation.js`) builds the slide model → `loadTheme` (`src/pptx/theme.js`) resolves theme + `p:clrMap` → `RenderContext` (`src/render/context.js`) carries package, diagnostics, theme, slide size.
4. **Render:** per slide, `renderSlide` (`src/render/slide.js`) dispatches shape emitters (`src/render/shape.js`, `src/render/text.js`, `src/render/paint.js`, tables/charts via `src/pptx/table.js` + `src/charts/`) producing per-slide HTML strings; `renderDocument` + `decorateSlideHtml` + `documentShell` (`src/render/document.js`) assemble the self-contained document.
5. **Exit:** the CLI writes the HTML (or per-slide files + `index.html` under `--split`); everything approximated/deferred was accumulated as `Diagnostics` (`src/pptx/context.js`) and printed to stderr; exit 0 (diagnostics without errors), 1 (any error diagnostic, or any diagnostic under `--strict`), 2 (usage/IO). Structural failures (not a zip, no presentation part) throw from `convert` — a caller error; content failures degrade per feature through diagnostics (`extract/src/index.js` header comment).

## Where to add new code

- **Converter behavior:** new/changed module in `.agents/skills/stevedore/extract/src/<area>/` (pick the area per the directory list above); wire through `extract/src/index.js` only at the entry points (`convert`/`convertSplit`/`openDeck`).
- **A new capability** (new consumer-invoked function, e.g. a third conversion direction): a new sibling folder under `.agents/skills/stevedore/` with `SKILL.md` + `README.md` + code, following the `extract/`/`export/`/`render/` pattern; shared machinery goes in `stevedore/scripts/`, not inside the capability.
- **Workflow state or phases:** only under `.planning/` (`phases/NN-slug/`, `todos/`), using `bootstrap/templates/` shapes; skills advance it, never code.
- **Workflow mechanics:** `.agents/skills/shippEdd/scripts/` (shared bash, suite root) — dispatch/watch/merge scripts live there, one copy for every skill.
- **Fixtures for verification:** generated at test time via the builders (`extract/test/lib/deck.mjs`, `scripts/test/lib/ink.mjs`) — committed binary fixtures are the exception; canonical artifacts live in `00-supporting-files/data/land-e-tests/`.
- **New worktrees/branches:** created under `02-worktrees/` per `02-worktrees/README.md`; phase agent branches follow `agent/NN-slug/<base>`.