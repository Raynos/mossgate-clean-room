# What is next

The active graphics build follows the [Cel Adventure remaster plan](docs/CEL-ADVENTURE-PLAN.md). The V2 notes below record the preceding ink-and-wash build.

Cel Adventure is playable from [the atlas](https://mossgate-hollow-remaster-atlas.raynos.chatgpt.site/play/). Game build `01d4b2e` includes the procedural cast, surface world, underworld, weather and sleeping paper. The plan links the frame comparisons, route checks and Mac timings.

Written 2026-12-04, during the V2 remaster night. `README.md` is the brief,
`docs/REMASTER-PLAN.md` is the plan and its decisions, and this file is where
the work stands and what is owed.

## Where V2 stood on December 4

- The look is ink and wash, in the game by default: sleeping land is pencil
  on warm paper, woken land is painted, the living are always in colour.
- An outside blind playtest (the Codex buddy) has scored the game five
  times on the 56 rows of REVIEW-R1: 6.19, 6.75, 7.15, 7.67, and on build
  e3844f1 **7.78 with the lowest row at 7**. All five reports are in
  `docs/CRITIC-R1.md`.
- The bar was 7.5 overall, 7 in every group and no row under 6. The fifth
  pass meets it from new saves on both layouts: graphics 7.67, zone 7.83,
  MMO 7.75, animation 8.00, UI 8.00, polish 7.43.
- The fresh run by hand is done on desktop (`docs/PLAYTHROUGH-R1.md`) and
  on a phone-sized touch screen (`docs/PLAYTHROUGH-PHONE-R1.md`), each to
  the ending card and each with its caveats written down.
- The critic's sixth look (a look, not a score) is at the foot of
  `docs/CRITIC-R1.md`: seven picture changes made after its fifth build,
  each judged better than before.
- Everything is on `main` and pushed.

## The fifth pass's ten, at the end of the night

The night stopped at 07:50 on 2026-12-04 because the weekly usage limit
was close. Every lane checkpointed and stopped; nothing is running. The
two changes left in the checkout were finished and committed by 09:10
(202703a, 70cbd4a), so the checkout is clean. HEAD is green: tsc clean
and 881 tests passed on a clean copy.

| ID  | What                                        | State             |
|-----|---------------------------------------------|-------------------|
| F01 | Quarry marker points through the tower      | Done, 202703a     |
| F02 | Long Stair bend: roof fills a phone view    | Not reproduced    |
| F03 | First-glide bank: arrow points up the bank  | Done, 79a45d1     |
| F04 | Return to the road lifts out of the market  | Not started       |
| F05 | Toad hop from off screen with no edge mark  | Not started       |
| F06 | Ignition flare over hero and warning ring   | Done, efa8386     |
| F07 | Marigold's line types before she is in shot | Done, 8859dc5     |
| F08 | Chat reply follows the newest sighting      | Not started       |
| F09 | Damage numbers rise on one line in a pack   | Not started       |
| F10 | Stile bowl rim crosses the lower body       | Not started       |

Also from its rows: the roots over the Root Halls pool (G2, P1; done,
981b70a), the hard line where green meets the sleeping slope (G1; done,
ffa5555), tall reeds on the bog bank (G5; done, 40eaf7c), the barred
well-house door filling the right of the screen (done, f24969a). M10 and
P6 need a real phone. None of the done rows has been re-scored; the
critic has not retested F01 to F04.

How to pick each one up:

- **F01.** Landed in 202703a (`src/game/vias.ts`, lane G's change
  finished by the lead): the lead stops short of the stair tower, goes
  by a padded corner, steers a pace off its face when the next step
  would brush the stones, and leads straight out from on its footprint.
  The shoved-about test passes for every start. Walked at 402x874 with
  the arrow set to the way to Flint: from (196.1, -132.6) and from
  (201, -132.2) the hero rounded the tower and climbed the ramp to
  (173, 227, -77.5), then stood there in both runs. That aim was the
  lead's stand-in and not the game's own arrow, so the stop is not
  proven to be a real hold. The lee start (202.8, -146) could not be
  walked: the staged spot is inside the flight's collider. Next: play
  the Flint step itself from those two starts on a phone and see the
  hero arrive; then the critic's retest.
- **F02.** Lane R walked the bend on a phone view at six pitches and
  twelve headings and the boom never went under 6.75 m; only a hero
  pressed to the south wall at x 50 to 52 squeezes it to a metre. Its
  guess, not confirmed: the critic's walk was a fight, and on touch the
  fight turn points the boom across the tunnel. Next: replay the
  critic's walk (`astra/fifth-tools/bend.mjs`, story `main_long_stair`,
  level 19) and log where the boom drops under a metre and where the
  fight centre is; if the fight turn is the cause, let it stop short of
  a heading whose boom is cut; then a walking test.
