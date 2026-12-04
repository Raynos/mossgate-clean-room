# What is next

Written 2026-12-03, during the V2 remaster night. `README.md` is the brief,
`docs/REMASTER-PLAN.md` is the plan and its decisions, and this file is where
the work stands and what is owed.

## Where it stands

- The look is ink and wash, in the game by default: sleeping land is pencil
  on warm paper, woken land is painted, the living are always in colour.
- An outside blind playtest (the Codex buddy) scored the game 6.19 out of 10
  on the 56 rows of REVIEW-R1, with fourteen rows under 6. Its report and
  nineteen defects are in `docs/CRITIC-R1.md`.
- The bar is 7.5 overall with no row under 6. It is not met yet.
- Sixteen of the nineteen defects are fixed and pushed. A second blind pass
  has been asked for and is not in yet.
- Everything is on `main` and pushed.

## Owed, in order

1. **The second blind pass.** The buddy re-tests every defect and re-scores
   the 56 rows on HEAD. It goes at the end of `docs/CRITIC-R1.md` under
   "Second pass". Act on every row still under 6.
2. **The three open defects.** D02: the straight line out of the Ford toward
   the mill is still a steep bank (lane G). D10: the boar and the barrel
   should face the course when a run starts (lane K). D19: one title is
   announced twice (lane K).
3. **The lead's own blind score** on the 56 rows, written to
   `docs/ROUND-1.md`, after the second pass.
4. **A fresh run by real input**, level 1 to the ending, with Old Hush fought
   by hand. Lane P is playing the story through; its notes come first.
5. **Round four of the target loop.** Nine frames are with the buddy in its
   scratch folder; its gap notes steer the next graphics work.
6. **Play it on a real iPhone.** Every phone look so far was a 402x874
   headless browser on the Mac.

## Graphics still owed

- The other fifteen kinds of creature, to the standard of the thornhound,
  the mossling and the snuffer. Fur and bark texture on hides.
- Folk and adventurers: more variety in hair, face and build. Faces hold one
  expression in talk, and the hero's hood is rigid.
- The pedlar's cart: a sagging canopy, three different wares, a real wheel.
- The title and loading pictures, built from the key-art target.
- The meadow proof camera: lower, on the trail, with the next stretch and a
  pennant in frame. Flower patches that read from far off.
- The map: quarry benches, one ridge crest with hatching, canopy clusters in
  the Thicket, clustered markers round the hero at the overview zoom.
- A prop that stands between lens and hero (the Stile brazier's bowl) should
  fade, not hide the hero.
- A low-tier and phone performance check of the heavier trees, flowers and
  shaders. Then delete `?look=old`.

## Known rough edges, carried from the first build

- **Level gates.** A hero who kills only what quests ask for arrives one
  level short at five chapter gates (3, 6, 8, 12, 20).
- **Great Barrow cutting.** Nothing marks its sides as unclimbable.
- **Quarry.** Jumping off the spur is the quickest way to the pit floor.
- **Hill speed** was raised late; timed courses were re-balanced only for
  the Millrace.

## How to check work

- One staged frame: `tools/look/shot.sh <camera> <d|p|l> <out.jpg>`, against
  a view made by `tools/look/view.sh`. Cameras are in `tools/look/stage.js`.
- One free look: `tools/look.sh <out.png> [js] [wait-ms] [w] [h] [query]`
  against `pnpm dev --port 5183`. `window.__mg` is the game.
- Whole route: `tools/play.sh --walk [--from <quest id>] [--no-build]`.
- `npx tsc --noEmit` and `npx vitest run` before every commit.
- Every change is looked at on desktop 1440x900 and phone portrait 402x874.
