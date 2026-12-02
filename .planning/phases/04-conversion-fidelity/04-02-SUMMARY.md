---
status: complete
duration: 20min
key-files:
  created:
    - extract/test/notes-toggle.test.mjs
  modified:
    - extract/src/render/document.js
    - extract/README.md
    - extract/SKILL.md
requirements-completed:
  - ROADMAP SC2 — speaker notes surfaced in single-file output: a fixed ✎ toggle reveals the already-extracted hidden pp-notes asides (CONTEXT decision 5)
  - ROADMAP SC1 close-out (gate definitions) — the two final gates of decision 6 are in place and runnable: LAND.E witness byte-stability (run, passed) and the deterministic real-deck re-run (defined, pending — see deviations)
  - CONTEXT decision 5 — toggle ships only when the (possibly subsetted) deck carries notes; split mode keeps its ✎ index flag, untouched
  - CONTEXT decision 4 — hidden-slide emission verified correct as-is (gate asserts exactly 1 data-hidden="true" among 27 slides)
  - CONTEXT decision 6 — LAND.E witness byte-stability regression: ROUNDTRIP-OK + round-trip HTML byte-identical to the committed witness (04-01's fixes + the toggle left the engine-A round-trip untouched)
  - todo 07 defect 3 (invisible speaker notes) — the toggle makes notes visible in single-file output; gate-ready, real-deck counts pending for /skill:review
key-decisions:
  - "documentShell stays the shared shell: the toggle is opt-in via opts.notesToggle, passed only by renderDocument — convertSplit and indexPageHtml are untouched, so split mode's ✎ index flag and per-page behavior are exactly as before."
  - "The toggle follows the subset: hasNotes is computed on the (possibly subsetted) presentation.slides inside renderDocument, so converting --slides 2 of a deck whose only notes are on slide 1 emits no toggle (byte-clean subset)."
  - "The reveal CSS lets the slide box grow (overflow:visible; height:auto) because decorateSlideHtml appends the aside as the last static child inside .pp-slide — absolutely-positioned .pp-el boxes are unaffected by the growth; the button lives outside every .pp-slide so deck-content comparisons never see it."
deviations:
  - "Plan test file could not parse as written: extract/test/notes-toggle.test.mjs line 51 used `with` as a destructured binding (`const { html: with } = …`) — a reserved word in ESM, an outright SyntaxError under Node 24. Minimum deviation: that one local renamed to `withHtml`; test semantics, assertions, and counts unchanged (4/4 green)."
  - "Plan's verbatim documentShell template was NOT byte-identical for notes-free decks, contradicting the plan's own contract ('every emitted line is byte-identical to the current output when notesToggle is false' + the objective's 'notes-free decks (LAND.E round-trip included) keep byte-identical output'): `.pp-slide[hidden]{display:none}${notesCss}</style>` with empty notesCss drops the newline before </style> that the pre-04-02 shell (and the committed LAND.E witness, line 17→18) carries — verified empirically (notes-free output differed by exactly that newline; Gate A's cmp would have failed with a non-sanctioned diff, i.e. a regression per the plan's own Gate A rules). Minimum deviation: the line break moved from the head of notesCss into the template — `.pp-slide[hidden]{display:none}\n${notesCss}</style>` with notesCss starting directly at `.pp-notes-toggle`. Result, verified against a HEAD extract of the engine: notes-free output byte-identical to pre-04-02; notes-present output byte-identical to the plan's intended ON emission. File: extract/src/render/document.js."
  - "Gate B (real deck) SKIPPED per the plan's own rule: REFERENCE_DECK is unset in the executor's environment, so the deterministic re-run is reported as PENDING for /skill:review — the committed synthetic suites remain the in-repo proof. Nothing deck-identifying is recorded anywhere (env-var indirection only; no path, no name, no hashes)."
  - "Procedural: gh-mirror.sh and .planning/ do not exist inside the agent worktree (untracked in the main checkout), so the per-task mirror progress commands were run from the main checkout root, where the script resolves its config and phase dirs; both flips succeeded ([04-02] T1/T2 on issue #100)."
  - "Procedural: scripts/setup-roundtrip.sh (the plan's own prep pass) left incidental toolchain side effects in the worktree — bun chmod +x on three vendor/dom-to-pptx/bin/*.js files and a bun-added `workspaces` field in vendor/dom-to-pptx/package.json. These match no task contract and bear no plan id (the dist/ rebuild was byte-identical — git showed no dist changes), so they were restored to keep the deliverable clean; no plan work was touched."
---

# Plan 04-02 Summary: Notes toggle in single-file output + the real-deck re-verification gate

Speaker notes are now surfaced in single-file output — a fixed ✎ toggle (bottom-right) reveals the already-extracted hidden `pp-notes` asides, emitted only when the (possibly subsetted) deck actually carries notes, split mode untouched — and both final gates ran: the LAND.E witness round-trip is byte-identical (ROUNDTRIP-OK + LAND-E-RT-BYTE-STABLE) while the real-deck deterministic re-run is pending for /skill:review (REFERENCE_DECK unset, skipped per plan).

## Accomplishments

- `documentShell` gained the opt-in `opts.notesToggle`: when on, it emits the reveal CSS (`.pp-notes-toggle` button styles, `body.pp-show-notes .pp-slide { overflow: visible; height: auto; }`, the `body.pp-show-notes .pp-notes` author rule overriding the `hidden` attribute's UA display:none), a `<button class="pp-notes-toggle" aria-pressed="false">✎ Notes</button>` between the viewport body and the fit-scaler script, and a click script toggling `body.pp-show-notes` + `aria-pressed`/`title`. When off, output is byte-identical to pre-04-02 (verified against a HEAD extract of the engine on a notes-free deck — see deviations for the one-newline plan defect this required fixing).
- `renderDocument` computes `hasNotes` on the (possibly subsetted) slides and passes `{ notesToggle: hasNotes }`; notes-free decks — the LAND.E round-trip included — keep byte-identical output. `convertSplit`/`indexPageHtml` untouched: split mode keeps its ✎ index flag.
- New suite `extract/test/notes-toggle.test.mjs` (4 tests): with-notes emits button + CSS + script with asides still hidden and aria-pressed="false"; without-notes emits no toggle anywhere; split mode keeps the ✎ flag with no toggle on pages or index; the toggle follows the subset (slide-2-only subset of a notes-on-slide-1 deck gets none, slide-1 subset gets it).
- Docs: `extract/README.md` Options paragraph and `extract/SKILL.md` DESIGN_NOTES now state the notes-aside capture and the toggle/index-flag behavior.
- Full extract suite green: 150/150 (146 pre-existing + 4 new).

## Gate record (Task 2, verification-only — no commit)

- **Gate A — LAND.E witness byte-stability: PASSED.** `scripts/setup-roundtrip.sh` → `SETUP-OK`; `scripts/roundtrip.sh` on the LAND.E reference ended `ROUNDTRIP-OK` (metrics mean 0.988, media survival 15/15, PASS); `cmp /tmp/04-02-rt/land-e-roundtrip.html <witness>` → `LAND-E-RT-BYTE-STABLE` (run twice: once in the action pass, once in the plan's verify command — identical result). 04-01's three fixes plus the 04-02 toggle left the engine-A round-trip byte-identical, exactly as predicted (the witness pptx has shapeless master/layout spTrees and no notes, so none of this phase's extract paths fire on it).
- **Gate B — real-deck re-verification: SKIPPED (pending for /skill:review).** `REFERENCE_DECK` is unset in the executor's environment; the plan's skip path fired (`REFERENCE-DECK-SKIPPED (env var unset — report as pending for /skill:review)`). The gate script is committed-ready and asserts, per todo 07's verified diagnosis: both runs exit 0 and are byte-identical (determinism), zero `Click to edit` (phantom text fixed by 04-01), zero `slideLayout+xml;base64` data URIs (layout-as-image fixed by 04-01), exactly 27 `class="pp-slide`, 26 `<aside class="pp-notes"`, 1 `data-hidden="true"` (decision 4: hidden-slide emission correct as-is), the `pp-notes-toggle` control (decision 5 — notes surfaced), and at least one `data:image/jpeg` embed (real layout background image). The in-repo proof meanwhile rests on the committed synthetic suites (04-01's layers tests + this plan's notes-toggle tests), all green.

## Task commits

1. **Task 1: Single-file notes toggle** — `9b05124` feat(04-02): single-file speaker-notes toggle (decision 5) — ✎ control reveals hidden pp-notes asides
2. **Task 2: Real-deck re-verification + LAND.E witness byte-stability** — no commit (verification-only; nothing changed; gate results recorded above and mirrored as progress)

## Files created/modified

- `extract/src/render/document.js` — `documentShell` gains `opts.notesToggle` (reveal CSS + button + click script, byte-identical when off); `renderDocument` passes `notesToggle: hasNotes` computed on the subsetted slides.
- `extract/test/notes-toggle.test.mjs` — new 4-test suite: toggle emitted with notes / absent without / split untouched (✎ flag stays) / subset-follows.
- `extract/README.md` — Options paragraph states the notes asides + single-file ✎ toggle vs split index flag.
- `extract/SKILL.md` — DESIGN_NOTES bullet for notes capture + toggle/index-flag behavior.

## Decisions & deviations

Key decisions are in the frontmatter; deviations, all minimum-unblocking and recorded there in full: (1) the plan's test file used the reserved word `with` as a binding — renamed to `withHtml`, semantics unchanged; (2) the plan's verbatim shell template dropped a newline before `</style>` on the notes-free path, breaking the plan's own byte-identity contract and Gate A — the line break was moved from `notesCss`'s head into the template, making OFF output byte-identical to pre-04-02 and ON output byte-identical to the plan's intended emission (verified both directions against a HEAD extract of the engine); (3) Gate B skipped via the plan's sanctioned unset-env path, reported pending for `/skill:review` with nothing deck-identifying recorded; (4)+(5) procedural notes on the mirror invocation root and on restoring the setup script's incidental vendor side effects.

## Next phase readiness

- The branch `agent/04-conversion-fidelity/master` carries 04-01's three commits plus this plan's one, tree clean, full extract suite 150/150 green — ready for the phase's remaining plans (04-03…) and the orchestrator's merge-back.
- The single remaining open item for `/skill:review`: run Gate B with `$REFERENCE_DECK` set in the environment (deterministic re-run, 27/26/1 counts, zero phantom text, zero layout-XML images, toggle present, real layout background image). Everything else in this plan is proven in-repo.
