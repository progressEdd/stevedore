#!/usr/bin/env bash
# export/html-to-pptx.sh — the export capability's standalone entry (phase 03,
# decision 1): html → pptx, engine-selectable (phase 04, decision 7):
#   --engine dom (DEFAULT — vendored dom-to-pptx fork; byte-stable output,
#                 font embedding, animations/media features)
#   --engine native — vendored marp-to-editable-pptx pipeline (engine B):
#                 editable native elements (per-line text boxes, native
#                 shapes/images, renderer-profile compensation), deck shape
#                 auto-detected (Marp sections or stevedore .pp-slide).
# The dom path self-wraps in `nix shell nixpkgs#chromium` and points the
# vendored tool at it via PUPPETEER_EXECUTABLE_PATH; the native path drives
# export/native-pptx.mjs via STEVEDORE_CHROMIUM_PATH.
# Usage: export/html-to-pptx.sh <input.html> -o <output.pptx> [options]
# Run scripts/setup-roundtrip.sh once first (builds both vendor engines).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VENDOR="$ROOT/vendor/dom-to-pptx"
BUNDLE_B="$ROOT/vendor/marp-to-editable-pptx/lib/native-pptx.cjs"

usage() {
  cat <<'EOF'
usage: export/html-to-pptx.sh <input.html> -o <output.pptx> [options]
  -s, --selector <css>   slide elements (dom engine only; default: section; .pp-slide for stevedore output)
      --title <text>     presentation title metadata (default: input basename)
      --width <in>       slide width in inches (default: 13.333)
      --height <in>      slide height in inches (default: 7.5)
      --engine <name>    dom (default — vendored dom-to-pptx; byte-stable) |
                         native (vendored marp-to-editable-pptx; editable
                         native elements; deck shape auto-detected, -s ignored)
      --hidden-slides <mode>  native engine only: exclude (default) | hidden | visible
  -h, --help             show this help
EOF
}

INPUT=""; OUT=""
SELECTOR="section"; TITLE=""; WIDTH="13.333"; HEIGHT="7.5"; ENGINE="dom"; HIDDEN=""
while [ $# -gt 0 ]; do
  case "$1" in
    -o|-s|--selector|--title|--width|--height|--engine|--hidden-slides)
      [ $# -ge 2 ] || { echo "html-to-pptx: $1 requires a value" >&2; usage >&2; exit 2; } ;;
  esac
  case "$1" in
    -o) OUT="$2"; shift 2 ;;
    -s|--selector) SELECTOR="$2"; shift 2 ;;
    --title) TITLE="$2"; shift 2 ;;
    --width) WIDTH="$2"; shift 2 ;;
    --height) HEIGHT="$2"; shift 2 ;;
    --engine) ENGINE="$2"; shift 2 ;;
    --hidden-slides) HIDDEN="$2"; shift 2 ;;
    -h|--help) usage; exit 0 ;;
    -*) echo "html-to-pptx: unknown option: $1" >&2; usage >&2; exit 2 ;;
    *) [ -z "$INPUT" ] || { echo "html-to-pptx: unexpected argument: $1" >&2; usage >&2; exit 2; }
       INPUT="$1"; shift ;;
  esac
done
[ -n "$INPUT" ] && [ -n "$OUT" ] || { usage >&2; exit 2; }
[ -f "$INPUT" ] || { echo "html-to-pptx: no such file: $INPUT" >&2; exit 2; }
case "$ENGINE" in
  dom|native) ;;
  *) echo "html-to-pptx: unknown engine: $ENGINE (dom|native)" >&2; exit 2 ;;
esac
if [ -n "$HIDDEN" ]; then
  case "$HIDDEN" in
    exclude|hidden|visible) ;;
    *) echo "html-to-pptx: --hidden-slides must be exclude|hidden|visible" >&2; exit 2 ;;
  esac
fi
# Relative paths must resolve against the CALLER's cwd, not vendor/ — the
# vendored CLI path.resolve()s both against its own cwd after the cd below
# (03-01 deviation note). Absolutize both, exactly as roundtrip.sh does.
INPUT="$(realpath "$INPUT")"
OUT="$(realpath -m "$OUT")"
[ -z "$TITLE" ] && TITLE="$(basename "${INPUT%.*}")"

if [ "$ENGINE" = "native" ]; then
  [ -s "$BUNDLE_B" ] || { echo "html-to-pptx: engine 'native' bundle not built — run scripts/setup-roundtrip.sh first" >&2; exit 1; }
  if [ "$SELECTOR" != "section" ]; then
    echo "html-to-pptx: -s is ignored by engine 'native' (deck shape auto-detected)" >&2
  fi
  NATIVE_ARGS=( "$INPUT" -o "$OUT" --title "$TITLE" --width "$WIDTH" --height "$HEIGHT" )
  if [ -n "$HIDDEN" ]; then
    NATIVE_ARGS+=( --hidden-slides "$HIDDEN" )
  fi
  nix shell nixpkgs#chromium --command bash -c '
    STEVEDORE_CHROMIUM_PATH="$(command -v chromium)"
    export STEVEDORE_CHROMIUM_PATH
    exec node "$@"
  ' native-pptx "$ROOT/export/native-pptx.mjs" "${NATIVE_ARGS[@]}"
  echo "html-to-pptx: wrote $OUT (engine: native)"
  exit 0
fi

# default engine: dom — the byte-stable path (unchanged invocation)
[ -n "$(ls -A "$VENDOR/dist" 2>/dev/null)" ] || { echo "html-to-pptx: vendor/dom-to-pptx not built — run scripts/setup-roundtrip.sh first" >&2; exit 1; }
nix shell nixpkgs#chromium --command bash -c '
  cd "$1" && shift
  export PUPPETEER_EXECUTABLE_PATH="$(command -v chromium)"
  exec node bin/cli-exporter.js "$@"
' html-to-pptx "$VENDOR" "$INPUT" -o "$OUT" -s "$SELECTOR" --title "$TITLE" --width "$WIDTH" --height "$HEIGHT"
echo "html-to-pptx: wrote $OUT"
