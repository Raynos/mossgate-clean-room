Independent Claude Code reviewer, tool-free neutral workspace. Session 58c2dab4-3066-4274-a86a-a9e4cc85c213. Provider model claude-opus-5-5. Plan SHA-256 6ead360025bafd0c0af22b4eac37a204df028dc1eb8da55faca26d8b2334cb3b. Supplied the plan, target lock and benchmark provenance.

# Mossgate Hollow Cel Remaster Plan: Independent Audit

## Verdict: approved for implementation, with eight revisions required before loop 1 can count

Production work in build-order stages 1–7 can start now. The plan already keeps any result open while its check is missing, so none of the gaps below can cause a false acceptance. They can stall the process, though. As written, several acceptance mechanisms cannot run at the stated scale, or they define criteria inconsistently. Resolve the eight required revisions in the plan before the first candidate freeze. Otherwise loop 1 cannot be counted under the plan's own rules.

This audit covers the plan only. It does not approve any build, image or release. I did not inspect the repository, so the hash checks below compare the two JSON files with each other, not with the files on disk.

## What holds up

- **Reference identity is consistent.** The lock lists exactly 38 atlas plates plus 2 supplied anchors. Each of the four historical anchors in the provenance file has the same SHA-256 as its locked plate (10-high-beacon, rain-at-the-shrine, wet-spirit, day-noon). The two supplied target digests also match their lock entries. No two locked plates share a digest.
- **The workload arithmetic is correct.** 400 × 12 × 3 × 2 × 2 = 57,600 views. A 5 m lattice over [-250, 250] gives 101² = 10,201 probes. The catalogue has 183 entries (18 + 50 + 34 + 26 + 23 + 1 + 17 + 14).
- **The camera rules no longer conflict.** The 0.25 m / 1° matched-control tolerance and the 3 m / 10° reachability tolerance now apply to two separately defined kinds of evidence.
- **The blind-review design is sound.**
  - Clean-room sessions, independently randomized sides and a committed seed revealed only after verdicts are archived.
  - A separate question on target parity, so two weak renders cannot pass by tying.
  - A limit on judge replacement, calibration with known answers, and splits preserved on record.
- **Loop counting cannot be inflated.** Captures, file counts and test passes earn zero. A loop must close a defect that was registered before the edits. Rejected attempts are logged in an append-only ledger.
- **Coverage is complete in principle.** It includes all 400 cells, the actual cave graph from `under.ts` walked in both directions, special states tracked separately from position, the full media catalogue as a second index, and module-level ownership.

## Required revisions (before loop 1 can count)

**R1. Camera-to-target registry.**
- **Problem:** B1 invalidates any packet with an "ambiguous scene alias." Yet the plan gives no mapping from cameras to target IDs, and three cameras plainly have more than one candidate:
  - `features/day-dawn`: supplied `village-dawn` or atlas `day-dawn`?
  - `golden/06-meadow-awake`: supplied `meadow-awake` or atlas `06-meadow-awake`?
  - The shrine views: which of the two plates applies?
- **Fix:** Add a locked registry. For every catalogue entry and registered pose, list the primary target ID, any secondary target IDs, and the rule when they disagree. For example, the supplied anchor governs composition and the atlas plate governs material.
- **Path problem:** The brief's comparison table still links `look/targets/cel-adventure/…`, not locked IDs.
- **Fix:** Point the table at locked IDs.

**R2. Review unit and packet chunking at scale.**
- **Problem:** "Both judges see … dependency-affected views." Any global change, such as the cel bands in loop 8 or B8, makes all 400 cells affected. That could mean tens of thousands of A/B views per judge, which no single session can hold. The plan does not define:
  - what a judged unit is: a view, a per-cell contact sheet, or a sampled subset;
  - the maximum packet size;
  - how a judge's verdicts are split across several fresh sessions.
- **Fix:** Define all three. Embed calibration items (below-target, identical, disguised duplicate) in every chunk, not only once per packet. Also state how flagged frames that no judge saw are handled. Otherwise, in unreviewed views, "zero silhouette/value losses" can only be confirmed by the automated flags.

**R3. One rubric.**
- **Problem:** The plan has three slightly different criterion lists:

