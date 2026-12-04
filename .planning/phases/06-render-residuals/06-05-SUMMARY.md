---
status: complete
duration: 25min
key-files:
  created:
    - extract/test/style-refs.test.mjs
    - render/test/paint-style.test.mjs
  modified:
    - extract/src/pptx/theme.js
    - extract/src/pptx/color.js
    - extract/src/pptx/fill.js
    - extract/src/render/shape.js
requirements-completed:
  - todo 09 / ROADMAP SC2 (p:style theme-reference fills — fmtScheme parse + Office-default matrix + phClr resolution + lowest-layer merge: shapes styled only via a:fillRef/a:lnRef now paint; the latent-correctness gap is closed, zero live instances on the reference deck)
key-decisions:
  - "$REFERENCE_DECK was unset in this run's environment: task 2's optional unpack skipped cleanly (verify printed REFERENCE-DECK-SKIPPED) — the idx 1–3 matrix-indexing and phClr placeholder semantics are spec-level per the plan's research citation and were verified against the committed fmtScheme fixture; the unpack (fmtScheme quote + the deck's live p:style count, zero p:style-ONLY shapes expected per todo 09's framing) is pending for 06-06/review."
  - "The style layer's inertness for existing decks holds two ways, verified green: (a) whole-layer lowest precedence — the media.test connector fixture (explicit a:ln + p:style with lnRef idx=1) keeps its explicit line because resolveLine(spPr) returns non-null, so resolveStyleLine is never consulted; (b) deck.mjs's built-in theme part carries no a:fmtScheme, so parseFmtScheme returns null on every pre-existing fixture deck and both style resolvers no-op at the fmtScheme guard — byte-identical rendering everywhere the plan did not target."
  - "The synthetic Office-default fmtScheme rides the no-theme path only (loadTheme(null, …)): decks with a parsed-but-fmtScheme-less theme stay null (inert), while themeless decks resolve style refs through the same machinery — the exact split the plan specified."
  - "The mirror ran from the main repo root (the worktree carries no .agents/ or .planning/ — the script resolves root from the cwd's git toplevel, so a worktree-cwd invocation printed 'mirror: off'): all three progress flips landed on issue #136 (github.mirror true in .planning/config.json)."
deviations:
  - "Mirror invocation path only (never-block, per the run contract): the instructed `bash .agents/skills/shippEdd/scripts/gh-mirror.sh .planning …` does not resolve from the worktree cwd — the worktree has no .agents/ tree and no .planning/ state, and the script's root comes from the invocation cwd's git toplevel, so the first attempt printed 'mirror: off' (config unreachable) and exited 0. Running the identical command from the main repo root flipped all three task lines on issue #136. No task, file, or code deviation: all three task sections landed exactly per their contracts."
---

# Plan 06-05 Summary: `p:style` theme-reference fills — fmtScheme parse, phClr resolution, lowest-layer merge (todo 09)

Shapes styled only through the theme matrix (`a:fillRef`/`a:lnRef` in `p:style`) now resolve and paint: `loadTheme` parses `a:fmtScheme` into raw style-matrix nodes (and carries a synthetic Office default on the no-theme path), `baseColor` resolves the `phClr` placeholder through a ctx-threaded pre-resolved ref color, and `geometrySvg` merges the style layer as the lowest precedence — locked by six unit tests plus a chromium paint gate where the previously-invisible probe paints at fraction 1.0000.

## Accomplishments

