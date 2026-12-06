# Round 9 village windows, facades and wet paths

Both independently calibrated reviewers preferred the new village roof trim and dormers in all four close facade views. They also preferred the ninth build for both natural nighttime East Gate approaches. The original reviewers scored ten of twelve fresh views without a loss. Repeated captures showed that the two flagged comparisons cannot establish static scenery regressions. This attempt earns zero loop credit.

| Area | Calibrated outcome |
| --- | --- |
| East Gate at dawn and night | The same grounded walk and camera heading ran at 06:24 and 21:00. Both preferred the candidate at night in both layouts and at dawn in desktop. The dawn portrait tied for Opus and favored the candidate for Codex. At night a lit dormer and shopfront reflect across the pond and separate the cottage from the background. Opus awarded all four natural views parity, while Codex marked all four borderline for weak roof and path surface definition and light separation along the pond edge. |
| Street facades and garden | Both preferred the new Inn, Stable, Pedlar and daytime Yard. The timber lip exposes the dormer sills and the stable's curved opening. Remaining gaps include uneven moss, trailing flowers, shaded timber, cobbled ground and warmer localized light. The Pedlar portrait still has a dark fringe and dense lower-right shadow in both builds. |
| Village light and neighborhood | Both preferred the candidate in the dawn, noon, dusk and night lenses in the daylight packet, as well as the dawn neighborhood and both night neighborhood lenses. Yard portrait tied for Opus. Ordinary East Gate favored the candidate in both layouts. Ashby Road tied on portrait and split between tie and candidate preference on desktop. |
| Pond and wet route | Both preferred the candidate in both natural Pond East approaches and the rainy village desktop. The new dormer frames and warmer windows separate the far houses from the vegetation. The path still lacks the reference's sustained amber reflections, and the pond-side stones and planting have less depth. |
| Shrine and remote terrain | Both tied the two natural rain shrine approaches and the four remote terrain lenses overall. Codex preferred the prior shelter portrait. Meadow fork and east branch desktop scored tie versus candidate; the portraits tied. Opus continued to flag the missing or cropped tower silhouette against the applicable meadow or ridge references. |

## Fresh pose findings

At `dense-desktop/cell-11-16@60`, both reviewers preferred the prior frame. Large shapes filled the candidate's upper field and obscured the beacon. At `dense-desktop/cell-10-05@62`, Codex flagged an apparent missing crown and trunks at the far left end of the road. Both transforms move to the next round's public carryover list.

Independent unfrozen repeat boots reproduced the first obstruction on both builds and also produced clear views from the same camera. One repeat showed a lit eye and green limbs in front of the camera. The second pose's distant crown remained visible in the repeated captures. With the same pre-start seed and fixed game ticks, both poses reproduced byte-for-byte on each build across separate boots. The seeded comparison shows the beacon and the distant road crown in both builds. These controls preserve the evidence of intermittent in-game occlusion while invalidating an attribution to the ninth build's static scenery changes. [Repeat receipts](round-09/same-build-repeats.json)

### Walking Hill motion check

An independent live probe identified the occluder as the Walking Hill, the rideable actor with a grey stone head, rosy cheek and glowing eye. Its posed body spans approximately 47 × 24 × 25 m at unit scale. The ordinary follow camera used a grounded player at `[161.80, 259.90, 36.60]`, yaw 0° and pitch +10°. Across a 10 Hz scan the actor traveled 299.33 m. The nearest measured surface approached within 0.539 m of the camera, and the probe recorded a clear view after 27.8 simulated seconds. The native images preserve the approaching actor and the subsequent beacon view. [Approach](round-09/walking-hill/approach.png) · [Cleared](round-09/walking-hill/cleared.png) · [Live bounds](round-09/walking-hill/measure.json) · [Motion scan](round-09/walking-hill/scan.json)

## Capture and provenance

The clean predecessor `4ad60b2` and candidate `6756232` each produced 66 requested main frames and four dedicated dawn and night frames. All 12 main and four dedicated route locks matched. The served production script at `5401` hashed to `02f7af5594cdf184f73d0b4e3912ca25e0334c72e587d289490fe4ef1dce0963`, matching both candidate archives. All 12 fresh exact camera retakes were valid and clear of terrain by the geometric check.

All 12 packets had two calibrated votes after the single permitted fresh replacement for each of two initial failures. Opus needed a replacement in the Village Approach packet and Codex needed one in the second fresh packet. Original stdout and stderr remain sealed alongside the replacements. There were 36 targeted comparisons and 12 fresh comparisons. [Seed commitment](round-09-seed.json) · [Revealed draw](round-09/held-out-draw.json) · [Capture and review summary](round-09/capture-summary.json)
