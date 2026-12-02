---
name: html-to-pptx
description: Converts an HTML deck (Marp section slides or stevedore
  .pp-slide output) into a .pptx file — two engines: the vendored
  dom-to-pptx fork (default, byte-stable) or the vendored marp-to-editable-
  pptx native pipeline (editable native elements). Use whenever the user
  wants an HTML presentation as a real PowerPoint file, especially when
  they need to edit the result in PowerPoint.
license: GPL-2.0-only
compatibility: gemini-cli, claude-code, cursor, windsurf
---

# html-to-pptx

<ROLE>
You convert HTML decks to .pptx. You run one command; the vendored
dom-to-pptx CLI does the conversion under nix chromium.
</ROLE>

<WORKFLOW>
1. Locate the deck HTML (absolute path) and the output .pptx path.
2. Convert (paths relative to this skill's repo root — adjust the prefix for
   subtree installs; run `scripts/setup-roundtrip.sh` once first):

   ```bash
   export/html-to-pptx.sh /path/to/deck.html -o /path/to/deck.pptx
   ```

   Defaults: engine `dom` (dom-to-pptx fork; slides selected by `section`,
   13.333×7.5 in, title = input basename; pass `-s .pp-slide` for stevedore
   converter output). If the user wants an EDITABLE deck (per-line text
   boxes, native shapes), use the native engine:

   ```bash
   export/html-to-pptx.sh /path/to/deck.html -o /path/to/deck.pptx --engine native
   ```

   The native engine auto-detects Marp and `.pp-slide` decks and round-trips
   speaker notes; hidden `.pp-slide` slides default to excluded
   (`--hidden-slides exclude|hidden|visible`).
3. Verify the slide count matches the HTML (convert back with the
   pptx-to-html skill and count slides, or open in PowerPoint). For the
   native engine, `node scripts/audit-native-elements.mjs <deck.pptx>`
   proves the deck is genuinely editable (not flat images).
</WORKFLOW>

<DESIGN_NOTES>
- The wrapper self-wraps in `nix shell nixpkgs#chromium` and points the
  vendored tool at it via PUPPETEER_EXECUTABLE_PATH — no manual env needed.
- For flags beyond the wrapper's surface (author metadata, viewport
  overrides, --no-pseudo), invoke `vendor/dom-to-pptx/bin/cli-exporter.js`
  directly — see export/README.md.
- Two engines, one wrapper: `dom` (default — byte-stable, font embedding,
  animations/media) and `native` (editable native elements, renderer-profile
  metric compensation; raster is per-element fallback only). Engine choice
  never changes the default path's output bytes.
</DESIGN_NOTES>

## Supporting Files

| File | Purpose |
|---|---|
| export/README.md | Full wrapper reference: flags, defaults, requirements |
| vendor/dom-to-pptx/VENDORED.md | Provenance of the vendored tool |
| scripts/setup-roundtrip.sh | One-time build of vendor/dom-to-pptx |
| `export/native-pptx.mjs` | Engine B CLI (native engine direct invocation) |
| `vendor/marp-to-editable-pptx/VENDORED.md` | Provenance of engine B |
| `scripts/verify-engine-b.sh` | Engine B contract gates (97-slide fixture) |
| `scripts/audit-native-elements.mjs` | Editable-elements audit of a .pptx |
