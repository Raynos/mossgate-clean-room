# What is next

Written 2026-12-03, during the V2 remaster night. `README.md` is the brief,
`docs/REMASTER-PLAN.md` is the plan and its decisions, and this file is where
the work stands and what is owed.

## Where it stands

- The look is ink and wash, in the game by default: sleeping land is pencil
  on warm paper, woken land is painted, the living are always in colour.
- An outside blind playtest (the Codex buddy) has scored the game four
  times on the 56 rows of REVIEW-R1: 6.19, 6.75, 7.15, and on build 0ae5576
  **7.67 with the lowest row at 6**. All four reports are in
  `docs/CRITIC-R1.md`.
- The bar is 7.5 overall with no row under 6. The outside critic's fourth
  pass meets it. The lead's own blind score and the fresh run by hand are
  still owed before the round is handed over.
- The fourth pass by group: graphics 7.67, zone 7.92, MMO 7.67, animation
  7.50, UI 7.82, polish 7.43.
- Its one row at 6 was the minimap (U6): every marker's north and south
  was measured from the hero's east, a fault in the first build that only
  shows away from the Hollow. It is fixed with a test (89bbaf0), which also
  answers M2, M12 and P7.
- Everything is on `main` and pushed.

## Rows still at 7 after the fourth pass

| Row | Ask                                         | State           |
|-----|---------------------------------------------|-----------------|
| W10 | Cut back the stair bend's overhang          | Open, lane G    |
| M9  | Shorten the boom at the stair bend          | Open, lane G    |
| P3  | Cut away cave roof between lens and hero    | Open, lane G    |
| M7  | Larger next-striker mark with a backing     | Done, 2d4b48d   |
| M2  | Foe level on the minimap from both axes     | Done, 89bbaf0   |
| P7  | Minimap check with X and Z 100 m apart      | Done, 89bbaf0   |
| G2  | Vary hatch cluster spacing on the bog bank  | Done, adcac4c   |
| G3  | Thin the flame over the near shoulder       | Done, 2bac3cd   |
| A3  | Offset simultaneous hit numbers sideways    | Done, 2bac3cd   |
| A4  | Light the nearest robe's lower edge         | Done, 8335656   |
| A5  | A weight shift on the next waiting toad     | Done, 2bac3cd   |
| A8  | More haunch motion on the first fast turn   | Done, 2bac3cd   |
| P1  | Taper the cold chamber's tallest pillars    | Done, 99d6c82   |
| M10 | Ring warning on a real phone speaker        | Needs a phone   |
| P6  | Ten minutes of frame times on a real phone  | Needs a phone   |

None of the rows marked done has been re-scored: the critic has not
played since the fourth pass.

The stair bend: lane G's camera change is in (ca7322c), but the lead's
own check on a phone-sized view still lost the hero at (32.7, -3.1) and
had the lens in the hood at (35.8, -3.2). Lane G has the frames.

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
- **From the desktop play-through** (`docs/PLAYTHROUGH-R1.md`): the
  market passage into the Drowned Places has no sill, the Sinkhole's lip
  is roped, the Giant's crown has a parapet, the quarry pit has a ramp
  road out and the Ford pit a walked way out (f91b975, 882b9c9, 4ef8949,
  a6270ba).

Still open from that play-through, with their owners: glowmoths that
melee cannot reach, a Stone Warden that cannot be hit, the wake-up fire
after a death in the Drowned Places, scene lines opening under attack
(lane K); Sedge Tor's sides, Fennick's corner, the Updraft Hall climb,
the Ford Brazier on its lip (lane G); a way up out of the Glowworm Caves
and an arrow for the next landing inside the Giant (not started).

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

1. **The Long Stair's first covered bend** on a phone (above).
2. **The play-through's open problems** (above), then lane P's run on to
   the ending card.
3. **The item check.** The Codex buddy is checking every BORROW-R1 item
   by real input on both layouts and writing `docs/ROUND-1-CHECK.md`;
   the lead folds that into `docs/ROUND-1.md`.
4. **A fresh run on a phone-sized screen by touch**, also the buddy's:
   `docs/PLAYTHROUGH-PHONE-R1.md`.
5. **The lead's own blind score** on the 56 rows, in `docs/ROUND-1.md`,
   with `docs/media/` re-shot.
6. **A fifth blind pass** once 1 and 2 are in.
7. **Play it on a real iPhone** (P6, M10). Every phone look so far was a
   402x874 headless browser on the Mac.
8. **Round eight of the target loop.** Round seven's notes are in
   `astra/loop/r7/` in the lead's scratch; built from them so far: flat
   warning marks, crowd names, contact shadows, the bog's water, the
   hood's fold.

## Graphics still owed

- The other fifteen kinds of creature, to the standard of the thornhound,
  the mossling and the snuffer. Fur and bark texture on hides.
- Folk: an expression that changes with what is said (a smile at a
  hand-in), and more builds and hair.
- The map: mound contours and standing stones on the Barrow Downs, reed
  inlets on the bog's edge, a break in the quarry rim, crowns on the
  thicket's edge.
- Night: gold strokes under the flank lamps, a lit doorpost, gate post
  lights, an indigo road.
- The market: the cart lantern lighting the jug and the canopy's
  underside, contact shadows on the shelves, straw strokes on the stable
  roof.
- The meadow: umbels and flower spikes in the foreground, flags at mixed
  angles, a paler far tower.
- The yard: sun openings in the left shadow, bank stones tilted into the
  water, the middle cottage's door recessed dark.
- Folk are not cut away when they stand between lens and hero; props and
  flames are.
- A hard-edged dark shape on the bog water in an early-chapter view,
  likely the wake mask's edge.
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
