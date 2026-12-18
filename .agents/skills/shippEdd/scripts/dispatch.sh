#!/usr/bin/env bash
# shippEdd shared background dispatcher. Generic by design: the ROLE lives in
# the prompt file, not here, and run state lives wherever --state-dir says.
# Suite-root shared dispatcher (DISP-01): one copy serves every skill. Default
# state dir is the runs home resolved by runs-dir.sh (config-driven; default
# ${TMPDIR:-/tmp}/shippEdd) — NEVER under the planning state dir (DISP-02).
# The detached harness run (pi by default) flips its own marker (.running ->
# .done / .failed) and is never waited on or post-processed by this script.
#
# Harness-headless dispatch (phase 08, todo 21): the config's top-level
# "harness" key (runs-dir.sh harness; absent = pi) picks the executor. Every
# spawn keeps one contract: prompt on stdin, log at <runs>/<id>.log, PID in
# <id>.running, markers flipped by the run itself. pi is verified live and
# spawns in JSON mode (--mode json -p — stdout is a JSONL event stream,
# diagnostics on stderr) so --status can render the live readout (todo 20).
# claude is live-verified headless (prompt on stdin — todo 26's two live
# occurrences) and since phase 10 carries per-role permission flags + --model
# passthrough (CCS-03/06); its flag spelling (--allowedTools, comma-separated
# rules) is pinned from the banked live evidence and the research-validated
# rule syntax — no claude CLI on this machine to consult --help, so a live
# harness=claude mismatch is a one-line fix in the claude arm below. codex /
# omp are EXPERIMENTAL (decision 18): best-hypothesis invocations, unverified
# on this machine — a missing binary is a loud receipt naming the hand-run
# command, never a silent pi fallback. The other bootstrap harness tokens
# have no headless verb and are refused loudly.
# --model threads to pi and claude (CCS-06); codex/omp model flags remain
# unverified (a named risk in 10-RESEARCH — never guessed).
# --status appends the live readout per run (todo 20): task line, rolling
# tool-call log, turns/tokens/ctx/$/model footer — scripts/readout.sh.
#
# Usage:
#   dispatch.sh <id> <prompt-file> [--state-dir <dir>] [--model <model-id>] [--force]
#   dispatch.sh --status [--state-dir <dir>]
#
# Abort semantics: to stop a run, kill the PID recorded in its .running marker.
# An aborted run never flips — a stale .running marker whose PID is dead means
# aborted/failed; the next orchestrator visit offers cleanup (inspect the log,
# then delete the stale marker before redispatching). A MISSING state dir
# means "state unknown" — never a failure: derive plan state from artifacts.
# SHIPPEDD_EXECUTOR_CMD (env): when set, dispatched runs launch that command
# instead of the configured harness — the deterministic-selftest hook
# (AUTO-07). The env hook WINS over the config harness (selftest
# determinism); split on spaces; --model is ignored in this mode.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
root="$(git rev-parse --show-toplevel 2>/dev/null || pwd)"
default_dir="$("$here/runs-dir.sh" home)"
disp_path() {  # POL-02 + DISP-03 display law + todo 16: repo-relative, then ~/ for
  # home-dir paths, then absolute — unless runs.absolute_paths opts into absolute
  if [ "$("$here/runs-dir.sh" display)" = absolute ]; then printf '%s' "$1"
  else
    case "$1" in
      "$root"/*)  printf '%s' "${1#"$root"/}" ;;
      "$HOME"/*)  printf '~%s' "${1#"$HOME"}" ;;   # home paths render ~/… (todo 16)
      *)          printf '%s' "$1" ;;
    esac
  fi
}

claude_rules() {  # CCS-03 (todo 26): the per-role permission rule list — ONE comma-separated
  # --allowedTools value for the claude arm. Canonical syntax per 10-RESEARCH:
  # Bash(<cmd>:*) prefixes; Edit(path) covers every file-editing tool (never
  # Write(...) rows); paths repo-root-relative (runs spawn from the repo root,
  # so relative specifiers resolve under either path-root reading). The Bash
  # list is the banked live-evidence set plus the suite's own script
  # invocations, the marker-flip/marker-scan commands, and the verify-command
  # staples (cd included: plans' verify blocks chain `cd … && …`, and Claude
  # Code checks compound commands per segment — todo 26's live evidence).
  # Scopes: scan/researcher/verifier = state-dir writes; executor = its
  # worktree + the SUMMARY cross-tree write.
  local plan_state scope
  plan_state="$($here/state-dir.sh)"
  local rules=(
    'Bash(git:*)' 'Bash(mv:*)' 'Bash(cp:*)' 'Bash(mkdir:*)' 'Bash(mktemp:*)'
    'Bash(printf:*)' 'Bash(echo:*)' 'Bash(python3:*)' 'Bash(grep:*)' 'Bash(sed:*)'
    'Bash(awk:*)' 'Bash(wc:*)' 'Bash(test:*)' 'Bash(find:*)' 'Bash(ls:*)'
    'Bash(cat:*)' 'Bash(head:*)' 'Bash(tail:*)' 'Bash(cd:*)' 'Bash(kill -0:*)'
    'Bash(bash -n:*)'
    'Bash(bash .agents/skills/shippEdd/scripts/state-dir.sh:*)'
    'Bash(bash .agents/skills/shippEdd/scripts/runs-dir.sh:*)'
    'Bash(bash .agents/skills/shippEdd/scripts/gh-mirror.sh:*)'
  )
  case "$role" in
    researcher|verifier) rules+=("Edit($plan_state/phases/**)") ;;
    scan)                rules+=("Edit($plan_state/codebase/**)") ;;
    executor)
      case "$wt_ctx" in
        "$root")   scope='**' ;;                 # branch mode: the main checkout is the work context
        "$root"/*) scope="${wt_ctx#"$root"/}" ;; # in-repo worktree: repo-relative (either root reading)
        *)         scope="$wt_ctx" ;;            # outside the repo (tmp runs home): absolute — the one
                                                 # reading-dependent spelling, accepted and noted
      esac
      rules+=("Edit($scope/**)" "Edit($plan_state/phases/**)")
      ;;
  esac
  local IFS=','
  printf '%s\n' "${rules[*]}"
}

if [ "${1:-}" = "--status" ]; then
  shift
  runs="$default_dir"
  if [ "${1:-}" = "--state-dir" ]; then runs="${2:?--state-dir needs a value}"; shift 2; fi
  for marker in "$runs"/*.running "$runs"/*.done "$runs"/*.failed \
                "$runs"/*/*.running "$runs"/*/*.done "$runs"/*/*.failed; do
    [ -f "$marker" ] || continue
    id="$(basename "${marker%.*}")"
    pid="$(head -n1 "$marker" 2>/dev/null | grep -oE '[0-9]+' || true)"
    alive=dead
    if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null; then alive=alive; fi
    size=0
    [ -f "${runs}/$id.log" ] && size="$(wc -c < "${runs}/$id.log" | tr -d '[:space:]')"
    printf '%s  %s  pid %s %s  log %s bytes  %s\n' "$id" "${marker##*.}" "${pid:-?}" "$alive" "$size" "$(disp_path "${runs}/$id.log")"
    bash "$here/readout.sh" "$(dirname "$marker")" "$id" 2>/dev/null || true   # todo 20: the live readout block
  done
  exit 0
fi

usage='usage: dispatch.sh <id> <prompt-file> [--state-dir <dir>] [--model <model-id>] [--role <researcher|scan|executor|verifier>] [--wt <path>] [--force] | dispatch.sh --status [--state-dir <dir>]'
id="${1:?$usage}"
prompt="${2:?$usage}"
shift 2
runs="$default_dir"; model=(); force=0; role=""; wt_ctx=""
while [ $# -gt 0 ]; do
  case "$1" in
    --state-dir) runs="${2:?$usage}"; shift 2 ;;
    --model) model=(--model "${2:?$usage}"); shift 2 ;;
    --role) role="${2:?$usage}"; shift 2 ;;
    --wt)   wt_ctx="${2:?$usage}"; shift 2 ;;
    --force) force=1; shift ;;
    *) echo "unknown option: $1" >&2; exit 1 ;;
  esac
