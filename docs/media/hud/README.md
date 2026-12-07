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

<a href="exploring-p.jpg"><img src="exploring-p.jpg" height="180" alt="Walking into the Hollow, portrait 402x874"></a> <a href="exploring-l.jpg"><img src="exploring-l.jpg" height="180" alt="Walking into the Hollow, landscape 874x402"></a> <a href="exploring-d.jpg"><img src="exploring-d.jpg" height="180" alt="Walking into the Hollow, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The hero walking up the road into the Hollow, the HUD at rest round the edges.
- **Where:** The south road into Mossgate Hollow at (0, 50), walking north; late save, level 19.
- **Why:** The resting HUD: the menu glyph, the minimap, one objective line and the waypoint, with the thumb buttons on a touch screen; health, experience and acorns come up only in a fight or when they change (src/ui/quiet.ts).

## In a fight

<a href="fight-p.jpg"><img src="fight-p.jpg" height="180" alt="In a fight, portrait 402x874"></a> <a href="fight-l.jpg"><img src="fight-l.jpg" height="180" alt="In a fight, landscape 874x402"></a> <a href="fight-d.jpg"><img src="fight-d.jpg" height="180" alt="In a fight, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Two Tor Rams closing on the hero with name plates and health over their heads, an orange charge mark on the grass under him.
- **Where:** Dewfall Meadow at (60, 70) facing east, two level 18 Tor Rams spawned 3-4 m ahead, one to each side; three staff blows.
- **Why:** Enemy names, levels and health over their heads, coloured by level (src/game/foes.ts, the tag pass).

## An elite on the big bar

<a href="elite-bar-p.jpg"><img src="elite-bar-p.jpg" height="180" alt="An elite on the big bar, portrait 402x874"></a> <a href="elite-bar-l.jpg"><img src="elite-bar-l.jpg" height="180" alt="An elite on the big bar, landscape 874x402"></a> <a href="elite-bar-d.jpg"><img src="elite-bar-d.jpg" height="180" alt="An elite on the big bar, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Bellwether coming at the hero up the open slope, the purple bar at the top with "Ram of the High Pass" over his name, the hero's plate and (on desktop) the row of keys up for the fight.
- **Where:** Dewfall Meadow at (60, 70) facing east, the Bellwether (level 16 gate elite) spawned 10 m ahead.
- **Why:** An elite in a fight takes the bar at the top with its name and title (src/ui/hud.ts, boss()).

## Aiming the longbow

<a href="aiming-p.jpg"><img src="aiming-p.jpg" height="180" alt="Aiming the longbow, portrait 402x874"></a> <a href="aiming-l.jpg"><img src="aiming-l.jpg" height="180" alt="Aiming the longbow, landscape 874x402"></a> <a href="aiming-d.jpg"><img src="aiming-d.jpg" height="180" alt="Aiming the longbow, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** First person over the drawn longbow, the crosshair up, the crow's name plate ahead.
- **Where:** Dewfall Meadow at (60, 70), the longbow drawn, a Gale Crow 14 m ahead; the draw held 0.7 s.
- **Why:** Ranged weapons go first person with a crosshair (src/game/camera.ts, fp).

## Riding the boar

<a href="riding-p.jpg"><img src="riding-p.jpg" height="180" alt="Riding the boar, portrait 402x874"></a> <a href="riding-l.jpg"><img src="riding-l.jpg" height="180" alt="Riding the boar, landscape 874x402"></a> <a href="riding-d.jpg"><img src="riding-d.jpg" height="180" alt="Riding the boar, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The hero riding the boar over the grass, the HUD round the edges.
- **Where:** Dewfall Meadow at (40, 90), on the boar, sprinting north-east.
- **Why:** The boar is the zone's mount (src/game/travel.ts).

## Gliding on thistledown

<a href="gliding-p.jpg"><img src="gliding-p.jpg" height="180" alt="Gliding on thistledown, portrait 402x874"></a> <a href="gliding-l.jpg"><img src="gliding-l.jpg" height="180" alt="Gliding on thistledown, landscape 874x402"></a> <a href="gliding-d.jpg"><img src="gliding-d.jpg" height="180" alt="Gliding on thistledown, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The hero hanging under a thistle head high over the ridge, the land far below.
- **Where:** Over Beacon Ridge below the Thistledown Leap, 25 m up, gliding south-east.
- **Why:** A seed head held over the head is a glider (src/game/travel.ts).

## A course clock running

