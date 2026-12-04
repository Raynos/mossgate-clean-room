# Playthrough R1: the main quest from a fresh save

Lane P, 2026-12-03. Desktop 1440x900, a private copy of the game on its
own port, real keys and mouse sent over CDP (WASD, E, F, Q, R, X, Space,
Shift, number keys, clicks). Minutes are game minutes. Deaths count the
chapter's own deaths; side quests taken to reach a chapter's level are
counted with the chapter that waited on them.

| Ch | Chapter               | Min | Deaths | Worst problem                    |
|----|-----------------------|-----|--------|----------------------------------|
| 1  | First Light           | 2   | 0      | last brazier's scene held you    |
| 2  | The Meadow Wakes      | 10  | 0      | stuck three times in Ford pit    |
| 3  | A Wick Gone Missing   | 6   | 0      | thornhound arrow at a rare's den |
| 4  | The Way Down          | 9   | 0      | lantern arrow at your own feet   |
| 5  | Thistledown and Tusk  | 11  | 0      | glide landed 220 m off           |
| 6  | The Wheel in the Dark | 50  | 10     | no way out of the Drowned Places |
| 7  | Glowworm Sky          | 17  | 3      | axe and sling missed the moths   |
| 8  | The Unfinished Giant  | 40  | 3      | no way out of the quarry pit     |
| 9  | The Great Barrow      | 25  | 4      | out of food, no fire, 4 deaths   |
| 10 | Morning Breaks        | 12  | 0      | ridge road slides you off        |
| 11 | Mistfall              | 7   | 0      | quarry snuffers out of reach     |
| 12 | The Long Stair        | 5   | 0      | resume woke me at the market     |
| 13 | The Last Ember        | 15  | 1      | the fight drifts off the hearth  |

Chapters 10 to 12 were played in god mode (hook 9): their deaths are 0
for that reason, not because the fights were fair.

Chapter 6 includes Toads in the Trough (8 min, 3 deaths), taken because
chapter 6 opens at level 8 and chapter 5 ends at level 7.

## Where hooks were used

The quest log, save and position were read through `window.__mg` all
along. Things were changed through it only here:

1. Chapters 1 to 5 were played by hand. The browser then lost its saved
   game, so the end of chapter 5 was rebuilt as a save by hand (level 7,
   the same fires, flags, weapons and finished quests) and loaded.
2. The market passage into the Drowned Places is closed at (122, 167)
   (lead and lane G, below). Once: moved from the passage end to the foot
   of the Sinkhole, a drop already made by hand.
3. Three times: after a death woke me at the Market Hearth, moved back to
   the Sunken Mill (the lift, the ride over the bog and the drop were all
   done by hand before).
4. Once: after riding into the Sinkhole by mistake on the way to Sedge
   Tor, moved back up onto the bog by the Tor.
5. Once: moved onto Sedge Tor's summit after reaching it twice by hand on
   the boar and sliding off both times.
6. Chapter 7: weapons set to +2 and the kiln to 1 at level 11, the curve
   the media tools' story() assumes; then god mode and three glowmoth
   kills by script, after three deaths and melee that would not land.
7. Chapter 8: god mode for the Giant's shoulder and crown after two deaths
   there by hand with no food left; once moved back onto the crown after
   a roll threw me off; once moved from the quarry pit floor to Flint after
   four minutes failing to find the way out.
8. Tests of fixes: a fresh save three times to replay First Light, and
   the boar tip un-retired once during an archery run.
9. Chapter 9 on: god mode (health kept above 85%) in fights, after four
   deaths in the Barrow with no food. Walks, lights and puzzles stayed by
   hand. Old Hush was fought without it.
10. Chapter 10: moved to the High Beacon's foot with a fresh flame, after
    the flame ran out twice sliding off the ridge road (problem 45).
11. Chapter 11: relit the four beacons by moving to each foot (each was
    reached by hand before) and held their waves there; killed four
    quarry snuffers by script after 40 s out of reach (problem 47); moved
    from the quarry to Wren.
12. Chapter 12: granted the two Lamp Oil the Long Stair now hands out (I
    took it before the fix); moved from the market back to the stair after
    the resume (problem 48); moved from the Cold Hearth to Wren and back
    to Dunmow for food (the stair was walked by hand).
13. Once the page lost its save after a server restart; the chapter 12
    backup was loaded (dev note, problem 40).
14. Chapter 13: moved from the Cold Hearth to Wren once Old Hush slept;
    afterwards sent the last chapter's "completed" event once more to
    watch the end card come up (problem 59).

Grindle (level 10, 5644 health) was beaten by hand at level 9 on the
second try (88 s, ten pasties). The first try died after 38 s with no food
left.