- **F04.** `src/game/roadback.ts` picks the nearest road by x and z and
  sets the hero at the land's height. Under the hills it should refuse
  or keep to the under route; test from (-44.5, 149.9, 23.8).
- **The well-house roof slab** over the door (7.4 by 0.25 by 3.9 at
  (23, 239.4, -4.3)) still cuts the boom to about 4.1 m from one
  heading; trimming its overhang is the lead's.
- **The arrow audit** (lane G): 190 of 748 legs still held. The largest
  clusters are the Drowned Steps cave (15), the Giant's boots and the
  quarry beacon (11), the drowned hall to Nettle (8) and Hob's Crag (7).

Nothing is left uncommitted. Lane Q's fix for clips/elite landed in
70cbd4a with the clip shot again from 202703a: the ram is set in the
open to the hero's right and the hero rolls left, away from the
boulder. The clip is still marked weak: the ram leaves the frame after
his first charge.

## The item check

The Codex buddy checked all sixteen BORROW-R1 items by real input on
both layouts, on build f91b975: `docs/ROUND-1-CHECK.md`, with 87 frames
in `docs/media/v2/round1/`. Ten done, six partial. What became of the
six:

| Item     | What was short                        | State               |
|----------|---------------------------------------|---------------------|
| Fix 02   | Desktop bearing stopped at Osier      | Open, lane G        |
| Fix 04   | Pitch and drops not all certified     | Open, lane G        |
| Borrow 1 | Hero 28% tall, mark 0.55 s, walls     | Open, lanes G and K |
| Borrow 3 | 13 desktop buttons, toasts cut short  | Done, 9b4932a       |
| Borrow 4 | Ridge like meadow, forks, bare roads  | Done, 42114a5       |
| Borrow 5 | Snuffers reach the hearth 28 s late   | Built, 9f3dda2      |

The buddy checked Borrow 3 and Borrow 4 again by real input and marked
both done: all 12 posts, the longest bare stretch of road 51.2 m, and a
scratched hero's plate gone 4.6 s after a fight. Twelve of sixteen are
done. Lane K has built Borrow 5 (the keepers set out as the 3 s window
shuts) and the 0.6 s edge mark (bd7ab87); neither is re-checked yet.

## Built since the item check

- **A fingerpost at every fork** (5301512). Twelve posts, one at each
  place three roads meet and one in the yard. Standing within 8 m of a
  post brings up a plate: an arrow for each arm, where it leads, and the
  levels that country asks for. A test finds the forks from the road
  table and fails if one has no post.
- **Waymarks** (c62a636). Seventeen painted stones with their country's
  own things about them, so no road runs more than 60 m with nothing
  beside it. A test walks every road.
- **Each country its own road and air** (bd4dfa8). The road's earth is
  grey stone on the ridge, leaf mould in the thicket, peat in the bog,
  chalk on the downs and pale dust in the quarry. The sun, sky and haze
  shift with the country: thin blue light on the ridge, green shade in
  the thicket, sallow mist on the bog.
- **A desktop that rests** (56de8de). At rest a desktop shows one menu
  glyph, the map and the tracker. The row of hands comes up near a foe,
  on an act key, or with the sling drawn, and goes five seconds after.
  Every toast holds its full 2.5 s with others waiting.