done

case "$role" in   # CCS-03: role validation — loud, never a silent wrong-scope spawn
  ''|researcher|scan|verifier) ;;
  executor) [ -n "$wt_ctx" ] || { echo "error: --role executor needs --wt <path> (the run's work context)" >&2; exit 1; } ;;
  *) echo "error: unknown role '$role' (want researcher | scan | executor | verifier)" >&2; exit 1 ;;
esac

mkdir -p "$runs"
case "$prompt" in /*) ;; *) prompt="$PWD/$prompt" ;; esac
if [ "$force" -eq 0 ] && { [ -e "$runs/$id.running" ] || [ -e "$runs/$id.done" ] || [ -e "$runs/$id.failed" ]; }; then
  echo "refused: run '$id' already has a marker in $(disp_path "$runs") (use --force to redispatch)" >&2; exit 1
fi
[ -f "$prompt" ] || { echo "no such prompt file: $prompt" >&2; exit 1; }
if [ "$force" -eq 1 ]; then rm -f "$runs/$id.running" "$runs/$id.done" "$runs/$id.failed"; fi

cd "$root"
exec_cmd="${SHIPPEDD_EXECUTOR_CMD:-}"   # 05-01 deviation: hoisted so the env var is named once in code
if [ -n "$exec_cmd" ]; then
  # Deterministic-testing hook (AUTO-07): run an arbitrary command as the
  # executor instead of the configured harness (auto-selftest.sh injects
  # scripted executors this way; the command reads the prompt on stdin,
  # exactly like pi). Split on spaces; --model, --role and --wt are ignored in this mode.
  # The env hook WINS over the config harness (selftest determinism).
  read -r -a runner <<< "$exec_cmd"
  nohup "${runner[@]}" < "$prompt" > "${runs}/$id.log" 2>&1 &
else
  harness="$("$here/runs-dir.sh" harness)"
  runner=()
  case "$harness" in
    pi)     runner=(pi --mode json -p ${model[@]+"${model[@]}"}) ;;   # JSON events → the --status live readout (todo 20)
    claude)  # prompt on stdin, live-verified (todo 26); phase 10 adds --model passthrough
             # (CCS-06, pi's mechanism) and per-role --allowedTools flags (CCS-03). No
             # --permission-mode: the per-role allow list IS the scoping — blanket modes
             # (acceptEdits/bypassPermissions) would widen past the run's sanctioned scope.
      if [ -n "$role" ]; then
        runner=(claude -p ${model[@]+"${model[@]}"} --allowedTools "$(claude_rules)")
      else
        runner=(claude -p ${model[@]+"${model[@]}"})
      fi ;;
    codex)  runner=(codex exec -) ;;   # experimental: '-' reads the prompt on stdin
    omp)    runner=(omp -p) ;;         # experimental: pi-lineage hypothesis
    opencode|hermes|cursor|gemini|github-copilot|custom)
      echo "error: harness '$harness' has no headless dispatch mapping (supported: pi, claude, codex, omp — todo 21)" >&2
      echo "  remove \"harness\" from <state>/config.json to fall back to pi (absent = pi), or run the prompt by hand" >&2
      exit 1 ;;
    *)
      echo "error: unknown harness '$harness' (want pi | claude | codex | omp | opencode | hermes | cursor | gemini | github-copilot | custom)" >&2
      exit 1 ;;
  esac
  if [ "${runner[0]}" != pi ] && ! command -v "${runner[0]}" >/dev/null 2>&1; then
    # decision 18's graceful failure: spawn fails → the receipt names the
    # hand-run command; the dispatch never blocks (exit 1, visible, immediate —
    # the orchestrator sees the failure, no hang, no silent pi fallback).
    echo "harness unavailable: ${runner[0]} not found on PATH (experimental harness — best-hypothesis invocation, unverified here; todo 21)" >&2
    echo "  hand-run: ${runner[*]} < \"$prompt\" > \"${runs}/$id.log\" 2>&1 — then flip the markers by hand (mv \"${runs}/$id.running\" \"${runs}/$id.done\")" >&2
    echo "  or remove \"harness\" from the config (absent = pi), or install ${runner[0]}" >&2
    exit 1
  fi
  nohup "${runner[@]}" < "$prompt" > "${runs}/$id.log" 2>&1 &
fi
pid=$!
printf '%s\n' "$pid" > "$runs/$id.running"
printf 'dispatched %s (PID %s) → %s\n' "$id" "$pid" "$(disp_path "${runs}/$id.log")"
