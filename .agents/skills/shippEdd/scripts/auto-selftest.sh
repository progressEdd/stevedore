#!/usr/bin/env bash
# shippEdd cumulative selftest (AUTO-07 layer 1; DISP-06) — moved to the suite-root scripts/ home by phase 05.
# simulation of the sequential auto loop: mirrors this repo's worktree layout
# (orchestrator branch at the repo root, target branch in a sibling worktree,
# per-target implement worktrees under $TMPDIR), copies this skill tree into the
# sandbox, and drives the REAL dispatch-plan.sh / watch-wave.sh /
# merge-back.sh with scripted executors injected via SHIPPEDD_EXECUTOR_CMD.
# Cases: (1) sequential-topology refusal, (2) happy-path watch + worktree
# reuse, (3) fail-once bounded recovery via --fix-instructions, (4) attempt
# budget exhaustion (3 attempts, 4th refused), (5) clean per-target
# merge-back incl. the AUTO-01 branch delete + idempotent re-run,
# (6) DRIFT halt recovered within the merge budget, (7) merge-budget refusal
# on a fresh agent-branch generation. Phase 05 adds (8) dispatcher migration
# (shared dispatch, nothing under .planning/), (9) config-driven placement,
# (10) no-worktrees branch fallback, (11) PR receipt fallback, (12) PR create
# via fake gh (DISP-06). Phase 06 adds (13) mirror off + version-floor gate,
# (14) fake-gh capture sweep (parent/sub-issues/tasklist/caches), (15) tasklist
# flip + never-block, (16) guarded close + pr-body + merge-back PR-body
# integration, (17) ship sweep (MIR-09). Phase 07 adds (18) the jq-free mirror
# config law: flat-key defaults, labels[0], loud corrupt-config receipt (todo 13).
# Phase 07 adds (19) the shared watcher engine's research + verify kinds (todo 11).
# Phase 08 adds (20) the single-landing-branch law: 09-demo fixtures unified
# to one target, the trunk DRIFT drill relocated to 12-drift, and a
# mixed-target phase refused visibly (todo 14).
# Phase 08 adds (21) harness-headless dispatch: absent=pi, JSON-mode spawn
# interception, experimental-missing and no-mapping refusals, corrupt-config
# loud query (todo 21).
# Phase 08 adds (22) the --status live readout: task line, tool-call arrow
# log, usage footer rendered from a JSONL log (todo 20).
# Phase 08 adds (23) the tilde display law: a runs home under $HOME renders
# ~/ in dispatch receipts (todo 16).
# Phase 10 re-points the fixtures to the shippEdd/implement/phase-… branch tree
# (CCS-01, todo 25) — same cases and check count, new names; merge bubbles,
# worktree paths, branch refs, and receipts follow the branch rename.
# Phase 10 adds (24) the claude headless mapping: per-role --allowedTools
# permission flags + --model passthrough, asserted via a fake claude binary
# (todo 26, CCS-03/06).
# Phase 10 adds (25) the denial-orphaned marker flip with the hand-apply
# recovery receipt (CCS-05).
# Prints one line per check; ends with SELFTEST PASSED/FAILED. Touches nothing
# outside its own $TMPDIR sandbox.
#
# Usage: auto-selftest.sh   (run from anywhere; needs git + bash — jq-free since phase 07, todo 13)
set -uo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
skill_src="$(cd "$here/.." && pwd)"               # the shippEdd skill tree (scripts/ sits at its root since phase 05)
tmp="$(mktemp -d -t shippEdd-auto-selftest.XXXXXX)"
export TMPDIR="$tmp/tmp"; mkdir -p "$TMPDIR"
cleanup() { rm -rf "$tmp"; }
trap cleanup EXIT

pass=0; fail=0
ok()  { pass=$((pass + 1)); echo "  ok: $1"; }
bad() { fail=$((fail + 1)); echo "FAIL: $1" >&2; }

repo="$tmp/repo"
git init -q "$repo"
git -C "$repo" config user.email selftest@shippEdd.invalid
git -C "$repo" config user.name "shippEdd selftest"
git -C "$repo" checkout -q -b trunk
git -C "$repo" commit -q --allow-empty -m init
mkdir -p "$repo/.planning/phases/09-demo" "$repo/.agents/skills"
cp -R "$skill_src" "$repo/.agents/skills/shippEdd"
rm -rf "$repo/.agents/skills/shippEdd/.git"   # vendored as plain files — a gitlink copy would read dirty
                                              # once auto-selftest.sh is tracked at the source
rm -f "$repo/.agents/skills/shippEdd/scripts/auto-selftest.sh"  # never run the copy
for spec in 09-01:prod 09-02:prod 09-03:prod 09-04:prod 09-05:prod 09-06:prod 09-07:prod; do
  pid_="${spec%%:*}"; tgt_="${spec##*:}"
  printf -- '---\nwave: %s\ndepends_on: []\ntarget: %s\n---\n\n# Plan %s: selftest fixture\n' \
    "${pid_#*-}" "$tgt_" "$pid_" > "$repo/.planning/phases/09-demo/$pid_-PLAN.md"
done
mkdir -p "$repo/.planning/phases/12-drift"
printf -- '---\nwave: 1\ndepends_on: []\ntarget: trunk\n---\n\n# Plan 12-01: selftest fixture (trunk)\n' \
  > "$repo/.planning/phases/12-drift/12-01-PLAN.md"
git -C "$repo" add -A
git -C "$repo" commit -q -m "plans + vendored skill copy"
git -C "$repo" worktree add -q "$tmp/prod-wt" -b prod    # target branch in a SIBLING worktree
S="$repo/.agents/skills/shippEdd/implement/scripts"
cd "$repo"

# ---- scripted executor: reads the composed prompt on stdin, plays the role.
cat > "$tmp/fake-executor.sh" <<'EOF'
#!/usr/bin/env bash
set -u
prompt="$(cat)"
wt="$(printf '%s\n' "$prompt" | sed 's/^.* \(Your working tree:\)$/\1/' | sed -n '/^Your working tree:$/{n;p}' | sed 's/^  //')"   # deviation (05-05-D4): the prompt carries "Your working tree:" as a sentence tail, not a standalone line — normalize, then the plan's extractor
smry="$(printf '%s\n' "$prompt" | grep -m1 -E '^  .*SUMMARY\.md$' | sed 's/^  //')"
runmark="$(printf '%s\n' "$prompt" | grep -m1 -oE 'mv [^ ]+\.running [^ ]+\.done' | awk '{print $2}')"
attempt="$(printf '%s\n' "$prompt" | grep -m1 -oE 'attempt [0-9]+ of at most 3' | grep -oE '[0-9]+' | head -n1)"
id="$(basename "${smry%-SUMMARY.md}")"
failed="${runmark%.running}.failed"
if [ "${FAKE_MODE:-ok}" = "always-fail" ] \
   || { [ "${FAKE_MODE:-ok}" = "fail-once" ] && [ "$attempt" = "1" ]; }; then
  mv "$runmark" "$failed"
  printf 'synthetic failure (%s), plan %s, attempt %s\n' "${FAKE_MODE:-ok}" "$id" "${attempt:-?}" >> "$failed"
  exit 0
fi
[ "${FAKE_MODE:-ok}" = "slow-ok" ] && sleep 8
cd "$wt" || exit 1
echo "fake work $id" > "fake-$id.txt"
git add "fake-$id.txt" && git commit -q -m "chore($id): synthetic executor work"
mkdir -p "$(dirname "$smry")"
cat > "$smry" <<EOF2
---
status: complete
duration: 1m
key-files:
  created:
    - fake-$id.txt
  modified: []
requirements-completed: []
key-decisions: []
deviations: none
---

# Plan $id Summary: synthetic executor work