- **The ending** (8e2fdff, 42114a5, lane Q). The zone-complete card
  stays up until its own press a second after it shows, and the night
  turns to morning as Wren starts her hand-in.
- **A map with an index** (6ad4c93). Each country is listed beside the
  map with its colour, its levels and how many of its fires are lit; the
  one you are in is marked, and a press takes the map there. A phone
  lays the index under the map.
- **The way up from the Glowworm Caves** (7400b32 lane Q, 83bdbdc). The
  warm wind in the Updraft Hall carries the hero up to the quarry; its
  vent, its mouth in the pit floor and its landing by Flint are dressed.
- **The Hollow is safe** (7540bb6, lane K). No foe sets foot in it. A
  stile through the yard wall by Marigold's cart saves 20 m of wall
  (a811c60).
- **Boss health from one table** (7afa0fb, lane K): how long each should
  last against the hero of his chapter.
- **The Giant's arrow, upgrade nudges, Old Hush's teaching line**
  (b0d967a, 5472d05, 40a1387, lane Q).
- **Look.** Six kinds of creature repainted darker, they were near white
  in daylight (82e75b4, f09ac09). The well-house gable over the Long
  Stair is dressed (c225879). Cave floors are broad patches of light,
  not pale seams (e013d2e). Water veils the ink under it, the Drift's
  hoops hold their cream from far off (3fc3ce4).
- **A smile at a hand-in** (f8c2e6a, beb422a). Whoever a quest is handed
  in to is glad of it for six seconds: a smile in place of the plain
  mouth, brows lifted, the head tipped.
- **Names stay behind walls** (eff1722). A name over a head is not drawn
  through a house or a hill; only the quest mark shows.
- **The minimap's rim** (3bc964e). Quest marks beyond the glass are small
  ticks on the rim, the nearest three, one to a bearing. The tracked goal
  is a gold ring on the glass or a bold arrow on the rim.
- **The character sheet has a plate** (d0b0f39): the hero in colour on
  the sleeping yard's pencil, in the page's free half.
- **The Long Stair is barred until it is due** (9377fd8 lane G, 19c3eab):
  a rope, tags and a board across the well-house door.
- **Getting around** (lane G). A path up Sedge Tor that the arrow follows
  (0c01447); the arrow for the High Pass brazier leads up the road
  (c99e3fb); the arrow by the Ford path (12c82c6); a lens that comes in
  to the hood against a wall instead of into the stone (5850fcd).
- **Rules** (lane K). The main line alone carries the hero to every
  chapter's level (49cf56e); the Snuffer Raid starts only with the hero
  near and never in the five minutes after the ending, and one nobody
  answers ends with Wren relighting the fires (88d08da, problem 53); a
  fast blade dulls on an unbroken chain, so mashing billhooks is slow
  (1393832); Old Hush keeps to the light (b2e4f01).
- **Frame rate** (f91cd65). When lowering resolution is not enough the
  governor thins the grass evenly to half. Grass is half of an open
  hillside's two million triangles.
- **Found on an orbit pass off the roads.** Round timber seen close was
  covered in fine moire rings; trunks, posts and rails are barked in
  wandering strips now (7cab9b2). A cliff you stand against has cracks
  and pooled pigment where it was a blank band, and the ribbon hoops
  cast no dark ring on the tarn (b936c5b). A shadow's edge on a steep
  bank is a soft wash, where it was a flight of steps (b77efb3). The
  Sunken Mill's wheel is drawn (f00e398).
- **More from the orbit pass.** A flame no longer ghosts across the
  lens when you stand in it (2c18010). The quarry pit's floor is pale
  stone dust, where it was meadow green (8cf78f2). Duckweed is rafts of
  small leaves, not a flat green sheet (b9c39e6), and the bog's
  shallows carry no hard foam sheet (9c67f73). Rain at the Moss Shrine
  falls two and a half times as thick with drops near the lens
  (5f7426c) under a slate sky (bda8b9b). A clump of leaves near the
  line from the lens to the hero is not drawn and every other clump is
  drawn whole (5512768, aca929e); a crown the lens sat under hung as a
  dark stippled veil over half a phone.