- **fmtScheme parse + Office-default matrix (todo 09 groundwork):** `theme.js` gained `parseFmtScheme` (fillStyleLst/lnStyleLst children kept RAW — the clrScheme slot pattern; effectStyleLst/bgFillStyleLst intentionally not fill/stroke inputs) and `defaultFmtScheme` (synthetic XNode tree: solid phClr fills at three intensities, 9525/19050/28575 EMU phClr lines — slotFromHex's synthetic-node pattern), wired so the no-theme return carries `defaultFmtScheme()` and the parsed return carries `parseFmtScheme(elements?.find('a:fmtScheme') ?? null)`. The `fmtScheme: null` hard-return is gone; every existing consumer is unaffected (nothing read fmtScheme before, and deck.mjs's built-in theme has no fmtScheme element, so all pre-existing fixture decks parse to null — inert).
- **The phClr base color:** `color.js`'s `a:schemeClr` case now handles `val === 'phClr'`: it resolves through `ctx.styleColor.node` (a `srgbNode(hex)` synthetic slot carrying the p:style ref's own PRE-RESOLVED color) and falls back to an `approx` diagnostic when absent; the matrix entry's own transform children then apply on top through `resolveColor`'s unchanged pipeline — the idx-3 fixture proves it (`4472C4` + `shade 50000` → `#223962`).
- **Style resolvers + the lowest-layer merge:** `fill.js` extracted the single-element parsers (`fillOf`, `lineOf` — the switch bodies moved byte-identical, `resolveFill`/`resolveLine` behavior unchanged via the helpers) and added `resolveStyleFill`/`resolveStyleLine`: idx 1–3 index the matrix lists, idx 0/absent = no reference, the ref's own color child is pre-resolved and threaded as the phClr source, and the chosen matrix entry parses through the very same `fillOf`/`lineOf`. `geometrySvg` merges both with `??` at its resolution sites — explicit `spPr`/`a:ln` fills (including explicit `a:noFill`, which resolves `{kind:'none'}`) always win; no walker changes (the raw node was already kept).
- **The unit gates (6 tests, `extract/test/style-refs.test.mjs`):** the p:style-only probe emits `fill="#4472c4"` + `stroke="#4472c4" stroke-width="1"` (fillRef/lnRef idx=1, 9525 EMU → 1px); idx=3 shade lands `#223962`; explicit `#ff0000` beats fillRef while the style line still strokes (no explicit a:ln); explicit `a:noFill` beats fillRef with the lnRef stroke surviving; idx=0 resolves nothing (`fill="none"`, no `stroke="#`); `loadTheme` keeps raw nodes (3 entries, `a:solidFill`/`a:ln` names) and the default theme carries the matrix (`lnStyleLst[2].attrs.w === '28575'`).
- **The paint gate (SC2, `render/test/paint-style.test.mjs`):** 2 gates green under `nix shell nixpkgs#chromium` — the themed fill region (100,100) 200×100 measures diffFraction **1.0000** (gate ≥ 0.9; pre-06-05 the shape was invisible at ~0 — `fill="none"`, no stroke), and the idx-0 control measures **0.0000** (gate ≤ 0.01). A bare run skips the file (2 skipped, STEVEDORE_CHROMIUM_PATH unset).
- **Suites:** full extract suite **193 pass / 0 fail / 0 skipped** (187 pre-existing — the media.test connector fixture with its explicit `a:ln` + `p:style` green and inert by construction; +6 new). Full render suite under nix **27 pass / 0 fail / 0 skipped**. Task 2's optional real-deck theme unpack printed REFERENCE-DECK-SKIPPED ($REFERENCE_DECK unset — pending for 06-06/review).
- **Latent-correctness framing (todo 09's own):** the reference deck's rules carry explicit `a:ln` gradient fills, so zero live instances regress or change — the fix closes the class for any deck whose shape styling rides the theme matrix (the "renders blank today" population), with the fixture-verified matrix shape corroborating the spec-level semantics.

## Task commits

1. **fmtScheme parse (raw nodes) + the Office-default fmtScheme + the phClr base color** — `f9013ac` feat(06-05): fmtScheme parse + Office-default matrix + the phClr base color (todo 09 groundwork)
2. **resolveStyleFill/resolveStyleLine + the lowest-layer merge in geometrySvg** — `73433f3` feat(06-05): p:style fillRef/lnRef resolve through the theme fmtScheme as the lowest layer (todo 09)
3. **Paint gate — the p:style-only shape paints its themed fill** — `33170b3` test(06-05): paint gate — the p:style-only probe paints its themed fill (SC2)

## Files created/modified

- `extract/src/pptx/theme.js` — `parseFmtScheme` (raw fillStyleLst/lnStyleLst slots) + `defaultFmtScheme`/`mkNode` (synthetic Office matrix), wired into both `loadTheme` return paths; file-top comment updated
- `extract/src/pptx/color.js` — `srgbNode` export (pre-resolved-hex slot) + the `phClr` case in `baseColor`'s `a:schemeClr` branch (ctx.styleColor → approx diagnostic when absent)
- `extract/src/pptx/fill.js` — `fillOf`/`lineOf` extraction (byte-identical switch bodies) + `resolveStyleFill`/`resolveStyleLine` (idx guard, matrix pick, pre-resolved phClr source); `srgbNode` import added
- `extract/src/render/shape.js` — `geometrySvg` merges `resolveStyleFill`/`resolveStyleLine` with `??` at both resolution sites (lowest layer), import extended
- `extract/test/style-refs.test.mjs` — new: the six theme-reference unit tests over an injected fmtScheme theme (buildDeck extraParts replace)
- `render/test/paint-style.test.mjs` — new: the SC2 pixel gate (themed fill ≥ 0.9, idx-0 control ≤ 0.01) on the 06-01 paint-gate harness

## Decisions & deviations

None in the task work — all three task sections landed exactly per their contracts (exact-string edits, fixture content, and verify commands as written; the optional unpack took its documented unset-skip path). One never-block note on the mirror invocation, recorded in frontmatter deviations: the instructed command's relative paths resolve only from the main repo root (the worktree carries no `.agents/`/`.planning/`), so the first worktree-cwd attempt printed the script's "mirror: off" receipt (exit 0, per the never-block law) and the rerun from the main repo root flipped T1/T2/T3 on issue #136.

## Next phase readiness

06-06 (ship runbook) has everything it needs: the full extract suite (193) and render suite under nix (27, 0 skipped with STEVEDORE_CHROMIUM_PATH set) are green, the SC2 paint gate is on the 06-01 harness with a passing bare-run skip, and the two pending evidence pins for 06-06/review are (a) the reference-deck theme unpack ($REFERENCE_DECK was unset here — fmtScheme quote + live `p:style` count; zero p:style-ONLY shapes expected) and (b) the manual deck re-gate. The pre-existing uncommitted vendor/dom-to-pptx modifications in the worktree predate this plan and were left untouched (outside plan scope).
