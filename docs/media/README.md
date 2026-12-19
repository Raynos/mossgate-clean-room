# Mossgate Hollow media library

Pictures and short videos of the game as it is, organised so an agent
arriving cold can see what the game is, how it looks and plays, and why
it is built that way, before reading any code.

## The game in one paragraph

Mossgate Hollow is a single-player game that plays like one zone of an
MMO: a soft, mossy hill country with a hub village, Mossgate Hollow, at
its heart and a second world under the hills. The hero is a young
lamplighter. The land sleeps under a cold mist; every brazier, beacon
and hearth the hero lights pushes the mist back and wakes the land, and
the story (The Last Ember, thirteen chapters) runs from the first flame
in the Hollow, out through Dewfall Meadow, the Oldoak Thicket, Sedgemere
Bog, Giant's Quarry, Beacon Ridge and the Barrow Downs, and down through
the Root Halls, the Lantern Market, the Glowworm Caves, the Drowned
Places and the Barrow Roads to the Cold Hearth at the bottom, where Old
Hush, the last snuffer, waits. Levels 1 to 20; five gate elites, six
roaming elites, three dungeon bosses (Grindle, the Foreman, the Sleeper
King), Old Hush and the Thorn Queen; seven weapons (staff, sling, axe,
longbow, greatsword, kettle, billhooks), melee in third person and
ranged in first person; thirteen courses; the Thornring wave arena;
happenings (Rain at the Shrine, Morning Breaks, the Walking Hill, the
Stampede, snuffer raids, Mistfall); a boar to ride and thistledown to
glide on; a 26-minute day. It is phone first (portrait and landscape
touch HUDs) with a desktop HUD, built in TypeScript with three.js and
Rapier, no server. The brief is `README.md` and the zone spec
`ZONE-DESCRIPTION.md`.

## How it is organised

Each folder has a README that shows its pictures inline. Every caption
says what is in the frame, where it is in the game (a place,
coordinates, or how to reach it) and why it is like that, pointing at
the doc or code that holds the reason. Where something is weak, the
caption says so and starts "Weak:".

| Section                         | What is in it                         |
|---------------------------------|---------------------------------------|
| [zone/](zone/README.md)         | Every part of the map, over and under |
| [golden/](golden/README.md)     | Fixed golden frames, HUD off          |
| [hud/](hud/README.md)           | The HUD in three layouts; every panel |
| [combat/](combat/README.md)     | Weapons, every enemy kind, elites     |
| [features/](features/README.md) | One showcase per system               |
| [cast/](cast/README.md)         | The lamplighter, full figure          |
| [clips/](clips/README.md)       | Gameplay videos, 10 s or less         |
| [trailer/](trailer/README.md)   | The 30 s trailer, with sound          |

In all: 153 stills (zone 50, golden 18, HUD 26, combat 34, features
23, cast 2), each shot in portrait, landscape and desktop but one
(457 takes), 17 clips with their posters, and one trailer in three files
(the master, a web copy and a silent loop), about 156 MB: stills 56 MB
(zone 18, golden 6, HUD 9, combat 13, features 9, cast 1), clips 26 MB
and the trailer 74 MB. The stills and clips are from one build,
`7d734bd`, and the trailer from `68d32952` (see "How it was shot").

## What is not here yet

- Cinder Maeve's kiln as a place: every lens on the kiln yard sat
  inside its props (a hay bale or a wall filled the frame), so zone/
  has her shop window in hud/ instead.
- The Great Oak on its own: its crown hides among the thicket's crowns
  from every lens tried; zone/ has the thicket from above.
- A Snuffer Raid: no still stages one, so features/ has no raid. (In
  V2 the raid on the Hollow's Gate and Pond braziers can come at any
  level until it is won once; a shot would have to start it and wait
  for the snuffers.)
- The Stampede and the spirits that drift beside a long glide: both
  need a long run of play to set up (a tamed boar and a herd; a long
  glide), and neither was staged.
- Rain reads thin at phone size: the streaks are fine and the sky
  only greys a little once the land is awake, so the rain stills are
  marked "Weak:".
- Stills staged in Dewfall Meadow: several weapon and enemy stills
  are on one open slope of the meadow at (60, 70), facing east up
  it, not where each enemy lives, because it is wide and open (a
  boulder stands 5 m up the slope and is in most of these frames);
  the captions say where each band lives in play.
- No death screen: falling in a fight returns the hero to a fire
  without a screen of its own, so there is nothing to show.
- Sound in the clips: clips are silent by spec. The trailer carries the
  game's own score and effects, rendered offline.

## Below the floor

None. Every section is at or above its floor.

## Single-view shots

- `cast/character-sheet-plate`: The landscape plate is printed in every Character menu layout.

## Hooks added

None. Everything is driven from the page through the game's own handle
(`window.__mg`) and flags that already existed: `?title=0` skips the
title screen, `?title=1` forces it, `?hud=desktop` forces the desktop
layout. What the game had no switch for is done page-side in
`tools/media/adapter.js`, and none of it changes play:

- The hour: the adapter holds the sky's time of day (`sky.tod`) each
  frame; weather turns the game's own rain happening on and holds it.
- God mode: the adapter can keep the hero's health at or above 85%
  each frame, but no still, clip or trailer turns it on. The shooter
  logs the hero's lowest health in every shot instead (it stayed at
  89% or above in every fight still).
- The save: `story()` writes a save state the game could reach (level,
  acorns, weapons, finished chapters and their flags, lit fires, found
  places) and restores the quest log through the log's own `restore`.
