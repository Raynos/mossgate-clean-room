# The HUD

The HUD in its contexts and every window, in portrait and landscape (touch) and on desktop. Files end -p, -l or -d for the layout.

Re-shoot: `node tools/media/shoot.mjs hud/` (see `../README.md`). Captions live in `tools/media/shots.js`; regenerate this file with `node tools/media/readme.mjs`.

## Contents

- [Walking into the Hollow](#walking-into-the-hollow)
- [In a fight](#in-a-fight)
- [An elite on the big bar](#an-elite-on-the-big-bar)
- [Aiming the longbow](#aiming-the-longbow)
- [Riding the boar](#riding-the-boar)
- [Gliding on thistledown](#gliding-on-thistledown)
- [A course clock running](#a-course-clock-running)
- [Walking up to talk](#walking-up-to-talk)
- [Talking with Wren Tallow](#talking-with-wren-tallow)
- [Marigold Quill's cart](#marigold-quills-cart)
- [Cinder Maeve's kiln](#cinder-maeves-kiln)
- [The pack](#the-pack)
- [The quest log](#the-quest-log)
- [The map of the hills](#the-map-of-the-hills)
- [The map under the hills](#the-map-under-the-hills)
- [The character window](#the-character-window)
- [The weapons tab](#the-weapons-tab)
- [Settings](#settings)
- [Controls](#controls)
- [The bounty board](#the-bounty-board)
- [The trophy wall](#the-trophy-wall)
- [Level up](#level-up)
- [The title screen](#the-title-screen)
- [The HUD under the hills](#the-hud-under-the-hills)
- [A new save](#a-new-save)
- [Grindle wakes](#grindle-wakes)

## Walking into the Hollow

![Walking into the Hollow, portrait 402x874](exploring-p.jpg) ![Walking into the Hollow, landscape 874x402](exploring-l.jpg)

![Walking into the Hollow, desktop 1440x900](exploring-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The hero walking up the road into the Hollow, the HUD at rest round the edges.
- **Where:** The south road into Mossgate Hollow at (0, 50), walking north; late save, level 19.
- **Why:** The resting HUD: health, acorns, menu row, minimap, the tracked quest and the waypoint (src/ui/hud.ts).

## In a fight

![In a fight, portrait 402x874](fight-p.jpg) ![In a fight, landscape 874x402](fight-l.jpg)

![In a fight, desktop 1440x900](fight-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Two Tor Rams closing on the hero with name plates and health over their heads, an orange charge mark on the grass under him.
- **Where:** Dewfall Meadow at (60, 70), two level 18 Tor Rams spawned 3-4 m ahead; three staff blows.
- **Why:** Enemy names, levels and health over their heads, coloured by level (src/game/foes.ts, the tag pass).

## An elite on the big bar

![An elite on the big bar, portrait 402x874](elite-bar-p.jpg) ![An elite on the big bar, landscape 874x402](elite-bar-l.jpg)

![An elite on the big bar, desktop 1440x900](elite-bar-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Bellwether coming in over an orange charge mark, his line on screen, the purple bar at the top with "Ram of the High Pass".
- **Where:** Dewfall Meadow at (60, 70), the Bellwether (level 16 gate elite) spawned 9 m ahead.
- **Why:** An elite in a fight takes the bar at the top with its name and title (src/ui/hud.ts, boss()).

## Aiming the longbow

![Aiming the longbow, portrait 402x874](aiming-p.jpg) ![Aiming the longbow, landscape 874x402](aiming-l.jpg)

![Aiming the longbow, desktop 1440x900](aiming-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** First person over the drawn longbow, the crosshair up, the crow's name plate ahead.
- **Where:** Dewfall Meadow at (60, 70), the longbow drawn, a Gale Crow 14 m ahead; the draw held 0.7 s.
- **Why:** Ranged weapons go first person with a crosshair (src/game/camera.ts, fp).

## Riding the boar

![Riding the boar, portrait 402x874](riding-p.jpg) ![Riding the boar, landscape 874x402](riding-l.jpg)

(portrait 402x874; landscape 874x402)

- **What:** The hero riding the boar over the grass, the HUD round the edges.
- **Where:** Dewfall Meadow at (40, 90), on the boar, sprinting north-east.
- **Why:** The boar is the zone's mount (src/game/travel.ts).

## Gliding on thistledown

![Gliding on thistledown, portrait 402x874](gliding-p.jpg) ![Gliding on thistledown, landscape 874x402](gliding-l.jpg)

(portrait 402x874; landscape 874x402)

- **What:** The hero hanging under a thistle head high over the ridge, the land far below.
- **Where:** Over Beacon Ridge below the Thistledown Leap, 25 m up, gliding south-east.
- **Why:** A seed head held over the head is a glider (src/game/travel.ts).

## A course clock running

![A course clock running, portrait 402x874](course-clock-p.jpg) ![A course clock running, landscape 874x402](course-clock-l.jpg)

![A course clock running, desktop 1440x900](course-clock-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The course clock and points at the top, the hero on the green with the sling out and a "Give up" button.
- **Where:** The Archery Green, the course started and run for 5 s.
- **Why:** Courses run a clock with the course name and a note (src/ui/hud.ts, course()).

## Walking up to talk

![Walking up to talk](prompt.jpg)

- **What:** The hero by Wren Tallow at her cottage, her quest mark over her head and the "Talk" prompt on screen.
- **Where:** Mossgate Hollow, 2.3 m north-west of Wren Tallow by the Pondside Brazier.
- **Why:** Standing near someone offers the act button's prompt (src/ui/hud.ts, setPrompt()).

## Talking with Wren Tallow

![Talking with Wren Tallow, portrait 402x874](talk-p.jpg) ![Talking with Wren Tallow, landscape 874x402](talk-l.jpg)

![Talking with Wren Tallow, desktop 1440x900](talk-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Wren's line in the talk box ("Morning's back. I'm not taking it for granted ever again.") and three choices under it.
- **Where:** Mossgate Hollow, the talk box open on Wren Tallow; late save.
- **Why:** Folk talk in a box with choices: new quests, quests under way, farewell (src/ui/win-dialogue.ts).

## Marigold Quill's cart

![Marigold Quill's cart, portrait 402x874](shop-p.jpg) ![Marigold Quill's cart, landscape 874x402](shop-l.jpg)

![Marigold Quill's cart, desktop 1440x900](shop-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Marigold's window: weapons marked "Already yours", Honey Cake picked with its detail and a Buy button.
- **Where:** Mossgate Hollow, Marigold Quill's shop open.
- **Why:** Shops sell weapons and goods for acorns (src/ui/win-shop.ts).

## Cinder Maeve's kiln

![Cinder Maeve's kiln](shop-kiln.jpg)

- **What:** Maeve's kiln: the kiln tier and weapon upgrades with acorn costs, the kiln detail with what it needs.
- **Where:** Mossgate Hollow, Cinder Maeve's shop open.
- **Why:** The kiln tempers weapons (src/sim/data/shops.ts).

## The pack

![The pack, portrait 402x874](bag-p.jpg) ![The pack, landscape 874x402](bag-l.jpg)

![The pack, desktop 1440x900](bag-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Twelve pack slots with honey cakes in the first, key items and treasure counts, the cake's detail.
- **Where:** The pack window on a late save.
- **Why:** Goods, keepsakes and food (src/ui/win-bag.ts).

## The quest log

![The quest log, portrait 402x874](quests-p.jpg) ![The quest log, landscape 874x402](quests-l.jpg)

![The quest log, desktop 1440x900](quests-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The main chapters ticked off, The Long Stair open with its step, rewards and an Untrack button.
- **Where:** The quest log on a late save, The Long Stair tracked.
- **Why:** Main, side and done quests with steps (src/ui/win-quests.ts).

## The map of the hills

![The map of the hills, portrait 402x874](map-p.jpg) ![The map of the hills, landscape 874x402](map-l.jpg)

![The map of the hills, desktop 1440x900](map-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The painted map of the hills with fires, folk, places and courses marked, the legend along the bottom.
- **Where:** The map window, standing in the Hollow; late save.
- **Why:** The painted zone map with fires, folk and courses (src/ui/win-map.ts).

## The map under the hills

![The map under the hills](map-under.jpg)

- **What:** The under-the-hills map: the caves in blue round the root halls, the hero's mark in the market.
- **Where:** The map window, standing in the Lantern Market; late save.
- **Why:** Under the hills the map turns to the caves (src/ui/win-map.ts, the under tab).

## The character window

![The character window, portrait 402x874](character-p.jpg) ![The character window, landscape 874x402](character-l.jpg)

![The character window, desktop 1440x900](character-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Level 19 with its xp bar, fires lit 55 of 55, the morning at 100%, and the stats list.
- **Where:** The character window, You tab; late save, level 19.
- **Why:** Level, stats and titles (src/ui/win-char.ts).

## The weapons tab

![The weapons tab](character-weapons.jpg)

- **What:** The melee weapons with temper pips and damage, the billhooks equipped and their detail.
- **Where:** The character window, Weapons tab; late save.
- **Why:** Seven weapons, melee and ranged (src/data/roster.ts, WEAPONS).

## Settings

![Settings, portrait 402x874](menu-p.jpg)

![Settings, desktop 1440x900](menu-d.jpg)

(portrait 402x874; desktop 1440x900)

- **What:** The Paused window's settings: look speed, invert, aim assist, the sound sliders and picture quality.
- **Where:** The menu window, Settings tab.
- **Why:** Quality, sound and camera settings (src/ui/win-menu.ts).

## Controls

![Controls](menu-controls.jpg)

(desktop 1440x900)

- **What:** The desktop keys and mouse listed one per line.
- **Where:** The menu window, Controls tab, desktop.
- **Why:** The keys and mouse (src/ui/win-menu.ts).

## The bounty board

![The bounty board, portrait 402x874](bounty-p.jpg)

![The bounty board, desktop 1440x900](bounty-d.jpg)

(portrait 402x874; desktop 1440x900)

- **What:** Hunts posted with their notices, rewards, progress bars and the title each earns.
- **Where:** The bounty board window at the south gate; late save.
- **Why:** Bounties on elites and pests (src/ui/win-shop.ts, BountyWin).

## The trophy wall

![The trophy wall](trophies.jpg)

- **What:** "14 of 33 hooks filled", each trophy with its bounty and the title it gave.
- **Where:** The trophy wall window; late save, fourteen trophies hung by hand (seven hunts, seven notices).
- **Why:** Course medals and bested elites (src/ui/win-shop.ts, TrophyWin).

## Level up

![Level up](level-up.jpg)

- **What:** The gold "Level up / Level 20" banner over the road into the Hollow (the Dewfall Meadow place tag sits just above it).
- **Where:** The Hollow road, the level-up banner fired for level 20.
- **Why:** The level-up banner and stinger (src/ui/hud.ts, the levelUp handler).

## The title screen

![The title screen, portrait 402x874](title-p.jpg) ![The title screen, landscape 874x402](title-l.jpg)

![The title screen, desktop 1440x900](title-d.jpg)

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The title over the Hollow at first light, "Tap to begin".
- **Where:** A new visit, before the tap.
- **Why:** The game's front door (src/game/title.ts).

## The HUD under the hills

![The HUD under the hills](under-hills.jpg)

- **What:** The hero among the market's lanterns and caps, the cave minimap and the Lantern Market zone line at the top.
- **Where:** The Lantern Market under the Hollow.
- **Why:** Under the hills the minimap draws the caves (src/ui/hud.ts, drawMinimap()).

## A new save

![A new save](new-save.jpg)

- **What:** Level 1 with 100 health and 49 acorns, the tracker on "Take the first flame", the hero by the Hollow's gate.
- **Where:** A new save by the Gate Brazier at level 1, before the first flame.
- **Why:** The first step: take the flame (src/data/quests, main_first_light).

## Grindle wakes

![Grindle wakes](boss-mill.jpg)

- **What:** Grindle on the quay before his wheel, his line ("Who lit a lamp in MY mill?") and his bar at the top.
- **Where:** The Sunken Mill's quay; the Grindle lair wakes when the hero walks in.
- **Why:** Dungeon bosses wake with a line and take the bar (src/game/trials.ts, lairs).
