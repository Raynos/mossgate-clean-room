# Zone review, round 3: Mossgate

> Written by: Claude (Opus 5.5 merger lane)

A review of this game as an MMO zone, made 2026-12-07 at commit
`ae09fae`. Two reviewers played it separately and scored 56 criteria
out of 10 in six groups (G graphics, W zone and content, M a good and
fun MMO, A animation and detail, U UI and HUD, P polish); a third
merged the two. A `?` means nobody had the evidence to score it. Read
"Top ten gaps" and "Fix-first" for what to do next; `BORROW-R3.md`
beside this file is the build brief that follows from it.

**Evidence paths.** `O/` and `C/` are the Opus reviewer's shots and
logs and the Codex reviewer's captures and logs; they are kept outside
this repo. `CS/` and `Z/` are this repo at the commit above, and `M/`
is its `docs/media/`.

## Launch

The reviewers played a copy of this repo at `ae09fae` (`git archive`
into a scratch folder, an install there, then `npx vite` on a free
port), at 402x874 portrait with touch and on desktop.

## Scores

| Id  | Merged | Opus | Codex | Main evidence                         |
|-----|-------:|-----:|------:|---------------------------------------|
| G1  |      8 |    8 |     8 | o/p-09-brazier, o/p-13, o/d-01        |
| G2  |      7 |    7 |     8 | o/d-01, o/d-bog-f2, o/b-elite-f6      |
| G3  |      7 |    7 |     8 | o/p-61, o/b-bog-02, o/d-glide-05      |
| G4  |      6 |    6 |     7 | o/p-37-ford, o/p-54, o/boss-g9        |
| G5  |      8 |    8 |     8 | c/12-shrine-fire, c/42-south-road     |
| G6  |      7 |    7 |     7 | o/p-30-wake, o/end-01, o/p-27-fight   |
| W1  |      7 |    7 |     8 | o/p-04-talk..p-18, o/p-22, o/p-23     |
| W2  |      8 |    8 |     8 | c/42-south-road, c/68-bog-causeway    |
| W3  |      8 |    8 |     8 | o/p-41-granny, o/p-43, o/p-ui-quests  |
| W4  |      8 |    8 |     8 | c/95-rare-payoff                      |
| W5  |      8 |    7 |     8 | c/184-old-hush-opening.webm           |
| W6  |      7 |    6 |     7 | c/223-thornring-wave                  |
| W7  |      7 |    7 |     7 | o/d-glide-04, o/d-boar-02             |
| W8  |      7 |    6 |     7 | c/56-boar-bend-cache                  |
| W9  |      7 |    8 |     7 | W9 tables below                       |
| W10 |      5 |    6 |     5 | c/147-long-stair-fall                 |
| W11 |      7 |    8 |     7 | o/l-thorn-f1, o/p-61, o/d-boar-02     |
| W12 |      8 |    8 |     8 | o/p-09-brazier, o/p-13, o/d-glide-04  |
| M1  |      7 |    7 |     7 | o/p-18, o/d-boar-02                   |
| M2  |      6 |    7 |     6 | o/p-41-granny, o/p-ui-char            |
| M3  |      8 |    8 |     8 | o/p-18, o/p-41-granny                 |
| M4  |      8 |    8 |     8 | o/p-07, o/p-43, o/p-51-sell           |
| M5  |      7 |    7 |     8 | o/p-51-sell, o/p-35, o/p-62-snuffers  |
| M6  |      7 |    7 |     8 | o/p-65, c/138-sling-earned            |
| M7  |      6 |    6 |     7 | o/p-26-fight, o/p-62-snuffers         |
| M8  |      7 |    7 |     7 | o/d-glide-04, o/d-boar-02             |
| M9  |      8 |    8 |     8 | o/p-46-sling-fp, o/p-48-glide         |
| M10 |      7 |    7 |     7 | src/audio, c/portrait-finish.json     |
| M11 |      7 |    8 |     7 | o/p-61, o/p-11, o/end-04              |
| M12 |      8 |    7 |     8 | c/194-hush-second-relight             |
| A1  |      8 |    8 |     8 | c/20-hollow-orbit, c/31-rain-result   |
| A2  |      7 |    6 |     7 | c/01-pond, c/82-ford-escape-road      |
| A3  |      7 |    7 |     8 | o/clipframes/staff-fight              |
| A4  |      7 |    7 |     8 | c/91-rare-mossling                    |
| A5  |      7 |    6 |     7 | c/130-lit-pack.webm                   |
| A6  |      6 |    6 |     7 | o/p-04-talk, o/p-41-granny            |
| A7  |      7 |    6 |     7 | c/05-wren-dialogue, c/14-towards-gate |
| A8  |      6 |    6 |     7 | c/59-boar-start, c/61-boar-turn       |
| U1  |      8 |    8 |     8 | o/l-02-title, c/title-portrait        |
| U2  |      7 |    8 |     7 | o/p-01-load, o/l-01-loading           |
| U3  |      7 |    7 |     7 | o/p-18, o/p-26-fight, o/p-28          |
| U4  |      ? |    ? |     ? | o/l-03-start, o/clipframes/greatsword |
| U5  |      7 |    7 |     7 | o/d-bog-f2, o/d-boar-02               |
| U6  |      7 |    7 |     7 | o/p-20, o/b-quarry-03-fight, o/d-01   |
| U7  |      8 |    8 |     8 | o/p-ui-map, o/l-ui-map, o/d-ui-map    |
| U8  |      7 |    7 |     7 | o/p-ui-char, o/p-ui-bag, o/d-ui-char  |
| U9  |      7 |    8 |     7 | o/p-08b, o/p-ui-quests, o/p-30-wake   |
| U10 |      7 |    7 |     7 | o/p-50-shop-cart, o/p-51-sell         |
| U11 |      7 |    7 |     7 | o/p-03-wren, o/p-20, o/b-bog-02       |
| P1  |      7 |    7 |     8 | o/d-bog-f2, o/b-quarry-07-fight       |
| P2  |      7 |    7 |     7 | o/sheet-golden-1, o/d-crag            |
| P3  |      6 |    6 |     6 | o/d-bog-f2, o/b-elite2-f1             |
| P4  |      5 |    6 |     5 | c/147-long-stair-fall                 |
| P5  |      5 |    8 |     4 | c/147-long-stair-fall                 |
| P6  |      ? |    ? |     ? | c/headless-perf.json                  |
| P7  |      6 |    7 |     6 | o/p-62-snuffers, o/end-04             |

Full evidence for each row is in its notes below and in the JSON.

### G: Graphics (7.17, 0 `?`)

- **G1 Look and feel: 8.** *Strength:* The Cel Adventure look is its
  own: chunky toon crowns, turf roofs with dormers and hanging flowers,
  and the land asleep in sepia pencil until a flame paints it. Lighting
  the first braziers wakes the yard in a colour wave while the hero
  stays readable in both states, a real wow inside two minutes; the
  desktop Hollow reads as a shipped indie game. *Weakness:* The wow is
  uneven: big pale cliff faces and long slopes on the sleeping route
  flatten to near-white planes (the Ford bank), and the under-hill caves
  are much plainer than the surface. The look is clearest where
  buildings and foliage give the pale ground a silhouette. *Evidence:*
  o/p-09-brazier, o/p-13, o/d-01, c/02-wren-approach, c/09-pond-lit,
  c/12-shrine-fire, c/84-ford-bank-snag.
- **G2 Detail: 7.** *Strength:* The surface is densely dressed: pond
  border, cottage timber and thatch, hanging flowers, foxgloves, reeds,
  fingerposts, waymarks, chimney smoke and coursed towers, all at one
  scale and finish. *Weakness:* Quarry walls and the bog basin's banks
  are large flat grey slopes with a faint wash, and the Ford's cliff
  facets and rock trim are simpler than the shrine. The caves are open
  flat floors under a black void (library golden 15, 17, 18).
  *Evidence:* o/d-01, o/d-bog-f2, o/b-elite-f6, c/01-pond,
  c/12-shrine-fire, c/31-rain-result, c/84-ford-bank-snag, media/golden.
- **G3 Light and image: 7.** *Strength:* Broad cel light with sky-tinted
  shade: flame light warms grass and cottages, rain tints the yard cool
  without losing silhouettes, and the leaf shelter gets a soft green
  bounce. Warm windows at night and the Cold Hearth's ember storm.
  *Weakness:* Night under rain is near black at phone size, and the
  sleeping land's mist washes a glide view to blue-white. The pond's
  bright mirror is busy and coarse under the hero, and on the pale Ford
  bank dark facet edges outweigh the shading. *Evidence:* o/p-61,
  o/b-bog-02, o/d-glide-05, o/end-01, c/01-pond, c/12-shrine-fire,
  c/31-rain-result, c/84-ford-bank-snag.
- **G4 Composition: 6.** *Strength:* The golden frames and the long
  views are framed with care: towers as vistas, the pond-to-Wren
  approach with the lamp and cottages behind her, the road to the Ford
  opening on a new horizon. *Weakness:* In play the scripted shots miss
  often: the meadow's fourth-brazier line plays over the tower's blank
  stone wall (the Ford brazier stands hard against it), Burrbeard's exit
  frames a rope lift with no Burrbeard, Old Hush's defeat shows only the
  hero's hat. Phone fights put the hero at the bottom edge facing trees
  while foes are off frame, and the yard wall, sluice rail and quarry
  wall fill the view. *Evidence:* o/p-37-ford, o/p-54, o/boss-g9,
  o/p-26-fight, c/19-marigold, c/86-millrace-course,
  c/118-quarry-wall-block, m/m-05-ford-light.
- **G5 Biomes distinct: 8.** *Strength:* Walked in play from the small
  warm Hollow to the yellow-green meadow, the deep green thicket, the
  low blue-green bog with reed channels and the sharply cut pale quarry;
  the ridge is blue and the downs carry standing stones. Under the hills
  the market, glowworm caves and mill read apart by colour. *Weakness:*
  Unlit high slopes share one ivory wash and are hard to tell apart
  before their fire is lit. Under the hills the Cold Hearth, Root Halls
  and Long Stair share one dark flat floor with crystals and mushrooms.
  *Evidence:* c/12-shrine-fire, c/42-south-road, c/68-bog-causeway,
  c/96-east-gate, o/d-ui-map, o/sheet-golden-1.
- **G6 Effects: 7.** *Strength:* Fire is the star: a legible flame heart
  with falling sparks, the paint spreading on a catch, embers at the
  Cold Hearth. Flat telegraph rings and lanes, the burning-arc ring,
  damage numbers, separate hit and loot responses, rain rings in the
  shrine garden. *Weakness:* Rain is thin streaks with little contrast
  on pale backdrops, and hit sparks are small next to the big orange
  telegraph shapes. Warning arrows and numbers grow busy on shaded
  slopes where the target sits near the frame edge. *Evidence:*
  o/p-30-wake, o/end-01, o/p-27-fight, o/b-bog-06-fight,
  c/31-rain-result, c/45-meadow-fight.webm, c/49-meadow-hit.

### W: Good zone, good content, good world (7.25, 0 `?`)

- **W1 First five minutes: 7.** *Strength:* A clear hook in a minute:
  Wren's note, a flame in your palms, three braziers that wake the yard
  by about 2:12, the arrow and tracker always on, and a real hand-in
  inside five minutes. The writing is warm and funny. *Weakness:* The
  first mossling pack of four killed Opus's level-1 hero at 3:30 and
  again near 5:30, each a fade and a 60 m run back. The arrow gives
  little help at the low wall by the pedlar, and the rain event competes
  with the first lighting route. *Evidence:* o/p-04-talk..p-18, o/p-22,
  o/p-23, c/07-quest-offer, c/16-first-light-payoff,
  c/28-chapter-complete, c/19-marigold.
