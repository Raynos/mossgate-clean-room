# Combat

Weapons, skills, the flame on a weapon, every enemy kind, the elites and the bosses. The hero is made unhurtable (blows land, health never drops below 85%) and the camera is held; enemies are spawned where the shot needs them, at their own level.

Re-shoot: `node tools/media/shoot.mjs combat/` (see `../README.md`). Captions live in `tools/media/shots.js`; regenerate this file with `node tools/media/readme.mjs`.

## Contents

- [The staff's three-blow chain](#the-staffs-three-blow-chain)
- [Burning Arc](#burning-arc)
- [The flame on the staff](#the-flame-on-the-staff)
- [The Woodsman's Axe](#the-woodsmans-axe)
- [A greatsword heavy](#a-greatsword-heavy)
- [The Hedger's Billhooks](#the-hedgers-billhooks)
- [The Ember Sling](#the-ember-sling)
- [The Cinder Kettle](#the-cinder-kettle)
- [A longbow shot](#a-longbow-shot)
- [The dodge roll](#the-dodge-roll)
- [Mosslings and a Burrback (L1-3)](#mosslings-and-a-burrback-l1-3)
- [A Snuffer and Thornhounds (L4-6)](#a-snuffer-and-thornhounds-l4-6)
- [Gloomlings (L5-8)](#gloomlings-l5-8)
- [A Bogtoad and Marsh Wisps (L7-9)](#a-bogtoad-and-marsh-wisps-l7-9)
- [Mudlurks (L8-11)](#mudlurks-l8-11)
- [A Cobble and Pebble Pelters (L10-12)](#a-cobble-and-pebble-pelters-l10-12)
- [Glowmoths (L12-15)](#glowmoths-l12-15)
- [A Tor Ram and Gale Crows (L13-15)](#a-tor-ram-and-gale-crows-l13-15)
- [A Stone Warden and Barrow Bogles (L16-18)](#a-stone-warden-and-barrow-bogles-l16-18)
- [Road Bogles (L15-18)](#road-bogles-l15-18)
- [Hushlings (L18-20)](#hushlings-l18-20)
- [Rares: a Goldcap Mossling and a Silverquill](#rares-a-goldcap-mossling-and-a-silverquill)
- [Burrbeard, Eldest of the Mosslings](#burrbeard-eldest-of-the-mosslings)
- [Mother Brindle](#mother-brindle)
- [Old Gulper, Toad of the Ford](#old-gulper-toad-of-the-ford)
- [Rubblejack](#rubblejack)
- [Jenny Greenlight, Queen of Wisps](#jenny-greenlight-queen-of-wisps)
- [Stormcaller](#stormcaller)
- [The Long Man](#the-long-man)
- [Moonmother](#moonmother)
- [The Foreman, Who Never Finished](#the-foreman-who-never-finished)
- [The Sleeper King](#the-sleeper-king)
- [Old Hush, the Last Snuffer](#old-hush-the-last-snuffer)
- [The Thorn Queen](#the-thorn-queen)

## The staff's three-blow chain

![The staff's three-blow chain](staff-combo.jpg)

- **What:** The hero swinging the staff into a mossling, its name plate and health over it, sparks off the blow.
- **Where:** Dewfall Meadow (60, 70); two level 18 Mosslings 2.5 m ahead; the attack tapped three times.
- **Why:** Light attacks chain; the third is the big one (src/game/player.ts, the combo).

## Burning Arc

![Burning Arc](burning-arc.jpg)

- **What:** A ring of fire spun round the hero by the staff, the mosslings inside it.
- **Where:** Dewfall Meadow (60, 70); three Mosslings round the hero; the skill button.
- **Why:** The staff's skill spins its flame in a ring (src/data/roster.ts, WEAPONS.staff).

## The flame on the staff

![The flame on the staff](flame-on-weapon.jpg)

- **What:** The staff's head alight as it swings into a Burrback, flame trailing off it.
- **Where:** Dewfall Meadow (60, 70); a flame taken onto the staff, a Burrback 3 m ahead.
- **Why:** A brazier's flame rides on the weapon and burns what it hits (src/game/player.ts, takeFlame()).

## The Woodsman's Axe

![The Woodsman's Axe](axe.jpg)

- **What:** The hero with the axe out, two thornhounds coming at him across the grass.
- **Where:** Dewfall Meadow (60, 70); two level 18 Thornhounds 2.5 m ahead.
- **Why:** A slower melee weapon, from level 4 (src/data/roster.ts, WEAPONS.axe).

## A greatsword heavy

![A greatsword heavy](greatsword-heavy.jpg)

- **What:** The greatsword heavy landing on a Tor Ram, a big 412 off it.
- **Where:** Dewfall Meadow (60, 70); two Tor Rams ahead; the heavy held 0.5 s and let go.
- **Why:** Heavies charge while held and lunge (src/game/player.ts, the heavy).

## The Hedger's Billhooks

![The Hedger's Billhooks](billhooks.jpg)

- **What:** The hero with a hook in each hand cutting at a Barrow Bogle at his side.
- **Where:** Dewfall Meadow (60, 70); two Barrow Bogles 2.5 m ahead.
- **Why:** A pair of quick hooks, the last melee weapon, from level 15.

## The Ember Sling

![The Ember Sling](sling.jpg)

- **What:** First person over the drawn sling, the crosshair on the mosslings ahead.
- **Where:** Dewfall Meadow (60, 70); the sling drawn in first person, two Mosslings 10 m ahead, one shot loosed.
- **Why:** Ranged weapons go first person (src/game/camera.ts, fp).

## The Cinder Kettle

![The Cinder Kettle](kettle.jpg)

- **What:** First person over the kettle, two cobbles close in front.
- **Where:** Giant's Quarry floor (160, -128); the kettle drawn, two Cobbles 6 m ahead, sprayed.
- **Why:** A short-range spray of hot cinders (src/data/roster.ts, WEAPONS.kettle).

## A longbow shot

![A longbow shot](longbow-shot.jpg)

- **What:** First person over the longbow, the crosshair just under the crow's name plate.
- **Where:** Beacon Ridge (-100, -130); the longbow drawn, a Gale Crow 14 m ahead, a full draw loosed.
- **Why:** Hold to draw, let go to loose (src/data/roster.ts, WEAPONS.longbow).

## The dodge roll

![The dodge roll](dodge.jpg)

- **What:** The hero rolling aside, the ram coming in behind.
- **Where:** Dewfall Meadow (60, 70); a Tor Ram charging; the dodge tapped with the stick held right.
- **Why:** Every attack can be rolled through (src/game/player.ts, the roll).

## Mosslings and a Burrback (L1-3)

![Mosslings and a Burrback (L1-3)](mossling-burrback.jpg)

- **What:** A mossling and a burrback at the hero's side, their names and levels over them.
- **Where:** Dewfall Meadow (60, 70). Spawned at their band, set on the hero.
- **Why:** The meadow's pack ambushers and the curl-up roller (src/data/roster.ts, ENEMIES).

## A Snuffer and Thornhounds (L4-6)

![A Snuffer and Thornhounds (L4-6)](snuffer-thornhound.jpg)

- **What:** A snuffer and thornhounds coming down the thicket path at the hero.
- **Where:** The Oldoak Thicket (-150, -10). Spawned at their band, set on the hero.
- **Why:** The thicket's flame thief and lunging biters.

## Gloomlings (L5-8)

![Gloomlings (L5-8)](gloomling.jpg)

- **What:** Gloomlings in a ring of orange telegraph round the hero among the glowing caps.
- **Where:** The Root Halls (-150, 50), under the hills. Spawned at their band, set on the hero.
- **Why:** The pale cave mosslings.

## A Bogtoad and Marsh Wisps (L7-9)

![A Bogtoad and Marsh Wisps (L7-9)](bogtoad-wisp.jpg)

- **What:** A bogtoad and a floating wisp, a telegraph ring on the ground round the hero.
- **Where:** Sedgemere Bog near the Stepping Stones (150, 150). Spawned at their band, set on the hero.
- **Why:** Tongue lash and hop slam; floating throwers of cold motes.

## Mudlurks (L8-11)

![Mudlurks (L8-11)](mudlurk.jpg)

- **What:** Weak: one mudlurk fills the near corner and the second is out of frame. The mudlurk's name plate over it by the drowned hall's water.
- **Where:** The Drowned Places (130, 160), under the hills. Spawned at their band, set on the hero.
- **Why:** The drowned toads that belly flop.

## A Cobble and Pebble Pelters (L10-12)

![A Cobble and Pebble Pelters (L10-12)](cobble-pelter.jpg)

- **What:** A cobble's orange slam mark sweeping round the hero, the cobble behind him.
- **Where:** Giant's Quarry floor (160, -128). Spawned at their band, set on the hero.
- **Why:** A slow heavy golem and stone throwers.

## Glowmoths (L12-15)

![Glowmoths (L12-15)](glowmoth.jpg)

- **What:** Glowmoths over the hero in the glowworm caves, an orange ring under him.
- **Where:** The Glowworm Caves (100, -104), under the hills. Spawned at their band, set on the hero.
- **Why:** Swooping flyers.

## A Tor Ram and Gale Crows (L13-15)

![A Tor Ram and Gale Crows (L13-15)](galecrow-torram.jpg)

- **What:** Weak: the foes are small at this distance. A crow over the ridge, the hero on the grass.
- **Where:** Beacon Ridge (-100, -130). Spawned at their band, set on the hero.
- **Why:** The long charger and the dive bombers.

## A Stone Warden and Barrow Bogles (L16-18)

![A Stone Warden and Barrow Bogles (L16-18)](bogle-warden.jpg)

- **What:** A Stone Warden and a Barrow Bogle on the hero, an orange sweep across the grass.
- **Where:** Staged in Dewfall Meadow (60, 70) for an open view; their home is the Barrow Downs. Spawned at their band, set on the hero.
- **Why:** Sheet ghosts with bronze blades and a walking standing stone.

## Road Bogles (L15-18)

![Road Bogles (L15-18)](roadbogle.jpg)

- **What:** A Road Bogle with its bronze blade in the King's Hall, the hero swinging back.
- **Where:** The King's Hall on the Barrow Roads (-150, 118), under the downs. Spawned at their band, set on the hero.
- **Why:** The barrow road haunters.

## Hushlings (L18-20)

![Hushlings (L18-20)](hushling.jpg)

- **What:** Two hushlings on the Long Stair either side of the hero.
- **Where:** The Long Stair (140, -36), deep under the hills. Spawned at their band, set on the hero.
- **Why:** The deep snuffers, flame thieves.

## Rares: a Goldcap Mossling and a Silverquill

![Rares: a Goldcap Mossling and a Silverquill](rares.jpg)

- **What:** The Goldcap Mossling on the hero over an orange telegraph.
- **Where:** Dewfall Meadow (60, 70). Spawned at their band, set on the hero.
- **Why:** Every kind has a rare, bigger and named (src/data/roster.ts, ENEMIES[].rare).

## Burrbeard, Eldest of the Mosslings

![Burrbeard, Eldest of the Mosslings](elite-burrbeard.jpg)

- **What:** Burrbeard's line on screen and his bar at the top, an orange mark at the hero's feet.
- **Where:** Spawned 8 m ahead and set on the hero; an elite at its own level.
- **Why:** The first gate elite, level 4. Elites and bosses take the big bar.

## Mother Brindle

![Mother Brindle](elite-brindle.jpg)

- **What:** Mother Brindle's line ("Grrr... another little lamp in my brambles") and her bar.
- **Where:** Spawned 8 m ahead and set on the hero; an elite at its own level.
- **Why:** Gate elite, thicket to bog, level 7. Elites and bosses take the big bar.

## Old Gulper, Toad of the Ford

![Old Gulper, Toad of the Ford](elite-gulper.jpg)

- **What:** Old Gulper in the ford's water, his line and his bar at the top.
- **Where:** Spawned 8 m ahead and set on the hero; an elite at its own level.
- **Why:** Gate elite at the ford, level 10. Elites and bosses take the big bar.

## Rubblejack

![Rubblejack](elite-rubblejack.jpg)

- **What:** Rubblejack's slam sweeping round the hero, his bar and line.
- **Where:** Spawned 8 m ahead and set on the hero; an elite at its own level.
- **Why:** Gate elite, quarry to ridge, level 13. Elites and bosses take the big bar.

## Jenny Greenlight, Queen of Wisps

![Jenny Greenlight, Queen of Wisps](elite-jennygreen.jpg)

- **What:** Jenny Greenlight floating over the bog, her line ("Follow me, little lamp...") and her bar.
- **Where:** Spawned 8 m ahead and set on the hero; an elite at its own level.
- **Why:** A roaming elite of the bog, level 9. Elites and bosses take the big bar.

## Stormcaller

![Stormcaller](elite-stormcaller.jpg)

- **What:** Stormcaller diving over the ridge, an orange strike mark on the grass, his bar.
- **Where:** Spawned 8 m ahead and set on the hero; an elite at its own level.
- **Why:** A roaming elite of the ridge, level 15. Elites and bosses take the big bar.

## The Long Man

![The Long Man](elite-longman.jpg)

- **What:** The Long Man among the standing stones, his line and bar.
- **Where:** Spawned 8 m ahead and set on the hero; an elite at its own level.
- **Why:** A roaming elite of the downs, level 18. Elites and bosses take the big bar.

## Moonmother

![Moonmother](elite-moonmother.jpg)

- **What:** Moonmother over the glowing caves, her sweep across the floor, her bar.
- **Where:** Spawned 8 m ahead and set on the hero; an elite at its own level.
- **Why:** A roaming elite of the glowworm caves, level 15. Elites and bosses take the big bar.

## The Foreman, Who Never Finished

![The Foreman, Who Never Finished](boss-foreman.jpg)

- **What:** The Foreman towering over the hero, an orange sweep round him, his line ("No visitors on site!") and bar.
- **Where:** Spawned 8 m ahead and set on the hero; a boss at its own level.
- **Why:** The giant's boss, level 14 (src/game/giantclimb.ts). Elites and bosses take the big bar.

## The Sleeper King

![The Sleeper King](boss-sleeperking.jpg)

- **What:** Weak: the Sleeper King is off frame in the barrow's warm light. His line ("Who rattles the door of the Great Barrow?") and his bar.
- **Where:** Spawned 8 m ahead and set on the hero; a boss at its own level.
- **Why:** The barrow's boss, level 18. Elites and bosses take the big bar.

## Old Hush, the Last Snuffer

![Old Hush, the Last Snuffer](boss-oldhush.jpg)

- **What:** Old Hush in the grey cold, his line ("Shh... little lamp") and his bar.
- **Where:** Spawned 8 m ahead and set on the hero; a boss at its own level.
- **Why:** The final boss at the Cold Hearth, level 20. Elites and bosses take the big bar.

## The Thorn Queen

![The Thorn Queen](boss-thornqueen.jpg)

- **What:** The Thorn Queen's line and bar at the Thornring, its heart-fire burning by the hero.
- **Where:** Spawned 8 m ahead and set on the hero; a boss at its own level.
- **Why:** The Thornring's endgame, level 20. Elites and bosses take the big bar.
