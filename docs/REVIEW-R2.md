# Zone review, round 2: Mossgate

> Written by: Claude (Opus 5.5 merger lane)

A review of this game as an MMO zone, made 2026-12-04 at commit
`f985a3c`. Two reviewers played it separately and scored 56 criteria
out of 10 in six groups (G graphics, W zone and content, M a good and
fun MMO, A animation and detail, U UI and HUD, P polish); a third
merged the two. A `?` means nobody had the evidence to score it. Read
"Top ten gaps" and "Fix-first" for what to do next; `BORROW-R2.md`
beside this file is the build brief that follows from it.

**Evidence paths.** `O/` and `C/` are the Opus reviewer's shots and
logs and the Codex reviewer's captures and logs; they are kept outside
this repo. `CS/` and `Z/` are this repo at the commit above, and `M/`
is its `docs/media/`.

## Scores

| Id  | Opus | Codex | Merged | Criterion (short)                    |
|-----|-----:|------:|-------:|--------------------------------------|
| G1  |    8 |     8 |      8 | Look and feel, first-frame wow       |
| G2  |    7 |     8 |      7 | Detail: dressing, materials          |
| G3  |    7 |     7 |      7 | Light, shadow, sky                   |
| G4  |    6 |     7 |      6 | Composition, framing                 |
| G5  |    8 |     8 |      8 | Biomes distinct                      |
| G6  |    7 |     7 |      7 | Effects                              |
| W1  |    6 |     8 |      7 | First five minutes                   |
| W2  |    8 |     8 |      8 | Zone depth                           |
| W3  |    8 |     7 |      7 | Zone quests                          |
| W4  |    8 |     8 |      8 | Zone enemies                         |
| W5  |    7 |     7 |      7 | Special bosses                       |
| W6  |    7 |     8 |      8 | Combat activities                    |
| W7  |    8 |     8 |      8 | Non-combat activities                |
| W8  |    6 |     8 |      7 | Exploring pays                       |
| W9  |    8 |     7 |      8 | Density and flow (timed)             |
| W10 |    6 |     5 |      5 | Built well, clean traversal          |
| W11 |    7 |     7 |      7 | Happenings                           |
| W12 |    9 |     8 |      8 | Own pillars, signature               |
| M1  |    7 |     7 |      7 | Feels alive                          |
| M2  |    7 |     7 |      7 | Levels, bands, con colours           |
| M3  |    8 |     8 |      8 | A hub                                |
| M4  |    7 |     8 |      7 | Quests, chat, shops as systems       |
| M5  |    7 |     8 |      7 | Loot and economy                     |
| M6  |    7 |     7 |      7 | Core loop                            |
| M7  |    6 |     7 |      6 | Combat is fun and fair               |
| M8  |    8 |     7 |      8 | Movement and mounts                  |
| M9  |    7 |     7 |      7 | Camera (the camera rule (third person, first person while the bow is drawn))                         |
| M10 |    8 |     8 |      8 | Audio coverage (sound `?`)           |
| M11 |    8 |     8 |      8 | World systems and return             |
| M12 |    7 |     8 |      7 | Verdict: play another zone?          |
| A1  |    7 |     7 |      7 | Hero model                           |
| A2  |    6 |     7 |      7 | Hero motion                          |
| A3  |    6 |     7 |      7 | Combat animations                    |
| A4  |    8 |     8 |      8 | Enemy models                         |
| A5  |    6 |     7 |      7 | Enemy animations                     |
| A6  |    6 |     6 |      6 | NPC models                           |
| A7  |    5 |     6 |      5 | NPC animations                       |
| A8  |    8 |     7 |      8 | Mounts and creatures                 |
| U1  |    8 |     8 |      8 | Title screen                         |
| U2  |    8 |     8 |      8 | Loading screen                       |
| U3  |    6 |     7 |      6 | HUD minimal                          |
| U4  |    ? |     ? |      ? | Phone HUD                            |
| U5  |    5 |     7 |      6 | Desktop HUD                          |
| U6  |    8 |     7 |      8 | Minimap                              |
| U7  |    8 |     8 |      8 | Zone map (cap 8)                     |
| U8  |    7 |     7 |      7 | Character, inventory                 |
| U9  |    7 |     7 |      7 | Quest HUD and log                    |
| U10 |    8 |     7 |      7 | Chat and shop UI                     |
| U11 |    6 |     7 |      6 | Hints once, no dev chrome            |
| P1  |    8 |     8 |      8 | No placeholder                       |
| P2  |    7 |     7 |      7 | No slop                              |
| P3  |    6 |     6 |      6 | Every m2 polished                    |
| P4  |    6 |     6 |      6 | Physics, collisions                  |
| P5  |    5 |     7 |      6 | Stability, no falls                  |
| P6  |    ? |     ? |      ? | Frame rate                           |
| P7  |    6 |     8 |      7 | Sanity check of done                 |

## Category scores

| Category                        | Opus | Codex | Merged | `?` |
|---------------------------------|-----:|------:|-------:|----:|
| G Graphics                      | 7.17 |  7.50 |   7.17 |   0 |
| W Good zone, content, world     | 7.33 |  7.42 |   7.33 |   0 |
| M Good and fun MMO              | 7.25 |  7.50 |   7.25 |   0 |
| A Well animated, well detailed  | 6.50 |  6.88 |   6.88 |   0 |
| U UI and HUD                    | 7.10 |  7.30 |   7.10 |   1 |
| P Polished, no slop             | 6.33 |  7.00 |   6.67 |   1 |
| **Overall**                     | 6.95 |  7.27 |   7.07 |   2 |

A category is the mean of its scored rows, `?` left out; the overall
is the mean of the six categories.

## Disagreements

No criterion differed by 3 or more. U4 and P6 were `?` in both
drafts and stay `?` by the rubric:

| Id | Opus | Codex | Merged | What settled it                       |
|----|-----:|------:|-------:|---------------------------------------|
| U4 |    ? |     ? |      ? | Rubric anchor: `?` for every lane;    |
|    |      |       |        | layout measured, in the notes.        |
| P6 |    ? |     ? |      ? | Headless at a 30 fps cap on a loaded  |
|    |      |       |        | MacBook; no phone measure.            |

Two-point splits the merger checked against evidence rather than
averaging:

| Id  | O | C | Merged | Why                                        |
|-----|--:|--:|-------:|--------------------------------------------|
| W1  | 6 | 8 |      7 | Stair fall reproduced (below); the hook    |
|     |   |   |        | itself is strong in both runs.             |
| P5  | 5 | 7 |      6 | Fall is real but walkable back out, so     |
|     |   |   |        | not a soft lock; no console errors.        |
| U5  | 5 | 7 |      6 | codex 128-desktop-hud shows a keyed action |
|     |   |   |        | bar (Opus missed it); no target or party.  |
| W8  | 6 | 8 |      7 | Codex opened three coffers in play; Opus   |
|     |   |   |        | saw none hinted from the road in 40 min.   |
| P7  | 6 | 8 |      7 | Full run seen only with the room's harness |
|     |   |   |        | (teleport, invulnerable); boss never won   |
|     |   |   |        | unassisted.                                |

