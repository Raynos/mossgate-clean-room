# Whole-zone paired review

The catalogue gauntlet and the spatial survey have separate denominators. The catalogue records the specified stills, motion samples and reachable controls. The spatial survey records direction and pitch coverage across the map and underground. Survey lenses can represent inaccessible, submerged or overhead positions. Their reviews report visual defects and preference on explicitly matched diagnostic views. Reachable camera and progression acceptance come from their own checks.

Prepare an input JSON with the two completed clean catalogue builds and the matching spatial capture directories.

```json
{
  "game": {"prior": "/tmp/prior-game", "candidate": "/tmp/candidate-game"},
  "surveys": {
    "dense-desktop": {"prior": "/tmp/prior-dense-d", "candidate": "/tmp/candidate-dense-d"},
    "dense-portrait": {"prior": "/tmp/prior-dense-p", "candidate": "/tmp/candidate-dense-p"},
    "overview": {"prior": "/tmp/prior-overview", "candidate": "/tmp/candidate-overview"}
  }
}
```

```sh
node tools/look/zone-report.mjs compare /tmp/zone-inputs.json /tmp/zone-comparison
node tools/look/zone-retake.mjs /tmp/zone-comparison /tmp/native-cases \
  dense-desktop/cell-10-10@12 dense-portrait/cell-13-10@48 overview/room-sunken_mill@0
node tools/look/zone-packet.mjs /tmp/zone-comparison /tmp/native-cases \
  /tmp/review-commitment.json /tmp/private-seed --run
node tools/look/zone-report.mjs audit /tmp/zone-comparison
```

The pair builder checks production bundle hashes, then joins each origin and camera slot. It lists settings or pose differences over 0.01 m, 0.05° rotation and 0.005° FOV. It queues a representative per affected origin and layout and includes every unmatched pose for follow-up. Use its local `index.html` to browse the full origin counts and link to the contact sheets.

The native retaker reuses the exact predecessor camera for both renders, including positions near water. It captures the same aspect ratio at a larger resolution, records terrain intersections, and binds each JPEG hash to its positioning receipt. `ZONE_RETAKE_OVERCAST` sets the overcast art state on both renders; the live rain particles and shelter remain covered by the motion and reachable rigs. A lens inside terrain stays blocked until a safe matched candidate is registered.

Packet preparation chooses the locked reference by habitat, renders an independent four-view-or-smaller packet for each reviewer pair, and attests the resulting sealed receipts. Omit `--run` to inspect the queue before launching reviewers. Each completed packet has its own receipt file, which permits multiple workers to review disjoint packets. Audit verifies the named scene, source revisions, camera agreement, target hash, raw review seals, independent calibration and seed witness. It flags a loss when either calibrated reviewer favors the older frame on a criterion or reports a visible blocker in the candidate. A proof of no loss applies to the inspected view only. Unseen poses, missing retakes and failed reviewers remain open.

The first pair compared `ada3555` to `2401707`. It found 12,292 of 60,240 originally captured views within the pose tolerances. The remaining 47,948 needed an explicit retake. All 1,328 origin and mode rows were eligible for triage. The three-view native pilot yielded a no-loss result for desktop Hollow and flagged both portrait meadow and Sunken Mill. Reviewers disagreed on whether those images regressed. The older and newer shots drew the same reported blockers, including the missing tower and wheel silhouettes. Coverage remains incomplete.

The pilot expanded to [eight reviewed poses from seven origins](reviews/zone-pilot-2401707/coverage.json). Three of these poses retained the literal older wet-origin camera and rendered the same .85 overcast art state in both builds. Both reviewers recorded no criterion losses at the wet meadow millpond and bog views. Drowned Steps remained flagged. Two additional exact-prior retakes replaced unmatched orientations and were independently reviewed, leaving 47,946 views awaiting exact retakes.

To preserve a legacy reachable pose as stress evidence, pass a JSON file with `game` paths and an optional `poseRun` for an alternate capture of the same predecessor bundle. Give the exact old reachable stems. The native retaker injects the old camera into both renderers and labels those images as frozen route stress lenses. They remain separate from live reachable controls.

```sh
node tools/look/zone-retake.mjs /tmp/route-build-pair.json /tmp/historic-pose-pair \
  reachable/hollow-pond-east-p reachable/meadow-east-branch-p
```

The reachable audit also records the distance from the planned stop and the motion after KeyW release. A final error over 2.5 m or post-release drift over 1.5 m labels the view as a stress observation. Historical portrait captures remain available with that label even where their older camera lock matches numerically.

## Complete cell sheets

Use the complete source sheets to review every orientation in a cell. The whole-cell queue includes all comparable cells even when they have no thumbnail flag. A dense desktop or portrait group contains both full 72-tile sheets. An overview group contains both full five-tile sheets. Each packet holds at most four real groups, plus the duplicate, tie and parity controls. Each reviewer must report exactly how many tile pairs were readable. The audit leaves smaller counts open and queues unresolved or suspect tiles at native size.

```sh
node tools/look/zone-sheets-review.mjs plan /tmp/zone-comparison /tmp/cell-queue \
  /tmp/review-commitment.json /tmp/private-seed
ZONE_SHEET_WORKERS=2 node tools/look/zone-sheets-review.mjs run /tmp/cell-queue
node tools/look/zone-sheets-review.mjs audit /tmp/cell-queue
node tools/look/zone-sheets-review.mjs retry-calibration /tmp/cell-queue --limit=1
node tools/look/zone-sheets-review.mjs retake /tmp/cell-queue --limit=12
node tools/look/zone-report.mjs audit /tmp/zone-comparison
```