One synthetic commit on the per-target implement branch.

## Accomplishments

- fake-$id.txt lands on the implement branch
EOF2
mv "$runmark" "${runmark%.running}.done"
echo "## EXECUTION COMPLETE"
EOF
chmod +x "$tmp/fake-executor.sh"

disp() {  # disp <FAKE_MODE> <id> <target> [extra args...]
  local mode="$1" id="$2" tgt="$3"; shift 3
  FAKE_MODE="$mode" SHIPPEDD_EXECUTOR_CMD="$tmp/fake-executor.sh" \
    bash "$S/dispatch-plan.sh" "$id" ".planning/phases/09-demo/$id-PLAN.md" "$tgt" "$@"
}

echo "case 1 — sequential guard (AUTO-05)"
out1="$(disp slow-ok 09-01 prod)"; echo "$out1"
out2="$(disp ok 09-02 prod 2>&1)" ; rc2=$?
if [ "$rc2" -ne 0 ] && printf '%s' "$out2" | grep -qF 'REFUSED: plan 09-01 is still executing in the prod worktree (sequential topology)'; then
  ok "second live executor in the prod worktree refused"
else
  bad "expected REFUSED, got: $out2"
fi
w="$(bash "$S/watch-wave.sh" .planning 09 demo 09-01 2>&1)"; wrc=$?
if [ "$wrc" -eq 0 ] && printf '%s' "$w" | grep -qF 'resolved 09-01: executed (SUMMARY complete)'; then
  ok "watch resolves 09-01 executed (exit 0)"
else
  bad "watch 09-01 rc=$wrc out=$w"
fi

echo "case 2 — worktree reuse across plans of one target"
out="$(disp ok 09-02 prod)"; echo "$out"
if printf '%s' "$out" | grep -qF 'reused prod worktree (branch shippedd/implement/phase-09-demo)'; then
  ok "09-02 reuses the per-target prod worktree"
else
  bad "expected worktree reuse, got: $out"
fi
w="$(bash "$S/watch-wave.sh" .planning 09 demo 09-02 2>&1)"; wrc=$?
[ "$wrc" -eq 0 ] && ok "watch resolves 09-02 executed" || bad "watch 09-02 rc=$wrc out=$w"

echo "case 3 — fail-once bounded recovery with --fix-instructions (AUTO-03)"
out="$(disp fail-once 09-03 prod)"; echo "$out"
w="$(bash "$S/watch-wave.sh" .planning 09 demo 09-03 2>&1)"; wrc=$?
if [ "$wrc" -eq 2 ] && printf '%s' "$w" | grep -qF 'resolved 09-03: failed — synthetic failure (fail-once)' \
   && printf '%s' "$w" | grep -qF '(attempt 1/3)'; then
  ok "first attempt fails, watch exits 2 with the reason and budget"
else
  bad "expected fail attempt 1/3 exit 2, rc=$wrc out=$w"
fi
fix="$TMPDIR/shippEdd/09-demo/09-03/fix-1.md"
printf 'Diagnosis: injected synthetic first-attempt failure.\nFix: run the plan again; the failure is synthetic. Verify fake-09-03.txt lands on the branch and the SUMMARY writes.\n' > "$fix"
out="$(disp fail-once 09-03 prod --force --fix-instructions "$fix")"; echo "$out"
w="$(bash "$S/watch-wave.sh" .planning 09 demo 09-03 2>&1)"; wrc=$?
if [ "$wrc" -eq 0 ] && printf '%s' "$w" | grep -qF 'resolved 09-03: executed (SUMMARY complete)'; then
  ok "recovery dispatch succeeds on attempt 2"
else
  bad "expected executed on attempt 2, rc=$wrc out=$w"
fi
n="$(wc -l < "$TMPDIR/shippEdd/09-demo/09-03/attempts" | tr -d '[:space:]')"
[ "$n" -eq 2 ] && ok "attempt ledger shows 2 dispatches" || bad "attempts file has $n lines, expected 2"

echo "case 4 — budget exhaustion: 3 attempts, 4th refused (AUTO-03)"
for n in 1 2 3; do
  if [ "$n" -eq 1 ]; then disp always-fail 09-04 prod >/dev/null; else disp always-fail 09-04 prod --force >/dev/null; fi
  w="$(bash "$S/watch-wave.sh" .planning 09 demo 09-04 2>&1)"; wrc=$?
  if [ "$n" -lt 3 ]; then
    [ "$wrc" -eq 2 ] && printf '%s' "$w" | grep -qF "(attempt $n/3)" \
      && ok "attempt $n fails, watch exits 2" || bad "attempt $n: rc=$wrc out=$w"
  else
    [ "$wrc" -eq 3 ] && printf '%s' "$w" | grep -qF 'BUDGET: plan 09-04 exhausted 3 attempts (2 retries) — stop the loop, hand the failure dossier to the human' \
      && ok "attempt 3 fails, watch exits 3 with the BUDGET stop line" || bad "attempt 3: rc=$wrc out=$w"
  fi
done
out="$(disp always-fail 09-04 prod --force 2>&1)"; rc=$?
if [ "$rc" -ne 0 ] && printf '%s' "$out" | grep -qF 'BUDGET: plan 09-04 already used 3 attempts (2 retries) — refusing dispatch'; then
  ok "the 4th dispatch is mechanically refused"
else
  bad "expected dispatch refusal, got: $out"
fi

echo "case 5 — clean per-target merge-back + AUTO-01 branch delete + idempotence"
# deviation (05-05-D0): cases 5–7 were written for auto-merge semantics; 05-02
# flipped the default disposition to pr, so they now hit the PR receipt fallback
# instead of merging. Pin the disposition these cases test; the pr default is
# restored before the phase-05 cases (below).
printf '{\n  "disposition": "auto-merge"\n}\n' > "$repo/.planning/config.json"
mb="$(bash "$S/merge-back.sh" .planning 09 demo prod 2>&1)"; mbrc=$?; echo "$mb"
if [ "$mbrc" -eq 0 ] && printf '%s' "$mb" | grep -qF 'merged shippedd/implement/phase-09-demo → prod' \
   && printf '%s' "$mb" | grep -qF 'branch shippedd/implement/phase-09-demo deleted' \
   && ! git rev-parse --verify -q refs/heads/shippedd/implement/phase-09-demo >/dev/null \
   && [ ! -d "$tmp/shippedd/implement/phase-09-demo" ] \
   && git -C "$tmp/prod-wt" log --merges --grep 'merge(shippedd/implement/phase-09-demo):' -1 --format=%H | grep -q .; then
  ok "per-target merge lands, worktree removed, branch deleted from the target checkout — no HALT (AUTO-01)"
else
  bad "merge-back prod failed: rc=$mbrc out=$mb"
fi
mb2="$(bash "$S/merge-back.sh" .planning 09 demo prod 2>&1)"; mb2rc=$?
[ "$mb2rc" -eq 0 ] && printf '%s' "$mb2" | grep -qF 'landed shippedd/implement/phase-09-demo → prod (already merged — nothing to do)' \
  && ok "re-run is idempotent and burns no attempt" || bad "re-run: rc=$mb2rc out=$mb2"

echo "case 6 — DRIFT halt recovered within the merge budget (AUTO-04)"
out="$(FAKE_MODE=ok SHIPPEDD_EXECUTOR_CMD="$tmp/fake-executor.sh" \
  bash "$S/dispatch-plan.sh" 12-01 .planning/phases/12-drift/12-01-PLAN.md trunk)"; echo "$out"
