# Round 1: what was done

The answer to `docs/BORROW-R1.md`. That file asked for eleven fixes and
five borrows, each checked in a real browser on desktop and phone
portrait from a fresh save, then a fresh run to the ending card.

This is a working copy: it is updated as the open items land. Where it
stands is in the table below; what is still owed is at the foot and in
`NEXT.md`.

## How each item was checked

Not by the people who built it. The Codex buddy, who wrote none of the
game's code, took every item in turn in Chromium at 1440 by 900 with
mouse and keys and at 402 by 874 with touch, each from a fresh save,
and wrote what it saw in `docs/ROUND-1-CHECK.md` with a frame for each
layout in `docs/media/v2/round1/`. The states below are its states, not
the lead's. Where an item was short it was built again and the buddy
looked again.

The phone was an emulated one. No part of this round has been played
on a real phone.

## The sixteen items

| No. | Item                           | State   | Commits            |
|-----|--------------------------------|---------|--------------------|
| F1  | Loading screen                 | done    | e5b10d6, 1c8dab6   |
| F2  | Waypoints you can walk         | partial | c4c169d, 5dc800a   |
| F3  | Ford Brazier, Millrace landing | done    | 2632081, 8a41b71   |
| F4  | Snags, stair pitch, ways out   | partial | e5e2eee, 1f1913b   |
| F5  | Nothing over the tracker       | done    | aede1cd            |
| F6  | Bounty board                   | done    | f8dd319            |
| F7  | Stable and root lift           | done    | a63796e            |
| F8  | Lamp Oil                       | done    | 66185b7            |
| F9  | Finale order, zone card        | done    | c6d86d7, 8e2fdff   |
| F10 | Right-click aim                | done    | 71c970e            |
| F11 | Wisps in staff reach           | done    | f738265            |
| B1  | Camera                         | partial | 4635439, 0dc9023   |
| B2  | Travellers, rounds, chat       | done    | 9bac998, e622dfb   |
| B3  | A HUD that rests               | done    | aede1cd, 56de8de   |
| B4  | Countries and roads            | done    | 5301512, bd4dfa8   |
| B5  | Old Hush                       | partial | db9f30a            |

Twelve done, four partial, none skipped. The states are the buddy's
from its last look. All four partials have been built on since by
lanes G and K (their own measures are under each item below) and wait
for the buddy to look again.

## Fix first

**F1. A loading screen.** Done. A painted pond, a line of lore or a
control tip, and a progress bar from the first paint; the first frame
is upright. The pictures were baked again in the paper look.
Commits e5b10d6, 1c8dab6.
Shots: [desktop](media/v2/round1/fix01-loading-d.jpg),
[phone](media/v2/round1/fix01-loading-p.jpg).

**F2. Waypoints point at the nearest open objective, walkably.**
Partial. The marker picks the nearest open objective and never one in
the wrong level band, and with no quest in hand it leads to the next
chapter. On the phone the buddy lit pond, shrine and gate on foot. On
desktop the straight bearing from the shrine to the gate bowl walked it
into Osier and stopped 16 m short. The marker points; it does not yet
route round folk.

Built since: Osier gathers her reeds east of the line from the shrine
to the gate, so that walk is clear (44e6a63), and on the Ford path the
arrow for the Millrace flag leads along the path and round the bend
(12c82c6). Not looked at again by the buddy yet.
Commits c4c169d, 5dc800a, 44e6a63, 12c82c6.
Shots: [desktop](media/v2/round1/fix02-gate-d.jpg),
[phone](media/v2/round1/fix02-gate-p.jpg).

**F3. Ford Brazier outside Old Gulper's leash; the Millrace lands
safe.** Done. Old Gulper was 81 m from the flame and never woke. Both
barrel runs ended in the ford at full health with nothing in pursuit.
Commits 2632081, 8a41b71.
Shots: [desktop](media/v2/round1/fix03-ford-brazier-d.jpg),
[phone](media/v2/round1/fix03-ford-brazier-p.jpg).

**F4. No snags on roads; Long Stair at most 35 degrees; every drop has
a way out.** Partial. The Long Stair's four flights averaged 26 to 30
degrees. The Ford pit and the quarry road were climbed out of on both
layouts. A snag audit runs as a test with a ceiling that only goes
down (261 snags before, 19 on roads now). What is short: the buddy
sampled six stretches of road and two drops, so the steepest local
pitch, the quarry pit's floor and the other drops are not certified by
an outside hand. The desktop play-through then found two low places
with no way out (problems 31 and 37).