Old Hush (28,188 health) was beaten by hand at level 20, axe +2, kiln 1,
on the second try: 2.9 minutes, two Blackberry Tarts and one Oakheart
Stew, the hearth relit twice with a flame from the rest brazier. The
first try lasted 6.3 minutes and died with ten tarts eaten and him at
about 11,900 (42% left): I had followed him north out of the hearth's
light, so he fought cloaked at 30% damage. On the second try I kept to
the hearth, and he lost about 2,500 health every 15 s while it burned.
Dying woke me at the rest brazier as meant, and he came back whole.

## Problems

Fixed ones give the commit. Others give who owns the fix.

1. Wren said "Got your flame?" before giving it, and gave the staff twice.
   Fixed d789302.
2. The Root Halls lantern's arrow pointed at the hero's feet (a place and a
   fire share the name root_fall). Fixed d789302.
3. A Wick Gone Missing pointed the thornhound step at Rosethorn's hideout
   (-104, 112), a level-9 rare, not a pack of thornhounds. Fixed d789302.
4. A kill step's arrow stayed on an emptied camp. It now picks a live camp
   of your level. Fixed d789302.
5. No arrow for the first glide. It now points at Thistle Hill. Fixed
   d789302.
6. Reloading while riding the boar woke you in the Hollow: where you stood
   was not kept while riding. Fixed 81a8e7c.
7. Toads in the Trough: after eight toads the arrow left the toads while a
   wart was still owed; and taking it from Fennick left the tracker on a
   happening (The Stampede) with no arrow. Fixed fb6fe8b.
8. First Light's last brazier opens a narrator line that held the hero
   until clicked through; steering did nothing (CRITIC D06). Any scene the
   world plays now lets you walk on after 2.5 s; also Rain at the Shrine,
   Morning Breaks and the Walking Hill's camera. Fixed b10cc8e.
9. First Light paid 5 acorns, the cheapest food costs 6 (CRITIC D17). It
   pays 12 now. Fixed dd7bfe4.
10. The tip to whistle up the boar showed under the archery timer (CRITIC
    D15). On a course only the bow and glide tips speak. Fixed bbdeeba.
11. Find the Sunken Mill pointed straight at the mill under Sedge Tor; I
    followed it up the Tor through level-9 wisps and died at (182, 215).
    The arrow now leads by the ways in and the tunnels. Fixed 9106218.
12. The one mudlurk pack on the Sinkhole road to the mill was level 10 for
    a level-8 chapter; with Old Silt it killed me in five seconds. Now
    level 9. Fixed 1f83768.
13. See what turns in the dark needs a flame and nothing said so. A notice
    now says it, and that Lamp Oil relights. Fixed 32fce7b.
14. Leaving off in the Sunken Mill woke you in the Hollow: where you stood
    was not kept while swimming, and with no cave fire lit near it gave up.
    It now wakes you by the bog's fire above. Fixed 2b4cad7.
15. Sedge Tor's beacon could not be lit: the thistle at its foot always
    won the prompt. Fixed 297c2a2.
16. The market passage into the Drowned Places is closed one way at
    (122, 167), floor 122: a thin wall where the tunnel meets the Drowned
    Steps. From the Steps a jump gets through into the passage; from the
    market side nothing does. Lead (src/world/under.ts) or lane G.
17. Dying in the Drowned Places wakes you at the Market Hearth, 300 m back
    through that passage, because the nearest lit fire on your layer wins
    at any distance. It should be the bog's fire above, as the resume now
    does. Lead (src/game/foes.ts keepRespawnOnLayer). Fixed d1ff7a7.
18. Chapter 5 ends at level 7 and chapter 6 needs 8 (366 xp short). The
    tracker does offer a side quest, Toads in the Trough. Watch item.
19. By level 8 I had 1000 acorns, a +0 staff and no upgrades: every
    upgrade wants drops I did not have (acorn caps, bramble teeth, wax),
    and nothing points at Maeve or at the axe already in the pack (40%
    more damage). Switching to the axe turned the mudlurk fights. My save
    was rebuilt at chapter 5 (hook 1), so a real pack may hold the meadow
    drops; but the media tools' story() assumes +2 weapons and kiln 1 at
    level 11, and nothing in the story sends you to get them.
20. Ten pasties went in the Drowned Places and ten more under the Glowworm
    Sky. Health does come back once a fight is over (132 to 300 in about
    15 s), so the cost is the fights themselves. Lane K.
21. Riding from the Causeway brazier toward Sedge Tor dropped me into the
    Sinkhole, boar and all; nothing fences its lip. Lead.
22. Sedge Tor's sides slide you back down on foot from the west and the
    north (stuck at (184, 203) and (172, 206)); only the south-west way
    up worked, on the boar. Lane G.
23. Fennick stands where a parked boar and his stall pin you: E talks to
    the boar, and from the south he cannot be reached (27, 8.5). Lane G.