<a href="course-clock-p.jpg"><img src="course-clock-p.jpg" height="180" alt="A course clock running, portrait 402x874"></a> <a href="course-clock-l.jpg"><img src="course-clock-l.jpg" height="180" alt="A course clock running, landscape 874x402"></a> <a href="course-clock-d.jpg"><img src="course-clock-d.jpg" height="180" alt="A course clock running, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The course clock and points at the top, the hero on the green with the sling out and a "Give up" button.
- **Where:** The Archery Green, the course started and run for 5 s.
- **Why:** Courses run a clock with the course name and a note (src/ui/hud.ts, course()).

## Walking up to talk

<a href="prompt-p.jpg"><img src="prompt-p.jpg" height="180" alt="Walking up to talk, portrait 402x874"></a> <a href="prompt-l.jpg"><img src="prompt-l.jpg" height="180" alt="Walking up to talk, landscape 874x402"></a> <a href="prompt-d.jpg"><img src="prompt-d.jpg" height="180" alt="Walking up to talk, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The hero by Wren Tallow at her cottage, her quest mark over her head and the "Talk" prompt on screen.
- **Where:** Mossgate Hollow, 2.3 m north-west of Wren Tallow by the Pondside Brazier.
- **Why:** Standing near someone offers the act button's prompt (src/ui/hud.ts, setPrompt()).

## Talking with Wren Tallow

<a href="talk-p.jpg"><img src="talk-p.jpg" height="180" alt="Talking with Wren Tallow, portrait 402x874"></a> <a href="talk-l.jpg"><img src="talk-l.jpg" height="180" alt="Talking with Wren Tallow, landscape 874x402"></a> <a href="talk-d.jpg"><img src="talk-d.jpg" height="180" alt="Talking with Wren Tallow, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Wren in her purple hat framed above the talk box, her line ("Morning's back. I'm not taking it for granted ever again.") and three choices under it (Carry the Flame, The Long Stair, Farewell); the hero's shoulder and hat at the right on desktop and in landscape.
- **Where:** Mossgate Hollow, the talk box open on Wren Tallow by the Pondside Brazier; late save. The lens is the game's own talk shot, not a held one.
- **Why:** Folk talk in a box with choices: new quests, quests under way, farewell (src/ui/win-dialogue.ts); the camera leaves the hero's back and frames the speaker above the box from the first frame (src/game/talkcam.ts).

## Marigold Quill's cart

<a href="shop-p.jpg"><img src="shop-p.jpg" height="180" alt="Marigold Quill's cart, portrait 402x874"></a> <a href="shop-l.jpg"><img src="shop-l.jpg" height="180" alt="Marigold Quill's cart, landscape 874x402"></a> <a href="shop-d.jpg"><img src="shop-d.jpg" height="180" alt="Marigold Quill's cart, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Marigold's window: weapons marked "Already yours", Honey Cake picked with its detail and a Buy button.
- **Where:** Mossgate Hollow, Marigold Quill's shop open.
- **Why:** Shops sell weapons and goods for acorns (src/ui/win-shop.ts).

## Cinder Maeve's kiln

<a href="shop-kiln-p.jpg"><img src="shop-kiln-p.jpg" height="180" alt="Cinder Maeve's kiln, portrait 402x874"></a> <a href="shop-kiln-l.jpg"><img src="shop-kiln-l.jpg" height="180" alt="Cinder Maeve's kiln, landscape 874x402"></a> <a href="shop-kiln-d.jpg"><img src="shop-kiln-d.jpg" height="180" alt="Cinder Maeve's kiln, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Maeve's kiln: the kiln tier and weapon upgrades with acorn costs, the kiln detail with what it needs.
- **Where:** Mossgate Hollow, Cinder Maeve's shop open.
- **Why:** The kiln tempers weapons (src/sim/data/shops.ts).

## The pack

<a href="bag-p.jpg"><img src="bag-p.jpg" height="180" alt="The pack, portrait 402x874"></a> <a href="bag-l.jpg"><img src="bag-l.jpg" height="180" alt="The pack, landscape 874x402"></a> <a href="bag-d.jpg"><img src="bag-d.jpg" height="180" alt="The pack, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Twelve pack slots with honey cakes in the first, key items and treasure counts, the cake's detail.
- **Where:** The pack window on a late save.
- **Why:** Goods, keepsakes and food (src/ui/win-bag.ts).

## The quest log

