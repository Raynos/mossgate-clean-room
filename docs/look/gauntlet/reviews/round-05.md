# Round 5 repair and HUD review

The candidate restores the distant beacon in both staged meadow views and improves the inn roof. The paired HUD functional checks pass. This attempt earns zero loop credit. Eight packets remained ineligible after the single allowed Claude replacement, including all fresh held-out packets. Preserve their Codex observations as single-reviewer evidence.

| Area | Outcome |
| --- | --- |
| Staged meadow | Both calibrated judges preferred the candidate at `golden/06-meadow-awake@d` and `zone/meadow-awake@d`. The beacon shaft reads above the ridge, and shadows and flower clusters define the junction better. Codex still found the grass, dirt and foliage finish below the reference. |
| Roofs | Both calibrated judges preferred both candidate Inn views. The Yard desktop split and the Yard portrait improved. Codex kept all four borderline relative to the target. |
| Pond and village | Codex preferred the clearer blue water, fuller foreground flowers, and darker banks in all four comparisons. It still saw vertical streaks on the far slope, a less distinct planted pond rim, and simpler turf than the reference. The paired vote was invalidated by Claude calibration. |
| Reachable meadow | Codex preferred both Fork views and the predecessor at both East Branch views. A pale near trunk interrupts the gate sightline in desktop, and the new crown masks much of the right slope in portrait. The direct follow-camera comparisons remain open. |
| Market and canopy | Codex preferred the candidate Market views. Overlapping ceiling rocks now establish a vault, and pots and rounded wares read as objects on the stall counters. Stalls, paving and shaded caps still lack target variation. Canopy platforms remain sparse. The paired packet was invalidated by calibration. |
| HUD snapshots | Both calibrated judges preferred the candidate after Tab in pause and the crowded landscape result view. They tied the two normal map presentations or found only small surrounding-art differences. |

## Exact spatial repairs

All seven historic failure or clipping poses were retaken at the literal 2401707 pose on both `975e7927` and `69f792c`. The new terrain intersection test rejected zero. Codex saw the right pine restored at desktop `cell-04-12@32` and additional foreground contrast around the pillar at portrait `cell-16-05@39`. It saw improved brazier separation but less coherent upper foliage at portrait `cell-09-03@66`. It still preferred the predecessor on all five criteria at desktop `cell-08-10@54`, where broad angular shrub masses break the right bank and path edge. The three persistent clipping views also remain below target. Neither spatial packet achieved two calibrated votes.

All twelve fresh locations were drawn before the freeze from 2,292 baseline clearance-checked poses, excluding earlier judged cells. Both builds rendered each selected transform with no physical intersection. Codex found no five-criterion losses on those twelve. Claude rated the known below-target control as a pass after identifying finish differences, including on the permitted fresh replacements. The paired held-out non-loss rate is therefore unavailable. [Fresh draw](round-05/held-out-draw.json) · [Registration](round-05-holdout.json)

## Functional HUD

On the prior build, a native Tab after opening Paused switched to Map and left focus on the body. On the new build, Tab and Shift+Tab follow and wrap the settings controls, Enter activates, a redraw restores visible focus, ArrowRight changes a focused native range, and Escape closes pause even while the range is focused. Desktop M and Escape still open and close the map. Actual emulated touch opens and closes the portrait map. Its close control remains 44×44 CSS pixels.

The same staged HUD checker passed all 15 registered states across portrait, landscape and desktop. The previously overlapping feed and prompt in the 874×402 landscape millrace-result-plus-elite state no longer intersect. The visual and input checks are Chromium evidence, including touch emulation. They provide no physical-phone or complete accessibility certification. [Prior functional evidence](round-05-hud-prior.json) · [Candidate functional evidence](round-05/hud-functional.json)

## Reproduction

The predecessor archive was `975e7927` and the candidate was `69f792c`, bundle SHA-256 `a3ba7624cce9db7194d389a8aa14fce1cf185d54905cd783332b2596bc731b1f`. The targeted clean pair produced 33 receipts per build with matching capture tooling. The 12 packets covered 44 comparisons, including 19 exact spatial pairs and seven HUD pairs. The original and replacement streams, model startup receipts, packet keys and verdict seals live in `round-05/`. Native source captures and the functional screenshots are under `round-05/` in the sibling remaster artifact directory.
