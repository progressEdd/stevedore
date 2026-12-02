#!/usr/bin/env bash
# scripts/roundtrip.sh — the whole round-trip from the combined repo (no /tmp
# tool cloning: tools are vendored; only outputs are scratch).
# Usage: scripts/roundtrip.sh <source.html> <outdir> [--engine dom|native] [--hidden-slides <mode>]
# Stages: html → pptx (export/html-to-pptx.sh --engine <dom|native>;
#         dom = vendor/dom-to-pptx byte-stable default, native = vendor/
#         marp-to-editable-pptx engine B, editable native elements)
#         → html (extract/pptx-to-html.js — our converter)
#         → PNG exports of both sides (render/export-slides.mjs — the
#         deterministic exporter, plan 02-03)
#         → comparator (scripts/compare-decks.mjs).
# Run scripts/setup-roundtrip.sh once first.
set -euo pipefail
[ $# -ge 2 ] || { echo "usage: $0 <source.html> <outdir> [--engine dom|native] [--hidden-slides <mode>]" >&2; exit 2; }
SRC="$(realpath "$1")"; OUT="$(realpath -m "$2")"; shift 2
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ENGINE="dom"; HIDDEN=""
while [ $# -gt 0 ]; do
  case "$1" in
    --engine) [ $# -ge 2 ] || { echo "roundtrip: --engine requires a value" >&2; exit 2; }; ENGINE="$2"; shift 2 ;;
    --hidden-slides) [ $# -ge 2 ] || { echo "roundtrip: --hidden-slides requires a value" >&2; exit 2; }; HIDDEN="$2"; shift 2 ;;
    *) echo "roundtrip: unknown option: $1" >&2; exit 2 ;;
  esac
done
case "$ENGINE" in
  dom|native) ;;
  *) echo "roundtrip: unknown engine: $ENGINE (dom|native)" >&2; exit 2 ;;
esac
VENDOR="$ROOT/vendor/dom-to-pptx"
[ -n "$(ls -A "$VENDOR/dist" 2>/dev/null)" ] || { echo "roundtrip: vendor/dom-to-pptx not built — run scripts/setup-roundtrip.sh first" >&2; exit 1; }
mkdir -p "$OUT"
PPTX="$OUT/land-e-slides.pptx"; RT="$OUT/land-e-roundtrip.html"

echo "== html -> pptx (export/html-to-pptx.sh --engine $ENGINE) =="
# LAND.E is a Marp deck: 1280×720 px = 13.333×7.5 in, slides are <section>
# elements (no .slide class — pass -s section; the native engine ignores
# -s and auto-detects). The pptx must have exactly 20 slides (verify: our
# converter's slide count in the next stage).
RT_ARGS=( -s section --title 'LAND.E' --width 13.333 --height 7.5 )
if [ "$ENGINE" = "native" ]; then
  RT_ARGS+=( --engine native )
  if [ -n "$HIDDEN" ]; then
    RT_ARGS+=( --hidden-slides "$HIDDEN" )
  fi
fi
"$ROOT/export/html-to-pptx.sh" "$SRC" -o "$PPTX" "${RT_ARGS[@]}"

echo "== pptx -> html (extract/pptx-to-html.js — stevedore converter) =="
node "$ROOT/extract/pptx-to-html.js" "$PPTX" -o "$RT"

echo "== export PNGs (both sides, deterministic exporter) =="
nix shell nixpkgs#chromium --command bash -c \
  "STEVEDORE_CHROMIUM_PATH=\$(command -v chromium) node '$ROOT/render/export-slides.mjs' '$SRC' -o '$OUT/exports/reference'"
nix shell nixpkgs#chromium --command bash -c \
  "STEVEDORE_CHROMIUM_PATH=\$(command -v chromium) node '$ROOT/render/export-slides.mjs' '$RT' -o '$OUT/exports/roundtrip'"

echo "== compare =="
if node "$ROOT/scripts/compare-decks.mjs" "$SRC" "$RT"; then
  echo "ROUNDTRIP-OK"
else
  STATUS=$?
  echo "roundtrip: comparator FAILED (gates above) — artifacts kept in $OUT"
  exit $STATUS
fi