<a href="quests-p.jpg"><img src="quests-p.jpg" height="180" alt="The quest log, portrait 402x874"></a> <a href="quests-l.jpg"><img src="quests-l.jpg" height="180" alt="The quest log, landscape 874x402"></a> <a href="quests-d.jpg"><img src="quests-d.jpg" height="180" alt="The quest log, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The main chapters ticked off, The Long Stair open with its step, rewards and an Untrack button.
- **Where:** The quest log on a late save, The Long Stair tracked.
- **Why:** Main, side and done quests with steps (src/ui/win-quests.ts).

## The map of the hills

<a href="map-p.jpg"><img src="map-p.jpg" height="180" alt="The map of the hills, portrait 402x874"></a> <a href="map-l.jpg"><img src="map-l.jpg" height="180" alt="The map of the hills, landscape 874x402"></a> <a href="map-d.jpg"><img src="map-d.jpg" height="180" alt="The map of the hills, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The painted map of the hills with fires, folk, places and courses marked, the index of the countries with their levels and fires down the side, and the legend along the bottom.
- **Where:** The map window, standing in the Hollow; late save.
- **Why:** The painted zone map with fires, folk and courses (src/ui/win-map.ts).

## The map under the hills

<a href="map-under-p.jpg"><img src="map-under-p.jpg" height="180" alt="The map under the hills, portrait 402x874"></a> <a href="map-under-l.jpg"><img src="map-under-l.jpg" height="180" alt="The map under the hills, landscape 874x402"></a> <a href="map-under-d.jpg"><img src="map-under-d.jpg" height="180" alt="The map under the hills, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The under-the-hills map: the caves in blue round the root halls, the hero's mark in the market.
- **Where:** The map window, standing in the Lantern Market; late save.
- **Why:** Under the hills the map turns to the caves (src/ui/win-map.ts, the under tab).

## The character window

<a href="character-p.jpg"><img src="character-p.jpg" height="180" alt="The character window, portrait 402x874"></a> <a href="character-l.jpg"><img src="character-l.jpg" height="180" alt="The character window, landscape 874x402"></a> <a href="character-d.jpg"><img src="character-d.jpg" height="180" alt="The character window, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Level 19 with its xp bar, fires lit 56 of 56, the morning at 100%, and the stats list.
- **Where:** The character window, You tab; late save, level 19.
- **Why:** Level, stats and titles (src/ui/win-char.ts).

## The weapons tab

<a href="character-weapons-p.jpg"><img src="character-weapons-p.jpg" height="180" alt="The weapons tab, portrait 402x874"></a> <a href="character-weapons-l.jpg"><img src="character-weapons-l.jpg" height="180" alt="The weapons tab, landscape 874x402"></a> <a href="character-weapons-d.jpg"><img src="character-weapons-d.jpg" height="180" alt="The weapons tab, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The melee weapons with temper pips and damage, the billhooks equipped and their detail.
- **Where:** The character window, Weapons tab; late save.
- **Why:** Seven weapons, melee and ranged (src/data/roster.ts, WEAPONS).

## Settings

<a href="menu-p.jpg"><img src="menu-p.jpg" height="180" alt="Settings, portrait 402x874"></a> <a href="menu-l.jpg"><img src="menu-l.jpg" height="180" alt="Settings, landscape 874x402"></a> <a href="menu-d.jpg"><img src="menu-d.jpg" height="180" alt="Settings, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Paused window's settings: look speed, invert, aim assist, the sound sliders and picture quality.
- **Where:** The menu window, Settings tab.
- **Why:** Quality, sound and camera settings (src/ui/win-menu.ts).

## Controls

<a href="menu-controls-p.jpg"><img src="menu-controls-p.jpg" height="180" alt="Controls, portrait 402x874"></a> <a href="menu-controls-l.jpg"><img src="menu-controls-l.jpg" height="180" alt="Controls, landscape 874x402"></a> <a href="menu-controls-d.jpg"><img src="menu-controls-d.jpg" height="180" alt="Controls, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The controls listed one per line: on a phone the left thumb, right thumb and each button; on desktop the keys and mouse.
- **Where:** The menu window, Controls tab. Each layout lists its own controls: thumbs and buttons on touch, keys and mouse on desktop.
- **Why:** The controls cheat-sheet for the layout in use (src/ui/win-menu.ts, controlsFor()).

## The bounty board