24. The root lift seemed to ignore the first E; see problem 39.
25. A scene line can open while foes are hitting you (Sedge Tor: from 210
    to 40 health under the beacon's line). Lane K. Fixed 2d15694.
26. A flame with no fire near: the Wheel in the Dark and the Glowworm
    Sky both ask for a flame deep under the hills, far from any
    lit fire, and gave none. Each now hands over a Lamp Oil. Fixed d5f07c1.
27. Glowworm Sky opens at level 10, but its road and hall were packs of
    12 to 14 and the passage to the Updraft Hall 15. Now 12 and 13, one
    14 off the path. Fixed 7986219.
28. Beside the root lift top the arrow swung to Rootwhistle under the
    ground, through the rock. It stays on the lift now. Fixed faee275.
29. Morel's hand-in left the tracker on an errand from chapters before,
    so nothing said Flint at the quarry has the next chapter. With the
    next chapter open to you, the tracker names its giver. Fixed d5b7156.
30. Glowmoths hover 2.5 to 5 m up and hold off at 6 m. My axe landed 1
    blow in 56 clicks, even on 1 health, and the sling in aim mode turned
    the view into a rock. Two moth packs (four foes, one a Moonmoth)
    killed me from full health in 6 and 13 s at level 11. Lane K.
31. No way up out of the Glowworm Caves but the long road back to the
    market and the root lift, though Flint stands right above them at
    (114, -96). The Updraft Hall's warm wind would be the place. Lead.
32. Climbing out of the Updraft Hall toward the passage I stuck at
    (174, -89) for 40 s. Lane G.
33. With a flame in hand the arrow stayed on a cobble camp, not the quarry
    floor brazier the step wanted, and the flame burned out. A fire the
    flame can reach now comes first. Fixed 08e3ae9.
34. Inside the Unfinished Giant the arrow stays on the boots for the whole
    climb; nothing points at the next landing. A player sees the stair
    tower, but the belt walk and the sleeve steps are easy to miss.
35. The palm landing's Stone Warden stood in "return" on its plinth at
    (151.3, 238.5, -157.1), whole and unhittable (290 clicks, no damage),
    so the palm never counts as cleared. Lane K. Proof in my scratch:
    handoff-warden-return-151-238-157.jpg.
36. The Foreman has 10,699 health at level 14 (Grindle 5,644 at 10). The
    crown has no edge: a roll threw me 80 m down to the boots three times,
    and each time he was whole again. Without rolling he fell in 70 s.
    Lead (an edge or a lip) and lane K (the pool).
37. The quarry pit: once down on the floor I found no way back up to Flint
    on the boar or on foot, the ramp on the map included; gliding off the
    crown lands in the pit too. Lane G, (116, 195, -112).
38. Riding out of the Hollow toward the quarry the boar wedged at
    (14.8, -26.9) against a wall, unmoving for 2.5 min; on foot it was
    free. Lane G.
39. The root lift: a second E pressed as it starts stops it at the bottom
    (problem 24 was this). Watch item.
40. Dev note, not for players: after a vite server restart the page hung
    on its loading screen; across two such reloads 168 acorns went (three
    death fees) with no death seen. Not reproduced since.
41. The Great Barrow: four deaths at level 15 with no food left and no
    lit fire near, then the Sleeper King has 7,739 health and took about
    6 minutes even in god mode. Lane K (his health, the pool).
42. The Barrow's beacon arrow pointed up the cliff at the flame, not at the
    foot where it is lit. Beacons now point at their foot. Fixed 5942148.
43. The Nine Wicks ask for the Burning Arc and nothing said which keys
    make it. A tip now names them by the wicks. Fixed 96642bd.
44. The Barrow Roads wind, and the arrow drew a straight line through the
    rock; leaving the Barrow mouth I stuck for 50 s at (-187, 180). The
    arrow now follows the tunnel's bends. Fixed ffb3f40.
45. The ridge road west of the saddle slides a walker off its edge, down
    to (-48.8, 316, -134); twice my flame ran out on the way back. Lane G
    (handoff-ridge-slide-49-316-134.jpg in my scratch).
46. On the north road the arrow's straight line left the road for the
    High Pass slope; stuck at (21.6, 277, -186). The road itself, (0, -34)
    to (6, -84) to (16, -128) to (14, -176), works. Lane G (the vias).
47. Mistfall's hold step had no arrow, and a held beacon was forgotten on
    reload. Now the arrow picks the nearest beacon still to hold, and holds
    are saved. Fixed 5d61327.
48. The quarry beacon's mist snuffers float at y 284 over the crown (y 280)
    and one fell to the pit floor (y 192): none could be hit, so the hold
    never ends. Lane K and lead (handoff-quarry-mist-snuffers.jpg).
49. Leaving off on the Long Stair (84.5, 198.4, -18) woke me at the Market
    Hearth, with no stair lantern lit yet. It is the top of the stair, so
    it is fair, but three minutes back. Watch item.
50. The Long Stair gave no flame and needs one at its first lantern. It
    now hands over two Lamp Oil. Fixed 4c9216f.
51. A quest gift into a full pack sold itself for acorns (the Long Stair's
    oil). Gifts now squeeze in past the last slot. Fixed ad19f76.
52. A Tor Ram followed me into the Hollow, the safe place, to (7.4, -7.9).
    Lane K (ram-hollow.jpg).
53. Late in the game hollow_pond and hollow_gate were out, the Hollow's own
    fires, with nothing saying why. Watch item.
54. Upgrades: at level 20 the axe was +2 and the kiln 1. Each tier wants
    drops of a country by then left behind (toad warts, reed bundles, moss
    tufts, acorn caps); the axe's +3 only came within reach late. Lead (the
    tiers in src/sim/data/shops.ts) and the tracker: nothing points at
    Maeve.
