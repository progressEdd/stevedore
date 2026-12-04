---
status: complete
duration: 12min
key-files:
  created: []
  modified:
    - reference/fidelity.md
requirements-completed:
  - "Task 1 — the full committed regression sweep (CONTEXT decision 2's committed side): extract 193/193, scripts 14/14, render suite under nix 27/27 — 0 fail, ZERO skipped paint gates; engine-A LAND.E round-trip ROUNDTRIP-OK with comparator gates PASS and media survival 15/15 (md5 gate); EXTRACT-DETERMINISTIC; every witness drift hunk classified against a phase-06 emission class (no unexplained hunks); the re-baseline staged in the gitignored area; engine-B verdict recorded verbatim with thresholds untouched"
  - "Task 2 — the documented skip path: $REFERENCE_DECK unset in this run's environment (verified at run time), REFERENCE-DECK-SKIPPED recorded, the manual gate PENDING for /skill:review (04-02/05-06 precedent); task 1, which needs no deck, fully green"
  - "Task 3 — the fidelity tier-table update (one docs commit, e0c3f94) + this assembled sign-off package; the footer a:ext unpack PENDING with the deck (NOT guessed — the 06-04 rule); the 140 px tail recorded as accepted drift per the pre-signed decision-5 frame, confirmation pending review"
key-decisions:
  - "The skip-count law was honored by intent where the plan's literal grep cannot be: `grep -icE 'skipped|skip '` prints 1, not 0, on ANY green Node v24 run — the sole match is the runner's own trailing summary line `ℹ skipped 0`. The guarded constraint (a skipped paint gate is a red gate) is demonstrably satisfied: runner summary `ℹ skipped 0`, zero `﹣` skip-marker lines, 27/27 ✔, 0 fail; the equivalent strict check (`grep -cE '^﹣|^ℹ skipped [1-9]'`) prints 0. Recorded as deviation 1."
  - "The engine-B comparator verdict is FAIL and stays FAIL — byte-identical to phase-04's and 05-06's recorded verdict (mean 0.938 / min 0.000 on slide 14 — 0 source words vs 5 converted; media survival 11/15 — engine B does not carry video). Thresholds untouched per phase-04 decision 11; no adapter fix forced; no extract-markup-related failure — both failures are the engine-B adapter's stable recorded behavior, and the walker's input is the Marp source, not our extract output."
  - "The phase-06 extract changes did NOT move either engine's comparator word-jaccard numbers (engine-A mean 0.988 / min 0.769 — identical to phase 05's record; engine-B 0.938 — the anchor). The drift lives at the emission-byte/pixel level: 258 HTML hunks + 10/20 witness PNGs, all classified below as the 06-03 text-emission classes. The plan's 'move both engines' numbers' expectation is thereby refined, not contradicted — the numbers it anticipated moving are paint metrics, not the word-jaccard gate."
  - "The staged re-baseline supersedes 05-06's staged candidate in the gitignored staging area (the staging pattern holds the CURRENT candidate for review to apply); 05-06's staged COMPARISON.md was left in place untouched; the tracked land-e-tests witness tree was never touched by this executor."
  - "Todo 09 closes on committed evidence this run (render/test/paint-style.test.mjs green: the p:style-only probe paints its themed fill); todo 10's closure needs the review-time deck gate — its per-class region table is PENDING below, not fabricated."
deviations:
  - "Task 1's skip-count grep as literally written is structurally unsatisfiable on Node v24: `grep -icE 'skipped|skip '` on the teed render-suite log counts the runner's own summary line `ℹ skipped 0` (log line 35), so it prints 1 on every green non-empty run. Minimum deviation taken: the constraint was verified by its stated intent (zero skipped paint gates) — runner summary `ℹ skipped 0`, zero `﹣` markers, 27/27 ✔, 0 fail — and the literal SWEEP-CLEAN echo is recorded as unattainable-by-construction, not as a failure of the sweep. No log was edited to force it."
  - "$REFERENCE_DECK was unset in this run's environment (verified at run time, twice): tasks 2 and 3's deck-dependent steps took the plan's own documented skip path — REFERENCE-DECK-SKIPPED / FOOTER-VERIFICATION-SKIPPED, PENDING for /skill:review (04-02/05-06 precedent). No `p06/` directory was created (clean skip, nothing half-built); no authored deck value was guessed anywhere in this record (the 06-04 rule)."
  - "gh-mirror.sh invoked from the main repo root, not the worktree: the worktree branch carries neither .agents/ nor .planning/ (04-05/05-03/05-06 precedent); all three task flips succeeded ([06-06] T1 ✓ / T2 ✓ / T3 ✓ → issue #137)."
  - "Observation (not this run's deviation): the worktree carried pre-existing uncommitted noise in vendor/dom-to-pptx (three +x mode-bit changes and a `workspaces` field in package.json) that predates this executor — left untouched and never committed; this plan's only tracked change is reference/fidelity.md."