- The game's resolution governor reads frame time, so on the fixed
  clock it is kept still; the HUD's toast and loot timers
  (`setTimeout`) are moved onto the fixed clock; camera shake is off
  for stills.
- The walking hill: the game starts it on its round where the wall
  clock puts it, so it strode into whichever lens was shot at that
  hour (one take of the mill pond had its belly over the lens). Every
  take now starts it at one place on the east edge, and the two
  walking-hill items start it 185 m along its round, beside the slope
  they look over.
- The resting HUD: staging a save moves health, acorns, the quest and
  the zone all at once, and each would hold its bar or card up for
  seconds. The adapter sets those clocks long past and runs the fades
  to their end, so a still shows the HUD as it rests after a quiet
  while (a fight still brings the plate up). It also counts every
  first-time tip as already shown, clears the notice lane, and hides
  the desktop key strip and the "Click to return" hint (a driven
  browser always refuses the pointer lock, so that hint would
  otherwise stand in every desktop fight).

## How it was shot

The stills and clips are all shot from one production build, `7d734bd`,
on 2026-12-07, so every picture shows the same game. The trailer was
shot the same way from `68d32952` on 2026-12-18. It is the Cel
Adventure look (`docs/CEL-ADVENTURE-PLAN.md`): broad cel light with
sky-coloured shade, the paper-to-colour wake, the reshaped lamplighter
(cap, hair, face, mantle and boots), turf roofs with dormers and
hanging flowers, the masonry shrine and its foxgloves, the pond garden,
the leaf and sprout spirit of the shelter scene, the grouped oak crowns
and field flowers, the dark stone beacon towers, the giant's boots, the
paved cave floors, the mill's iron and stone, and the Long Stair's
landings. Every lens is the one the last library used, and the two
`cast/` studies of the lamplighter are new.

- **Stills** are shot three times, once per layout, each with that
  layout's own HUD: 402x874 portrait and 874x402 landscape (both
  rendered at device ratio 2 and scaled down), and 1440x900 desktop,
  JPEG quality 80. Each section README shows a shot's three takes in
  one row; click a take for its full size. A lens framed for a tall
  phone can lose its subject on a wide screen, so some shots carry a
  per-view lens (`lens` in `tools/media/shots.js`).
- **Clips** are frame-stepped: the page runs on a fixed 60 Hz clock
  (`tools/media/init.js`), the shooter freezes the game every two
  simulation frames, takes a screenshot and thaws it, and ffmpeg
  assembles the frames at 30 fps (libx264, CRF 28, `+faststart`, no
  audio). CSS animations are paused with the game between frames.
- **The trailer** is recorded the same way at 1920x1080 with the HUD
  off, cut on a 120 bpm grid, scored offline from the game's own audio
  engine (`tools/media/trailer/audio.ts`, from `src/audio`), and
  mastered over a layer of booms, risers and hits
  (`tools/media/trailer/design-30.json`).
- Every shot starts from a fresh save with `?media` and the phone
  quality tier, a seeded RNG, and the title skipped unless the shot is
  of the title. Most stage the scene directly (teleport, set the hour
  and weather, write a late save, spawn enemies, make the hero
  unhurtable, hold the camera). That is staging, not play: the frames
  show what a player would see at that moment, but the moment was set
  up by script.

## Re-shooting it

The scripts are in `tools/media/` (its `README.md` lists each file).

```sh
# 1. build a committed HEAD in a scratch copy, outside the repo
mkdir -p "$TMPDIR/media-build"
git archive HEAD | tar -x -C "$TMPDIR/media-build"
ln -s "$PWD/node_modules" "$TMPDIR/media-build/node_modules"
(cd "$TMPDIR/media-build" && npx vite build)
node tools/media/serve.mjs --dir "$TMPDIR/media-build/dist" \
  --out "$TMPDIR/media-frames" --port 5211 &

# 2. shoot (one agent-browser session, closed at the end)
node tools/media/shoot.mjs list            # every id
node tools/media/shoot.mjs zone/ hud/bag   # sections and/or ids
node tools/media/shoot.mjs --view d zone/  # one view of a section
node tools/media/shoot.mjs stills          # every still
node tools/media/shoot.mjs clips           # every clip

# 3. captions: edit shots.js / clips.js after looking, then
node tools/media/readme.mjs

# 4. the trailer, all of it: records its 17 shots and the card, then the
#    score, the cut, the sound design, the review, the web copy and loop
AUDIO_PORT=5232 node tools/media/shoot.mjs --url http://127.0.0.1:5211 \
  --workers 2 trailer
#    again from the same frames, after a change to the edit or the sound
node tools/media/trailer/make.mjs --from "$TMPDIR/media-frames"

# 5. check, then clean up
node tools/media/check.mjs
kill %1; rm -rf "$TMPDIR/media-build" "$TMPDIR/media-frames"
```

Shoot no more than about 40 ids in one run; the browser stalls on
longer runs.

The trailer's files change only when its review passes; its strips are
in `tmp/trailer-make/review`. Add `--out tmp/try` to step 4 to try it
away from this folder. The score is rendered by a Vite server that
`render.mjs` starts at the repo root on `AUDIO_PORT`.

Judge every picture before committing it: reject a black or loading
frame, a clipped hero, debug overlays, or a frame that does not show
what its caption says.

Sizes: this folder is in git, so keep stills at phone resolution (JPEG
q80), clips under about 3 MB each, and the whole folder, without `v2/`,
under 160 MB. The trailer runs at about 11 Mbps so leaves and mist never
block. `tools/media/floors.json` (`trailers.files`) caps the master at
45 MB, the web copy at 24 MB and the loop at 8 MB.
