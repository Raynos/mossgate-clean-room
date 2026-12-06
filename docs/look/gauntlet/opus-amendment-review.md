Neutral directory, no tools, no MCP. Session 0bf77e59-498a-4eae-aef5-ec54f3a37f39, model claude-opus-5-5, submitted plan SHA-256 487deb0159c25009c8169c739c94857792fb73a990746625992e7ba3d2668e23.

# Verdict: **REVISE**

The plan covers the brief. It addresses the whole 500 × 500 surface, the horizon, the underground, all content, corners and angles, a floor of 20 loops, and independent blind review by both Claude and Codex. Its anti-gaming rules are mostly strong. However, several of its rules contradict each other or are undefined at the point of execution. An implementer would have to guess whether a loop counts, how a portrait view is compared with a landscape target, and how matched controls survive geometry changes. The fixes below are small text edits, not a redesign.

This review covers only the supplied document. I did not read the repository, the target images or the earlier audit file, so claims about `under.ts`, file paths and catalogue counts are taken at face value.

## Blocking contradictions and gaps

1. **"Full survey" means two different things.** The loop section says each loop includes "the whole content and spatial survey," and the survey section says "every square gets an overhead diagnostic and a wraparound survey." B4 says human or model inspection covers all 400 squares only in passes 1, 10 and 20, plus squares touched by changed generators. B7 requires "all full-survey receipts" before a loop counts. An implementer cannot tell whether loop 7 needs a full playthrough to the ending, a full roster audit and 400-square inspection, or only the automated sweep plus dependency-scoped review. The first reading makes 20 loops impractical. The second contradicts the loop section's wording.

2. **The 90% non-loss rule conflicts with the zero-regression rules.** B7 allows up to 10% held-out losses for progression. The same section and the loop section also say "no outstanding spatial regression" and "a regression anywhere reopens that area." If a held-out loss counts as a regression, the effective threshold is 100%. If it does not, the plan needs to say what a loss that is not a regression is.

3. **"Closing a defect" has no stated criterion.** B2 defines an angle pass as target parity from both judges, with no criterion worse. B7 says a loop counts when it closes at least one registered defect "by blind comparison." It does not say whether closure means:
   - parity with the target, which early loops may never reach, so no loop counts; or
   - a both-judge improvement over the predecessor plus absence of the defect.

4. **Replayed input traces cannot satisfy the 0.25 m tolerance once geometry changes.** B3 requires reachable views from the real controller and traces locked before the art build. It also voids controls that differ by more than 0.25 m, 1° or one tick. Steps 3 and 4 deliberately change ramps, cliff toes, banks and colliders. The same trace will land in different places in the two builds, so most matched controls will be invalid.

5. **Portrait views cannot be "identically sized" to landscape targets.** B5 downsamples both sides to the reference's native composition size. A 402 × 874 reachable portrait view cannot share framing with a landscape target plate, yet release requires both reachable layouts to pass.

6. **Parity has no definition where no matched target exists.** Most of the 400 cells, the cave graph and much of the roster have no matched plate. The plan says to "name the nearest style reference," but "target parity" against a different scene is a vague question for a judge. The release gate depends on that verdict for every tracked cell.

7. **The hash lock is promised but not supplied.** The brief section says the plates are "hash-locked … specified below," but the document lists no plate IDs or SHA-256 values. B1 also requires the four earlier anchors to "resolve to their original bytes," but names no record of those bytes. Without a manifest, B1's check that invalidates packets cannot run.

8. **Retry rules let reviewers be re-rolled until they agree.** "Reject inconsistent answers and use fresh sessions," together with "rerender the disputed feature and give fresh reviewers a new packet," allows repeated sampling until two judges agree. Nothing records or limits the discarded verdicts on test items.

## Lesser ambiguities

- **Fixed layout versus real setbacks.** B8 and the fixed-layout constraint say building placement is frozen. B8 and the table also ask for "real setbacks," a route around the pond and a large foreground gable. The plan should say which elements are frozen: footprints and positions, versus façade depth, eaves and paths.
- **Rendered probe density.** It is unclear whether the 12 yaws × 3 pitches × 2 layouts × 2 heights run at every 5 m lattice point or at per-cell anchors. The first is about 10k points and roughly 1.5M frames per sweep. The second is about 58k frames.
- **Who coordinates.** "Independent coordinator" is not defined. It matters because the implementer is likely an agent.
- **Baseline versus checkout.** The plan names both baseline `01d4b2e` and "this checkout" as the source of truth. It should state that the checkout must equal or descend from `01d4b2e`.

## Smallest corrections

1. **Define survey tiers.** Per loop, require the automated full sweep of every cell and the cave graph, plus targeted review of the loop focus and dependency-affected cells. Keep human or model review of all 400 cells, all content and the full playthrough to the ending at passes 1, 10, 20 and the release candidate. Make B7's "full-survey receipts" refer to this per-loop tier.
2. **Define losses and regressions.** A held-out loss on silhouette or value, or any new severity-one defect, is a regression and blocks counting. Other losses, up to 10%, must be registered as open defects and must not repeat in the next loop.
3. **Define defect closure.** A defect closes when both judges vote that the successor improves on it, the defect is no longer observable, and no criterion worsens. Target parity is required only for the release gate and the named camera families.
4. **Separate reachability from matching.** The input trace proves that the new build can reach the view, within 3 m and 10°. Matched A/B art pairs then use an injected camera transform, state and tick, recorded identically in both builds.
5. **Compare portrait views without forcing a shared frame.** Judge portrait views against the target as nearest-style panels at their native aspect, with no crop to the target's framing. Only like-aspect panels are compared A against B.
6. **Write a parity rubric for unmatched views.** For each criterion, score conformance to named plate swatches and to the B8 rules. Scores are graded pass, open or unobservable.
7. **Attach the manifest.** Include the 38-plate ID and SHA-256 table, plus the two pinned PNGs and controls, before the first packet. If no historical anchor digests exist, re-pin the anchors from `ada5eae`.
8. **Constrain re-runs.**
   - Discard a session only when it fails calibration items, never because of how it voted on test items.
   - Log every discarded session.
   - Count a split as a split. Any rerender is a new item with a new held-out angle.
   - Cap reviewer retries per packet.
9. **Pin the remaining definitions.** State what layout elements are frozen, and give the anchor count per cell. Define the coordinator as a process outside the implementer's control whose digest commitment is timestamped before the freeze.

With these edits, the plan would be an executable specification that I would approve for implementation.
