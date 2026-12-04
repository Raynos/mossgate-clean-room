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
| 7  | Glowworm Sky          | -   | -      | not played yet                   |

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
6. Tests of fixes: a fresh save three times to replay First Light, and
   the boar tip un-retired once during an archery run.

Grindle (level 10, 5644 health) was beaten by hand at level 9 on the
second try (88 s, ten pasties). The first try died after 38 s with no food
left.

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
    does. Lead (src/game/foes.ts keepRespawnOnLayer).
18. Chapter 5 ends at level 7 and chapter 6 needs 8 (366 xp short). The
    tracker does offer a side quest, Toads in the Trough. Watch item.
19. By level 8 I had 1000 acorns, a +0 staff and no upgrades: every
    upgrade wants drops I did not have (acorn caps, bramble teeth, wax),
    and nothing points at Maeve or at the axe already in the pack (40%
    more damage). Switching to the axe turned the mudlurk fights.
20. Ten pasties went in one dungeon. There is no out-of-fight healing, so
    food is the whole budget. Lane K and lead.
21. Riding from the Causeway brazier toward Sedge Tor dropped me into the
    Sinkhole, boar and all; nothing fences its lip. Lead.
22. Sedge Tor's sides slide you back down on foot from the west and the
    north (stuck at (184, 203) and (172, 206)); only the south-west way
    up worked, on the boar. Lane G.
23. Fennick stands where a parked boar and his stall pin you: E talks to
    the boar, and from the south he cannot be reached (27, 8.5). Lane G.
24. The root lift ignored the first E at the bottom; the second worked.
25. A scene line can open while foes are hitting you (Sedge Tor: from 210
    to 40 health under the beacon's line). Lane K.
26. Dev note, not for players: after a vite server restart the page hung
    on its loading screen; across two such reloads 168 acorns went (three
    death fees) with no death seen. Not reproduced since.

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

Lead:

- The Ford Brazier (80, 112) sits on the cliff lip (ground 250 at 81, 240
  at 84); about (74, 110) on the plateau would be safe.
- Camera inside a tree canopy at (-29.6, 73.2); inside the wall at
  (27, 8.5) when riding by Fennick (grey screen); pressed into the boar
  after dismounting.
- The passage seam at (122, 167) in src/world/under.ts (problem 16).
- Death in the Drowned Places wakes at the Market Hearth (problem 17).
- Nothing fences the Sinkhole's lip from a rider (problem 21).

Lane K:

- With a sling or bow owned, the right mouse button toggles aiming, so the
  heavy attack is gone from the mouse.
- No healing out of a fight; food is the only budget (problem 20).
- Foes keep hitting during a scene line (problem 25).
- Old Silt (rare, level 11) chased me from its corner at (178, 200) to the
  Steps tunnel at (172, 168), 32 m.