**The Long Stair fall, checked.** On a fresh save (level 1, chapter
1, stair barred) the merger walked the hero by held W and camera yaw
only, from the spawn to (12, -11), (21.6, -10.5) and (27.9, -10),
south of the well-house. One step on to (28.8, -9) dropped him from
y 235.8 to 230.4 and the game set its zone to `deep` (the Long
Stair), with three level-18 Hushlings 18 to 20 m away. A walk to
(30, -9.5) and (29, -11) stuck against the cut's walls; walking up
the stair to (17.3, -4.3) and out of the door took him back to the
Hollow, since the bar does not hold a hero inside. Shots:
`merge/m-02-east-end.png` (the open cut beside the hero, bottom
right) and `merge/m-03-fell-in-stair.png`. This matches Opus's log
(`zoneEntered deep` at t 109, `playerDied` at t 118 and 140).

**Media weighed.** Both drafts' scores of 8 or more cite their own
played frames, not library stills; Codex's 8s on G2 and M4 and
M5 were lowered on played counter-evidence from Opus, not for
leaning on media. The media lane's notes were used: Road Bogles
attacking from outside the default view (M7), the landscape talk box
crossing the speaker's chin (U4), and staged mudlurks staying down
(A5; Codex's played mudlurk did surface, in
`codex/frames/158-drowned-combat.png`). No library shot shows the barred
well-house, which the merger's check covers.

## The criteria, with evidence

### G: Graphics

**G1 Look and feel, first-frame wow: 8.**

- *Strength:* The style is its own: a pencil-sketch Hollow under ink outlines that wakes into watercolour as each brazier is lit, with painted clouds and soft turf-roofed cottages. Both reviewers saw the first lit fires sweep colour across the yard in play, so the look is the quest, not a filter.
- *Weakness:* Up close much of the world is chunky low-poly: blobby tree crowns and flat cave floors with contour-line textures. The ink turns crunchy on far hill silhouettes, and unlit expanses fall to one light value.
- *Evidence:* opus/shots/p-title.png, p-001-start.png, p-008-lit.png, p-082-ride.png; codex/frames/title-portrait.png, 11-third-fire.png, 26-meadow-look.png

**G2 Detail: dressing, materials: 7 (Opus 7, Codex 8).**