Built since: an audit gives every road's steepest pitch at its centre
and both edges and fails any the hero cannot walk (3201135), a path
climbs Sedge Tor and the arrow leads up it (0c01447), and the warm
wind carries the hero up out of the Glowworm Caves (7400b32). The
phone run found the worst drop of all: a level 1 hero could walk down
the open Long Stair from the well-house and die. The door is barred
until that chapter is in hand (9377fd8, 19c3eab;
[frame](look/ink/stair-barred-d.jpg)). Not looked at again by the
buddy yet.
Commits e5e2eee, 1f1913b, a2a3bc8, a6270ba, 4ef8949, 3201135, 0c01447.
Shots: [desktop](media/v2/round1/fix04-long-stair-2-d.jpg),
[phone](media/v2/round1/fix04-long-stair-2-p.jpg).

**F5. Toasts, archery clock and Millrace result never overlap the
tracker.** Done. One notice lane; the clock and the result card have
their own places on each layout.
Commit aede1cd.
Shots: [desktop](media/v2/round1/fix05-archery-clock-d.jpg),
[phone](media/v2/round1/fix05-millrace-result-p.jpg).

**F6. The bounty board opens and pays once.** Done. Burrbeard's notice
paid 44 acorns; closed and opened again there was no second claim.
Commit f8dd319.
Shots: [desktop](media/v2/round1/fix06-bounty-board-d.jpg),
[phone](media/v2/round1/fix06-bounty-board-p.jpg).

**F7. The stable and the root lift work.** Done. Bryony lends Turnip,
who comes and carries the hero. The lift went from 236 m to 150 m and
back.
Commit a63796e.
Shots: [desktop](media/v2/round1/fix07-stable-d.jpg),
[phone](media/v2/round1/fix07-root-lift-p.jpg).

**F8. Lamp Oil relights the flame.** Done, underground, away from any
brazier.
Commit 66185b7.
Shots: [desktop](media/v2/round1/fix08-lamp-oil-d.jpg),
[phone](media/v2/round1/fix08-lamp-oil-p.jpg).

**F9. The finale banner waits for Old Hush's fall, then a
zone-complete card.** Done. The hearth was lit with Old Hush alive at
28,188 health; morning and Wren's last lines came only after he fell,
then the card. Since the check the card holds until its own press and
the night turns to morning as Wren begins.
Commits c6d86d7, 8e2fdff, 42114a5.
Shots: [desktop](media/v2/round1/fix09-zone-card-d.jpg),
[phone](media/v2/round1/fix09-zone-card-p.jpg).

**F10. Desktop right-click toggles aim.** Done. On a phone the Swap
button does the same.
Commit 71c970e.
Shots: [desktop](media/v2/round1/fix10-aim-d.jpg),
[phone](media/v2/round1/fix10-aim-p.jpg).

**F11. Wisps dip into staff reach after attacking.** Done. Three wisps
killed with the staff on each layout, no jump and no sling.
Commit f738265.
Shots: [desktop](media/v2/round1/fix11-wisp-dip-d.jpg),
[phone](media/v2/round1/fix11-wisp-dip-p.jpg).

## Five borrows

**B1. A camera that frames hero, foe and speaker.** Partial. A talk is
a close shot at about 2.9 m; a fight keeps both in frame; a boss is
brought into the picture as he rises; the view tips down a stair.
Three measures are short of the item's own numbers:

- The hero should be at most a fifth of a phone's height. At the pond
  they were 17%; standing by Wren, 28%.
- The edge mark should lead a blow from off screen by 0.6 s. On the
  phone it led by 0.55 s; on desktop two hits landed with no mark
  sampled.
- The lens should pull in at walls. The wall the buddy tried did not
  reliably shorten the boom.