The coordinator resumes at sealed packet boundaries. `--limit=N` limits a run to that number of pending packets. `--through=<packet-id>` stops after the given packet in queue order, including when resuming. With `--mode=dense-desktop`, `--mode=dense-portrait` or `--mode=overview`, the packet bound applies only within that mode. Use one coordinator per queue, with one or two concurrent packets. A calibration retry archives the original sealed attempt and starts a new pair only for failed calibration. The audit checks camera matrices for every tile, validates independent calibration and counts full-sheet inspections separately from native follow-up comparisons. A regression reported on a sheet stays visible alongside the later native evidence.

The first literal camera replay compared clean `2401707` and `975e7927` at 60,240 matched spatial poses. Its 1,328 source sheet pairs produce 332 calibrated packets. The staging included the inaccessible and wet origins. [Catalogue and playback completion](release-975e7927.json)

## Eleventh and twelfth build comparison

The complete join covers 400 surface origins in dense desktop, dense portrait and overview, plus 128 underground and landmark overview origins. The boundary join adds 84 corner or edge origins in each dense layout. All 72,336 matched transforms produced byte-identical contact sheets when the same living world was replayed. The image hashes establish fixed-pose equality. Independent visual coverage comes from the sealed calibrated reviews and their readable tile counts.

The queue pairs original contact sheets directly, with four real groups per packet and separate calibration panels. Full sheets keep the native sampling density. The coordinator reserves future blind origins before preparing packets and rereads the exclusion file before releasing each packet. A packet containing a newly reserved origin remains pending. The audit reports reserved layout rows and counts a surface origin as fully inspected only when both reviewers inspect every tile in all three required layouts. Flags go to individual native retakes on the same transform.

Use `run --by-origin` to interleave the three main layouts. This completes nearby origins across layouts sooner under the same packet and reviewer limits. Pass the current `--exclude-origins` file to `audit` to see the live withheld total alongside pending coverage.

Once a future review releases its origins, generate a supplemental plan against the same comparison using `--only-origins=FILE` and a unique `--packet-prefix`. `extend <queue> <supplement>` adds only formerly withheld rows and retains the existing packet IDs and sealed receipts. Resume the coordinator so it loads the expanded queue and the current exclusion file.

After native review, audit the spatial comparison and then audit its complete-sheet queue again. The latter links calibrated native verdicts back to the flagged tiles. It reports shared blockers separately from candidate regressions. An asserted preference between byte-identical native images stays unverified.

When a sheet reviewer names the unreadable tiles, independently reviewed native frames can supply the missing inspections. An older partial count with no tile indices requires native review of the full layout. A failed calibration stays in the archive when a packet receives its one replacement; the run excludes any newly reserved origins from that replacement.

### R12 progress checkpoint, 2026-12-06

The main queue had sealed 302 of 332 packets when this checkpoint was read. The verifier credited 994 of 1,328 main layout rows with complete inspection, including 175 of the 400 surface origins in all three layouts. It left 164 rows unverified, 50 with incomplete tile inspection and 120 awaiting a sealed packet. It recorded no actively withheld origin. These figures cover the main queue, with the additional 168 corner and edge layout rows tracked in the boundary audit.

The main verifier credited 24 exact native follow-ups. The calibrated verdicts recorded persistent blockers in all 24 and zero new regressions in this subset. Another 11,965 main native views remained open. This checkpoint does not close the first-loop requirement. The working audit, all sealed receipts and their image hashes are in `/tmp/mossgate-r11-r12-whole-cell`; the boundary evidence is in `/tmp/mossgate-r11-r12-boundary-cells`.

After the scheduled calibration replacements, the main audit had 1,238 of 1,328 complete layout rows and 323 of 400 surface origins inspected in all required layouts. The remaining 90 main rows include 36 whose comparison or review remains unverified and 54 whose tile inspection is incomplete. The boundary audit completed 160 of 168 layout rows, with eight still unverified. Calibrated native checks confirmed 36 shared blockers and no new regression in those exact views. The audit still lists 15,667 main and 5,743 boundary native follow-ups.

The local main and boundary `sheet-audit.json` snapshots at this checkpoint have SHA-256 values `82335dcd53a1305bc718541966b81b78af8c48f1a8641323d2249abee2e7ee80` and `893c628e55a73171306eeb5d42c59ba7b4230575f94fe57581a925ce5a61f94b`. Every first-attempt packet and the one scheduled calibration replacement where applicable remain available under the two working audit directories.

`retake --spread` selects the next native views from the least-tested geographic regions and cave groups, giving incomplete tile inspections priority within each group. The current selection is saved before capture. An interrupted batch can reopen completed JPEGs only after checking the camera, pinned bundle, seed, ticks, display settings and image hash. A partial screenshot or receipt is retained beside the new capture. The four-real-view packet cap and independent calibration remain in force, and the existing sealed packet assignments are reused after a restart.

The 09:00 UTC checkpoint on December 6, 2026 contains adjudicated native reviews for 60 main and 24 perimeter views. Reviewers recorded 56 main and 24 perimeter shared blockers, with zero new regressions among those exact views. This remains a subset of the whole-zone review. Two further native perimeter gaps reproduced on both historical builds in `boundary-desktop/edge-z-1-17@48` and `boundary-desktop/edge-x--1-10@59`.