w="$(bash "$S/watch-wave.sh" .planning 12 drift 12-01 2>&1)"; wrc=$?
[ "$wrc" -eq 0 ] && ok "watch resolves 12-01 executed (trunk target)" || bad "watch 12-01 rc=$wrc out=$w"
git add -A .planning && git commit -q -m "chore(12-drift): gate-side summary commit keeps the trunk checkout clean"
printf '%s\n' "$(git rev-parse prod)" > "$TMPDIR/shippEdd/12-drift/trunk/fork-base"   # corrupt: not the merge-base
mb="$(bash "$S/merge-back.sh" .planning 12 drift trunk 2>&1)"; mbrc=$?
[ "$mbrc" -ne 0 ] && printf '%s' "$mb" | grep -qF 'DRIFT: shippedd/implement/phase-12-drift stranded' \
  && ok "corrupted fork base halts with the DRIFT handoff (attempt 1)" || bad "expected DRIFT, rc=$mbrc out=$mb"
git merge-base shippedd/implement/phase-12-drift trunk > "$TMPDIR/shippEdd/12-drift/trunk/fork-base"  # the halt's own recovery
mb="$(bash "$S/merge-back.sh" .planning 12 drift trunk 2>&1)"; mbrc=$?; echo "$mb"
[ "$mbrc" -eq 0 ] && printf '%s' "$mb" | grep -qF 'merged shippedd/implement/phase-12-drift → trunk' \
  && ok "recovery re-record + retry merges cleanly (attempt 2 of 3)" || bad "expected clean merge, rc=$mbrc out=$mb"
n="$(wc -l < "$TMPDIR/shippEdd/12-drift/trunk/merge-attempts" | tr -d '[:space:]')"
[ "$n" -eq 2 ] && ok "merge ledger shows 2 attempts" || bad "merge-attempts has $n lines, expected 2"

echo "case 7 — merge-budget refusal on a fresh generation (AUTO-04)"
out="$(disp ok 09-06 prod)"; echo "$out"
w="$(bash "$S/watch-wave.sh" .planning 09 demo 09-06 2>&1)"; wrc=$?
[ "$wrc" -eq 0 ] && ok "watch resolves 09-06 executed (fresh prod generation)" || bad "watch 09-06 rc=$wrc out=$w"
printf '%s\n' "$(git rev-parse trunk)" > "$TMPDIR/shippEdd/09-demo/prod/fork-base"   # not prod's merge-base
for n in 1 2 3; do
  mb="$(bash "$S/merge-back.sh" .planning 09 demo prod 2>&1)"; rc=$?
  [ "$rc" -ne 0 ] && printf '%s' "$mb" | grep -qF 'DRIFT: shippedd/implement/phase-09-demo stranded' \
    && ok "drift attempt $n halts (budget $n/3)" || bad "drift attempt $n: rc=$rc out=$mb"
done
mb="$(bash "$S/merge-back.sh" .planning 09 demo prod 2>&1)"; rc=$?
[ "$rc" -ne 0 ] && printf '%s' "$mb" | grep -qF 'BUDGET: merge of shippedd/implement/phase-09-demo at 3 attempts (2 retries) — refusing' \
  && ok "the 4th merge attempt is mechanically refused" || bad "expected merge BUDGET refusal, got: $mb"

rm -f "$repo/.planning/config.json"   # deviation (05-05-D0): restore the pr default for the phase-05 cases

echo "case 8 — dispatcher migration: shared dispatch, nothing under .planning/ (DISP-01/02)"
H="$TMPDIR/shippEdd"                                   # the sandbox runs home (absent config → tmp)
mkdir -p "$H/09-demo"
printf 'researcher prompt stub — flip your marker when done\n' > "$H/09-demo/09-research.prompt.md"
cat > "$tmp/research-fake.sh" <<EOF
#!/usr/bin/env bash
cat >/dev/null   # drain the prompt
mv "$H/09-demo/09-research.running" "$H/09-demo/09-research.done"
echo "## RESEARCH COMPLETE (synthetic)"
EOF
chmod +x "$tmp/research-fake.sh"
run_out="$(FAKE_MODE=ok SHIPPEDD_EXECUTOR_CMD="$tmp/research-fake.sh" \
  bash "$repo/.agents/skills/shippEdd/scripts/dispatch.sh" 09-research "$H/09-demo/09-research.prompt.md" --state-dir "$H/09-demo")"
echo "$run_out"
if printf '%s' "$run_out" | grep -qF 'dispatched 09-research' \
   && [ -f "$H/09-demo/09-research.done" ] && [ -f "$H/09-demo/09-research.log" ] \
   && [ ! -e "$repo/.planning/runs" ]; then
  ok "shared dispatch lands markers/log under the runs home; .planning/ stays runs-free"
else
  bad "migration dispatch misplaced state: out=$run_out"
fi
[ -e "$repo/.planning/runs" ] && bad ".planning/runs exists after shared dispatch (DISP-02 violation)"
# deviation (05-05-D3): grep -q exits at first match → dispatch.sh takes SIGPIPE mid-list →
# pipefail fails the pipeline even though grep matched. Capture first, then grep.
st="$(bash "$repo/.agents/skills/shippEdd/scripts/dispatch.sh" --status --state-dir "$H/09-demo")"
printf '%s' "$st" | grep -qF '09-research' \
  && ok "--status lists the shared-dispatch run" || bad "--status missed 09-research (st=$st)"

echo "case 9 — config placement: runs.dir relocates markers + worktrees"
printf '{\n  "runs": { "dir": "wt-home" }\n}\n' > "$repo/.planning/config.json"
out="$(disp ok 09-02 prod --force)"; echo "$out"    # re-dispatch a finished plan into the new home
if printf '%s' "$out" | grep -qF 'dispatched 09-02' \
   && [ -d "$repo/wt-home/09-demo/09-02" ]; then
  ok "markers under wt-home/09-demo/ (config-driven home)"
else
  bad "config placement wrong: out=$out"
fi
if [ -d "$repo/wt-home/shippedd/implement/phase-09-demo" ] \
   || git worktree list --porcelain | grep -q "refs/heads/shippedd/implement/phase-09-demo"; then
  ok "the implement branch's worktree is placed per config (or reused at its existing checkout)"
else
  bad "no worktree found for the prod implement branch under either base"
fi
w="$(bash "$S/watch-wave.sh" .planning 09 demo 09-02 2>&1)"; wrc=$?
[ "$wrc" -eq 0 ] && printf '%s' "$w" | grep -qF 'resolved 09-02: executed (SUMMARY complete)' \
  && ok "watch-wave reads the config-driven home (SUMMARY oracle)" || bad "watch 09-02 rc=$wrc out=$w"
rm -f "$repo/.planning/config.json"   # restore defaults for cases 10–12
ok "config restored (absent = defaults)"

echo "case 10 — no-worktrees fallback: branch mode in the main checkout (DISP-04)"
repo2="$tmp/repo2"
git init -q "$repo2"
git -C "$repo2" config user.email selftest@shippEdd.invalid
git -C "$repo2" config user.name "shippEdd selftest"
git -C "$repo2" checkout -q -b main
git -C "$repo2" commit -q --allow-empty -m init
mkdir -p "$repo2/.planning/phases/10-demo" "$repo2/.agents/skills"
cp -R "$skill_src" "$repo2/.agents/skills/shippEdd"
rm -rf "$repo2/.agents/skills/shippEdd/.git"
rm -f "$repo2/.agents/skills/shippEdd/scripts/auto-selftest.sh"
printf -- '---\nwave: 1\ndepends_on: []\ntarget: main\n---\n\n# Plan 10-01: branch-mode fixture\n' \
  > "$repo2/.planning/phases/10-demo/10-01-PLAN.md"