Built since: the edge mark's fault was its timing, not its drawing.
Every blow from off the screen is now marked at least 0.65 s ahead
(bd7ab87, with a test). Lane K's own count by real input in packs of
three: no blow with under 0.6 s of warning in 9 on desktop and 14 on
the phone (before, 7 of 12 and 15 of 19). The first and third measures
are lane G's and still open.
Commits 4635439, 244a6aa, 0dc9023, a3730d1, 1975111, 68a30b7, bd7ab87.
Shots: [talk, desktop](media/v2/round1/borrow1-talk-d.jpg),
[talk, phone](media/v2/round1/borrow1-talk-p.jpg),
[fight, desktop](media/v2/round1/borrow1-foe-frame-d.jpg),
[fight, phone](media/v2/round1/borrow1-foe-frame-p.jpg).

**B2. Travellers, folk on rounds, word in the Hollow.** Done. Twelve
named travellers, six or seven seen in the first five minutes. A chat
icon with a badge; a quick reply answered in about 3 s; a line every
30 to 49 s. Fennick, Ashby, Bryony and Osier each walk a round of two
or three stops.
Commits 9bac998, e622dfb, 571ebf2.
Shots: [desktop](media/v2/round1/borrow2-yard-travellers-d.jpg),
[phone](media/v2/round1/borrow2-quick-reply-p.jpg).

**B3. A HUD that rests.** Done, on the third look. At rest a desktop
shows three things and a phone four. Health comes up in a fight and
goes 4.6 s after. A phone keeps its thumbs in fixed places, seven at
most. One toast at a time, each held 2.5 s. Each tip once.

The first look found thirteen buttons on a resting desktop and queued
toasts cutting each other short at 1.4 s; both were rebuilt (56de8de).
The second found health still showing at 133 of 140 ten seconds after
a fight; rebuilt (9b4932a). One deliberate exception: under 35% of
full health the number stays up out of a fight.
Commits aede1cd, c078121, 56de8de, 9b4932a, c2f892b.
Shots: [rest, desktop](media/v2/round1/borrow3-recheck-rest-d.jpg),
[rest, phone](media/v2/round1/borrow3-recheck-rest-p.jpg),
[fight, desktop](media/v2/round1/borrow3-recheck-fight-d.jpg),
[after a scratch](media/v2/round1/borrow3-health-light-d.jpg).

**B4. Every country its own ground, and roads that lead.** Done, on
the second look. The first look found the ridge sharing the meadow's
grass, light and trees, no levels at the forks and long bare road.
Built since:

- A fingerpost at every fork, twelve in all, whose arms are read out
  as you stand by it with the country each leads to and its levels
  (5301512). The buddy read all 38 arms on both layouts.
- Seventeen waymarks, so the longest stretch of road with nothing
  beside it measured 51.2 m (c62a636).
- Each country its own road earth and its own air (bd4dfa8).
- Level bands on the map (9452ac7).

Shots: [post, desktop](media/v2/round1/borrow4-recheck-post-yard-d.jpg),
[post, phone](media/v2/round1/borrow4-recheck-post-yard-p.jpg),
[ridge](media/v2/round1/borrow4-recheck-ridge-d.jpg),
[thicket](media/v2/round1/borrow4-recheck-thicket-d.jpg),
[map](media/v2/round1/borrow4-recheck-map-d.jpg).

**B5. Old Hush, a fight you choose.** Partial. The Last Rest Brazier
stands before the ring. His lunge winds up for 1.41 to 1.45 s and
shows a lane with safe ground either side. Lighting the hearth opens
him for 3.00 s. What is short: the snuffers first go for the hearth
31 s after it is lit, 28 s after the opening has closed, so "then
snuffers go for the hearth" does not follow the opening as the item
asks.

Built since: the keepers set out as the 3 s window shuts and the first
reaches the hearth 0.55 to 0.93 s after it, on both layouts (9f3dda2;
before, 30.9 to 36.2 s). While the hearth burns Old Hush keeps to its
light: at most 27.4 m from it, inside its 28 m edge (b2e4f01; before he
was out of the ring up to a quarter of the time). These are lane K's
measures; the buddy has not looked again. Lane K's driver, which never
eats, wins 3 or 4 of 8.
Commits db9f30a, 1e4357d, 2bac3cd, ca5d1a3, 9f3dda2, b2e4f01.
Shots: [desktop](media/v2/round1/borrow5-open-hearth-d.jpg),
[phone](media/v2/round1/borrow5-open-hearth-p.jpg).

## The fresh run to the ending card

