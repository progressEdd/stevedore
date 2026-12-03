---
status: complete
duration: 40min
key-files:
  created: []
  modified:
    - reference/fidelity.md
requirements-completed:
  - "CONTEXT decision 4 — the one ship-time regression sweep ran in full: engine-A (dom) LAND.E round-trip ROUNDTRIP-OK with the md5 media-survival gate unchanged (15/15), extract run-to-run determinism EXTRACT-DETERMINISTIC, engine-B (native) round-trip run to verdict with NATIVE-ELEMENTS-OK on the audit (verdict recorded below, thresholds untouched), both committed suites green (174 extract + 14 scripts, 0 fail)"
  - "CONTEXT decision 3 — the witness re-baseline is staged: fresh land-e-roundtrip.html + 20 round-trip PNGs + fresh comparator report in the gitignored internal area (rebaseline-staging/), with the verbatim apply manifest for /skill:review below; the tracked land-e-tests witness tree was never touched by this executor"
  - "CONTEXT decision 8 — the 1:1 claim is stated with the font-substitution caveat (verbatim in the conclusion below) and the fidelity tier table carries the new Font substitution note paragraph"
  - "reference/fidelity.md tier-table update — placeholder-geometry-inheritance note on the Fully-rendered row, bentConnector3/census note on the Exotic-geometries row, the vertical-text row rewrite, the new Line-spacing (a:spcPct) row, no footer-class row"
  - "CONTEXT decisions 5/6/9 (surfaced, confirmation pending) — the per-page sign-off checklist skeleton with the 05-05 baseline column, the footer-band expected-drift sign-off item (decision-9 signature + reason, pre-signed at grilling, review confirms), and the 05-03 census item are all surfaced for /skill:review; the real-deck gate itself is REFERENCE-DECK-SKIPPED ($REFERENCE_DECK unset — the plan's own skip rule, 04-02 precedent)"
key-decisions:
  - "The LAND.E round-trip HTML came out byte-stable against the tracked witness — zero drift hunks, not the expected non-empty diff. Verified genuine, not stale-tooling: all five drift classes are conditional on deck features the pptxgenjs LAND.E deck does not carry (per-class proof in the drift-classification section below — ① zero-extent only on the spTree root group transform, ② a:spcPts only, never a:spcPct, ③ buSzPct=100000 with no buFont/buClr, ④ zero groups, ⑤ zero ph markers over shapeless layout/master). The phase's extract changes are real (their committed fixtures fire) but none of their emission preconditions exist in this witness deck, so the re-baseline is a no-op for the HTML and a 1-PNG refresh for the captures"
  - "The engine-B comparator verdict is FAIL and stays FAIL — byte-identical to 04-05's recorded verdict (mean 0.938 / min 0.000 on slide 14, media survival 11/15: engine B does not carry video). Thresholds untouched per phase-04 decision 11; the plan's engine-B requirement (NATIVE-ELEMENTS-OK on the audit) passes with counts identical to 04-05's run (20 slides, 13 with native text, 50 text shapes, 22 pictures, 0 frames, 20 notesSlides). No adapter fix was forced: the walker's input for this sweep is the Marp source HTML, not our extract output, and no extract-markup-related failure occurred"
  - "1/20 witness PNGs differ (02.png) with a byte-stable HTML — the 03-01 flake signature the plan tolerates: the differing region (cols 659–767, rows 353–481) lies inside slide 2's <video> element box, i.e. renderer-level video-frame capture drift between the witness capture date and today's chromium, not code drift; fresh runs are byte-identical across two full round-trip re-runs (HTML and all 20 PNGs), so today's output is deterministic and the diff is vs the old capture only"
  - "The staged COMPARISON.md is a fresh comparator report (gates PASS: 20/20 slides, mean Jaccard 0.988, min 0.769, media survival 15/15) — applying the manifest replaces the phase-02 human-eyeball index currently tracked at tests/exports/COMPARISON.md; that format replacement is the plan's own manifest (the image-diff net and comparator gates are the successor instruments), recorded here so review accepts it knowingly"
