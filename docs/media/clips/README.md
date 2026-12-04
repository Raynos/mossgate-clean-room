# Clips

Short gameplay videos, each 10 s or less, H.264 at 30 fps with no sound, frame-stepped on a fixed clock: the game is frozen, stepped two frames, shot, and so on, so every clip is smooth.

Re-shoot: `node tools/media/shoot.mjs clips/` (see `../README.md`). Captions live in `tools/media/clips.js`; regenerate this file with `node tools/media/readme.mjs`.

## Contents

- [The title screen](#the-title-screen)
- [A staff fight in the meadow](#a-staff-fight-in-the-meadow)
- [Greatsword heavies on two rams](#greatsword-heavies-on-two-rams)
- [The longbow on a gale crow](#the-longbow-on-a-gale-crow)
- [The Bellwether charges](#the-bellwether-charges)
- [Old Hush at the Cold Hearth](#old-hush-at-the-cold-hearth)
- [The Thornring's first wave](#the-thornrings-first-wave)
- [Gliding off the ridge](#gliding-off-the-ridge)
- [The boar at a gallop](#the-boar-at-a-gallop)
- [The Millrace](#the-millrace)
- [The Canopy Walk](#the-canopy-walk)
- [The Walking Hill](#the-walking-hill)
- [Morning Breaks](#morning-breaks)
- [Rain at the Shrine](#rain-at-the-shrine)
- [Lighting a brazier](#lighting-a-brazier)
- [A day in ten seconds](#a-day-in-ten-seconds)
- [A fight, landscape](#a-fight-landscape)

## The title screen

[![The title screen](title.jpg)](title.mp4)

Video: [title.mp4](title.mp4), 5 s, portrait 402x874, 361 KB.

- **What:** The title over the sleeping Hollow at first light, "Tap to begin"; the screen holds still.
- **Where:** A new visit, before the tap.
- **Why:** The first thing anyone sees (src/game/title.ts).

## A staff fight in the meadow

[![A staff fight in the meadow](staff-fight.jpg)](staff-fight.mp4)

Video: [staff-fight.mp4](staff-fight.mp4), 7 s, portrait 402x874, 1500 KB.

- **What:** The hero with a lit staff in a scrum of two Goldcap Mosslings and a Silverquill: chained blows, the Burning Arc's ring, numbers and embers off every hit, the Silverquill rolling in at the end.
- **Where:** Dewfall Meadow (60, 70); two Goldcap Mosslings and a Silverquill (the rares, level 20, so they last the clip) set on the hero.
- **Why:** The core loop: light chains, the skill, hitstop on the big blows (src/game/player.ts).

## Greatsword heavies on two rams

[![Greatsword heavies on two rams](greatsword.jpg)](greatsword.mp4)

Video: [greatsword.mp4](greatsword.mp4), 6 s, portrait 402x874, 1101 KB.

- **What:** Weak: only the first heavy lands, and a butt sends the hero back down the slope. A charged greatsword heavy lands on a Tor Ram (a 436) as both rams charge, their marks orange on the grass; a butt knocks the hero back (a 63, the red hurt edge), the second heavy cuts at air, and at the end the rams charge again from the boulder.
- **Where:** Dewfall Meadow (60, 70); two level 18 Tor Rams; the heavy held and let go twice.
- **Why:** Heavies charge while held and land with hitstop and shake (src/game/player.ts).

## The longbow on a gale crow

[![The longbow on a gale crow](longbow.jpg)](longbow.mp4)

Video: [longbow.mp4](longbow.mp4), 7 s, portrait 402x874, 810 KB.

- **What:** Weak: the crow is in frame only in the first seconds and the rest is sky. First person over the bow, three draws loosed upward.
- **Where:** Beacon Ridge (-100, -130); the longbow drawn in first person, a level 18 Gale Crow coming in.
- **Why:** Ranged weapons go first person: hold to draw, let go to loose (src/game/camera.ts, fp).

## The Bellwether charges

[![The Bellwether charges](elite.jpg)](elite.mp4)

Video: [elite.mp4](elite.mp4), 8 s, portrait 402x874, 1733 KB.

- **What:** Weak: the Bellwether charges through and out of the frame and the hero chases. His charge mark on the grass, the roll, the blows and his bar at the top.
- **Where:** Dewfall Meadow (60, 70) facing east; the Bellwether (gate elite, level 16) set 10 m out and 4 m to the right of the hero, in the open beside the boulder up the slope; the hero rolls left, away from the boulder.
- **Why:** Elites telegraph their big moves on the ground and take the bar (src/game/combat/world.ts).

## Old Hush at the Cold Hearth

[![Old Hush at the Cold Hearth](boss-old-hush.jpg)](boss-old-hush.mp4)

Video: [boss-old-hush.mp4](boss-old-hush.mp4), 8 s, portrait 402x874, 753 KB.

- **What:** Old Hush in the grey cold with his bar up, the hero hitting him with a lit staff, his sweep red on the floor, the hero rolling clear.
- **Where:** The Cold Hearth (84, 16), deep under the hills; Old Hush (final boss, level 20) set on the hero.
- **Why:** The last fight of the story (src/data/roster.ts, ELITES.oldhush).

## The Thornring's first wave

[![The Thornring's first wave](thornring.jpg)](thornring.mp4)

Video: [thornring.mp4](thornring.mp4), 9 s, portrait 402x874, 1832 KB.

- **What:** The bark ("The thorns close round. Hold the flame!") and the wave count, the first wave of mosslings and burrbacks coming over the hedge line and the hero meeting them by the heart-fire.
- **Where:** The Thornring (-108, 150) on the Barrow Downs; the first ring started by hand.
- **Why:** A wave arena: the hedge rises and five waves come at the heart-fire (src/game/trials.ts).

## Gliding off the ridge

[![Gliding off the ridge](glide.jpg)](glide.mp4)

Video: [glide.mp4](glide.mp4), 9 s, portrait 402x874, 1171 KB.

- **What:** The hero hanging under the thistle head past a ribbon hoop, drifting down over the hazy hills.
- **Where:** Over Beacon Ridge below the Thistledown Leap, 22 m up, gliding toward the Hollow.
- **Why:** Thistledown is how you come down off the heights (src/game/travel.ts).

## The boar at a gallop

[![The boar at a gallop](boar.jpg)](boar.mp4)

Video: [boar.mp4](boar.mp4), 7 s, portrait 402x874, 2024 KB.

- **What:** The boar running flat out up the meadow past the course flags, bending right toward the bog at the end.
- **Where:** Dewfall Meadow (40, 90), on the boar, sprinting north-east.
- **Why:** The mount (src/game/travel.ts).

## The Millrace

[![The Millrace](millrace.jpg)](millrace.mp4)

Video: [millrace.mp4](millrace.mp4), 9 s, portrait 402x874, 2420 KB.

- **What:** The hero in a barrel out of the mill race and down the white water past the gates, the clock running.
- **Where:** The Millrace course, started from its line; the count waited out before the clip.
- **Why:** A barrel ride from the mill pond down the race (src/game/courses.ts).

## The Canopy Walk

[![The Canopy Walk](canopy.jpg)](canopy.mp4)

Video: [canopy.mp4](canopy.mp4), 9 s, portrait 402x874, 1746 KB.

- **What:** The hero up the ladder onto a platform in the oaks and out along the rope walk, the clock running.
- **Where:** The Canopy Walk course in the Oldoak Thicket, started from its line; the stick held forward.
- **Why:** Rope bridges and ladders through the oak crowns (src/game/courses.ts).

## The Walking Hill

[![The Walking Hill](walking-hill.jpg)](walking-hill.mp4)

Video: [walking-hill.mp4](walking-hill.mp4), 9 s, portrait 402x874, 665 KB.

- **What:** The walking hill striding across the slope in front of the hero (his hood at the foot of the frame), trees on its back and its mossy stone legs stepping, a bush with hanging fronds at its feet; it walks on past and no prompt to climb on comes up in the nine seconds.
- **Where:** The east of the zone near (222, 68), 45 m from the hill spirit, which starts 185 m along its round, near (182, 48); the lens held on it.
- **Why:** A spirit as big as a hill strides the east of the zone (src/game/happenings.ts).

## Morning Breaks

[![Morning Breaks](morning-breaks.jpg)](morning-breaks.mp4)

Video: [morning-breaks.mp4](morning-breaks.mp4), 10 s, portrait 402x874, 1246 KB.

- **What:** The hero at the High Beacon, then the scene's lens on its fire with the land below lit up; the HUD is away for the scene, so no banner shows.
- **Where:** The High Beacon on Beacon Ridge; the Morning Breaks scene started by hand.
- **Why:** Lighting the High Beacon breaks the morning over the whole zone (src/game/happenings.ts, startMorning()).

## Rain at the Shrine

[![Rain at the Shrine](rain-at-the-shrine.jpg)](rain-at-the-shrine.mp4)

Video: [rain-at-the-shrine.mp4](rain-at-the-shrine.mp4), 10 s, portrait 402x874, 1281 KB.

- **What:** The scene's close lens: the hero and the small moss spirit under a broad leaf in the rain (the HUD away for the scene, so no banner), then the HUD back with the "Share your loaf" prompt.
- **Where:** The Moss Shrine in the Hollow in rain; the scene started by hand.
- **Why:** In rain a small wet spirit waits at the shrine; shelter it (src/game/happenings.ts, startShelter()).

## Lighting a brazier

[![Lighting a brazier](light-a-brazier.jpg)](light-a-brazier.mp4)

Video: [light-a-brazier.mp4](light-a-brazier.mp4), 6 s, portrait 402x874, 707 KB.

- **What:** The hero at the brazier with a lit staff, "Light the brazier" and then "Gate Brazier lit. The morning spreads."; the bowl flares.
- **Where:** The Hollow's south gate, the Gate Brazier left dark, a flame carried on the staff.
- **Why:** Carry a flame and light the land awake (ZONE-DESCRIPTION.md, "Light wakes the land").

## A day in ten seconds

[![A day in ten seconds](day-in-ten-seconds.jpg)](day-in-ten-seconds.mp4)

Video: [day-in-ten-seconds.mp4](day-in-ten-seconds.mp4), 10 s, portrait 402x874, 1362 KB.

- **What:** The Hollow from the slope through the day, dusk and into night, the lamps coming on round the pond.
- **Where:** The lens over the Hollow from the south-east slope; the hour wound from 05:30 to 23:30 across the clip.
- **Why:** A 26-minute day turns over the zone (src/render/sky.ts).

## A fight, landscape

[![A fight, landscape](fight-landscape.jpg)](fight-landscape.mp4)

Video: [fight-landscape.mp4](fight-landscape.mp4), 7 s, landscape 874x402, 1416 KB.

- **What:** The hero with the billhooks against a stone warden and two bogles in the landscape layout, the skill at the end.
- **Where:** Dewfall Meadow (60, 70); a Stone Warden and two Barrow Bogles set on the hero; touch HUD in landscape.
- **Why:** The landscape layout in a fight (src/ui/hud.ts).