# deviation (05-05-D5): write the disposition config with the fixture (committed) —
# the plan placed it after the fixture commit, leaving it untracked for branch-mode
# merge-back, whose dirt filter tolerates only .planning/phases/ artifacts.
printf '{\n  "disposition": "auto-merge"\n}\n' > "$repo2/.planning/config.json"
git -C "$repo2" add -A && git -C "$repo2" commit -q -m "fixture"
S2="$repo2/.agents/skills/shippEdd/implement/scripts"
mode2="$(cd "$repo2" && bash "$repo2/.agents/skills/shippEdd/scripts/runs-dir.sh" mode)"
[ "$mode2" = branch ] && ok "worktree-less repo auto-detects branch mode" || bad "mode2=$mode2, expected branch"
b_out="$(cd "$repo2" && FAKE_MODE=ok SHIPPEDD_EXECUTOR_CMD="$tmp/fake-executor.sh" \
  bash "$S2/dispatch-plan.sh" 10-01 .planning/phases/10-demo/10-01-PLAN.md main)"
echo "$b_out"
if printf '%s' "$b_out" | grep -qF "worktree $repo2 (main checkout, branch mode)" \
   && [ "$(git -C "$repo2" branch --show-current)" = "shippedd/implement/phase-10-demo" ]; then
  ok "branch mode: main checkout switched onto the implement branch, no worktree created"
else
  bad "branch dispatch wrong: out=$b_out current=$(git -C "$repo2" branch --show-current)"
fi
w="$(cd "$repo2" && bash "$S2/watch-wave.sh" .planning 10 demo 10-01 2>&1)"; wrc=$?
[ "$wrc" -eq 0 ] && ok "watch resolves 10-01 in branch mode" || bad "watch 10-01 rc=$wrc out=$w"
mb="$(cd "$repo2" && bash "$S2/merge-back.sh" .planning 10 demo main 2>&1)"; mbrc=$?; echo "$mb"
if [ "$mbrc" -eq 0 ] && printf '%s' "$mb" | grep -qF 'merged shippedd/implement/phase-10-demo → main' \
   && [ "$(git -C "$repo2" branch --show-current)" = main ] \
   && ! git -C "$repo2" rev-parse --verify -q refs/heads/shippedd/implement/phase-10-demo >/dev/null \
   && git -C "$repo2" log main --merges --grep 'merge(shippedd/implement/phase-10-demo):' -1 --format=%H | grep -q .; then
  ok "branch-mode merge-back: checkout back on main, implement branch deleted, merge landed"
else
  bad "branch merge-back failed: rc=$mbrc out=$mb cur=$(git -C "$repo2" branch --show-current)"
fi

echo "case 11 — PR receipt fallback: no remote, the run never fails (DISP-05)"
# deviation (05-05-D1): case 7's strand survives (merge budget exhausted, fork
# base corrupted by the DRIFT drill); the PR-fallback case presumes a fresh
# generation — remove the synthetic strand so the dispatch below forks anew.
git worktree remove "$tmp/shippedd/implement/phase-09-demo"
git branch -D shippedd/implement/phase-09-demo
out="$(disp ok 09-07 prod)"; echo "$out"
w="$(bash "$S/watch-wave.sh" .planning 09 demo 09-07 2>&1)"; wrc=$?
[ "$wrc" -eq 0 ] && ok "watch resolves 09-07 executed" || bad "watch 09-07 rc=$wrc out=$w"
# deviation (05-05-D2): case 5 legitimately landed a merge(09-demo/prod) commit
# on prod — assert "this run merges nothing NEW", not "prod never merged".
m0="$(git log prod --merges --grep 'merge(shippedd/implement/phase-09-demo):' --format=%H | wc -l)"
mb="$(bash "$S/merge-back.sh" .planning 09 demo prod 2>&1)"; mbrc=$?
m1="$(git log prod --merges --grep 'merge(shippedd/implement/phase-09-demo):' --format=%H | wc -l)"
if [ "$mbrc" -eq 0 ] && printf '%s' "$mb" | grep -qF 'PR unavailable:' \
   && printf '%s' "$mb" | grep -qF 'branch shippedd/implement/phase-09-demo stays' \
   && printf '%s' "$mb" | grep -qF '"disposition": "auto-merge"' \
   && git rev-parse --verify -q refs/heads/shippedd/implement/phase-09-demo >/dev/null \
   && [ "$m1" -eq "$m0" ]; then
  ok "receipt fallback: exit 0, branch stays, nothing merged, options named"
else
  bad "PR fallback wrong: rc=$mbrc out=$mb"
fi

echo "case 12 — PR create: push + gh pr create, branch kept, worktree removed"
git init -q --bare "$tmp/remote.git"
git remote add origin "$tmp/remote.git"
mkdir -p "$tmp/bin"
cat > "$tmp/bin/gh" <<'EOF'
#!/usr/bin/env bash
echo "gh $*" >> "$GH_CALLS"
case "$1 $2" in
  "pr create") echo "https://github.com/example/shippEdd/pull/1" ;;
  *) exit 0 ;;
esac
EOF
chmod +x "$tmp/bin/gh"
: > "$tmp/gh-calls"
m0="$(git log prod --merges --grep 'merge(shippedd/implement/phase-09-demo):' --format=%H | wc -l)"   # deviation (05-05-D2): no NEW merge, see case 11
mb="$(PATH="$tmp/bin:$PATH" GH_CALLS="$tmp/gh-calls" bash "$S/merge-back.sh" .planning 09 demo prod 2>&1)"; mbrc=$?
m1="$(git log prod --merges --grep 'merge(shippedd/implement/phase-09-demo):' --format=%H | wc -l)"
if [ "$mbrc" -eq 0 ] && printf '%s' "$mb" | grep -qF 'PR https://github.com/example/shippEdd/pull/1' \
   && printf '%s' "$mb" | grep -qF 'branch kept (PR head)' \
   && grep -qF 'pr create --base prod --head shippedd/implement/phase-09-demo' "$tmp/gh-calls" \
   && git --git-dir="$tmp/remote.git" rev-parse --verify -q refs/heads/shippedd/implement/phase-09-demo >/dev/null \
   && git rev-parse --verify -q refs/heads/shippedd/implement/phase-09-demo >/dev/null \
   && ! git worktree list --porcelain | grep -q "refs/heads/shippedd/implement/phase-09-demo" \
   && [ "$m1" -eq "$m0" ]; then
  ok "PR flow: branch pushed to remote, PR created, worktree removed, branch kept, no local merge"
else
  bad "PR flow wrong: rc=$mbrc out=$mb calls=$(cat "$tmp/gh-calls" 2>/dev/null)"
fi

echo "case 13 — mirror off + version floor (MIR-02)"
G="$repo/.agents/skills/shippEdd/scripts/gh-mirror.sh"
mkdir -p "$repo/.planning/phases/11-mir"
printf '{\n  "disposition": "auto-merge"\n}\n' > "$repo/.planning/config.json"
r="$( (cd "$repo" && bash "$G" .planning 11 mir ready) )"
[ "$r" = off ] && ok "ready: off when github config absent" || bad "ready=$r (want off)"
out="$( (cd "$repo" && bash "$G" .planning 11 mir capture 2>&1) )"; rc=$?
[ $rc -eq 0 ] && printf '%s' "$out" | grep -qF 'mirror: off' \
  && ok "capture with mirror off: exit 0, never-block note" || bad "off-capture rc=$rc out=$out"
mkdir -p "$tmp/bin-low"
printf '#!/usr/bin/env bash\ncase "$1" in --version) echo "gh version 2.60.0 (2026-01-01)";; *) exit 1;; esac\n' > "$tmp/bin-low/gh"
chmod +x "$tmp/bin-low/gh"
printf '{\n  "github": {"mirror": true, "repo": "o/r"}\n}\n' > "$repo/.planning/config.json"
r="$( (cd "$repo" && PATH="$tmp/bin-low:$PATH" bash "$G" .planning 11 mir ready) )"
printf '%s' "$r" | grep -qF 'VERSION 2.60.0 below floor 2.94.0' \
  && ok "version gate: below-floor gh reported, never used" || bad "version ready=$r"
