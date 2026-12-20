# Phase 07 Sessions & Plan Assessment

**Written:** 2026-12-19 (post verify-round-3) — by the main-session assistant (zai/glm-5.3)
**Data source:** `~/.pi/agent/sessions/--…-stevedore--/` session logs (`.jsonl`), cross-checked against the 07-*-SUMMARY.md frontmatter, VERIFICATION.md, and the implement branch git log. All times local CST (UTC-6).

**Duration definition (this file):** *work time* = model inference (per-response `durationMs`) + code/tool execution + nested-agent runs (in-session `subagent` dispatches, whose time is recorded nowhere else). **Excluded:** time waiting for a human response, and dispatch-monitor waits (the orchestrators' `watch-wave.sh`/`.done`-marker polling loops that block while separately-dispatched executor/verifier sessions run — that time is already counted in those sessions' own rows, so including it would double-count). Wall-clock spans are given only for orientation in the accounting section.

Scope: stevedore-repo sessions from Fri 2026-12-18 and Sat 2026-12-19 — the full phase-07 lifecycle: forensics seed → define → implement (waves 1–6) → verify round 1 → fix round 1 (FX1/FX2) → verify round 2 → fix round 2 (FX3/FX4) → verify round 3.

## Session inventory

### Fri Dec 18

| Time | Work | Model | Session |
|---|---|---|---|
| 12:48–12:49 | 1m | zai/glm-5.3 | Pull latest shippEdd subtree into stevedore |
| 18:46–19:26 | 36m | zai/glm-5.3 | Forensics: manual stevedore run on the scrambled-formatting decks (surfaced the hidden-slide crash + residuals; seeded phase 07's todos) |
| 19:30–22:19 | **2h20m** | zai/glm-5.3 → maya/qwen4-35b-a3b | `/skill:define` — grilling + 6 plan writes (22m own turns + 118m nested plan-writer subagent; model switched ~4 min in when the CONTEXT override was set; excludes 23m waiting for grilling answers) |
| 19:39–19:57 | 17m | maya/qwen4-35b-a3b | Researcher: codebase scan (bash-dispatched with the override) |
| 22:19–00:32 | **7m** | zai/glm-5.3 | `/skill:implement` — wave dispatch (2h05m of watch-wave polling on the executors excluded — counted in their rows) |
| 22:22–22:25 | **3m** | maya/qwen4-35b-a3b | Executor: **07-01** hidden-slide capture |
| 22:25–22:33 | **8m** | maya/qwen4-35b-a3b | Executor: **07-02** arrow adj semantics |
| 22:33–23:04 | **30m** | maya/qwen4-35b-a3b | Executor: **07-03** off-slide export clip |
| 23:04–00:14 | **68m** | maya/qwen4-35b-a3b | Executor: **07-04** thin-stroke investigation |

### Sat Dec 19

| Time | Work | Model | Session |
|---|---|---|---|
| 00:14–00:26 | **12m** | maya/qwen4-35b-a3b | Executor: **07-05** live deck gate Day1–4 |
| 00:27–00:30 | **3m** | maya/qwen4-35b-a3b | Executor: **07-06** docs + sign-off |
| 02:03–02:03 | ~0m | zai/glm-5.3 | Aborted `/skill:review` start (restarted immediately) |
| 02:04–05:05 | **27m** | zai/glm-5.3 | `/skill:review` round 1 (2.5m own turns + 25m nested fix-plan writer; excludes 2h34m idle — user away between the initial skill invocation and the 04:35 re-invocation, during which the verifier ran in its own session) |
| 02:05–02:19 | 14m | maya/qwen4-35b-a3b | Verifier round 1 → **FAILED** (2 FR-04-scoped gaps) |
| 05:07–05:54 | **6m** | zai/glm-5.3 | `/skill:implement` fix round (41m of FX1/FX2 watch-wave polling excluded — counted in their rows) |
| 05:12–05:38 | **27m** | maya/qwen4-35b-a3b | Executor: **07-FX1** ancestor-clip export |
| 05:38–05:53 | **15m** | maya/qwen4-35b-a3b | Executor: **07-FX2** srcRect crop (landed → measured 26.54% vs bar ≤ 21.0 → reverted per regression law) |
| 14:34–16:58 | **35m** | zai/glm-5.3 | `/skill:review` round 2 (5.4m own turns + 30m nested fix-plan writer; excludes 1h02m human + 47m FX3/FX4 watching; also carried fix-round-2 dispatch via an in-session `/skill:implement` step) |
| 14:35–14:47 | 12m | maya/qwen4-35b-a3b | Verifier round 2 → **FAILED** (same 2 gaps, improved) |
| 16:07–16:48 | **40m** | maya/qwen4-35b-a3b | Executor: **07-FX3** border-area stroke alignment |
| 16:48–16:55 | **8m** | maya/qwen4-35b-a3b | Executor: **07-FX4** crop re-land (slide 17 restored 38.27 → 20.40%) |
| 16:58–17:08 | 10m | maya/qwen4-35b-a3b | Verifier round 3 → done (1 partial gap remains: FR-04 slide 9 at 8.93% vs the 5–8% clause) |
| 16:58–17:20 | — | zai/glm-5.3 | This session (interactive; excluded — human-wait dominated) |

## Implementation time per plan

Per plan, with the implementing model. All ten ran on qwen (`maya/qwen4-35b-a3b` — the `dispatch-plan.sh --model` override from `.pi/planning.json`, verified by each session's opening `model_change` event). Column definitions:

- **Work** — all machine time for the plan: model inference + tool execution (bash/test runs, regens, image diffs, file reads) + inter-turn dispatch overhead. Excludes human wait (none in these sessions — a dispatched executor never pauses for a human).
- **Inference** — pure model generation time only: the sum of each response's `durationMs` in the session log (thinking + token generation, per turn). It does **not** include tool execution — that difference is `Work − Inference` (e.g. 07-03: 30.3m work vs 21.0m inference → ~9m of land-e regen and test runs).
- **Summary** — the `duration:` value the executor self-reported in the plan's `NN-SUMMARY.md` frontmatter. It is the executor's estimate for the **entire plan run** (all tasks, tests, measurements) — *not* the time spent writing the summary file. Treat as unreliable: inflated 3–15× on code-heavy plans (caveat below).
- **Total** — executor-session wall-clock (first→last event). Work ≈ Total here; the small gap is inter-turn overhead.

| Plan | Model | Work | Inference | Summary | Total | Notes |
|---|---|---|---|---|---|---|
| 07-01 hidden slides | qwen | 3.0m | 2.7m | 25min | 3.1m | code + fixture + docs |
| 07-02 arrow adj | qwen | 8.2m | 8.1m | ~40min | 8.3m | + oracle fixture, family audit |
| 07-03 export clip | qwen | 30.3m | 21.0m | ~55min | 30.4m | measurement-heavy (land-e regen) |
| 07-04 thin strokes | qwen | 68.3m | 56.7m | ≈1h | 70.5m | heaviest: pre/post diff + component classification |
| 07-05 deck gate | qwen | 12.2m | 9.0m | 45min | 12.2m | 4 decks × full chain |
| 07-06 docs/sign-off | qwen | 2.5m | 2.3m | 40min | 2.6m | sweep + fidelity.md + SUMMARY |
| 07-FX1 ancestor clip | qwen | 26.7m | 24.0m | ~80min | 26.9m | RED witness + regen |
| 07-FX2 crop attempt | qwen | 14.6m | 11.5m | 30min | 14.7m | landed → measured → reverted |
| 07-FX3 border inset | qwen | 40.3m | 33.7m | 45min | 40.4m | regen + glyph-floor probe |
| 07-FX4 crop re-land | qwen | 7.5m | 5.8m | ~75min | 7.6m | converter fix + revert-of-revert + regen |
| **Total** | | **3h34m** | **2h55m** | — | **3h37m** | |

## Plan authorship by model

All ten plans were **implemented by qwen** — the Model column above. Authorship of the plan *documents* split by where each set was written:

| Plan set | Authored by | Authoring evidence |
|---|---|---|
| 07-01 … 07-06 (original six) | **qwen** — nested "Plan phase 07…" subagent (118m) inside the define session, which had switched to qwen at 19:34 and never switched back | the subagent's result confirms "Plans written: 07-01-PLAN.md … 07-06-PLAN.md" |
| 07-FX1 … 07-FX4 (fix plans) | **glm-5.3** — nested "Fix-plan…" subagents inside review r1 (FX1/FX2, 25m) and review r2 (FX3/FX4, 30m), both glm sessions | their results name the files written |

Mechanism (confirmed from `.pi/agents/*.md`: *"model: deliberately unpinned — the executor inherits the session model"*): bash-dispatched agents get the planning.json override; nested `subagent` calls inherit the parent session's model at dispatch time. The authorship split is therefore an artifact of *where* each plan was written — define (post-switch, on qwen) vs the review sessions (glm) — not of any per-plan model choice.

One-line summary: **glm planned the fixes, qwen planned the originals, and qwen implemented everything.** The plan-quality asymmetry noted in the assessment below (import-path slips and the FR-04 bar inconsistency in the originals; tighter pre-computed arithmetic in the FX plans) maps exactly onto that authorship line — a data point for model assignment next time.

## Work-time accounting

Total unique work across the phase: **8.7h** (520.7m), decomposed (the executors' *Total* column above sums to 3h37m wall vs 3h34m work — their ~3m share of the overhead row below):

| Component | Time |
|---|---|
| Model inference (`durationMs`, all sessions) | 4h52m |
| — of which qwen4-35b-a3b | ~4h07m |
| — of which glm-5.3 | ~45m |
| Nested agent runs (`subagent` tool: 6-plan writer 118m on qwen; FX fix-plan writers 25m + 30m on glm) | 2h53m |
| Local tool execution (bash, tests, regens, image diffs, reads) | ~48m |
| Inter-turn dispatch overhead | ~9m |

**Excluded by the duration definition:** 4h03m of human-response wait (grilling answers 23m, review-skill re-invocation idle 2h34m + 1h02m, forensics 4m) and 3h37m of dispatch-monitor polling in orchestrator sessions (watching the separately-dispatched executors — double-counted by construction, ≈ the executors' own 3h37m wall total). Wall-clock across all sessions was 16.4h over a ~21.5h calendar window.

**Model split of unique work:** qwen4-35b-a3b ≈ **6h47m (78%)** — research 17m, all 10 plan implementations 3h34m, all verification 36m, define's post-switch turns + nested plan-writer ~2h20m. glm-5.3 ≈ **1h54m (22%)** — forensics 36m, orchestration turns + the two glm-inherited fix-plan writers across review r1/r2 and the implement sessions. Per-plan models: see the *Implementation time per plan* table (Model column) and the *Plan authorship by model* section — plan implementation was 100% qwen.

**Exact model variants:** the local `maya/qwen4-35b-a3b` endpoint (localhost:8099, up since Dec 18) serves **Qwen4-35B-A3B FITQ 4.0 bpw** (`qwen4-fitq-4.0bpw` — maya's recommended quant, the one-file 30.2 GB package with MTP drafter + n-gram table) via the `maya-qwen4moe` engine on the **HIP (AMD ROCm) backend**, with q8 KV cache, 128K context, auto MTP+n-gram drafting, F16 mmproj vision (unused this phase — text only), the fitq-4.0bpw calibration file, and the refusal-direction ablation loaded but off. glm-5.3 = z.ai's hosted GLM-5.3 (default session model).

**Caveat — SUMMARY durations are unreliable:** the `duration:` frontmatter fields are the executor's self-reported estimates, inflated 3–15× on the code-heavy plans vs actual work time (07-06: claimed 40min, actual 2.5m; FX4: claimed ~75min, actual 7.5m). Measurement-heavy plans (07-04, FX3) match well. The short times are real: the plans were prescriptive enough that the local maya/qwen4-35b-a3b executor completed 07-01 (edit + 3-test chromium fixture + docs) in 3 minutes — verified in the session log, and verifier round 1 independently re-ran everything green.

## Plan assessment

### What the plan was

One plan per banked todo (11–14) + gate/docs plans, in 6 waves: 07-01 hidden-slide capture (FR-03/todo 12), 07-02 arrow adj semantics (FR-02/todo 13), 07-03 off-slide export clip (FR-04/todo 14), 07-04 thin-stroke offsets (FR-01/todo 11), 07-05 live deck gate (FR-05), 07-06 docs + sign-off — then a fix loop of 07-FX1…FX4 spawned by two FAILED verification rounds.

### Outcome scoreboard (as of verify round 3)

- **FR-03, FR-05: clean.** Exit-0 on hidden-slide decks (3/3 fixture), Day1–4 gate artifacts with paired page counts.
- **FR-02: green** (bentArrow honestly DEFERRED); authored non-default-adj arrows measurably improved (day1 p6 −76 px, day4 p5 −13 px).
- **FR-01: honestly inconclusive.** Classification showed the p06 targets were mostly *not* stroke-rounding (gradient-family, position-offset, font-floor); Lever A landed, day1 mean *rose* +0.0042 pp, regression law fired, reverted byte-exact. Verdict: ACCEPTED-FLOOR with full evidence.
- **FR-04: mechanism strong, numeric bar missed.** Slide 9: 12.41 → 10.76 (clip; isolated as converter drift) → 9.17 (FX1 ancestor clip) → 8.93 (FX3 border inset) — never the promised 5–8% band; residual is ~70k px of mono-glyph floor ink, proven rasterization-level by construction (Consolas and CSS monospace both fc-match to Hack). Slide 17: clip regression 20.83 → 38.27; FX2's crop hit 26.54 and was reverted; FX4 found the real root cause (converter `cropStyle` percentage-positioning math provably wrong — symmetric crop should map 50%, old formula yields 12.5%), fixed it with exact window-mapped `<img>` semantics, re-landed the crop: slide 17 restored to 20.40.

### Strengths (keep doing this)

- **Plan format:** frontmatter (issue/wave/deps), "standing facts" with exact verified code seams + environment quirks (bun-only, Node v24 glob-form, nix chromium), pre-written code, per-task verify commands with echo markers, atomic prefixed commits, pre-declared regression laws (default-adj identity; 07-04's land-then-revert-if-no-improvement).
- **Wave ordering:** capture default first (everything downstream rides it); measurement plan last among code plans so residuals aren't misattributed.
- **Design restraint:** hidden-slide fix = default + stderr notice + existing `--selector` escape hatch, no new flag. Oracle fixture against the vendored ECMA table instead of re-deriving the spec.
- **Honest-verdict discipline:** PARTIAL / REVERTED / ACCEPTED-FLOOR verdicts, RED witnesses, isolation controls (no-clip run proving the 12.41→10.76 drop was converter drift), deviations recorded in every SUMMARY. Nothing papered over.

### What I'd have done differently

1. **FR-04's numeric bar was arithmetically doomed at plan time.** Slide 9's residual is ~61k of 83.6k px glyph-floor ink — the same class CONTEXT decision 4 keeps *accepted*. Promising "into the siblings' 5–8% band" while keeping the floor accepted is internally inconsistent. Should have been a decomposed conditional bar (like FR-01 got): "stray-ink class retired to < N px, residual provably floor + named accepted classes, slide 9 ≤ ~9.5%." This one specification failure is what kept Gap 1 alive across all three verification rounds.
2. **The slide-17 regression was foreseeable.** Clamping partially-off-slide items is semantically wrong for intentional full-bleed overlays (`.vs-side` halves) — and the canonical deck had exactly those. 07-03 had a "nothing in-frame moves ±0.1%" criterion but no clamp-semantics pre-flight: inventory what actually gets clamped, choose drop/crop/clamp per item class, fixture the full-bleed case. That's what FX1/FX2/FX4 discovered iteratively at the cost of ~2 fix rounds.
3. **07-04's "implicated" bar counted components, not ink.** Eight STROKE-ROUNDING component families fired the lever, but the *named* targets (page-1 frame ~15k px) were gradient-family. Ink-weighted classification would have said "don't land Lever A," saving a land-measure-revert cycle. Against a 9.0% threshold, a 0.33 px stroke change is sub-threshold by construction.
4. **Plan-time consistency slips that every SUMMARY had to record as deviations:** the worktree path (`02-worktrees/agent/07-…/master` vs the orchestrator's `shippedd/implement/…` — wrong in all ten plans), 07-01's copied import paths, and three plans instructing executors to commit on the main checkout while the executor's git law forbids git outside the worktree. One dispatch-convention check at planning time removes all of them.
5. *(Hindsight, not a fair plan-time expectation)* the converter's latent `srcRect` bug that FX4 fixed — a "does our crop rendering match the reference exactly?" probe would have caught it, but it's a genuinely good in-flight discovery, including correcting FX2's wrong "LibreOffice did it" diagnosis.

### Verdict

~80% same plan. The decomposition, ordering, oracle approach, restraint, and regression laws are exactly right — and the process converted every residual from "unknown drift" to "measured, named, and dispositioned." The two real planning failures (over-promised FR-04 numbers, missing clamp-semantics pre-flight) are precisely what the two FAILED rounds and four FX plans were spent on. Execution quality was high throughout, and the model assignment worked well in hindsight — glm planned the fixes, qwen planned the originals, and qwen implemented everything (the override covered researcher/executor/verifier) — delivering 10 plans in 3h34m of executor work time with only small, honestly-recorded deviations.

**State at write time:** PR #152 open (`shippedd/implement/phase-07-fidelity-residuals` @ `159a825`); verify round 3 complete with one partial gap (FR-04 slide 9 = 8.93% vs the 5–8% clause) — the residual decision point is user acceptance (record in `## Accepted gaps`) vs a floor-re-opening lever.
