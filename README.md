# shippEdd
A series of prompts for your ai coding agent

## What is shippEdd?

A phase-loop workflow for your AI coding agent: work travels an explicit, verifiable loop — **discuss → research → plan → execute → verify → ship** — one roadmap phase per lap, driven entirely by named skills. Six of them:

| Skill | Job |
|-------|-----|
| `/skill:bootstrap` | Once per repo — the onboarding wizard. Scaffolds the planning skeleton (`.planning/`: `ROADMAP.md`, `STATE.md`, `REQUIREMENTS.md`, `config.json`) and wires the subagent personas into your harness. |
| `/skill:define` | Grills the roadmap's next phase. Decisions settle into the phase's `CONTEXT.md` the moment they're made; a planner turns them into task-block plans with runnable verify commands. |
| `/skill:implement` | Executes the plans **unattended** in the phase's single implement worktree (`shippedd/implement/phase-<NN>-<slug>` branch). Each plan lands a `SUMMARY`; one merge at phase end opens the phase's single PR. |
| `/skill:review` | Dispatches a **fresh-context verifier** that actually runs every verify command and writes `VERIFICATION.md`. Gaps become fix plans that loop back through implement; a green verdict ships. |
| `/skill:todo` | The intake valve — bank stray work mid-anything; promote the pile to a phase later. |
| `/skill:wayfind` | Lost? Reads the state off disk and hands you position, run board, and the one command to type. |

## The flow

```text
/skill:bootstrap ──► /skill:define ──► /skill:implement ──► /skill:review ──┐
 (once per repo)           ▲                  ▲                             │
                           │                  └────── fix plans ◄ gaps ─────┤
                           └────────────────── next phase ◄─────────────────┘

                     skills that can be run anytime:
                     /skill:todo
                     /skill:wayfind
```

The same loop as a numbered sequence — every step is a fresh session, and each skill ends by naming the next command:

1. **`/skill:bootstrap`** (once) — the wizard detects what it can from the repo and asks only the real decisions (harness, state dir, git policy, the opt-in GitHub mirror), then scaffolds `.planning/` and points at define.
2. **`/skill:define`** — the interview: at most 3 questions per round, each with a recommendation; settled decisions land in `CONTEXT.md` immediately; the planner writes the plan files; you approve from a compact summary.
3. **`/skill:implement`** — the whole plan list runs unattended (the default; `manual` stops between plans); a plan counts as executed only when its `SUMMARY` carries `status: complete`; merge-back at phase end opens the phase's single PR.
4. **`/skill:review`** — the verifier, fresh-context, trusts nothing but the tree: it traces every requirement to evidence and actually runs every verify command, writing `VERIFICATION.md`. Gaps become fix plans (`NN-FX1-PLAN.md`) that ride back through implement, then re-review. A green verdict (or every gap accepted) ships: todos graduate, the roadmap ticks, and the final PR body is composed (Summary / Evidence / Merge Danger).
5. **You merge the PR** — the user's merge is the final review gate. Then `/skill:define` for the next phase; when the roadmap runs dry, review says so and `/skill:todo` banks what's next.

### Skills that can be run anytime

- **`/skill:todo`** — the intake valve: banks a stray note as `todos/pending/NN-slug.md`, answers in one line; `--promote` turns the pile into a roadmap phase for `/skill:define`.
- **`/skill:wayfind`** — the compass: reads the state off disk (position, run board, roadmap line) and names the one command to type — never dispatches, never edits state.

## The planning folder

Everything the workflow knows lives on disk, in `.planning/` (its name can be changed at setup). A typical one:

```text
.planning/
├── ROADMAP.md              # the phase list, a summary of current and past work performed
├── REQUIREMENTS.md         # what the project must do — numbered, each mapped to its phase
├── STATE.md                # the current status of a given phase
├── RELEASES.md             # the shipped history, one entry per release
├── config.json             # settings for the workflow itself (runs, PRs, GitHub mirror)
├── codebase/               # notes the AI writes about your existing code
├── todos/
│   ├── pending/            # ideas and bugs parked for later
│   └── done/               # parked notes a shipped phase finished
└── phases/                 # one folder per phase, in roadmap order
    ├── 01-project-setup/
    └── 02-user-login/
        ├── 02-CONTEXT.md        # decisions made while planning this phase
        ├── 02-RESEARCH.md       # background gathered while planning
        ├── 02-01-PLAN.md        # plan 01 — exact files, changes, and how to check each
        ├── 02-01-SUMMARY.md     # what was actually done — complete means finished
        ├── 02-FX1-PLAN.md       # a fix plan, written when a check found a problem
        └── VERIFICATION.md      # every check re-run independently, plus the verdict
```

What each piece is for. The three headline files answer different questions — `ROADMAP.md`: what's the plan, in what order? `REQUIREMENTS.md`: what does "done" mean? `STATE.md`: where are we right now?