<a href="bounty-p.jpg"><img src="bounty-p.jpg" height="180" alt="The bounty board, portrait 402x874"></a> <a href="bounty-l.jpg"><img src="bounty-l.jpg" height="180" alt="The bounty board, landscape 874x402"></a> <a href="bounty-d.jpg"><img src="bounty-d.jpg" height="180" alt="The bounty board, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Hunts posted with their notices, rewards, progress bars and the title each earns.
- **Where:** The bounty board window at the south gate; late save.
- **Why:** Bounties on elites and pests (src/ui/win-shop.ts, BountyWin).

## The trophy wall

<a href="trophies-p.jpg"><img src="trophies-p.jpg" height="180" alt="The trophy wall, portrait 402x874"></a> <a href="trophies-l.jpg"><img src="trophies-l.jpg" height="180" alt="The trophy wall, landscape 874x402"></a> <a href="trophies-d.jpg"><img src="trophies-d.jpg" height="180" alt="The trophy wall, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** "14 of 33 hooks filled", each trophy with its bounty and the title it gave.
- **Where:** The trophy wall window; late save, fourteen trophies hung by hand (seven hunts, seven notices).
- **Why:** Course medals and bested elites (src/ui/win-shop.ts, TrophyWin).

## Level up

<a href="level-up-p.jpg"><img src="level-up-p.jpg" height="180" alt="Level up, portrait 402x874"></a> <a href="level-up-l.jpg"><img src="level-up-l.jpg" height="180" alt="Level up, landscape 874x402"></a> <a href="level-up-d.jpg"><img src="level-up-d.jpg" height="180" alt="Level up, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The gold "Level up / Level 20" headline in the notice lane over the road into the Hollow, the plate up with the new level.
- **Where:** The Hollow road, the level-up banner fired for level 20.
- **Why:** The level-up banner and stinger (src/ui/hud.ts, the levelUp handler).

## The title screen

<a href="title-p.jpg"><img src="title-p.jpg" height="180" alt="The title screen, portrait 402x874"></a> <a href="title-l.jpg"><img src="title-l.jpg" height="180" alt="The title screen, landscape 874x402"></a> <a href="title-d.jpg"><img src="title-d.jpg" height="180" alt="The title screen, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The title over the Hollow at first light, "Tap to begin".
- **Where:** A new visit, before the tap.
- **Why:** The game's front door (src/game/title.ts).

## The HUD under the hills

<a href="under-hills-p.jpg"><img src="under-hills-p.jpg" height="180" alt="The HUD under the hills, portrait 402x874"></a> <a href="under-hills-l.jpg"><img src="under-hills-l.jpg" height="180" alt="The HUD under the hills, landscape 874x402"></a> <a href="under-hills-d.jpg"><img src="under-hills-d.jpg" height="180" alt="The HUD under the hills, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The hero among the market's lanterns and caps under the cave minimap; on desktop the Lantern Market's name stands under the minimap, on a phone it has faded as the HUD rests.
- **Where:** The Lantern Market under the Hollow.
- **Why:** Under the hills the minimap draws the caves (src/ui/hud.ts, drawMinimap()).

## A new save

<a href="new-save-p.jpg"><img src="new-save-p.jpg" height="180" alt="A new save, portrait 402x874"></a> <a href="new-save-l.jpg"><img src="new-save-l.jpg" height="180" alt="A new save, landscape 874x402"></a> <a href="new-save-d.jpg"><img src="new-save-d.jpg" height="180" alt="A new save, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A new save at rest by the Hollow's gate: the land asleep under its pale mist, the tracker on "Take the first flame"; level, health and acorns stay hidden until they change.
- **Where:** A new save by the Gate Brazier at level 1, before the first flame.
- **Why:** The first step: take the flame (src/data/quests, main_first_light).

## Grindle wakes

<a href="boss-mill-p.jpg"><img src="boss-mill-p.jpg" height="180" alt="Grindle wakes, portrait 402x874"></a> <a href="boss-mill-l.jpg"><img src="boss-mill-l.jpg" height="180" alt="Grindle wakes, landscape 874x402"></a> <a href="boss-mill-d.jpg"><img src="boss-mill-d.jpg" height="180" alt="Grindle wakes, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Grindle awake on the quay with his torch, his bar at the top under "King of the Sunken Mill", the hero's plate up for the fight; the portrait take has the mill wheel behind him.
- **Where:** The Sunken Mill's quay; the Grindle lair wakes when the hero walks in.
- **Why:** Dungeon bosses wake with a line and take the bar (src/game/trials.ts, lairs).
