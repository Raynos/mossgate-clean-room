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

Twelve done, four partial, none skipped.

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
route round folk. Lane G has it.
Commits c4c169d, 5dc800a.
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
with no way out (problems 31 and 37). Lanes G and Q have them.
Commits e5e2eee, 1f1913b, a2a3bc8, a6270ba, 4ef8949.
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

Lane G has the first and third, lane K the second.
Commits 4635439, 244a6aa, 0dc9023, a3730d1, 1975111, 68a30b7.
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
asks. Lane K has it.
Commits db9f30a, 1e4357d, 2bac3cd, ca5d1a3.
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

**Phone: not finished.** The buddy is playing a fresh save by touch at
402 by 874: `docs/PLAYTHROUGH-PHONE-R1.md`. It has finished chapters 1
to 3 of 13. In chapter 3 it found a freeze (a quest step index ran
past its end and stopped the frame loop), fixed in 5763475.

## Scores

The outside critic (the same Codex buddy, playing blind before it did
the item check) scored the 56 rows of `docs/REVIEW-R1.md` four times.
The reports are in `docs/CRITIC-R1.md`.

| Pass | Build   | Overall | Rows under 6 |
|------|---------|---------|--------------|
| 1    | 20723bd | 6.19    | 14           |
| 2    | 322d683 | 6.75    | 4            |
| 3    | 2f24fe8 | 7.15    | none         |
| 4    | 0ae5576 | 7.67    | none         |

The review this round answers scored the first build 5.76. The bar
set for this build was 7.5 overall, 7 in every category and no row
under 6; the fourth pass meets it:
graphics 7.67, zone 7.92, MMO 7.67, animation 7.50, UI 7.82, polish
7.43.

Nothing built after 0ae5576 has been scored. The lead's own score on
the 56 rows is not written yet.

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
  every action a speaker offers has a key (71c970e).

## Owed

1. The four partials: F2, F4, B1, B5.
2. The phone run on to the ending card.
3. The lead's own score on the 56 rows.
4. `docs/media/` shot again from V2. The library there is still the
   first build's; only `docs/media/v2/` is new.
5. A fifth pass by the outside critic.
6. A real phone: frame times over ten minutes and the ring warning on
   its speaker.
