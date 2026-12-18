#!/usr/bin/env bash
# shippEdd live run readout (phase 08; todo 20, decisions 6/8). Renders one
# dispatched run in the pi subagent display's shape: the task line, the
# rolling tool-call log, and the turns/tokens/ctx/$/model footer — for every
# harness (the display is universal); collection respects each harness's
# output. pi's JSONL event stream (dispatch spawns pi --mode json -p since
# phase 08) yields the tool log + footer (tool_execution_start events + the
# assistant message_end events — the authoritative messages); a text-mode
# log (other harnesses, env-hook selftest runs) renders the universal floor:
# task line only. Pure bash (grep/sed/awk — the suite's jq-free law). Never
# fails: unreadable input renders the floor.
#
# Usage: readout.sh <run-dir> <id>     (run dir holds <id>.log + <id>.prompt.md)
set -uo pipefail

dir="${1:?usage: readout.sh <run-dir> <id>}"
id="${2:?usage: readout.sh <run-dir> <id>}"
log="$dir/$id.log"
prompt="$dir/$id.prompt.md"

task_line() {  # first "You are …" line of the prompt; fallbacks: first ##
  # Task / ## Assignment content line, then first non-blank line of the file
  local t=""
  if [ -f "$prompt" ]; then
    t="$(grep -m1 '^You are ' "$prompt")"
    [ -z "$t" ] && t="$(awk '/^## (Task|Assignment)/{f=1;next} f&&NF{print;exit}' "$prompt")"
    [ -z "$t" ] && t="$(awk 'NF{print;exit}' "$prompt")"
  fi
  [ -z "$t" ] && t="(no prompt file)"
  printf '%s' "${t:0:120}"
}
printf '    task: %s\n' "$(task_line)"

jsonl=0
[ -f "$log" ] && grep -q '^{"type":"session"' "$log" 2>/dev/null && jsonl=1
if [ "$jsonl" -eq 1 ]; then
  # One awk pass, in file order: tool lines buffered (last 10 shown, the
  # subagent display's collapse), footer accumulated over assistant
  # message_end events. Lines that are not JSON (stderr diagnostics ride in
  # the same log) match none of the patterns and are skipped.
  awk '
    function val(key,   m) {
      if (match($0, "\"" key "\":\"[^\"]*\"")) {
        m = substr($0, RSTART, RLENGTH)
        sub("^\"" key "\":\"", "", m); sub("\"$", "", m)
        return m
      }
      return ""
    }
    function num(key,   m) {
      if (match($0, "\"" key "\":[0-9]+")) {
        m = substr($0, RSTART, RLENGTH); sub("^\"" key "\":", "", m)
        return m + 0
      }
      return 0
    }
    function dec(key,   m) {
      if (match($0, "\"" key "\":[0-9]+(\\.[0-9]+)?")) {
        m = substr($0, RSTART, RLENGTH); sub("^\"" key "\":", "", m)
        return m + 0
      }
      return 0
    }
    function unesc(s) { gsub(/\\n/, " ", s); gsub(/\\"/, "\"", s); gsub(/\\\\/, "\\", s); return s }
    function clip(s, n) { if (length(s) > n) return substr(s, 1, n) "..."; return s }
    function fmt(n) {
      if (n < 1000) return sprintf("%d", n)
      if (n < 10000) return sprintf("%.1fk", n / 1000)
      if (n < 1000000) return sprintf("%dk", int((n + 500) / 1000))
      return sprintf("%.1fM", n / 1000000)
    }
    BEGIN { turns = 0; tin = 0; tout = 0; tcr = 0; tcw = 0; cost = 0; ctx = 0; model = ""; n = 0 }
    /"type":"tool_execution_start"/ {
      name = val("toolName"); if (name == "") next
      if (name == "bash") { line = "$ " clip(unesc(val("command")), 60) }
      else if (name == "read") {
        p = val("file_path"); if (p == "") p = val("path")
        off = num("offset"); lim = num("limit")
        line = p
        if (off > 0 || lim > 0) {
          start = (off > 0 ? off : 1)
          line = line ":" start
          if (lim > 0) line = line "-" (start + lim - 1)
        }
      }
      else if (name == "write") {
        p = val("file_path"); if (p == "") p = val("path")
        c = val("content"); nl = gsub(/\\n/, "x", c) + 1
        line = p (nl > 1 ? " (" nl " lines)" : "")
      }
      else if (name == "grep") { line = "/" clip(unesc(val("pattern")), 40) "/ in " (val("path") == "" ? "." : val("path")) }
      else if (name == "find") { line = clip(val("pattern"), 40) " in " (val("path") == "" ? "." : val("path")) }
      else if (name == "edit" || name == "ls") { p = val("file_path"); if (p == "") p = val("path"); line = (p == "" ? "." : p) }
      else { line = clip($0, 50) }
      n++; calls[n] = "    → " name " " line
    }
    /"type":"message_end"/ && /"role":"assistant"/ {
      turns++
      tin += num("input"); tout += num("output"); tcr += num("cacheRead"); tcw += num("cacheWrite")
      cost += dec("total")
      t = num("totalTokens"); if (t > 0) ctx = t
      if (model == "" && match($0, /"model":"[^"]*"/)) model = substr($0, RSTART + 9, RLENGTH - 10)
    }
    END {
      if (n > 10) printf "    … %d earlier tool calls\n", n - 10
      for (i = (n > 10 ? n - 9 : 1); i <= n; i++) print calls[i]
      if (turns > 0) {
        s = "    " turns (turns == 1 ? " turn" : " turns")
        if (tin > 0)  s = s " ↑" fmt(tin)
        if (tout > 0) s = s " ↓" fmt(tout)
        if (tcr > 0)  s = s " R" fmt(tcr)
        if (tcw > 0)  s = s " W" fmt(tcw)
        s = s " $" sprintf("%.4f", cost)
        if (ctx > 0)  s = s " ctx:" fmt(ctx)
        if (model != "") s = s " " model
        print s
      }
    }
  ' "$log"
fi
