# Mossgate V2: the plan and the resume state

The new graphics build follows the [Cel Adventure remaster plan](CEL-ADVENTURE-PLAN.md).

> Written by: Claude (Fable 5.2, lead of the V2 build)

Started 2026-12-03 on `5517ccf`. Jake's words: "the full V2", "all the
graphics and polish you can muster", "turn this slop tech demo into a
fully finished game". This file is the plan and where the build stands;
any session can resume from it. The look is declared in `docs/LOOK.md`.

Sources: `docs/REVIEW-R1.md` (5.76 of 10), `docs/BORROW-R1.md`,
`docs/REMASTER.md`, `docs/HOW-TO-GRAPHICS-BIBLE.md`, and the brasscap
and showcase rooms next door (read only, never edited).

## What Jake decided (2026-12-03)

| Question      | Answer                                             |
|---------------|----------------------------------------------------|
| Art style     | Ink and wash storybook. Spike all three, board it  |
| Platform      | Desktop and phone portrait, every change           |
| Mouse talk    | Smart click and a holster key, both                |
| Pains         | Camera, combat feel, getting around, HUD noise     |
| Hero          | Redesign in the new style                          |
| MMO life      | Lead's call: full (adventurers, chat, routines)    |
| The bar       | 7.5+ overall, no review row under 6                |
| Run           | Overnight, autonomous, until the bar is met        |
| Agents        | Fable is the lead only; at most 3 Opus subagents   |
| Who does what | Graphics: the lead. Engine and backend: Opus       |
| Check-ins     | Boards at milestones, never blocking; share as I go|
| Sacred        | Lead's call (see below)                            |
| Difficulty    | Fair and readable                                  |
| Git           | Small commits, each pushed to origin main          |
| Scoring       | Lead runs a blind self-review; Jake the official   |
| Morning       | Still building, boards and this file current       |

Lead's calls. **Kept:** the writing's voice and every name, the
lamplighter mechanic, the cave palettes, the generative score (untouched
until someone hears it), the 13 chapters' story. **Free to change:**
terrain and the Hollow's layout, where fires, elites and courses sit,
chapter objectives and xp, every model, the HUD, old saves (the save
version is bumped; a V1 save starts fresh).

## The finish line

1. A fresh save played from level 1 to the ending card with real
   input, Old Hush beaten by hand, on desktop and on phone portrait.
2. A blind self-review on REVIEW-R1's 56 rows: 7.5 or more overall, 7
   or more in each category, no row under 6.