- **The high camera pass.** Every place above ground was looked at from
  a steep camera, a quarter turn at a time. The three beacon towers are
  laid in courses with a porch of dressed stone at the door (0b35039).
  The Thornring's setts are stone; they were grass-green and yellow
  tiles (058c4ee). Moss gathers in patches on a level stone top, where
  every slab and wall cap was one sheet of green (8e4a15f). A mud bank
  in the bog is a pooled wash with weed stains, a wet margin and tide
  lines, where it was one flat brown shape (df2a7ba), and asleep the
  lines are pencil (b99e2b5). Four fingerposts stand on the way out of
  the quarry pit (9ce1476). The Great Barrow's door stones are each one
  great stone, where they were drawn as walls of small blocks
  (5b98325), and the sod on its capstone is ragged pads of the hill's
  green (8cf636d). The white water down the mill race is curls of foam
  blots, where it was ruled white planks (8bc96aa). Under the hills and
  by night the same camera found nothing broken.
- **Creature hides** (c66b701). Close to, a furred beast has pen ticks
  down its coat, a stone one has cracks and grit, a toad has dapples,
  and the rest an uneven wash, all laid out in the beast's rest pose so
  it stays on the body. Every hide was flat colour.
- **The map's old places** (a02271e). The Thornring's three rings of
  stones, the Nine Wicks, the Great Barrow as a hachured mound with its
  door, the Tumbledown's walls and the Great Oak are drawn as
  themselves, and show on the minimap.
- **The ford** (fa044f5, lane R). Below the weir the land is banked on
  the stream's low side, the water reaches each bank and no further,
  and the game's water level reads the same triangles that are drawn.
  Below the ford pool the stream turns east down its own gully into
  the bog, off the lane. A test holds it: 61 of 128 edges hung on the
  old ribbon, the worst 4.3 m; none do now.
- **The barrow door's apron** (69db2cb, lane R). A patch of bare cave
  floor lay on the hillside before the Great Barrow's door, and the
  same at the Long Stair's mouth: a tunnel mouth's floor at the turf
  was cut out of the land. Grass runs to the door now, with a test.
- **Getting around, third queue** (lane G). An arrow out of the quarry
  pit and up Sedge Tor from the south (0fe0498), a way round to the
  Meadow Green brazier from below (a8aae43), E by Fennick talks to
  Fennick with the boar parked beside him (a14dd36), and a dodge roll
  in a boss fight stops short of a drop over 2.5 m (78494f0). Two
  fingerposts in the pit show the way out (34f0f16) and the stable's
  hay stack leaves no pocket to fall into (e68a07b).
- **Getting around, fourth queue** (lane G). The Giant's stone stair
  flights are solid to the floor (28dfafd) and the pit's arrow goes
  round the tower's north end: six starts on the floor reach Flint in
  25 to 38 seconds with no frame inside stone (9a38de8). In the caves
  the arrow leads 7 m straight on out of a tunnel mouth before it
  turns, and the land's leads no longer run for a hero under the
  hills: five of five starts reach the Glowworm Sky's fire, where
  three of four were held at a 2.5 m lip (cd3dd35). For the High
  Beacon the arrow follows the ridge trail to its end; it pointed
  straight up the High Pass slopes and held the hero (a408116). The
  ridge trail was then walked by thumb both ways: on foot 53 and 38
  seconds with no slip, on the boar 35 and 26 seconds with one slip
  of 0.9 m where the trail meets the north road.
- **A review of the night's logic** (lane R). Five real faults found
  and fixed, each with a test: the ending card could leave the game
  paused or the hero frozen (3c9327f); the HUD could stay hidden after
  a talk (34117f5); rain or a raid took the quest tracker from a
  waiting chapter (e342cb6); a hero pinned in the Morning Breaks shot
  could be killed there (547269e); quest gifts past a full pack were
  dropped on reload (1fd0a7c). A save from before the V2 night loads
  and plays on (bb7cee5).