- **W2 Zone depth: 8.** *Strength:* Seven countries above and seven
  below, bands 1-20, 56 fires, 13 courses, 33 bounties and 106 secrets.
  One fresh save walked the Hollow, meadow, bog, east gate and quarry
  with a different objective at each, and staged fights in the Root
  Halls and Drowned Places made the vertical split real. *Weakness:*
  Stretches of walking or circling a grade where the next interaction is
  hard to find. The under-hill land looks thinner than above (library
  golden 15, 17, 18), and the deep route was sampled from staged
  checkpoints, not walked as one arc. *Evidence:* c/42-south-road,
  c/68-bog-causeway, c/114-quarry-drop, c/172-roothalls-live,
  c/176-drowned-mudlurk-fight, o/d-ui-map, o/end-04.
- **W3 Zone quests: 8.** *Strength:* A 13-chapter main line with
  multi-step chapters; First Light and The Meadow Wakes were accepted,
  played and handed in, paying a new ranged weapon. Granny's side quests
  show locked rows by level, and the Archery Green and Tuft quests give
  fresh reasons to leave the hub. *Weakness:* Side payoffs were small
  (10-30 xp), and the early chapters both route back through talk and
  reward screens. Pip praised a rolling-wheel hit after a run recorded
  at 0 points, 0/14, and still paid out (the merger checked the play
  log). *Evidence:* o/p-41-granny, o/p-43, o/p-ui-quests,
  c/28-chapter-complete, c/137-meadow-hand-in, c/138-sling-earned,
  c/111-archery-result, c/play-log.txt.
- **W4 Zone enemies: 8.** *Strength:* 17 kinds, each with a rare, fought
  across all six surface bands (mosslings with the Goldcap and
  Silverquill rares, snuffers, bog toads, cobbles and the Geode rare,
  Tor Rams, Barrow Bogles) plus Gloomlings, Mudlurks and Hushlings
  below. Burrbeard and Rubblejack work as real gate elites, and ambush,
  charge, slam and stagger timings differ. *Weakness:* Several kinds
  share a shape (Gloomling on the mossling, Road Bogle on the bogle,
  Hushling on the snuffer). A rare toad wandered into the Stepping
  Stones course, and the Long Stair leak puts a low hero beside level-18
  foes, so band borders leak. *Evidence:* c/95-rare-payoff,
  c/164-bog-toads-live, c/166-cobble-fight, c/168-ridge-ram-live,
  c/170-downs-bogle-fight, o/p-35, o/b-quarry-02, o/l-thorn-f1.
- **W5 Special bosses: 8.** *Strength:* Old Hush is a set piece: title
  bar, spoken lines, adds, lane and ring telegraphs, a hearth to light,
  relight and defend, and a rest fire to heal at; Codex beat him with
  ordinary inputs at a staged level 20 in about 2:36. Burrbeard has his
  own introduction, and elites carry named title bars. *Weakness:* Old
  Hush has 28 194 health; under-geared, Opus took about 7 minutes and
  needed a health boost, and the defeat shot shows only the hero's hat.
  Burrbeard can engage on the route before his chapter, and adds at the
  hearth are hard to track when the boss pulls play to the far wall.
  *Evidence:* c/184-old-hush-opening.webm, c/195-hush-light-defense,
  c/205-hush-rest-heal, c/214-hush-near-fall, c/157-burrbeard.webm,
  o/boss-01, o/boss-f4, o/boss-g9.
- **W6 Combat activities: 7.** *Strength:* Codex lit the Thornring heart
  and fought its first wave under closing hedges. The bounty board
  splits kill hunts from intercepting a snuffer at a named fire, snuffer
  raids put out braziers, and the hearth defence turns that into a boss
  mechanic. *Weakness:* The first board rows lean on kill totals and
  repeat the field-combat loop; the board does not set risk, route and
  reward apart enough to choose an activity on its own merits. Opus
  played no arena or contract. *Evidence:* c/223-thornring-wave,
  c/229-thornring-fight, c/17-bounty-board, c/arena-play.json,
  o/l-thorn-f1, media/features/thornring.
- **W7 Non-combat: 7.** *Strength:* The thistledown glide off the ridge
  through the Drift's hoops, with seed spirits floating beside, is
  lovely. Played: the Boar Run gates, the sinking Stepping Stones and
  the timed archery run with a first-person bow, each a different input
  problem with a countdown, result and retry. *Weakness:* Boar Run turns
  can hide the next hoop behind a hedge; a high-level toad killed a
  level-2 hero mid-Stepping-Stones; the archery hand-in congratulates a
  zero run. The Toadstool Drop is a hero over a black void in the
  library. *Evidence:* o/d-glide-04, o/d-boar-02, c/61-boar-turn,
  c/74-stones-midcourse, c/76-bog-death.webm,
  c/102-archery-first-person, c/111-archery-result.
- **W8 Exploring pays: 7.** *Strength:* A coffer off the Boar Run paid
  25 acorns, the Goldcap rare's drops paid into Maeve's staff upgrade,
  and Teasel's rumour about a gold cap made the return trip make sense.
  Bottled dewdrops (2/30) and 106 secrets in all. *Weakness:* Opus found
  almost nothing by wandering; the coffer only shows up close, and the
  clue for Tuft came after the rare was met by luck. More early signs
  would turn lucky meetings into solved finds. *Evidence:*
  c/56-boar-bend-cache, c/91-rare-mossling, c/95-rare-payoff,
  c/139-side-quest, o/b-elite-f6, o/d-boar-02.
- **W9 Density and flow: 7.** *Strength:* Both fresh runs land in the
  band: Opus 24 notices in 833 s (one per ~35 s), Codex 39 in 15 min
  (one per ~23 s), interactions every minute or less. Set pieces at
  2:12, 7:40, 11:00 and 13:04 in one run; 1:15, 2:36 and 12:20 in the
  other. *Weakness:* Dead gaps after deaths (210-300 s, 795-815 s), a
  menu stretch at the hub, and a 9:44 set-piece gap in Codex's run while
  it tried routes, the quarry and the full archery clock. Density
  clusters near the hub and the east meadow. *Evidence:* W9 tables
  below, c/opening-events.json, c/play-log.txt.
- **W10 Built well: 5.** *Strength:* The arrow leads by road, fingerpost
  plates name every arm with its levels, waymarks line the roads; the
  walk bot crossed meadow-to-thicket and Lower Stair-to-Cold Hearth with
  no falls. *Weakness:* Two steps east of Maeve a jump drops a level-3
  hero through the surface into the gated Long Stair among level-18
  Hushlings (four falls across both lanes, two by the merger). The
  quarry floor wedges the hero against a wall that fills the view; dying
  in the Thicket woke Opus 169 m back at the Pondside Brazier; staged
  slopes leave the hero on near-vertical banks. *Evidence:*
  c/147-long-stair-fall, c/stair-retest.json, m/m-02-stair-fell,
  c/118-quarry-wall-block, o/p-62-snuffers, o/p-28, o/d-crag.
- **W11 Happenings: 7.** *Strength:* Snuffers put out braziers you lit
  and a toast names which, seen from anywhere; the Great Oak brazier was
  snuffed at nightfall. The rain shrine was played to its end (leaf
  shelter, spirit, reward), and notices name boars gathering on the
  downs. *Weakness:* The shrine's window shows only as weather and a
  toast, so time left and expiry are hard to read from afar. Neither
  lane saw a large happening (Mistfall, stampede) run to its end or
  fail. *Evidence:* o/l-thorn-f1, o/p-61, o/d-boar-02,
  c/10-shrine-approach, c/31-rain-result, c/32-rain-payoff.
- **W12 Pillars and signature: 8.** *Strength:* 'Light wakes the land'
  is a real signature felt every few minutes: paper turns to paint round
  each fire, the flame links travel and weapons, and Old Hush makes you
  keep the hearth alight under attack. The glide and the boar are the
  other pillars. *Weakness:* Repeated braziers between big beats feel
  procedural, and the under-hill half has no moment that matches the
  surface's waking. *Evidence:* o/p-09-brazier, o/p-13, o/d-glide-04,
  c/09-pond-lit, c/16-first-light-payoff, c/194-hush-second-relight.

### M: Good and fun MMO (7.17, 0 `?`)

- **M1 Alive: 7.** *Strength:* Folk with jobs; other adventurers with
  names and levels who pass the yard, react to your braziers and report
  kills; shop queues and world notices. Asking 'where was it?' in zone
  chat got a named reply with a bearing and a distance. *Weakness:* The
  adventurers are few, mostly stand in the yard, and the thicket feels
  empty. Ambient lines repeat one formula (a kill, a fire, a sighting),
  and the chat reply picks the newest sighting, not the one you meant.
  *Evidence:* o/p-18, o/d-boar-02, c/14-towards-gate, c/40-chat,
  c/145-chat-question.
- **M2 Levels and bands: 6.** *Strength:* Levels shown on the map,
  fingerposts and nameplates; Granny's list shows level-locked rows;
  elite gates kill an under-level hero; kills give xp, coins and drops.
  *Weakness:* Discovering the Ford took Codex's hero to level 2 and a
  quest reward to level 3, so levels come as much from places and quests
  as from kills. No readable con colour between bands, no grey-to-yellow
  '!' seen, and the Long Stair leak lets level-18 foes reach a level-3
  hero. *Evidence:* o/p-41-granny, o/p-ui-char, c/13-zone-map,
  c/136-teasel-hand-in, c/opening-events.json, c/147-long-stair-fall.
- **M3 Hub: 8.** *Strength:* The Hollow holds three tier givers,
  Marigold's cart, the basket weaver, Maeve's kiln, the stable, the inn,
  the bounty board and a safe yard, all used without leaving its small
  footprint, and no foes inside. *Weakness:* Walls, water and shop props
  channel the approach to the useful people, and early errands send you
  past the same pond and doors several times. *Evidence:* o/p-18,
  o/p-41-granny, o/p-50-shop-cart, c/17-bounty-board, c/21-pedlar,
  c/142-kiln-price.
- **M4 Systems: 8.** *Strength:* Accept with a reward card, track, turn
  in with a reward screen; buy and sell with matching purse and pack
  changes, hold-to-sell a stack; a chat question gets a real reply.
  *Weakness:* Buy ignores a synthetic click and wants a real press;
  dialogs fall back to a greeting menu that needs another dismissal
  before walking. Chat is canned intents only. *Evidence:* o/p-07,
  o/p-43, o/p-51-sell, o/p-53-bought2, c/28-chapter-complete,
  c/35-purchase, c/36-sale, c/145-chat-question.
- **M5 Loot and economy: 7.** *Strength:* Acorns, oddments with sell
  prices and kiln uses, weapons by level, a death fee in acorns. The
  kiln took 65 acorns plus three Moss Tufts and two Acorn Caps for the
  staff's +12 % damage (purse 121 to 56): an upgrade worth buying.
  *Weakness:* Acorns pile up fast (347 by 14 minutes, cakes cost 12)
  with little to buy before level 4, and the shelves show level-gated
  weapons long before they can be bought. Small coin and material lines
  bury the bigger upgrade prompts. *Evidence:* o/p-51-sell, o/p-35,
  o/p-62-snuffers, c/142-kiln-price, c/143-staff-upgraded,
  c/56-boar-bend-cache.
- **M6 Core loop: 7.** *Strength:* Both fresh 14-15 minute sessions
  ended on a payoff: Opus with chapter 3 handed in, level 5 and the
  Woodsman's Axe; Codex with two hand-ins, an Ember Sling, a staff
  upgrade from earned drops and a paid side hand-in. *Weakness:* Deaths
  and run-backs ate about two minutes of Opus's session; Codex's second
  chapter dragged when the flame expired and the mill route needed a
  revisit, and its return trip ended in a fatal drop into the Long
  Stair. *Evidence:* o/p-65, c/138-sling-earned, c/143-staff-upgraded,
  c/130-lit-pack.webm, c/147-long-stair-fall.