3. `docs/media/` re-shot, `docs/ROUND-1.md` written (each BORROW-R1
   item done, partial or skipped, with commit and shot), `NEXT.md`
   listing what is owed (the iPhone reading, Jake's sign-off).

## Phases

Each phase ends with a board published to Jake as a private artifact.

1. **Hands.** The talk box frees the mouse and blocks attacks (a bug:
   `Talk.show()` reports open before the mode is set). Keys for every
   NPC action (1-9 rows, E/Space/Enter the main row, Esc farewell).
   The mouse returns to the camera when a window closes. Smart click,
   a holster key (X), hold Alt for a cursor. Right-click aims.
2. **Style spike.** Three looks on three cameras (Hollow yard, meadow,
   Lantern Market), desktop and phone: ink and wash, painted, paper.
   Board it. Ink and wash is built unless the spike says it cannot be.
3. **Fix first.** BORROW-R1's eleven, none fixed since the review.
4. **The look.** Bible §11 with the declared style: fill light, contact,
   lamp pools, one atmosphere, form in the mesh; then the ink line, the
   wash, the wake as paint, each country its own ground, tree and light.
5. **Characters.** The hero redesigned; one face for all folk; foes and
   under-hill kin given their own shapes; motion with weight.
6. **Camera and combat.** Hero in the lower third, speaker and foe in
   frame, off-screen warnings, hit weight, a skill asked by each kind,
   fair elites, Old Hush as BORROW-R1 borrow 5.
7. **Map, minimap and HUD.** An illustrated map with countries, bands
   and landmarks; a minimap with the goal on its rim; a HUD that rests;
   one notice lane; a loading screen that is a frame of the game.
8. **Life.** Named adventurers, chat with replies, folk on rounds,
   travellers on the roads, fingerposts, happenings signalled from afar.
9. **Getting around and the world between.** No snags on roads, a way
   out of every drop, a dressed group every 40 to 60 m, hinted secrets.
10. **Proof.** The fresh run, the self-review, the media, the hand-over.

## Lanes

Changed 2026-12-03, late: Jake withdrew the Fable subagents. Fable
runs in the lead only and does all graphics work (the look, camera,
characters, map art, world dressing, effects, HUD art). At most three
Opus subagents run at once, on engine and backend work (input, sim,
quests, combat rules, life simulation, traversal data, tests). A
running lane is never killed: it finishes its task, checkpoints and
wraps up. Lanes own files; no lane edits another's without the lead.

| Lane | Who   | Owns                                      | State    |
|------|-------|-------------------------------------------|----------|
| H    | Opus  | input, windows, talk box, shop keys       | done     |
| X    | Opus  | quests, trials, services, items           | done     |
| U    | Opus  | HUD rest, notices, loading screen         | done     |
| K    | Opus  | combat rules, tells, elites, Old Hush     | part 3   |
| L    | Opus  | adventurers, chat, folk rounds            | done     |
| G    | Opus  | snags, the Long Stair, ways out           | running  |
| P    | Opus  | plays the story by hand, fixes quests     | running  |
| A    | Codex | target paintings, gap notes, the critic   | running  |
| S    | Fable | the style spike                           | done     |
| C    | Fable | camera (handed over to the lead)          | done     |
| Lead | Fable | the look, camera, and all graphics after  | building |

Next Opus lanes, opened as the three close: combat rules (tells, a
skill per kind, fair elites, Old Hush), life (adventurers, chat
director, folk rounds), getting around (snags, stairs, ways out).

## Rules for every lane

- Read `README.md`, `ZONE-DESCRIPTION.md`, this file and `docs/LOOK.md`
  first. For any graphics work read the bible's ten laws, its §11 and
  the area's section whole, and write the read receipt in `LOOK.md`.
- Your own dev server and browser: `pnpm dev --port <your port>
  --strictPort`, and `LOOK_PORT=<port> LOOK_SESSION=<name>
  tools/look.sh ...`. Stop the server and close the browser when done.
- Judge every visual change on desktop 1440x900 and phone portrait
  402x874, with real input where input is the change.
- `npx tsc --noEmit` and `npx vitest run` before every commit. If they
  fail in a file that is not yours, wait a minute and retry; do not
  fix another lane's file. Report it if it stays broken.
- Shared checkout: `git add` only new files, `git commit -- <paths>`,
  never `git add -A`, `git commit -a`, stash, checkout or restore.
  Push every commit (`git push`; never pull with a rebase).
- Commit messages follow the log (`Area: what changed, in a sentence`)
  and end with `Assisted-by: Claude:<your model id>`.
- A shell hook blocks `sed -i`, `cat > file` and truncating redirects
  into the repo; use the edit tools.
- No em dashes or arrows in docs; markdown tables fit in 80 columns.

## Departures from the bible

- **No renderer spike (§11.4).** The room stays on `WebGLRenderer`
  (§1.8). It has 25 hand-written `ShaderMaterial`s and a declared toon
  look that lives in them; showcase sized its own port at 18 to 22
  sessions and stopped; no phone reading is possible tonight, so the
  old path could not be deleted anyway. The night goes to the style.
- **The scope is the whole game**, not one night's slice of graphics;
  §11.3's order is kept inside phase 4.

## The target loop

Added 2026-12-03, on Jake's word: "the best way to remaster anything is
to make target mockups ... of what the ultimate AAA PS5 version is and
to loop in that direction."

1. The lead shoots the real game at fixed cameras (`tools/look/shot.sh`).
2. The Codex buddy (lane A, image generation) paints each frame as the
   finished game would look: same camera, same layout. The paintings
   are kept in `docs/look/targets/`.
3. The lead builds the most visible difference, shoots again, and hands
   the new frames back. The buddy answers with five gaps per frame.
4. Repeat. The targets steer; ink and wash stays the direction.

Twelve targets exist: the yard awake, asleep and at night, the hero
with the HUD on desktop and phone, foes, the meadow, the Cold Hearth,
the map, and three free pieces (title picture, Old Hush, the waking).
Round two gap notes are worked through for grass, sky, the hero's back,
the map's opening view and the night pools. Round three brought two
character sheets (hero, thornhound) and gap notes that were built: the
paper sky, the flame, the slate floor under the hills, plaster apart
from boards, the pond's rim, the night's gold dashes, the mossling and
the snuffer. Round four was built: the road in three values, the hood
in three values, straw firelight at night, a trodden pocket in the
grass, the meadow shot from eye height, the living clear of the mist,
reeds in clumps, quarry benches and thicket canopies on the map.
Round five frames are with the buddy.

## The outside playtest

The buddy also played the game blind and scored the 56 rows: 6.19
overall, fourteen rows under 6, nineteen defects (`docs/CRITIC-R1.md`).
Sixteen defects are fixed: the boss camera, the Long Stair view, toads
afloat, Continue at the rest brazier, scenes that let go, course result
cards, the Millrace medal, the first reward, the phone tracker, map
names, the shop and tray on a phone, stray tips, and two per-frame
allocations. Open: the Ford's obvious way out, the course start facing,
the twice-announced title.

The second pass, on build 322d683, scored 6.75 with four rows under 6:
the Ford (W9, P4), faces (A7) and a bowl over the hero (P3). Since then
the Ford has a path out, courses start facing their run, a thumb on a
story card lets the scene go, props between lens and hero are cut away,
faces blink and differ, and dripstone is built in courses.

The third pass, on build 2f24fe8, scored 7.15 with every row at 6 or
above: graphics 7.17, zone 7.33, MMO 7.25, animation 6.75, UI 7.27,
polish 7.14. It gave each row under 8 one ask. All are built except P6
(a real phone); `NEXT.md` lists what each became.

The fourth pass, on build 0ae5576, scored 7.67 with the lowest row at
6: graphics 7.67, zone 7.92, MMO 7.67, animation 7.50, UI 7.82,
polish 7.43. That meets the bar from outside. Its row at 6 was the minimap,
whose markers were measured from the hero's east on both axes; fixed
with a test in 89bbaf0. Of its fifteen rows at 7, ten asks are built
since (bodies stand on stair treads, Old Hush lifts his head before he
is up, hit numbers fan, the bog's water and bank, the Cold Hearth's
stones), three hung on the Long Stair's first bend on a phone, which
passes the lead's own check since 68a30b7, and two need a real phone.
None is re-scored yet.

The item check (`docs/ROUND-1-CHECK.md`, the buddy, build f91b975):
all sixteen BORROW-R1 items by real input on both layouts, ten done and
six partial. Two of the six are built since and wait on a re-check:
borrow 3 (a desktop that rests, full-length toasts, 56de8de) and borrow
4 (a fingerpost with levels at every fork, waymarks, each country its
own road earth and air: 5301512, c62a636, bd4dfa8). Four are open with
lanes G and K: the desktop bearing to the gate bowl, road pitch and
drops, three camera measures, and when the snuffers go for the hearth.

The fresh run by hand reached the ending card on desktop
(`docs/PLAYTHROUGH-R1.md`, 59 problems, Old Hush beaten by hand), with
chapters 9 to 12 fought unkillable. The phone run is at chapter 3.
Still owed before the round is handed over: the four open partials,
the play-through's open problems, the phone run to the ending, the
lead's own blind score, and `docs/ROUND-1.md`. `NEXT.md` has the tables
and the list.

## State

| Phase | State        | Commit | Board |
|-------|--------------|--------|-------|
| 1     | done         | 71c970e | night board 1           |
| 2     | done         | 0ddd3a3 | "Mossgate V2: three     |
|       |              |         | looks" (artifact)       |
| 3     | done (X)     | d79f974 | night board 1           |
| 4     | started      | 26e8b9c | night board 1           |
| 6     | camera done; | 0dc9023 | night board 1           |
|       | combat (K)   |         |                         |
| 7     | HUD rest in; | aede1cd | night board 1           |
|       | map in       | 00f9d3b |                         |
| 8     | running (L)  |         |                         |
| 9     | running (G)  |         |                         |
| 5, 10 | not started  |         |                         |

Night board 1 ("Mossgate Hollow V2: night board 1", a private artifact)
holds the look, the map, the camera, hands, the HUD and the fix-first
proof in one page. Board 2 ("Mossgate V2: golden targets and where the
build stands") sets each target beside the game as it runs.

Phase 4 so far: ink is the default picture, asleep land is paper,
lamp pools are baked, the sky is a wash, bodies shade the grass, wood
has boards and grain, roofs and leaf are laid in dabs, the road, the
pond and the wildflowers are painted, and the dark under the hills is
a slate wash laid in slabs. Reeds stand at the pond, built stone is
coursed, and three creatures are rebuilt. Owed in it: the other
creatures, folk variety, each country's trees, the title picture built
from its target. `NEXT.md` has the full list.