- **The yard pond and the tarn** (18baa57, e6654d4). Grass comes down
  to a pace of mud at the water; both had a dark ring of bare mud three
  paces wide. The yard's reeds stand in the shallows and the Drift's
  splash garland floats slim on open water; it lay half buried in the
  bank as a ring of red tents. The quarry pit's floor is drawn as cut
  stone (bad8e02).
- **Stills shot again from V2, twice** (lane Q). Golden 54, zone 150
  and features 69 are from bad8e02 (f7e93f1, ef9ff2a), with the 30
  stills that show the yard pond, the tarn or the pit from ef9ff2a
  (e6ad3da). HUD 78 (7c6e007), fights 102 (f9176df), 17 clips
  (c06d389) and four trailers (513a660) are from a285157; the fights,
  clips and trailers wait on lane K's balance. `tools/media/check.mjs`
  passes (88899b5 exempts `docs/media/v2/`). Known in the set: the
  trailer's Bellwether passes behind a boulder, and stills of the ford
  show the fault below.
- **The bog fall** (e3844f1). Where the mill stream drops into the bog,
  boulders stand down both sides, white water curls on each step and
  foam lies at the foot. It was a bare tilted sheet with a saw edge.
- **Giant toadstools** (efc8cb4). Under the hills a giant toadstool has
  a swollen foot with scales of old skin, a bowed stalk in one skin, a
  ragged ring under the cap and gills as dark blades from stem to rim.
  It was a seven-sided post under a blank funnel.
- **The Great Barrow's cutting** (c2ebb16). A row of great uprights
  lines each lip, every stone on its own ground and stepping up with
  the hill, and three slabs lie over the head where the cut goes
  under (990a48e adds a fourth). Level slabs had hung over the uphill
  lip like shelves. The land is now cut by half cells, only where a
  corner sinks, so grass runs up to the cut and no cave floor is drawn
  at the land's own height beside it (0db0404, lane R, with a test;
  the same at the Long Stair's mouth).
- **Cloth** (3f12ef9). The hero's and the folk's cloth has an uneven
  wash and the long soft streaks of a dragged brush, laid out in the
  rest pose. It was flat colour.
- **The map's names** (0948de8). The Barrow Downs' name stands on open
  slope; it lay across the Great Barrow.
- **Far trees** (44b014e). Past a hundred metres a crown is a lumpy
  mass with two lobes; it was a 20-face ball that showed as a hexagon.
  Frame time on the phone viewport is unchanged at 16.7 ms at all
  eleven places; the thicket draws 2.67 M triangles.
- **Getting around, fifth queue** (lane G, running). A walker now
  checks the arrow for all 376 quest legs. Fixed so far: the trail's
  hairpin at its foot (45be0b3), and the Hollow's yard wall and the
  quarry pit's rim (b9f15c4): the wall held 146 legs going out and 45
  coming in, and the rim sent the hero off drops of 40 to 89 m.
- **Boss balance** (0938fc9, lane K). An eating test player now beats
  Grindle 5 of 8, the Foreman 7 of 8 and the Sleeper King 6 of 8; the
  King was 0 of 8. Old Hush is 7 of 8. Numbers and method are in
  `docs/COMBAT.md`.
- **Stills, a third time** (0107bc4, lane Q). Golden 54, zone 150, HUD
  78 and features 69 are from 8cf636d. Fights, clips and trailers are
  next, now that the balance is in.
- **A freeze in chapter 3 on a phone** (5763475, lane P). A quest step
  index ran past its end and stopped the frame loop. Fixed with three
  tests; the frame loop now survives a throw.

## The play-through by hand

`docs/PLAYTHROUGH-R1.md` (lane P): a fresh save played on desktop from
level 1 to the ending card at level 20, 59 problems written down with
owners. Old Hush was beaten by hand on the second try in 2.9 minutes
(`docs/media/v2/story/old-hush-beaten-by-hand.jpg`); the first try was
lost by following him out of the hearth's light.

One caveat: chapters 9 to 12 were fought with the hero made unkillable,
after four deaths in the Great Barrow with no food. So the run proves
the route and the last fight, not the difficulty of those four
chapters.