out="$( (cd "$repo" && PATH="$tmp/bin-low:$PATH" bash "$G" .planning 11 mir capture 2>&1) )"; rc=$?
[ $rc -eq 0 ] && printf '%s' "$out" | grep -qF 'below the sub-issue floor' \
  && ok "below-floor capture: exit 0 with the upgrade receipt" || bad "gate rc=$rc out=$out"

echo "case 14 — fake-gh capture sweep: parent, sub-issues, tasklist, caches (MIR-03)"
cat > "$repo/.planning/phases/11-mir/11-CONTEXT.md" <<'EOF2'
# Phase 11-mir Context

**Gathered:** 2026-11-18 — via `/skill:define` grilling

## Goal

Prove the capture sweep offline.

## Decisions

| # | Question | Decision | Why |
|---|-----------|----------|-----|
| 1 | Mirror on? | yes | fixture |
| 2 | Label? | shippedd | fixture |

## Constraints

- none

## Open questions

- none
EOF2
cat > "$repo/.planning/phases/11-mir/11-01-PLAN.md" <<'EOF2'
---
wave: 1
depends_on: []
target: prod
---

# Plan 11-01: fixture plan

**Objective:** One task so the tasklist has a line.

## Tasks

<task>
<name>Task 1: Do the thing</name>
<files>some/file</files>
<action>do it</action>
<verify>true</verify>
<acceptance_criteria>
- done
</acceptance_criteria>
</task>
EOF2
mkdir -p "$tmp/bin-fake" "$tmp/fakegh"
cat > "$tmp/bin-fake/gh" <<'EOF2'
#!/usr/bin/env bash
echo "gh $*" >> "$GH_CALLS"
S="$FAKEGH"; mkdir -p "$S"
case "$1" in
  --version) echo "gh version 2.103.3 (2026-10-26)"; exit 0 ;;
  auth) [ "$2" = token ] && { echo fake-token; exit 0; }; exit 0 ;;
esac
if [ "$1" = api ]; then
  # jq-free fake (phase 07, todo 13): real gh runs --jq server-side (embedded
  # gojq); the fake answers its KNOWN fixed programs directly from its own
  # state files — fixture approximation per decision 9; unknown programs fail
  # loud, never silently
  jqprog=""; a=("$@")
  for ((i=2; i<${#a[@]}; i++)); do [ "${a[$i]}" = "--jq" ] && { jqprog="${a[$((i+1))]}"; break; }; done
  case "$2" in
    user) echo fake-user ;;
    repos/*/milestones/*) exit 0 ;;
    repos/*/milestones*)
      if [ "${3:-}" = "-f" ]; then
        title="${4#title=}"; printf '7\t%s\n' "$title" >> "$S/milestones"
        [ "$jqprog" = ".number" ] && echo 7
      elif [ -n "$jqprog" ]; then
        # program: .[] | select(.title=="<title>") | .number — answered from the TSV state
        t="${jqprog#*\"}"; t="${t%%\"*}"
        awk -F'\t' -v t="$t" '$2==t{print $1; exit}' "$S/milestones" 2>/dev/null
      fi ;;
  esac
  exit 0
fi
case "$1 $2" in
  "label list")   [ -f "$S/label" ] && echo shippedd || : ;;
  "label create") : > "$S/label" ;;
  "issue list")
    # the helper fetches with --jq '.[] | "\(.number)\t\(.title)"' — emit that TSV directly
    for f in "$S"/issue-*; do [ -f "$f" ] || continue; printf '%s\t%s\n' "${f##*issue-}" "$(head -n1 "$f")"; done ;;
  "issue create")
    title= body= parent=
    while [ $# -gt 0 ]; do case "$1" in
      --title) title="$2"; shift 2 ;; --body-file) body="$2"; shift 2 ;;
      --parent) parent="$2"; shift 2 ;; *) shift ;;
    esac; done
    n="$(cat "$S/next" 2>/dev/null || echo 41)"; echo $((n+1)) > "$S/next"
    printf '%s\nopen\n%s\n' "$title" "$parent" > "$S/issue-$n"; cp "$body" "$S/body-$n.md"
    echo "https://github.com/o/r/issues/$n" ;;
  "issue view")
    n="$3"; shift 3; what=""; jqprog=""
    while [ $# -gt 0 ]; do case "$1" in
      --json) what="$2"; shift 2 ;; --jq|-q) jqprog="$2"; shift 2 ;; *) shift ;;
    esac; done
    case "$what:$jqprog" in
      'body:.body')                              cat "$S/body-$n.md" ;;
      'state:.state | ascii_downcase')           tr '[:upper:]' '[:lower:]' < <(sed -n 2p "$S/issue-$n") ;;
      'subIssues:.subIssues.nodes[].number')     for g in "$S"/issue-*; do                       # LIVE shape: nested nodes (07-RESEARCH Q3)
                                                    gnum="${g##*issue-}"; [ "$(sed -n 3p "$g")" = "$n" ] && printf '%s\n' "$gnum"
                                                  done ;;
      *) echo "FAKEGH: unimplemented --json/--jq pair: $what / $jqprog" >&2; exit 1 ;;
    esac ;;
  "issue edit")
    n="$3"; shift 3
    while [ $# -gt 0 ]; do case "$1" in
      --body-file) cp "$2" "$S/body-$n.md"; shift 2 ;; *) shift ;;
    esac; done ;;
  "issue close")
    n="$3"; sed -i "2s/.*/closed/" "$S/issue-$n"; exit 0 ;;
  "pr view") exit 1 ;;
  "pr create")
    while [ $# -gt 0 ]; do case "$1" in
      --body) printf '%s' "$2" > "$S/last-pr-body"; shift 2 ;; *) shift ;;
    esac; done
    echo "https://github.com/o/r/pull/99" ;;
  *) exit 0 ;;
esac
exit 0
EOF2
chmod +x "$tmp/bin-fake/gh"
fake() { ( cd "$repo" && PATH="$tmp/bin-fake:$PATH" FAKEGH="$tmp/fakegh" GH_CALLS="$tmp/gh-calls" bash "$G" "$@" ); }
: > "$tmp/gh-calls"
out="$(fake .planning 11 mir capture 2>&1)"; rc=$?
printf '%s' "$out" | grep -qF 'created  parent #41' && ok "capture creates the parent (#41)" || bad "capture rc=$rc out=$out"
grep -qF '[11] D1' "$tmp/gh-calls" && grep -qF -- '--parent 41' "$tmp/gh-calls" \
  && ok "decision sub-issues created with --parent" || bad "decision create missing (calls: $(cat "$tmp/gh-calls"))"
grep -qF '[11] plan 11-01' "$tmp/gh-calls" \
  && grep -qF -- '- [ ] [11-01] T1 — Do the thing' "$tmp/fakegh/body-44.md" \
  && ok "plan sub-issue carries the tasklist body" || bad "plan issue/tasklist wrong"
grep -qF '**GitHub parent:** #41' "$repo/.planning/phases/11-mir/11-CONTEXT.md" \
  && grep -qF '| #42 |' "$repo/.planning/phases/11-mir/11-CONTEXT.md" \
  && grep -qF 'issue: "#44"' "$repo/.planning/phases/11-mir/11-01-PLAN.md" \
  && ok "caches written back (parent line, Issue column, plan frontmatter)" || bad "cache write-back missing"
grep -qF 'api repos/o/r/milestones -f title=Phase 11: mir' "$tmp/gh-calls" \
  && grep -qF 'label create shippedd' "$tmp/gh-calls" \
  && ok "milestone via gh api + label list-then-create" || bad "label/milestone calls wrong"
