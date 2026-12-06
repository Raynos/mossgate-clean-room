# First whole-content capture

The first sweep used the frozen local production bundle `index-B3XyXaPR.js` from `ada5eae7bef2e541f76828237268daac864f6351` with the local look edits present at the time. The run directory records the source patch and bundle hash. Treat it as a diagnostic baseline. Clean predecessor and candidate runs are separate artifacts.

| Registry | Desktop | Portrait | Touch landscape |
|---|---:|---:|---:|
| Zone stills | 50 | 50 | 50 |
| Golden stills | 18 | 18 | 18 |
| Feature stills | 23 | 23 | 23 |
| Combat stills | 34 | 34 | 34 |
| HUD stills | 26 | 26 | 26 |
| Cast stills | 1 | 1 | 1 |
| Motion samples | 0 | 80 | 5 |

All 541 requested images have matching camera receipts. The still run took 507 seconds with five workers. The 17 scripted motions took approximately 45 seconds with four workers and cover five points in each motion. All 38 approved Cel mappings have a matched game camera, an original reference and a hash-verified Cel target. The [self-check notes](baseline-reviews.json) cover 230 images. Other frames remain pending human or independent review.

The combat clips had been overwriting the camera's yaw and pitch each frame. Releasing the staging hold restored Old Hush across the five sampled frames. The independent natural-camera test on the baseline retained both actor cores in 431 of 478 active Bellwether portrait frames. The portrait Glowworms fixed lens is dominated by a mushroom stem and the Meadow and Mistfall composites crop the tower. The desktop gate image positions a sign in front of the hero. The shrine approach shows bright droplets against dark foliage.

The stdin browser simulation completed all 13 chapters with 90 successful objectives, zero failed or bypassed objectives, and the epilogue. It staged travel and some combat. Both automatic reload comparisons carried gameplay progress but spawned at the Hollow start because the harness skips the title. In a separate normal title Continue test, Enter resumed a remote save at the quarry beacon and retained level 20. The main test run passed 881 tests with one skip in 82 files.

Local evidence is in `/tmp/mossgate-look-gauntlet-baseline/`: `index.html`, `manifest.json`, `stills.log`, `capture.log`, `tests.log`, and `story.log`. Start later adjudication from a clean archived source and the locked art.

## Follow-up checks

The natural-camera portrait repeat measured both actor cores in all 469 active Bellwether frames after the faster portrait reacquisition. Brindle and Old Hush were together in frame in all 475 and 471 active frames respectively. No sampled camera position intersected an actor, and Old Hush remained visible for his 2.4-second fall. This test measures camera projection, and its three foliage samples for Bellwether still exceeded one fifth of the screen.

The story harness now calls the normal automatic wake path when skipping the title. Its Mistfall reload retained gameplay progress and woke at (178.2, 280, −159.1), beside the saved place at (177.5, 280, −159.1).

The separate input-driven walking pass recorded all 13 chapters, the epilogue, 93 successful objectives and zero failed or bypassed objectives. It completed 128 of 130 planned legs. The walker lost its route in the Sinkhole descent to Sunken Mill and in the drop to the first deep stair brazier, then used the harness's recovery path to continue. This records two movement gaps in the automated route. The running wrapper was edited during the pass and its final shell footer did not execute, so the walk results are taken from the in-game JSON summary. The revised wrapper passed its syntax check and completed the separate Mistfall-through-epilogue replay.

The full traversal trace and continuation trace are `walk.log` and `resume-story.log` in the local run directory.

Both blocked legs were reproduced with hand-picked waypoints in clean production `2401707`. The player took the normal Continue path to the test start and reached both targets through stick movement and the game's gravity. No player teleport occurred after Continue in either test. Sunken Mill registered its point of interest and the first deep stair ended within interaction range of its brazier. The first uses the center of the Sinkhole shaft before crossing the flooded hall. The second follows the well-house entrance and centerline of the stair, keeping the path on the underground layer. The walking harness uses these explicit segments where its surface grid had failed. [Traversal receipts](traversal-receipts.json)