deviations:
  - "Real-deck gate skipped per the plan's own rule: $REFERENCE_DECK is unset in this environment (verified at run time) — task 3 steps 1–2 took the documented skip path, REFERENCE-DECK-SKIPPED recorded pending for /skill:review (04-02 precedent). The LAND.E sweep (tasks 1–2), all committed suites, and the fidelity.md docs remain the in-repo proof"
  - "The plan's standing facts said a non-empty HTML diff was 'expected (decision 3)' — the actual outcome is byte-stable HTML (zero hunks). Not a blocker: better than expected, fully explained by the per-class precondition proof above; the re-baseline apply is then a byte-identical cp for the HTML, a 19-of-20 byte-identical cp plus the 02.png refresh for the PNGs, and the format-replacing COMPARISON.md"
  - "gh-mirror.sh invoked from the main repo root, not the worktree: the worktree branch carries neither .agents/ nor .planning/ (04-05/05-03 precedent); all three task flips succeeded ([05-06] T1 ✓ / T2 ✓ / T3 ✓ → issue #122)"
  - "Observation (no action, 05-03 precedent): the worktree carried pre-existing unstaged changes in vendor/dom-to-pptx/ (mode bits on bin/cli-*.js, a workspaces block in package.json from setup-roundtrip.sh's bun install), present before this run began — left untouched and excluded from the task commit"
---

# Plan 05-06 Summary: Ship-time regression sweep, witness re-baseline manifest, and the reference-deck sign-off package

