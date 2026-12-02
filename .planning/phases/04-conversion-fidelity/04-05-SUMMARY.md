---
status: complete  # complete | blocked — a blocked run still writes this record in full
duration: 35min
key-files:
  created:
    - scripts/audit-native-elements.mjs
    - scripts/test/audit-native-elements.test.mjs
  modified:
    - scripts/roundtrip.sh
    - export/README.md
    - export/SKILL.md
    - README.md
requirements-completed:
  - ROADMAP SC3 (close-out, mechanical gate) — "never a flat-image deck" is now provable by command: `scripts/audit-native-elements.mjs` reads any .pptx zero-dep (extract's ZipReader/parseXml) and counts per-slide text-carrying shapes / pictures / graphicFrames + notesSlides, exiting 1 on zero slides or all-slides-picture-only, `NATIVE-ELEMENTS-OK` otherwise; 3 unit tests green (14/14 suite total)
  - ROADMAP SC3 (engine selection wired into the round-trip machinery) — `scripts/roundtrip.sh --engine dom|native [--hidden-slides <mode>]` runs the full LAND.E loop through engine B; default dom path proven unchanged (ROUNDTRIP-OK + round-trip HTML byte-identical to the committed witness)
  - CONTEXT decision 11 (observed, not tuned) — the engine-B comparator verdict is recorded verbatim below (FAIL: mean 0.938 / min 0.000, media survival 11/15); thresholds untouched, visual-fidelity calibration stays follow-up
key-decisions:
  - "The engine-B loop's comparator verdict is FAIL and stays FAIL: the plan's own contract (decision 11, phase-02 02-01 'either verdict recorded' precedent) forbids tuning thresholds to force a pass — the phase gate is editable native elements (audit passes: 20 slides, 13 with native text, 50 text shapes, 20 notesSlides), not visual parity"
  - "Default-path byte-stability is proven at the doctrine level (round-trip HTML cmp against the committed witness — the same gate 04-02/04-04 used), plus an invocation-level proof: the pre-edit dom invocation was re-run directly and produces pptx bytes differing from the new script's run only in zip mtime stamps (byte 11 = local-header DOS time), i.e. the dom pptx was never run-to-run byte-stable and my flag changed nothing"
  - "The real-deck engine-B pass was skipped per the plan's own rule: REFERENCE_DECK is unset in this environment (same as 04-02's run) — REAL-DECK-ENGINE-B-SKIPPED, pending for /skill:review"
deviations:
  - Task 1: the plan's verbatim script and the plan's verbatim `--json` test contradict each other — as written, `audit-native-elements.mjs --json` emits the JSON report AND the trailing `NATIVE-ELEMENTS-OK` line, so the test's `JSON.parse(out)` fails ("Unexpected non-whitespace character after JSON at position 207"). Minimum deviation: the final `process.stdout.write('NATIVE-ELEMENTS-OK\n')` is guarded with `if (!json)`. Plain-text output (and the other two tests, which match /NATIVE-ELEMENTS-OK/ in stdout) is unchanged; `--json` is now pure JSON as the test requires. File: scripts/audit-native-elements.mjs.
  - Procedural (04-02/04-04 precedent): gh-mirror.sh and .planning/ do not exist inside the agent worktree (master branch carries only the shipped skill), so the per-task mirror progress flips ran from the main tree root (stevedore/) with the plan's exact arguments; all three landed ([04-05] T1/T2/T3 ✓ on issue #103) — outcome identical, invocation path differed.
---

# Plan 04-05 Summary: Engine B proofs + the native-elements auditor + docs

ROADMAP SC3 is closed mechanically: "editable native elements — never a flat-image deck" is now a command (`scripts/audit-native-elements.mjs`, zero-dep, exit-coded), engine B runs the full LAND.E loop via `scripts/roundtrip.sh --engine native`, and the docs surface the complete two-engine export story.

## Accomplishments

- **The editable-elements gate (SC3):** `scripts/audit-native-elements.mjs` reads any .pptx via extract's `ZipReader`/`parseXml` (zero new dependencies) and counts, per slide part, text-carrying shapes (p:sp with non-empty concatenated a:t), pictures (p:pic), graphicFrames, plus notesSlides parts. Mechanical exits: 2 + usage with no args, 1 for zero slides or every-slide-picture-only (flat-image deck), 0 + `NATIVE-ELEMENTS-OK` otherwise. `--json` emits the machine-readable report. 3 new unit tests (real pptx bytes via the extract fixture builder: editable deck passes with per-slide counts; flat deck exits 1 with `FLAT-IMAGE DECK` on stderr; `--json` parses) — `node --test scripts/test/*.test.mjs` 14/14 green.
- **Round-trip machinery, default path untouched:** `scripts/roundtrip.sh` gained `--engine dom|native` + `--hidden-slides <mode>` (dom default). Default run: `ROUNDTRIP-OK` and the round-trip HTML is byte-identical to the committed witness (`DOM-RT-BYTE-STABLE`) — the plan's verify gate. Invocation-level proof the edit changed nothing: a direct run of the exact pre-edit dom invocation produces pptx bytes that differ from the script's run only at byte 11 (zip local-header mtime — the dom pptx was never run-to-run byte-stable; 04-04 recorded the same toolchain behavior).
- **The canonical engine-B proofs (all four stages complete):**
  - Engine-B loop on LAND.E: stage-1 banner `html -> pptx (export/html-to-pptx.sh --engine native)`, pptx written (7.7 MB, 20 slides extracted), convert-back, both PNG export sets (20/20), comparator run to verdict.
  - **Comparator verdict, recorded verbatim (not tuned — decision 11):**

    ```
    source     …/land-e-tests/reference/slides.html: 20 slides
    converted  /tmp/04-05-native-rt/land-e-roundtrip.html: 20 slides
    slide   jaccard   words src/conv
       1     1.000      9/   9
       2     1.000      0/   0
       3     1.000      0/   0
       4     1.000      0/   0
       5     0.769     13/  10
       6     1.000      0/   0
       7     1.000     55/  55
       8     1.000    316/ 316
       9     1.000    506/ 506
      10     1.000    259/ 259
      11     1.000    118/ 118
      12     1.000      3/   3
      13     1.000      0/   0
      14     0.000      0/   5
      15     1.000     12/  12
      16     1.000      4/   4
      17     1.000     10/  10
      18     1.000      0/   0
      19     1.000     17/  17
      20     1.000      1/   1
    mean 0.938   min 0.000
    images: source 12   converted 44  (367% of source)
    media survival: 11/15 — missing: 00-supporting-files/images/slides/Im-Troy-Mcclure.mp4, 00-supporting-files/images/slides/20260427231840.png, 00-supporting-files/images/slides/spongebob-patrick.mp4, 00-supporting-files/images/slides/yu-gi-oh-yugi-muto.mp4
    compare-decks: gate failed: min slide Jaccard 0.000 < 0.3
    compare-decks: gate failed: media survival 11/15 — missing: 00-supporting-files/images/slides/Im-Troy-Mcclure.mp4, 00-supporting-files/images/slides/20260427231840.png, 00-supporting-files/images/slides/spongebob-patrick.mp4, 00-supporting-files/images/slides/yu-gi-oh-yugi-muto.mp4
    FAIL
    ```

    Slide count gate passes (20/20); two gates fail (slide 14 min-Jaccard 0.000 — 0 source words vs 5 converted; media survival 11/15 — 3 .mp4s + 1 .png missing, engine B does not carry video). Verdict recorded per phase-02's drift policy: FAIL, thresholds untouched, visual/renderer calibration explicitly follow-up (CONTEXT decision 11).
  - **Audit on the engine-B pptx:** exit 0, `NATIVE-ELEMENTS-OK` — 20 slides, 13 with native text (majority), 50 text shapes, 22 pictures, 0 frames, 20 notesSlides parts. Per-slide table recorded in the run (e.g. slide 9: text=5 pic=2).
  - **Convert-back check:** `NATIVE-RT-20-SLIDES` (exactly 20 `class="pp-slide`), `NATIVE-RT-NOTES` (1 `pp-notes` aside — engine B read LAND.E's single presenter note and extract read the notesSlide back), `NATIVE-RT-NOTES-SURFACED` (`pp-notes-toggle` present).
- **Optional real-deck pass:** `REFERENCE_DECK` unset in this environment → skipped per the plan's own rule. `REAL-DECK-ENGINE-B-SKIPPED (REFERENCE_DECK unset — record as pending for /skill:review)` — the expected assertions (27 slides under `--hidden-slides hidden`, ≥26 notesSlides, `NATIVE-ELEMENTS-OK`) remain pending for review's manual gate.
- **Docs — the two-engine export story end to end:** `export/README.md` fully rewritten (engine doctrine, full flag table incl. `--engine`/`--hidden-slides` defaults, direct `native-pptx.mjs` invocation, `MARP_PPTX_DEBUG`, the audit command, both vendor provenance pointers); `export/SKILL.md` (two-engine description, both WORKFLOW invocations + the audit verification step, two-engine DESIGN_NOTES doctrine, 4 new Supporting Files rows); root `README.md` (export section `--engine native` example, `vendor/marp-to-editable-pptx/` layout bullet, engine-B test-gate commands, marp-to-editable-pptx credits bullet with both URLs). No reference to the real deck by path or name anywhere.

## Task commits

1. **scripts/audit-native-elements.mjs — the editable-elements gate + unit test** — `fbd3cf0` feat(04-05): audit-native-elements — the editable-elements gate (SC3), zero-dep pptx reading via extract's zip reader
2. **roundtrip.sh --engine flag + the canonical engine-B proofs** — `666bc4e` feat(04-05): roundtrip.sh --engine native + canonical engine-B proofs (audit + convert-back gates)
3. **Docs — export/README.md engine table, export/SKILL.md workflow, root README** — `ad76926` docs(04-05): two-engine export surface — README/SKILL engine tables, engine B layout + credits + test gates

## Files created/modified

- `scripts/audit-native-elements.mjs` — the SC3 gate: zero-dep .pptx auditor (text shapes / pictures / frames / notesSlides per slide; exit-coded flat-deck detection; `--json` report)
- `scripts/test/audit-native-elements.test.mjs` — 3 tests over real pptx bytes (editable passes, flat fails exit 1, `--json` parses)
- `scripts/roundtrip.sh` — optional `--engine dom|native` + `--hidden-slides <mode>` flags (dom default; default-path invocation and outputs unchanged); native stage-1 adds `--engine native` (and `--hidden-slides` when given) to the same `RT_ARGS`
- `export/README.md` — full two-engine reference (flag table, both engines' direct invocation, audit command, provenance)
- `export/SKILL.md` — description/WORKFLOW/DESIGN_NOTES/Supporting Files extended to the two-engine surface
- `README.md` — export section native example, engine-B layout bullet, engine-B test gates, credits bullet

## Decisions & deviations

Key decisions are in the frontmatter (verdict recorded not tuned; default-path byte-stability proven at the doctrine + invocation level; real-deck skip per plan rule). Deviations:

1. **Task 1, `--json` trailing line (plan self-contradiction):** as written, the script printed `NATIVE-ELEMENTS-OK` even in `--json` mode, breaking the plan's own `JSON.parse(out)` test. Minimum fix: `if (!json)` guard on that one `process.stdout.write`. Plain-text output unchanged; all other content verbatim.
2. **Mirror invocation path (procedural, 04-02/04-04 precedent):** gh-mirror.sh + `.planning/` are main-tree-only; the three progress flips ran from the main tree root with the plan's exact arguments — all landed (issue #103, T1/T2/T3 ✓).

Observation for review (not plan work): the engine-B comparator FAIL is dominated by two concrete gaps — slide 14 (5 words emitted with 0 in the source; the source slide is image/video-only, so engine B's converted side carries text the source doesn't) and media survival (video elements don't survive engine B; 1 png also missing). Both belong to the follow-up calibration bucket of CONTEXT decision 11, alongside slide 5's 0.769.

## Next phase readiness

- Phase 04's master-target work is complete on the branch: 04-01..04-05 all committed in this worktree, ready for the orchestrator's merge-back (never the executor's).
- For `/skill:review`: the real-deck engine-B pass is pending (REFERENCE_DECK unset — expected 27 slides / ≥26 notesSlides / `NATIVE-ELEMENTS-OK` under `--hidden-slides hidden`); the engine-B comparator verdict (FAIL, recorded verbatim above) needs a disposition per the drift policy; the audit's 13/20 native-text majority on LAND.E is the mechanical SC3 evidence.
- Follow-up (out of phase, decision 11): visual/renderer calibration for engine B (slide-14 word inversion, video media survival, slide-5 Jaccard 0.769).