: > "$tmp/gh-calls"
out="$(fake .planning 11 mir capture 2>&1)"
printf '%s' "$out" | grep -vqF 'created ' && ok "capture re-run is idempotent (no creations)" || bad "re-run created again: $out"

echo "case 15 — tasklist flip, never-block (MIR-05)"
fake .planning 11 mir progress 11-01 1 >/dev/null 2>&1
grep -qF -- '- [x] [11-01] T1 — Do the thing' "$tmp/fakegh/body-44.md" \
  && ok "progress flips the tasklist line" || bad "tasklist not flipped"
mkdir -p "$tmp/bin-broken"; sed 's|"issue view")|"issue viewXX")|' "$tmp/bin-fake/gh" > "$tmp/bin-broken/gh"; chmod +x "$tmp/bin-broken/gh"
( cd "$repo" && PATH="$tmp/bin-broken:$PATH" FAKEGH="$tmp/fakegh" GH_CALLS="$tmp/gh-calls" \
    bash "$G" .planning 11 mir progress 11-01 2 >/dev/null 2>&1 ); rc=$?
[ $rc -eq 0 ] && ok "progress with broken gh: exit 0 — the task is never blocked" || bad "progress rc=$rc on gh failure"

echo "case 16 — guarded close + pr-body + merge-back PR-body integration (MIR-06)"
: > "$tmp/gh-calls"
fake .planning 11 mir close-plan prod >/dev/null 2>&1
grep -qF 'issue close 44' "$tmp/gh-calls" && ok "close-plan closes the open plan issue" || bad "close-plan did not close"
: > "$tmp/gh-calls"
out="$(fake .planning 11 mir close-plan prod 2>&1)"; rc=$?
[ $rc -eq 0 ] && printf '%s' "$out" | grep -qF 'already-closed 1' && ! grep -qF 'issue close 44' "$tmp/gh-calls" \
  && ok "explicit-close guard: already-closed is skipped, no second close, exit 0" || bad "guard failed rc=$rc out=$out"
# merge-back integration: capture 09-demo's plan issues, then a real merge-back PR must carry the keywords
printf '{\n  "github": {"mirror": true, "repo": "o/r"}\n}\n' > "$repo/.planning/config.json"
fake .planning 09 demo capture >/dev/null 2>&1      # parent #45 + plan issues #46..#52
git worktree remove "$tmp/shippedd/implement/phase-09-demo" 2>/dev/null || true
git branch -D shippedd/implement/phase-09-demo 2>/dev/null || true
# deviation (06-05): case 12's push left the old generation's tip on the bare
# remote — the re-forked branch would push non-fast-forward and hit the PR
# fallback instead of pr create. Drop the stale remote ref first.
git --git-dir="$tmp/remote.git" update-ref -d refs/heads/shippedd/implement/phase-09-demo 2>/dev/null || true
out="$(disp ok 09-07 prod --force)"; echo "$out"
w="$(bash "$S/watch-wave.sh" .planning 09 demo 09-07 2>&1)"; wrc=$?
[ "$wrc" = 0 ] && ok "09-07 re-executed (fresh prod generation)" || bad "watch 09-07 rc=$wrc"
: > "$tmp/gh-calls"
mb="$(PATH="$tmp/bin-fake:$PATH" FAKEGH="$tmp/fakegh" GH_CALLS="$tmp/gh-calls" bash "$S/merge-back.sh" .planning 09 demo prod 2>&1)"; mbrc=$?
printf '%s' "$mb" | grep -qF 'PR https://github.com/o/r/pull/99' \
  && grep -qF 'Closes #' "$tmp/fakegh/last-pr-body" \
  && ok "merge-back PR body carries the Closes keywords for prod's open plan issues" \
  || bad "PR body missing keywords rc=$mbrc body=$(cat "$tmp/fakegh/last-pr-body" 2>/dev/null)"
grep -qF '## Takeaways (from the phase' "$tmp/fakegh/last-pr-body" \
  && grep -qF '### Plan 09-07 Summary: synthetic executor work' "$tmp/fakegh/last-pr-body" \
  && grep -qF -- '- fake-09-07.txt lands on the implement branch' "$tmp/fakegh/last-pr-body" \
  && ok "PR body carries the mechanical takeaways dump (todo 17, decision 10)" \
  || bad "takeaways missing from PR body: $(cat "$tmp/fakegh/last-pr-body" 2>/dev/null)"
git worktree remove "$tmp/shippedd/implement/phase-09-demo" 2>/dev/null || true
git branch -D shippedd/implement/phase-09-demo 2>/dev/null || true

echo "case 17 — ship sweep: verdict comment, sub closes, milestone close (MIR-07)"
: > "$tmp/gh-calls"
out="$(fake .planning 09 demo ship --verdict "PASSED 9/9" 2>&1)"; rc=$?
[ $rc -eq 0 ] && grep -qF 'issue close 45 --comment PASSED 9/9' "$tmp/gh-calls" \
  && ok "ship posts the verdict as the parent's closing comment (#45)" || bad "ship rc=$rc out=$out calls=$(cat "$tmp/gh-calls")"
grep -qF 'issue close 46' "$tmp/gh-calls" && ok "ship sweeps remaining open sub-issues closed" || bad "sub-issue close missing"
grep -qF 'api repos/o/r/milestones/7 -X PATCH -f state=closed' "$tmp/gh-calls" \
  && ok "ship closes the milestone via gh api PATCH" || bad "milestone close missing"
rm -f "$repo/.planning/config.json" "$repo/.planning/phases/11-mir/11-CONTEXT.md" "$repo/.planning/phases/11-mir/11-01-PLAN.md"
ok "mirror fixtures restored (absent config = defaults)"

echo "case 18 — jq-free mirror config law: defaults, labels[0], loud corrupt config (todo 13)"
printf '{\n  "github": {"mirror": true, "repo": "o/r", "labels": ["beta", "shippedd"]}\n}\n' > "$repo/.planning/config.json"
: > "$tmp/gh-calls"
out="$(fake .planning 11 mir capture 2>&1)"; rc=$?
[ "$rc" = 0 ] && grep -qF 'label create beta' "$tmp/gh-calls" \
  && ok "labels[0] read by the bash reader (label create beta)" || bad "labels read wrong: rc=$rc out=$out calls=$(cat "$tmp/gh-calls")"
grep -qF -- '--json number,title --jq' "$tmp/gh-calls" \
  && ok "issue list fetches TSV via gh's embedded --jq (no external filter)" || bad "issue list fetch shape wrong"
printf 'this is not json\n' > "$repo/.planning/config.json"
out="$(fake .planning 11 mir ready 2>&1)"; rc=$?
[ "$rc" = 0 ] && printf '%s' "$out" | grep -qF 'config miss:' \
  && ok "corrupt config: loud named receipt, exit 0 (never a silent mirror=off)" || bad "corrupt config silent: rc=$rc out=$out"
rm -f "$repo/.planning/config.json"

echo "case 19 — shared watcher engine: research + verify kinds (todo 11)"
W="$repo/.agents/skills/shippEdd/scripts/watch-run.sh"
printf '# stub research\n' > "$repo/.planning/phases/09-demo/09-RESEARCH.md"
w="$(bash "$W" .planning 09 demo research 09-research 2>&1)"; wrc=$?
[ "$wrc" -eq 0 ] && printf '%s' "$w" | grep -qF 'resolved 09-research: done (RESEARCH.md present)' \
  && ok "watch-run research kind resolves on the artifact oracle" || bad "watch-run research rc=$wrc out=$w"
cat > "$repo/.planning/phases/09-demo/VERIFICATION.md" <<'EOF3'
# Phase 09-demo Verification

## Verdict

