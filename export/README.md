# export — HTML → .pptx

Standalone html→pptx with TWO selectable engines (phase 04, decision 7):
the default `dom` (vendored dom-to-pptx fork — byte-stable output, web-font
embedding, animations/transitions/media round-trips) and `native`
(vendored marp-to-editable-pptx pipeline — editable native elements:
per-line text boxes, native shapes and images, renderer-profile metric
compensation, never a flat-image deck).

## Usage

    export/html-to-pptx.sh <input.html> -o <output.pptx> [options]

| Flag | Meaning | Default |
|---|---|---|
| `-o <path>` | Output .pptx path | required |
| `-s, --selector <css>` | Slide elements (dom engine only) | `section` (pass `.pp-slide` for stevedore converter output) |
| `--title <text>` | Presentation title metadata | input basename |
| `--width <in>` | Slide width in inches | `13.333` (16:9) |
| `--height <in>` | Slide height in inches | `7.5` |
| `--engine <name>` | `dom` \| `native` | `dom` (byte-stable) |
| `--hidden-slides <mode>` | native engine only: `exclude` \| `hidden` \| `visible` | `exclude` |
| `-h, --help` | Usage | |

Both engines run under `nix shell nixpkgs#chromium` (the wrapper self-wraps).
Run `scripts/setup-roundtrip.sh` once first (builds both vendor engines).

### Engine `dom` (default)

Vendored dom-to-pptx fork. Output is byte-stable — the `native` engine and
any flag do not change this path's bytes. For flags beyond the wrapper's
surface (`--author`, `--browser-width/--browser-height`, `--no-pseudo`,
`--inject`), invoke the vendored CLI directly:

    nix shell nixpkgs#chromium --command bash -c \
      'cd vendor/dom-to-pptx && PUPPETEER_EXECUTABLE_PATH=$(command -v chromium) node bin/cli-exporter.js <htmlFile> [options]'

### Engine `native` (editable native elements)

The vendored marp-to-editable-pptx pipeline (`vendor/marp-to-editable-pptx/`):
puppeteer-core loads the deck, an injected DOM walker extracts `SlideData[]`,
and pptxgenjs emits editable native elements — per-line text boxes, native
shapes and images; rasterization is a targeted per-element fallback (CSS
filters, foreignObject SVGs, overflow clipping), never a whole-slide image.
Deck shape auto-detects: Marp section decks (near-native, incl. bespoke) and
stevedore `.pp-slide` converter output (`-s` is ignored). Speaker notes
round-trip (Marp presenter notes, `.pp-notes` asides). Hidden `.pp-slide`
slides prompt interactively (exclude/hidden/visible, default exclude);
non-interactive runs default to exclude — pass `--hidden-slides` to choose.

Direct invocation (same surface as the wrapper's native path):

    nix shell nixpkgs#chromium --command env STEVEDORE_CHROMIUM_PATH=$(command -v chromium) \
      node export/native-pptx.mjs <input.html> -o <output.pptx> [options]

`MARP_PPTX_DEBUG=1` dumps the extracted SlideData JSON next to the output.
Verify a deck is genuinely editable with `node scripts/audit-native-elements.mjs <deck.pptx>`.

See `vendor/dom-to-pptx/` (MIT; fork: progressEdd/dom-to-pptx) and
`vendor/marp-to-editable-pptx/` (MIT; fork: progressEdd/marp-to-editable-pptx).