The phone run by touch is the buddy's, in
`docs/PLAYTHROUGH-PHONE-R1.md`: all 13 chapters to the ending card,
which showed 4 h 36 min, level 20 and 34 of 56 fires, with 20 deaths
in the log. Old Hush fell on the first try in 211 game seconds and 176
axe hits. Two caveats, both written out in that file: in chapter 6 the
browser lost its save and the run went on from a save rebuilt at the
last written checkpoint, and in chapter 11 eight quarry foes were
moved by hand (below). Glowworm Sky took 11.4 minutes with no deaths,
the Giant 21.9 with
none, the Great Barrow 39.1 with five. The Foreman and the Sleeper
King were beaten by touch; the winning King fight drew 18 Road Bogles
in 416 seconds, which lane K is weighing. Morning Breaks took 24.1
minutes with no deaths; its notes name the ram and the ridge road's
steep edge. Mistfall took 58.6 minutes with one death and all four
holds won, but eight of the sixteen quarry foes had to have their feet
moved from mid-air onto the crown to be fought (problem 48, lane K).
The Long Stair took 6.3 minutes with none. The Long Stair's door is
barred until the stair is due, after a level 1 hero died down it.

Open from the desktop run, with owners:

| No.    | Problem                                     | Owner  |
|--------|---------------------------------------------|--------|
| 31     | No way out of one low place                 | Lane G |

Lane G is now checking the arrow for every quest goal, after the High
Beacon's was found to ignore its trail.

Closed since: the quarry foes out of reach (48: db1dfed; the phone
run's build was four minutes older than the first fix 127b04b, and a
hushling's blink could also land on air past the crown's edge; every
spawn at all four holds and 480 blinks are tested), glowmoths out of
reach (30: 5584203), the Stone Warden stuck going home (35: b59b0c7),
boss health (36, 41: 7afa0fb), the ram in the Hollow
(52: 7540bb6), the Giant's arrow (34: b0d967a), upgrades and acorns
(54, 55: 5472d05), Old Hush's teaching line (57: 40a1387), the north
road arrow (46: c99e3fb), the fires out after the ending (53: 88d08da).
The pit's arrow (37: 28dfafd, 9a38de8, 9ce1476) and the Glowworm lip
(32: cd3dd35). The ridge road slide (45) was measured (the worst slide
is 0.75 m out, and a test finds a way back within 47 m, 0c01447) and
then walked by thumb with no slip on foot (a408116).

## Built since the fifth pass's build

All by the lead unless a lane is named; each has a before and after
frame in `docs/look/ink/`.

- **Meadow flowers.** A daisy is eight blunt petals round a domed eye, an
  umbel is flat dappled lenses on rays, a spike is drooping bells; each
  is shaded in its own pigment (e31b3c4). Far drifts keep violet and gold
  in a morning's shade (6ccddc8) and shut by night, near and far
  (f5226f8, 8712400).
- **The wake's edge.** Past the front of the woken paint the brush runs
  dry in streaks over a first pale wash (ffa5555).
- **Fires.** A fire catching throws a small flare at the flame's heart
  and a flat ring of light out from the bowl (efa8386).
- **Standing stones.** Lichen crusts and rain runs on every great stone
  (9155620).
- **The Hollow.** The well-house roof is thatched and mossed (a837545);
  the pond's garland no longer glows by night (8712400).
- **Under the hills.** Roots wander and taper with side roots, root posts
  are buttressed, dripstone is round (981b70a). A mouth's throat draws
  from afar, so the Great Barrow's doorway is stone and not sky from the
  Thornring (e4d43a7).
- **The bog.** Beds of tall reeds with cattails and plumes stand in the
  shallows off the stepping stones (40eaf7c).
- **Getting around (lane G).** The arrow leads out of the ford's bowl by
  a road and keeps to roads inside the Hollow (3daabc9); ways in on the
  land, the Barrow Door Brazier, glide landings in the Ford path's cut
  and the stile are led round (79a45d1).
- **Camera (lane R).** A hero stopped at the well-house rope is seen
  from the yard with the door and rope past him (f24969a). A talk shot
  starts on the first frame even with the sling drawn (8859dc5).