---

# Plan 06-06 Summary: The ship gate — the `$REFERENCE_DECK` manual gate with region-level per-class outcomes, the footer-extent verification, and the regression sweep

Task 1's committed regression sweep ran in full and green (suites, paint gates with ZERO skips, both LAND.E round-trips, drift classified, re-baseline staged); the real-deck manual gate and the footer unpack took the plan's own documented skip path ($REFERENCE_DECK unset) and are recorded PENDING for `/skill:review`; the fidelity tier table carries the phase-06 reclassifications in one docs commit.

## Accomplishments

- **Committed suites, zero fail, zero skipped gates:** `node --test extract/test/*.test.mjs` **193/193**; `node --test scripts/test/*.test.mjs` **14/14**; the full render suite under `nix shell nixpkgs#chromium` **27/27** — runner summaries all read `fail 0` / `skipped 0`, no `﹣` skip-marker lines anywhere in the log (`/tmp/06-06-render-suite.log`).
- **Engine-A (dom) LAND.E round-trip:** `scripts/roundtrip.sh …reference/slides.html /tmp/06-06-rt` → **ROUNDTRIP-OK**; comparator gates **PASS** — 20/20 slides, Jaccard mean **0.988** / min **0.769** (slide 5: 13/10 words, the known bullet-text class), images 12→55, **media survival 15/15 (the md5 gate, unchanged)**.
- **Extract determinism:** two consecutive conversions of the round-trip pptx are byte-identical → **EXTRACT-DETERMINISTIC** (both also byte-identical to the round-trip-staged HTML).
- **Witness drift classified — every hunk and every PNG maps to a phase-06 emission class, none unexplained:**
  - HTML: 258 diff hunks (1,548 lines) against the tracked pre-phase-06 witness. Token-level census: the only NEW CSS properties in added lines are `height` (`height:100%`), `overflow` (`overflow:hidden`), `position`+`top` (`position:relative;top:-Npx`) — plus `font-size` moved onto `<p>`/`<li>` (the strut) and the scoped ul/ol reset rule with its comment. Zero `viewBox`/`stroke-dasharray`/gradient/`<svg>`/path tokens and zero new color values in the diff — custGeom/gradient/badge/p:style classes do not fire (pptxgenjs decks carry none, exactly as the plan expected).
  - PNGs: **10/20 differ** — 02 (0.01%, x658-675 y361-388, a small centered-box nudge), 05 (0.06%, the title row), 07 (6.74% — vertical re-pack: witness dark-ink rows y229-602 → fresh y220-582; the ul 1em block-margin removal plus the centered-paragraph half-leading nudge), 08 (4.99%), 09 (7.21%), 10 (3.72%), 11 (2.48%) — the text-heavy slides re-laid-out by the strut/anchoring emission, 15 (0.85%, the footer text band), 17 (0.08%), and 19 (1.99% — the ul reset's signature measured directly: first-ink column moves witness x177 → fresh x139, **−38 px**, markers now hang at the authored box edge). The 10 unchanged PNGs are the image/blank or placement-invariant slides (01, 03, 04, 06, 12, 13, 14, 16, 18, 20).
- **Re-baseline staged** (gitignored `00-supporting-files/data/internal-tests/rebaseline-staging/`): fresh `land-e-roundtrip.html` + `01..20.png` (21 files), superseding 05-06's staged candidate per the staging pattern; 05-06's `COMPARISON.md` left in place; the tracked witness tree untouched. Apply manifest verbatim below.
- **Engine-B (native) verdict, recorded verbatim, thresholds untouched:** comparator **FAIL** — `compare-decks: gate failed: min slide Jaccard 0.000 < 0.3` (slide 14: 0 source words vs 5 converted) and `media survival 11/15 — missing: 00-supporting-files/images/slides/Im-Troy-Mcclure.mp4, 00-supporting-files/images/slides/20260427231840.png, 00-supporting-files/images/slides/spongebob-patrick.mp4, 00-supporting-files/images/slides/yu-gi-oh-yugi-muto.mp4`; mean **0.938** — byte-identical to phase-04's/05-06's recorded verdict (engine B does not carry video). Phase-04 decision 11 keeps it as-is; **no extract-markup-related failure** — both failures are the engine-B adapter's stable, previously-recorded behavior.
- **Fidelity tier table updated** (one docs commit): custGeom path space (declared `a:path` w/h normalizes; empty stays raw), prstDash (ratios × stroke width), round-corner avLst, `p:style` through the fmtScheme (Fully-rendered, no silent gap), gradient-on-degenerate-extent (userSpaceOnUse), the NATURAL_LINE/CONTENT_AREA text-placement rows, and the footer-tail accepted-drift note.
- **The `$REFERENCE_DECK` manual gate: PENDING for `/skill:review`** — the env var is unset on this machine (the 06-02/06-04/06-05 record, re-verified here); the 11 carryover gates, the 26 fresh captures, the fresh image-diff re-run, and the per-class region table are recorded PENDING below, never fabricated.

## Task commits

1. **The committed regression sweep** — no commit by design (verify-only: no in-tree files; the record is this SUMMARY; the re-baseline staging is gitignored, outside the tree)
2. **The `$REFERENCE_DECK` manual gate** — no commit by design (the documented skip path; nothing created — no `p06/` exists)
3. **Footer-rule extent verification + fidelity tier-table update** — `e0c3f94` docs(06-06): fidelity tier table — phase-06 reclassifications + the accepted-residual records

## Files created/modified

- `reference/fidelity.md` — the phase-06 tier-table reclassifications (three new Fully-rendered rows: custGeom path space, prstDash, `p:style` fmtScheme resolution; the Fills row's userSpaceOnUse note; the preset-geometry row's avLst note; the NATURAL_LINE/CONTENT_AREA line-spacing and text-placement rows) + the new Footer band note (the 140 px tail as accepted drift, confirmation pending review)

## Decisions & deviations

Deviations are listed in the frontmatter and above; the material ones:

1. **The literal skip-count grep is unattainable by construction on Node v24** (it counts the runner's own `ℹ skipped 0` summary line). The constraint it guards — a skipped paint gate is a red gate — is demonstrably satisfied; recorded with the strict equivalent check (`grep -cE '^﹣|^ℹ skipped [1-9]'` → 0). Never a mask: the log was not edited.
2. **$REFERENCE_DECK unset** — tasks 2/3's deck steps took the plan's own skip path, PENDING for `/skill:review` (04-02/05-06 precedent). Nothing deck-authored was guessed.
3. Mirror calls from the main repo root (worktree carries no `.agents/`/`.planning/` — the standing precedent); all three flips landed on issue #137.
4. Pre-existing uncommitted `vendor/dom-to-pptx` noise (mode bits + a `workspaces` field) predates this executor — untouched, never committed; this plan's only tracked change is `reference/fidelity.md` (no other tracked file changed).

## Next phase readiness — the `/skill:review` sign-off package

**The sweep record (task 1):**

```
node --test extract/test/*.test.mjs              → 193 pass / 0 fail / 0 skipped
node --test scripts/test/*.test.mjs              →  14 pass / 0 fail / 0 skipped
nix shell nixpkgs#chromium … node --test render/test/*.test.mjs
                                                 →  27 pass / 0 fail / 0 skipped
   skip-count law: runner summary `ℹ skipped 0` (log line 35), zero `﹣` markers,
   strict check `grep -cE '^﹣|^ℹ skipped [1-9]'` = 0 — the literal plan grep
   counts the runner's own zero-skip line (Node v24 format; deviation 1)
scripts/roundtrip.sh … /tmp/06-06-rt             → ROUNDTRIP-OK; comparator PASS
   20/20 slides, Jaccard mean 0.988 / min 0.769, media survival 15/15 (md5 gate)
cmp det1.html det2.html                          → EXTRACT-DETERMINISTIC
witness drift: 258 hunks + 10/20 PNGs, all → 06-03 text-emission classes
   (height:100%, p/li font-size strut, half-leading nudge + tight-box clamp,
   ul/ol reset; slide 19 first-ink −38px = the reset's signature;
   slide 7 rows re-packed y229-602 → y220-582); zero unexplained hunks
scripts/roundtrip.sh … /tmp/06-06-native --engine native
   comparator verdict: FAIL (mean 0.938 / min 0.000 slide 14 — 0/5 words;
   media 11/15, engine B does not carry video) — byte-identical to the
   04-05/05-06 recorded verdict; thresholds untouched (phase-04 decision 11);
   no extract-markup-related failure
```

**The staged re-baseline apply manifest (executed by review, not here — the 05-06 pattern; the tracked witness tree was never touched by this executor):**

```bash
# from the repo root
DATA=00-supporting-files/data/land-e-tests
STAGE=00-supporting-files/data/internal-tests/rebaseline-staging
cp "$STAGE/land-e-roundtrip.html" "$DATA/tests/land-e-roundtrip.html"
cp "$STAGE"/[0-9][0-9].png "$DATA/tests/exports/roundtrip/"
```

**The per-class region outcomes (task 2) — PENDING, on a machine with `$REFERENCE_DECK`:**

| Class | Region / gate | Outcome |
|---|---|---|
| SC1 gradient rules | title rule band (box left:50 top:99 w:1230, stroke 3) ink ≥ 0.3 | **PENDING** (committed interim evidence: `paint-shape.test.mjs` bright-stop gradient gates green) |
| SC1 gradient rules | page-8 vertical line x764-768 y121-604 ink ≥ 0.4 | **PENDING** (same committed class gates green) |
| Footer rule | shared span y715-721 ink ≥ 0.4; the 140 px tail pair (ours paints / PDF ~0) | **PENDING** (the tail pair feeds the drift record below) |
| SC3 logo | region x1140-1235 y645-705 ink ≥ 0.01 | **PENDING** (committed interim: `paint-geometry.test.mjs` logo-wedge gate green) |
| SC4 badge | stadium x954-1241 y16-88 ink ≥ 0.5 | **PENDING** (committed interim: badge-stadium gate green) |
| SC4 bracket | x≈751-770 ink ≥ 0.03 | **PENDING** (committed interim: bracket 18px-stub gates green) |
| SC6 title rows | ours vs PDF glyph rows, delta ±5 | **PENDING** (committed interim: `paint-text.test.mjs` anchored-rows gate green) |
| SC5 page-14 | title/body boxes disjoint (`PAGE14-DISJOINT`) | **PENDING** (committed interim: tight-box disjoint gate green) |
| SC5 page-13 markers | marker band at the box edge ink ≥ 0.005 | **PENDING** (committed interim: marker-at-edge gate green; the LAND.E slide-19 −38px measurement above is the same class measured in-situ) |
| Page-21 Friday bars | diff image clears vs p05 | **PENDING** (rule-class machine checks above are the class's gates) |

The fresh mean score (ADVISORY — decision 2), the flagged-page set (must be ⊆ phase-05's {4,5,6,7,8,11,13,14,16,19,21,24} — no newly flagged pages), and the 26 fresh captures under `p06/html/` are all part of the same PENDING gate. Every `review`-status page whose drift cannot be attributed to a fixed class or an accepted residual is to be surfaced as a named region by review — never silently passed.

**The footer-extent verification (task 3) — PENDING, NOT guessed:** the unpack (`python3` + zipfile over the deck's `slideLayout*.xml`, the 'Straight Connector 13' cxnSp's `a:xfrm`) could not run ($REFERENCE_DECK unset). The expected value `cx="12192000"` (= 1280 × 9525 exactly) is the PLAN's expectation, recorded as such — not an observation. If review's unpack confirms it, the emitted `width:1280` IS the authored extent and the 140 px tail (the PDF paints 1140) is **accepted drift** with the sign-off reason: *the deck's authored layout is the target, not the PDF renderer's own footer paint* (the pre-signed decision 5, decision-9 footer-band frame). If the authored cx differs, that contradicts the research's code-path proof (geomOf reads `a:ext` verbatim — no fallback can produce 1280 from anything else) and must be surfaced as a BLOCKER — never a tuned constant (the CONTEXT scaling guard).

**The accepted-residual list:** the font-substitution floor (~8.8% mean, decision 8 — image-diff thresholds sit above it); the footer band + page-number corner (decision 9); the footer rule's 140 px tail (pre-signed decision 5, confirmation pending as above). All recorded in `reference/fidelity.md` (the Font substitution note and the new Footer band note).

**Todo closure statement:** todo 09 closes on this run's committed evidence — the fmtScheme/p:style resolution ships with its fixture suite and its paint gate (`paint-style.test.mjs`: the p:style-only probe paints its themed fill; idx=0 control paints nothing) green in the sweep. Todo 10 closes only on the completed region-outcome table above — which is PENDING the review-time deck gate; the actual todo-file moves are the orchestrator's acts, per the plan.

**What review must run to close the gate (the 04-02/05-06 pattern):** tasks 2 and 3's deck steps on a machine with `$REFERENCE_DECK` set — the 11 carryover gates (DECK-DETERMINISTIC, NO-PHANTOM-TEXT, NO-LAYOUT-AS-IMAGE, SLIDES-27, NOTES-26, HIDDEN-EMITTED-FLAGGED, ORIGIN-PILE-GONE, NO-DEGENERATE-VIEWBOX, MASTER-RECTS-INHERITED, PAGENUM-AUTHORED-CONTENT — LOGO-PRESENT deliberately absent: the logo outcome is the paint check), the 26 captures + image-diff fresh re-run, the per-class region table, the footer unpack, then the re-baseline apply manifest above.