**Desktop: done, with a caveat.** A second tester (an agent that had
built none of the story) played a fresh save from level 1 to the
ending card at level 20 with real keys and mouse, and wrote down 59
problems as it went: `docs/PLAYTHROUGH-R1.md`. Old Hush was beaten by
hand on the second try in 2.9 minutes
([frame](media/v2/story/old-hush-beaten-by-hand.jpg)).

The caveat: chapters 9 to 12 were fought with the hero made
unkillable, after four deaths in the Great Barrow with no food left.
The run proves the route and the last fight. It does not prove those
four chapters can be won as they are tuned.

**Phone: done, with two caveats.** The buddy played a fresh save by
touch at 402 by 874 through all 13 chapters to the ending card:
`docs/PLAYTHROUGH-PHONE-R1.md`. The card showed 4 h 36 min, level 20
and 34 of 56 fires; the log has 20 deaths. Old Hush fell on the first
try in 211 game seconds and 176 axe hits. The caveats: in chapter 6
the browser lost its save, and the run went on from a save rebuilt at
the last written checkpoint (what was restored is listed in that
file); and in chapter 11 eight quarry foes were moved by hand, below.
Chapter 6 alone cost nine deaths, and Grindle fell on the
third try with an axe upgraded once. Glowworm Sky and the Giant cost
none; the Great Barrow took 39 minutes and five deaths, and the
Foreman and the Sleeper King both fell by touch, which answers the
desktop run's caveat for chapter 9. Morning Breaks took 24 minutes
with no deaths, Mistfall 59 with one (eight of its sixteen quarry foes
stood in mid-air and had to be set down on the crown to be fought),
the Long Stair 6 with none. In chapter
3 it found a freeze (a quest step index ran past its end and stopped
the frame loop), fixed in 5763475. In chapter 2 it walked down the
open Long Stair at level 1 and died; the door is barred now. In
chapter 5 the yard wall stood between it and Marigold; there is a
stile now (a811c60).

## Scores

The outside critic (the same Codex buddy, playing blind before it did
the item check) scored the 56 rows of `docs/REVIEW-R1.md` five times.
The reports are in `docs/CRITIC-R1.md`.

| Pass | Build   | Overall | Rows under 6 |
|------|---------|---------|--------------|
| 1    | 20723bd | 6.19    | 14           |
| 2    | 322d683 | 6.75    | 4            |
| 3    | 2f24fe8 | 7.15    | none         |
| 4    | 0ae5576 | 7.67    | none         |
| 5    | e3844f1 | 7.78    | none         |

The review this round answers scored the first build 5.76. The bar
set for this build was 7.5 overall, 7 in every group and no row under
6. The fourth pass met it and the fifth, from new saves on both
layouts, holds it with no row under 7:

| Group                | Fourth | Fifth |
|----------------------|--------|-------|
| Graphics             | 7.67   | 7.67  |
| Zone and content     | 7.92   | 7.83  |
| MMO systems and play | 7.67   | 7.75  |
| Animation and detail | 7.50   | 8.00  |
| UI and HUD           | 7.82   | 8.00  |
| Polish               | 7.43   | 7.43  |

Its ten first changes (F01 to F10) and who has each are in `NEXT.md`.
After the fifth pass the critic looked again at seven picture changes
made since its build and judged each better than before (the sixth
look, at the foot of `docs/CRITIC-R1.md`); that look gave no score.

### The lead's own count

Scored by the lead on build f91cd65, from the stills shot again from
V2, the two play-throughs, the item check and the frames looked at
through the night, and revised on build b77efb3 for two rows that were
built on since (A7, M9), on build a408116 for one that was walked
(P4), and on build 0938fc9 for one that was won by another hand (M7).
It is lower than the critic's: **7.21 overall, and polish at 6.86 is
under the bar of 7.** The lead knows
what is still open and gave no row an 8 it could not point at.

| Group     | Rows                          | Mean |
|-----------|-------------------------------|------|
| Graphics  | G1 8, G2 7, G3 7, G4 7, G5 8, G6 7 | 7.33 |
| Zone      | W1 7, W2 8, W3 7, W4 7, W5 7, W6 7 |      |
|           | W7 8, W8 7, W9 7, W10 6, W11 7, W12 8 | 7.17 |
| MMO       | M1 7, M2 7, M3 8, M4 7, M5 7, M6 7 |      |
|           | M7 7, M8 8, M9 7, M10 8, M11 7, M12 7 | 7.25 |
| Animation | A1 8, A2 7, A3 7, A4 8, A5 7, A6 7 |      |
|           | A7 7, A8 7                    | 7.25 |
| UI        | U1 8, U2 7, U3 8, U4 7, U5 8, U6 7 |      |
|           | U7 8, U8 7, U9 7, U10 7, U11 7 | 7.36 |
| Polish    | P1 7, P2 7, P3 7, P4 7, P5 7, P6 6 |      |
|           | P7 7                          | 6.86 |