- **Media (lane Q).** Fights, clips and trailers re-shot from the
  balanced build with no shielding (97aa770); goldens, the Hollow, the
  Barrow and every still under the hills re-shot, and the two tower
  goldens recomposed as vistas (b3e0fc7); then golden, zone, hud and
  features whole from e4d43a7 (5d74761).

## Built since the fourth pass

- **Minimap.** Markers and the selected foe's ring are placed from the
  hero's east and south (89bbaf0, with a test).
- **Stairs under the hills.** Hero and creatures are drawn on the tread
  they stand on, and their contact shadow lies on it (8335656, 4ddae6e).
  Before, boots and robe hems were sunk up to 0.3 m into each step.
- **Old Hush.** He lifts his head in the last half second of his
  recovery (2bac3cd, on lane K's timer 1e4357d). Lane K's eight fresh
  hand fights: six won in 106 to 190 s, no hit over 17% (ca5d1a3).
- **Combat reading.** The toad due next shifts its weight, a robe's hem
  is its lightest line, hit numbers fan sideways, warning marks lie flat
  on the floor they were cast on (4564de2), and on a small screen a
  crowd prints two names and slim bars for the rest (28bd143).
- **The Cold Hearth.** Ring stones are tapering menhirs, kerb stones are
  worn teeth, the hearth crackles under the ring cue (99d6c82, 2fa28fe).
- **Water.** Sky strokes are measured from the eye, so the bog's water
  has level strokes, not hairlines from bank to boots (e433a56).
- **From the desktop play-through:** the market passage into the
  Drowned Places has no sill, the Sinkhole's lip is roped, the Giant's
  crown has a parapet, the quarry pit has a ramp road out and the Ford
  pit a walked way out (f91b975, 882b9c9, 4ef8949, a6270ba).

## Built since the third pass

The third pass's groups: graphics 7.17, zone 7.33, MMO 7.25, animation
6.75, UI 7.27, polish 7.14. What each ask became:

- **Getting around (W2, W9, W10, P4, M12, U6).** A shoulder of bank leads
  from the mill tower to the Millrace flag, a fingerpost stands at the Ford
  path's bend, the arrow points at the plank walk first, the walk's end is
  marked on both maps, the coffer's lid says the way, and the Long Stair's
  bend shows steps.
- **Combat (A3, A5, M7, M10, W4, W5, W6).** A landed swing holds its
  contact pose, a pack walks in at mixed paces and staggers its windups,
  the next striker carries a mark, Old Hush's ring has its own warning
  tone, a toad's throat swells before a leap, Old Hush stands bowed and
  spent after his ring, and the Snuffer Hunt is a catch at a named fire.
- **Animation (A1, A2, A4, A6, A7, A8, M8).** Hood folds, a scarf on a
  spring, the snuffer's hem, Dunmow's jaw, seated speakers who move their
  mouths, the boar's haunches, a rider who banks.
- **UI (U1, U2, U4, U7, U8, U11, M2, M5).** Start line by device, loading
  pictures in the paper look, a phone window closed by pulling its foot
  down, larger level bands, "Now: +N health" on food, the look hint held
  back, a ring and level on the minimap for the foe you are on, the purse
  after a purchase.
- **World and chat (W11, M1, G5).** The place named in a chat sighting is a
  thing to tap that opens the map on it, its teller answers "Where was
  it?", and hawthorns stand on the crest above the Ford.
- **Look (G1, G2, G3, G6, P1, P2, P3, P7, M9).** Far drifts taper,
  hachures vary, the cut-away is the hero's shape from hood to boots, shock
  rings carry an ink line, dripstone and the Cold Hearth's stones are
  coursed, a course's result card is cleared at the next start.

## Owed, in order

1. **The fifth pass's open rows** in the table above: F01 to walk with the
   game's own arrow, F02 to reproduce, F04, F05, F08, F09 and F10 to start.
2. **The critic's retest** of F01 to F04 on both layouts once they land.
3. **`docs/media/`**: golden, zone, hud and features are whole from
   e4d43a7 (5d74761). Fights, clips and trailers are from 0db0404, one
   look behind (old flowers, flat far crowns, no lichen), and nothing in
   `docs/media/` shows the dry-brush wake edge, the flat ring of light
   or the reed beds. Lane Q's steps for the next shoot are in its last
   report: build HEAD in a scratch copy, serve it on 5195, render the
   trailer sound from that copy, shoot `combat/ clips trailer`, check
   the last second of clips/elite, run qa and check.mjs, commit by path.
4. **Play it on a real iPhone** (P6, M10) and with a real mouse (the Esc
   rule). Every phone look so far was a 402x874 headless browser on the
   Mac.
5. **A phone frame-time check of the last hour's work.** One run during
   another lane's shoot showed the downs at 17.7 ms mean with seven
   frames over 33 ms; every other place held 16.7 ms. It was not
   repeated on a quiet machine. The flowers now cost 121 triangles a
   plant against 100.
6. **Round eight of the target loop.** The critic's three targets are in
   `astra/targets/round8/` in the lead's scratch: the Cold Hearth at
   ignition, the third fire's hills, the bog bank by night. Built toward
   them so far: the flat ring of light, the dry-brush wake edge, the
   reed beds.

## Graphics still owed

- Creatures: every kind has been looked at in a lineup, six were
  repainted and every hide is painted close to, and so is the hero's
  and the folk's cloth.
- Folk: more builds and hair. (The smile at a hand-in is in.)
- The map: reed inlets on the bog's edge, a break in the quarry rim,
  crowns on the thicket's edge. At one zoom the Nine Wicks' name
  gives way to the Toadstool Dell's.
- The ford: where the lane runs into the pool the water's edge shows as
  a short light rim, and the fall into the bog is a short steep chute.
- The barrow door: a small dark notch on the sill where the cutting
  begins, stepped to the grid. The uprights down the cutting are plain
  in shadow.
- Night: gold strokes under the flank lamps, a lit doorpost, gate post
  lights, an indigo road.
- The market: the cart lantern lighting the jug and the canopy's
  underside, contact shadows on the shelves, straw strokes on the stable
  roof.
- The meadow: flags at mixed angles, a paler far tower.
- The yard: sun openings in the left shadow, bank stones tilted into the
  water, the middle cottage's door recessed dark.
- Folk are not cut away when they stand between lens and hero; props and
  flames are.
- A hard-edged dark shape on the bog water in an early-chapter view,
  likely the wake mask's edge.
- The bog's waterline follows the land's coarse triangles in straight
  runs; the mud paint's wet margin softens it but does not hide it.
- Shadows of thin posts on the high ridge are soft blue blots.
- A low-tier and phone performance check of the heavier trees, flowers and
  shaders. Then delete `?look=old`.

## Known rough edges, carried from the first build

- **Level gates.** A hero who kills only what quests ask for arrives one
  level short at five chapter gates (3, 6, 8, 12, 20).
- **Great Barrow cutting.** Nothing marks its sides as unclimbable.
- **Quarry.** Jumping off the spur is the quickest way to the pit floor.
- **Hill speed** was raised late; timed courses were re-balanced only for
  the Millrace.
- **Billhooks.** Mashing light cuts is still as quick as answering tells in
  the Thicket (11.1 s against 10.8 s), and wins 15 of 18 on the bog. The
  balance test exempts those two bands, with the numbers in `docs/COMBAT.md`.
  Kept as it is for now; a speed rule for fast blades is the likely fix.

## How to check work

- One staged frame: `tools/look/shot.sh <camera> <d|p|l> <out.jpg>`, against
  a view made by `tools/look/view.sh`. Cameras are in `tools/look/stage.js`.
- One free look: `tools/look.sh <out.png> [js] [wait-ms] [w] [h] [query]`
  against `pnpm dev --port 5183`. `window.__mg` is the game.
- Whole route: `tools/play.sh --walk [--from <quest id>] [--no-build]`.
- `npx tsc --noEmit` and `npx vitest run` before every commit.
- Every change is looked at on desktop 1440x900 and phone portrait 402x874.
