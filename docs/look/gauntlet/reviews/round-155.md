# R155 Repeated dry spatial survey after landmark integration

Build `b3af20e0` repeated the full 09:30 dry sweep using the exact camera transforms registered on `1b84a09a`. The survey matched 2,640 overview views, 28,800 dense desktop views, 28,800 dense portrait views, and 12,096 boundary views. Its 528 overview origins include 400 surface cells and 128 underground and shaft origins. The boundary survey covers all four corners and 20 origins along each edge in both layouts.

Every mode reproduced the 10,201-point footing lattice and the prior footing class for each camera origin. This freeze includes the four new gate faces, Long Stair landings, Market lift brake, Sinkhole sign and corrected lamplighter blink. The Great Barrow lintel and revised Giant palm entered the game after this survey. [Spatial evidence](round-155-spatial-coverage.json) · [Boundary evidence](round-155-boundary-coverage.json)

Across 1,496 contact-sheet pairs, 327 are byte-identical. The largest changed surface areas sit around the gate masonry and its cast shadows. The largest underground changes show the two landings, the Market brake, and the Updraft Hall marker. The inspected approach edges remain visually continuous. The sampled images still show open terrain, foliage and material differences against the approved art.

The later atlas build `2c5fec16` passed 895 tests across 88 suites and finished a fresh-save walkthrough. It completed 127 chapter walking legs, two return walks after the epilogue, and all 93 objectives across 13 chapters. The browser used game movement and interactions, with scripted fights through `Game.strike`. [Atlas build walkthrough](round-155-atlas-build-playthrough.json)
