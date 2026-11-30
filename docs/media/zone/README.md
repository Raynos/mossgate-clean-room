# The zone, part by part

Every part of the map, above the hills and under them, in the morning unless the title says otherwise. The HUD is on, as a player sees it. Most stills stand in a late save (every chapter up to the Long Stair done, every fire lit, the morning broken), so the land is awake; the few that show the land asleep say so.

Re-shoot: `node tools/media/shoot.mjs zone/` (see `../README.md`). Captions live in `tools/media/shots.js`; regenerate this file with `node tools/media/readme.mjs`.

## Contents

- [Mossgate Hollow from the hill](#mossgate-hollow-from-the-hill)
- [The pond in the middle of the yard](#the-pond-in-the-middle-of-the-yard)
- [In the yard, as you arrive](#in-the-yard-as-you-arrive)
- [The pedlar's painted cart](#the-pedlars-painted-cart)
- [The Kettle and Wick](#the-kettle-and-wick)
- [The Moss Shrine](#the-moss-shrine)
- [Bryony's boar stable](#bryonys-boar-stable)
- [The south gate and the bounty board](#the-south-gate-and-the-bounty-board)
- [The Hollow at night](#the-hollow-at-night)
- [The Hollow in soft rain](#the-hollow-in-soft-rain)
- [Dewfall Meadow asleep, before the first flame](#dewfall-meadow-asleep-before-the-first-flame)
- [Dewfall Meadow awake (L1-3)](#dewfall-meadow-awake-l1-3)
- [The Archery Green](#the-archery-green)
- [The mill pond and the mill](#the-mill-pond-and-the-mill)
- [The weir and the ford](#the-weir-and-the-ford)
- [The Boar Run paddock](#the-boar-run-paddock)
- [The Oldoak Thicket from above (L4-6)](#the-oldoak-thicket-from-above-l4-6)
- [The Canopy Walk](#the-canopy-walk)
- [Toadstool Dell](#toadstool-dell)
- [Sedgemere Bog (L7-9)](#sedgemere-bog-l7-9)
- [Sedge's island by the Stepping Stones](#sedges-island-by-the-stepping-stones)
- [Sedge Tor and its beacon](#sedge-tor-and-its-beacon)
- [Giant's Quarry (L10-12)](#giants-quarry-l10-12)
- [The Unfinished Giant](#the-unfinished-giant)
- [The Giant's face, from the quarry road](#the-giants-face-from-the-quarry-road)
- [Hob's Crag (L13-15)](#hobs-crag-l13-15)
- [The Tarn](#the-tarn)
- [The High Beacon](#the-high-beacon)
- [The Thistledown Leap](#the-thistledown-leap)
- [The Thistledown Leap at dusk](#the-thistledown-leap-at-dusk)
- [The Barrow Downs and the Thornring (L16-18)](#the-barrow-downs-and-the-thornring-l16-18)
- [The Nine Wicks](#the-nine-wicks)
- [The Great Barrow and Barrow Hill](#the-great-barrow-and-barrow-hill)
- [The Tumbledown](#the-tumbledown)
- [The north gate, at the edge of the zone](#the-north-gate-at-the-edge-of-the-zone)
- [Mistfall over the hills](#mistfall-over-the-hills)
- [Where the roots part: the way down](#where-the-roots-part-the-way-down)
- [The Root Halls (L5-8)](#the-root-halls-l5-8)
- [The Lantern Market](#the-lantern-market)
- [The Market Hearth](#the-market-hearth)
- [The Glowworm Caves (L12-15)](#the-glowworm-caves-l12-15)
- [The glowworm chasm and the Root Swings](#the-glowworm-chasm-and-the-root-swings)
- [The Updraft Hall](#the-updraft-hall)
- [The Drowned Places (L8-11)](#the-drowned-places-l8-11)
- [The Sunken Mill and its wheel](#the-sunken-mill-and-its-wheel)
- [The Barrow Roads (L15-18)](#the-barrow-roads-l15-18)
- [The King's Hall](#the-kings-hall)
- [The Long Stair (L18-20)](#the-long-stair-l18-20)
- [The Cold Hearth](#the-cold-hearth)
- [The Toadstool Drop](#the-toadstool-drop)

## Mossgate Hollow from the hill

![Mossgate Hollow from the hill](hollow-from-above.jpg)

- **What:** The whole Hollow from the slope: the pond in the middle, cottages and paths round it, the folk with name tags (Wren Tallow, Cinder Maeve, Old Ashby) and quest marks over the givers.
- **Where:** The Hollow, the hub at (0, 0), seen from the slope south-east of it.
- **Why:** The brief's hub: a walled yard round a pond, turf-roofed cottages and no enemies (ZONE-DESCRIPTION.md, "In the Hollow"; src/world/hollow.ts).

## The pond in the middle of the yard

![The pond in the middle of the yard](hollow-pond.jpg)

- **What:** The pond and its lilies from the south bank, the yard and turf-roofed cottages beyond, Marigold Quill by her striped cart and Bryony by the stable.
- **Where:** Mossgate Hollow, the pond at (0, 7), from its south bank.
- **Why:** Every road in the Hollow comes back to the pond; the Pondside Brazier is the first fire you light (src/world/hollow.ts).

## In the yard, as you arrive

![In the yard, as you arrive](hollow-yard.jpg)

- **What:** The hero just inside the south gate beside its wall, the Gate Brazier's 'Take the flame' prompt, the pond and cottages ahead under the green hills.
- **Where:** Mossgate Hollow, inside the south gate, looking north across the yard.
- **Why:** A HUD-eye view of the hub the player starts in: the camera is the game's own boom (src/game/camera.ts).

## The pedlar's painted cart

![The pedlar's painted cart](hollow-pedlar.jpg)

- **What:** Marigold Quill's red and yellow painted cart on the yard's south side with her name tag, cottages and the pond road behind.
- **Where:** Mossgate Hollow, Marigold Quill's cart at (9, 23), south of the pond.
- **Why:** The pedlar sells weapons unlocked by level (ZONE-DESCRIPTION.md, "Quests"; src/sim/data/shops.ts).

## The Kettle and Wick

![The Kettle and Wick](hollow-inn.jpg)

- **What:** The Kettle and Wick's long turf-roofed front with red shutters, Dunmow the innkeeper outside, the hero on the grass by a lamp post.
- **Where:** Mossgate Hollow, the inn at (-11.5, -17.6), north-west of the pond.
- **Why:** The inn has a hearth to rest by and the trophy wall for bounties (ZONE-DESCRIPTION.md, "In the Hollow").

## The Moss Shrine

![The Moss Shrine](hollow-shrine.jpg)

- **What:** The hero facing the Moss Shrine's low walled arch, Tuft's name tag beside it, the Shrine Brazier burning at the right.
- **Where:** Mossgate Hollow, the shrine at (-21, -12), by the west wall.
- **Why:** Tuft the moss spirit trades trinkets here for collectibles, and the rain happening falls here (src/game/happenings.ts).

## Bryony's boar stable

![Bryony's boar stable](hollow-stable.jpg)

- **What:** Bryony's stable under its rounded turf roof, Bryony and Fennick with quest marks over them, the hero walking up.
- **Where:** Mossgate Hollow, the stable at (20, 11), east of the pond.
- **Why:** The loaner boar for the Boar Run and a sty for the boar you win over (ZONE-DESCRIPTION.md, "In the Hollow").

## The south gate and the bounty board

![The south gate and the bounty board](hollow-gate.jpg)

- **What:** The bounty board on its two posts by the south gate, the Gate Brazier burning at the gate, the hero in front of the board.
- **Where:** Mossgate Hollow, the south gate at (0, 31) and the board at (5, 33).
- **Why:** The bounty board by the gate pays for hunting each enemy kind and elite (src/sim/data/bounties.ts).

## The Hollow at night

![The Hollow at night](hollow-night.jpg)

- **What:** The Hollow from the hill under a starry night sky, the pond dark, braziers and lamps lit round the yard, the folk's name tags.
- **Where:** Mossgate Hollow, the same hill as the first still, at 22:00.
- **Why:** Days turn (ZONE-DESCRIPTION.md, "Look"): the sky runs a 26-minute day (src/render/sky.ts) and every fire and window glows at night.

## The Hollow in soft rain

![The Hollow in soft rain](hollow-rain.jpg)

- **What:** Weak: the rain is thin at phone size. Faint streaks fall over the pond and the yard, and the sky is only a little greyer than a dry morning.
- **Where:** Mossgate Hollow, the pond, with the shrine's rain over the yard.
- **Why:** "Soft rain comes and goes" (ZONE-DESCRIPTION.md, "Look"); the rain is the Rain at the Shrine happening, held here (src/game/happenings.ts).

## Dewfall Meadow asleep, before the first flame

![Dewfall Meadow asleep, before the first flame](meadow-asleep.jpg)

- **What:** The meadow from the slope above it, washed out under cold pink-grey mist, its trees fading into it; level 1, and the tracker says 'Take the first flame'.
- **Where:** Dewfall Meadow, outside the Hollow's south gate, on a new save with no fires lit.
- **Why:** Mist lies on the land until a fire wakes it (src/world/maps.ts, the wake map); this is how the zone looks at the start.

## Dewfall Meadow awake (L1-3)

![Dewfall Meadow awake (L1-3)](meadow-awake.jpg)

- **What:** The same lens with the fires lit: green slopes, scattered trees, a stream cut and the hills clear to the horizon.
- **Where:** Dewfall Meadow, the same lens with the meadow's braziers lit.
- **Why:** Every fire you light pushes the mist back and the land wakes (ZONE-DESCRIPTION.md, "Light wakes the land").

## The Archery Green

![The Archery Green](meadow-archery.jpg)

- **What:** The green on the hillside: straw butts, flags and fences up its lanes, a stone cairn in front, a beacon tower on the far hill.
- **Where:** Dewfall Meadow, the Archery Green at (78, -26), north-east of the Hollow.
- **Why:** Straw butts, long lanes up the hillside and wicker birds on strings (ZONE-DESCRIPTION.md, "Places to play"; src/game/courses.ts).

## The mill pond and the mill

![The mill pond and the mill](meadow-millpond.jpg)

- **What:** The round blue mill pond, the windmill on its far bank, a beacon tower on the hill beyond.
- **Where:** Dewfall Meadow, the mill pond at (138, 50), east of the Hollow.
- **Why:** The Millrace barrel ride starts on this pond (src/data/roster.ts, COURSES).

## The weir and the ford

![The weir and the ford](meadow-ford.jpg)

- **What:** The stream running blue down its rocky cut below terraced cliffs, a long ladder climbing the cliff beside it.
- **Where:** Dewfall Meadow, the ford at (88, 121), south-east of the Hollow.
- **Why:** The stream falls from the mill pond over the weir to the ford, where the Boar Run crosses (src/world/layout.ts).

## The Boar Run paddock

![The Boar Run paddock](meadow-paddock.jpg)

- **What:** The Boar Run's dirt track going away over the meadow toward a stone arch, posts and a fence beside it.
- **Where:** Dewfall Meadow, the Boar Run at (10, 150), south of the Hollow.
- **Why:** Laps on a loaner boar, through hedges and over walls (ZONE-DESCRIPTION.md, "The Boar Run").

## The Oldoak Thicket from above (L4-6)

![The Oldoak Thicket from above (L4-6)](thicket-above.jpg)

- **What:** The thicket's round crowns from above, a few turning gold, a rope deck in the crowns, the ridge's rock behind.
- **Where:** The Oldoak Thicket, west of the Hollow; the Great Oak at (-170, -28).
- **Why:** The thicket is the second band; the Great Oak is where the way down opens (src/sim/quests/content/main.ts, The Way Down).

## The Canopy Walk

![The Canopy Walk](thicket-canopy.jpg)

- **What:** Rope bridges and ladders strung between tall oaks over a green floor.
- **Where:** The Oldoak Thicket, the Canopy Walk at (-140, 40).
- **Why:** Rope bridges and ladders through the crowns of the oldest oaks (ZONE-DESCRIPTION.md, "Places to play").

## Toadstool Dell

![Toadstool Dell](thicket-dell.jpg)

- **What:** The hero on the path into the dell, the dell's brazier burning on its post beside the oaks.
- **Where:** The Oldoak Thicket, Toadstool Dell at (-122, 86).
- **Why:** A brazier in a ring of toadstools, at the edge of the thicket and the downs (src/world/dressing-thicket.ts).

## Sedgemere Bog (L7-9)

![Sedgemere Bog (L7-9)](bog-wide.jpg)

- **What:** The bog from above: pools and green reed islands, a turf-roofed hut in front, the land rising in walls round it.
- **Where:** Sedgemere Bog, the low ground south-east of the Hollow, round (150, 150).
- **Why:** The third band: the bog sits in the lowest ground, with mist and reeds (src/world/dressing-bog.ts).

## Sedge's island by the Stepping Stones

![Sedge's island by the Stepping Stones](bog-stones.jpg)

- **What:** Weak: the stones themselves are small at this distance. A bright grassy island in the bog with Sedge the ferryman's tag, pools and reeds round it, braziers lit on the banks.
- **Where:** Sedgemere Bog, the Stepping Stones at (144, 136).
- **Why:** A dash across the bog on stones that sink if you stand still (ZONE-DESCRIPTION.md, "Places to play").

## Sedge Tor and its beacon

![Sedge Tor and its beacon](bog-tor.jpg)

- **What:** The tall stone beacon tower on its rocky tor, its fire burning at the top.
- **Where:** Sedgemere Bog, Sedge Tor at (204, 214), the bog's south-east corner.
- **Why:** One of the four old beacon towers the Mistfall chapter relights (src/data/roster.ts, BEACONS).

## Giant's Quarry (L10-12)

![Giant's Quarry (L10-12)](quarry-wide.jpg)

- **What:** Looking down the quarry face: terraced rock, the rope lift's long ladder down it, the stream and pit far below.
- **Where:** Giant's Quarry, the pit north-east of the Hollow, round (160, -140).
- **Why:** The fourth band: a deep pit with rope lifts down its face (ZONE-DESCRIPTION.md, "The Quarry Run").

## The Unfinished Giant

![The Unfinished Giant](quarry-giant.jpg)

- **What:** The giant's head above the pit with the Giant's Head Beacon burning on it, scaffolds, ladders and gangways down his body.
- **Where:** Giant's Quarry, the stone giant carved into the north-east cliff at (186, -170).
- **Why:** A mini dungeon fought through from his boots to the crown of his head (ZONE-DESCRIPTION.md, "Fights and happenings"; src/world/giant.ts).

## The Giant's face, from the quarry road

![The Giant's face, from the quarry road](quarry-giant-face.jpg)

- **What:** The giant's carved stone face, scaffolds and gangways across his chest, a lit bowl on his shoulder.
- **Where:** Giant's Quarry, from above the quarry road at (120, -90), looking at the giant's head.
- **Why:** His climb runs boots, knee, palm, shoulder, crown, with a bowl to light at each (src/world/giant.ts, GIANT.braziers).

## Hob's Crag (L13-15)

![Hob's Crag (L13-15)](ridge-crag.jpg)

- **What:** Weak: the morning haze flattens it. The crag's stepped rock and grass ledges with a few pines, a hoop of the drift course above.
- **Where:** Beacon Ridge, Hob's Crag at (-66, -108), north-west of the Hollow.
- **Why:** A climbing crag of root holds and ledges with a lookout bench at the top (src/data/roster.ts, COURSES).

## The Tarn

![The Tarn](ridge-tarn.jpg)

- **What:** The small round tarn on a ledge of the ridge, a big pine beside it, the Tarn Brazier and a drift hoop over the slope.
- **Where:** Beacon Ridge, the tarn at (-118, -150), high on the ridge.
- **Why:** A still pool high on the ridge, with the Tarn Brazier (src/world/dressing-ridge.ts).

## The High Beacon

![The High Beacon](ridge-high-beacon.jpg)

- **What:** The tall white beacon tower on the summit, its fire burning, the sky around it.
- **Where:** Beacon Ridge, the High Beacon at (-204, -204), the zone's highest point, near the cube's top.
- **Why:** Lighting it breaks the morning over the whole zone (ZONE-DESCRIPTION.md, "Morning breaks"; src/game/happenings.ts).

## The Thistledown Leap

![The Thistledown Leap](ridge-from-tarn.jpg)

- **What:** The leap's deck on the ridge with the drift's ribbon hoops strung out below it, the course prompt on screen, the hills far below.
- **Where:** Beacon Ridge, the Thistledown Leap at (-152, -180), high on the ridge.
- **Why:** The Thistledown Drift starts here: a glide off the ridge through ribbon hoops down to the Hollow pond (ZONE-DESCRIPTION.md, "Places to play").

## The Thistledown Leap at dusk

![The Thistledown Leap at dusk](ridge-dusk.jpg)

- **What:** The same leap at dusk: the hoops dark against a purple and orange sky, the land below in shadow, the course prompt on screen.
- **Where:** Beacon Ridge, the same lens on the Thistledown Leap at 18:36.
- **Why:** The day turns to a warm dusk (src/render/sky.ts, the dusk tint).

## The Barrow Downs and the Thornring (L16-18)

![The Barrow Downs and the Thornring (L16-18)](downs-thornring.jpg)

- **What:** Grey standing stones in rings on the open downs, braziers lit among them.
- **Where:** The Barrow Downs, the Thornring at (-108, 152), south-west of the Hollow.
- **Why:** The wave arena in a ring of standing stones (ZONE-DESCRIPTION.md, "The Thornring"; src/game/trials.ts).

## The Nine Wicks

![The Nine Wicks](downs-ninewicks.jpg)

- **What:** Nine little braziers lit in the grass before a stand of tall oaks.
- **Where:** The Barrow Downs, the Nine Wicks at (-142, 106).
- **Why:** Nine small braziers that the lamplighter's staff lights in one burning arc (src/game/game.ts, kindleNear).

## The Great Barrow and Barrow Hill

![The Great Barrow and Barrow Hill](downs-barrow.jpg)

- **What:** The long green downs with standing stones, and the path climbing Barrow Hill to its beacon tower.
- **Where:** The Barrow Downs, the Great Barrow's door at (-188, 177) and the beacon on Barrow Hill above it.
- **Why:** A great barrow lit brazier by brazier as you go deeper (ZONE-DESCRIPTION.md, "Fights and happenings").

## The Tumbledown

![The Tumbledown](downs-tumbledown.jpg)

- **What:** The hero on the slope below the Tumbledown's stone walls and posts.
- **Where:** The Barrow Downs, the Tumbledown at (-64, 124).
- **Why:** See-saw logs, a ball run of hollow logs and pressure stones (ZONE-DESCRIPTION.md, "Places to play").

## The north gate, at the edge of the zone

![The north gate, at the edge of the zone](gate-north.jpg)

- **What:** The old stone gate set in the ridge's rock wall, the waypoint arrow over it.
- **Where:** The north gate at (0, -236), halfway up the cube's north side, on Beacon Ridge.
- **Why:** Four old stone gates at the middle of the cube's sides, each with a road running off the edge (ZONE-DESCRIPTION.md, "Shape").

## Mistfall over the hills

![Mistfall over the hills](mistfall.jpg)

- **What:** The meadow lens again under Mistfall: flat grey-white at noon, the trees ghosts in the mist; the tracker says 'Talk to Old Ashby'.
- **Where:** Dewfall Meadow during the Mistfall chapter, before any beacon is relit.
- **Why:** A quest brings the mist back over the whole zone, cold and grey at midday (ZONE-DESCRIPTION.md, "Mistfall"; src/game/trials.ts).

## Where the roots part: the way down

![Where the roots part: the way down](under-rootfall.jpg)

- **What:** The hero among giant toadstools glowing orange and teal under the Great Oak's roots.
- **Where:** The Root Halls under the Great Oak, at (-170, -28), 115 m under the thicket.
- **Why:** The roots of a great oak part and you fall into a root hall lit by glowworms (ZONE-DESCRIPTION.md, "The way down"; src/game/underhill.ts).

## The Root Halls (L5-8)

![The Root Halls (L5-8)](under-roothalls.jpg)

- **What:** Glowworm motes and small glowing toadstools along a root hall's floor, the hero among them.
- **Where:** The Root Halls, round (-160, 30), under the thicket.
- **Why:** The first land under the hills: halls of roots and giant glowing toadstools (src/world/undergrowth.ts).

## The Lantern Market

![The Lantern Market](under-market.jpg)

- **What:** Lantern strings over the market, stalls under red and purple toadstool caps, the hero beside a giant cap, Glim's tag at the back.
- **Where:** The Lantern Market at (-50, 10), in a great root hall under the Hollow; the root lift comes down here.
- **Why:** A root-folk town with stalls, its own quest giver and a lift up to the Hollow (ZONE-DESCRIPTION.md, "Under the hills").

## The Market Hearth

![The Market Hearth](under-market-hearth.jpg)

- **What:** Elder Rootwhistle's tag over a root-pillar stall, lantern strings and purple and green caps, the hero on the sandy floor.
- **Where:** The Lantern Market, the Market Hearth at (-52, 18).
- **Why:** The hearth whose fire is carried to the Glowworm Sky (src/sim/quests/content/main.ts).

## The Glowworm Caves (L12-15)

![The Glowworm Caves (L12-15)](under-glowworm.jpg)

- **What:** The hero small under a roof of glowworm stars, a blue-capped toadstool and crystals round him.
- **Where:** The Glowworm Caves, round (115, -100), under the quarry.
- **Why:** A cave roof full of glowworms like stars (src/world/undergrowth.ts, the stars).

## The glowworm chasm and the Root Swings

![The glowworm chasm and the Root Swings](under-swings.jpg)

- **What:** A lantern shrine at the chasm's edge, crystals and glowing caps along a blue floor, a fall of glowworm light behind.
- **Where:** The Glowworm Caves, the chasm at (80, -131).
- **Why:** Swing on roots across the glowworm chasm (ZONE-DESCRIPTION.md, "The Root Swings").

## The Updraft Hall

![The Updraft Hall](under-updraft.jpg)

- **What:** The hero at the foot of the hall, a slab of rock at the left, crystals and glowworms rising into the dark.
- **Where:** The Glowworm Caves, the Updraft Hall at (196, -92).
- **Why:** Warm air rises from deep vents, so thistledown flies under the hills too (ZONE-DESCRIPTION.md, "The Updraft Hall").

## The Drowned Places (L8-11)

![The Drowned Places (L8-11)](under-drowned.jpg)

- **What:** Still green water across a flooded hall, glowing toadstools and a raft at the far side.
- **Where:** The Drowned Places under the bog, the flooded halls round (146, 186).
- **Why:** Drowned places under the bog, where the reed-raft race runs (src/world/under.ts).

## The Sunken Mill and its wheel

![The Sunken Mill and its wheel](under-mill.jpg)

- **What:** The mill's huge wooden wheel and its stone wall behind the hero, on the wet stone quay.
- **Where:** The Drowned Places, the Sunken Mill at (194, 214); the wheel at (206, 212).
- **Why:** A mill sunk under the bog, its wheel still turning in the dark water (ZONE-DESCRIPTION.md, "Fights and happenings").

## The Barrow Roads (L15-18)

![The Barrow Roads (L15-18)](under-barrowroads.jpg)

- **What:** A warm-lit carved stone arch on the barrow road with a glowing rune ring over it, the hero in front.
- **Where:** The Barrow Roads under the downs, the crossroads at (-198, 108).
- **Why:** The old roads down under the hills, lit brazier by brazier (src/data/roster.ts, the barrow fires).

## The King's Hall

![The King's Hall](under-kingshall.jpg)

- **What:** Tall carved stones and blue banners round the hall, a hanging ring of lights, the hero in the middle.
- **Where:** The Barrow Roads, the King's Hall at (-140, 120), the Great Barrow's heart.
- **Why:** Where the Sleeper King lies, the Great Barrow's boss (src/game/trials.ts).

## The Long Stair (L18-20)

![The Long Stair (L18-20)](under-longstair.jpg)

- **What:** The Long Stair's steps climbing into a dark tunnel, blue crystals and a blue toadstool beside them.
- **Where:** The Long Stair, from the well-house in the Hollow down to the Cold Hearth.
- **Why:** The deepest road, down to the cube's floor (src/world/under.ts, the stair tunnels).

## The Cold Hearth

![The Cold Hearth](under-coldhearth.jpg)

- **What:** The hero in a grey-blue cavern, low standing stones round the cold hearth behind him.
- **Where:** The Cold Hearth at (100, 32), the bottom of the zone.
- **Why:** The first fire the hills ever had, long gone out, where the final boss sleeps (src/data/roster.ts, the story bible).

## The Toadstool Drop

![The Toadstool Drop](under-toadstool.jpg)

- **What:** Giant toadstools and glowworm motes in the dark at the foot of the shaft, the hero among them.
- **Where:** The Root Halls, the Toadstool Drop shaft at (-216, -84).
- **Why:** A deep shaft of giant toadstools to bounce down, cap to cap (ZONE-DESCRIPTION.md, "The Toadstool Drop").
