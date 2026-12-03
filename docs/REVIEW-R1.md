# Zone review, round 1: Mossgate

> Written by: Claude (Opus 5.5 merger lane)

A review of this game as an MMO zone, made 2026-12-01 at commit
`3fa7f64`. Two reviewers played it separately and scored 56 criteria
out of 10 in six groups (G graphics, W zone and content, M a good and
fun MMO, A animation and detail, U UI and HUD, P polish); a third
merged the two. A `?` means nobody had the evidence to score it. Read
"Top ten gaps" and "Fix-first" for what to do next; `BORROW-R1.md`
beside this file is the build brief that follows from it.

**Evidence paths.** `O/` and `C/` are the Opus reviewer's shots and
logs and the Codex reviewer's captures and logs; they are kept outside
this repo. `CS/` and `Z/` are this repo at the commit above, and `M/`
is its `docs/media/`.

## How it was played

- Both lanes served a `git archive` copy of the SHA with the zone's
  `node_modules` linked, played in headless Chrome through
  `agent-browser` at phone portrait 402 x 874, phone landscape 874 x 402
  and desktop 1440 x 900, and lost servers or browser sessions to the
  shared machine along the way (none of it the game's fault).
- Opus played about 14 minutes by hand from a fresh save in three
  stretches (First Light, The Meadow Wakes, the Ford, killed by Old
  Gulper, the Archery Green, mossling and burrback packs, Stile and
  Millpond braziers, every screen, Marigold's cart), then one fight per
  band, Mother Brindle and Old Hush, staged by the zone's media adapter
  and fought for real; both the elite and the boss killed the hero.
- Codex played a fresh, unboosted 15:00 timed pass (First Light, Rain at
  the Shrine, the cart, the first pack, the Stile coffer, six pennants
  on the loaner boar, Silverquill, the Ford, the Millrace for gold,
  archery, the sling from Teasel), then staged band samplers, Burrbeard,
  the Thornring's first wave, the Lantern Market orbit, and Old Hush by
  hand to 4,746 HP before the zone's `tools/playthrough.js` finished the
  last chapter (it strikes the boss dead).
- The merger served nothing and opened no browser: the one score split
  and the factual splits were settled from the captures, the logs and
  the zone's code at the SHA (see Disagreements).

## Scores

| Id  | Criterion                       | Merged | Opus | Codex |
|-----|---------------------------------|-------:|-----:|------:|
| G1  | Look and feel                   |      6 |    5 |     7 |
| G2  | Detail of the zone              |      5 |    4 |     6 |
| G3  | Light and image                 |      6 |    5 |     6 |
| G4  | Composition                     |      5 |    4 |     6 |
| G5  | Biomes look distinct            |      6 |    6 |     7 |
| G6  | Effects                         |      6 |    6 |     7 |
| W1  | First five minutes              |      6 |    5 |     7 |
| W2  | Zone depth                      |      7 |    6 |     7 |
| W3  | Zone quests                     |      7 |    7 |     7 |
| W4  | Zone enemies                    |      7 |    7 |     7 |
| W5  | Special bosses                  |      5 |    5 |     6 |
| W6  | Combat activities               |      5 |    5 |     6 |
| W7  | Non-combat activities           |      7 |    6 |     7 |
| W8  | Exploring pays                  |      6 |    5 |     7 |
| W9  | Density and flow                |      6 |    7 |     6 |
| W10 | Built well                      |      4 |    4 |     5 |
| W11 | Happenings                      |      7 |    7 |     6 |
| W12 | Pillars and signature           |      7 |    7 |     8 |
| M1  | Feels alive                     |      4 |    3 |     6 |
| M2  | Levels and bands                |      7 |    7 |     7 |
| M3  | A hub                           |      6 |    8 |     6 |
| M4  | Quests, chat, shops as systems  |      6 |    6 |     6 |
| M5  | Loot and economy                |      6 |    6 |     6 |
| M6  | Core loop                       |      7 |    6 |     7 |
| M7  | Combat is fun                   |      6 |    6 |     6 |
| M8  | Movement and mounts             |      7 |    6 |     7 |
| M9  | Camera controls                 |      6 |    6 |     6 |
| M10 | Audio (coverage)                |      8 |    7 |     8 |
| M11 | World systems and return        |      7 |    7 |     7 |
| M12 | Verdict                         |      6 |    5 |     7 |
| A1  | Main character model            |      6 |    6 |     7 |
| A2  | Main character motion           |      6 |    5 |     6 |
| A3  | Combat animations               |      6 |    5 |     7 |
| A4  | Enemy models                    |      7 |    6 |     7 |
| A5  | Enemy animations                |      6 |    5 |     7 |
| A6  | NPC models                      |      6 |    5 |     7 |
| A7  | NPC animations                  |      5 |    4 |     6 |
| A8  | Mounts and creatures            |      7 |    6 |     7 |
| U1  | Title screen                    |      7 |    7 |     7 |
| U2  | Loading screen                  |      0 |    1 |     0 |
| U3  | HUD minimal                     |      4 |    5 |     4 |
| U4  | HUD on the phone                |      ? |    ? |     ? |
| U5  | HUD on desktop                  |      6 |    5 |     7 |
| U6  | Minimap                         |      6 |    7 |     6 |
| U7  | Zone map                        |      6 |    6 |     7 |
| U8  | Character and inventory         |      7 |    7 |     7 |
| U9  | Quest HUD and log               |      6 |    6 |     7 |
| U10 | Chat and shop UI                |      4 |    4 |     5 |
| U11 | Hints once, no dev chrome       |      5 |    6 |     5 |
| P1  | No placeholder                  |      5 |    5 |     6 |
| P2  | No slop                         |      5 |    5 |     6 |
| P3  | Holds up in a 360° orbit        |      5 |    4 |     5 |
| P4  | Physics                         |      5 |    5 |     5 |
| P5  | Stability                       |      6 |    6 |     6 |
| P6  | Frame rate                      |      ? |    ? |     ? |
| P7  | Sanity check of done            |      5 |    5 |     6 |

Every criterion below: score, strength, weakness, evidence.

### G: Graphics

**G1 Look and feel: 6.** Strength: A real storybook voice: the title
over the misty Hollow at amber dawn, turf roofs, bunting on the Archery
Green with a beacon tower on the far hill, and the little lamplighter
read as one cosy, illustrated-fable toon world. The caves carry the same
shape language into giant caps, the orange mushroom market and floating
glowworms.

Weakness: It is a plain low-poly kit, not Ni no Kuni: awake grass goes a
flat acid lime that loses the dawn's colour, the asleep mist washes
everything beige or grey, and many play frames are a big blank green
slope with lollipop or simple canopy clusters, so there is no wow from
the first frame of play. The cold boot shows the terrain and pond from
below before the title camera settles.

Evidence: O/06-title-p.png, O/30-green-lit.png, O/17-lit-gate.png,
O/60-golden-a.jpg, C/25-title-settled.png, C/24-boot-strip.jpg,
media/golden/06-meadow-awake.jpg, media/golden/14-market.jpg

**G2 Detail of the zone: 5.** Strength: The Hollow is dressed: lamps,
washing lines, a painted cart, flower boxes, lit windows and pitched
turf roofs, dense moving grass with little flowers, signs and props for
scale. The quarry giant and the mill wheel read as built things, and the
caves get mushrooms and glowworm specks.

Weakness: Detail sits at the sites and thins fast between them. Walls
are plain tan cuboids, cliff faces are pale banded slabs leaning on
broad shaders, the Thornring is a field of plain cylinders, cave floors
(Cold Hearth, mill) are flat untextured planes, and the foliage repeats.

Evidence: O/17-lit-gate.png, O/27-ford-look.png, C/16-third-brazier.png,
media/golden/09-giant.jpg, media/golden/12-thornring.jpg,
media/golden/16-mill-wheel.jpg, media/golden/17-cold-hearth.jpg

**G3 Light and image: 6.** Strength: A working 26-minute day with dawn,
dusk and night, sun shadows that seat the covered road and the lantern
props, fog, and a "morning spreads" grade that warms the ground round
every lit fire. Amber haze and pond reflections make the title feel like
dawn, and the shaft and lower caves use dark blues with small warm pools
of light well.

Weakness: Shading is flat and the fog heavy and milky, so mid-distance
forms are hidden rather than given depth, and the asleep zone looks
washed out more than misty and lit. The lit surface has hard transitions
and a uniformly luminous grass, and no contact shadow or AO seats the
props.

Evidence: O/16-lit-pond.png, O/23-road-south.png,
C/25-title-settled.png, media/features/day-night.jpg,
media/golden/07-canopy.jpg, media/golden/18-root-halls.jpg,
media/golden/13-mistfall.jpg

**G4 Composition: 5.** Strength: Some views are framed well: the pond as
a foreground on arrival, the Archery Green toward the beacon, the Hollow
from the pond, and the quarry giant, High Beacon and mill wheel as clear
destinations. Beacon Ridge looks back over the roads already crossed.

Weakness: The play camera is too close in portrait, so the hero fills
the middle and hides whoever you talk to or fight (Wren, Brindle, Old
Hush, every mossling), and dialogue never frames the speaker. The camera
tucks into walls, cottages and tree trunks on ordinary routes, losing
the hero or the view, and the cold title camera shows the pond's
underside.

Evidence: O/08-wren.png, O/09-talk-wren.png, O/53-oldhush.jpg,
O/52-a.jpg, C/03-pond-path.png, C/12-west-yard.png,
C/122-desktop-melee.png, C/24-boot-strip.jpg,
media/golden/10-high-beacon.jpg

**G5 Biomes look distinct: 6.** Strength: Under the hills each place has
its own key: the orange mushroom Lantern Market, cold blue glowworm
caves and Cold Hearth, root halls, the drowned places. Above, the green
yard, striped quarry, windy ridge, dark thicket crowns and bog water
read differently even in a portrait crop.

Weakness: The surface biomes share one green and one grass: meadow,
thicket, downs and ridge blur at range, and the downs' barrow read is
weak. You often learn where you are from a landmark or the zone banner
before the palette tells you.

Evidence: O/60-golden-b.jpg, O/50-band-4-6.jpg, C/10-south-road.png,
C/156-market-orbit.jpg, media/zone/thicket-above.jpg,
media/golden/08-bog-tor.jpg, media/golden/15-glowworms.jpg

**G6 Effects: 6.** Strength: The toon flames are the best asset in the
game: a bright core, orange edges, smoke and a glow that reads on the
weapon and across the yard. Hits get sparks, damage numbers and xp pops;
orange ground telegraphs and the beacon reveal make state changes read
at phone size; the death fade and damage vignette work.

Weakness: Rain is a layer of very fine streaks, thin even against a
solid cottage wall; the hit flash is a crude full-body red tint; large
orange attack fills drown the grass and small bodies in melee; and
"morning breaks" is a colour wash more than an effect.

Evidence: O/16-lit-pond.png, O/35-fight-board.jpg, O/50-band-4-6.jpg,
C/09-pond-flame.png, C/16-third-brazier.png,
media/clips/light-a-brazier.mp4, media/clips/morning-breaks.mp4,
media/combat/cobble-pelter.jpg

### W: Zone, content, world

**W1 First five minutes: 6.** Strength: The hook is lovely and quick:
you spawn by a quiet pond with a marker toward Wren, she has dry lines
("the sun never comes up"), a flame goes in your cupped hands and a
timer on your staff, and three braziers visibly wake the same yard, all
inside four minutes.

Weakness: Then the way goes unclear. The Meadow Wakes points at the
zone's South Gate, about 200 m off in the L16-18 Barrow Downs (`where:
'gate_south'`), not at the four meadow braziers, and a level-1 hero
followed it there. The Ford Brazier the chapter needs sits beside Old
Gulper (L10 elite), who killed a level-1 hero on approach; First Light's
single arrow also led to the pond brazier before Wren, and into the wall
rather than through the gate.

Evidence: O/11-accept.png, O/16-lit-pond.png, O/23-road-south.png,
O/24-map-p.png, C/06-first-light-dialogue.png, C/09-pond-flame.png,
C/18-shrine-lit.png, src/sim/quests/content/main.ts (main_meadow_wakes)

**W2 Zone depth: 7.** Strength: A lot of zone: six surface regions and
eight under-hill places, 55 fires, 13 courses, 3 mini dungeons, a wave
arena and levels 1-20 across six bands. The live route ran from the pond
through field, mill and marsh with different activities at each, and the
cave network adds a second town, routes, dungeons and enemy populations
under the same footprint.

Weakness: The richness is uneven: much of what both reviewers crossed
was empty open slope, races and fires sit beside plain hillside, and the
climb out of the bog after the Millrace cost minutes with nothing new to
find. Neither reviewer walked every region by hand.

Evidence: O/41-char-p.png, O/43-map-d.png, C/03-pond-path.png,
C/56-boar-approach.png, C/81-millrace.webm, C/87-mill-bank.png,
C/156-lantern-market.png, C/157-under-map-live.png, media/README.md,
src/data/roster.ts

**W3 Zone quests: 7.** Strength: A 13-chapter main quest with steps,
summaries and rewards: First Light makes three changes in the yard, and
The Meadow Wakes branches into four fires and pack fights before Teasel
pays out a real ranged weapon, the sling. Side content is real (Granny
Teasel alone offered eight named side quests; Rain at the Shrine was
finished in play), and the writing has charm throughout.

Weakness: Several chapters reuse the light-and-kill shape and come back
through the same hub talks, and the zone's own record admits five
chapter gates where following only the main objectives leaves you a
level short. Neither reviewer saw the whole chain by hand.

Evidence: O/40-screens-p.jpg, O/81-talk-d.png,
O/21-chapter-complete.png, C/28-rain-at-shrine.png,
C/39-wren-reward.png, C/113-meadow-quest-reward.png,
src/sim/quests/content/main.ts, NEXT.md

**W4 Zone enemies: 7.** Strength: Two kinds per band in every band
(mosslings and burrbacks, snuffers, marsh wisps, cobbles and pelters,
tor rams and gale crows, stone wardens and barrow bogles), under-hill
kin, a rare for each (Silverquill with its ball form and Goldcap
Mossling met live), five gate elites and six roaming ones. Nameplates
carry con colours, and Brindle at her own level is a real soft gate that
killed the hero.

Weakness: Under-hill kin are palette swaps of surface shapes (gloomling,
mudlurk, hushling), and some crossroads put a higher threat in reach
with no gate: the Ford elite sits on a level-1 objective. Both reviewers
sampled the late bands with staged loadouts and media spawns.

Evidence: O/33-fight-board.jpg, O/50-band-4-6.jpg, O/52-a.jpg,
O/53-brindle.jpg, C/49-first-pack.png, C/72-silverquill-fight.webm,
C/b46-thicket.webm, C/b1315-ridge.webm, C/b1618-downs.webm,
src/data/roster.ts, src/game/data/population.ts

**W5 Special bosses: 5.** Strength: Old Hush is a proper final boss:
huge, candle-hatted, barks on entry, a boss bar, telegraph floors and
adds, and a fire-and-cloak relationship in the Cold Hearth that uses the
mechanic the opening taught. Burrbeard announces himself on the west
road, and three dungeon bosses and the Thorn Queen exist with barks.

Weakness: Old Gulper (L10) is fought by accident twice on the main path:
on the approach to the Ford Brazier, and at the Millrace's gold finish,
which drops a level-3 hero into his attack radius. The Cold Hearth reads
as a flat grey cave more than a dressed set piece, and lighting it fires
the ending banner with Old Hush still at 8,743 HP. Neither reviewer beat
him by hand (one lost after a tenth of his 9,720 HP; one got him to
4,746 before the zone's bot finished).

Evidence: O/53-oldhush.jpg, C/82-millrace-result.png,
C/116-burrbeard-approach.png, C/132-old-hush-exchanges.webm,
C/138-premature-hearth.png, C/155-burrbeard-finish.png,
media/combat/boss-sleeperking.jpg, src/game/trials.ts:86

**W6 Combat activities: 5.** Strength: The Thornring is a distinct
five-wave round with three rings and thorns closing in, started live by
carrying fire into it (the first wave was fought under the closed
hedge). Snuffer raids, a bounty panel with hunts and joke-titled wanted
elites, and the inn's trophy wall add variety, and the rare and the
packs ask for different timings.

Weakness: The bounty board has no way in during play: the prop gives no
prompt even with two wanted rewards ready, and nothing in the world or
in any talk menu opens the bounty window (it was reached only by a debug
call). Many early combat activities are ordinary packs, and the Millrace
exit serves up an elite with no approach.

Evidence: C/50-mossling-fight.webm, C/152-thornring-wave.png,
C/153-thornring-fight.png, C/158-bounty-debug-panel.png,
C/159-physical-bounty-board.png, C/bounty-access.json,
O/33-fight-board.jpg, media/features/thornring.jpg,
src/ui/windows.ts:128 (no caller)

**W7 Non-combat activities: 7.** Strength: 13 timed courses over and
under (crag, millrace, toadstool drop, updraft hall, rafts), a glide, a
boar to ride and the Walking Hill to climb. Played live: sheltering the
wet shrine spirit with a leaf, six pennants on the loaner boar, 50 at
the archery butts with Pip's borrowed bow, and the barrel over the weir
for gold at 21.70 s, each a different input.

Weakness: Bryony's greeting gives no route to the loaner flag, and a
missed boar gate took several tries to regain. The barrel barely steers
and its gold finish drops the rider into a much stronger elite. The
glide and the Walking Hill climb were seen in media only.

Evidence: C/28-rain-at-shrine.png, C/59-boar-ride.webm,
C/81-millrace.webm, C/82-millrace-result.png, C/98-archery-play.webm,
C/101-archery-finish.png, O/51-walking-hill-1.png, O/61-features.jpg

**W8 Exploring pays: 6.** Strength: Discovery banners with xp land
often. A mossy coffer tucked behind the Stile hedge was found and
opened, and its placement rewards looking behind cover; higher-tier
coffers sit on hills and hedges, and treasures (30 bottled dewdrops,
glowstones) trade with the moss spirit.

Weakness: Nothing is hinted: the map and compass send you back to the
chapter marker rather than suggesting a local hunt, the treasure list is
a bare counter, and the zone's own notes call for a hint pass.

Evidence: C/53-stile-brazier.png, C/55-cache-loot.png,
O/40-screens-p.jpg, src/game/data/population.ts,
src/game/data/underpop.ts, NEXT.md

**W9 Density and flow: 6.** Strength: Timed by the game clock with tool
pauses left out, the first 15:00 held 23 notices (mean 39 s), 21
interactions or encounter attempts (mean 43 s) and two set pieces (the
Hollow waking near 4:00, the Millrace); the first pack, the Stile coffer
and the loaner made a strong 90 s stretch. The second timing saw a
notice every 25-40 s in the Hollow.

Weakness: The averages hide troughs: about 2:55 with no new notice after
the Millrace (Gulper, respawns, the climb back), 60-90 s gaps out on the
meadow, and time lost to the wrong-way waypoint. Early interactions
cluster round repeated fire and dialogue actions, and the first set
piece is small.

Evidence: C/manual-play-log.json, C/w9.md, C/28-rain-at-shrine.png,
C/55-cache-loot.png, C/81-millrace.webm, O/07-start.png to O/36-mill.png

**W10 Built well: 4.** Strength: The south road, the Stile lane and the
course flags give trips a shape, the meadow creek can be followed into
the weir and bog, walking and swimming carry momentum, climbing up most
slopes works, and the zone's walker bot passes every leg.

Weakness: Walking a straight line snags: on the Hollow yard wall, on
Fennick's props on the east approach, on a cliff under the Ford Brazier
(it sits on a ledge between a 262 m top and a 245 m foot) and under the
Archery Green bank. The Millrace exit and the ford cost over a minute up
steep banks with no visible way back, and the Long Stair is 51° by the
zone's own note.

Evidence: O/22-leaving-hollow.png, O/27-ford-look.png, O/29-green.png,
C/46-east-road.png, C/82-millrace-result.png, C/86-up-the-weir.png,
C/91-shallow-crossing.png, NEXT.md ("Known rough edges")

**W11 Happenings: 7.** Strength: Things start without you: rain at the
shrine with no acceptance (shelter the spirit for a small reward), the
Walking Hill striding past mid-fight, snuffers putting your braziers out
(a real fail branch, seen live in both runs), Mistfall changing the
valley and asking for the beacons back, the stampede, and the Thornring
timer.

Weakness: The signal from afar is weak: a toast, not smoke or a sound
you can follow, and the rain reads through its toast more than its sky.
Snuffer toasts pile up three at once, two of them identical. Mistfall
and the raid's late states were seen in source and media only.

Evidence: O/50-band-4-6.jpg, O/50-band-7-9.jpg, O/35-fight-board.jpg,
C/28-rain-at-shrine.png, C/159-physical-bounty-board.png,
media/golden/13-mistfall.jpg, src/game/happenings.ts

**W12 Pillars and signature: 7.** Strength: "Light wakes the land" is
real in the first minutes: every fire you light greens the ground, opens
flowers and moves a "morning" meter, and your staff's flame is a timer
you refuel at fires. Sharing a leaf with the shrine spirit and dropping
a barrel off the millpond show other sides of the same fable, and the
original's charm is all through the writing.

Weakness: The waking is a ground tint, not mist visibly rolling back,
and the lit surface loses the dawn's delicate colour. The climax beat
("Morning, all the way down") fires on the wrong event, and an early
barrel ride that ends at a high-level elite works against the charm.

Evidence: O/15-light-2s.png, O/16-lit-pond.png, O/41-char-d.png,
C/09-pond-flame.png, C/28-rain-at-shrine.png,
C/138-premature-hearth.png, media/clips/morning-breaks.mp4

### M: Good and fun MMO

**M1 Feels alive: 4.** Strength: The yard has life at the inn, kiln,
pond and stable: folk stand at their jobs with work poses (hammering,
sweeping, sitting), fidget, gesture as they talk and turn to you;
spirits live in the Hollow, and the world runs happenings without you
(rain, snuffer raids, the Walking Hill).

Weakness: Nobody walks a routine (folk.ts: "standing where their work
is"), there are no other adventurers, ghosts or player traces, and there
is no chat at all, so the Hollow reads as a diorama of standing NPCs
rather than an MMO population.

Evidence: O/08-wren.png, O/80-explore-d.png,
C/06-first-light-dialogue.png, C/28-rain-at-shrine.png,
C/31-gate-approach.png, src/game/folk.ts

**M2 Levels and bands: 7.** Strength: Levels come from kills (the first
mossling pack gave level 2 and a bigger health pool), every region
banners its band ("LEVELS 1-3 Dewfall Meadow"), nameplates carry levels
and con colours (red, orange, yellow, green, grey by level gap), and Old
Ashby and Fennick show a grey "!" at level 1 while Wren's is yellow.

Weakness: The bands are not on the zone map, and the zone's own record
lists five main-chain gates where quest-only play arrives a level short,
so you must grind or take side work. Discovery, courses and quests also
give xp, so kills are not the only source.

Evidence: O/08-wren.png, O/23-road-south.png, O/33-fight-board.jpg,
C/46-east-road.png, C/49-first-pack.png, C/52-pack-cleared.png,
src/game/foes.ts:376, NEXT.md

**M3 A hub: 6.** Strength: Three tiered givers (Teasel 1-6, Fennick
7-12, Ashby 13-20), a pedlar's cart, a charcoal burner's kiln, a basket
weaver, a stable, an inn with a trophy wall, a bounty board and a
moss-spirit trader, all in one walled yard round a pond. Buying, selling
and hand-ins with different folk worked.

Weakness: Some services are dead: the bounty board has no prompt or talk
route, Bryony's "Visit the stable" just re-enters her greeting (the
'stable' job has no handler, and by the code neither has the root lift
keeper's 'lift' job), and the hub is small and static, its folk hidden
behind the hero when you talk.

Evidence: O/24-map-p.png, O/44-shop-p.png, O/81-talk-d.png,
C/41-cart-talk.png, C/45-stable-loop.png, C/108-bounty-board.png,
C/159-physical-bounty-board.png, C/bounty-access.json,
src/game/folk.ts:183, src/ui/win-dialogue.ts:252

**M4 Quests, chat, shops as systems: 6.** Strength: Accept, track,
untrack and turn in work; talk, buy and sell work and feel finished
(acorns went 10 to 2 to 5 through a purchase and a sale), and quest
boxes and shop stock show their requirements.

Weakness: There is no chat system of any kind, in the menus or the
world, so the talk half of the criterion is missing.

Evidence: O/11-accept.png, O/21-chapter-complete.png,
O/45-shop-sell-p.png, C/19-quest-log.png, C/43-shop-purchase.png,
C/44-shop-sell.png, src/ui/ (no chat)

**M5 Loot and economy: 6.** Strength: Brass acorns from kills, oddments
to sell, cakes and treats to buy, weapons unlocked by level, kiln,
weapon and basket upgrades, Tuft's collectible trades, and death costs
acorns (24 at L7, 182 at L20), which is a real sink.

Weakness: By the late saves acorns pile into thousands with little to
spend on; loot is mostly acorns and grey oddments, and early quest
rewards duplicate cart weapons. Lamp Oil is broken: it is used up but
never relights your flame, despite "re-lights your flame anywhere" (no
game code applies its relight effect).

Evidence: O/35-fight-board.jpg, O/44-shop-p.png, C/43-shop-purchase.png,
C/125-cold-hearth-loadout.png, C/126-lower-lantern.png,
src/sim/data/items.ts:80, src/sim/sim.ts:367, media/hud/shop-kiln.jpg

**M6 Core loop: 7.** Strength: Fight, acorns and xp, level, buy or earn
the next weapon, go to the next band: the first four mosslings took the
hero to level 2, level 3 came at the Millrace, and the fresh 15-minute
session ended on Teasel's sling, which changes the camera and combat at
once. Chapters end on a reward card.

Weakness: That first 15 minutes includes a long stretch recovering from
the course exit and two hub talks before the sling, and the five known
level gates make the loop stall on quest-only play.

Evidence: O/21-chapter-complete.png, C/50-mossling-fight.webm,
C/52-pack-cleared.png, C/82-millrace-result.png,
C/113-meadow-quest-reward.png, NEXT.md

**M7 Combat is fun: 6.** Strength: Fair by design (two melee tokens),
with wind-up states, orange ground telegraphs, stagger and poise. The
staff's roll, directional light hits, charged heavy and circular skill
reward different timings, Silverquill's ball form plays unlike a pack,
and elites can kill you.

Weakness: The camera puts the hero over the target and loses enemies
outside the portrait cone, so hits land from off screen with no
directional warning. A button-masher beats every normal band, floating
wisps are out of melee reach with no lock or assist, and the Millrace
exit throws a level-3 hero into Gulper.

Evidence: O/50-band-4-6.jpg, O/50-band-7-9.jpg, O/53-oldhush.jpg,
C/49-first-pack.png, C/50-mossling-fight.webm,
C/72-silverquill-fight.webm, C/83-millrace-bog-exit.webm,
src/game/combat/world.ts (maxMeleeTokens = 2)

**M8 Movement and mounts: 7.** Strength: About 6 m/s on foot (140 m in
23 s), easing into a run and a sprint; climbing, ropes and a glide; and
the loaner boar's momentum and jump make a different way to travel, with
the first pennant quick to reach.

Weakness: Steep slopes and walls stop you dead, hard corrections on a
slope steer the boar past the line or need a slow turn back, and the
glide was seen in media only.

Evidence: C/57-boar-run-start.png, C/59-boar-ride.webm,
C/61-boar-second-pennant.png, C/12-west-yard.png,
O/22-leaving-hollow.png, media/clips/glide.mp4,
media/features/boar-ride.jpg

**M9 Camera controls: 6.** Strength: The camera rule (third person, first person while the bow is drawn) is met: drawing the bow or the
sling (R) eases into first person in about 0.4 s with a usable reticle
and a visible weapon, and holstering returns to third person, in
portrait, landscape and desktop.

Weakness: On desktop right-click is the heavy attack and held charge,
not an aim toggle, and the third-person boom sits too close in portrait.

Evidence: O/84-fp-bow-d.png, C/97-archery-first-person.png,
C/114-landscape-sling.png, C/121-desktop-first-person.png,
C/desktop-camera.txt, src/game/input.ts (button 2 is heavy)

**M10 Audio (coverage): 8.** Strength: A generative folk score with keys
or modes for all 14 areas and separate hub, cave, night, mist, combat
and boss arrangements; ambience beds (rain, surface wind, birds, owls,
frogs, cave drips, water); and about 86 SFX and stingers across weapons,
enemies, UI and events.

Weakness: Scored on coverage from the code and the media record. Neither
lane could hear it, so the sound itself, the balance and the transitions
are `?` until Jake listens.

Evidence: src/audio/music.ts, src/audio/ambience.ts, src/audio/sfx*.ts,
media/README.md

**M11 World systems and return: 7.** Strength: Day and night (evening
into night seen on the Archery Green), rain, Mistfall, 55 fires to
light, course personal bests and medals, bounties, titles and a trophy
wall, coffers and collectibles: more than three reasons to come back.

Weakness: Return is all solo completion: no resets, ghosts or shared
traces to chase, and outside the scripted weather the day mostly changes
light and ambience.

Evidence: O/41-char-d.png, C/82-millrace-result.png,
C/101-archery-finish.png, media/features/day-night.jpg,
media/hud/trophies.jpg, src/data/roster.ts

**M12 Verdict: 6.** Strength: The writing, the lamplighter idea and the
contrast between a lived-in hub, a simple meadow outing and a stranger
world below make you want the next chapter, and Old Hush's dark and
exposed phases belong to the fire mechanic the opening taught.

Weakness: One reviewer lost to the boss and would come back for the
charm, not the play; the other would play another zone, but found the
early victory banner dulls the payoff and the Millrace-to-elite handoff
asks too much of a new player. The world between set pieces is thin and
the camera fights you.

Evidence: O/53-oldhush.jpg, C/132-old-hush-exchanges.webm,
C/138-premature-hearth.png, C/141-old-hush-ring.png,
C/150-completed-chapter.png

### A: Animated and detailed

**A1 Main character model: 6.** Strength: A cute toon lamplighter with a
tapered ginger hood, cape, backpack and satchel, little boots and a
two-handed staff; the silhouette stays legible on grass and in caves,
and the held weapon (staff, axe, bow, billhooks, sling) visibly changes
the rig, with hands and weapon shown in the ranged view.

Weakness: From behind, where you see it most, the hood reads as a big
orange gourd that fills the portrait screen. Close views show a simple
face and rigid joints, and gear beyond weapons and trinkets does not
change the outfit.

Evidence: O/20-hollow-view-awake.png, O/07-start.png,
C/16-third-brazier.png, media/combat/axe.jpg,
media/combat/longbow-shot.jpg, media/hud/character-weapons.jpg

**A2 Main character motion: 6.** Strength: Runs, turns, climbs, rides,
glides and ragdolls on death; the hero leans into direction changes,
gains a distinct sprint, lands with a small camera dip, and run, roll
and mount read as separate states.

Weakness: The leg cycle is uniform on slopes, hard corrections slide the
body before it turns, and the limbs barely adjust to steps or roots. The
hero stands dead still against walls and slopes and clips into Wren in
conversation.

Evidence: C/50-mossling-fight.webm, C/59-boar-ride.webm,
O/09-talk-wren.png, O/50-band-10-12.jpg, O/53-brindle.jpg,
media/clips/canopy.mp4

**A3 Combat animations: 6.** Strength: The staff has a readable wind-up,
a wide multi-part swing and a fiery sweep, with a heavy, a dodge, impact
flashes, a short hit-stop, sparks and big numbers; mosslings react when
hit.

Weakness: The hurt reaction is a flat red tint over the whole body, and
the hero's own swing is hidden behind the hero from the camera. Light
attacks look small against the bright hillside, short enemy reactions do
not sell every blow, and in portrait flourishes run off the frame.

Evidence: O/35-fight-board.jpg, O/50-band-4-6.jpg,
C/50-mossling-fight.webm, media/clips/greatsword.mp4,
media/combat/burning-arc.jpg

**A4 Enemy models: 7.** Strength: Clear, charming silhouettes per kind:
mushroom-capped mosslings, spiny rolling burrbacks, hooded snuffers with
candle-snuffer hats, rock cobbles, menhir wardens, sheet-ghost bogles
and long gale crows. Gate elites read as relatives of the local fauna,
and Old Hush in hanging purple cloth is a striking scale-up.

Weakness: Simple low-poly forms with little surface detail; rares lean
on a recolour and a new name, under-hill kin reuse surface shapes, and
dark purple foes lose detail against cave backgrounds.

Evidence: O/35-fight-board.jpg, O/52-a.jpg, O/53-oldhush.jpg,
media/combat/mossling-burrback.jpg, media/combat/galecrow-torram.jpg,
media/combat/rares.jpg, media/combat/hushling.jpg

**A5 Enemy animations: 6.** Strength: Idle, wander, alert, strafe,
wind-up, attack, recover, stagger and flee states all ran in fights,
with telegraph floors; burrbacks curl into rolls, rams charge, and Old
Hush floats, gathers for waves and recovers into a turn, with elite
barks.

Weakness: Small ordinary wind-ups are hard to read in bright grass or
when a pack spreads round the camera, and deaths are a quick shared
squash-and-fade, so small foes all die alike.

Evidence: O/52-a.jpg, C/50-mossling-fight.webm,
C/72-silverquill-fight.webm, C/b1315-ridge.webm,
C/132-old-hush-exchanges.webm, media/clips/boss-old-hush.mp4

**A6 NPC models: 6.** Strength: Wren's wide hat and lantern, Old Ashby's
white beard, the seated Teasel, the woolly root-folk and Tuft's round
moss body give roles and shapes you can tell apart, with readable
nameplates and props beside each trade.

Weakness: Small plain figures built from the hero's kit: at play
distance they blur together and a second look relies on hats and name
tags, and the shallow portrait camera leaves faces unreadable even in
dialogue.

Evidence: O/08-wren.png, C/06-first-light-dialogue.png,
C/18-shrine-lit.png, media/zone/under-market.jpg, media/hud/talk-p.jpg,
media/features/rain-at-the-shrine.jpg

**A7 NPC animations: 5.** Strength: Breathing, fidgeting, looking at you
as you pass and turning to face you in talk; authored work poses for
hammering, sweeping and sitting, and chatty folk gesture while the text
runs.

Weakness: No routines: folk spend the whole visit on one spot, with idle
breathing and periodic gestures doing the work, and the dialogue camera
puts the hero over them, so their talk animation is barely seen.

Evidence: O/09-talk-wren.png, C/06-first-light-dialogue.png,
C/07-quest-offer.png, src/game/folk.ts (WORK, CHATTY)

**A8 Mounts and creatures: 7.** Strength: The boar has a moving snout
and a compact running shape that stays readable with a rider on top
(ridden live); the glide stance and thistledown give a different
silhouette; the Walking Hill, a moss-backed spirit striding the east,
and the wet shrine spirit are on style.

Weakness: The boar's repeated leg cycle and stiff saddle pose look
simple on long runs, and background critters and floating spirits move
more lightly than the lead animals.

Evidence: C/59-boar-ride.webm, O/50-band-7-9.jpg,
O/51-walking-hill-1.png, media/clips/boar.mp4, media/clips/glide.mp4,
media/clips/walking-hill.mp4

### U: UI and HUD

**U1 Title screen: 7.** Strength: A big storybook serif over the live
Hollow at dawn, a slow shot past the pond, "A lamplighter's morning" and
"Tap to begin" or "Tap to carry on": entering feels like opening a book,
one tap takes the camera into the same yard, and no settings screen
stands in the way.

Weakness: Both reviewers saw the first boot frame as a broken
upside-down render (the terrain and pond from below) before the camera
settles. Under automation the title skips itself; the clean capture
needs `?title=1`.

Evidence: O/06-title-p.png, O/32-title-carry-on.png, O/90-boot.jpg,
C/24-cold-boot.webm, C/25-title-settled.png

**U2 Loading screen: 0.** Strength: The world builds in about 1.4 s, so
the wait is short, and nothing asks for a second confirmation.

Weakness: There is no loading screen: a blank page, a flat sky and the
glitched upside-down frame, then the title, with no loading art, text or
progress.

Evidence: O/04-load-250ms.png, O/90-boot.jpg, C/24-cold-boot.webm,
C/24-boot-strip.jpg, index.html, src/main.ts

**U3 HUD minimal: 4.** Strength: The middle stays mostly clear, the
waypoint is one arrow, the tracker is compact, and the HUD has one
colour and icon language; flame time, boss health and the next
interaction are easy to find.

Weakness: HP, XP, acorns, five menu buttons, the minimap and the tracker
stay up in peaceful travel. Toasts stack two or three deep with
duplicates (three snuffer toasts, two identical), loot lines add a third
channel, and the Millrace result and Old Gulper's title render on top of
each other.

Evidence: O/07-start.png, O/36-mill.png, O/33-fight-board.jpg,
C/03-pond-path.png, C/82-millrace-result.png,
C/159-physical-bounty-board.png

**U4 HUD on the phone: ?.** Strength: Emulation only, `?` by the rubric
anchor. Portrait has a floating stick bottom left and six thumb buttons
bottom right round a large primary (84 px, about 17 % of width), a
five-button menu row and HP top left, the minimap and tracker top right.
Landscape follows Genshin (stick left, buttons right, HP bottom centre)
with a 94 px primary and seven other action or item buttons; the
right-hand buttons stay put within each view.

Weakness: Overlaps measured: in portrait the toast stack runs into the
tracker, the archery clock and the tracker intersect by about 60 x 61
px, and the Millrace result overlaps the elite's stat group; in
landscape the extra fire button covers about 66 x 62 px of the tracker.
Touch feel and safe areas wait for a real phone.

Evidence: O/36-mill.png, O/72-landscape.jpg, O/16-lit-pond.png,
C/97-archery-first-person.png, C/114-landscape-sling.png,
C/hud-portrait.json, C/hud-landscape.json

**U5 HUD on desktop: 6.** Strength: At 1440 x 900 the desktop layout
gives the minimap and tracker a right column, a bottom action bar with
key badges (LMB, RMB, Q, R, Space, Shift, 1, 2) with HP and XP above it,
and a log panel; the wide view leaves room for a real first-person
reticle.

Weakness: Not a full GW2 or Black Desert HUD: no chat dock, no target
frame, small type for the screen, a fixed bar with no reconfiguration,
and panels carried over from the phone. The log keeps the stale opening
hint for good.

Evidence: O/80-explore-d.png, O/84-fp-bow-d.png,
C/121-desktop-first-person.png, C/122-desktop-melee.png,
C/hud-desktop.json

**U6 Minimap: 6.** Strength: A round, rotating terrain disc with a rim
that reads on sky and grass, showing roads, water, lit and cold fires,
folk, places, foes as red dots and the region name under it.

Weakness: It does not mark the next goal on its rim, it greys out over
the downs, and in the yard a stack of blue dots and yellow diamonds is
hard to decode without the legend; distance and target name are clearer
on the main waypoint.

Evidence: O/30-green-lit.png, O/23-road-south.png, O/80-explore-d.png,
C/04-map-portrait.png, C/09-pond-flame.png

**U7 Zone map: 6.** Strength: A painted parchment relief with pan and
zoom, centred on the hero, with a legend, lit and cold fires, folk,
courses, your goal, a woken-area glow, and an under-hills tab of its own
that opens as a discovery.

Weakness: No region names or level bands on the map, so you cannot plan
a route by band; the hub pins bunch, an objective marker can cover its
destination, and the goal pin pointed into the L16 downs. Single-zone
clean room, scored as a zone map, cap 8.

Evidence: O/24-map-p.png, O/43-map-d.png, O/72-landscape.jpg,
C/04-map-portrait.png, C/157-under-map-live.png, src/ui/win-map.ts

**U8 Character and inventory: 7.** Strength: Clear parchment windows:
the pack's slot grid with item cards, effects, sell prices and a use
button, with quest items and treasures kept apart; the character sheet
shows power, flame and kiln stats, titles, the morning meter, and
weapons and trinkets separately.

Weakness: No hero model or gear doll on the character screen, a lot of
small text in portrait, desktop windows small for the screen, and
comparing gear takes several taps through a list and a side detail.

Evidence: O/40-screens-p.jpg, O/41-char-d.png, C/20-bag.png,
C/21-character.png, media/hud/character-weapons.jpg

**U9 Quest HUD and log: 6.** Strength: The log is excellent: Main, Side
and Done tabs, chapters with percent, step, objectives with counts,
rewards, track and untrack. The tracker is clear, and First Light's
counter climbs as each brazier catches.

Weakness: The next step is not always clear: The Meadow Wakes' waypoint
points at the South Gate in the wrong band, an area goal points at the
middle of the pond rather than the brazier, First Light first sends one
pin along the pond route, and the open chapter list fills the portrait
panel.

Evidence: O/40-screens-p.jpg, O/23-road-south.png, O/13-brazier.png,
C/08-quest-accept.png, C/09-pond-flame.png, C/19-quest-log.png

**U10 Chat and shop UI: 4.** Strength: The shop is quick and clear: Buy
and Sell tabs, the acorn balance, level locks shown, tap to sell one and
hold to sell a stack; a treat bought and a cake sold in a few taps with
visible feedback.

Weakness: Chat does not exist: no icon, badge or entry. In portrait the
stock and the detail sit in separate regions that need scrolling for
later goods.

Evidence: O/44-shop-p.png, O/45-shop-sell-p.png, C/42-shop-portrait.png,
C/43-shop-purchase.png, C/44-shop-sell.png

**U11 Hints once, no dev chrome: 5.** Strength: No dev chrome or
diagnostic widgets for players; the stick hint is light, the opening
compass and context prompt teach the yard through the first talks, and
settings carry a controls page.

Weakness: Hints are not shown once and retired: the desktop log keeps
"Find Wren Tallow by the hearth. WASD walk..." for good (still there at
chapter five), cold braziers and offers repeat their prompts, and there
is no first-use intro for gesture zones, draw or dodge.

Evidence: O/80-explore-d.png, O/84-fp-bow-d.png,
C/122-desktop-melee.png, C/06-first-light-dialogue.png,
media/hud/menu-controls.jpg, src/game/things.ts

### P: Polished, no slop

**P1 No placeholder: 5.** Strength: No grid floors, stencils or grey
boxes: side rooms, enemy families, props and inventory icons are
made-for-world art, coloured and on style.

Weakness: Plain blocks do stand-in work: the yard walls, the Thornring
stones, the quarry steps, bare rock faces that look newly blocked out,
and flat untextured cave floors; the boot frame exposes the hidden
terrain shell.

Evidence: O/17-lit-gate.png, C/12-west-yard.png, C/24-boot-strip.jpg,
media/golden/12-thornring.jpg, media/golden/09-giant.jpg,
media/zone/quarry-wide.jpg, media/golden/17-cold-hearth.jpg

**P2 No slop: 5.** Strength: One style end to end: the painted map,
serif text, wood-and-brass UI and live scenery share a storybook
palette, and bronze fire baskets and ember effects recur above and below
ground.

Weakness: The lime grass after waking, the milky mist and hard mist
fills, overlapping toasts, orange fight overlays that swamp a view,
abrupt joins from dressing to bare terrain, and a camera that hides the
action read as unfinished.

Evidence: O/36-mill.png, O/17-lit-gate.png, C/12-west-yard.png,
C/16-third-brazier.png, media/clips/staff-fight.mp4,
media/golden/13-mistfall.jpg

**P3 Holds up in a 360° orbit: 5.** Strength: From hubs and paths it
holds: the coffer, hand tools, lamps and roads stand up close, four
views round the Lantern Market keep readable silhouettes and stalls, and
the boar and rider hold from the front.

Weakness: Turn off the road and you meet blank banded cliffs, sparse
upper slopes and large rock seams; the camera passes into trunks, walls,
the inn and cliff faces by the ford, and the pond's underside shows at
boot.

Evidence: O/27-ford-look.png, O/26-ford-lit.png, O/52-a.jpg,
C/156-market-orbit.jpg, C/55-cache-loot.png, C/87-mill-bank.png,
C/24-boot-strip.jpg

**P4 Physics: 5.** Strength: Walking, jumps, slopes, climbing, swimming
and water entry, knockback, the coffer and the barrel descent carry
through; the boar skids, bodies resist solid stone, and nothing floated.

Weakness: The hero clips into Wren in conversation and stops dead on
walls. The camera loses the hero behind the Hollow wall, pushes into
roofs, and after the Ford Brazier respawn sits against a rock face; the
east road leads into the drover's props; and there is no fall damage
(the quarry jump is the fastest way down, per the zone's notes).

Evidence: O/09-talk-wren.png, O/22-leaving-hollow.png,
C/12-west-yard.png, C/46-east-road.png, C/77-ford-recovery.webm,
C/78-ford-recovery.png, NEXT.md

**P5 Stability: 6.** Strength: No page errors in either run's play, no
soft locks, and every death woke the hero at a fire (three respawns in
one run); a normal reload kept the level, quest completions and the
sling through combat, UI changes and two hand-ins.

Weakness: The upside-down first frame on every boot; the ravine and ford
recovery took repeated attempts and a death. Headless desktop logged
pointer-lock document errors, an environment limit, not counted against
the game.

Evidence: O/90-boot.jpg, C/manual-play-log.json,
C/77-ford-recovery.webm, C/83-millrace-bog-exit.webm,
C/stage-errors.json, C/desktop-pointer-lock.json,
C/final-browser-errors.json

**P6 Frame rate: ?.** Strength: Headless Chrome on the shared Mac at
portrait 402 x 874 in the Hollow. One sample: median frame 16.4 ms, p95
21.4 ms, max 23.7 ms, 446 draw calls, 1.33 M triangles, 793 geometries,
60 textures, 136 MB JS heap, with the frame governor at pixel ratio 1.
The other: 59.8 frames/s, p95 16.8 ms, 436 draw calls, 1.31 M triangles,
149 MiB heap.

Weakness: No in-game perf overlay, and these are headless numbers under
shared load, not the phone. Real iPhone pacing, heat and Safari memory
stay `?` until Jake plays it.

Evidence: its draft P6 (perf sample), C/perf-portrait.json,
src/render/engine.ts

**P7 Sanity check of done: 5.** Strength: Death and restart work every
time ("You wake by the Pondside Brazier. The mending cost 24 acorns.").
A fresh, unboosted start reached level 3 and two chapters with progress
kept, and the final chapter, staged from a save, ran five objectives, a
hand-in and the epilogue scene after The Last Ember.

Weakness: Nobody ran level 1 to the boss: the zone's own 129-leg route
uses an invulnerable walker, and the one finished ending had the zone's
bot strike Old Hush dead (`Game.strike`, a debug boost) after a manual
fight to 4,746 HP. There is no "zone complete" card, only a
chapter-complete line and an epilogue talk, and the "Morning, all the
way down" banner fires on lighting the Cold Hearth while Old Hush still
lives.

Evidence: O/53-brindle.jpg, O/53-oldhush.jpg, C/manual-play-log.json,
C/138-premature-hearth.png, C/150-completed-chapter.png,
C/final-chapter-bot-log.json, NEXT.md, src/game/trials.ts:83-86

## Category scores

| Category                 | Merged | ? | Opus | Codex |
|--------------------------|-------:|--:|-----:|------:|
| G Graphics               |   5.67 | 0 | 5.00 |  6.50 |
| W Zone, content, world   |   6.17 | 0 | 5.92 |  6.58 |
| M Good and fun MMO       |   6.33 | 0 | 6.08 |  6.58 |
| A Animated and detailed  |   6.12 | 0 | 5.25 |  6.75 |
| U UI and HUD             |   5.10 | 1 | 5.40 |  5.50 |
| P Polished, no slop      |   5.17 | 1 | 5.00 |  5.67 |
| **Overall**              |   5.76 | 2 | 5.44 |  6.26 |

A category is the mean of its scored criteria; the overall is the mean
of the six categories. `?` rows (U4, P6) are left out of the means and
counted in the `?` column.

## W9 timings

The rubric's anchor counts as a notice something new to see or hear
about; loot lines, chat lines, streak pops and repeated toasts are HUD
noise. Codex's pass follows it: a fresh level-1 save, game clock, tool
pauses out, kills inside a pack and repeated prompts not counted. It is
the timing this score rests on.

| Measure (codex, first 15:00)  | Count | Mean gap | Rubric   |
|-------------------------------|------:|---------:|----------|
| New notice                    |    23 |     39 s | 20-40 s  |
| Interaction or encounter      |    21 |     43 s | 1-2 min  |
| Set piece                     |     2 |   7.5 min| 5-15 min |

- 0:00-3:00: yard, Wren, rain at the Shrine and the inn, bounty board,
  stable, Dewfall Meadow; took First Light, lit three fires, sheltered
  the wet spirit (~1:21).
- 3:00-6:00: Marigold, Bryony, the Long Stair, first mosslings, a wild
  boar, the coffer, the Boar Run flags; handed in, traded, cleared a
  pack to level 2, lit a fire, opened the coffer, took the loaner.
- 6:00-9:00: Silverquill, Mill Pond, Meal Tom, the Bog, the Ford, Old
  Gulper; six pennants, the rare, the Ford Brazier, the barrel over the
  weir (~8:47).
- 9:00-12:00: Archery Green only; fled Gulper, the ford climb back, the
  millpond fire, archery started. The longest gap, about 2:55.
- 12:00-15:00: the meadow reveal, Granny Teasel; archery done, the Green
  fire, a second pack, the hand-in at 15:00.

Opus's first stretch, on a clock that includes tool pauses (so its gaps
run long), agrees on the shape:

| t (s) | What                                        | Kind        |
|------:|---------------------------------------------|-------------|
|    50 | Hollow at first light, marker to Wren       | notice      |
|    65 | Discovered The Yard; Wren and Old Ashby     | notice      |
|    80 | Talk to Wren, take the first flame          | interaction |
|   176 | Pondside Brazier lit, the ground wakes      | interaction |
|   218 | Gate Brazier lit                            | interaction |
|   231 | Shrine Brazier; Tuft; "mist slides off"     | set piece   |
|   255 | Kettle and Wick; chapter complete card      | interaction |
|   284 | Discovered Bounty Board                     | notice      |
|   303 | Dewfall Meadow, "LEVELS 1-3" banner         | notice      |
|   316 | Discovered The Boar Run                     | notice      |
|   322 | Barrow Downs, L16-18 (wrong-way waypoint)   | notice      |
|   412 | Discovered The Ford                         | notice      |
|   471 | Old Gulper's bark and boss bar              | notice      |
|   481 | Killed; wake at the Shrine Brazier          | interaction |
|   505 | Discovered Bryony's Stable                  | notice      |
|   685 | Archery Green, brazier lit                  | interaction |

Both: a notice every 25-40 s in the Hollow, gaps of 60-90 s on the
meadow and a near-three-minute trough after the Millrace; it ebbs and
flows, but the first set piece is small.

## Top five strengths

1. The lamplighter pillar works in play: lit fires warm and flower the
   ground, your staff's flame is a timer you refuel, a morning meter
   tracks the land waking, and First Light teaches it all inside four
   minutes.
2. The meadow asks for different inputs: the barrel over the weir (gold
   at 21.70 s), the archery butts, the boar pennants, the shrine spirit
   and the Thornring's waves keep it from being one farm loop.
3. A full MMO skeleton: levels 1-20 in six bands with con colours, two
   kinds per band plus rares, gate and roaming elites, three dungeon
   bosses, a final boss and a hub with tiered givers and vendors.
4. A second land below: root halls, the Lantern Market, glowworm caves,
   the deep stair and the Cold Hearth, each with its own palette, light
   and enemies.
5. Writing and UI craft: witty, warm dialogue and finished parchment
   windows (quests, pack, character, shop, map) that pay out visible
   changes, and the camera rule (third person, first person while the bow is drawn) met for the bow and the sling.

## Top ten gaps

Ranked by how much fixing each would raise W and M.

1. Waypoints and band placement: The Meadow Wakes points at the South
   Gate in the L16-18 downs, and the Ford Brazier sits in L10 Old
   Gulper's leash; point area goals at the nearest open objective and
   move the brazier (W1, W9, W10, U9, M2, M6).
2. A safe Millrace finish: the gold finish drops a level-3 hero into
   Gulper, overlaps the medal and boss UI, and leaves a ravine with no
   way back (W5, W7, W9, W10, M7).
3. Camera: pull the portrait boom out and up, shift the hero off centre,
   frame the speaker in talk and the target in fights, and cue threats
   from off screen (G4, M7, A3, A6, A7).
4. Wire the hub's services: a prompt on the bounty board, and handlers
   for Bryony's stable and Burdock's root lift (W6, W7, M3, M4, M5).
5. The finale in order: gate the "Morning, all the way down" banner on
   Old Hush's defeat, dress the Cold Hearth as a set piece, make Lamp
   Oil relight, and add a zone-complete card (W5, W12, M5, M12, P7).
6. No chat and no one else: add WoW-style chat as an icon and badge, NPC
   routines, and ghosts or other adventurers (M1, M4, U5, U10).
7. Thin world between landmarks: dress the bare slopes, banded cliffs,
   block walls and flat cave floors, give each surface biome its own
   ground and palette, and hint the secrets (G1, G2, G5, P1, P3, W2,
   W8).
8. Traversal snags: walls and ledges that stop you dead, braziers on
   cliff lips, the drover's props, 51° stairs (W10, M8, P4).
9. Combat depth: a button-masher beats every normal band; add lock or
   assist for floaters, hit reactions with weight and distinct deaths
   (M7, A3, A5).
10. Let side play bridge the five level gates: point under-levelled
    players at a nearby hunt or course and keep the next chapter's level
    visible (W3, M2, M6).

## Fix first

Anything scored 0-2 in P (none) and every broken mechanic either draft
found, checked in the code:

- U2 loading screen, 0: missing; a blank page, then the upside-down
  frame (no P criterion scored 0-2).
- The chapter-two waypoint sends a level-1 hero to the South Gate in the
  L16-18 Barrow Downs (`where: 'gate_south'`).
- The Ford Brazier, a level-1 objective, sits in Old Gulper's (L10)
  leash, and the Millrace gold finish drops a level-3 hero into him.
- The bounty board cannot be opened in play: no prompt on the prop and
  no caller of the bounty window (`src/ui/windows.ts:128`).
- Bryony's "Visit the stable" and Burdock's "Ride the root lift" do
  nothing: no handler for the `stable` and `lift` jobs
  (`src/game/folk.ts:183`).
- Lamp Oil is used up and never relights the flame (`fx.relight` is
  never applied).
- The finale banner fires on lighting the Cold Hearth while Old Hush
  lives (`src/game/trials.ts:86`).
- The upside-down boot frame before the title (P5, U1).
- Desktop right-click is the heavy attack, not the specified aim toggle
  (M9).

## Verdict

Mossgate Hollow has a real heart: a warm, funny lamplighter story, a
signature mechanic that works from the first minutes, a meadow of
different toys (barrel, butts, boar, spirit), a stranger world below,
finished parchment UI, and an MMO skeleton of bands, elites, a hub,
bosses, courses and happenings that is more complete than most. It is
not yet a fun MMO zone at the bar. The world between landmarks is a
plain low-poly kit of bare green slopes, block walls and flat cave
floors; the camera sits so close that the hero hides every NPC and
enemy; the second chapter sends a level-1 player at the level-16 downs
and past a level-10 elite, and the Millrace drops you into him; the
bounty board, the stable and the root lift are dead; the finale
celebrates before the boss is down; and there is no chat, no one else in
the world and no loading screen. Fix the transitions where the player
loses the next decision (waypoints, the Millrace exit, the camera, the
hub's services, the finale's order) and the charm it already has would
carry it a long way.

## Disagreements

One criterion differed by 3 or more; two were `?` in both drafts. Every
other row was within 2 and was merged on the stronger evidence.

| Id | Opus | Codex | Merged | Settled by                            |
|----|-----:|------:|-------:|---------------------------------------|
| M1 |    3 |     6 |      4 | folk.ts, captures; see below          |
| U4 |    ? |     ? |      ? | rubric anchor: `?` for every lane     |
| P6 |    ? |     ? |      ? | headless only; the phone is unmeasured|

**M1 (3 vs 6, kept 4).** Both drafts list the same facts: folk stand at
their jobs and turn to you, no one else is in the world, and there is no
chat. The zone's `src/game/folk.ts` confirms it: folk stand "where their
work is" with work poses for three of them and gestures for the chatty
ones, and no folk walk a routine; nothing in `src/` adds chat, other
adventurers or player ghosts. Against that, events do go on without you,
seen live by both (rain at the shrine, snuffers putting braziers out,
the Walking Hill). One of M1's four parts is present and one is partial,
which is half-assed rather than decent: 4. Opus's 3 under-counts the
happenings; codex's 6 reads more like a finished but plain population
than the stationary diorama both describe.

**U4 (? and ?).** Kept `?` by the anchor; both lanes' emulated layouts
and measured overlaps are merged into the notes.

**P6 (? and ?).** Kept `?`: two headless samples (16.4 ms median, 446
draw calls; 59.8 frames/s, 436 draw calls) are in the notes, not the
phone.

Findings the drafts split on inside the 2-point band, settled from the
code at the SHA:

- Con colours: opus saw none; codex saw them change.
  `src/game/foes.ts:376` sets red, orange, yellow, green or grey by
  level gap. Kept as a strength (M2).
- Bounty board: opus saw the prop and its discovery banner; codex found
  no prompt. Nothing in the world or any talk menu calls the bounty
  window (`src/ui/windows.ts:128` has no caller), so it is dead in play.
  This drove M3 to codex's 6 and W6 to opus's 5.
- Stable: codex's loop is real; the `stable` job has no handler in
  `g.service`, and neither does the root lift keeper's `lift` job (a
  merger finding from the same code, not played).
- Lamp Oil: codex's report is real; `sim.useItem` returns `fx.relight`
  but no game code applies it, and the player's flame is set only at
  spawn and at fires.
- Finale banner: codex's capture shows it with Old Hush at about 85 %
  HP, and `src/game/trials.ts:86` fires it on any `fireLit` for the Cold
  Hearth, with no check on the boss.
- U2: opus 1, codex 0. The scale's 0 is "missing", and both say there is
  no loading screen: 0.
- W11: codex capped it as the raid's fail branch was seen only in
  source; opus saw snuffers put braziers out live, and so does codex's
  own `C/159-physical-bounty-board.png`: kept opus's 7.
- P7: the one finished ending's boss kill was the zone's bot calling
  `Game.strike` (`C/final-chapter-bot-log.json`), a debug boost by the
  anchor; with no level-1 run and the finale out of order, kept 5.

## Launch

The reviewers played a copy of this repo at `3fa7f64` (`git archive`
into a scratch folder, an install there, then `npx vite` on a free
port), at 402x874 portrait with touch and on desktop.

