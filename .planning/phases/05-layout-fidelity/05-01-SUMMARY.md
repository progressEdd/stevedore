---
status: complete
duration: 5min
key-files:
  created: []
  modified:
    - extract/src/render/shape.js
    - extract/test/render-shape.test.mjs
    - render/export-slides.mjs
requirements-completed:
  - "SC2 — non-placeholder layout decoration shapes render: the gradient title-underline/footer rule lines paint again (degenerate-viewBox clamp; real-deck sign-off pending the $REFERENCE_DECK manual gate)"
  - "SC4 (visible share) — in-group zero-extent connectors paint once positioned; the full grouped-offset math lands in 05-03"
key-decisions:
  - "Clamp lives only in the SVG viewport (vw/vh = Math.max(w|h, 1)); path data, the bbox fallback, and flip transforms keep raw w/h — non-degenerate shape emission is byte-identical"
  - "Notes toggle hidden via one capture-flatten CSS rule (.pp-notes-toggle{display:none!important}) rather than any exporter branching — no element matches on notes-free decks, so LAND.E witness captures stay byte-stable"
deviations:
  - none
---

# Plan 05-01 Summary: Degenerate-viewBox restoration + capture-instrument clean-up

Zero-extent connectors (the deck's gradient rules) paint again via a degenerate-viewBox clamp, and the notes toggle no longer contaminates PNG captures — both proven against the committed LAND.E witness.

## Accomplishments

- **SC2 restored.** `geometrySvg` clamps degenerate viewBox/width/height to 1: SVG 1.1 §7.7 disables rendering outright for a zero viewport dimension, so the `a:ext` cx/cy=0 line shapes (the gradient title-underline/footer rules and the in-group flow-band connectors) were emitted at the correct position with the correct stroke and painted nothing. The path still runs the full real axis; the stroke width covers the clamped axis; `overflow:visible` (already set) lets the paint bleed symmetrically. Non-degenerate shapes are byte-identical to before.
- **Committed synthetic fixtures** for both degenerate axes: horizontal zero-extent connector (cy=0, 1230×0 px) asserts `viewBox="0 0 1230 1"`, the real-axis path `M0,0 L1230,0`, and the surviving rule stroke; vertical (cx=0, 0×302 px) asserts `viewBox="0 0 1 302"` and `M0,302 L0,0`.
- **Instrument clean-up (05-RESEARCH Q5).** `.pp-notes-toggle{display:none!important}` added to the exporter's capture-flatten CSS — the fixed ✎ button no longer paints into every capture of notes-carrying decks (the false corner diff entangled with the real page-number diff).
- **Proven both directions:** witness re-capture printed `EXPORTER-NO-REGRESSION` (20/20 PNGs byte-identical to `tests/exports/roundtrip/` on attempt 1) and the positive case printed `TOGGLE-HIDDEN-PIXEL-EQUAL` (a notes-carrying deck captured with the toggle hidden is pixel-identical to the same deck with the toggle line deleted).
- Full extract suite: 152 tests, 0 fail.

## Task commits

1. **Task 1: Clamp degenerate SVG viewBox/width/height — zero-extent connectors paint again** — `22c8690` fix(05-01): clamp degenerate SVG viewBox/width/height — zero-extent connectors paint again (SC2)
2. **Task 2: Hide the notes toggle in the exporter's capture-flatten CSS** — `8555a1f` fix(05-01): hide the notes toggle in PNG capture flatten CSS (instrument clean-up, 05-RESEARCH Q5)

## Files created/modified

- `extract/src/render/shape.js` — `geometrySvg`'s final return: `vw`/`vh` clamp on the svg opening tag only, with the (05-01) rationale comment
- `extract/test/render-shape.test.mjs` — two zero-extent connector tests appended (horizontal cy=0, vertical cx=0)
- `render/export-slides.mjs` — one capture-flatten CSS rule (with the (05-01) comment) directly after the `.pp-slide` line; every other line of the flatten block byte-identical

## Decisions & deviations

None — plan followed as written. `$REFERENCE_DECK` was unset for this run: the optional Task 1 real-deck smoke printed `REFERENCE-DECK-SKIPPED` by design and remains pending for `/skill:review` (no hunting per plan); SC2's real-deck "lines present" confirmation rides that gate. Both gh-mirror progress posts succeeded (`[05-01] T1 ✓` and `T2 ✓` → issue #117). Observation (not a deviation): the plan-mandated `scripts/setup-roundtrip.sh` run left expected uncommitted toolchain side effects in `vendor/dom-to-pptx/` (a `workspaces` field in package.json, executable bits on bin/cli-*.js) — deliberately left uncommitted; no task file was affected.

## Next phase readiness

- **05-03** inherits the clamp: in-group zero-extent connectors now paint once their positions are correct — the EMU-domain group math is what fixes where they land.
- **05-05's image-diff net and 05-06's witness re-baseline** inherit a clean capture instrument: notes-carrying decks no longer produce false corner diffs.
- Byte-stability was proven directly against the committed witness HTML (exporter-only variable), keeping the two changes independently provable; the intentional classified viewBox drift re-baseline stays deferred to 05-06 per CONTEXT decision 3 — this plan deliberately did not run the round-trip as a byte gate.
