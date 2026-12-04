# What is next

Written 2026-12-03, during the V2 remaster night. `README.md` is the brief,
`docs/REMASTER-PLAN.md` is the plan and its decisions, and this file is where
the work stands and what is owed.

## Where it stands

- The look is ink and wash, in the game by default: sleeping land is pencil
  on warm paper, woken land is painted, the living are always in colour.
- An outside blind playtest (the Codex buddy) scored the game 6.19 out of 10
  on the 56 rows of REVIEW-R1, with fourteen rows under 6. Its second pass,
  on build 322d683, scored 6.75 with four rows under 6. Both reports are in
  `docs/CRITIC-R1.md`.
- The bar is 7.5 overall with no row under 6. It is not met yet.
- The four rows under 6 in the second pass were W9 and P4 (the Ford), A7
  (faces) and P3 (a bowl over the hero). All four have been worked on since
  that build. A third blind pass has been asked for and is not in yet.
- Everything is on `main` and pushed.

## Owed, in order

1. **The third blind pass.** The buddy re-tests D02, D06, D07 and D10 and
   re-scores the 56 rows on HEAD. It goes at the end of
   `docs/CRITIC-R1.md` under "Third pass", with the one thing that would
   raise each row under 8. Act on the lowest rows first.
2. **The weakest groups.** In the second pass polish scored 6.00 and
   animation 6.25; the other four groups were between 6.83 and 7.27.
   Reaching 7.5 needs most rows at 7 or 8, not only no row under 6.
3. **The lead's own blind score** on the 56 rows, written to
   `docs/ROUND-1.md`, after the second pass.
4. **A fresh run by real input**, level 1 to the ending, with Old Hush fought
   by hand. Lane P is playing the story through; its notes come first.
5. **Round five of the target loop.** Nine frames are with the buddy in its
   scratch folder; its gap notes steer the next graphics work.
6. **Play it on a real iPhone.** Every phone look so far was a 402x874
   headless browser on the Mac.

## Graphics still owed

- The other fifteen kinds of creature, to the standard of the thornhound,
  the mossling and the snuffer. Fur and bark texture on hides.
- Folk: each has their own face and blinks, and the mouth works in talk.
  Owed: an expression that changes with what is said (a smile at a hand-in),
  and more builds and hair.
- The title and loading pictures, built from the key-art target.
- The map: mound contours and standing stones on the Barrow Downs, reed
  inlets on the bog's edge, minor markers combined at the overview zoom.
- Foes: the thornhound's thigh blended into its barrel, daze stars set close
  over each head.
- The yard: roof moss joined into patches with straw at the eave, lily pads
  with a notch and a blossom, the middle cottage's door recessed dark.
- Folk are not cut away when they stand between lens and hero; props and
  flames are.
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
