# Blind visual reviews

The [target lock](../../targets/approved/targets.lock.json) records the 38 Cel Adventure art files and the two supplied benchmark PNGs. The Cel source files match the released atlas archive byte-for-byte. The [mapping](../cel-mappings.json) associates each atlas plate with its locked target and keeps the old game frame in a separately labelled comparison column. An art pass uses the locked target for that plate.

## Register and run

A coordinator independent of the visual implementation registers a seed before the candidate freeze. Keep the seed private until the reviewer outputs have been sealed. Share the commitment file with the build coordinator at registration.

```sh
node tools/look/gauntlet-blind.mjs precommit /tmp/public-seed.json /tmp/private-seed
node tools/look/gauntlet-blind.mjs draw /tmp/registered-walkable-poses.json /tmp/public-seed.json /tmp/private-seed 12
node tools/look/gauntlet-blind.mjs /tmp/review-manifest.json
```

The walkable pose pool must be registered ahead of the build and each pose needs a stable unique `id`. The seeded draw records its pool fingerprint. Register an explicit reachable desktop pose and portrait counterpart for each plate used as a pass gate.

Use fresh frames of both clean Git archives from the same harness, camera locks and render controls. Keep the HUD hidden for art assessment. Compare the HUD in its own captures. A scored pose must preserve gameplay state, local time, weather, viewport, dynamic scale and quality. Camera tolerances are 0.25 m in position, 1° in orientation and 0.1° in field of view. Free lenses and changed framing can support visual iteration as diagnostic evidence.

The manifest is a JSON object with `seedFile`, `seedCommitment`, optional `heldOutDraw`, and:

- `build.prior.run` and `build.candidate.run` point to the signed-off capture output directories containing the original revision and source-status files and frozen production bundles.
- `calibration` has a descriptive `scene` plus a `target` and a visibly short `baseline`.
- Each object in `scenes` has a `name`, image paths in `target`, `prior` and `candidate`, and the capture JSON file paths in `receipts.prior` and `receipts.candidate`. An optional `lens` records camera differences.

Relative image paths resolve from the manifest. The two comparison attachments fit inside the reference's native pixel dimensions. The tool preserves aspect ratio and uses neutral padding. Inspect full native gameplay images without the smaller reference for material details that downsampling hides.

## Controls and eligibility

The image filenames are numeric. The tool strips metadata and creates independent seeded group and panel orders. It adds three hidden controls per reviewer. The reviewer must identify the visibly short baseline as below the reference, tie the two identical baseline images on every criterion and give the reordered duplicate the same criterion votes and parity ratings. The verifier checks the actual input hashes for each control. A failed control disqualifies that reviewer's entire verdict.

Claude gets direct images, exact Opus 5.5, restricted mode, zero exposed tools and MCP servers, and no saved session. Codex gets direct images, an ephemeral read-only session, disabled shell tools and web search, and ignores user configuration and rules. The models run in separate temp directories. The CLI processes need network access for model providers. The host uses a shared OS account and filesystem. Declare any shared model family if needed and include a reviewer from another family.

Both reviewers must rate the candidate at target parity and give it no losses on silhouette, value, materials, grounding or readability. Either reviewer reporting a target-breaking defect keeps the plate open. Examples include a missing skyline, major clipping or floating geometry, consistently unreadable silhouettes, sky leaks and claim of a reachable pose that cannot be reproduced in normal play. Reachable desktop and portrait both need a pass. A held-out sweep additionally needs at least 90% non-losses and zero silhouette or value losses. Gameplay or motion claims need direct gameplay evidence.

The coordinator hashes both original streams and the CLI logs before writing the key and seed reveal, and records the verifiable startup and provider model identities where the CLI exposes them. Local seals, timestamps and commitments provide an auditable sequence. They have no external timestamp or signature. Self-checks may record a defect or show a fix, but only an eligible blind verdict can close a visual parity gate.

The [ledger](../../ledger.jsonl) preserves rejected and diagnostic attempts. To count an accepted loop, record a pre-registered defect that an eligible blind verdict closes and a surveying comparison with no regressions. A comparison that finds a better picture still counts as diagnostic when it cannot pass those conditions.

## Registry and coordinator record

Resolve each scene through the [camera target registry](../camera-targets.json). Its 183 catalogue IDs and reachable route IDs use explicit primary and secondary references. For unseen survey poses use the registered habitat or special-pose family with the tested state. The primary controls the applicable criteria in the registry's precedence rule. Additional plates fill in visible materials, lighting or subject scale. Unknown variants remain open.

The independent packet coordinator is the reviewer coordinator session assigned separately from the visual implementers. It owns the seed, packet scripts and integrity receipts. New commitments are recorded using a separate Git author identity and appended under `refs/mossgate/review-commitments` with a compare-and-swap update. The commitment object is shared with the project coordinator before the freeze. The local ref is outside the art branch and the disclosed immutable object ID verifies exact bytes. Both roles have access to the same OS account, so this record depends on the independently witnessed object ID. It has no trusted timestamp service or repository-enforced write isolation. Claude is used for both implementation and review in separate roles and contexts. Codex provides a different model family in each packet.

The target is always the first attachment in a group. The next two are labelled A and B, and their side order remains independent for each reviewer. Native comparison mode preserves the native pixel dimensions of both game captures alongside the separately sized reference. It is used for material, lighting and silhouette observations in reachable gameplay views whose compositions cannot reproduce an atlas lens.