- **M7 Combat fun: 6.** *Strength:* Telegraphs drawn on the ground,
  off-screen '!' marks, stagger and recover states, hitstop on heavies,
  timed rolls that register a dodge; toads, stone foes and rams want
  different answers, and Old Hush makes the hearth a live job.
  *Weakness:* Four mosslings at level 1 and three snuffers at a brazier
  attacked at once (both lanes saw three snuffers winding up together),
  above the two-attacker rule. On the phone the camera does not frame
  the fight, flank cues get lost on slopes and in the boss phase, and an
  under-geared Old Hush is a long sponge. *Evidence:* o/p-26-fight,
  o/p-62-snuffers, o/clipframes/greatsword, c/161-thicket-stage,
  c/45-meadow-fight.webm, c/184-old-hush-opening.webm.
- **M8 Movement and mounts: 7.** *Strength:* The glide is the best thing
  in the game; the boar comes at a whistle and steers, brakes and jumps;
  walk, sprint, water and jump are distinct states. *Weakness:* Running
  is about 6 m/s and the boar about 7 m/s, not a headlong charge. Slopes
  slide and wet banks took repeated corrections, rock and low walls kill
  momentum, and climbing went untested. *Evidence:* o/d-glide-04,
  o/d-boar-02, c/61-boar-turn, c/62-boar-brake, c/82-ford-escape-road.
- **M9 Camera: 8.** *Strength:* Drawing the sling or a bow goes first
  person over the hands with a crosshair and holstering returns to third
  (portrait). On desktop two right clicks entered and left first person,
  with the blend measured 0 to 1 to 0: a toggle, as the camera rule (third person, first person while the bow is drawn) asks.
  *Weakness:* Archery targets on pale ground took repeated aim
  corrections and Codex's run scored zero, so the view swap is sound but
  aiming reads poorly. *Evidence:* o/p-46-sling-fp, o/p-48-glide,
  c/102-archery-first-person, c/180-desktop-rmb,
  c/181-desktop-holstered, c/180-desktop-camera.txt.
- **M10 Audio (coverage): 7.** *Strength:* Music by zone key and mode
  for 14 places and by state (hub, explore, under, night, mist, combat,
  boss), reported running in the browser; ~160 SFX functions including
  hits by material and weapon, hooves, death and a boss-ring warning
  with a music duck; ambience for rain, wind, mist and morning.
  *Weakness:* All synthesized, and the mix itself is unheard by either
  lane: this scores coverage only, the sound is Jake's call. *Evidence:*
  src/audio, c/portrait-finish.json, c/185-old-hush-live.json.
- **M11 World systems and return: 7.** *Strength:* A 26-minute day with
  real nights and rain that comes and goes, played from daylight to
  about 22:30; course retries, bounties, kiln upgrades, 13 course medals
  and 106 secrets as reasons to return. *Weakness:* Return play clusters
  round the hub NPCs and the course board, not distant road stops;
  personal bests and late returns were seen only on staged saves or the
  end card. *Evidence:* o/p-61, o/p-11, o/end-04, c/17-bounty-board,
  c/111-archery-result, c/portrait-finish.json.
- **M12 Verdict: 8.** *Strength:* Yes from both lanes: Codex beat Old
  Hush with ordinary inputs and wanted another zone built on a rule this
  strong; the waking land, the cast and the writing pull you on.
  *Weakness:* Deaths in the first packs, the phone fight camera and a
  surface route that drops into a late dungeon would make some players
  stop. *Evidence:* c/194-hush-second-relight, c/214-hush-near-fall,
  c/138-sling-earned, o/p-65.

### A: Well animated, well detailed (6.88, 0 `?`)

- **A1 Hero model: 8.** *Strength:* The lamplighter is an appealing
  chibi with cap, hair, scarf, mantle and boots, readable in third
  person and holding up close in the rain shelter; staff, bow,
  greatsword and axe show on the body. *Weakness:* Small at phone
  distance, and gear tiers don't change the look; close shots expose
  stiff straight edges and simple seams. *Evidence:* c/20-hollow-orbit,
  c/31-rain-result, c/103-archery-aim, o/d-01,
  media/cast/hero-lamplighter-d.
- **A2 Hero motion: 7.** *Strength:* Clear starts, a pond crossing, a
  slope run, a jump and a hard stop at a wall; the glide pose hangs from
  the parasol, the rider leans on the boar, and arms and staff make
  escapes readable from behind. *Weakness:* On a steep bank the run or
  jump pose plays with little forward travel, and under the sluice the
  camera and water pose lost the feet. Feet on slopes were not watched
  closely. *Evidence:* c/01-pond, c/82-ford-escape-road,
  c/84-ford-bank-snag, c/130-lit-pack.webm, o/d-glide-04, o/d-boar-02.
- **A3 Combat animations: 7.** *Strength:* Staff chains, the burning-arc
  ring, a held heavy and the greatsword with hitstop and a red hurt
  edge; a short hit pause, stagger, rising numbers, and Old Hush folding
  down into his last line. *Weakness:* Foe deaths are a fade, and hit
  reactions on small foes are a small stagger lost in effects or in a
  body next to the camera; they read far better on the big boss than in
  a packed mossling fight. *Evidence:* o/clipframes/staff-fight,
  o/clipframes/greatsword, c/45-meadow-fight.webm, c/49-meadow-hit,
  c/187-old-hush-return-blow, c/214-hush-near-fall.
- **A4 Enemy models: 7.** *Strength:* Distinct silhouettes read before
  the name: mossling caps, the Goldcap's crown, quilled burrbacks,
  hooded snuffers, reed-backed toads, walking rocks, horned rams, and
  candle-hatted Old Hush, who holds up close. *Weakness:* Several kinds
  are palette swaps of one shape (Gloomling, Road Bogle, Hushling), so
  place and paint do the work; small foes get lost against pale ground
  and dark cave corners. *Evidence:* c/91-rare-mossling,
  c/164-bog-toads-live, c/166-cobble-fight, c/168-ridge-ram-live,
  o/sheet-combat-1, o/boss-01.
- **A5 Enemy animations: 7.** *Strength:* Mosslings stagger and circle,
  rams aim a long charge, windups show and lanes are drawn before a hit,
  and Old Hush's ring has a clear windup and a tired recovery; logged
  foe states changed as expected when struck in those windows.
  *Weakness:* Motion looks stiff in the clip sheets, some turns from
  chase to windup are hard to see without the marker, and in a busy pack
  the next body hides behind foliage or off camera. *Evidence:*
  c/130-lit-pack.webm, c/168-ridge-ram-live,
  c/184-old-hush-opening.webm, c/fight-log.txt, o/boss-f4,
  o/b-quarry-03-fight.
- **A6 NPC models: 6.** *Strength:* Wren, Granny Teasel, Marigold and
  Maeve are each recognisable by hat, colour, attire and where they
  stand, and their coats and hats survive the talk camera. *Weakness:*
  Toy-like block bodies, rounded mitten hands and the same face and
  proportions on everyone; an occupation gets colour and headwear, not
  its own silhouette. *Evidence:* o/p-04-talk, o/p-41-granny,
  o/p-49-shop, c/05-wren-dialogue, c/21-pedlar, c/141-kiln-talk.
- **A7 NPC animations: 7.** *Strength:* Travellers walk through the yard
  and queue at shops, the talk shot reframes the speaker, Wren and
  Teasel change expression and pose at hand-ins, and the wet spirit
  shivers and settles in the shelter scene. *Weakness:* Talk shots reuse
  a few frontal arm and head poses and speakers mostly stand still; no
  routine walk or job action tells one person from another. *Evidence:*
  c/05-wren-dialogue, c/14-towards-gate, c/31-rain-result,
  c/137-meadow-hand-in, o/p-04-talk, o/p-18.
- **A8 Mounts and creatures: 6.** *Strength:* The loaner boar has
  readable shoulders and a leaning turn, and speed and jumps change the
  rider pose; the walking hill and the wet spirit have their own shapes.
  *Weakness:* The boar is small and plain under the rider, and its
  near-collision pose is hard to parse against a pale wall; the glide's
  seed spirits are plain green blobs. *Evidence:* c/59-boar-start,
  c/61-boar-turn, c/62-boar-brake, o/d-boar-02, o/d-glide-05,
  media/features/walking-hill.

### U: UI and HUD well designed (7.20, 1 `?`)

- **U1 Title: 8.** *Strength:* A slow drift round the sleeping Hollow
  pond in pencil and sepia with low light, a warm serif title and one
  start action; played live in portrait and landscape. *Weakness:*
  Hidden under automation unless ?title=1; the start sits low under a
  very tall portrait view, and the tap wording is unseen on a real
  phone. *Evidence:* o/l-02-title, c/title-portrait.
- **U2 Loading: 7.** *Strength:* A painted still of the Hollow with
  tips, lore and a named-steps progress bar that carries the palette
  into the game. *Weakness:* It reuses the title's composition, so there
  is little new art or motion to look at; it is short and the tip text
  sits mid-picture. *Evidence:* o/p-01-load, o/l-01-loading,
  c/loading-portrait, c/title-portrait.
- **U3 HUD minimal: 7.** *Strength:* At rest only the book, tracker,
  minimap and thumbs; HP and the large tracker fade in quiet legs and HP
  comes up in combat; an event can take over the next-step slot.
  *Weakness:* The portrait walk keeps four large action circles with no
  threat near. Loot lines stack three deep under the tracker, an early
  fight stacked a tutorial, quest change, threat names, coins and drops
  at once, and the fingerpost plate and tip cards sit in the middle
  band. *Evidence:* o/p-18, o/p-26-fight, o/p-28, c/42-south-road,
  c/49-meadow-hit, c/47-meadow-fight-and-hud.json.
- **U4 Phone HUD: ?.** *Notes:* Measured in emulation: portrait 402x874
  primary ~84 px, secondaries 60 px, five to six icon-only thumb buttons
  in one right column; landscape 874x402 primary 92-94 px (~23 % of
  height), five to six buttons, no box overlaps and an open middle in
  the layout audit. The portrait column covers enemy nameplates, and in
  landscape the hero and an elite share a shallow band. Touch feel and
  safe areas need a real iPhone. *Evidence:* o/l-03-start,
  o/clipframes/greatsword, c/46-meadow-combat, c/160-elite-active,
  c/154-landscape-hud.json, c/160-elite-landscape.json.
- **U5 Desktop HUD: 7.** *Strength:* The rested HUD grows an MMO action
  bar with key letters, a target frame with level and health, a centred
  player bar and a boss bar in fights; panels have keyboard entry
  points. *Weakness:* No buff row, party frame or chat pane: a lean MMO
  HUD, not GW2. In the boss fight name, prompt and status crowd the
  lower area, and the light and talk keys are hard to spot beside stage
  effects. *Evidence:* o/d-bog-f2, o/d-boar-02, c/179-desktop-spawn,
  c/185-old-hush-light, c/191-hush-phase-two.
- **U6 Minimap: 7.** *Strength:* Foes red, folk blue, fires, quest
  marks, rim ticks, the target's level ring, heading and a gold tracked
  marker; readable through most of the field walk. *Weakness:* Icons
  cluster and overlap in the Hollow and at the bog crossing, and the
  round view can't say which side of a fence or tunnel wall a mark is
  on. *Evidence:* o/p-20, o/b-quarry-03-fight, o/d-01, c/42-south-road,
  c/72-stones-countdown.
- **U7 Zone map: 8.** *Strength:* A drawn map with hills and under-hills
  layers, an index of countries with levels and fires lit, pins, fog on
  unwalked countries, a legend and zoom: enough to plan a route at zone
  scale (single-zone room, capped at 8). *Weakness:* Labels crowd at
  phone size, and at dense crossings the goal pin beats the path round a
  wall or across height; switching layers takes attention. *Evidence:*
  o/p-ui-map, o/l-ui-map, o/d-ui-map, c/13-zone-map,
  c/222-underhill-map-desktop.