The two rows at 6, and what would lift each:

| Row | Why it is a 6                              | What lifts it        |
|-----|--------------------------------------------|----------------------|
| W10 | A phone run still finds walls and pits     | Buddy's re-check     |
| P6  | Never timed on a real phone                | A real phone         |

Four rows left 6 on the way: chapters 9 to 12 were won by touch on
the phone run with no help to the hero, and an eating test player now
beats Grindle 5 of 8, the Foreman 7 of 8, the Sleeper King 6 of 8 and
Old Hush 7 of 8 (M7: 0938fc9, lane K; the eight quarry foes moved by
hand in chapter 11 keep it from an 8); folk smile at a hand-in now (A7:
f8c2e6a, [plain and glad](look/ink/folk-plain-and-glad-d.jpg)); the
lens comes in to the hood against a wall with no frame inside the
stone, the hero 13 to 17% of a phone's height at rest (M9: 5850fcd,
lane G); and the ridge trail was walked by thumb both ways with no
slip on foot and one of 0.9 m on the boar, after its arrow was made to
follow the trail (P4: a408116, lane G).

The rows at 8 are the ones with something to point at: the look
itself (G1), each country's own ground and air (G5), fourteen
countries over and under the hills (W2), six kinds of ride and race
(W7, M8), lighting a fire wakes the land into paint (W12), a safe hub
(M3), the hero and the repainted creatures (A1, A4), the title, a HUD
that rests and a map with an index (U1, U3, U5, U7).

The two counts differ by half a point because the critic gave 8 to
many rows the lead holds at 7 until someone other than their builder
has looked at them again.

### Frame rate, as far as it can be measured here

No real phone. On this Mac, in a headless browser at 402 by 874, the
game's own camera turned through a full circle for nine seconds at
each of eleven places (build 12c82c6):

| Place       | Mean ms | Frames over 33 ms | Triangles | Draws |
|-------------|---------|-------------------|-----------|-------|
| Yard        | 16.8    | 1 of 537          | 2.61 M    | 469   |
| Meadow      | 16.7    | 0 of 540          | 2.18 M    | 430   |
| Thicket     | 16.7    | 1 of 538          | 2.67 M    | 454   |
| Bog         | 16.7    | 0 of 540          | 2.01 M    | 391   |
| Quarry rim  | 16.8    | 1 of 535          | 1.71 M    | 266   |
| Ridge leap  | 16.8    | 1 of 536          | 1.53 M    | 226   |
| Downs       | 16.8    | 1 of 537          | 2.11 M    | 377   |
| Market      | 17.0    | 2 of 530          | 0.51 M    | 214   |
| Glowworms   | 16.8    | 1 of 537          | 0.39 M    | 121   |
| Sunken Mill | 16.9    | 1 of 533          | 0.16 M    | 78    |
| Cold Hearth | 16.7    | 0 of 540          | 0.31 M    | 133   |

It holds the display's 60 a second everywhere here, which says little
about a phone. What the count does say: the open hills cost two
million triangles a frame, half of them grass, and the quality tiers
barely change that (2.4 M at medium in the yard). So the frame-time
governor has a second step now: when lowering resolution is not
enough it thins the grass evenly to half and then lowers resolution
again, and it comes back up the same way (f91cd65;
[full and half grass](look/ink/grass-full-and-half-p.jpg)). Whether a
phone needs that step is not known.

## Beyond the list

The round's brief from Jake was wider than the borrow list: a look of
its own, and a finished game rather than a demo. What that became:

- **Ink and wash.** Sleeping land is pencil on warm paper; woken land
  is painted; the living are always in colour. In the game by default.
- **Target pictures.** The buddy painted the finished game over our
  own frames, wrote the gaps, and the build looped toward them for
  seven rounds. The board "Mossgate V2: golden targets and where the
  build stands" sets each target beside the game.
