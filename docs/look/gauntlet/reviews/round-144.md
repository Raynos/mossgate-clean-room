# R144 Whole-zone overcast and Mistfall survey

Build `dea1c6cd` repeated the control’s 528 survey origins in each of two atmospheric conditions. The overcast pass held the sky at 09:30. The Mistfall pass held it at 15:00. Each includes 400 surface cells and 128 cave and shaft origins, with four horizontal and one elevated view per origin. All 5,280 camera transforms and the 10,201-point ground lattice in each condition matched `1b84a09a`. The held sky uses the game’s renderer. Rainfall particles and story timing have separate native checks.

Of 1,056 pairs of five-view sheets, 414 are byte-identical. The largest surface differences show the new stone at the outer gates. The largest changes underground show the Market lift brake and the two Long Stair shrines. Floor contacts and path entrances look continuous in those sampled views. The frozen build passed 895 tests across 88 suites, with one skip. [Overcast coverage](round-144-overcast-overview-coverage.json) · [Mistfall coverage](round-144-mistfall-overview-coverage.json)

The same build reached the ending on a fresh save. All 131 chapter walking legs, two post-epilogue walks, and 93 objectives succeeded. The browser used player movement and game interactions, with scripted fights through `Game.strike`. [Walkthrough receipt](round-144-playthrough.json)