- **U8 Character and inventory: 7.** *Strength:* A clear pack with item
  cards, counts, uses and prices; a character sheet with titles, morning
  progress, traits, damage and stats; real economy changes show in both.
  *Weakness:* No gear slots or paper doll, a small hero plate, the sheet
  needs scrolling on a tall phone, and empty cells fill the pack's first
  page. *Evidence:* o/p-ui-char, o/p-ui-bag, o/d-ui-char,
  c/37-character, c/38-inventory.
- **U9 Quest HUD and log: 7.** *Strength:* The tracker updates as fires
  are lit, packs counted and rewards ready; the log orders chapters with
  objectives, a progress bar, tracked state and rewards. *Weakness:*
  Long steps truncate ('Light the Cold Hearth with the...'), the tracker
  can narrow to one of two objectives once its card fades, and an
  expired flame or the mill and yard walls are left to signs and
  guesswork. *Evidence:* o/p-08b, o/p-ui-quests, o/p-30-wake,
  c/08-first-light-tracker, c/39-quest-log, c/132-meadow-objectives.
- **U10 Chat and shop: 7.** *Strength:* Shop buy and sell in two tabs
  with next level, exact price, materials and purse; hold to sell a
  stack, 'Sell all oddments'; chat sits behind a badge and its quick
  intents get situational replies. *Weakness:* Greeting, cart, detail
  and goodbye are several screens for one small trade; Opus saw no chat
  icon on the portrait HUD; chat is canned phrases in a large overlay.
  *Evidence:* o/p-50-shop-cart, o/p-51-sell, c/22-shop-portrait,
  c/35-purchase, c/36-sale, c/40-chat.
- **U11 Hints and dev chrome: 7.** *Strength:* One-time tip cards (move,
  LOOK, first flame, ROLL, hard hide, THE BOAR) in context that fade as
  you use the control; no debug chrome for players. *Weakness:* Tip
  cards are large and sit over the scene, several hints and rewards land
  at once on a first trip, the cold Stile prompt doesn't say the flame
  ran out, and desktop's 'Click to return' chip stays up when pointer
  lock is refused. *Evidence:* o/p-03-wren, o/p-20, o/b-bog-02,
  c/43-stile-brazier, c/44-first-pack, c/78-flame-refilled.

### P: Polished and detailed, no slop (6.00, 1 `?`)

- **P1 No placeholder: 7.** *Strength:* No grey blocks, grids or
  stand-ins; cottages, furniture, pond, shrine, the boss and the Cold
  Hearth's worn ring are all dressed in the style. *Weakness:* The big
  quarry and bog bank slopes and pale rock walls are close to blank
  planes, the sluice has flat panels, and the Toadstool Drop is a black
  void (library). *Evidence:* o/d-bog-f2, o/b-quarry-07-fight,
  c/12-shrine-fire, c/84-ford-bank-snag, c/86-millrace-course,
  media/features/course-toadstool.
- **P2 No slop: 7.** *Strength:* One style held from title to end card:
  warm hatching, the waking palette, the paper-and-serif UI; rain, boar
  fur and flame belong to the same world. *Weakness:* The under-hill
  caves and far blue mountains are a plainer register than the Hollow;
  close planes at the quarry wall and the very pale archery range break
  the finish. *Evidence:* o/sheet-golden-1, o/d-crag, c/title-portrait,
  c/118-quarry-wall-block, c/103-archery-aim, c/221-zone-complete.
- **P3 Every m2 polished: 6.** *Strength:* Roads, yard, meadow and
  thicket hold up at all three views; orbits at the yard wall, paddock
  and east gate keep their dressing past the first good angle.
  *Weakness:* Off the road cliffs and cave floors are flat, and fight
  cameras find them often; close wall and sluice angles fragment the
  subject, and the Ford bank shows broad angular joins near the camera.
  *Evidence:* o/d-bog-f2, o/b-elite2-f1, c/20-hollow-orbit,
  c/55-paddock-orbit, c/84-ford-bank-snag, c/98-east-gate-return-angle.
- **P4 Physics: 5.** *Strength:* Rapier collisions hold through most
  play; rolls, water and boar banking behave; the walk bot reached the
  Cold Hearth with no fall. *Weakness:* A jump east of Maeve passes
  through the surface into the Long Stair (four falls across both
  lanes). The quarry wall wedges the hero, slopes let the hero slide and
  stand on steep banks, and cameras end up against walls. Opus also saw
  reed-backed toads idle and unhit beside a swimming hero in the bog;
  the merger could not reproduce it (a bog toad in the shallows fought
  and took damage), and mudlurks live only in the Drowned Places, so
  that one stays unconfirmed. *Evidence:* c/147-long-stair-fall,
  m/m-02-stair-fell, c/118-quarry-wall-block, o/p-37-ford,
  o/b-bog-05-fight, m/m-04-bog-swim.
- **P5 Stability: 5.** *Strength:* No page or console errors across both
  lanes' fresh runs, three layouts, staged saves and the ending, nor in
  the merger's session; deaths feed back into play, and the end card
  leaves a working Keep playing. *Weakness:* A reproducible fall from
  the Hollow through the surface into the gated Long Stair kills a
  level-3 hero among level-18 Hushlings. At the quarry wall 'Return to
  the road' refuses during a fight and death is the only way out.
  *Evidence:* c/147-long-stair-fall, c/stair-retest.json,
  m/m-02-stair-fell, c/118-quarry-wall-block, c/121-road-recovery,
  c/browser-errors.txt.
- **P6 Frame rate: ?.** *Notes:* Headless only, under load: Opus 43-47
  ms a frame, portrait Hollow 477 draw calls and 2.47 M triangles,
  desktop bog 290 calls and 1.32 M, heap 632 MB; Codex portrait
  Thornring 34.1 ms median and 50.6 ms p95, 577 calls, 1.87 M triangles,
  heap 320 MiB, resolution already scaled to 0.60. Draw calls and
  triangles are high for a phone, and the quality preset dropped
  resolution even headless. Device frame rate is unmeasured. *Evidence:*
  c/headless-perf.json, its draft P6 notes.
- **P7 Done: 6.** *Strength:* Death and restart work (fade, wake by a
  fire, acorn fee); Old Hush was beaten with ordinary inputs at a staged
  level 20, and Wren's hand-in played the zone-complete card with time,
  fires, courses, bounties and secrets. *Weakness:* No lane ran level 1
  to the boss: fresh runs stopped at chapter 3, the finale was staged
  (Opus's win also health-boosted) and the staging tool lacked the Last
  Ember. The zone's NEXT.md runs reach the end card but with immortality
  in chapters 9-12 on desktop and a rebuilt save on the phone; the wake
  falls back to the Hollow pond when your last fire is snuffed.
  *Evidence:* o/p-62-snuffers, o/end-04, c/77-after-bog-death,
  c/214-hush-near-fall, c/221-zone-complete, NEXT.md.

## Category scores

| Category                  | Score | Opus  | Codex | `?` |
|---------------------------|------:|------:|------:|----:|
| G Graphics                |  7.17 |  7.17 |  7.67 |   0 |
| W Zone, content, world    |  7.25 |  7.25 |  7.33 |   0 |
| M Good and fun MMO        |  7.17 |  7.25 |  7.42 |   0 |
| A Animated and detailed   |  6.88 |  6.50 |  7.38 |   0 |
| U UI and HUD              |  7.20 |  7.40 |  7.20 |   1 |
| P Polished, no slop       |  6.00 |  6.83 |  6.00 |   1 |
| **Overall**               | **6.94** |  7.07 |  7.17 | **2** |

## Disagreements

Criteria where the drafts differed by 3 or more, or one was `?`.

| Id | Opus | Codex | Merged | What settled it                       |
|----|-----:|------:|-------:|---------------------------------------|
| U4 |    ? |     ? |      ? | Rubric: `?` for every lane; layout    |
|    |      |       |        | measured in emulation is in the notes |
| P5 |    8 |     4 |      5 | Merger reproduced the Long Stair fall |
|    |      |       |        | (m/m-02); no errors in any session    |
| P6 |    ? |     ? |      ? | No real phone; headless timings and   |
|    |      |       |        | counts kept in the notes              |

**P5.** Opus saw no errors in about 35 game minutes and gave 8; Codex
gave 4 for a fall into the Long Stair and a quarry wedge. The merger
played it on its own scratch build: a level-3 save on
`main_wick_missing`, placed beside Maeve at (21.2, -12.3), walked east
to (28.2, -9.3), then jumped while steering south-east. The hero dropped
from y 235.8 to 227.9 inside The Long Stair (`caves.isUnder` true) with
three level-18 Hushlings chasing and health at 38/140 three seconds
later (m/m-02-stair-fell); an earlier try the same way ended in death
and a wake at a meadow fire. That makes four falls across two lanes. The
quarry wedge rests on Codex's frames: the wall fills the view and the
pause menu's "Return to the road" says "Not in the middle of a fight"
(c/118, c/121). Neither is a crash, both end in a normal death and wake,
and no session logged a page error, so it is not a 4; but a repeatable
fall through the world beside the hub is not an 8 either. Merged 5.

**Jake's media-frame rule.** No merged 8 rests only on a curated library
frame. G5, W2, A1 and U7 had library or staged support in the Opus draft
but are backed by Codex's own played captures (c/42, c/68, c/96; c/114,
c/172; c/20, c/31; c/13, c/222). M11's 8 in the Opus draft leaned on the
staged end card's counters, so it merged at Codex's 7.

### The Opus draft's three possible bugs

- **Mudlurks idle and unhittable while the hero swims: not kept.** The
  frames (o/b-bog-04, o/b-bog-05) show three reed-backed toads in deep
  bog water with no nameplates beside a swimming hero, but nothing
  logged their state or health. The zone's data puts mudlurks only in
  the Drowned Places, about 90 m below the bog (`underpop.ts`), and the
  surface bog holds bog toads. The merger swam into a live level-9 bog
  toad in the shallows: it noticed the hero, fought, and dropped from
  467 to 365 health under six staff blows (m/m-04-bog-swim).
  Unconfirmed; noted under P4, dropped from fix-first.
- **Death in the Thicket wakes 169 m back at the Hollow pond: kept.**
  The frame shows the wake toast at the Pondside Brazier with the arrow
  at 169 m (o/p-62), right after the Great Oak brazier was snuffed
  (o/p-61). The code agrees: `Sim.respawnFire()` returns the last fire
  set as respawn if it still burns, otherwise `hollow_pond`, not the
  nearest lit fire (`src/sim/sim.ts`, around line 312). Snuffers put out
  braziers on purpose, so this will hit players often. In fix-first.
- **The meadow's last-brazier camera aims at a wall: real, but not a
  broken mechanic.** The frame shows the fourth-brazier line over the
  tower's blank stone wall (o/p-37-ford), and the Ford brazier stands
  hard against that tower (m/m-05-ford-light). It is a scripted-shot
  framing bug, scored under G4 and ranked in the gaps with the other
  missed shots, not in fix-first.

## W9 timings

Opus, fresh run, phone portrait, game clock:

| Time (s) | Notice / interaction / set piece                      |
|---------:|-------------------------------------------------------|
|       32 | Sleeping Hollow in pencil (place)                     |
|       40 | Wren Tallow, the note, talk (NPC, interaction)        |
|       75 | First flame in your palms (reveal)                    |
|       95 | Pondside brazier paints the yard (set piece start)    |
|      113 | Shrine brazier; rain comes in (event)                 |
|      132 | Gate brazier: the Hollow wakes (set piece)            |
|      185 | Chapter complete card; chapter 2 (interaction)        |
|      200 | Dewfall Meadow (place)                                |
|      210 | Mossling pack ambush, death (event)                   |
|      300 | Fingerpost plate with four arms (sighting)            |
|      330 | Mossling fight won, title "Lawn Botherer"             |
|      366 | Stile brazier wakes the meadow edge                   |
|      398 | Millpond brazier; quarry and tower vista (vista)      |
|      412 | Archery Green brazier                                 |
|      440 | Silverquill rare, loot; thistledown head (sighting)   |
|      460 | Ford brazier: daisies open (set piece, 7:40)          |
|      505 | Granny Teasel, hand-in, four side quests              |
|      600 | Marigold's cart: buy and sell                         |
|      650 | Burrbeard, gate elite (set piece, 11:00)              |
|      701 | The sleeping root lift (sighting)                     |
|      717 | Oldoak Thicket, its brazier                           |
|      750 | Snuffers, stolen wicks                                |
|      784 | Great Oak brazier; creak below; night falls           |
|      792 | Brazier snuffed, three snuffers (set piece, 13:04)    |
|      833 | Wren: chapter 3 done, level 5, axe (payoff)           |