- **The map** is an ink drawing that takes watercolour where the land
  has woken (00f9d3b, 07496af), and the minimap places things truly
  (89bbaf0).
- **Hands.** Talk frees the mouse, a click in a talk never swings, and
  every action a speaker offers has a key. One Esc does one thing: with
  the mouse held by the game it frees the mouse and opens the menu, and
  in the menu it closes it and hands the mouse back (71c970e). The
  rule is in `src/ui/windows.ts`; a headless browser cannot hold the
  mouse, so this one wants Jake's own hand to confirm.
- **Found while shooting the stills again.** The Sunken Mill's great
  wheel had not been drawn at all: it was culled for good by a sphere
  measured before it had a place (f00e398;
  [the wheel](look/ink/mill-wheel-drawn-d.jpg)). The pen line was
  drawn through water, so a wader was a glass figure; water veils it
  now (3fc3ce4). Six kinds of creature were near white in daylight and
  were repainted (82e75b4, f09ac09).
- **Found on an orbit pass off the roads.** Round timber seen close was
  covered in fine moire rings, because its boards were laid from a
  turning normal; trunks, posts and rails are barked in wandering
  strips now (7cab9b2;
  [before and after](look/ink/bark-moire-before-after-d.jpg)). A cliff
  you stand against has cracks and pooled pigment
  ([the quarry face](look/ink/quarry-face-cracks-d.jpg)), the ribbon
  hoops lay no dark ring on the tarn (b936c5b), and a shadow's edge on
  a steep bank is a soft wash where it was a flight of steps (b77efb3;
  [before and after](look/ink/grazing-shadow-before-after-d.jpg)).
  Standing in a flame no longer ghosts it across the lens (2c18010;
  [before and after](look/ink/lens-in-flame-before-after-d.jpg)). The
  quarry pit's floor is pale stone dust where it was meadow green
  (8cf78f2; [before and after](look/ink/pit-floor-before-after-d.jpg)).
  Duckweed is rafts of small leaves (b9c39e6;
  [before and after](look/ink/duckweed-before-after-d.jpg)) and the
  bog's shallows carry no hard foam sheet (9c67f73;
  [before and after](look/ink/bog-shallows-before-after-d.jpg)). Rain
  at the Moss Shrine is thick enough to see on a phone, under a slate
  sky (5f7426c, bda8b9b; [the shower](look/ink/rain-shower-p.jpg)). A
  clump of leaves near the line from the lens to the hero is not drawn
  and every other clump is drawn whole, so a crown beside the lens is
  never a stippled veil (5512768, aca929e;
  [before and after](look/ink/canopy-veil-before-after-d.jpg)).
- **Stone reads as stone from above.** A steep camera, the one a phone
  player holds, showed flat stone painted as green tiles. The three
  beacon towers are laid in courses with a porch at the door (0b35039;
  [before and after](look/ink/beacon-tower-before-after-d.jpg)), the
  Thornring's setts are grey stone with the warm ones firelit (058c4ee;
  [before and after](look/ink/thornring-setts-before-after-d.jpg)), and
  moss gathers in patches on any level top (8e4a15f;
  [before and after](look/ink/moss-patches-before-after-d.jpg)). A mud
  bank in the bog is a pooled wash with weed stains, a wet margin and
  tide lines (df2a7ba;
  [before and after](look/ink/bog-mud-banks-before-after-d.jpg)). The
  Great Barrow's door stones are each one great stone (5b98325;
  [before and after](look/ink/barrow-megaliths-before-after-p.jpg)),
  and the mill race's white water is foam, not planks (8bc96aa;
  [before and after](look/ink/race-foam-before-after-d.jpg)).
- **Hides.** Close to, fur has pen ticks, stone has cracks, a toad has
  dapples, laid out in the beast's rest pose so the marks stay on the
  body (c66b701; [three lineups](look/ink/creature-hides-d.jpg)).
- **The map's old places.** The Thornring, the Nine Wicks, the Great
  Barrow, the Tumbledown and the Great Oak are drawn as themselves
  (a02271e; [the downs](look/ink/map-downs-landmarks-d.jpg)).
