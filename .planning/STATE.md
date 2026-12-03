---
next_action: /skill:review
progress: executed
---

# State

**Phase:** 05 layout-fidelity
**Status:** executed — 6 plans run sequentially (05-01…05-06), landed via PR #123 (image-diff-net) + PR #124 (master); awaiting review. The $REFERENCE_DECK manual gate took its documented skip path — the sign-off package, witness re-baseline manifest, and the 05-03 preset-census follow-up all live in 05-06-SUMMARY.md for review to run.
**Next:** `/skill:review` runs the reference-deck gate and ships.

<!--
STATE.md is the router surface. The frontmatter (next_action, progress) is the
only machine-read surface in the whole state dir; the body is the human one-glance
summary. Keep it under ~30 lines. /skill:wayfind reads it; skills update it as phases advance.
-->
