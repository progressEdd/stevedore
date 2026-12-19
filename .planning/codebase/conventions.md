# Conventions

**Mapped:** 2026-12-18

## Naming

- **Files kebab-case everywhere:** `pptx-to-html.js`, `html-to-pptx.sh`, `export-slides.mjs`, `compare-decks.mjs`, `audit-code-ink.mjs`, `setup-roundtrip.sh` (`.agents/skills/stevedore/`). Scripts follow `<verb>-<noun>` (`dispatch-plan.sh`, `merge-back.sh`, `watch-wave.sh`, `vendor-sync.sh`).
- **Tests:** `<area>.test.mjs` next to the code's capability (`extract/test/chart.test.mjs`, `render/test/export.test.mjs`, `scripts/test/compare.test.mjs`).
- **Capabilities are folders:** one per consumer-invoked function, each self-contained `SKILL.md` + `README.md` + code (`.agents/skills/stevedore/README.md` "restructured as shippEdd-style capability folders"). `SKILL.md` frontmatter carries `name` + `description` (+ `license`/`compatibility` for consumer skills, `disable-model-invocation: true` for orchestrator skills like `define`).
- **Phases:** `NN-slug` directories in `.planning/phases/` (`06-render-residuals/`) with fixed file names `NN-CONTEXT.md`, `NN-RESEARCH.md`, `NN-0N-PLAN.md`, `NN-0N-SUMMARY.md`, `VERIFICATION.md` (templates in `.agents/skills/shippEdd/bootstrap/templates/`). Todos: `NN-slug.md` under `.planning/todos/pending/` or `done/`.
- **JS modules:** `.mjs` for standalone tooling/tests (`export-slides.mjs`, `*.test.mjs`); plain `.js` inside `extract/` — the folder's `package.json` sets `"type": "module"` and the README calls it "load-bearing for the `.js` engine files".

## Patterns

- **Zero runtime deps is a rule, not an accident:** the extract engine imports only `node:` builtins; decisions are cited inline in code comments by number ("decision 5", "(decision 12)" in `extract/pptx-to-html.js` / `extract/src/index.js`; "decision 13" in `scripts/test/lib/ink.mjs`). Vendored MIT code is credited at the top of the file it came from.
- **Error handling, converter:** structural failures (not a zip, missing presentation part) throw — caller errors; content failures never throw, they degrade per feature and per slide via `Diagnostics.add(kind, message)` (`extract/src/pptx/context.js`), printed to stderr by the CLI. Exit codes are a documented contract: 0 ok (diagnostics without errors still ok), 1 any error-kind diagnostic (or any under `--strict`), 2 usage/IO (`extract/pptx-to-html.js` header; CLI errors print `pptx-to-html: <msg>` via `fail()`).
- **Error handling, bash:** every script starts `#!/usr/bin/env bash` + `set -euo pipefail`; refusals/halts print a loud receipt to stderr with a non-zero exit (`HALT:`/`REFUSED:` prefixes in `.agents/skills/shippEdd/implement/scripts/merge-back.sh`, `dispatch-plan.sh`); missing tools fail loudly naming the hand-run command, never a silent fallback (`scripts/dispatch.sh` header). JSON config is read with grep/sed, no jq ("jq-free since phase 07", `auto-selftest.sh` header).
- **State:** the only machine-read state surface is `.planning/STATE.md` frontmatter (`next_action`, `progress`); phases advance only through explicit skills, nothing auto-fires (`.planning/STATE.md` comment, root `AGENTS.md`).
- **No linter/formatter for repo-owned code:** the only `.prettierrc`/`eslint.config.js`/`.editorconfig` in the tree belong to `vendor/dom-to-pptx/` (vendored, do not apply). Style is by precedent: 2-space indent, single quotes in JS.
- **Async:** Node's sync fs APIs dominate the engine (`readFileSync`/`writeFileSync` in `extract/pptx-to-html.js`); async appears at process boundaries (CLI subprocess spawns in tests, playwright in `render/`).

## Git

- **Commit style:** conventional prefixes with a scope — history is dominated by `chore(<phase-slug>): …` (94 of ~120 recent), plus `docs(<scope>):` and `fix(<scope>):`; scope is the phase slug, e.g. `chore(06-render-residuals): ship — tick roadmap`. Subtree syncs are squash commits (`Squashed '.agents/skills/shippEdd/' changes from …`).
- **Branches:** long-lived `master` (shipped skill), `stevedore` (distribution), `progressEdd` (this development branch); per-phase agent branches `agent/NN-slug/<base>` (e.g. `agent/06-render-residuals/master`), merged back via PRs (`Merge pull request #68 from progressEdd/agent/02-roundtrip-fidelity/progressEdd`).
- **Worktrees:** one per branch under `02-worktrees/` (contents gitignored, `README.md` tracked); create with `git worktree add 02-worktrees/<name> <branch>` per `02-worktrees/README.md`.
- **PR bodies** follow the template in `.agents/skills/shippEdd/review/pr-format.md` — `## Summary` (smallest view: tree/list/pseudocode), `## Evidence` (before/after), `## Merge Danger` (Door, Blast Radius).
- **Clean-checkout gates:** implement/merge scripts refuse to run on dirty checkouts beyond phase artifacts (`dispatch-plan.sh`, `merge-back.sh` HALT lines) — commit or stash before dispatching.
- **Remotes:** `origin` = `progressEdd/stevedore`, `template` = `progressEdd/project-template` (`git remote -v`).

## Where to add new code

- **New JS module:** match its capability's existing area and extension (`.js` in `extract/src/`, `.mjs` in `stevedore/scripts/` and `render/`), kebab-case, credit/decision comments at the top citing provenance — copy the header style of `extract/src/index.js`.
- **New CLI:** `#!/usr/bin/env node` + usage string + `fail(msg, code)` + documented exit codes, per `extract/pptx-to-html.js`.
- **New bash script:** `#!/usr/bin/env bash` + `set -euo pipefail` + header comment block carrying Usage and the decision references; shared shippEdd mechanics go in `.agents/skills/shippEdd/scripts/`, stevedore verification machinery in `.agents/skills/stevedore/scripts/`.
- **New phase artifacts:** copy shapes from `.agents/skills/shippEdd/bootstrap/templates/` into `.planning/phases/NN-slug/`; never hand-edit `STATE.md` body beyond the documented ~30-line summary.
- **New commits:** `chore(<phase-slug>): …` for workflow/state bookkeeping; `fix(<scope>):`/`docs(<scope>):` for tree changes; one logical change per commit, commits bearing the plan id are how verify detects executed plans (`dispatch-plan.sh` receipts).