- **Water sits in the ground.** The yard pond and the tarn had a dark
  ring of bare mud three paces wide; grass comes down to the water now,
  the yard's reeds stand in the shallows and the Drift's splash garland
  floats slim on open water (18baa57, e6654d4;
  [the pond before and after](look/ink/yard-pond-before-after-d.jpg)).
  At the ford the mill stream hung over its east bank as a flat slab;
  the land is banked there now and the stream turns into the bog below
  the pool (fa044f5, lane R;
  [before and after](look/ink/ford-bank-before-after-d.jpg)). The
  hillside before the Great Barrow's door is grass, where a patch of
  cave floor lay on it (69db2cb, lane R;
  [before and after](look/ink/barrow-apron-before-after-d.jpg)).
- **The quarry pit has a way out you can read.** An arrow leads along
  the floor and up the ramp (0fe0498, lane G), and two fingerposts with
  the meadow's green on their tails stand at the bucket's foot and the
  ramp's foot (34f0f16; [the posts](look/ink/pit-posts-d.jpg)). The
  floor is drawn as cut stone
  ([asleep and awake](look/ink/pit-floor-saw-lines-d.jpg), bad8e02) and
  the Giant's two lower stone flights are solid, where a hero walked
  through them (28dfafd, lane G). The arrow goes round the tower's
  north end past four posts, and six starts on the floor reach Flint
  in 25 to 38 seconds (9a38de8, 9ce1476). Under the hills the arrow
  leads straight on out of a tunnel mouth before it turns, which ends
  the hold at the Glowworm passage's lip (cd3dd35).
- **A review of the night's logic** (lane R) found five real faults
  and fixed each with a test: the ending card could leave the game
  paused or the hero frozen (3c9327f), the HUD could stay hidden after
  a talk (34117f5), a world happening took the tracker from a waiting
  chapter (e342cb6), a hero pinned in the Morning Breaks shot could be
  killed (547269e), and quest gifts past a full pack were dropped on
  reload (1fd0a7c). A save from before the night loads and plays on
  (bb7cee5).
- **Late in the night.** The mill stream's fall into the bog has
  boulders, curls of white water and foam at its foot (e3844f1;
  [before and after](look/ink/bog-fall-before-after-d.jpg)). Giant
  toadstools have a swollen foot, a ring and gills (efc8cb4;
  [before and after](look/ink/toadstools-before-after-d.jpg)). The
  Great Barrow's cutting is lined with stepped uprights and roofed at
  its head (c2ebb16;
  [before and after](look/ink/barrow-cutting-before-after-d.jpg)),
  and the land is cut only where it sinks, so no cave floor shows on
  the hill beside it (0db0404, lane R;
  [before and after](look/ink/barrow-lips-before-after-d.jpg)). Cloth
  has a wash and brush streaks (3f12ef9;
  [before and after](look/ink/cloth-wash-before-after-d.jpg)), far
  crowns are lumpy masses, not hexagons (44b014e;
  [before and after](look/ink/far-crowns-before-after-d.jpg)), and
  the Barrow Downs' name is off the Great Barrow (0948de8;
  [map](look/ink/map-downs-name-d.jpg)). The quarry foes that stood
  out of reach on the phone run stand on the crown (db1dfed, lane K).
  The arrow gets through the Hollow's yard wall and down the pit by
  its ramp (b9f15c4, lane G).
- **The windows.** The character sheet has a plate of the hero
  (d0b0f39; [desktop](look/ink/char-plate-d.jpg),
  [phone](look/ink/char-plate-p.jpg)), the minimap's far quest marks
  are ticks on its rim (3bc964e), and a name is not drawn through a
  wall (eff1722).

## Owed

The night stopped at 07:50 on 2026-12-04, near the weekly usage limit.
`NEXT.md` has the state of each open row and how to pick it up.

1. The fifth pass's ten first changes: F01, F03, F06 and F07 are done
   (F01 in 202703a, walked only with a stand-in arrow), F02 was not
   reproduced, and F04, F05,
   F08, F09 and F10 are not started.
2. The critic's retest of F01 to F04 on both layouts.
3. `docs/media/`: golden, zone, hud and features are whole from
   e4d43a7. Fights, clips and trailers are from 0db0404 with no
   shielding, one look behind. Nothing shot shows the last three
   picture changes (wake edge, ring of light, reed beds).
4. A real phone: frame times over ten minutes and the ring warning on
   its speaker. A real mouse for the Esc rule.