- **`ROADMAP.md`** — the project as a checklist of phases. A ticked box means shipped — only review's ship step ever ticks one.
- **`REQUIREMENTS.md`** — the project's contract: what it must do, as numbered requirements (REQ-01, REQ-02, …) each mapped to the phase that delivers it. Review checks the finished work against this list before anything ships. It's versioned (v1, v2, …) — when the contract changes, old versions move into RELEASES.md.
- **`STATE.md`** — a one-glance status page: which phase is live and the next command to run. A new session reads it to pick up where you left off.
- **`RELEASES.md`** — the shipped history. Every few shipped phases, review folds them into one release entry — dates, commits, what shipped, and the superseded requirement versions — then trims the roadmap back to what's still live and keeps only the current requirements version. Nothing is ever deleted.
- **`config.json`** — the workflow's own settings: where background runs happen, whether finished work lands as a PR or a direct merge, and the optional GitHub issue mirror. A missing key means the default.
- **`codebase/`** — short notes the AI writes about your existing code — the stack, architecture, conventions, and how it's tested — so later sessions start informed.
- **`todos/`** — the parking lot: `pending/` holds ideas and bugs captured mid-work; when a phase ships, its notes move to `done/`.
- **`phases/<NN>-<slug>/`** — one folder per phase, holding its full record: the decisions made while planning it (`CONTEXT.md`), background gathered first (`RESEARCH.md`), the work orders (`NN-YY-PLAN.md` — exact files, changes, and a command that checks each result), what was actually done (`NN-YY-SUMMARY.md`, `status: complete` = finished), fix plans for problems a check caught (`NN-FX1-PLAN.md`), and the final independent check that re-ran everything (`VERIFICATION.md`).
## Use shippEdd in your project

Embed these skills into any repo with `git subtree`. On pi, opencode, cursor, codex, gemini, and github copilot hosts they live under `.agents/skills/shippEdd/`, where those harnesses discover them. **Claude Code hosts are the exception**: Anthropic doesn't support the `.agents/skills/` convention — Claude Code discovers skills only under `.claude/skills/` — so install there instead (docs-only: shippEdd ships no discovery machinery, no hooks, no link scripts).

### Add
```bash
git subtree add --prefix=.agents/skills/shippEdd https://github.com/progressEdd/shippEdd.git master --squash
```

### Add (Claude Code hosts)
```bash
git subtree add --prefix=.claude/skills https://github.com/progressEdd/shippEdd.git master --squash
```
The six skills land directly where Claude Code reads them (`.claude/skills/bootstrap/SKILL.md`, …). The suite's scripts, personas, prompts, and templates ride along under the same prefix: wherever a skill references `.agents/skills/shippEdd/…`, read `.claude/skills/…` on a Claude host — same tree, different prefix (the tip below applies to any prefix). Headless `claude -p` dispatch also needs the permission rules bootstrap surfaces at setup — apply them by hand or via `/permissions`.

### Pull updates
```bash
git subtree pull --prefix=.agents/skills/shippEdd https://github.com/progressEdd/shippEdd.git master --squash
```

### Contribute changes back
Edits made in your embedded copy can be pushed back as a branch for review:
```bash
git subtree push --prefix=.agents/skills/shippEdd https://github.com/progressEdd/shippEdd.git my-changes
```

> Tip: `git subtree` commands accept any prefix path — `.agents/skills/shippEdd` just matches the
> convention used by this repo's agent harness. To see this subtree setup in action, look at this
> repo's [`progressEdd`](https://github.com/progressEdd/shippEdd/tree/progressEdd/.agents/skills/shippEdd)
> branch, which embeds `master` at that path and keeps it synced with:
> `git subtree merge --prefix=.agents/skills/shippEdd master --squash`.

## Configuration reference

Every shippEdd config key — workflow toggles, run placement, merge-back disposition, and the opt-in GitHub mirror (`github.*`) — is documented in one place: [`bootstrap/README.md`](bootstrap/README.md#configuration-reference). Absent keys mean documented defaults; two exceptions are noted there (`workflow.ui_phase` is always written at setup, and `github.mirror` is opt-in — absent means off). Path display in receipts and `--status`: repo-relative inside the repo, `~/…` for paths under your home directory, absolute elsewhere — `runs.absolute_paths` opts into absolute (todo 16).

## Fresh sessions at every handoff

Every skill ends by naming the next command — run it in a fresh session (clear the current context first). That is always safe: nothing load-bearing lives in the conversation. Grilled decisions sit in `.planning/phases/<NN>-<slug>/NN-CONTEXT.md`, execution records in the `NN-YY-SUMMARY.md` files, run state in transient markers under the config-driven runs home (advisory; artifacts are the truth), and `STATE.md` frontmatter (`next_action`, `progress`) is the machine-read router — the next session rebuilds its position from disk alone. Research, verification, and execution already run detached in fresh contexts by design; clearing between skill invocations gives your orchestrating session the same clean start.