GAPS FOUND — fix loop required
EOF3
printf '999999999\n' > "$H/09-demo/09-verify.running"   # dead PID — the artifact must win anyway
w="$(bash "$W" .planning 09 demo verify 09-verify 2>&1)"; wrc=$?
[ "$wrc" -eq 0 ] && printf '%s' "$w" | grep -qF 'resolved 09-verify: done (VERIFICATION.md verdict)' \
  && ok "verify kind: a filled verdict beats a stale marker (products first)" || bad "watch-run verify rc=$wrc out=$w"
rm -f "$repo/.planning/phases/09-demo/09-RESEARCH.md"
printf 'no such input\n' > "$H/09-demo/09-r2.failed"
w="$(bash "$W" .planning 09 demo research 09-r2 2>&1)"; wrc=$?
[ "$wrc" -eq 2 ] && printf '%s' "$w" | grep -qF 'resolved 09-r2: failed — no such input' \
  && ok "failed research run: exit 2 with the marker reason" || bad "watch-run failed rc=$wrc out=$w"
rm -f "$H/09-demo/09-verify.running" "$H/09-demo/09-r2.failed" "$repo/.planning/phases/09-demo/VERIFICATION.md"

echo "case 20 — mixed-target phase refused (todo 14)"
mkdir -p "$repo/.planning/phases/13-mix"
printf -- '---\nwave: 1\ndepends_on: []\ntarget: prod\n---\n\n# Plan 13-01: selftest fixture\n' \
  > "$repo/.planning/phases/13-mix/13-01-PLAN.md"
printf -- '---\nwave: 1\ndepends_on: []\ntarget: trunk\n---\n\n# Plan 13-02: selftest fixture\n' \
  > "$repo/.planning/phases/13-mix/13-02-PLAN.md"
out="$(FAKE_MODE=ok SHIPPEDD_EXECUTOR_CMD="$tmp/fake-executor.sh" \
  bash "$S/dispatch-plan.sh" 13-01 .planning/phases/13-mix/13-01-PLAN.md prod 2>&1)"; rc=$?
if [ "$rc" -ne 0 ] && printf '%s' "$out" | grep -qF 'REFUSED: phase 13-mix is mixed-target'; then
  ok "a phase whose plans disagree on target is refused visibly"
else
  bad "expected mixed-target REFUSED, got: rc=$rc out=$out"
fi
[ -d "$TMPDIR/shippEdd/13-mix/13-01" ] && bad "refusal must create no run state" \
  || ok "no run dir, no attempt burned by the refusal"

echo "case 21 — harness key: absent=pi, JSON-mode spawn, loud refusals (todo 21)"
D="$repo/.agents/skills/shippEdd/scripts/dispatch.sh"
h="$(cd "$repo" && bash "$repo/.agents/skills/shippEdd/scripts/runs-dir.sh" harness)"
[ "$h" = pi ] && ok "absent harness key → pi" || bad "harness=$h (want pi)"
mkdir -p "$tmp/bin-fake-pi"
cat > "$tmp/bin-fake-pi/pi" <<'EOF'
#!/usr/bin/env bash
echo "pi $*" >> "$PI_CALLS"
cat > /dev/null
echo "## FAKE COMPLETE"
EOF
chmod +x "$tmp/bin-fake-pi/pi"
: > "$tmp/pi-calls"
mkdir -p "$H/21-demo"
printf 'Read the persona.\n\n## Task\nYou are testing harness dispatch.\n' > "$H/21-demo/21-test.prompt.md"
run_out="$(cd "$repo" && PATH="$tmp/bin-fake-pi:$PATH" PI_CALLS="$tmp/pi-calls" \
  bash "$D" 21-test "$H/21-demo/21-test.prompt.md" --state-dir "$H/21-demo")"
printf '%s' "$run_out" | grep -qF 'dispatched 21-test' \
  && grep -qF -- '--mode json -p' "$tmp/pi-calls" \
  && ok "pi resolves and spawns in JSON mode (--mode json -p)" \
  || bad "pi spawn wrong: out=$run_out calls=$(cat "$tmp/pi-calls")"
printf '{\n  "harness": "codex"\n}\n' > "$repo/.planning/config.json"
out="$(cd "$repo" && bash "$D" 21-codex "$H/21-demo/21-test.prompt.md" --state-dir "$H/21-demo" 2>&1)"; rc=$?
[ "$rc" -ne 0 ] && printf '%s' "$out" | grep -qF 'harness unavailable: codex not found' \
  && ok "experimental harness, missing binary → loud receipt + exit 1 (never a silent pi fallback)" \
  || bad "codex receipt: rc=$rc out=$out"
printf '{\n  "harness": "opencode"\n}\n' > "$repo/.planning/config.json"
out="$(cd "$repo" && bash "$D" 21-oc "$H/21-demo/21-test.prompt.md" --state-dir "$H/21-demo" 2>&1)"; rc=$?
[ "$rc" -ne 0 ] && printf '%s' "$out" | grep -qF "error: harness 'opencode' has no headless dispatch mapping" \
  && ok "no-mapping harness refused loudly" || bad "opencode refusal: rc=$rc out=$out"
printf '{\n  "harness": "bogus"\n}\n' > "$repo/.planning/config.json"
out="$(cd "$repo" && bash "$D" 21-bogus "$H/21-demo/21-test.prompt.md" --state-dir "$H/21-demo" 2>&1)"; rc=$?
[ "$rc" -ne 0 ] && printf '%s' "$out" | grep -qF "error: unknown harness 'bogus'" \
  && ok "unknown harness → visible error" || bad "bogus refusal: rc=$rc out=$out"
printf 'this is not json\n' > "$repo/.planning/config.json"
out="$(cd "$repo" && bash "$repo/.agents/skills/shippEdd/scripts/runs-dir.sh" harness 2>&1)"; rc=$?
[ "$rc" -ne 0 ] && printf '%s' "$out" | grep -qF 'the harness query refuses to guess' \
  && ok "corrupt config: harness query fails loud" || bad "corrupt harness: rc=$rc out=$out"
rm -f "$repo/.planning/config.json"

echo "case 22 — --status live readout (todo 20)"
mkdir -p "$H/22-demo"
cat > "$H/22-demo/22-demo.prompt.md" <<'EOF'
Read the persona.

## Task
You are researching phase 22-demo for the shippEdd workflow in this repo.
EOF
cat > "$H/22-demo/22-demo.log" <<'EOF'
{"type":"session","version":3,"id":"u","timestamp":0,"cwd":"/x"}
{"type":"agent_start"}
{"type":"message_end","message":{"role":"assistant","content":[],"api":"x","provider":"z","model":"zai/glm-5.3","usage":{"input":273000,"output":12000,"cacheRead":9500000,"cacheWrite":0,"totalTokens":264000,"cost":{"input":0,"output":0,"cacheRead":0,"cacheWrite":0,"total":0.12}},"stopReason":"stop"}}
{"type":"tool_execution_start","toolCallId":"c1","toolName":"bash","args":{"command":"bash .agents/skills/shippEdd/scripts/dispatch.sh --status"}}
{"type":"tool_execution_start","toolCallId":"c2","toolName":"grep","args":{"pattern":"harness","path":"scripts/dispatch.sh"}}
EOF
printf '12345\n' > "$H/22-demo/22-demo.running"
st="$(bash "$repo/.agents/skills/shippEdd/scripts/dispatch.sh" --status --state-dir "$H/22-demo")"
printf '%s' "$st" | grep -qF 'task: You are researching phase 22-demo' \
  && ok "--status renders the task line" || bad "task line missing (st=$st)"
printf '%s' "$st" | grep -qF 'grep /harness/ in scripts/dispatch.sh' \
  && ok "--status renders the rolling tool-call log" || bad "tool log missing (st=$st)"