| Source | Criteria |
|---|---|
| Blind-review section | silhouette/composition, value/light, material and form, grounded detail, readability in motion |
| B2 | outline and composition, light and value, form and material, density and ground contact, gameplay readability |
| Unmatched views | hierarchy, colour and value groups, ground contact, density, readable gameplay |

  The unmatched-view list has no form/material criterion and splits density from ground contact.
- **Fix:** Use one canonical set of five criteria. State whether unmatched views get A/B/tie preference votes in addition to pass/open/unobservable.

**R4. One definition of release.**
- **Problem:** The plan uses several different release terms:
  - B2: an angle passes only with target parity from both judges.
  - B7: release requires items "resolved with both votes and no target-breaking defect."
  - Closure: "no open target-breaking defects."
  - Binding definitions: "Target parity is a separate, stricter release decision."

  "Resolved" and "target-breaking" are never defined, and the severity-one list is not explicitly tied to either term.
- **Fix:** State which units need target parity at release (registered plates only? every cell sheet? held-out views?) and which need only a "no loss and no severity-one defect" result. Also define "repeated minor losses" (same view? same criterion? how many loops?) and "major regression," which B7 references but never defines.

**R5. Escalation when parity is impossible.**
- **Problem:** The world layout, building footprints and routes are fixed. The dawn target still requires a large foreground gable and trees framing both sides. If an attainable camera cannot reach that composition within the fixed layout, parity becomes impossible and the loop can run forever.
- **Fix:** Add a decision path. After N failed parity attempts on a structural cause, escalate to the player, who already holds final art direction. Record the ruling, then either relax that target for reachable views or approve a layout exception.

**R6. Acceptance for audio, UI and interaction.**
- **Problem:** Closure requires every shipped content item to be resolved with both votes. But no locked image target exists for sounds, and only `01-title` exists for the interface. Blind A/B votes against a "nearest style reference" do not make sense for footsteps, the map or touch targets.
- **Fix:** Define a separate acceptance method for these categories, such as:
  - functional and usability checklists;
  - measured touch-target sizes, focus order and contrast;
  - audio audition rubrics with in-context recordings.

  State who signs off, and keep these items apart from the visual parity votes.

**R7. Coordinator independence and where commitments are stored.**
- **Problem:** "An independent coordinator" is not named. If the implementing agent launches the coordinator, the seed commitment proves little.
- **Fix:** Name the role, whether a separate person or a separate process with its own credentials. State where commitments and timestamps are published so that implementers cannot rewrite them: an append-only location outside the art branch. Note also that Claude serves as both implementer and judge. The clean-room rules address this overlap, but say so explicitly.

**R8. Reproducibility of the atlas.**
- **Problem:** The lock's `source` paths point at `dist/art/targets/…`, which is build output. The lock records `atlasArchiveSha256` but not where that archive is stored.
- **Fix:** Record where the archive is kept so the 38 plates can be re-derived from it. Also state that "old-build control" for a new lens means baseline `01d4b2e`, not the predecessor build.

## Advisories (not blocking)

- **Freeze runtime budgets before the release candidate.** B6's thresholds are "proposed" and "provisional." Fix them at loop 19 at the latest, so loop 20 is not judged against moving targets.
- **Record the per-loop cost from the pilot in the plan.** The probes, 57,600 renders, catalogue, cave walk and judging repeat for 20 or more loops. A timed pilot will show whether the per-loop survey is affordable or whether intermediate loops need a cheaper capture tier. Any cheaper tier must not weaken the counting rules.
- **Separate gameplay replay from geometry changes.** Input traces replayed on a build with new facades or dressing may diverge physically. Log replay divergence as its own failure class, so it is not mistaken for unreachability.
- **Distinguish gameplay stalls from engine stalls.** "No game-attributable region-entry stall above 100 ms" needs an attribution method, for example separating Safari GC from game work in the trace.

## Summary

The plan now pins its references, controls camera and state, randomizes and isolates judges, and makes loop counting hard to game. These are the parts that failed in earlier drafts. What remains is mostly the absence of operational definitions, not flaws in the design.

**Approved for implementation.** Close R1–R8 in the plan text before the loop 1 candidate freeze. Until then, no loop, defect closure or image acceptance can count.
