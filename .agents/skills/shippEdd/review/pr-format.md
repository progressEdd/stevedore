---
name: pr-format
description: "Use when composing the body of a shippEdd phase PR."
metadata:
  credits:
    skill: show-me
    author: Dex Horthy
    organisation: HumanLayer
    url: "https://github.com/humanlayer/skills/blob/main/plugins/show-me/skills/show-me/SKILL.md"
    adapted-by: "Matt Pocock — github.com/mattpocock/skills (skills/engineering/pr); then shippEdd review. The credit chain travels with the adaptation (todo 17)."
---

Review's ship step composes the final body of the phase's single PR (the one merge-back opened at phase end) from these instructions. Merge-back's mechanical takeaway dump — the PR's initial body — is the starting draft.

Use this template for writing the PR body:

```markdown
## Summary

<diagram, diff-sketch, or tree>

## Evidence

- **Before:** <screenshot/output/failing test run>
  **After:** <screenshot/output/passing test run>

## Merge Danger

**Door:** <one-way or two-way>

<optional: description>

**Blast Radius:** <one-word description>

<optional: potential ramifications of merge>
```

## Sections

Skip all preambles and keep prose brief. Use the repo's own domain language.

### Summary

Pick the smallest view that makes the key point clear. For a shippEdd phase this is usually what the phase touched — a shallow tree or short list of the touched files with one line each; the reader should grasp the shape of the change in ten seconds.

- Show logic or an algorithm as pseudocode:

```text
on(ship)
  if verdict not green and gaps unaccepted
    return fix plans
  commit state dir (iff tracked)
  graduate promoted todos
  tick roadmap, update STATE.md
  compose the PR body
```

- Show runtime control flow as a call tree:

```text
skill:review
  dispatch verifier (fresh context)
    trace REQ-IDs to evidence
    run every plan task's verify command
    write VERIFICATION.md
  gaps → NN-FX1-PLAN.md → skill:implement → re-review
  ship
    compose the PR body
```

- Show UI structure as a component tree, including state and module boundaries that matter:

```text
<PhasePage> (apps/web/src/routes/phase.tsx)
  useVerification()
  <GapTable>
    <FixPlanLink> (packages/ui)
```

- Show file responsibility or a broad refactor as a shallow file tree:

```text
phases/06-verify-loop/
├── 06-CONTEXT.md      # settled decisions
├── 06-01-PLAN.md      # tasks + verify commands
├── 06-01-SUMMARY.md   # what shipped, per task
├── 06-FX1-PLAN.md     # gap fix, wave N+1
└── VERIFICATION.md    # the verifier's record
```

- Show component interaction, control flow, or data flow with Mermaid:

```mermaid
sequenceDiagram
    participant Review
    participant Verifier
    participant PR
    Review->>Verifier: dispatch (fresh context)
    Verifier->>Verifier: run every verify command
    Verifier-->>Review: VERIFICATION.md verdict
    Review->>PR: rewrite body (Summary / Evidence / Merge Danger)
    PR-->>User: merge is the final gate
```

- Use `diff` when the point is what changes and the surrounding shape already exists. Match the diff shape to the topic — a wiring change wants the call tree, a data change wants the diff.

For a component change:

```diff
 <PhasePage>
   useVerification()
   <GapTable>
+    <AcceptGapButton />
   <PhaseTimeline>
+    <FixPlanCard />
```

For a file-layout change:

```diff
 phases/06-verify-loop/
 ├── 06-CONTEXT.md
 ├── 06-01-PLAN.md
+├── 06-FX1-PLAN.md     # new: gap fix plan
 └── VERIFICATION.md
```

For a call-tree or call-stack change:

```diff
 skill:review
   dispatch verifier
-    report gaps in session
+    write VERIFICATION.md
+    gaps → fix plans
   ship
```

For a state or control-flow change:

```diff
 on(ship)
-  commit everything in the tree
+  if verdict not green and gaps unaccepted
+    return fix plans
+  commit state dir (iff tracked)
   graduate todos
```

- Show the whole block when most of it is new, when omitted context would hide ownership or order, or when the user needs a copyable target shape:

```text
NN-YY-SUMMARY-<slug>.md
  frontmatter: status: complete
  REQ: <the requirement line it satisfies>
  change: what was done and why, one paragraph
  evidence: the verify command and its output
  commits: the task-commit hash
```

#### Guidance

Place each visual next to the short text it supports. Keep only the calls, files, props, states, and boundaries needed to answer the user's current question or the options to resolve the current discussion point.

You may use one of these, you may use several, it is unlikely you will use all of them. Use your judgement and don't overwhelm the user.

### Evidence

Concrete evidence that the change works. Show a before and after.

Screenshots are S-tier - when the environment is set up for it and the change is visual.

Execution-based evidence is A-tier. Test results, console output. Show the exact test that now fails and passes, using pseudocode. shippEdd's default pair: the verify command that failed or did not exist before the phase, green after — VERIFICATION.md's verdict and counts are the record.

Each pair carries one line naming what to look at.

### Merge Danger

Describe whether it's a one-way or two-way door. You can walk back through two-way doors, but not one-way doors. A PR that is cheap to roll back is lower risk. Changes that involve destructive actions or hard-to-reverse decisions are one-way doors — for shippEdd phases: state a plain revert won't undo (todos moved to `todos/done/`, roadmap ticks, closed mirror issues, accepted gaps).

The blast radius is the potential impact or scope of the changes introduced by this PR. Consider all possibilities. One word for the radius (e.g. `dispatch`, `bootstrap`, `docs`), plus optional one-line ramifications for adjacent surfaces — downstream phases that assumed the old shape, skills that call the changed script, breakages for consumers.

## Composition (review's ship step)

- Build from the phase's products: the SUMMARYs (what changed — the Summary view), VERIFICATION.md (the verdict and its counts — the Evidence pairing), and the takeaways body merge-back left as the starting draft.
- PRESERVE the `Closes #N` lines the current PR body carries — the GitHub mirror's plan issues close when the user merges. Never add new ones.
- Review edits that PR — never creates a second one, never merges it. The user's merge is the final review gate; this body is the last thing they read before pressing it.