printf '%s' "$st" | grep -qF '1 turn ↑273k ↓12k R9.5M $0.1200 ctx:264k zai/glm-5.3' \
  && ok "--status renders the footer stats" || bad "footer missing (st=$st)"
printf 'text-only log\n## RESEARCH COMPLETE\n' > "$H/22-demo/22-text.log"
printf 'Read the persona.\n\n## Task\nYou are testing the floor.\n' > "$H/22-demo/22-text.prompt.md"
st2="$(bash "$repo/.agents/skills/shippEdd/scripts/readout.sh" "$H/22-demo" 22-text)"
printf '%s' "$st2" | grep -qF 'task: You are testing the floor.' && ! printf '%s' "$st2" | grep -qF 'turn' \
  && ok "text-mode log renders the floor: task only, no footer" || bad "floor wrong (st2=$st2)"

echo "case 23 — tilde display law: home-dir runs home renders ~/ (todo 16)"
case23_home="$tmp/home"   # 08-08 deviation: the plan snippet spells the sandbox home path literally, which the authored-text sweep greps; this var keeps every runtime path identical
mkdir -p "$case23_home/runs/23"
printf '{\n  "runs": { "dir": "%s" }\n}\n' "$case23_home/runs" > "$repo/.planning/config.json"
out="$(cd "$repo" && HOME="$case23_home" SHIPPEDD_EXECUTOR_CMD=cat \
  bash "$repo/.agents/skills/shippEdd/scripts/dispatch.sh" 23-test "$H/21-demo/21-test.prompt.md" --state-dir "$case23_home/runs/23" 2>&1)"
printf '%s' "$out" | grep -qF '→ ~/runs/23/23-test.log' \
  && ok 'a runs home under $HOME renders ~/ in the dispatch receipt' \
  || bad "tilde receipt wrong: $out"
rm -f "$repo/.planning/config.json"

echo "case 24 — claude headless mapping: per-role --allowedTools + --model passthrough (CCS-03/06, todo 26)"
mkdir -p "$tmp/bin-fake-claude" "$H/24-demo"
cat > "$tmp/bin-fake-claude/claude" <<'EOF'
#!/usr/bin/env bash
echo "claude $*" >> "$CLAUDE_CALLS"
cat > /dev/null
echo "## FAKE COMPLETE"
EOF
chmod +x "$tmp/bin-fake-claude/claude"
printf 'Read the persona.\n\n## Task\nYou are testing claude headless dispatch.\n' > "$H/24-demo/24-research.prompt.md"
printf '{\n  "harness": "claude"\n}\n' > "$repo/.planning/config.json"
: > "$tmp/claude-calls"
run_out="$(cd "$repo" && PATH="$tmp/bin-fake-claude:$PATH" CLAUDE_CALLS="$tmp/claude-calls" \
  bash "$D" 24-research "$H/24-demo/24-research.prompt.md" --state-dir "$H/24-demo" --role researcher --model claude-sonnet-4-6)"
for _ in $(seq 1 50); do [ -s "$tmp/claude-calls" ] && break; sleep 0.1; done   # nohup race guard
if grep -qF 'claude -p' "$tmp/claude-calls" \
   && grep -qF -- '--model claude-sonnet-4-6' "$tmp/claude-calls" \
   && grep -qF -- '--allowedTools' "$tmp/claude-calls" \
   && grep -qF 'Edit(.planning/phases/**)' "$tmp/claude-calls" \
   && grep -qF 'Bash(bash .agents/skills/shippEdd/scripts/state-dir.sh:*)' "$tmp/claude-calls"; then
  ok "claude headless: -p + --model passthrough + researcher-scoped --allowedTools (CCS-03/06)"
else
  bad "claude mapping wrong: out=$run_out calls=$(cat "$tmp/claude-calls")"
fi
: > "$tmp/claude-calls"
run_out="$(cd "$repo" && PATH="$tmp/bin-fake-claude:$PATH" CLAUDE_CALLS="$tmp/claude-calls" \
  bash "$D" 24-01 "$H/24-demo/24-research.prompt.md" --state-dir "$H/24-demo" --role executor --wt "$tmp/24-wt" --model claude-sonnet-4-6)"
for _ in $(seq 1 50); do [ -s "$tmp/claude-calls" ] && break; sleep 0.1; done
if grep -qF "Edit($tmp/24-wt/**)" "$tmp/claude-calls" \
   && grep -qF 'Edit(.planning/phases/**)' "$tmp/claude-calls"; then
  ok "executor role: Edit scoped to the passed worktree + the state-dir SUMMARY write"
else
  bad "executor scope wrong: calls=$(cat "$tmp/claude-calls")"
fi
: > "$tmp/claude-calls"
run_out="$(cd "$repo" && PATH="$tmp/bin-fake-claude:$PATH" CLAUDE_CALLS="$tmp/claude-calls" \
  bash "$D" 24-bare "$H/24-demo/24-research.prompt.md" --state-dir "$H/24-demo")"
for _ in $(seq 1 50); do [ -s "$tmp/claude-calls" ] && break; sleep 0.1; done
if [ "$(grep -cF -- '--allowedTools' "$tmp/claude-calls" || true)" -eq 0 ]; then
  ok "absent --role = plain claude -p (no permission flags — back-compat)"
else
  bad "unexpected flags: calls=$(cat "$tmp/claude-calls")"
fi
out="$(cd "$repo" && bash "$D" 24-noWt "$H/24-demo/24-research.prompt.md" --state-dir "$H/24-demo" --role executor 2>&1)"; rc=$?
if [ "$rc" -ne 0 ] && printf '%s' "$out" | grep -qF 'error: --role executor needs --wt'; then
  ok "executor role without --wt is refused loudly"
else
  bad "expected --wt refusal, got: rc=$rc out=$out"
fi
rm -f "$repo/.planning/config.json"

echo "case 25 — denial-orphaned marker flips to .failed with the recovery receipt (CCS-05)"
mkdir -p "$H/25-demo"
printf '999999999\n' > "$H/25-demo/25-demo.running"
printf 'some output\nBlocked by auto mode · /permissions to review\n' > "$H/25-demo/25-demo.log"
w="$(bash "$W" .planning 25 demo research 25-demo 2>&1)"; wrc=$?
if [ "$wrc" -eq 2 ] && [ -f "$H/25-demo/25-demo.failed" ] && [ ! -f "$H/25-demo/25-demo.running" ] \
   && grep -qF 'permission denial detected' "$H/25-demo/25-demo.failed" \
   && grep -qF '/permissions' "$H/25-demo/25-demo.failed" \
   && printf '%s' "$w" | grep -qF 'resolved 25-demo: failed — permission denial detected'; then
  ok "denial-orphaned .running flips to .failed; reason + hand-apply path named (CCS-05)"
else
  bad "deny flip wrong: rc=$wrc out=$w marker=$(cat "$H/25-demo/25-demo.failed" 2>/dev/null)"
fi
printf '999999999\n' > "$H/25-demo/25-clean.running"
printf 'text-only log\n' > "$H/25-demo/25-clean.log"
w="$(bash "$W" .planning 25 demo research 25-clean 2>&1)"; wrc=$?
if [ "$wrc" -eq 2 ] && [ -f "$H/25-demo/25-clean.running" ] && [ ! -f "$H/25-demo/25-clean.failed" ]; then
  ok "plain abort keeps the orphaned .running (advisory; only denials flip)"
else
  bad "negative case wrong: rc=$wrc"
fi
rm -f "$H/25-demo/25-clean.running" "$H/25-demo/25-demo.failed" "$H/25-demo/25-clean.failed"

echo
if [ "$fail" -eq 0 ]; then echo "SELFTEST PASSED ($pass checks)"; exit 0; fi
echo "SELFTEST FAILED ($fail failed, $pass passed)" >&2
exit 1