- *Strength:* Dense where it counts: the Lantern Market's string lights, mushroom houses and stalls; the Archery Green's butts and bunting; the quarry scaffold and crane; turf roofs, sash windows, mill sails, reed clumps and a hedge coffer; flowers and stones of mixed shapes along the trails.
- *Weakness:* Between set pieces big surfaces are bare: the ridge and downs are plain green slopes (Opus's played ridge frame), cave floors are one contour texture, the thicket canopy is big untextured polyhedra, and the pale mass beyond the bog has few depth cues. Codex's 8 rests on near-path detail, so the merge keeps 7.
- *Evidence:* opus/shots/l-001-market.png, s-archery-2.png, s-quarry.png, s-ridge.png, s-brindle-1.png, p-064.png; codex/frames/07-shrine-fire.png, 30-coffer.png, 55-bog-reeds.png

**G3 Light, shadow, sky: 7.**

- *Strength:* Warm brazier pools in night rain, cave glows and market lanterns set the mood, and the day sky has painted clouds and soft shade. Dawn, bright hills, blue night and rain in one run read as one place at different times.
- *Weakness:* Night on the meadow goes very dark and murky, worse under the red low-HP vignette, and dark rain flattens values under the oaks. The Cold Hearth arena is flat, low-contrast grey even when lit, and some banks read as hard colour bands.
- *Evidence:* opus/shots/p-075-after-ch4.png, p-076.png, p-068-market.png, s-hush-0.png, s-hush-5.png; codex/frames/11-third-fire.png, 103-canopy-ladder.png, 116-gate-at-night.png

**G4 Composition, framing: 6 (Opus 6, Codex 7).**

- *Strength:* Many views are framed like postcards: the pond framing a sweep of roofs, the Hollow from the boar road, the market approach, the glide over the Hollow and the archery line. The open-road angles round the Hollow held through a full night orbit.
- *Weakness:* Framing breaks in the moments that matter: the thicket canopy fills 60% of the Mother Brindle fight, the camera sits inside Old Hush's skirt, his defeat scene frames a rock, and Burrbeard's post-fight camera is at grass level. Where the boom meets a close wall (the weir, the Canopy Walk start) the route vanishes.
- *Evidence:* opus/shots/s-brindle-1.png, s-hush-2.png, s-hush-8-down.png, p-055-burr2.png, p-077-glide.png; codex/frames/11-third-fire.png, 102-canopy-start.png, 120-night-orbit-north.png..123-night-orbit-east.png

**G5 Biomes distinct: 8.**

- *Strength:* Each place reads at a glance: the warm Hollow, the flowered meadow and mill, the dark thicket, the low reed-blue bog, the pale quarry scaffold, the teal Root Halls, the amber Lantern Market, the cool glowworm caves and the cold-grey Cold Hearth. Both reviewers played into most of them.
- *Weakness:* The ridge and the downs are both open green slopes in rain and are easy to mix up, and the quarry approach shares their grass and banks. The Long Stair and the Cold Hearth share one palette.
- *Evidence:* opus/shots/p-027-meadowlit.png, p-057-greatoak.png, s-bog-2.png, p-060-roothall.png, p-068-market.png; codex/frames/55-bog-reeds.png, 154-quarry-entry.png, 155-ridge-entry.png, 159-glowworm-entry.png

**G6 Effects: 7.**

- *Strength:* Effects are on style: stylised fire on braziers and the carried weapon flame, the hearth flare on lighting (the best of them), the thistledown fluff burst, boar dust and hearts, swing arcs, layered wake and spray on the Millrace, and ring and lunge telegraphs.
- *Weakness:* Rain is thin white streaks, hit sparks read small at phone size, and combat text stacks over the target. In a portrait fight the hot weapon, warning ring and weather compete, and water meets the valley wall in angular streaks from a low camera.
- *Evidence:* opus/shots/d-002.png, p-070.png, p-077-glide.png, p-081-boar.png, s-hush-1.png; codex/frames/49-barrel-turn.png, 61-ford-path.png, 91-burrbeard-exchange.png, 97-snuffer-fight.png

### W: Good zone, content, world

**W1 First five minutes: 7 (Opus 6, Codex 8).**

- *Strength:* The hook is clear and charming: Wren hands you a flame, three Hollow braziers wake the yard inside the first minute, and the chip, arrow and minimap point the way. A rain visitor at the shrine gives an off-path moment.
- *Weakness:* A level-1 hero walking the south side of the well-house near its east end drops into the Long Stair (levels 18 to 20) past Wren's bar: Opus died there twice inside 2.5 minutes, and the merger reproduced the drop by key input on a fresh save. The first arrow also points across water, and the first briefing holds several screens.
- *Evidence:* opus/shots/p-001-start.png, p-008-lit.png, p-023-stair.png, p-025-follow-stuck.png; opus/w9-log-full.json t 103-140; merge/m-02-east-end.png, m-03-fell-in-stair.png; codex/frames/00-spawn.png, 08-shrine-rain.png, 11-third-fire.png

**W2 Zone depth: 8.**

- *Strength:* A big zone for its range: seven surface zones and seven underground ones, a second hub below, 56 fires, 13 main chapters, 13 courses, 33 bounties, 106 secrets and 30 treasures. Both reviewers reached new terrain and new foes in both layers.
- *Weakness:* The downs and the ridge feel like big empty slopes between their content points, and later camps repeat a pack-plus-rare shape. Several chapter legs send you back over known ground for another lamp or a hand-in.
- *Evidence:* opus/shots/p-ui-map.png, d-ui-map.png, s-end-4.png; codex/frames/131-assisted-current.png, 154-quarry-entry.png, 158-drowned-entry.png, 160-barrow-combat.png, 136-zone-complete.png

**W3 Zone quests: 7 (Opus 8, Codex 7).**

- *Strength:* Thirteen chapters with real steps: wake the Hollow and the meadow, pass Burrbeard to the Great Oak, fall into the Root Halls, light the Market Hearth, wake the root lift, glide, tame a boar, then Old Hush. The writing is warm and funny, and side quests have reasons (Moss on the Washing, Tuft's Lost Acorn Hat).
- *Weakness:* Each reviewer hit a different stall in the main line: accepting a side quest steals the tracker so the next giver (Fennick) has no arrow, and the wick step waits on a random drop (one wick from six Snuffers) after the kill count is met. Some steps are only 'go here' or a kill plus a drop count.
- *Evidence:* opus/shots/p-040-teasel.png, p-041-sidequest.png, p-074-wren.png, p-ui-quests.png; codex/frames/17-quest-log.png, 85-teasel-reward.png, 86-wick-offer.png, 100-thicket-battle.png

**W4 Zone enemies: 8.**

- *Strength:* Every band has distinct types: mosslings and burrbacks, snuffers and thornhounds, gloomlings, bogtoads and mudlurks, Cobbles, Pebble Pelters and Stone Wardens, Tor Rams, glowmoths, Barrow and Road Bogles, Hushlings and the Hushling Prior. There are rares (Goldcap, Brass Snuffer) and gate elites (Burrbeard, Mother Brindle); both reviewers fought a camp in nearly every band.
- *Weakness:* Several packs pull three or four at once and low-band mobs follow far into higher zones. Late caves lean on one family per room, and the bog's first toad patrol sits by the Stepping Stones lure and killed a level-3 hero.
- *Evidence:* opus/shots/p-031-mossling.png, s-bog-2.png, s-quarry.png, s-ridge.png, s-downs.png, s-stair-2.png; codex/frames/41-goldcap-clear.png, 58-bogtoad.png, 154-quarry-combat.png..160-barrow-combat.png

**W5 Special bosses: 7.**

- *Strength:* Old Hush is a designed fight: a rest brazier before his ring, a cloak that cuts damage to 30% until you light the Cold Hearth (then double damage), snuffers sent at the hearth, a 1.4 s lunge lane and phase barks. Burrbeard and Mother Brindle get titles, boss bars and summons, and Burrbeard was beaten by hand with counters and rolls.
- *Weakness:* The hearth rule is taught by one toast, and Old Hush has 28,194 HP: Codex's level-20 exchange did 208 damage for 124 HP lost, and Opus's unaided level-20 try died, the win needing a debug HP floor and about 320 s. His defeat scene doesn't show him, and the close camera hides the hero behind his body.
- *Evidence:* opus/shots/s-brindle-1.png, s-hush-0.png, s-hush-5.png, s-hush-6-hearth.png, s-hush-8-down.png; codex/frames/90-burrbeard.png, 93-burrbeard-counter.png, 141-hush-exchange.png; codex/hush-fight.json

**W6 Combat activities: 8 (Opus 7, Codex 8).**

- *Strength:* The bounty board has Hunts and Wanted tabs with titles; the Thornring grew its hedge and started wave one when its heart was lit; the Snuffer Raid contested the yard lamp and has a fail branch (Wren relights it after you leave). Codex played the arena and the raid; Opus only accepted the raid.
- *Weakness:* The hunts are all 'kill 15 of X', and only the ring's first wave was played. The ring and raid explain themselves by text and local cues, and board targets overlap chapter targets.
- *Evidence:* opus/shots/d-bounty.png; codex/frames/12-board.png, 167-raid-start.png, 168-raid-combat.png, 170-thornring-start.png, 171-thornring-fight.png; codex/ring-fight.json, raid-fail.json

**W7 Non-combat activities: 8.**

- *Strength:* Real toys, each in its own place and asking different inputs: the thistledown glide (about 6 m/s at 6:1), boar taming by standing your ground through three charges and riding at 16.5 m/s, the root lift, the Millrace barrel run (run twice, silver with splits), the Boar Run, the Stepping Stones and the Archery Green, of 13 timed courses.
- *Weakness:* The Archery Green hands you whatever ranged weapon you carry (a kettle lobber on an archery range). The Canopy Walk start reads weakly after dark, and at the Ford the Millrace retry prompt beat the brazier and restarted the race.
- *Evidence:* opus/shots/p-077-glide.png, p-081-boar.png, p-082-ride.png, p-072-liftride.png, s-archery-4.png; codex/frames/33-boar-ride.png, 50-millrace-result.png, 53-millrace-second.png, 56-stepping-stones.png, 78-archery-result.png; codex/millrace.webm

**W8 Exploring pays: 7 (Opus 6, Codex 8).**

- *Strength:* Every named place gives a Discovered card, the map marks zones 'not yet walked', and the character sheet and end card count treasures and secrets. Codex found and opened the stile coffer, the weir coffer with scratched directions and a dewdrop on the stones line, each paying differently.
- *Weakness:* Following the main route for about 40 minutes, Opus found one secret and saw no cache hinted from the road. Codex turned back from the Great Oak's root cache on a low-visibility detour, and discovery pins have few local cues in rain.
- *Evidence:* codex/frames/30-coffer.png, 57-stones-crossing.png, 64-weir-coffer.png, 112-oak-coffer.png; opus/shots/p-010.png, d-ui-map.png, s-end-4.png

**W9 Density and flow (timed): 8 (Opus 8, Codex 7).**

- *Strength:* Both timed runs meet the anchors: Opus logged 27 notices in 15 minutes (one per 33 s), a talk about every 90 s and a set piece every 2 to 4 minutes; Codex logged 38 notices (median gap 19 s), 41 interactions and 4 set pieces (the Hollow waking at 0:59, the Millrace at 5:08, the meadow's four-light reveal at 7:59, Burrbeard at 11:10).
- *Weakness:* Gaps of 88 to 93 s came during Burrbeard retries and a snuffer grind, and interactions bunch in the yard and around fights and menus. After minute 20 there were 162 to 173 s gaps chasing thornhounds; both clocks carry some tool-pause leakage.
- *Evidence:* opus/w9-log-full.json; codex/w9-play.json, w9-tally.py, opening-observations.md; codex/frames/11-third-fire.png, 50-millrace-result.png, 93-burrbeard-counter.png

**W10 Built well, clean traversal: 5 (Opus 6, Codex 5).**

- *Strength:* The arrow routes through via points: out of the ford bowl, along the Root Halls tunnels into the market and up the Long Stair. Main roads, posts and the map give the hub, ford and first wood a usable shape, and the signed road works when taken in order.
- *Weakness:* The well-house leaves a gap that drops a fresh hero into the Long Stair past its bar (reproduced by the merger), and from inside the arrow points through the wall. Open hillsides invite direct lines that stop at unmarked grades (the Ford climb, the Canopy entrance), the kiln approach ends at a wall or bale, and the downs walls snag.
- *Evidence:* opus/shots/p-023-stair.png, p-025-follow-stuck.png, s-downs.png; merge/m-03-fell-in-stair.png; codex/frames/61-ford-path.png, 66-archery-approach.png, 67-ford-walk-corrected.png, 80-kiln-wall.png, 102-canopy-start.png

**W11 Happenings: 7.**

- *Strength:* Snuffers put out lit braziers and the land loses its colour (the Thicket-edge fire went out within a second of lighting). The Snuffer Raid has a fail branch, rain fronts and a rain visitor arrive unbidden, and the mist's return is a big signal in the late chapter.
- *Weakness:* The raid's first notice is a local banner and toast and its clock is hidden. Neither reviewer saw a field happening signalled from afar or a timer run down.
- *Evidence:* opus/shots/s-downs.png; opus/w9-log-full.json fireSnuffed t 501, 723, 1460; codex/frames/08-shrine-rain.png, 135-assisted-mistfall.png, 167-raid-start.png, 169-raid-retreat.png

**W12 Own pillars, signature: 8 (Opus 9, Codex 8).**

- *Strength:* The pillars hold in play: carry a flame, light the fires and wake a sketched world into colour, from the first brazier to the end card ('Morning, all the way down.'). The flame is also a weapon buff and a key (it wakes the root lift and bares Old Hush), and the Millrace makes the mill usable ground.
- *Weakness:* Lighting and relighting similar objectives makes some acts feel familiar, and the underground zones wake less visibly than the surface. The route language gets lost on foggy approaches and at cave mouths.
- *Evidence:* opus/shots/p-008-lit.png, p-082-ride.png, p-070.png, s-hush-6-hearth.png, s-end-4.png; codex/frames/11-third-fire.png, 48-barrel-run.png, 136-zone-complete.png

### M: Good and fun MMO

**M1 Feels alive: 7.**

- *Strength:* Named adventurers with levels (Lightfoot 1, Juniper Quickthorn 12, Hazel Thimble 4) cross the yard and thicket, bark overhead and react in chat to the braziers you lit. Zone chat answers you, Snuffers raid fires while you are elsewhere, and rain and a spirit arrive unbidden.
- *Weakness:* The adventurers are scripted, few walk the roads, and their lines repeat over a long look. Most NPCs stand at their posts, and there is no lasting player presence.
- *Evidence:* opus/shots/p-029-mill.png, d-chat2.png; codex/frames/06-shrine-approach.png, 22-chat-reply.png, 96-snuffer-approach.png, 98-thicket-fork.png

**M2 Levels, bands, con colours: 7.**

- *Strength:* Bands are clear on the map index ('Levels 5 to 8') and on givers ('Drover, levels 7-12'); plates show coloured levels and level-gated quests are greyed with 'Level 5'. The first Burrback pack took a fresh hero to level 2.
- *Weakness:* Most XP comes from quests, discoveries and courses (a level-1 mossling gives 1 xp, a level-7 bogtoad 34), so it is hard to tell where a level came from. The room's own notes say gates sit a level short, and both later level curves were assisted.
- *Evidence:* opus/shots/l-ui-map.png, p-041-sidequest.png, s-brindle-3.png; codex/frames/18-map-portrait.png, 38-meadow-restart.png, 84-teasel-dialogue.png

**M3 A hub: 8.**

- *Strength:* The Hollow has Wren, Granny Teasel, Marigold's cart, Maeve's kiln, Osier's baskets, the stable, the drover, the inn and the bounty board; the Lantern Market is a second hub underground with its own elder and lift keeper. The vendors take distinct resources for useful upgrades.
- *Weakness:* Several Hollow NPCs clump by the gate brazier, so prompts and plates fight for the spot. The nearest path to Maeve ended at a wall or bale, and the split vendors' doors don't read from the yard.
- *Evidence:* opus/shots/p-040-teasel.png, p-042-marigold.png, p-043-maeve.png, l-001-market.png, d-bounty.png; codex/frames/12-board.png, 15-vendor-dialogue.png, 80-kiln-wall.png, 118-basket-stock.png

**M4 Quests, chat, shops as systems: 7 (Opus 7, Codex 8).**

- *Strength:* Accept, track, progress, turn in and reward worked through four chapters by hand. A cake was bought and sold, the staff upgraded and the pack raised from 12 to 16 slots through three vendor screens, and chat quick replies got NPC answers.
- *Weakness:* Accepting a side quest steals the tracker from the main chapter, and a full pack sells loot on the spot with a toast. The root-lift prompt shows only within about a metre of the platform's centre, and Enter or a number key goes to a stale talk menu before chat.
- *Evidence:* opus/shots/p-ui-shop.png, p-ui-shop-sell.png, d-chat2.png, p-071-lift.png; codex/frames/16-wren-return.png, 17-quest-log.png, 20-shop-sell.png, 82-upgraded-staff.png, 119-basket-upgrade.png

**M5 Loot and economy: 7 (Opus 7, Codex 8).**

- *Strength:* Brass acorns have real sinks: kiln upgrades (acorns plus oddments; a +12% staff was bought early), level-unlocked weapons, a bag upgrade and mending after death (5 to 182 acorns). Tuft's trinkets give collectibles a second use.
- *Weakness:* The 12-slot bag fills by chapter 3, and from then on both reviewers' HUDs carried 'Pack full! Sold...' toasts. Drops are mostly crafting oddments, and quest items share a low-chance drop loop with sellables.
- *Evidence:* opus/shots/p-ui-kiln.png, p-ui-bag.png, p-ui-shop.png; codex/frames/30-coffer.png, 81-kiln-stock.png, 82-upgraded-staff.png, 119-basket-upgrade.png, 171-thornring-fight.png

**M6 Core loop: 7.**

- *Strength:* Fight, level, unlock a weapon (axe at 4, longbow at 6) and push into the next band. By minute 15 Codex had two chapters, level 4, Burrbeard down, a better staff and a bigger pack; Opus's 15 minutes ended on the Great Oak and the fall into the Root Halls, and 25 on the boar.
- *Weakness:* Opus's hand-run hero died six times in 25 minutes, to packs of three or four and the stair hole, and HP refills slowly outside fights. The wick drop stalls the beat after the kill count is met.
- *Evidence:* opus/w9-log-full.json playerDied events; opus/shots/p-054-burr-after.png; codex/frames/50-millrace-result.png, 85-teasel-reward.png, 93-burrbeard-counter.png, 100-thicket-battle.png

**M7 Combat is fun and fair: 6 (Opus 6, Codex 7).**

- *Strength:* There are telegraph rings, windups and stagger, a dodge roll and a counter window ('It missed and is open: every blow lands double'). Rolling through a Burrback and countering Burrbeard felt deliberate, an off-screen red arc showed in the Hushling exchange, and rams, wardens and moths vary the fights.
- *Weakness:* Both reviewers broke the two-attacker rule in play: Burrbeard plus three mosslings, bogles four at a time, three windup or attack states at once in staged camps and four among the glowmoths. Road Bogles attack from outside the default camera (media lane), foes stand under the thumb cluster in portrait, and Mother Brindle (level 7) beat a level-8 hero twice.
- *Evidence:* opus/shots/p-053-burr-fight.png, s-downs.png, p-062.png, s-brindle-3.png, s-brindle-4.png; codex/frames/36-meadow-fight.png, 93-burrbeard-counter.png, 143-deep-combat.png; codex/155-ridge-fight.json, 159-glowworm-fight.json; codex/burrbeard.webm

**M8 Movement and mounts: 8 (Opus 8, Codex 7).**

- *Strength:* Movement is quick and varied: sprint, a double-jump thistledown glide, swimming, stone hops, the boar at 16.5 m/s whistled from anywhere, the root lift and the Millrace barrel. The barrel and the boar turn differently, and a hold stops the boar.
- *Weakness:* The glide trigger (jump again in mid-air) is taught only by a toast, and holding jump does nothing. The Boar Run doesn't lead you back to a missed gate, and the canopy foot and weir bank have narrow approaches where forward input stalls.
- *Evidence:* opus/shots/p-077-glide.png, p-082-ride.png, p-072-liftride.png; codex/frames/33-boar-ride.png, 34-boar-gates.png, 48-barrel-run.png, 57-stones-crossing.png; codex/boar.webm, millrace.webm

**M9 Camera (the camera rule (third person, first person while the bow is drawn)): 7.**

- *Strength:* The camera rule (third person, first person while the bow is drawn) is met in play: drawing the sling, longbow or kettle switches to first person with a viewmodel and crosshair, and stowing returns to third person. On desktop R enters aim and a right click from a locked cursor puts it away.
- *Weakness:* The swap clips through the hero's head and shows body and viewmodel together for a frame. With a free cursor the first right click goes to pointer lock, so the toggle needs an extra input.
- *Evidence:* opus/shots/p-046-draw-a.png, p-047-draw-b.png, p-050-sling.png; codex/frames/70-archery-aim.png, 99-sling-drawn.png, 130-desktop-ranged.png, 174-rmb-once.png, 175-rmb-twice.png; codex/desktop-rmb-sequence.jsonl

**M10 Audio coverage (sound `?`): 8.**

- *Strength:* Coverage is broad: a generative folk score with pieces for all 14 zones plus combat, boss, night, mist, hub, explore and under; about 79 SFX across action, creature and world; ambience beds with timed events (birds, owls, frogs, hammers, drips); discovery and victory stingers; four volume sliders.
- *Weakness:* Neither reviewer can hear it, so the sound itself stays `?` until Jake listens. Every sound is synthesised, with no recorded audio, and the mix and the audibility of warnings are unknown.
- *Evidence:* src/audio/music.ts, ambience.ts, sfx-*.ts, stingers.ts (at the SHA); opus/shots/p-069-burdock.png (settings)

**M11 World systems and return: 8.**

- *Strength:* Day turned to night with rain inside one run. Reasons to return: 13 course medals and personal bests, 33 bounties, 106 secrets, 30 treasures, kiln upgrades, endgame quests (every fire, gold medals, bounties) on the end card, and Keep playing.
- *Weakness:* Night is dark enough on the meadow to hide the path. Some progress sits behind tier-gated materials, and repeats pay only a little after the first reward.
- *Evidence:* opus/shots/p-073-lifttop.png, p-075-after-ch4.png, s-end-4.png; codex/frames/35-course-result.png, 53-millrace-second.png, 81-kiln-stock.png, 116-gate-at-night.png, 137-keep-playing.png

**M12 Verdict: play another zone?: 7 (Opus 7, Codex 8).**

- *Strength:* Yes: the wake mechanic, the toys and a village whose lights change the view you come home to make both reviewers want another zone, and the end card and Keep playing follow through.
- *Weakness:* Neither reviewer beat Old Hush unassisted (Opus's unaided level-20 try died; Codex's harness struck the last blow). The stair hole, packs of three or four, Mother Brindle and the wick wait would sour a first evening.
- *Evidence:* opus/shots/s-end-4.png, s-hush-death.png; codex/frames/11-third-fire.png, 50-millrace-result.png, 141-hush-exchange.png, 136-zone-complete.png, 137-keep-playing.png

### A: Well animated, well detailed

**A1 Hero model: 7.**

- *Strength:* A gnome-hatted lamplighter with a red scarf and long coat reads on paper white and on green. Every weapon shows on his back and in his hand, and the bow and sling give coherent first-person arms.
- *Weakness:* He is chunky low-poly up close and simpler than the best props, and cloth and hand details vanish at follow-camera scale. The greatsword is held oddly flat.
- *Evidence:* opus/shots/p-001-start.png, s-ridge.png, s-hush-1.png; codex/frames/00-spawn.png, 70-archery-aim.png, 99-sling-drawn.png

**A2 Hero motion: 7 (Opus 6, Codex 7).**

- *Strength:* Walk and run show clear stride changes, the swim and ledge jump read their contact, and there are distinct glide (arms up on the seed head), riding, swinging and kindling poses. On the boar the rider banks and compresses over changes in grade (Codex's clip).
- *Weakness:* At the Ford bank and shallow yard walls the hero slides or steps with little progress, and he walked through Wren on approach. Opus judged from stills only.
- *Evidence:* codex/boar.webm; codex/frames/33-boar-ride.png, 61-ford-path.png, 80-kiln-wall.png; opus/shots/p-003-wren.png, p-077-glide.png, p-082-ride.png

**A3 Combat animations: 7 (Opus 6, Codex 7).**

- *Strength:* The staff has a long heavy release, a good hit holds a beat and sends a reaction, and the bow has its own charge and release. Swing arcs, hit-stop and camera shake are wired in, and 'Dodged' pops and damage numbers read (Codex's meadow and Burrbeard clips).
- *Weakness:* Light cuts share timing and read light at phone size, and feedback piles onto one patch in a pack. Enemies puff out rather than play a death.
- *Evidence:* codex/meadow-combat.webm, burrbeard.webm; codex/frames/36-meadow-fight.png, 73-archery-hit.png, 93-burrbeard-counter.png; opus/shots/p-032-fight.png, s-hush-4.png

**A4 Enemy models: 8.**

- *Strength:* Every type has its own on-style silhouette: the round bogtoad, the stacked-stone Cobble, the rune-menhir Stone Warden, the woolly Tor Ram, the glowmoth, the sheet-ghost bogles and the candle-crowned Old Hush. Burrbeard's scale reads before his name does.
- *Weakness:* The mudlurk and bogtoad share one round amphibian body, and Hushlings repeat Old Hush smaller. Old Hush lost his material for one frame (flat brown), and low light loses small details.
- *Evidence:* opus/shots/s-bog-2.png, s-quarry.png, s-ridge.png, s-downs.png, s-hush-1.png, s-hush-2.png; codex/frames/58-bogtoad.png, 90-burrbeard.png, 154-quarry-entry.png, 156-downs-entry.png, 158-drowned-combat.png

**A5 Enemy animations: 7 (Opus 6, Codex 7).**

- *Strength:* The states are rich (windup, attack, recover, strafe, stagger, return): Burrbacks roll, bogtoads draw back before a leap or tongue, Burrbeard has a hit recovery, and Tor Ram, glowmoth and Hushling patterns read over a few cycles. Old Hush vanishes, lunges and cloaks.
- *Weakness:* Windups are hard to read at phone size and 30 fps, and stagger and retreat blur with the camera close to a pack. In the media lane's staged takes mudlurks stay down in the mud (Codex's played mudlurk did surface).
- *Evidence:* codex/bog-combat.webm; codex/frames/58-bogtoad.png, 155-ridge-combat.png, 158-drowned-combat.png, 159-glowworm-combat.png; codex/155-ridge-fight.json; opus/shots/s-hush-4.png

**A6 NPC models: 6.**

- *Strength:* Wren's orange, Elder Rootwhistle's beard and crown, Marigold's cart, Teasel's headscarf and little Tuft give the core conversations their own faces.
- *Weakness:* Granny Teasel and Fennick share one body, robe and hat, and the epilogue cut to the same figure for both lines. Faces are simple and repeat, and Teasel's reward close-up shows her boots floating against her skirt.
- *Evidence:* opus/shots/l-002.png, s-end-1.png, s-end-2.png; codex/frames/03-wren.png, 15-vendor-dialogue.png, 85-teasel-reward.png

**A7 NPC animations: 5 (Opus 5, Codex 6).**

- *Strength:* Folk turn to talk, some walk a round and bark (Hazel Thimble; named travellers crossing the yard), and the talk camera gives Wren and Maeve room for a gesture.
- *Weakness:* Most stand still at their posts and move little during long lines, and the seated reward pose looks disconnected. The epilogue reuses one shot for different speakers.
- *Evidence:* codex/frames/03-wren.png, 80-maeve.png, 85-teasel-reward.png, 120-night-orbit-north.png; opus/shots/d-chat2.png, s-end-1.png, s-end-2.png

**A8 Mounts and creatures: 8 (Opus 8, Codex 7).**

- *Strength:* The boar is the best-animated thing in the zone: it grazes, notices, backs off, paws, charges, skids, sniffs and shows hearts, and wears a saddle and packs once tamed. Ridden, it banks into curves, and the wild and loaner boars read as kin.
- *Weakness:* The ride starts in a stiff steady pose, and small creatures have a short range of poses.
- *Evidence:* opus/shots/p-081-boar.png, p-082-ride.png; codex/frames/31-boar-approach.png, 33-boar-ride.png, 34-boar-gates.png; codex/boar.webm

### U: UI and HUD

**U1 Title screen: 8.**

- *Strength:* 'A Lamplighter's Morning - Mossgate Hollow' over the sleeping pencil Hollow, with a drifting camera, sets the tone at once. One input takes the camera behind the hero with Wren's bearing ready.
- *Weakness:* The phone shows 'Click or press a key to begin', mouse wording that wraps to two lines at 402 px.
- *Evidence:* opus/shots/p-title.png; codex/frames/title-portrait.png, 00-spawn.png

**U2 Loading screen: 8.**

- *Strength:* A parchment card with a lore line, painted pond art that matches the title camera, and a 'Lighting the lamps' bar with stages ('Setting the stones').
- *Weakness:* It is short and the same each time, with one tip at a time.
- *Evidence:* opus/shots/p-loading.png; codex/frames/loading-portrait.png

**U3 HUD minimal: 6 (Opus 6, Codex 7).**

- *Strength:* One quest chip, an arrow with distance, a minimap, and HP that fades out of combat. Context swaps the buttons (boar, a course's Give up), and the attack button keeps its spot from staff to aim.
- *Weakness:* The fingerpost and prompt plates sit mid-screen over the marker, and loot lines stack three deep under 'Pack full! Sold...' toasts. Burrbeard's frames stack title, banner, health and barks, and in portrait foes and plates sit under the thumb cluster.
- *Evidence:* opus/shots/p-012.png, p-062.png, s-downs.png, s-archery-2.png; codex/frames/90-burrbeard.png, 124-landscape-rest.png, 171-thornring-fight.png

**U4 Phone HUD: ?.**

- *Strength:* Measured at 402x874 (CSS px): attack 84, jump, dodge and skill 60, swap 50, mount 52, flame item 64, minimap 96 at top right; six or seven thumb buttons in a fight, all above 44. At 874x402 the minimap moves top left, the cluster bottom right, with a 94 px primary and a 54 px smallest button.
- *Weakness:* The landscape primary is about 23% of the height against the 18% anchor. In portrait foes and plates sit under the cluster, the talk box covers the lower 30%, and in landscape its top crosses the speaker's chin (media lane). Touch feel and the real safe area need a phone, so `?`.
- *Evidence:* opus/shots/p-062.png, l-001-market.png; codex/hud-portrait-aim.json, hud-landscape-rest.json, hud-landscape-aim.json; codex/frames/124-landscape-rest.png, 125-landscape-aim.png

**U5 Desktop HUD: 6 (Opus 5, Codex 7).**

- *Strength:* The desktop HUD is clean: the minimap with a zone line, the quest chip, a book icon, and a real keyed action bar (LMB, RMB, Q, R, Space, Shift and item slots) while the weapon is out. A gear swap shows the full first-person crosshair.
- *Weakness:* It is not a full MMO HUD: no target frame beyond boss bars, no party frame, and the bar goes away out of combat. A 'Click to return' pointer-lock chip takes the top centre.
- *Evidence:* codex/frames/128-desktop-hud.png, 130-desktop-ranged.png; codex/hud-desktop.json; opus/shots/d-001-market.png, d-chat2.png

**U6 Minimap: 8 (Opus 8, Codex 7).**

- *Strength:* A painted parchment disc with paths, lit and cold fires, red foe dots, the hero's heading, a level badge for the band, the goal ring, edge arrows and water edges.
- *Weakness:* At night the disc is very bright on a dark screen. Dots overlap in the busy first yard where Wren and a brazier coincide, and in the Thicket the arrow says more than the disc about which rise to take.
- *Evidence:* opus/shots/p-062.png, p-080.png, s-quarry.png; codex/frames/00-spawn.png, 58-bogtoad.png, 98-thicket-fork.png

**U7 Zone map (cap 8): 8.**

- *Strength:* Two tabs (the hills, and under the hills), a zone index with level bands and fire counts, fog ('not yet walked'), pins, a legend, zoom and re-centre. Both reviewers planned routes from it. Capped at 8 for a single-zone room.
- *Weakness:* The underground map is a schematic of blobs, with few elevation cues where routes pass over each other.
- *Evidence:* opus/shots/p-ui-map.png, l-ui-map.png, d-ui-map.png; codex/frames/18-map-portrait.png, 126-landscape-map.png, 127-landscape-under-map.png

**U8 Character, inventory: 7.**

- *Strength:* You, Weapons and Trinkets tabs, wearable titles, plain-word 'How you fare' stats, the morning % and fires lit, the boar and time played. Items say what they heal and sell for, and the basket shop shows the capacity change and price.
- *Weakness:* The bag is 12 bare slots and fills fast, and stats are text rows rather than gear on a figure. Detail competes for list space in portrait.
- *Evidence:* opus/shots/d-ui-char.png, l-ui-char.png, p-ui-bag.png; codex/frames/23-character.png, 24-pack.png, 118-basket-stock.png

**U9 Quest HUD and log: 7.**

- *Strength:* The chip always names the next step with counters ('Beat 8 Hushlings 3/8'); the log groups chapters with steps, rewards and track state; the HUD turned to the hand-in when the fourth meadow fire was lit.
- *Weakness:* The tracker jumps to a newly accepted side quest, and the chip alternates its counters and hides the other one. One chip read 'Hush Old Hush', and 'Light the Cold Hearth with the last ember' completes with no new act if the hearth was lit in the fight.
- *Evidence:* opus/shots/p-ui-quests.png, d-ui-quests.png, s-hush-5.png; codex/frames/17-quest-log.png, 69-green-brazier.png, 100-thicket-battle.png

**U10 Chat and shop UI: 7 (Opus 8, Codex 7).**

- *Strength:* Chat is light: a badge opens a readable sheet of six quick replies on number keys, Esc closes and Wave posts at once. The shop's buy and sell tabs keep price and purse in view, grey out level-locked weapons, and sell one in a tap.
- *Weakness:* Quick replies cover broad intents only (no free text, by design), and reply keys go to an open dialogue first. Shop lists are long on a phone.
- *Evidence:* opus/shots/d-chat2.png, p-ui-shop.png, p-ui-shop-sell.png; codex/frames/19-shop-portrait.png, 20-shop-sell.png, 22-chat-reply.png

**U11 Hints once, no dev chrome: 6 (Opus 6, Codex 7).**

- *Strength:* Walk, look, talk, roll, bow, glide and boar hints appear once, when the action is first needed, and there is no dev chrome in the player's HUD.
- *Weakness:* The phone shows mouse wording ('Click or press a key') and a mouse page shows 'Drag on the right...'. Old Hush's rule lives in one toast, and the desktop key strip and recovery cue pile up while you regain the camera.
- *Evidence:* opus/shots/p-title.png, p-076.png; opus/w9-log-full.json t 1898; codex/frames/02-wren-prompt.png, 32-boar-course.png, 128-desktop-hud.png

### P: Polished, no slop

**P1 No placeholder: 8.**

- *Strength:* No grey blocks, grid floors or stand-ins anywhere either reviewer walked or fought; it is authored down to posts, roofs, little fires and course flags, and even unwoken land has an intended paper look.
- *Weakness:* Some cave floors are one repeated contour texture, close banks look unpainted when they fill the view, and course hoops and big labels stand out from the storybook forms.
- *Evidence:* opus/shots/s-hush-0.png, p-064.png; codex/frames/27-stile.png, 55-bog-reeds.png, 102-canopy-start.png

**P2 No slop: 7.**

- *Strength:* One style from title to gear (ink, parchment panels, flame colours), writing on tone throughout, and scenery that sits on its paths.
- *Weakness:* Mother Brindle's title is 'the Bramble Bitch' (src/data/roster.ts:94), on her boss bar in a Totoro-soft game. Teasel and Fennick are clones, a kettle goes on the archery range, and the seated reward pose and flat shadow patches look unfinished.
- *Evidence:* opus/shots/s-brindle-1.png, s-end-1.png, s-end-2.png, s-archery-4.png; codex/frames/85-teasel-reward.png

**P3 Every m2 polished: 6.**

- *Strength:* The places stood in hold up (the market, the Hollow, the quarry, the green); a full night orbit at the Hollow pond kept roof line, wet ground, lane and light; the mill holds from the water.
- *Weakness:* Close field angles at the weir and the canopy show slab forms, and the Cold Hearth floor and downs slopes are thin. The gap between a framed approach and an off-road close-up is still large.
- *Evidence:* opus/shots/s-hush-0.png, s-downs.png; codex/frames/61-ford-path.png, 102-canopy-start.png, 120-night-orbit-north.png..123-night-orbit-east.png

**P4 Physics, collisions: 6.**

- *Strength:* The boar's charge and skid, the glide, the lift, swimming, stone hops and the barrel through its falls all behave and hand back to foot cleanly; nothing floated.
- *Weakness:* The hero walks into NPCs (Wren), and the camera and hero clip inside Old Hush. He snags on downs walls, the Ford climb and the kiln approach, and tight banks show clipped water and terrain at the follow camera.
- *Evidence:* opus/shots/p-003-wren.png, s-hush-2.png, s-downs.png; codex/frames/48-barrel-run.png, 61-ford-path.png, 80-kiln-wall.png, 106-canopy-climb.png

**P5 Stability, no falls: 6 (Opus 5, Codex 7).**

- *Strength:* No console errors in about 40 minutes of Opus's play, and 881 tests pass (1 skipped) in both runs. Death and restart, a cave restart, a scene reload, the end card and Keep playing all recovered.
- *Weakness:* A level-1 hero falls past Wren's bar into the level 18-20 Long Stair: the merger reproduced it on a fresh save by key input, (27.9, -10) to (28.8, -9) dropping y 235.8 to 230.4 into zone 'deep' with three level-18 Hushlings about 18 m off. It is not a soft lock (walking up the stair and out the door worked), but it killed Opus twice.
- *Evidence:* merge/m-02-east-end.png, m-03-fell-in-stair.png; opus/shots/p-023-stair.png, p-025-follow-stuck.png; opus/vitest.log; codex/frames/59-death.png, 60-respawn.png, 137-keep-playing.png; codex/browser-errors.log

**P6 Frame rate: ?.**

- *Strength:* Portrait 402x874 in the Hollow, headless at the 30 fps cap: Opus measured median 33.3 ms, p95 33.4, max 50 over 149 frames, 493 draws and 1.71 M triangles; Codex measured median 33.3 ms, 462 draws and about 2.02 M triangles in rain.
- *Weakness:* Codex's landscape sample ran about 50 ms median under shared load with 538 draws. A loaded MacBook's headless browser says nothing about a phone, so `?`.
- *Evidence:* codex/perf-portrait.json, perf-landscape.json; Opus's numbers in its draft

**P7 Sanity check of done: 7 (Opus 6, Codex 8).**

- *Strength:* All three parts were seen, one boosted: Codex's fresh level-1 save went to level 4 by hand, then the room's own route harness carried it through the other 11 chapters to Old Hush's kill, Zone Complete and Keep playing (79 checks, 0 failures). Death and restart work ('You wake by the Ford Brazier. The mending cost 5 acorns.'), and the end card lists time, level, fires, medals, bounties and secrets.
- *Weakness:* Nobody beat Old Hush unassisted: the harness used teleports, invulnerability and Game.strike for the last blow, and Opus's level-20 forged save died until a debug HP floor. Opus's hand run reached chapter 5 of 13 at level 8, and death is a toast, not a screen.
- *Evidence:* codex/story-clean.jsonl; codex/frames/00-spawn.png, 59-death.png, 60-respawn.png, 136-zone-complete.png, 137-keep-playing.png; opus/shots/p-054-burr-after.png, s-hush-death.png, s-end-4.png

## W9 timings

Both are fresh runs from first control, timed on the game clock with
tool pauses left out as far as each tool allowed (about +-10%).

| Run, first 15 min | Notices | Per notice | Longest gap | Talks/acts |
|-------------------|--------:|-----------:|------------:|-----------:|
| Opus              |      27 |       33 s |        93 s | every 90 s |
| Codex             |      38 |       24 s |        78 s |  41 (22 s) |

| Set piece (game clock)          |  Opus (s) | Codex (m:s) |
|---------------------------------|----------:|------------:|
| Hollow wakes (third brazier)    |        42 |        0:59 |
| Millrace descent, silver        |         - |        5:08 |
| Meadow wakes (four lights)      |       268 |        7:59 |
| Burrbeard                       |   366-483 |       11:10 |
| Great Oak brazier scene         |       631 |           - |
| Fall into the Root Halls        |       755 |           - |
| Lantern Market, Market Hearth   |  978-1012 |           - |
| Root lift wakes and rises       | 1063-1092 |           - |
| First glide                     |      1225 |           - |
| Boar tamed                      |      1493 |           - |

Opus's longest gaps after minute 15 (162 and 173 s, 1235-1396 s) were
walks and fights with no new place while chasing thornhounds after a
death. Codex's set pieces came every 3 to 4 minutes, faster than the
5 to 15 minute anchor.

## Top 5 strengths

1. Waking the sketch into colour: a carried flame lights the braziers and the pencil world turns to watercolour, from the first minute to the end card; the flame is also a weapon buff and a key (root lift, Old Hush's cloak).
2. Traversal toys that feel good and differ: the thistledown glide, boar taming by standing your ground and riding at 16.5 m/s, the root lift, the Millrace barrel run with splits and medals, and 13 timed courses.
3. Quest shape and writing: 13 chapters with real set pieces and warm, funny NPC lines, side quests with reasons, and a hub whose vendors turn the first fights into visible upgrades.
4. Enemies that act on the world: Snuffers put out fires and the land loses colour, the Snuffer Raid has a fail branch, and every band has its own on-style silhouettes, rares and gate elites.
5. Breadth and return: 14 zones above and below, a second hub, the Thornring, 33 bounties, 106 secrets, endgame quests, a zone map with fog and bands, and a 'zone complete' card with Keep playing.

## Top 10 gaps

Ranked by how much fixing each would raise W and M.

1. The Long Stair hole: a level-1 hero walking south of the well-house falls past Wren's bar into the level 18-20 stair (reproduced); inside, the arrow points through the wall (W1, W10, P5).
2. Fights break the two-attacker rule: Burrbeard plus three, bogles in fours, three or four windups at once, Road Bogles off screen, and Mother Brindle beating an on-level hero (M7, M6, W4).
3. Old Hush's length and teaching: 28,194 HP, the hearth rule in one toast, and neither reviewer could beat him unassisted (W5, M12, P7).
4. Main-line stalls: a side quest steals the tracker from the next chapter, and the wick step waits on a random drop after the kill count (W3, U9, M6).
5. Camera in fights and payoff scenes: canopy filling the Brindle fight, the camera inside Old Hush, defeat scenes framing a rock or grass (G4, M7).
6. Grades that read only from above: the Ford climb, the Canopy Walk start and the kiln yard stop forward input with no marked way round (W10, W7, M8).
7. The 12-slot bag: it fills by chapter 3 and then auto-sells with 'Pack full!' toasts that stack with loot lines all session (M5, U3).
8. Portrait overlap and clutter: foes and plates under the thumb cluster, mid-screen fingerposts and prompt cards, stacked fight banners (U3, M7).
9. Prompt conflicts: the Millrace retry beats the Ford brazier and restarts the race; Burrbeard's defeat talk starts while his adds still move (W7, W5).
10. Exploration payoff is not visible from the road, and happenings are only local banners with hidden clocks (W8, W11).

## Fix first

- Broken mechanic: the well-house gap. South of the well-house near its east end (about x 27-29, z -9 to -11) the Long Stair's open cut lets a fresh hero drop into zone `deep` past the bar (`src/game/stairbar.ts`; `WELL = [18.5, -4]` and the mouth's OPEN depth in `src/world/under.ts`). Reproduced at (28.8, -9).
- Broken mechanic: accepting a side quest takes the tracker from the main chapter, leaving the next giver unmarked.
- Broken mechanic: at the Ford the Millrace retry prompt beats the brazier and restarts the race.
- Broken mechanic: Burrbeard's defeat dialogue takes control while his adds still move.
- Tone bug: `src/data/roster.ts:94`, Mother Brindle's title 'the Bramble Bitch', shown on her boss bar.
- No P row scored 0-2.

## Verdict

Mossgate Hollow at round 2 is a charming, coherent zone near the bar for a fun MMO zone. Its signature, carrying a flame to wake a pencil-sketched world into watercolour, is the quest itself from the first brazier to the end card, and its toys (the glide, boar taming and riding, the root lift, the Millrace and 13 courses) make it more than a fight loop; both blind reviewers would play another zone. What stops it is fairness and flow, not looks: a hole by the well-house drops a level-1 hero into the level 18-20 stair at minute two, fights pile on three or four foes with elites that beat an on-level hero and a 28k-HP final boss neither reviewer beat unassisted, and the main line stalls on a stolen tracker and a random wick drop. Close the hole, cap the packs, tune Old Hush and frame the boss scenes, and this is a solid 7.5.

## Launch

The reviewers played a copy of this repo at `f985a3c` (`git archive`
into a scratch folder, an install there, then `npx vite` on a free
port), at 402x874 portrait with touch and on desktop.

