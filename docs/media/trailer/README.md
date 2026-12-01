# Trailers

Two cuts, 30 s and 15 s, each in landscape (1920x1080) and portrait
(1080x1920), H.264 at 30 fps with AAC sound at -16 LUFS. Every shot is
the game itself with the HUD off, recorded frame by frame on the fixed
clock; the edit is cut to a 120 bpm grid, and the sound is the game's
own generative score, stingers and effect recipes rendered offline
through its own mix (`tools/media/trailer/audio.ts`, from `src/audio`).
The last ten beats are the title card over a lens drifting in over the
Hollow. Staging is the same as the stills: a late save is written by
script, foes are spawned, the hero cannot die, lenses are held.

| File                                                     | Length |
|----------------------------------------------------------|--------|
| [mossgate-30s.mp4](mossgate-30s.mp4)                     | 30 s   |
| [mossgate-30s-portrait.mp4](mossgate-30s-portrait.mp4)   | 30 s   |
| [mossgate-15s.mp4](mossgate-15s.mp4)                     | 15 s   |
| [mossgate-15s-portrait.mp4](mossgate-15s-portrait.mp4)   | 15 s   |

## The 30 s cut

![Poster, 30 s](mossgate-30s-poster.jpg)

The Hollow from the air, a flame carried to the dark Gate Brazier and
the bowl catching, Dewfall Meadow awake, a glide off Beacon Ridge
through the drift's hoops, a staff fight with the Burning Arc, the
boar at a gallop, the Millrace barrel down the white water, the
Unfinished Giant in the quarry, the glowworm sky under the hills, the
Bellwether's charge, the Thornring's hedge, Old Hush at the Cold
Hearth, and the High Beacon as the morning breaks; then the card. The
score runs the explore theme, then combat from the Bellwether, then
the hub theme under the Morning Breaks stinger, with the game's own
brazier, thistle, staff, boar, barrel, giant, glowworm, ram, roll,
hedge and roar effects on the cuts.

- What: the zone in the order a player meets it, the Hollow and its
  fires first, then the hills, then the world under them, then the
  fights and the morning.
- Where: every shot is a scene in `tools/media/trailer/shots.js` with
  its place; the edit is `tools/media/trailer/cuts.json`.
- Why: a lamplighter wakes a sleeping land by lighting its fires,
  above the hills and under them (ZONE-DESCRIPTION.md).
- Weak: the meadow shot is hazy and flat, the staff fight is small in
  the frame, and in portrait the millrace shot passes under the mill
  bridge's shadow for a moment.

![Poster, 30 s portrait](mossgate-30s-portrait-poster.jpg)

## The 15 s cut

![Poster, 15 s](mossgate-15s-poster.jpg)

The Hollow from the air, the glide off the ridge, the staff fight, the
Bellwether's charge and the High Beacon as the morning breaks, then
the card.

![Poster, 15 s portrait](mossgate-15s-portrait-poster.jpg)

## Re-cutting

See "Re-shooting it" in `../README.md`, step 4. The shots are recorded
once per aspect; `cuts.json` takes frames from each by beat, so a
re-cut needs no new recording. Run `trailer/render.mjs` from the
scratch build copy with Vite's cache pointed outside `node_modules`
(it is a symlink to the repo's). `cut.mjs` keeps a JPEG copy of the
card beside its PNGs (`card-l-jpg`, `card-p-jpg`); delete those after
re-recording the card, or the old card is cut in.
