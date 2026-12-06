# Physical beacon controls

The R34 production bundle `d07f0d9` passed eight controls. Each starts near the live landmark from a staged late save with its selected beacon unlit. Normal keyboard movement takes the player to the current in-world ignition prompt, and E lights the selected beacon and updates the saved fire state. The three physical towers also return a solid collision on the ray from the grounded player toward the tower centre.

| Target | Walking ticks, desktop / portrait | Ticks after E release to lit | Flame anchor |
| --- | ---: | ---: | --- |
| High Beacon | 19 / 19 | 119 | `[-204, 489.7, -204]` |
| Sedge Tor Beacon | 102 / 101 | 119 | `[204, 315.7, 204]` |
| Barrow Hill Beacon | 47 / 47 | 119 | `[-212, 347.7738, 214]` |
| Giant’s Head Beacon | 23 / 24 | 36 | `[176.9, 281.25, -160.48]` |

Every walking sample passed the live player-capsule clearance check. The three tower rays hit solid geometry at approximately 4.74 m on the High Beacon, 0.36 m on Sedge Tor, and 1.87 m on Barrow Hill. The separate Giant’s Head pedestal lit directly. It has neither a tower-foot interaction nor the tower flame-climbing delay.

The initial pilot reached the wrong elevation below Sedge Tor and let the Giant’s gameplay camera turn the player off the intended path. The corrected fixture starts on Sedge Tor’s actual upper walk and uses camera-relative WASD. It walks nearer the Sedge beacon before releasing the keys so the adjacent seed head remains available and the beacon keeps the selected prompt.

Each receipt includes the exact bundle and image hashes, camera transform, prompt, player positions, clearance, input and lit flame anchor. The six High, Barrow and Giant receipts are in `/tmp/mossgate-r34-beacon-controls-c/`. Both Sedge receipts are in `/tmp/mossgate-r34-beacon-sedge-retry/`. The first receipts' `walked` value is the zero-based tick index. The table and checked-in runner report the tick count. Reproduce all eight with `node tools/look/beacon-controls.mjs URL BUNDLE-SHA256 NEW-OUTPUT`, or pass individual beacon IDs to focus a rerun. The control records the foot interaction and collision. The native crown profiles and reference comparison remain in the separate R34 art review.

The R36 `5f8147b` ridge recovery also passed both High Beacon controls. Each reached the live prompt in 19 walking ticks with zero failed capsule frames, detected solid collision at 4.75 m, and raised the flame to the original `[-204, 489.7, -204]` anchor 119 ticks after E release. Raw images and receipts are at `/tmp/mossgate-r36-high-beacon/`.

Official R40 `41330c4` passed all eight real-input controls. High, Sedge Tor and Barrow Hill retained their original lit anchors and 119-tick climb, and the separate Giant’s Head retained its original anchor and 36-tick ignition. All walking capsule samples passed. Desktop and portrait collision rays matched on each physical tower at 4.7456 m, 0.3669 m, and 1.8742 m respectively. Receipts and images are under `/tmp/mossgate-r40-beacon-controls/`.
