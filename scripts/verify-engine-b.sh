#!/usr/bin/env bash
# scripts/verify-engine-b.sh — the vendored marp-to-editable-pptx contract
# gates (phase 04, decision 6's ported verification architecture): generate
# the 97-slide fixture HTML from test-fixtures/pptx-export.md (marp-cli,
# static + bespoke), regenerate the fixture manifest, run the pipeline
# (CHROME_PATH = nix chromium) to produce the structural SlideData JSON +
# PPTX, then run jest's four contract suites with the env wiring upstream's
# CI uses (.github/workflows/ci.yml). Visual regression self-skips on Linux
# (Windows PowerPoint COM) — LibreOffice/PowerPoint visual baselines are
# follow-up calibration per phase-04 decision 11.
# Usage: nix shell nixpkgs#chromium --command env \
#   STEVEDORE_CHROMIUM_PATH=$(command -v chromium) scripts/verify-engine-b.sh
# Run scripts/setup-roundtrip.sh once first.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VENDOR="$ROOT/vendor/marp-to-editable-pptx"
FIX="$VENDOR/src/native-pptx/test-fixtures"
[ -s "$VENDOR/lib/native-pptx.cjs" ] || { echo "verify-engine-b: bundle missing — run scripts/setup-roundtrip.sh first" >&2; exit 1; }
[ -n "${STEVEDORE_CHROMIUM_PATH:-}" ] || { echo "verify-engine-b: STEVEDORE_CHROMIUM_PATH not set — run under: nix shell nixpkgs#chromium --command env STEVEDORE_CHROMIUM_PATH=\$(command -v chromium) scripts/verify-engine-b.sh" >&2; exit 2; }
export CHROME_PATH="$STEVEDORE_CHROMIUM_PATH"

cd "$VENDOR"
echo "== fixture manifest =="
node src/native-pptx/scripts/generate-fixture-manifest.js   # asserts 97 slides, unique ids

echo "== fixture HTML (marp-cli, static + bespoke) =="
node node_modules/.bin/marp "$FIX/pptx-export.md" -o "$FIX/slides-ci.html" --allow-local-files --html
node node_modules/.bin/marp "$FIX/pptx-export.md" -o "$FIX/slides-bespoke-ci.html" --allow-local-files --html --template bespoke
# fallback if marp-cli breaks on this platform: node src/native-pptx/tools/md-to-html.js
# <in.md> <out.html> (marp-core directly) — record the deviation in the SUMMARY

echo "== pipeline run (gen-pptx: SlideData JSON + PPTX) =="
OUT="${TMPDIR:-/tmp}/stevedore-engine-b-verify"
rm -rf "$OUT" && mkdir -p "$OUT"
MARP_PPTX_DEBUG=1 node src/native-pptx/tools/gen-pptx.js "$FIX/slides-ci.html" "$OUT/slides-ci.pptx"
node -e "const j=JSON.parse(require('fs').readFileSync('$OUT/slides-ci.json','utf8')); if(!Array.isArray(j)||j.length!==97){console.error('expected 97 slides, got '+(j&&j.length)); process.exit(1)}; console.log('SLIDEDATA-97')"

echo "== contract suites =="
MARP_STRUCTURAL_HTML="$FIX/slides-ci.html" \
MARP_BESPOKE_HTML="$FIX/slides-bespoke-ci.html" \
MARP_STRUCTURAL_DATA="$OUT/slides-ci.json" \
MARP_PPTX_PATH="$OUT/slides-ci.pptx" \
node node_modules/jest/bin/jest.js --runInBand \
  src/native-pptx/extraction-contract.test.ts \
  src/native-pptx/pptx-contract.test.ts \
  src/native-pptx/active-slide-contract.test.ts \
  src/native-pptx/fixture-contract.test.ts
echo "ENGINE-B-CONTRACTS-OK"
