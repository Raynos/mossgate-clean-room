# Round 4 broad visual review

None of the reviewed views reached target parity with both judges. The natural portrait controls now stop after KeyW release on the four recaptured routes. Both judges found the new roofs stronger at the inn, the shrine easier to read and the tower masonry more defined. The pond reflection introduced visible block artifacts, the staged meadow canopy still interrupts the beacon, and four of twelve held-out views lost on silhouette or value. This attempt earns zero loop credit.

| Area | Evidence from the sealed comparisons |
| --- | --- |
| Pond and dawn | Both preferred the earlier Pond still because the candidate's square pale reflections compete with the lilies and reeds. Claude called the candidate dawn a pass and preferred the new reflections at Pond East desktop. Codex found dawn borderline and preferred the predecessor's clearer route bend at Pond East, where a new staff-bearing character enters the view. Both preferred the new Pond East portrait framing. |
| Roofs | Both preferred the newer inn at desktop and portrait. They noted more coherent turf volume and less interruption from a figure in the portrait foreground. The broad crop still fails to show the target's flowered depth and supported eaves. The Yard views and desktop East Gate split. |
| Meadow | Both preferred the prior for the two staged wide views. The candidate tree mask cuts into the beacon even though the left branch opens up. Both calibrated judges preferred the new East Branch desktop and the two natural portrait views. Both also preferred the candidate's environmental finish at both frozen historic meadow portrait poses. All meadow parity votes remain borderline or fail. |
| Shrine and cast | Both preferred the new shrine desktop staging with finer rain, the brighter leaf and less interference around the spirit. The portrait framing still loses the arch, orb or brazier. Both preferred prior hero lineup backdrops due to the candidate pond's rectangular reflections. The HUD/Talk packet still shows a dialogue overlay, and its parity vote split. |
| Canopy, bog, quarry and ridge | Both preferred the defined tower courses and projecting crown in the bog and High Beacon. Claude passed the tower view, and Codex rated it borderline. Both tied the quarry. Sparse scaffolds, pale haze and clipped foreground masses remain. Canopy platforms read, but the deck dressing and material hierarchy remain below the target. |
| Underground | Both tied Market, Glowworms, Mill Wheel and Root Halls. Claude read the Market's star-like upper-right area as a sky opening. The later same-pose diagnostic changed the sky from cyan to magenta with zero pixel changes, and hiding glowworms changed 1,967 pixels. The cave enclosure and light-source identity still need to read clearly. Both judges noted sparse stall dressing and broad, smooth stone in the Market, roots and mill. [Depth probe](market-vault-975e792.json) |
| Combat and mount | Both preferred the candidate kettle portrait with clearer dark stone planes. Both preferred the prior bow and boar portraits. The candidate aim marker overlaps the bird, and the near trunk and leaves interrupt mounted contact. The Old Hush preference split between a tie and prior. These stills leave the moving encounter and rider contact checks open. |

## Held-out spatial evidence

The independently committed seed selected twelve native poses from 2,376 baseline clearance-checked options. The retaker used the exact previous camera transform in both clean bundles for all twelve. None of those lenses intersected terrain on either build according to the geometric receipt. Both model families passed the calibration in all three held-out packets. Eight of twelve views were non-losses on all five criteria, which is 66.7%. Four views lost on silhouette or value.

| Held-out pose | Visible finding |
| --- | --- |
| `dense-desktop/cell-04-12@32` | Both saw new angular green shapes interrupt the right-hand pine and meadow. Claude also saw a shape at the lower-left edge. |
| `dense-portrait/cell-09-03@66` | Codex saw a new detached green shape against the pale cliff. Both reported a near-camera branch or leaf shape dominating the edge. |
| `dense-portrait/cell-16-05@39` | Codex preferred the predecessor's warmer, better defined pillar face. |
| `dense-desktop/cell-08-10@54` | Claude noted a sparser candidate foreground and lost path-side shapes. Codex preferred the candidate, so the loss remains a split rather than consensus. |

The model also flagged framing and clipping present on both builds at `cell-02-14@20` and `cell-09-02@31`, and suspended-looking trees or a sky gap at `cell-13-16@61`. Some parity explanations asked for the atlas subject at a different survey location. Keep those as raw observations. The four adverse votes above cite differences between the actual same-camera game panels. [Held-out registration](round-04-holdout.json) · [Revealed draw](round-04/held-out-draw.json)

## Capture and scope

The predecessor was `2401707` and the candidate was `975e7927`. The targeted runner produced 80 registered still receipts per build with matching tooling hash `2c8e6411…`. The ten targeted packets used 37 preregistered layouts. Three more packets covered the twelve exact held-outs, and two covered five literal historic portrait poses. Natural portrait comparisons intentionally use the gameplay result after correcting the earlier drift, and are flagged as different framing when the pose exceeds tolerance. The historic stress pairs use a fixed predecessor camera to assess environmental materials. They do not establish gameplay reachability.

The predecessor drifted 4.98 to 12.14 m after KeyW release on the four recaptured portrait routes. Candidate drift was 0.31 to 0.59 m, the same deceleration measured on desktop, and all eight natural views ended at the intended stop. The targeted capture selected four of the five reachable routes. The fifth, Ashby Road, appears in the independently retaken historic stress packet.

Both builds have 28 complete trailer takes across 14 entries and two orientations, with 3,810 captured frames each. That fulfills this pair's trailer frame coverage only. Keep the full media audit, 400-cell and cave review, actual glide completion and other workflow gates open until their matching evidence is recorded. [Trailer receipts](round-04/trailer-receipts.json) · [First-loop audit](../first-loop-audit.md)

The raw responses, startup model claims, independent packet order, key commitments and reviewer seals are included by chunk under `round-04/`. The paired original captures and trailer frame sets were preserved locally under the sibling remaster artifact directory in `round-04/`.

Two initial Claude sessions missed a calibration control. Each permitted fresh replacement passed all three controls with the same attachments and prompt. The meadow-road and combat initial streams and replacements remain in the record. All 15 packets have two calibrated verdicts. [Natural meadow control](round-04/target/meadow-road/receipt.json) · [Combat replacement](round-04/target/combat/replacement-claude/raw-seal.json)
