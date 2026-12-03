# Releases: shippEdd

<!-- Appended by /skill:review's archive sweep at the archive cadence
     (archive_cadence in config.json, default 5 shipped phases). Each release
     folds the shipped phases' records out of ROADMAP.md plus the REQUIREMENTS
     versions they superseded. Phase folders under phases/ are never pruned. -->

## Release R1 — 2026-12-03

Pruned at ship of phase 05-layout-fidelity — 5 phases archived (cadence 5; `archive_cadence` in .planning/config.json, default 5).

| Phase | Shipped | Ship commit (progressEdd) | Master landing |
|---|---|---|---|
| 01-pptx-to-html | 2026-11-20 | c3265f2 | 3388fcd — Merge pull request #38 from progressEdd/agent/01-pptx-to-html/stevedore |
| 02-roundtrip-fidelity | 2026-11-24 | d9b0af4 | ea2ed84 — Merge pull request #67 from progressEdd/agent/02-roundtrip-fidelity/stevedore |
| 03-master-capabilities | 2026-11-25 | 5c5580f | 8f6687a — Merge pull request #84 from progressEdd/agent/03-master-capabilities/master |
| 04-conversion-fidelity | 2026-12-02 | ed91c88 | 58f32d3 — Merge pull request #104 from progressEdd/agent/04-conversion-fidelity/master |
| 05-layout-fidelity | 2026-12-03 | 050d139 | f2dc17c — Merge pull request #124 from progressEdd/agent/05-layout-fidelity/master (the image-diff track via PR #123 → image-diff-net @ d126341) |

Journey (phases 01–05): a pptx→html extraction engine of our own (01) · the LAND.E round-trip made visually faithful with per-slide PNG export (02) · the capability-folder restructure with multi-format render (03) · the two-engine export with the extract defect fixes (04) · the layout-geometry fidelity layer — placeholder inheritance, decoration shapes, rotated text, grouped offsets (05). Carried forward as todos: 09 (`p:style` theme-reference fills), 10 (the review-time render residuals — nine gap classes).

<details><summary>Superseded REQUIREMENTS versions (none — v1 is current)</summary>

No earlier `## v<j> requirements` section existed when R1 was archived; `.planning/REQUIREMENTS.md` carries only `## v1 requirements` (an unfilled template — no REQ-IDs were ever mapped; every phase's requirements came from `/skill:define` grilling and live in its CONTEXT.md). Nothing was folded.

</details>