The phase-closing sweep is green: both engines round-tripped LAND.E with the md5 media gate and determinism unchanged (and the round-trip HTML byte-stable — every drift class's precondition provably absent from this witness deck), the witness re-baseline is staged with its apply manifest, the fidelity tier table carries the phase-05 rows, and the reference-deck sign-off package is fully assembled for /skill:review — pending only the deck gate itself, skipped per the plan's own rule ($REFERENCE_DECK unset, 04-02 precedent).

## Accomplishments

- **The regression sweep (decision 4) — all gates green.**
  - Engine-A (dom): `scripts/roundtrip.sh` → **ROUNDTRIP-OK**; comparator gates intact — slide counts 20/20, Jaccard mean 0.988 / min 0.769, **media survival 15/15 (the md5 gate, unchanged)**.
  - Determinism: two consecutive `extract/pptx-to-html.js` conversions of the round-trip pptx are byte-identical → **EXTRACT-DETERMINISTIC**. Additionally re-proven across a full second round-trip run (HTML byte-identical run-to-run).
  - Engine-B (native): round-trip run to verdict — comparator verdict **FAIL, recorded verbatim, thresholds untouched** (identical to 04-05's recorded verdict: mean 0.938 / min 0.000 on slide 14 (0 source words vs 5 converted), media survival 11/15 — engine B does not carry video; phase-04 decision 11 keeps this verdict as-is, the phase gate being editable native elements). Audit on the engine-B pptx: **NATIVE-ELEMENTS-OK** — 20 slides, 13 with native text, 50 text shapes, 22 pictures, 0 frames, 20 notesSlides (identical counts to 04-05's run — engine B is stable across the phase-05 changes). Convert-back: 20 `pp-slide` sections. **No adapter fix was forced** — no extract-markup-related failure occurred on the native path.
  - Committed suites: `node --test extract/test/*.test.mjs` **174/174**, `node --test scripts/test/*.test.mjs` **14/14**, 0 fail.
- **The LAND.E HTML drift classification (decision 3): zero hunks — byte-stable.** `cmp` of the fresh round-trip HTML against the tracked witness succeeds: **LAND-E-HTML-BYTE-STABLE**. Every drift class was checked against the actual deck bytes (unpacked via python3 zipfile — no `unzip` on this machine):
  - **① degenerate-viewBox clamp** — no shape-level zero extents exist: the only `<a:ext cx="0" cy="0"/>` on every slide sits in `p:spTree/p:grpSpPr/a:xfrm` (the root tree group transform, not a shape); the 05-01 clamp fires on shape-level extents only. **Class does not fire.**
  - **② line-height:1.2-family emissions** — the deck's 13 lnSpc-carrying slides all use `<a:spcPts>` (exact points), never `<a:spcPct>`; the 05-04 natural-line emission fires on `spcPct` only. **Class does not fire.**
  - **③ bullet marker span styling** — the deck's bulleted slides (7, 19) carry `buSzPct val="100000"` (= 1, skipped by the `bullet.sizePct !== 1` guard) with no `buFont`/`buClr`; no marker styling is emitted. **Class does not fire.**
  - **④ single-rounding px differences on grouped shapes** — zero `p:grpSp` in the deck. **Class does not fire.**
  - **⑤ placeholder-geometry-inheritance emission** — zero `<p:ph` markers on slides over a shapeless (0-shape) layout and master, exactly as the plan's standing facts predicted for pptxgenjs decks. **Class does not fire.**
  - **Zero unclassified hunks** — there are no hunks at all. The phase's extract changes are real (their committed fixtures prove the emissions), but this witness deck exercises none of their preconditions.
- **The PNG drift classification: 1/20.** Only `02.png` differs from the witness captures. Characterized: the differing pixels (5922 of 921600, 0.64%) lie in a single region — cols 659–767, rows 353–481 — inside slide 2's `<video>` element box (left 211, top 49, 857×643). With a byte-stable HTML and byte-identical fresh output across two full round-trip re-runs, this is renderer-level video-frame capture drift (chromium today vs the witness capture date) — the 03-01 flake signature the plan explicitly tolerates ("a persistent single-PNG diff with a byte-stable HTML is the flake signature"). Not attributable to any code change; no bucket fires (the HTML has zero drift).
- **The witness re-baseline staging + apply manifest (decision 3).** Staged in the gitignored internal area (`00-supporting-files/data/internal-tests/rebaseline-staging/`): the fresh `land-e-roundtrip.html` (byte-identical to the tracked witness), the 20 fresh round-trip PNGs (19 byte-identical + the refreshed `02.png`), and a fresh non-empty `COMPARISON.md` (comparator report, gates PASS, media 15/15). The tracked `land-e-tests` witness tree was never touched; the worktree's `git status` gained nothing from staging. The verbatim apply manifest for `/skill:review` is below.
- **The reference-deck sign-off package (decisions 5/6/8/9).** `$REFERENCE_DECK` is unset in this environment → the deck gate (task 3 steps 1–2) took the plan's documented skip path: **REFERENCE-DECK-SKIPPED, pending for /skill:review** (04-02 precedent). Everything that does not need the deck is done and in-repo: the fidelity tier-table update (committed), the sign-off checklist skeleton with the 05-05 baseline column, the reviewer runbook for the fresh gates/captures/diff-net re-run, and the three decision-6 items surfaced (footer-band expected-drift sign-off with the decision-9 signature and reason; the 05-03 census pending item; the 1:1-with-font-caveat claim).
- **`reference/fidelity.md` tier-table updates, committed** (`04f292f`): the Fully-rendered text row's Notes gains the placeholder-geometry-inheritance sentence (slide → layout → master, exact (type, idx) first with type-only fallback — decision 9); the Exotic-preset-geometries row notes bentConnector3 and the reference deck's census presets as real paths (05-03); the Vertical-text row is rewritten (vert/vert270/eaVert/mongolianVert → writing-mode; WordArt stacked modes approximated upright); a new Approximated row for Line spacing (a:spcPct) against the 1.2 natural-line constant with the substitution floor as the documented residual; NO footer-class row (pure inheritance is exact converter behavior, not an approximation tier — the deck-vs-PDF footer-band drift is a comparison fact recorded here as accepted drift, not a converter limitation); and the closing Font-substitution-note paragraph (no installs, no embedding; the ground-truth PDF is itself a substituted render; image-diff thresholds sit above the measured floor).

## The sweep record (task 1, verbatim gate lines)

```
scripts/roundtrip.sh … /tmp/05-06-rt           → ROUNDTRIP-OK
  media survival: 15/15 (all source media present)   [md5 gate, unchanged]
cmp det1.html det2.html                          → EXTRACT-DETERMINISTIC
scripts/roundtrip.sh … /tmp/05-06-native --engine native
  comparator verdict: FAIL (mean 0.938 / min 0.000, media 11/15) — identical
  to 04-05's recorded verdict; thresholds untouched (phase-04 decision 11)
node scripts/audit-native-elements.mjs …         → NATIVE-ELEMENTS-OK
  (20 slides, 13 with native text, 50 text shapes, 22 pictures, 0 frames,
   20 notesSlides — identical to 04-05's run)
cmp fresh-rt.html witness land-e-roundtrip.html  → LAND-E-HTML-BYTE-STABLE
witness PNG compare                              → 1/20 differ (02.png,
  video-frame region; 03-01 flake signature; fresh runs byte-identical)
verify: SWEEP-OK  (174/174 extract, 14/14 scripts, 0 fail)
```

## The witness re-baseline: apply manifest (task 2, verbatim for /skill:review)

```bash
# /skill:review — witness re-baseline (phase 05, CONTEXT decision 3), run from
# the main checkout root; STAGE points at the staged fresh artifacts:
#   STAGE=00-supporting-files/data/internal-tests/rebaseline-staging
#   DATA=00-supporting-files/data/land-e-tests
cp "$STAGE/land-e-roundtrip.html" "$DATA/tests/land-e-roundtrip.html"
cp "$STAGE"/[0-9][0-9].png "$DATA/tests/exports/roundtrip/"
cp "$STAGE/COMPARISON.md" "$DATA/tests/exports/COMPARISON.md"
git -C . add "$DATA/tests" && git commit -m "rebaseline(05): LAND.E witness set — phase-05 intentional extract drift (documented in 05-06-SUMMARY)"
```

**Per-file drift documentation (what the apply changes and why):**

- `tests/land-e-roundtrip.html` — **byte-identical** to the tracked witness (the cp is a no-op reassurance): the phase's five drift classes all have preconditions this pptxgenjs deck does not carry (proof per class in the classification section above). The two untouched gates were re-proven this run: md5 media survival 15/15, run-to-run determinism (both in-repo-provable via the sweep commands).
- `tests/exports/roundtrip/01..20.png` — 19 of 20 byte-identical; `02.png` refreshes to today's deterministic capture (the one region of renderer-level video-frame drift vs the old capture, inside slide 2's `<video>` box — the 03-01 flake signature class; today's two fresh runs agree byte-for-byte).
- `tests/exports/COMPARISON.md` — **format replacement, intentional per the plan's manifest**: the fresh comparator report (20/20 slides, Jaccard mean 0.988 / min 0.769, images 12→55 informational, media survival 15/15, PASS) replaces the phase-02 human-eyeball image index (which referenced the reference/roundtrip PNG tables and the side-by-side composites). The successor instruments for eyeball aid are the comparator gates and the phase-05 image-diff net (decision 7).

**Side-by-side composites decision (presented for /skill:review — the choice is the reviewer's):** the tracked `tests/exports/side-by-side/` composites (a phase-02 human-eyeball aid, built ad hoc) are now stale-able. Review either (a) regenerates them from the fresh `exports/reference/` + `exports/roundtrip/` capture sets (the phase-02 ad-hoc composite method — no committed builder exists; this executor did not invent one, out of scope), or (b) **retires the set** — the phase-05 image-diff net (decision 7) is the successor instrument for eyeball aid. Both options are viable; retiring matches the COMPARISON.md format replacement above.

## The reference-deck sign-off checklist (task 3 — REFERENCE-DECK-SKIPPED, pending /skill:review)

`$REFERENCE_DECK` unset → the deterministic re-conversion, the carryover + phase-05 gates, the 26 fresh captures, and the diff-net fresh re-run are **pending for /skill:review**, exactly as 04-02 recorded for its Gate B. The reviewer's runbook (run with `$REFERENCE_DECK` set in the environment, from the master worktree root after the phase-05 merge):

```bash
# gates (determinism + carryover 04-02 + phase-05):
node extract/pptx-to-html.js "$REFERENCE_DECK" -o /tmp/05-06-deck.html -q
node extract/pptx-to-html.js "$REFERENCE_DECK" -o /tmp/05-06-deck2.html -q
cmp /tmp/05-06-deck.html /tmp/05-06-deck2.html && echo DECK-DETERMINISTIC
! grep -q 'Click to edit' /tmp/05-06-deck.html && echo NO-PHANTOM-TEXT
! grep -q 'slideLayout+xml;base64' /tmp/05-06-deck.html && echo NO-LAYOUT-AS-IMAGE
test "$(grep -o 'class="pp-slide' /tmp/05-06-deck.html | wc -l)" -eq 27 && echo SLIDES-27
test "$(grep -o '<aside class="pp-notes"' /tmp/05-06-deck.html | wc -l)" -eq 26 && echo NOTES-26
test "$(grep -o 'data-hidden="true"' /tmp/05-06-deck.html | wc -l)" -eq 1 && echo HIDDEN-EMITTED-FLAGGED
grep -q 'data:image/jpeg' /tmp/05-06-deck.html && echo LOGO-PRESENT
test "$(grep -o 'left:0px;top:0px;width:0px;height:0px' /tmp/05-06-deck.html | wc -l)" -eq 0 && echo ORIGIN-PILE-GONE
! grep -qE 'viewBox="0 0 ([0-9]+ 0|0 [0-9]+)"' /tmp/05-06-deck.html && echo NO-DEGENERATE-VIEWBOX
grep -q 'left:48px;top:678px' /tmp/05-06-deck.html && grep -q 'left:158px;top:678px' /tmp/05-06-deck.html && echo MASTER-RECTS-INHERITED
grep -q 'Page ' /tmp/05-06-deck.html && echo PAGENUM-AUTHORED-CONTENT
# fresh captures (exporter hides the notes toggle — 05-01) + the diff-net re-run:
CMP_HOME=../../../../00-supporting-files/data/internal-tests/deck-vs-pdf
nix shell nixpkgs#chromium --command bash -c \
  "STEVEDORE_CHROMIUM_PATH=\$(command -v chromium) node render/export-slides.mjs /tmp/05-06-deck.html -o '$CMP_HOME/html-fresh' --selector '.pp-slide:not([hidden])'"
cd ../image-diff-net
uv run --no-project python slide_diff.py \
  --html-dir "$CMP_HOME/html-fresh" --out "$CMP_HOME/diff-fresh" || \
  python3 slide_diff.py --html-dir "$CMP_HOME/html-fresh" --out "$CMP_HOME/diff-fresh"
cd -
# the 05-03 census (decision-6 item 2, also pending from 05-03-SUMMARY):
node extract/pptx-to-html.js "$REFERENCE_DECK" -o /tmp/05-03-census.html 2>&1 \
  | grep -oE 'geometry preset [A-Za-z0-9]+ approximated' | sort | uniq -c | sort -rn
```

**Per-page sign-off checklist** — statuses `match` (≤ threshold, substitution-floor residual) / `review` (> threshold — name the drift region from the diff image) / `accepted-drift candidate` (known, reasoned). Fresh column pending the run above; baseline column from 05-05's recorded report (`diff/DIFF-REPORT.md`, threshold 9.0%, tolerance 16/255, notes-toggle corner masked — the post-#104 pre-fix state). Per-page notes carry 05-05's recorded drift observations so the reviewer knows what to look for; nothing here identifies the deck (page numbers and scores only):

| page | fresh score % | baseline score % | status | notes |
|---|---|---|---|---|
| 1 | pending | 5.76 | review (pending fresh run) | no-footer-band page; title-scale red only (floor cluster 5.62–6.61) |
| 2 | pending | 5.90 | review (pending fresh run) | no-footer-band page; floor cluster |
| 3 | pending | 8.89 | review (pending fresh run) | near-threshold; text-row-shaped red (substitution class) |
| 4 | pending | 9.94 | review (pending fresh run) | FLAGGED at baseline; footer-band rows present; eyeball the fresh diff image |
| 5 | pending | 9.58 | review (pending fresh run) | FLAGGED at baseline; eyeball fresh diff image |
| 6 | pending | 9.98 | review (pending fresh run) | FLAGGED at baseline; eyeball fresh diff image |
| 7 | pending | 11.77 | review (pending fresh run) | flow-band page: three parallel ~2000 px column blocks (y259–335) — connectors around the band must now paint (05-01/05-03); any residual band misalignment the fixes do not explain → fixture + fix or accepted-drift candidate, never silent |
| 8 | pending | 9.93 | review (pending fresh run) | baseline carried a 2414 px vertical line 483 px tall — candidate for the 05-03 connector/preset class; check whether it cleared |
| 9 | pending | 5.62 | review (pending fresh run) | floor minimum; diffuse glyph-scale red only |
| 10 | pending | 7.41 | review (pending fresh run) | light content page (floor + footer band) |
| 11 | pending | 10.89 | review (pending fresh run) | FLAGGED at baseline; eyeball fresh diff image |
| 12 | pending | 8.35 | review (pending fresh run) | near-threshold; text-row-shaped red (substitution class) |
| 13 | pending | 10.70 | review (pending fresh run) | FLAGGED at baseline; eyeball fresh diff image |
| 14 | pending | 13.22 | review (pending fresh run) | highest baseline flag: dense multi-region drift (3595 px over y459–575 + two more multi-hundred-px blocks) — bullet/line-height text blocks and box-geometry class; check the drop |
| 15 | pending | 6.87 | review (pending fresh run) | light content page |
| 16 | pending | 11.42 | review (pending fresh run) | FLAGGED at baseline; 2100–3600 px multi-hundred-pixel regions — eyeball fresh diff image |
| 17 | pending | 7.18 | review (pending fresh run) | light content page (floor + footer band) |
| 18 | pending | 8.62 | review (pending fresh run) | floor max (text-heavy near-clean); substitution class |
| 19 | pending | 9.53 | review (pending fresh run) | FLAGGED at baseline; eyeball fresh diff image |
| 20 | pending | 8.38 | review (pending fresh run) | near-threshold; text-row-shaped red (substitution class) |
| 21 | pending | 9.88 | review (pending fresh run) | FLAGGED at baseline; multi-hundred-px regions — eyeball fresh diff image |
| 22 | pending | 7.84 | review (pending fresh run) | light content page (floor + footer band) |
| 23 | pending | 6.50 | review (pending fresh run) | no-footer-band page; floor cluster |
| 24 | pending | 9.80 | review (pending fresh run) | FLAGGED at baseline; eyeball fresh diff image |
| 25 | pending | 7.42 | review (pending fresh run) | light content page (floor + footer band) |
| 26 | pending | 6.61 | review (pending fresh run) | no-footer-band page (closing); floor cluster |

Baseline mean 8.77%, 12 flagged (pages 4, 5, 6, 7, 8, 11, 13, 14, 16, 19, 21, 24). Expected post-fix movement: scores drop wherever the fixes landed — the flow-band connector slides (7), the sub-pixel group children, the bullet/line-height text blocks (14), and the footer pages' origin pile ((0,0)-piled footer/page-number text now at the master rects). Two red regions stay **by design** (never tuning targets): the footer band and the page-number corner around the mask (decision 9), and the font-substitution floor itself (decision 8). `html-fresh/` and `diff-fresh/` write next to 05-05's baseline `html/` and `diff/` in the gitignored comparison home — nothing is overwritten; the before/after comparison is the point.

**Decision-6 items surfaced for /skill:review (no silent deferrals):**

1. **Footer-band expected drift (decisions 9+6).** Ours renders "Page N" at the master's sldNum rect (48, 678) and the footer text at the master's ftr rect (158, 678); the ground-truth PDF renders its own footer defaults (footer text ≈48 bottom-left, bare page number bottom-right ≈1193). Review: confirm via the fresh diff images that the footer-band drift matches exactly this signature — ours at the master rects, the PDF at its own defaults — then record it as accepted-drift with the reason **"the deck's authored layout (and PowerPoint's master consultation) is the target, not the PDF renderer's own footer defaults"** (decision 9, pre-signed at grilling; review confirms and records). Nothing to tune and nothing to revert — the implementation is pure inheritance, no constants, no rendering mode.
2. **Census presets (decision 10, pending from 05-03).** The 05-03 real-deck census took its skip path ($REFERENCE_DECK unset then too); the reviewer runs the census command in the runbook above — every preset it lists needs a builder + fixture or an accepted-drift record; none may stay a silent box fallback. Any residual `review`-status page whose drift cannot be closed without font work is an accepted-drift candidate with its reason.
3. **The 1:1 claim wording (decision 8).** The claim is **"1:1 within the documented font-substitution floor"** — no local font installs, no embedding; the PDF is itself a substituted render. This caveat is stated here and in `reference/fidelity.md`'s Font substitution note; pixel-exact text was never the contract.

## Conclusion (the claim, verbatim)

The deliverable is a **1:1 copy of the source deck's render within the documented font-substitution floor** — no local font installs, no embedding; the ground-truth PDF is itself a substituted render, so pixel-exact text was never the contract; image-diff thresholds sit above the measured floor. Every identified drift class is resolved in-repo (geometry inheritance, decoration shapes via master-rect placement, rotated/vertical text, grouped-shape offsets, the minor tier) or surfaced above as an explicit accepted-drift candidate for review sign-off; nothing was silently deferred.

## Task commits

1. **Task 1: the regression sweep — LAND.E round-trip both engines, native audit, determinism, drift classification** — no commit (verification-only; no adapter fix was forced, nothing changed)
2. **Task 2: stage the witness re-baseline + the apply manifest** — no commit (staging into the gitignored internal area; nothing tracked changes)
3. **Task 3: the final $REFERENCE_DECK gate — sign-off package, fidelity docs** — `04f292f` docs(05-06): fidelity tier table — geometry inheritance, line-height, connector presets, font note

## Files created/modified

- `reference/fidelity.md` — tier-table updates: placeholder-geometry-inheritance note on the Fully-rendered text row; Exotic-preset-geometries Notes now name bentConnector3 and the census presets as real paths (05-03); Vertical-text row rewritten (writing-mode mapping + WordArt stacked approximation); new Approximated row for Line spacing (a:spcPct) against the 1.2 natural-line constant; new closing "Font substitution note" section. No footer-class row (pure inheritance is exact converter behavior, not an approximation tier).
- (outside the worktree, gitignored, never committed) `00-supporting-files/data/internal-tests/rebaseline-staging/` — the staged re-baseline: `land-e-roundtrip.html`, `01..20.png`, `COMPARISON.md`.

## Decisions & deviations

Key decisions are in the frontmatter (byte-stable round-trip HTML genuinely explained per drift class; engine-B verdict FAIL stays FAIL per phase-04 decision 11 with NATIVE-ELEMENTS-OK passing; the 02.png video-frame flake signature; the COMPARISON.md format replacement being the plan's own manifest). Deviations, all procedural or the plan's own documented paths: the real-deck gate skip ($REFERENCE_DECK unset — the plan's rule, 04-02 precedent, everything review-ready); the byte-stable-vs-expected-non-empty-diff outcome (better than expected, precondition-proven); gh-mirror flips from the main repo root (worktree lacks .agents/.planning — 04-05/05-03 precedent, all three landed); the pre-existing vendor/dom-to-pptx setup residue left untouched (05-03 precedent). The GitHub mirror ran clean for all three tasks (`[05-06] T1 ✓`, `[05-06] T2 ✓`, `[05-06] T3 ✓` → issue #122).

## Next phase readiness

- The phase's in-repo proof is complete: both engines swept with the md5 media gate and determinism unchanged, all committed suites green (174 + 14, 0 fail), the fidelity docs updated, and the witness re-baseline staged with its verbatim apply manifest.
- For `/skill:review`: (1) apply the witness re-baseline manifest above on `progressEdd` (a byte-identical HTML cp, the 02.png refresh, the COMPARISON.md format replacement) and decide the side-by-side composites (regenerate vs retire — both presented); (2) run the reference-deck runbook with `$REFERENCE_DECK` set — the gates block, the fresh 26-page captures, the diff-net fresh report, and the census — then fill the sign-off checklist's fresh column, confirm the footer-band signature, and record the accepted-drift items; (3) the 05-06 marker is flipped to done; the merge-back and the post-merge skill-subtree sync (progressEdd `.agents/skills/stevedore/`) remain the orchestrator's acts.
- Nothing anywhere in this SUMMARY, the commits, or the docs references the deck by path or name — env-var indirection only ($REFERENCE_DECK); page numbers and scores only in the checklist.