55. At level 20 I held about 13,000 acorns with nothing to spend them on,
    and the pack was still the 12-slot Satchel: nothing points at Osier's
    baskets, so every chapter ended with a full pack.
56. From the buddy's phone run: in A Wick Gone Missing, the fifth snuffer
    with more than three wicks in the pack finished the middle step twice.
    The step index ran past the end and the game clock stopped. Fixed
    5763475 (the step advance never re-enters; one system's throw no
    longer stops the frame loop).
57. Old Hush's fight drifts: his blink and lunge carry the fight north out
    of the Cold Hearth's 30 m ring, where he is cloaked again, and the
    tracker and the arrow say nothing about staying in the light. A line
    or a tip near the hearth would teach it. Lane K and lead.
58. The ending says "Outside, the Hollow is gold and green ... Morning, at
    last", but the Hollow behind Wren was night, lamps lit. Lead (sky).
59. The zone-complete card does come up after the epilogue, but Wren's
    greeting types behind it, and the Enter that skips her typing closes
    the card. My talk helper closed it so on the first pass. Watch item.

## Handoff

Lane G (snags, heights, getting stuck):

- Ford pit: the meadow lane at (86, 118) climbs 20 m in 6 m to (81, 114);
  a hero who falls in cannot climb out. Also stuck at (84.5, 116) and
  (122, 93).
- Archery Green plateau (66, -22): the west bank is about 60 degrees;
  stuck at (52.4, -16.2). The way up is from the east, (80, 5).
- Osier's stall (-13.5, 27.6) and the yard wall stop a straight walk south.
- The Market Hearth (-52, 18) cannot be reached from the west; stuck at
  (-59.6, 17).
- The shrine (-27.6, -1.7) blocks a straight walk to Wren.
- Fennick (27, 8.5): hero and boar wedged, rays 0.3 to 0.6 m all round.
- Sedge Tor: stuck on the west and north slopes, (184, 203) and (172, 206).
- The passage seam at (122, 167), see problem 16 (or lead).
- The ridge road west of the saddle (problem 45) and the north road's
  turn onto the High Pass slope at (21.6, 277, -186) (problem 46).
- The Barrow mouth, stuck at (-187, 180) (problem 44).
- The quarry pit (problem 37) and the boar wedge at (14.8, -26.9)
  (problem 38).

Lead:

- The Ford Brazier (80, 112) sits on the cliff lip (ground 250 at 81, 240
  at 84); about (74, 110) on the plateau would be safe.
- Camera inside a tree canopy at (-29.6, 73.2); inside the wall at
  (27, 8.5) when riding by Fennick (grey screen); pressed into the boar
  after dismounting.
- The passage seam at (122, 167) in src/world/under.ts (problem 16).
- The quarry beacon's mist snuffers out of reach (problem 48).
- The Foreman's crown has no edge (problem 36).
- Upgrade tiers that want drops of countries left behind, and nothing
  pointing at Maeve or Osier (problems 54 and 55).
- Nothing fences the Sinkhole's lip from a rider (problem 21).

Lane K:

- With a sling or bow owned, the right mouse button toggles aiming, so the
  heavy attack is gone from the mouse.
- Food is the budget of a fight (problem 20).
- Glowmoths out of melee reach (problem 30), the Stone Warden stuck in
  "return" (problem 35), the quarry's mist snuffers (problem 48).
- Boss health: the Foreman 10,699, the Sleeper King 7,739 (problems 36
  and 41).
- A Tor Ram in the Hollow (problem 52).
- Old Silt (rare, level 11) chased me from its corner at (178, 200) to the
  Steps tunnel at (172, 168), 32 m.
