# Trailers

A polished 30 s trailer (landscape only, below), and three earlier ones,
each in landscape (1920x1080) and portrait
(1080x1920), H.264 at 30 fps with AAC sound at -16 LUFS:

- **Mossgate Hollow** (45 s): the main trailer.
- **The world** (30 s): above the hills, then under them.
- **The action** (30 s): Mistfall, the weapons, the elites and the
  bosses.

Every shot is the game itself with the HUD off, recorded frame by frame
on the fixed clock from a production build of `7d9ed0c7`. Each edit is
cut to a 120 bpm grid. The sound is the game's own generative score,
stingers and effect recipes, rendered offline through its own mix
(`tools/media/trailer/audio.ts`, from `src/audio`). The lines over the
footage are drawn in the game's title type (`trailer/titles.mjs`), and
the card at the end is the game's own logo over a lens drifting in
over the Hollow. Staging is the same as the stills: a save is written
by script, foes are spawned, the hero cannot die, lenses are held.

| File                                                               | Length |
|--------------------------------------------------------------------|--------|
| [mossgate-trailer-30s.mp4](mossgate-trailer-30s.mp4)               | 30 s   |
| [mossgate-main-45s.mp4](mossgate-main-45s.mp4)                     | 45 s   |
| [mossgate-main-45s-portrait.mp4](mossgate-main-45s-portrait.mp4)   | 45 s   |
| [mossgate-world-30s.mp4](mossgate-world-30s.mp4)                   | 30 s   |
| [mossgate-world-30s-portrait.mp4](mossgate-world-30s-portrait.mp4) | 30 s   |
| [mossgate-action-30s.mp4](mossgate-action-30s.mp4)                 | 30 s   |
| [mossgate-action-30s-portrait.mp4](mossgate-action-30s-portrait.mp4) | 30 s |

## The polished trailer, 30 s

![Poster, polished trailer](mossgate-trailer-30s-poster.jpg)

The one to show first. Made 2026-12-18 from a build of `354d83a7`, about
11 Mbps and -14 LUFS, with no lines over the footage: the Hollow from
the air, the beacon, the market under the hills and the Walking Hill;
then the boar, thistledown, the first brazier, the barrel, rain, night,
the Nine Wicks, the greatsword and the glowworm sky; then the stampede,
the Thorn Queen, Old Hush and the morning. Its storyboard and its check
against the bar are in [TRAILER-30.md](TRAILER-30.md).

## The main trailer, 45 s

![Poster, main](mossgate-main-45s-poster.jpg)

Made from the zone's one idea: a lamplighter wakes a sleeping land by
lighting its fires (ZONE-DESCRIPTION.md). It opens on the Hollow and
Dewfall Meadow on a new save, washed out under the mist ("The hills
are asleep."). Then the first flame: the hero touches it to the
Pondside Brazier and the colour rolls out from the fire over the Hollow
while the lens rises to watch it spread ("Every flame you light… wakes
them up."). Next comes the land awake, fast: the glide through the
drift's hoops, the boar at a gallop, the Millrace barrel, the Walking
Hill. Then the way down: the Great Oak's roots part and the hero falls
into the root halls. The glowworm sky follows, then the Lantern Market
and the wheel in the dark. The fights ("Fight for the flame."): the
Burning Arc, the greatsword's heavy on two rams, the Bellwether's
charge dodged, the Moonmother, the Thornring's hedge, Old Hush. Last,
Morning Breaks over a land still asleep: the High Beacon is lit and one
great light walks out from it over the whole zone, field by field
("Bring back the morning."). Then the card.

The score goes from the mist theme to explore at the first flame,
combat at the fights, the boss theme for Old Hush, and the hub theme
under the Morning Breaks stinger, with the game's own effects on the
cuts.

![Poster, main portrait](mossgate-main-45s-portrait-poster.jpg)

## The world, 30 s

![Poster, world](mossgate-world-30s-poster.jpg)

"A hollow full of folk.": the Hollow from the slope and its yard past
the pedlar's cart. "Wild hills all around it.": Dewfall Meadow, the
thicket's oldest oaks, the bog and Sedge Tor, the Unfinished Giant, the
High Beacon over the zone, the Thornring's stones, the Walking Hill,
the glide. "And a whole land beneath.": the way down, the Lantern
Market, the glowworm sky, the root halls, the sunken mill's wheel.
Then a day turning over the Hollow, the lamps coming on round the pond,
and the card. The score is the hub theme, then explore, then the land
under the hills, then the hub again.

![Poster, world portrait](mossgate-world-30s-portrait-poster.jpg)

## The action, 30 s

![Poster, action](mossgate-action-30s-poster.jpg)

Mistfall at noon ("The mist is coming back."), the hooded snuffers and
their thornhounds coming for the flame, then the weapons ("Hold the
flame."): the staff and the Burning Arc, the bronze greatsword, the
woodsman's axe, the ember sling in first person. Then the elites: the
Bellwether, the Thornring's waves, the Stormcaller on the ridge, the
Moonmother under the hills. Then the bosses ("Light the last fire."):
the Foreman, the Sleeper King, the Thorn Queen and Old Hush. Last, the
High Beacon's light rolling out over the zone, and the card. The score
is the mist, combat, the boss theme from the Foreman, and the hub theme
under the Morning Breaks stinger.

![Poster, action portrait](mossgate-action-30s-portrait-poster.jpg)

## Weak

- The giant (world, 2 beats) is still pale stone on pale stone, even
  in the late light.
- The Thornring's hedge is half hidden behind its standing stones.
- The longbow is not in the action cut: the first-person bow never
  found the gale crow in frame.

## Re-cutting

The polished trailer adds a sound-design layer after the cut:
`render.mjs trailer-30`, `cut.mjs <frames> <out> trailer-30 --aspect l`,
then `polish.mjs` with `design-30.json` and `--lufs -15.3` (its limiters
land about 1.4 dB over the figure asked for), then `levels.mjs` with the
same design file (it rides the level and sets -14 LUFS), then
`review.mjs`.

See "Re-shooting it" in `../README.md`, step 4. The shots are recorded
once per aspect, and `cuts.json` takes frames from each by beat, so a
re-cut needs no new recording. `titles.mjs` draws each edit's lines
into the frames folder, and `cut.mjs` lays them over their beats. The
soundtrack renders from the repo (`render.mjs`, its own Vite server on
port 5232 by default). `cut.mjs` keeps a JPEG copy of the card beside
its PNGs (`card-l-jpg`, `card-p-jpg`): delete those after re-recording
the card, or the old card is cut in.
