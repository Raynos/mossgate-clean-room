# Features

One showcase per system: braziers and the waking land, gliding, the boar, the courses, the happenings, Mistfall, the clock and the rain.

Re-shoot: `node tools/media/shoot.mjs features/` (see `../README.md`). Captions live in `tools/media/shots.js`; regenerate this file with `node tools/media/readme.mjs`.

## Contents

- [Lighting a brazier](#lighting-a-brazier)
- [Carrying a flame at dusk](#carrying-a-flame-at-dusk)
- [Gliding off the ridge](#gliding-off-the-ridge)
- [The boar at a gallop](#the-boar-at-a-gallop)
- [The Boar Run](#the-boar-run)
- [The Canopy Walk](#the-canopy-walk)
- [The Millrace](#the-millrace)
- [The Stepping Stones](#the-stepping-stones)
- [The Updraft Hall](#the-updraft-hall)
- [The Root Swings](#the-root-swings)
- [The Drowned Steps](#the-drowned-steps)
- [The Toadstool Drop](#the-toadstool-drop)
- [The Quarry Run](#the-quarry-run)
- [Hob's Crag](#hobs-crag)
- [The Thornring wakes](#the-thornring-wakes)
- [Morning Breaks](#morning-breaks)
- [Rain at the Shrine](#rain-at-the-shrine)
- [A small wet spirit](#a-small-wet-spirit)
- [The Walking Hill](#the-walking-hill)
- [The day: Dawn](#the-day-dawn)
- [The day: Noon](#the-day-noon)
- [The day: Dusk](#the-day-dusk)
- [The day: Night](#the-day-night)

## Lighting a brazier

![Lighting a brazier](light-a-brazier.jpg)

- **What:** The hero beside the Gate Brazier with the flame on his staff, the bowl burning, the stall and barrels by the gate.
- **Where:** The Hollow's south gate, the Gate Brazier left dark, a flame carried on the staff; act tapped beside it.
- **Why:** Fires are the zone's whole idea: carry a flame and light the land awake (ZONE-DESCRIPTION.md, "Light wakes the land").

## Carrying a flame at dusk

![Carrying a flame at dusk](flame-at-dusk.jpg)

- **What:** The hero on the road at dusk, the flame on the staff bright and lighting the grass round him.
- **Where:** The road south of the Hollow at (0, 50), 19:30, a flame on the staff.
- **Why:** A carried flame lights the way and the weapon (src/game/player.ts, takeFlame()).

## Gliding off the ridge

![Gliding off the ridge](glide-ridge.jpg)

- **What:** The hero hanging under the thistle head, a ribbon hoop below, the land hazy far beneath.
- **Where:** Over Beacon Ridge, 20 m below the Thistledown Leap and 25 m off the slope, gliding toward the Hollow.
- **Why:** A seed head held overhead is a glider; the Thistledown Drift is a course of hoops off the ridge (src/game/travel.ts).

## The boar at a gallop

![The boar at a gallop](boar-ride.jpg)

- **What:** The hero on the boar running away up the meadow path.
- **Where:** Dewfall Meadow (40, 90), on the boar, sprinting north-east; the boom off his side.
- **Why:** The boar is the mount: whistle him up and ride (src/game/travel.ts).

## The Boar Run

![The Boar Run](course-boarrun.jpg)

- **What:** The hero on the loaner boar on the course track, the clock and "Lap 1/3" at the top, the Give up button.
- **Where:** The course 'boarrun' started from its line, the count waited out, then run 2.5 s with the stick held forward.
- **Why:** Three laps on Bryony's loaner boar through hedges and gates. (src/game/courses.ts)

## The Canopy Walk

![The Canopy Walk](course-canopy.jpg)

- **What:** The hero climbing a ladder up an oak's trunk to a platform, the clock at the top.
- **Where:** The course 'canopy' started from its line, the count waited out, then run 3 s with the stick held forward.
- **Why:** Rope bridges and ladders through the oak crowns. (src/game/courses.ts)

## The Millrace

![The Millrace](course-millrace.jpg)

- **What:** The hero in the barrel shooting down the white water of the race, the clock at the top.
- **Where:** The course 'millrace' started from its line, the count waited out, then run 3 s with the stick held forward.
- **Why:** A barrel ride from the mill pond down the race. (src/game/courses.ts)

## The Stepping Stones

![The Stepping Stones](course-stones.jpg)

- **What:** The hero on the bog's stepping stones among the reeds, the clock at the top.
- **Where:** The course 'stones' started from its line, the count waited out, then run 2 s with the stick held forward.
- **Why:** Dash across the bog on stones that sink. (src/game/courses.ts)

## The Updraft Hall

![The Updraft Hall](course-updraft.jpg)

- **What:** The hero gliding up the dark hall on thistledown past glowing caps, the clock at the top.
- **Where:** The course 'updraft' started from its line, the count waited out, then run 3 s with the stick held forward.
- **Why:** Thistledown under the hills, riding the hall's updrafts. (src/game/courses.ts)

## The Root Swings

![The Root Swings](course-swings.jpg)

- **What:** The hero on a glowing cap at the edge of the chasm, the clock at the top.
- **Where:** The course 'swings' started from its line, the count waited out, then run 3 s with the stick held forward.
- **Why:** Swing root to root across the glowworm chasm. (src/game/courses.ts)

## The Drowned Steps

![The Drowned Steps](course-rafts.jpg)

- **What:** The hero on a reed raft on the drowned hall's water, a giant cap overhead, the clock at the top.
- **Where:** The course 'rafts' started from its line, the count waited out, then run 3 s with the stick held forward.
- **Why:** A reed-raft race through the drowned halls. (src/game/courses.ts)

## The Toadstool Drop

![The Toadstool Drop](course-toadstool.jpg)

- **What:** Weak: a toadstool cap fills the lower half. The hero dropping down the dark shaft with a cap rushing up under him.
- **Where:** The course 'toadstool' started from its line, the count waited out, then run 2.5 s with the stick held forward.
- **Why:** Bounce down a deep shaft on toadstool caps. (src/game/courses.ts)

## The Quarry Run

![The Quarry Run](course-quarryrun.jpg)

- **What:** The hero on the long plank bridge over the quarry, the clock at the top.
- **Where:** The course 'quarryrun' started from its line, the count waited out, then run 3 s with the stick held forward.
- **Why:** Down the face by rope lift and zip line. (src/game/courses.ts)

## Hob's Crag

![Hob's Crag](course-crag.jpg)

- **What:** The hero on a ledge of the crag with a "Climb the rope" prompt, the clock at the top.
- **Where:** The course 'crag' started from its line, the count waited out, then run 3 s with the stick held forward.
- **Why:** Climb root holds and ledges to the lookout. (src/game/courses.ts)

## The Thornring wakes

![The Thornring wakes](thornring.jpg)

- **What:** The hero at the heart-fire as the first wave comes, "Wave 1 of 5" at the top and the bark ("The thorns close round! Hold the flame!").
- **Where:** The Thornring (-108, 150) on the Barrow Downs, the first ring started; 4 s in.
- **Why:** A wave arena: three rings of five waves round a heart-fire (src/game/trials.ts).

## Morning Breaks

![Morning Breaks](morning-breaks.jpg)

- **What:** The scene's lens on the High Beacon's burning bowl, the banner "A wonder / Morning Breaks" over it.
- **Where:** The High Beacon on Beacon Ridge, the Morning Breaks scene started by hand; 4 s in.
- **Why:** Lighting the High Beacon breaks the morning over the whole zone (src/game/happenings.ts, startMorning()).

## Rain at the Shrine

![Rain at the Shrine](rain-at-the-shrine.jpg)

- **What:** The scene's close lens on the hero with the small moss spirit at his feet under the shrine's roof, the banner "Rain at the Shrine".
- **Where:** The Moss Shrine in the Hollow, rain on, the Rain at the Shrine scene started; 3.5 s in.
- **Why:** In rain a small wet spirit waits at the shrine; shelter it (src/game/happenings.ts, startShelter()).

## A small wet spirit

![A small wet spirit](wet-spirit.jpg)

- **What:** The hero by the shrine in the rain, the small round moss spirit on the grass at his side.
- **Where:** The Moss Shrine in the Hollow in rain, 4 m from the spirit.
- **Why:** The spirit only comes out in rain (src/game/happenings.ts).

## The Walking Hill

![The Walking Hill](walking-hill.jpg)

- **What:** The walking hill's green back and trees rising over the slope ahead, the hero below it.
- **Where:** The east of the zone, 45 m from the hill spirit wherever it stands on its walk; the lens set on it.
- **Why:** A spirit as big as a hill strides the east of the zone; climb on (src/game/happenings.ts).

## The day: Dawn

![The day: Dawn](day-dawn.jpg)

- **What:** The Hollow from the slope in warm low light, the folk's tags round the pond.
- **Where:** The same lens over the Hollow from the south-east slope, 6:24.
- **Why:** A 26-minute day turns over the zone (src/render/sky.ts).

## The day: Noon

![The day: Noon](day-noon.jpg)

- **What:** The Hollow under a high sun, the pond bright and the shadows short.
- **Where:** The same lens over the Hollow from the south-east slope, 12:00.
- **Why:** A 26-minute day turns over the zone (src/render/sky.ts).

## The day: Dusk

![The day: Dusk](day-dusk.jpg)

- **What:** The Hollow in a purple dusk, the lamps and braziers lit round the pond.
- **Where:** The same lens over the Hollow from the south-east slope, 18:36.
- **Why:** A 26-minute day turns over the zone (src/render/sky.ts).

## The day: Night

![The day: Night](day-night.jpg)

- **What:** The Hollow at night, dark green under the stars, the lamps and braziers glowing.
- **Where:** The same lens over the Hollow from the south-east slope, 23:00.
- **Why:** A 26-minute day turns over the zone (src/render/sky.ts).
