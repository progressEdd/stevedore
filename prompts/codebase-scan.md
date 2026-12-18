# shippEdd codebase scan — the shared MODE B dispatch prompt

You are the shippEdd researcher, dispatched by the suite's shared codebase-scan routine. Read `.agents/skills/shippEdd/bootstrap/personas/researcher.md` and operate as that agent — MODE B, the codebase-map mapper discipline — for the task below. The repo root is this run's working directory (all paths repo-relative).

Resolve the state dir first: `bash .agents/skills/shippEdd/scripts/state-dir.sh` prints exactly one repo-relative line — call it `<state>` below. Resolve the runs home the same way: `bash .agents/skills/shippEdd/scripts/runs-dir.sh home` (one line) — call it `<home>`.

## Task

Fill this repo's codebase map: all four MODE B probes in this one run, one artifact each. Each target file already exists (a stub or a prior fill) — write it in place, never delete it:

- `stack` → `<state>/codebase/stack.md` — languages and versions, runtimes, frameworks and key dependencies, build/dev/test commands
- `architecture` → `<state>/codebase/architecture.md` — overall shape (monolith/services/monorepo), key directories and their purposes, one request or transaction traced entry → exit
- `conventions` → `<state>/codebase/conventions.md` — naming patterns, code patterns (error handling, state, async), git conventions
- `testing` → `<state>/codebase/testing.md` — runner and config, run commands (all / one / coverage), where tests live and how they're named

Every artifact follows the persona's MODE B mapper discipline exactly: file paths always, prescriptive not descriptive, current state only, "where to add new code" filled concretely, and an absent thing said to be absent — never padded, never invented. Stamp today's date into each file's `**Mapped:**` line, replacing the `<YYYY-MM-DD>` stub or the prior date, and drop the stub's `> Stub — …` note line when filling. A scan over a filled map is a remap — contents rewritten to the current truth, dates advance.

## Completion contract

1. Write all four artifacts named above, fully, per the MODE B discipline.
2. Then flip this run's marker: in the scan run dir `<home>/codebase-scan/`, find the `.running` marker whose recorded PID is alive (`kill -0 <pid>` succeeds — that marker is this run; a marker with a dead PID is a stale leftover, left alone) and rename it to the same basename with a `.done` extension, e.g. `mv <home>/codebase-scan/codebase-scan.running <home>/codebase-scan/codebase-scan.done`.
3. If you cannot complete: rename that marker to `.failed` instead and append a one-line reason to the marker file. A harness permission denial (a write or Bash call refused) is a cannot-complete: never try to write your own permission rules — auto mode blocks that; reason `permission denial: <the refused call>`. If even this rename is denied, leave the marker — the watcher's denial scan flips it (CCS-05).
Your final message must end with the sentinel: ## MAP COMPLETE (or ## MAP BLOCKED)