24 notices in 833 s (one per ~35 s); interactions about every 60 s; set
pieces at about 2, 8, 11 and 13 minutes. Gaps over 40 s: 210-300 (death
and run back) and 505-600 (hub menus).

Codex, fresh run, phone portrait, game clock (tool pauses left out):

| Time        | Notices | Interactions | Set pieces                |
|-------------|--------:|-------------:|---------------------------|
| 0:00-3:00   |      12 |            8 | 1:15 Hollow wakes; 2:36   |
|             |         |              | leaf shelter              |
| 3:00-6:00   |       9 |            5 | -                         |
| 6:00-9:00   |       7 |            5 | -                         |
| 9:00-12:00  |       5 |            4 | -                         |
| 12:00-15:00 |       6 |            7 | 12:20 meadow wakes        |
| Total       |      39 |           29 | 3; gaps 1:21 and 9:44     |

About 23 s per notice and 31 s per interaction. Both runs sit in the
20-40 s notice band; set pieces are uneven, and the quarry escape and
the full 60-second archery run brought few new reveals.

## Top five strengths

1. **Light wakes the land.** Paper turns to paint round every fire, a
   signature felt every couple of minutes, and Old Hush makes you keep
   the hearth alight under attack (G1, W12, W9, W5).
2. **Old Hush is a real finale.** Telegraphs, adds, a hearth to relight
   and defend and a rest fire to heal at; beaten with ordinary inputs at
   a staged level 20 (W5, M12).
3. **A real zone's worth of content.** 13 chapters, 14 countries, 17
   enemy kinds with rares fought across all six surface bands, gate
   elites, 56 fires, 13 courses, 33 bounties (W2, W3, W4).
4. **A working hub and economy.** Tiered givers, the pedlar's buy and
   sell, Maeve's kiln taking real drops and 65 acorns for a staff
   upgrade, a chat question answered with a bearing (M3, M4, M5, M1).
5. **Varied play off the sword.** The thistledown glide through the
   Drift's hoops, the boar run, the Stepping Stones and first-person
   archery, with warm, funny writing throughout (W7, M8, M9).

## Top ten gaps (by how much fixing them raises W and M)

1. **Packs over the two-attacker rule.** Four mosslings at level 1 and
   three snuffers at a brazier; early deaths break the first five
   minutes and the 15-minute loop (W1, M7, M6).
2. **The Long Stair leaks into the Hollow.** A jump east of Maeve drops
   a level-3 hero among level-18 Hushlings; ends sessions and breaks
   band order (W10, M2, M6, P4, P5).
3. **The phone fight camera.** It doesn't frame the foe; the hero sits
   at the bottom edge facing trees, and the quarry wall fills the view
   with no way out (M7, G4, W10).
4. **Waking 169 m back.** When your last fire is snuffed you wake at the
   Hollow pond, not the nearest lit fire, and snuffers snuff fires on
   purpose (W10, M6).
5. **Scripted shots miss their subject.** The Ford brazier line over a
   wall, Burrbeard's exit on an empty lift, Old Hush's defeat on the
   hero's hat (G4, W5, W12).
6. **Levels and cons.** Levels come from places and quest rewards as
   much as kills, and con colours and the grey-to-yellow "!" don't read
   (M2).
7. **Activities leak and lie.** High-level roamers break timed courses,
   and the Archery Green hand-in praises a zero run (W7, W3, W6).
8. **Old Hush is a sponge when under-geared.** 28 194 health: about 2:36
   with a +5 axe, about 7 minutes and a boost without (W5, M7).
9. **Local route cues.** The expired flame isn't taught, and the arrow
   gives no help at the pedlar's wall, the mill and the quarry floor
   (W1, W10, U9).
10. **Off the road is plainer.** Blank quarry and bog slopes, flat dark
    cave floors with void ceilings, the Toadstool Drop's black shaft,
    night washout at phone size (W2, G2, G3, P1, P3).

## Fix-first

- Nothing in P scored 0-2.
- **Long Stair gate bypass** (confirmed by the merger): from (21.2,
  235.8, -12.3) beside Maeve, walk east to (28.2, -9.3), jump steering
  south-east; a level-3 hero lands at about (33, 228, -3) in The Long
  Stair among level-18 Hushlings while `main_long_stair` is undone
  (c/148-long-stair-escape.webm, c/stair-retest.json,
  m/m-02-stair-fell).
- **Quarry wall wedge:** near (202.3, 192.0, -135.6) the wall fills the
  view, steering and jumping barely move the hero under a Cobble's
  blows, and "Return to the road" refuses during a fight; death is the
  only exit (c/118-quarry-wall-block, c/121-road-recovery).
- **Respawn falls back to the Hollow pond:** when the last fire you lit
  is snuffed, `respawnFire()` returns `hollow_pond` instead of the
  nearest lit fire; a Thicket death woke the hero 169 m back
  (o/p-62-snuffers, `src/sim/sim.ts`).
- **False archery hand-in:** a run recorded at 0 points, 0/14 still
  enables the hand-in, and Pip says "You hit a wheel! A rolling one!"
  (c/111-archery-result, c/play-log.txt).

Dropped from the Opus draft's list: the bog "mudlurks" (unconfirmed, see
Disagreements) and the Ford brazier camera (real, but a framing gap
under G4, not a broken mechanic).

## Verdict

Mossgate Hollow is close to a fun MMO zone at the bar, at 6.94. Its
waking-land idea is a real signature that runs from the first brazier to
the fight over the Cold Hearth; its writing has charm; the hub, quests,
shop, kiln and map work as systems; and the glide is a joy. What holds
it back is the fight and the route: packs that swarm a new hero, a phone
camera that doesn't frame the foe, a jump beside the hub that drops you
into a level-18 dungeon, a quarry wall that traps you under fire, a
wake-up 169 m from where you fell, and scripted shots that miss their
subject. Off the roads the cliffs and caves drop to a plainer register
than the Hollow. It plays like an MMO zone and looks like a polished
indie one on the surface; fixing the leaks and the fight framing is what
stands between it and an 8.

```json
{
 "zone": "Mossgate Hollow",
 "side": "cleanroom",
 "sha": "ae09faebbeda30cb0ea820b91f81305dc0e18909",
 "author": "merged",
 "scores": {
  "G1": 8,
  "G2": 7,
  "G3": 7,
  "G4": 6,
  "G5": 8,
  "G6": 7,
  "W1": 7,
  "W2": 8,
  "W3": 8,
  "W4": 8,
  "W5": 8,
  "W6": 7,
  "W7": 7,
  "W8": 7,
  "W9": 7,
  "W10": 5,
  "W11": 7,
  "W12": 8,
  "M1": 7,
  "M2": 6,
  "M3": 8,
  "M4": 8,
  "M5": 7,
  "M6": 7,
  "M7": 6,
  "M8": 7,
  "M9": 8,
  "M10": 7,
  "M11": 7,
  "M12": 8,
  "A1": 8,
  "A2": 7,
  "A3": 7,
  "A4": 7,
  "A5": 7,
  "A6": 6,
  "A7": 7,
  "A8": 6,
  "U1": 8,
  "U2": 7,
  "U3": 7,
  "U4": null,
  "U5": 7,
  "U6": 7,
  "U7": 8,
  "U8": 7,
  "U9": 7,
  "U10": 7,
  "U11": 7,
  "P1": 7,
  "P2": 7,
  "P3": 6,
  "P4": 5,
  "P5": 5,
  "P6": null,
  "P7": 6
 },
 "opus": {
  "G1": 8,
  "G2": 7,
  "G3": 7,
  "G4": 6,
  "G5": 8,
  "G6": 7,
  "W1": 7,
  "W2": 8,
  "W3": 8,
  "W4": 8,
  "W5": 7,
  "W6": 6,
  "W7": 7,
  "W8": 6,
  "W9": 8,
  "W10": 6,
  "W11": 8,
  "W12": 8,
  "M1": 7,
  "M2": 7,
  "M3": 8,
  "M4": 8,
  "M5": 7,
  "M6": 7,
  "M7": 6,
  "M8": 7,
  "M9": 8,
  "M10": 7,
  "M11": 8,
  "M12": 7,
  "A1": 8,
  "A2": 6,
  "A3": 7,
  "A4": 7,
  "A5": 6,
  "A6": 6,
  "A7": 6,
  "A8": 6,
  "U1": 8,
  "U2": 8,
  "U3": 7,
  "U4": null,
  "U5": 7,
  "U6": 7,
  "U7": 8,
  "U8": 7,
  "U9": 8,
  "U10": 7,
  "U11": 7,
  "P1": 7,
  "P2": 7,
  "P3": 6,
  "P4": 6,
  "P5": 8,
  "P6": null,
  "P7": 7
 },
 "codex": {
  "G1": 8,
  "G2": 8,
  "G3": 8,
  "G4": 7,
  "G5": 8,
  "G6": 7,
  "W1": 8,
  "W2": 8,
  "W3": 8,
  "W4": 8,
  "W5": 8,
  "W6": 7,
  "W7": 7,
  "W8": 7,
  "W9": 7,
  "W10": 5,
  "W11": 7,
  "W12": 8,
  "M1": 7,
  "M2": 6,
  "M3": 8,
  "M4": 8,
  "M5": 8,
  "M6": 8,
  "M7": 7,
  "M8": 7,
  "M9": 8,
  "M10": 7,
  "M11": 7,
  "M12": 8,
  "A1": 8,
  "A2": 7,
  "A3": 8,
  "A4": 8,
  "A5": 7,
  "A6": 7,
  "A7": 7,
  "A8": 7,
  "U1": 8,
  "U2": 7,
  "U3": 7,
  "U4": null,
  "U5": 7,
  "U6": 7,
  "U7": 8,
  "U8": 7,
  "U9": 7,
  "U10": 7,
  "U11": 7,
  "P1": 8,
  "P2": 7,
  "P3": 6,
  "P4": 5,
  "P5": 4,
  "P6": null,
  "P7": 6
 },
 "category": {
  "G": 7.17,
  "W": 7.25,
  "M": 7.17,
  "A": 6.88,
  "U": 7.2,
  "P": 6.0
 },
 "overall": 6.94,
 "notes": {
  "G1": {
   "s": "The Cel Adventure look is its own: chunky toon crowns, turf roofs with dormers and hanging flowers, and the land asleep in sepia pencil until a flame paints it. Lighting the first braziers wakes the yard in a colour wave while the hero stays readable in both states, a real wow inside two minutes; the desktop Hollow reads as a shipped indie game.",
   "w": "The wow is uneven: big pale cliff faces and long slopes on the sleeping route flatten to near-white planes (the Ford bank), and the under-hill caves are much plainer than the surface. The look is clearest where buildings and foliage give the pale ground a silhouette.",
   "e": "o/p-09-brazier, o/p-13, o/d-01, c/02-wren-approach, c/09-pond-lit, c/12-shrine-fire, c/84-ford-bank-snag"
  },
  "G2": {
   "s": "The surface is densely dressed: pond border, cottage timber and thatch, hanging flowers, foxgloves, reeds, fingerposts, waymarks, chimney smoke and coursed towers, all at one scale and finish.",
   "w": "Quarry walls and the bog basin's banks are large flat grey slopes with a faint wash, and the Ford's cliff facets and rock trim are simpler than the shrine. The caves are open flat floors under a black void (library golden 15, 17, 18).",
   "e": "o/d-01, o/d-bog-f2, o/b-elite-f6, c/01-pond, c/12-shrine-fire, c/31-rain-result, c/84-ford-bank-snag, media/golden"
  },
  "G3": {
   "s": "Broad cel light with sky-tinted shade: flame light warms grass and cottages, rain tints the yard cool without losing silhouettes, and the leaf shelter gets a soft green bounce. Warm windows at night and the Cold Hearth's ember storm.",
   "w": "Night under rain is near black at phone size, and the sleeping land's mist washes a glide view to blue-white. The pond's bright mirror is busy and coarse under the hero, and on the pale Ford bank dark facet edges outweigh the shading.",
   "e": "o/p-61, o/b-bog-02, o/d-glide-05, o/end-01, c/01-pond, c/12-shrine-fire, c/31-rain-result, c/84-ford-bank-snag"
  },
  "G4": {
   "s": "The golden frames and the long views are framed with care: towers as vistas, the pond-to-Wren approach with the lamp and cottages behind her, the road to the Ford opening on a new horizon.",
   "w": "In play the scripted shots miss often: the meadow's fourth-brazier line plays over the tower's blank stone wall (the Ford brazier stands hard against it), Burrbeard's exit frames a rope lift with no Burrbeard, Old Hush's defeat shows only the hero's hat. Phone fights put the hero at the bottom edge facing trees while foes are off frame, and the yard wall, sluice rail and quarry wall fill the view.",
   "e": "o/p-37-ford, o/p-54, o/boss-g9, o/p-26-fight, c/19-marigold, c/86-millrace-course, c/118-quarry-wall-block, m/m-05-ford-light"
  },
  "G5": {
   "s": "Walked in play from the small warm Hollow to the yellow-green meadow, the deep green thicket, the low blue-green bog with reed channels and the sharply cut pale quarry; the ridge is blue and the downs carry standing stones. Under the hills the market, glowworm caves and mill read apart by colour.",
   "w": "Unlit high slopes share one ivory wash and are hard to tell apart before their fire is lit. Under the hills the Cold Hearth, Root Halls and Long Stair share one dark flat floor with crystals and mushrooms.",
   "e": "c/12-shrine-fire, c/42-south-road, c/68-bog-causeway, c/96-east-gate, o/d-ui-map, o/sheet-golden-1"
  },
  "G6": {
   "s": "Fire is the star: a legible flame heart with falling sparks, the paint spreading on a catch, embers at the Cold Hearth. Flat telegraph rings and lanes, the burning-arc ring, damage numbers, separate hit and loot responses, rain rings in the shrine garden.",
   "w": "Rain is thin streaks with little contrast on pale backdrops, and hit sparks are small next to the big orange telegraph shapes. Warning arrows and numbers grow busy on shaded slopes where the target sits near the frame edge.",
   "e": "o/p-30-wake, o/end-01, o/p-27-fight, o/b-bog-06-fight, c/31-rain-result, c/45-meadow-fight.webm, c/49-meadow-hit"
  },
  "W1": {
   "s": "A clear hook in a minute: Wren's note, a flame in your palms, three braziers that wake the yard by about 2:12, the arrow and tracker always on, and a real hand-in inside five minutes. The writing is warm and funny.",
   "w": "The first mossling pack of four killed Opus's level-1 hero at 3:30 and again near 5:30, each a fade and a 60 m run back. The arrow gives little help at the low wall by the pedlar, and the rain event competes with the first lighting route.",
   "e": "o/p-04-talk..p-18, o/p-22, o/p-23, c/07-quest-offer, c/16-first-light-payoff, c/28-chapter-complete, c/19-marigold"
  },
  "W2": {
   "s": "Seven countries above and seven below, bands 1-20, 56 fires, 13 courses, 33 bounties and 106 secrets. One fresh save walked the Hollow, meadow, bog, east gate and quarry with a different objective at each, and staged fights in the Root Halls and Drowned Places made the vertical split real.",
   "w": "Stretches of walking or circling a grade where the next interaction is hard to find. The under-hill land looks thinner than above (library golden 15, 17, 18), and the deep route was sampled from staged checkpoints, not walked as one arc.",
   "e": "c/42-south-road, c/68-bog-causeway, c/114-quarry-drop, c/172-roothalls-live, c/176-drowned-mudlurk-fight, o/d-ui-map, o/end-04"
  },
  "W3": {
   "s": "A 13-chapter main line with multi-step chapters; First Light and The Meadow Wakes were accepted, played and handed in, paying a new ranged weapon. Granny's side quests show locked rows by level, and the Archery Green and Tuft quests give fresh reasons to leave the hub.",
   "w": "Side payoffs were small (10-30 xp), and the early chapters both route back through talk and reward screens. Pip praised a rolling-wheel hit after a run recorded at 0 points, 0/14, and still paid out (the merger checked the play log).",
   "e": "o/p-41-granny, o/p-43, o/p-ui-quests, c/28-chapter-complete, c/137-meadow-hand-in, c/138-sling-earned, c/111-archery-result, c/play-log.txt"
  },
  "W4": {
   "s": "17 kinds, each with a rare, fought across all six surface bands (mosslings with the Goldcap and Silverquill rares, snuffers, bog toads, cobbles and the Geode rare, Tor Rams, Barrow Bogles) plus Gloomlings, Mudlurks and Hushlings below. Burrbeard and Rubblejack work as real gate elites, and ambush, charge, slam and stagger timings differ.",
   "w": "Several kinds share a shape (Gloomling on the mossling, Road Bogle on the bogle, Hushling on the snuffer). A rare toad wandered into the Stepping Stones course, and the Long Stair leak puts a low hero beside level-18 foes, so band borders leak.",
   "e": "c/95-rare-payoff, c/164-bog-toads-live, c/166-cobble-fight, c/168-ridge-ram-live, c/170-downs-bogle-fight, o/p-35, o/b-quarry-02, o/l-thorn-f1"
  },
  "W5": {
   "s": "Old Hush is a set piece: title bar, spoken lines, adds, lane and ring telegraphs, a hearth to light, relight and defend, and a rest fire to heal at; Codex beat him with ordinary inputs at a staged level 20 in about 2:36. Burrbeard has his own introduction, and elites carry named title bars.",
   "w": "Old Hush has 28 194 health; under-geared, Opus took about 7 minutes and needed a health boost, and the defeat shot shows only the hero's hat. Burrbeard can engage on the route before his chapter, and adds at the hearth are hard to track when the boss pulls play to the far wall.",
   "e": "c/184-old-hush-opening.webm, c/195-hush-light-defense, c/205-hush-rest-heal, c/214-hush-near-fall, c/157-burrbeard.webm, o/boss-01, o/boss-f4, o/boss-g9"
  },
  "W6": {
   "s": "Codex lit the Thornring heart and fought its first wave under closing hedges. The bounty board splits kill hunts from intercepting a snuffer at a named fire, snuffer raids put out braziers, and the hearth defence turns that into a boss mechanic.",
   "w": "The first board rows lean on kill totals and repeat the field-combat loop; the board does not set risk, route and reward apart enough to choose an activity on its own merits. Opus played no arena or contract.",
   "e": "c/223-thornring-wave, c/229-thornring-fight, c/17-bounty-board, c/arena-play.json, o/l-thorn-f1, media/features/thornring"
  },
  "W7": {
   "s": "The thistledown glide off the ridge through the Drift's hoops, with seed spirits floating beside, is lovely. Played: the Boar Run gates, the sinking Stepping Stones and the timed archery run with a first-person bow, each a different input problem with a countdown, result and retry.",
   "w": "Boar Run turns can hide the next hoop behind a hedge; a high-level toad killed a level-2 hero mid-Stepping-Stones; the archery hand-in congratulates a zero run. The Toadstool Drop is a hero over a black void in the library.",
   "e": "o/d-glide-04, o/d-boar-02, c/61-boar-turn, c/74-stones-midcourse, c/76-bog-death.webm, c/102-archery-first-person, c/111-archery-result"
  },
  "W8": {
   "s": "A coffer off the Boar Run paid 25 acorns, the Goldcap rare's drops paid into Maeve's staff upgrade, and Teasel's rumour about a gold cap made the return trip make sense. Bottled dewdrops (2/30) and 106 secrets in all.",
   "w": "Opus found almost nothing by wandering; the coffer only shows up close, and the clue for Tuft came after the rare was met by luck. More early signs would turn lucky meetings into solved finds.",
   "e": "c/56-boar-bend-cache, c/91-rare-mossling, c/95-rare-payoff, c/139-side-quest, o/b-elite-f6, o/d-boar-02"
  },
  "W9": {
   "s": "Both fresh runs land in the band: Opus 24 notices in 833 s (one per ~35 s), Codex 39 in 15 min (one per ~23 s), interactions every minute or less. Set pieces at 2:12, 7:40, 11:00 and 13:04 in one run; 1:15, 2:36 and 12:20 in the other.",
   "w": "Dead gaps after deaths (210-300 s, 795-815 s), a menu stretch at the hub, and a 9:44 set-piece gap in Codex's run while it tried routes, the quarry and the full archery clock. Density clusters near the hub and the east meadow.",
   "e": "W9 tables below, c/opening-events.json, c/play-log.txt"
  },
  "W10": {
   "s": "The arrow leads by road, fingerpost plates name every arm with its levels, waymarks line the roads; the walk bot crossed meadow-to-thicket and Lower Stair-to-Cold Hearth with no falls.",
   "w": "Two steps east of Maeve a jump drops a level-3 hero through the surface into the gated Long Stair among level-18 Hushlings (four falls across both lanes, two by the merger). The quarry floor wedges the hero against a wall that fills the view; dying in the Thicket woke Opus 169 m back at the Pondside Brazier; staged slopes leave the hero on near-vertical banks.",
   "e": "c/147-long-stair-fall, c/stair-retest.json, m/m-02-stair-fell, c/118-quarry-wall-block, o/p-62-snuffers, o/p-28, o/d-crag"
  },
  "W11": {
   "s": "Snuffers put out braziers you lit and a toast names which, seen from anywhere; the Great Oak brazier was snuffed at nightfall. The rain shrine was played to its end (leaf shelter, spirit, reward), and notices name boars gathering on the downs.",
   "w": "The shrine's window shows only as weather and a toast, so time left and expiry are hard to read from afar. Neither lane saw a large happening (Mistfall, stampede) run to its end or fail.",
   "e": "o/l-thorn-f1, o/p-61, o/d-boar-02, c/10-shrine-approach, c/31-rain-result, c/32-rain-payoff"
  },
  "W12": {
   "s": "'Light wakes the land' is a real signature felt every few minutes: paper turns to paint round each fire, the flame links travel and weapons, and Old Hush makes you keep the hearth alight under attack. The glide and the boar are the other pillars.",
   "w": "Repeated braziers between big beats feel procedural, and the under-hill half has no moment that matches the surface's waking.",
   "e": "o/p-09-brazier, o/p-13, o/d-glide-04, c/09-pond-lit, c/16-first-light-payoff, c/194-hush-second-relight"
  },
  "M1": {
   "s": "Folk with jobs; other adventurers with names and levels who pass the yard, react to your braziers and report kills; shop queues and world notices. Asking 'where was it?' in zone chat got a named reply with a bearing and a distance.",
   "w": "The adventurers are few, mostly stand in the yard, and the thicket feels empty. Ambient lines repeat one formula (a kill, a fire, a sighting), and the chat reply picks the newest sighting, not the one you meant.",
   "e": "o/p-18, o/d-boar-02, c/14-towards-gate, c/40-chat, c/145-chat-question"
  },
  "M2": {
   "s": "Levels shown on the map, fingerposts and nameplates; Granny's list shows level-locked rows; elite gates kill an under-level hero; kills give xp, coins and drops.",
   "w": "Discovering the Ford took Codex's hero to level 2 and a quest reward to level 3, so levels come as much from places and quests as from kills. No readable con colour between bands, no grey-to-yellow '!' seen, and the Long Stair leak lets level-18 foes reach a level-3 hero.",
   "e": "o/p-41-granny, o/p-ui-char, c/13-zone-map, c/136-teasel-hand-in, c/opening-events.json, c/147-long-stair-fall"
  },
  "M3": {
   "s": "The Hollow holds three tier givers, Marigold's cart, the basket weaver, Maeve's kiln, the stable, the inn, the bounty board and a safe yard, all used without leaving its small footprint, and no foes inside.",
   "w": "Walls, water and shop props channel the approach to the useful people, and early errands send you past the same pond and doors several times.",
   "e": "o/p-18, o/p-41-granny, o/p-50-shop-cart, c/17-bounty-board, c/21-pedlar, c/142-kiln-price"
  },
  "M4": {
   "s": "Accept with a reward card, track, turn in with a reward screen; buy and sell with matching purse and pack changes, hold-to-sell a stack; a chat question gets a real reply.",
   "w": "Buy ignores a synthetic click and wants a real press; dialogs fall back to a greeting menu that needs another dismissal before walking. Chat is canned intents only.",
   "e": "o/p-07, o/p-43, o/p-51-sell, o/p-53-bought2, c/28-chapter-complete, c/35-purchase, c/36-sale, c/145-chat-question"
  },
  "M5": {
   "s": "Acorns, oddments with sell prices and kiln uses, weapons by level, a death fee in acorns. The kiln took 65 acorns plus three Moss Tufts and two Acorn Caps for the staff's +12 % damage (purse 121 to 56): an upgrade worth buying.",
   "w": "Acorns pile up fast (347 by 14 minutes, cakes cost 12) with little to buy before level 4, and the shelves show level-gated weapons long before they can be bought. Small coin and material lines bury the bigger upgrade prompts.",
   "e": "o/p-51-sell, o/p-35, o/p-62-snuffers, c/142-kiln-price, c/143-staff-upgraded, c/56-boar-bend-cache"
  },
  "M6": {
   "s": "Both fresh 14-15 minute sessions ended on a payoff: Opus with chapter 3 handed in, level 5 and the Woodsman's Axe; Codex with two hand-ins, an Ember Sling, a staff upgrade from earned drops and a paid side hand-in.",
   "w": "Deaths and run-backs ate about two minutes of Opus's session; Codex's second chapter dragged when the flame expired and the mill route needed a revisit, and its return trip ended in a fatal drop into the Long Stair.",
   "e": "o/p-65, c/138-sling-earned, c/143-staff-upgraded, c/130-lit-pack.webm, c/147-long-stair-fall"
  },
  "M7": {
   "s": "Telegraphs drawn on the ground, off-screen '!' marks, stagger and recover states, hitstop on heavies, timed rolls that register a dodge; toads, stone foes and rams want different answers, and Old Hush makes the hearth a live job.",
   "w": "Four mosslings at level 1 and three snuffers at a brazier attacked at once (both lanes saw three snuffers winding up together), above the two-attacker rule. On the phone the camera does not frame the fight, flank cues get lost on slopes and in the boss phase, and an under-geared Old Hush is a long sponge.",
   "e": "o/p-26-fight, o/p-62-snuffers, o/clipframes/greatsword, c/161-thicket-stage, c/45-meadow-fight.webm, c/184-old-hush-opening.webm"
  },
  "M8": {
   "s": "The glide is the best thing in the game; the boar comes at a whistle and steers, brakes and jumps; walk, sprint, water and jump are distinct states.",
   "w": "Running is about 6 m/s and the boar about 7 m/s, not a headlong charge. Slopes slide and wet banks took repeated corrections, rock and low walls kill momentum, and climbing went untested.",
   "e": "o/d-glide-04, o/d-boar-02, c/61-boar-turn, c/62-boar-brake, c/82-ford-escape-road"
  },
  "M9": {
   "s": "Drawing the sling or a bow goes first person over the hands with a crosshair and holstering returns to third (portrait). On desktop two right clicks entered and left first person, with the blend measured 0 to 1 to 0: a toggle, as the camera rule (third person, first person while the bow is drawn) asks.",
   "w": "Archery targets on pale ground took repeated aim corrections and Codex's run scored zero, so the view swap is sound but aiming reads poorly.",
   "e": "o/p-46-sling-fp, o/p-48-glide, c/102-archery-first-person, c/180-desktop-rmb, c/181-desktop-holstered, c/180-desktop-camera.txt"
  },
  "M10": {
   "s": "Music by zone key and mode for 14 places and by state (hub, explore, under, night, mist, combat, boss), reported running in the browser; ~160 SFX functions including hits by material and weapon, hooves, death and a boss-ring warning with a music duck; ambience for rain, wind, mist and morning.",
   "w": "All synthesized, and the mix itself is unheard by either lane: this scores coverage only, the sound is Jake's call.",
   "e": "src/audio, c/portrait-finish.json, c/185-old-hush-live.json"
  },
  "M11": {
   "s": "A 26-minute day with real nights and rain that comes and goes, played from daylight to about 22:30; course retries, bounties, kiln upgrades, 13 course medals and 106 secrets as reasons to return.",
   "w": "Return play clusters round the hub NPCs and the course board, not distant road stops; personal bests and late returns were seen only on staged saves or the end card.",
   "e": "o/p-61, o/p-11, o/end-04, c/17-bounty-board, c/111-archery-result, c/portrait-finish.json"
  },
  "M12": {
   "s": "Yes from both lanes: Codex beat Old Hush with ordinary inputs and wanted another zone built on a rule this strong; the waking land, the cast and the writing pull you on.",
   "w": "Deaths in the first packs, the phone fight camera and a surface route that drops into a late dungeon would make some players stop.",
   "e": "c/194-hush-second-relight, c/214-hush-near-fall, c/138-sling-earned, o/p-65"
  },
  "A1": {
   "s": "The lamplighter is an appealing chibi with cap, hair, scarf, mantle and boots, readable in third person and holding up close in the rain shelter; staff, bow, greatsword and axe show on the body.",
   "w": "Small at phone distance, and gear tiers don't change the look; close shots expose stiff straight edges and simple seams.",
   "e": "c/20-hollow-orbit, c/31-rain-result, c/103-archery-aim, o/d-01, media/cast/hero-lamplighter-d"
  },
  "A2": {
   "s": "Clear starts, a pond crossing, a slope run, a jump and a hard stop at a wall; the glide pose hangs from the parasol, the rider leans on the boar, and arms and staff make escapes readable from behind.",
   "w": "On a steep bank the run or jump pose plays with little forward travel, and under the sluice the camera and water pose lost the feet. Feet on slopes were not watched closely.",
   "e": "c/01-pond, c/82-ford-escape-road, c/84-ford-bank-snag, c/130-lit-pack.webm, o/d-glide-04, o/d-boar-02"
  },
  "A3": {
   "s": "Staff chains, the burning-arc ring, a held heavy and the greatsword with hitstop and a red hurt edge; a short hit pause, stagger, rising numbers, and Old Hush folding down into his last line.",
   "w": "Foe deaths are a fade, and hit reactions on small foes are a small stagger lost in effects or in a body next to the camera; they read far better on the big boss than in a packed mossling fight.",
   "e": "o/clipframes/staff-fight, o/clipframes/greatsword, c/45-meadow-fight.webm, c/49-meadow-hit, c/187-old-hush-return-blow, c/214-hush-near-fall"
  },
  "A4": {
   "s": "Distinct silhouettes read before the name: mossling caps, the Goldcap's crown, quilled burrbacks, hooded snuffers, reed-backed toads, walking rocks, horned rams, and candle-hatted Old Hush, who holds up close.",
   "w": "Several kinds are palette swaps of one shape (Gloomling, Road Bogle, Hushling), so place and paint do the work; small foes get lost against pale ground and dark cave corners.",
   "e": "c/91-rare-mossling, c/164-bog-toads-live, c/166-cobble-fight, c/168-ridge-ram-live, o/sheet-combat-1, o/boss-01"
  },
  "A5": {
   "s": "Mosslings stagger and circle, rams aim a long charge, windups show and lanes are drawn before a hit, and Old Hush's ring has a clear windup and a tired recovery; logged foe states changed as expected when struck in those windows.",
   "w": "Motion looks stiff in the clip sheets, some turns from chase to windup are hard to see without the marker, and in a busy pack the next body hides behind foliage or off camera.",
   "e": "c/130-lit-pack.webm, c/168-ridge-ram-live, c/184-old-hush-opening.webm, c/fight-log.txt, o/boss-f4, o/b-quarry-03-fight"
  },
  "A6": {
   "s": "Wren, Granny Teasel, Marigold and Maeve are each recognisable by hat, colour, attire and where they stand, and their coats and hats survive the talk camera.",
   "w": "Toy-like block bodies, rounded mitten hands and the same face and proportions on everyone; an occupation gets colour and headwear, not its own silhouette.",
   "e": "o/p-04-talk, o/p-41-granny, o/p-49-shop, c/05-wren-dialogue, c/21-pedlar, c/141-kiln-talk"
  },
  "A7": {
   "s": "Travellers walk through the yard and queue at shops, the talk shot reframes the speaker, Wren and Teasel change expression and pose at hand-ins, and the wet spirit shivers and settles in the shelter scene.",
   "w": "Talk shots reuse a few frontal arm and head poses and speakers mostly stand still; no routine walk or job action tells one person from another.",
   "e": "c/05-wren-dialogue, c/14-towards-gate, c/31-rain-result, c/137-meadow-hand-in, o/p-04-talk, o/p-18"
  },
  "A8": {
   "s": "The loaner boar has readable shoulders and a leaning turn, and speed and jumps change the rider pose; the walking hill and the wet spirit have their own shapes.",
   "w": "The boar is small and plain under the rider, and its near-collision pose is hard to parse against a pale wall; the glide's seed spirits are plain green blobs.",
   "e": "c/59-boar-start, c/61-boar-turn, c/62-boar-brake, o/d-boar-02, o/d-glide-05, media/features/walking-hill"
  },
  "U1": {
   "s": "A slow drift round the sleeping Hollow pond in pencil and sepia with low light, a warm serif title and one start action; played live in portrait and landscape.",
   "w": "Hidden under automation unless ?title=1; the start sits low under a very tall portrait view, and the tap wording is unseen on a real phone.",
   "e": "o/l-02-title, c/title-portrait"
  },
  "U2": {
   "s": "A painted still of the Hollow with tips, lore and a named-steps progress bar that carries the palette into the game.",
   "w": "It reuses the title's composition, so there is little new art or motion to look at; it is short and the tip text sits mid-picture.",
   "e": "o/p-01-load, o/l-01-loading, c/loading-portrait, c/title-portrait"
  },
  "U3": {
   "s": "At rest only the book, tracker, minimap and thumbs; HP and the large tracker fade in quiet legs and HP comes up in combat; an event can take over the next-step slot.",
   "w": "The portrait walk keeps four large action circles with no threat near. Loot lines stack three deep under the tracker, an early fight stacked a tutorial, quest change, threat names, coins and drops at once, and the fingerpost plate and tip cards sit in the middle band.",
   "e": "o/p-18, o/p-26-fight, o/p-28, c/42-south-road, c/49-meadow-hit, c/47-meadow-fight-and-hud.json"
  },
  "U4": {
   "s": "Measured in emulation: portrait 402x874 primary ~84 px, secondaries 60 px, five to six icon-only thumb buttons in one right column; landscape 874x402 primary 92-94 px (~23 % of height), five to six buttons, no box overlaps and an open middle in the layout audit.",
   "w": "The portrait column covers enemy nameplates, and in landscape the hero and an elite share a shallow band. Touch feel and safe areas need a real iPhone.",
   "e": "o/l-03-start, o/clipframes/greatsword, c/46-meadow-combat, c/160-elite-active, c/154-landscape-hud.json, c/160-elite-landscape.json"
  },
  "U5": {
   "s": "The rested HUD grows an MMO action bar with key letters, a target frame with level and health, a centred player bar and a boss bar in fights; panels have keyboard entry points.",
   "w": "No buff row, party frame or chat pane: a lean MMO HUD, not GW2. In the boss fight name, prompt and status crowd the lower area, and the light and talk keys are hard to spot beside stage effects.",
   "e": "o/d-bog-f2, o/d-boar-02, c/179-desktop-spawn, c/185-old-hush-light, c/191-hush-phase-two"
  },
  "U6": {
   "s": "Foes red, folk blue, fires, quest marks, rim ticks, the target's level ring, heading and a gold tracked marker; readable through most of the field walk.",
   "w": "Icons cluster and overlap in the Hollow and at the bog crossing, and the round view can't say which side of a fence or tunnel wall a mark is on.",
   "e": "o/p-20, o/b-quarry-03-fight, o/d-01, c/42-south-road, c/72-stones-countdown"
  },
  "U7": {
   "s": "A drawn map with hills and under-hills layers, an index of countries with levels and fires lit, pins, fog on unwalked countries, a legend and zoom: enough to plan a route at zone scale (single-zone room, capped at 8).",
   "w": "Labels crowd at phone size, and at dense crossings the goal pin beats the path round a wall or across height; switching layers takes attention.",
   "e": "o/p-ui-map, o/l-ui-map, o/d-ui-map, c/13-zone-map, c/222-underhill-map-desktop"
  },
  "U8": {
   "s": "A clear pack with item cards, counts, uses and prices; a character sheet with titles, morning progress, traits, damage and stats; real economy changes show in both.",
   "w": "No gear slots or paper doll, a small hero plate, the sheet needs scrolling on a tall phone, and empty cells fill the pack's first page.",
   "e": "o/p-ui-char, o/p-ui-bag, o/d-ui-char, c/37-character, c/38-inventory"
  },
  "U9": {
   "s": "The tracker updates as fires are lit, packs counted and rewards ready; the log orders chapters with objectives, a progress bar, tracked state and rewards.",
   "w": "Long steps truncate ('Light the Cold Hearth with the...'), the tracker can narrow to one of two objectives once its card fades, and an expired flame or the mill and yard walls are left to signs and guesswork.",
   "e": "o/p-08b, o/p-ui-quests, o/p-30-wake, c/08-first-light-tracker, c/39-quest-log, c/132-meadow-objectives"
  },
  "U10": {
   "s": "Shop buy and sell in two tabs with next level, exact price, materials and purse; hold to sell a stack, 'Sell all oddments'; chat sits behind a badge and its quick intents get situational replies.",
   "w": "Greeting, cart, detail and goodbye are several screens for one small trade; Opus saw no chat icon on the portrait HUD; chat is canned phrases in a large overlay.",
   "e": "o/p-50-shop-cart, o/p-51-sell, c/22-shop-portrait, c/35-purchase, c/36-sale, c/40-chat"
  },
  "U11": {
   "s": "One-time tip cards (move, LOOK, first flame, ROLL, hard hide, THE BOAR) in context that fade as you use the control; no debug chrome for players.",
   "w": "Tip cards are large and sit over the scene, several hints and rewards land at once on a first trip, the cold Stile prompt doesn't say the flame ran out, and desktop's 'Click to return' chip stays up when pointer lock is refused.",
   "e": "o/p-03-wren, o/p-20, o/b-bog-02, c/43-stile-brazier, c/44-first-pack, c/78-flame-refilled"
  },
  "P1": {
   "s": "No grey blocks, grids or stand-ins; cottages, furniture, pond, shrine, the boss and the Cold Hearth's worn ring are all dressed in the style.",
   "w": "The big quarry and bog bank slopes and pale rock walls are close to blank planes, the sluice has flat panels, and the Toadstool Drop is a black void (library).",
   "e": "o/d-bog-f2, o/b-quarry-07-fight, c/12-shrine-fire, c/84-ford-bank-snag, c/86-millrace-course, media/features/course-toadstool"
  },
  "P2": {
   "s": "One style held from title to end card: warm hatching, the waking palette, the paper-and-serif UI; rain, boar fur and flame belong to the same world.",
   "w": "The under-hill caves and far blue mountains are a plainer register than the Hollow; close planes at the quarry wall and the very pale archery range break the finish.",
   "e": "o/sheet-golden-1, o/d-crag, c/title-portrait, c/118-quarry-wall-block, c/103-archery-aim, c/221-zone-complete"
  },
  "P3": {
   "s": "Roads, yard, meadow and thicket hold up at all three views; orbits at the yard wall, paddock and east gate keep their dressing past the first good angle.",
   "w": "Off the road cliffs and cave floors are flat, and fight cameras find them often; close wall and sluice angles fragment the subject, and the Ford bank shows broad angular joins near the camera.",
   "e": "o/d-bog-f2, o/b-elite2-f1, c/20-hollow-orbit, c/55-paddock-orbit, c/84-ford-bank-snag, c/98-east-gate-return-angle"
  },
  "P4": {
   "s": "Rapier collisions hold through most play; rolls, water and boar banking behave; the walk bot reached the Cold Hearth with no fall.",
   "w": "A jump east of Maeve passes through the surface into the Long Stair (four falls across both lanes). The quarry wall wedges the hero, slopes let the hero slide and stand on steep banks, and cameras end up against walls. Opus also saw reed-backed toads idle and unhit beside a swimming hero in the bog; the merger could not reproduce it (a bog toad in the shallows fought and took damage), and mudlurks live only in the Drowned Places, so that one stays unconfirmed.",
   "e": "c/147-long-stair-fall, m/m-02-stair-fell, c/118-quarry-wall-block, o/p-37-ford, o/b-bog-05-fight, m/m-04-bog-swim"
  },
  "P5": {
   "s": "No page or console errors across both lanes' fresh runs, three layouts, staged saves and the ending, nor in the merger's session; deaths feed back into play, and the end card leaves a working Keep playing.",
   "w": "A reproducible fall from the Hollow through the surface into the gated Long Stair kills a level-3 hero among level-18 Hushlings. At the quarry wall 'Return to the road' refuses during a fight and death is the only way out.",
   "e": "c/147-long-stair-fall, c/stair-retest.json, m/m-02-stair-fell, c/118-quarry-wall-block, c/121-road-recovery, c/browser-errors.txt"
  },
  "P6": {
   "s": "Headless only, under load: Opus 43-47 ms a frame, portrait Hollow 477 draw calls and 2.47 M triangles, desktop bog 290 calls and 1.32 M, heap 632 MB; Codex portrait Thornring 34.1 ms median and 50.6 ms p95, 577 calls, 1.87 M triangles, heap 320 MiB, resolution already scaled to 0.60.",
   "w": "Draw calls and triangles are high for a phone, and the quality preset dropped resolution even headless. Device frame rate is unmeasured.",
   "e": "c/headless-perf.json, its draft P6 notes"
  },
  "P7": {
   "s": "Death and restart work (fade, wake by a fire, acorn fee); Old Hush was beaten with ordinary inputs at a staged level 20, and Wren's hand-in played the zone-complete card with time, fires, courses, bounties and secrets.",
   "w": "No lane ran level 1 to the boss: fresh runs stopped at chapter 3, the finale was staged (Opus's win also health-boosted) and the staging tool lacked the Last Ember. The zone's NEXT.md runs reach the end card but with immortality in chapters 9-12 on desktop and a rebuilt save on the phone; the wake falls back to the Hollow pond when your last fire is snuffed.",
   "e": "o/p-62-snuffers, o/end-04, c/77-after-bog-death, c/214-hush-near-fall, c/221-zone-complete, NEXT.md"
  }
 },
 "verdict": "Mossgate Hollow is close to a fun MMO zone at the bar, at 6.94. Its waking-land idea is a real signature that runs from the first brazier to the fight over the Cold Hearth; its writing has charm; the hub, quests, shop, kiln and map work as systems; and the glide is a joy. What holds it back is the fight and the route: packs that swarm a new hero, a phone camera that doesn't frame the foe, a jump beside the hub that drops you into a level-18 dungeon, a quarry wall that traps you under fire, a wake-up 169 m from where you fell, and scripted shots that miss their subject. Off the roads the cliffs and caves drop to a plainer register than the Hollow. It plays like an MMO zone and looks like a polished indie one on the surface; fixing the leaks and the fight framing is what stands between it and an 8.",
 "top_strengths": [
  "Light wakes the land. Paper turns to paint round every fire, a signature felt every couple of minutes, and Old Hush makes you keep the hearth alight under attack (G1, W12, W9, W5).",
  "Old Hush is a real finale. Telegraphs, adds, a hearth to relight and defend and a rest fire to heal at; beaten with ordinary inputs at a staged level 20 (W5, M12).",
  "A real zone's worth of content. 13 chapters, 14 countries, 17 enemy kinds with rares fought across all six surface bands, gate elites, 56 fires, 13 courses, 33 bounties (W2, W3, W4).",
  "A working hub and economy. Tiered givers, the pedlar's buy and sell, Maeve's kiln taking real drops and 65 acorns for a staff upgrade, a chat question answered with a bearing (M3, M4, M5, M1).",
  "Varied play off the sword. The thistledown glide through the Drift's hoops, the boar run, the Stepping Stones and first-person archery, with warm, funny writing throughout (W7, M8, M9)."
 ],
 "top_gaps": [
  "Packs over the two-attacker rule. Four mosslings at level 1 and three snuffers at a brazier; early deaths break the first five minutes and the 15-minute loop (W1, M7, M6).",
  "The Long Stair leaks into the Hollow. A jump east of Maeve drops a level-3 hero among level-18 Hushlings; ends sessions and breaks band order (W10, M2, M6, P4, P5).",
  "The phone fight camera. It doesn't frame the foe; the hero sits at the bottom edge facing trees, and the quarry wall fills the view with no way out (M7, G4, W10).",
  "Waking 169 m back. When your last fire is snuffed you wake at the Hollow pond, not the nearest lit fire, and snuffers snuff fires on purpose (W10, M6).",
  "Scripted shots miss their subject. The Ford brazier line over a wall, Burrbeard's exit on an empty lift, Old Hush's defeat on the hero's hat (G4, W5, W12).",
  "Levels and cons. Levels come from places and quest rewards as much as kills, and con colours and the grey-to-yellow \"!\" don't read (M2).",
  "Activities leak and lie. High-level roamers break timed courses, and the Archery Green hand-in praises a zero run (W7, W3, W6).",
  "Old Hush is a sponge when under-geared. 28 194 health: about 2:36 with a +5 axe, about 7 minutes and a boost without (W5, M7).",
  "Local route cues. The expired flame isn't taught, and the arrow gives no help at the pedlar's wall, the mill and the quarry floor (W1, W10, U9).",
  "Off the road is plainer. Blank quarry and bog slopes, flat dark cave floors with void ceilings, the Toadstool Drop's black shaft, night washout at phone size (W2, G2, G3, P1, P3)."
 ],
 "fix_first": [
  "Long Stair gate bypass (confirmed by the merger): from (21.2, 235.8, -12.3) beside Maeve, walk east to (28.2, -9.3), jump steering south-east; a level-3 hero lands at about (33, 228, -3) in The Long Stair among level-18 Hushlings while `main_long_stair` is undone (c/148-long-stair-escape.webm, c/stair-retest.json, m/m-02-stair-fell).",
  "Quarry wall wedge: near (202.3, 192.0, -135.6) the wall fills the view, steering and jumping barely move the hero under a Cobble's blows, and \"Return to the road\" refuses during a fight; death is the only exit (c/118-quarry-wall-block, c/121-road-recovery).",
  "Respawn falls back to the Hollow pond: when the last fire you lit is snuffed, `respawnFire()` returns `hollow_pond` instead of the nearest lit fire; a Thicket death woke the hero 169 m back (o/p-62-snuffers, `src/sim/sim.ts`).",
  "False archery hand-in: a run recorded at 0 points, 0/14 still enables the hand-in, and Pip says \"You hit a wheel! A rolling one!\" (c/111-archery-result, c/play-log.txt)."
 ]
}
```
