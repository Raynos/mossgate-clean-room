# Combat

Weapons, skills, the flame on a weapon, every enemy kind, the elites and the bosses. The hero is not shielded (each still is a second or two into its fight, and the shooter logs the hero's lowest health) and the camera is held; enemies are spawned where the shot needs them, at their own level.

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

<a href="staff-combo-p.jpg"><img src="staff-combo-p.jpg" height="180" alt="The staff's three-blow chain, portrait 402x874"></a> <a href="staff-combo-l.jpg"><img src="staff-combo-l.jpg" height="180" alt="The staff's three-blow chain, landscape 874x402"></a> <a href="staff-combo-d.jpg"><img src="staff-combo-d.jpg" height="180" alt="The staff's three-blow chain, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The hero swinging the staff into a mossling, its name plate and health over it, sparks off the blow.
- **Where:** Dewfall Meadow (60, 70); two level 18 Mosslings 2.5 m ahead; the attack tapped three times.
- **Why:** Light attacks chain; the third is the big one (src/game/player.ts, the combo).

## Burning Arc

<a href="burning-arc-p.jpg"><img src="burning-arc-p.jpg" height="180" alt="Burning Arc, portrait 402x874"></a> <a href="burning-arc-l.jpg"><img src="burning-arc-l.jpg" height="180" alt="Burning Arc, landscape 874x402"></a> <a href="burning-arc-d.jpg"><img src="burning-arc-d.jpg" height="180" alt="Burning Arc, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A ring of fire spun round the hero by the staff, the mosslings inside it.
- **Where:** Dewfall Meadow (60, 70); three Mosslings round the hero; the skill button.
- **Why:** The staff's skill spins its flame in a ring (src/data/roster.ts, WEAPONS.staff).

## The flame on the staff

<a href="flame-on-weapon-p.jpg"><img src="flame-on-weapon-p.jpg" height="180" alt="The flame on the staff, portrait 402x874"></a> <a href="flame-on-weapon-l.jpg"><img src="flame-on-weapon-l.jpg" height="180" alt="The flame on the staff, landscape 874x402"></a> <a href="flame-on-weapon-d.jpg"><img src="flame-on-weapon-d.jpg" height="180" alt="The flame on the staff, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The staff's head alight as it swings into a Burrback, flame trailing off it.
- **Where:** Dewfall Meadow (60, 70); a flame taken onto the staff, a Burrback 3 m ahead.
- **Why:** A brazier's flame rides on the weapon and burns what it hits (src/game/player.ts, takeFlame()).

## The Woodsman's Axe

<a href="axe-p.jpg"><img src="axe-p.jpg" height="180" alt="The Woodsman's Axe, portrait 402x874"></a> <a href="axe-l.jpg"><img src="axe-l.jpg" height="180" alt="The Woodsman's Axe, landscape 874x402"></a> <a href="axe-d.jpg"><img src="axe-d.jpg" height="180" alt="The Woodsman's Axe, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The hero with the axe out, two thornhounds coming at him across the grass.
- **Where:** Dewfall Meadow (60, 70); two level 18 Thornhounds 2.5 m ahead.
- **Why:** A slower melee weapon, from level 4 (src/data/roster.ts, WEAPONS.axe).

## A greatsword heavy

<a href="greatsword-heavy-p.jpg"><img src="greatsword-heavy-p.jpg" height="180" alt="A greatsword heavy, portrait 402x874"></a> <a href="greatsword-heavy-l.jpg"><img src="greatsword-heavy-l.jpg" height="180" alt="A greatsword heavy, landscape 874x402"></a> <a href="greatsword-heavy-d.jpg"><img src="greatsword-heavy-d.jpg" height="180" alt="A greatsword heavy, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The greatsword heavy landing on a Tor Ram, a big 412 off it.
- **Where:** Dewfall Meadow (60, 70); two Tor Rams ahead; the heavy held 0.5 s and let go.
- **Why:** Heavies charge while held and lunge (src/game/player.ts, the heavy).

## The Hedger's Billhooks

<a href="billhooks-p.jpg"><img src="billhooks-p.jpg" height="180" alt="The Hedger's Billhooks, portrait 402x874"></a> <a href="billhooks-l.jpg"><img src="billhooks-l.jpg" height="180" alt="The Hedger's Billhooks, landscape 874x402"></a> <a href="billhooks-d.jpg"><img src="billhooks-d.jpg" height="180" alt="The Hedger's Billhooks, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The hero with a hook in each hand cutting at a Barrow Bogle at his side.
- **Where:** Dewfall Meadow (60, 70); two Barrow Bogles 2.5 m ahead. The landscape take stands the lens further back and higher, so the bogles clear the health bar.
- **Why:** A pair of quick hooks, the last melee weapon, from level 15.

## The Ember Sling

<a href="sling-p.jpg"><img src="sling-p.jpg" height="180" alt="The Ember Sling, portrait 402x874"></a> <a href="sling-l.jpg"><img src="sling-l.jpg" height="180" alt="The Ember Sling, landscape 874x402"></a> <a href="sling-d.jpg"><img src="sling-d.jpg" height="180" alt="The Ember Sling, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** First person over the drawn sling, the crosshair on the mosslings ahead.
- **Where:** Dewfall Meadow (60, 70); the sling drawn in first person, two Mosslings 4 m ahead, one shot loosed.
- **Why:** Ranged weapons go first person (src/game/camera.ts, fp).

## The Cinder Kettle

<a href="kettle-p.jpg"><img src="kettle-p.jpg" height="180" alt="The Cinder Kettle, portrait 402x874"></a> <a href="kettle-l.jpg"><img src="kettle-l.jpg" height="180" alt="The Cinder Kettle, landscape 874x402"></a> <a href="kettle-d.jpg"><img src="kettle-d.jpg" height="180" alt="The Cinder Kettle, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** First person over the kettle, two cobbles close in front.
- **Where:** Giant's Quarry floor (160, -128); the kettle drawn, two Cobbles 6 m ahead, sprayed.
- **Why:** A short-range spray of hot cinders (src/data/roster.ts, WEAPONS.kettle).

## A longbow shot

<a href="longbow-shot-p.jpg"><img src="longbow-shot-p.jpg" height="180" alt="A longbow shot, portrait 402x874"></a> <a href="longbow-shot-l.jpg"><img src="longbow-shot-l.jpg" height="180" alt="A longbow shot, landscape 874x402"></a> <a href="longbow-shot-d.jpg"><img src="longbow-shot-d.jpg" height="180" alt="A longbow shot, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** First person over the longbow, the crosshair just under the crow's name plate.
- **Where:** Beacon Ridge (-100, -130); the longbow drawn, a Gale Crow 14 m ahead, a full draw loosed.
- **Why:** Hold to draw, let go to loose (src/data/roster.ts, WEAPONS.longbow).

## The dodge roll

<a href="dodge-p.jpg"><img src="dodge-p.jpg" height="180" alt="The dodge roll, portrait 402x874"></a> <a href="dodge-l.jpg"><img src="dodge-l.jpg" height="180" alt="The dodge roll, landscape 874x402"></a> <a href="dodge-d.jpg"><img src="dodge-d.jpg" height="180" alt="The dodge roll, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The hero rolling aside, the ram coming in behind.
- **Where:** Dewfall Meadow (60, 70); a Tor Ram charging; the dodge tapped with the stick held right.
- **Why:** Every attack can be rolled through (src/game/player.ts, the roll).

## Mosslings and a Burrback (L1-3)

<a href="mossling-burrback-p.jpg"><img src="mossling-burrback-p.jpg" height="180" alt="Mosslings and a Burrback (L1-3), portrait 402x874"></a> <a href="mossling-burrback-l.jpg"><img src="mossling-burrback-l.jpg" height="180" alt="Mosslings and a Burrback (L1-3), landscape 874x402"></a> <a href="mossling-burrback-d.jpg"><img src="mossling-burrback-d.jpg" height="180" alt="Mosslings and a Burrback (L1-3), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A mossling and a burrback at the hero's side, their names and levels over them.
- **Where:** Dewfall Meadow (60, 70). Spawned at their band, set on the hero.
- **Why:** The meadow's pack ambushers and the curl-up roller (src/data/roster.ts, ENEMIES).

## A Snuffer and Thornhounds (L4-6)

<a href="snuffer-thornhound-p.jpg"><img src="snuffer-thornhound-p.jpg" height="180" alt="A Snuffer and Thornhounds (L4-6), portrait 402x874"></a> <a href="snuffer-thornhound-l.jpg"><img src="snuffer-thornhound-l.jpg" height="180" alt="A Snuffer and Thornhounds (L4-6), landscape 874x402"></a> <a href="snuffer-thornhound-d.jpg"><img src="snuffer-thornhound-d.jpg" height="180" alt="A Snuffer and Thornhounds (L4-6), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A snuffer and thornhounds coming down the thicket path at the hero.
- **Where:** The Oldoak Thicket (-150, -10). Spawned at their band, set on the hero.
- **Why:** The thicket's flame thief and lunging biters.

## Gloomlings (L5-8)

<a href="gloomling-p.jpg"><img src="gloomling-p.jpg" height="180" alt="Gloomlings (L5-8), portrait 402x874"></a> <a href="gloomling-l.jpg"><img src="gloomling-l.jpg" height="180" alt="Gloomlings (L5-8), landscape 874x402"></a> <a href="gloomling-d.jpg"><img src="gloomling-d.jpg" height="180" alt="Gloomlings (L5-8), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Gloomlings in a ring of orange telegraph round the hero among the glowing caps.
- **Where:** The Root Halls (-150, 50), under the hills. Spawned at their band, set on the hero.
- **Why:** The pale cave mosslings.

## A Bogtoad and Marsh Wisps (L7-9)

<a href="bogtoad-wisp-p.jpg"><img src="bogtoad-wisp-p.jpg" height="180" alt="A Bogtoad and Marsh Wisps (L7-9), portrait 402x874"></a> <a href="bogtoad-wisp-l.jpg"><img src="bogtoad-wisp-l.jpg" height="180" alt="A Bogtoad and Marsh Wisps (L7-9), landscape 874x402"></a> <a href="bogtoad-wisp-d.jpg"><img src="bogtoad-wisp-d.jpg" height="180" alt="A Bogtoad and Marsh Wisps (L7-9), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A bogtoad and a floating wisp, a telegraph ring on the ground round the hero.
- **Where:** Sedgemere Bog near the Stepping Stones (150, 150). Spawned at their band, set on the hero.
- **Why:** Tongue lash and hop slam; floating throwers of cold motes.

## Mudlurks (L8-11)

<a href="mudlurk-p.jpg"><img src="mudlurk-p.jpg" height="180" alt="Mudlurks (L8-11), portrait 402x874"></a> <a href="mudlurk-l.jpg"><img src="mudlurk-l.jpg" height="180" alt="Mudlurks (L8-11), landscape 874x402"></a> <a href="mudlurk-d.jpg"><img src="mudlurk-d.jpg" height="180" alt="Mudlurks (L8-11), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Weak: no mudlurk shows; they are down in the mud, and in portrait the lens sits close against the hall wall. The hero swings his staff at the drowned hall's water (a 67); in landscape and desktop the orange ring of a belly flop lies on the floor behind him, and on desktop the mudlurk's bar is at the top.
- **Where:** The Drowned Places (130, 160), under the hills. Spawned at their band, set on the hero.
- **Why:** The drowned toads that belly flop.

## A Cobble and Pebble Pelters (L10-12)

<a href="cobble-pelter-p.jpg"><img src="cobble-pelter-p.jpg" height="180" alt="A Cobble and Pebble Pelters (L10-12), portrait 402x874"></a> <a href="cobble-pelter-l.jpg"><img src="cobble-pelter-l.jpg" height="180" alt="A Cobble and Pebble Pelters (L10-12), landscape 874x402"></a> <a href="cobble-pelter-d.jpg"><img src="cobble-pelter-d.jpg" height="180" alt="A Cobble and Pebble Pelters (L10-12), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A cobble's orange slam mark sweeping round the hero, the cobble behind him.
- **Where:** Giant's Quarry floor (160, -128). Spawned at their band, set on the hero.
- **Why:** A slow heavy golem and stone throwers.

## Glowmoths (L12-15)

<a href="glowmoth-p.jpg"><img src="glowmoth-p.jpg" height="180" alt="Glowmoths (L12-15), portrait 402x874"></a> <a href="glowmoth-l.jpg"><img src="glowmoth-l.jpg" height="180" alt="Glowmoths (L12-15), landscape 874x402"></a> <a href="glowmoth-d.jpg"><img src="glowmoth-d.jpg" height="180" alt="Glowmoths (L12-15), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Glowmoths over the hero in the glowworm caves, an orange ring under him.
- **Where:** The Glowworm Caves (100, -104), under the hills. Spawned at their band, set on the hero.
- **Why:** Swooping flyers.

## A Tor Ram and Gale Crows (L13-15)

<a href="galecrow-torram-p.jpg"><img src="galecrow-torram-p.jpg" height="180" alt="A Tor Ram and Gale Crows (L13-15), portrait 402x874"></a> <a href="galecrow-torram-l.jpg"><img src="galecrow-torram-l.jpg" height="180" alt="A Tor Ram and Gale Crows (L13-15), landscape 874x402"></a> <a href="galecrow-torram-d.jpg"><img src="galecrow-torram-d.jpg" height="180" alt="A Tor Ram and Gale Crows (L13-15), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Weak: the foes are small at this distance. A crow over the ridge, the hero on the grass.
- **Where:** Beacon Ridge (-100, -130). Spawned at their band, set on the hero.
- **Why:** The long charger and the dive bombers.

## A Stone Warden and Barrow Bogles (L16-18)

<a href="bogle-warden-p.jpg"><img src="bogle-warden-p.jpg" height="180" alt="A Stone Warden and Barrow Bogles (L16-18), portrait 402x874"></a> <a href="bogle-warden-l.jpg"><img src="bogle-warden-l.jpg" height="180" alt="A Stone Warden and Barrow Bogles (L16-18), landscape 874x402"></a> <a href="bogle-warden-d.jpg"><img src="bogle-warden-d.jpg" height="180" alt="A Stone Warden and Barrow Bogles (L16-18), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A Stone Warden and a Barrow Bogle on the hero, an orange sweep across the grass.
- **Where:** Staged in Dewfall Meadow (60, 70) for an open view; their home is the Barrow Downs. Spawned at their band, set on the hero.
- **Why:** Sheet ghosts with bronze blades and a walking standing stone.

## Road Bogles (L15-18)

<a href="roadbogle-p.jpg"><img src="roadbogle-p.jpg" height="180" alt="Road Bogles (L15-18), portrait 402x874"></a> <a href="roadbogle-l.jpg"><img src="roadbogle-l.jpg" height="180" alt="Road Bogles (L15-18), landscape 874x402"></a> <a href="roadbogle-d.jpg"><img src="roadbogle-d.jpg" height="180" alt="Road Bogles (L15-18), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Road Bogles with their bronze blades on the hero in the King's Hall, the Sleeper King standing in the hall behind; on desktop two are on him over an orange strike line; in portrait and landscape one is at his side by the frame's lower edge, half under the buttons.
- **Where:** The King's Hall on the Barrow Roads (-150, 118), under the downs. Spawned at their band, set on the hero. The portrait and landscape takes turn the lens a long way round and stand it back, so the bogles at the hero's side are in frame.
- **Why:** The barrow road haunters.

## Hushlings (L18-20)

<a href="hushling-p.jpg"><img src="hushling-p.jpg" height="180" alt="Hushlings (L18-20), portrait 402x874"></a> <a href="hushling-l.jpg"><img src="hushling-l.jpg" height="180" alt="Hushlings (L18-20), landscape 874x402"></a> <a href="hushling-d.jpg"><img src="hushling-d.jpg" height="180" alt="Hushlings (L18-20), desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Two hushlings on the Long Stair either side of the hero.
- **Where:** The Long Stair (140, -36), deep under the hills. Spawned at their band, set on the hero.
- **Why:** The deep snuffers, flame thieves.

## Rares: a Goldcap Mossling and a Silverquill

<a href="rares-p.jpg"><img src="rares-p.jpg" height="180" alt="Rares: a Goldcap Mossling and a Silverquill, portrait 402x874"></a> <a href="rares-l.jpg"><img src="rares-l.jpg" height="180" alt="Rares: a Goldcap Mossling and a Silverquill, landscape 874x402"></a> <a href="rares-d.jpg"><img src="rares-d.jpg" height="180" alt="Rares: a Goldcap Mossling and a Silverquill, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Goldcap Mossling on the hero over an orange telegraph.
- **Where:** Dewfall Meadow (60, 70). Spawned at their band, set on the hero.
- **Why:** Every kind has a rare, bigger and named (src/data/roster.ts, ENEMIES[].rare).

## Burrbeard, Eldest of the Mosslings

<a href="elite-burrbeard-p.jpg"><img src="elite-burrbeard-p.jpg" height="180" alt="Burrbeard, Eldest of the Mosslings, portrait 402x874"></a> <a href="elite-burrbeard-l.jpg"><img src="elite-burrbeard-l.jpg" height="180" alt="Burrbeard, Eldest of the Mosslings, landscape 874x402"></a> <a href="elite-burrbeard-d.jpg"><img src="elite-burrbeard-d.jpg" height="180" alt="Burrbeard, Eldest of the Mosslings, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Burrbeard on the hero with his bar at the top, an orange mark at the hero's feet.
- **Where:** Spawned 8 m ahead and set on the hero; an elite at its own level.
- **Why:** The first gate elite, level 4. Elites and bosses take the big bar.

## Mother Brindle

<a href="elite-brindle-p.jpg"><img src="elite-brindle-p.jpg" height="180" alt="Mother Brindle, portrait 402x874"></a> <a href="elite-brindle-l.jpg"><img src="elite-brindle-l.jpg" height="180" alt="Mother Brindle, landscape 874x402"></a> <a href="elite-brindle-d.jpg"><img src="elite-brindle-d.jpg" height="180" alt="Mother Brindle, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Mother Brindle coming at the hero through the long grass beside the thicket path, a tree house and its stair behind, "The Bramble Bitch" and her bar at the top.
- **Where:** Spawned 8 m ahead and set on the hero; an elite at its own level.
- **Why:** Gate elite, thicket to bog, level 7. Elites and bosses take the big bar.

## Old Gulper, Toad of the Ford

<a href="elite-gulper-p.jpg"><img src="elite-gulper-p.jpg" height="180" alt="Old Gulper, Toad of the Ford, portrait 402x874"></a> <a href="elite-gulper-l.jpg"><img src="elite-gulper-l.jpg" height="180" alt="Old Gulper, Toad of the Ford, landscape 874x402"></a> <a href="elite-gulper-d.jpg"><img src="elite-gulper-d.jpg" height="180" alt="Old Gulper, Toad of the Ford, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Old Gulper in the ford's water below the hero, his bar at the top.
- **Where:** Spawned 8 m ahead and set on the hero; an elite at its own level.
- **Why:** Gate elite at the ford, level 10. Elites and bosses take the big bar.

## Rubblejack

<a href="elite-rubblejack-p.jpg"><img src="elite-rubblejack-p.jpg" height="180" alt="Rubblejack, portrait 402x874"></a> <a href="elite-rubblejack-l.jpg"><img src="elite-rubblejack-l.jpg" height="180" alt="Rubblejack, landscape 874x402"></a> <a href="elite-rubblejack-d.jpg"><img src="elite-rubblejack-d.jpg" height="180" alt="Rubblejack, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rubblejack's slam sweeping round the hero, his bar at the top.
- **Where:** Spawned 8 m ahead and set on the hero; an elite at its own level.
- **Why:** Gate elite, quarry to ridge, level 13. Elites and bosses take the big bar.

## Jenny Greenlight, Queen of Wisps

<a href="elite-jennygreen-p.jpg"><img src="elite-jennygreen-p.jpg" height="180" alt="Jenny Greenlight, Queen of Wisps, portrait 402x874"></a> <a href="elite-jennygreen-l.jpg"><img src="elite-jennygreen-l.jpg" height="180" alt="Jenny Greenlight, Queen of Wisps, landscape 874x402"></a> <a href="elite-jennygreen-d.jpg"><img src="elite-jennygreen-d.jpg" height="180" alt="Jenny Greenlight, Queen of Wisps, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Jenny Greenlight floating over the bog, her bar at the top.
- **Where:** Spawned 8 m ahead and set on the hero; an elite at its own level.
- **Why:** A roaming elite of the bog, level 9. Elites and bosses take the big bar.

## Stormcaller

<a href="elite-stormcaller-p.jpg"><img src="elite-stormcaller-p.jpg" height="180" alt="Stormcaller, portrait 402x874"></a> <a href="elite-stormcaller-l.jpg"><img src="elite-stormcaller-l.jpg" height="180" alt="Stormcaller, landscape 874x402"></a> <a href="elite-stormcaller-d.jpg"><img src="elite-stormcaller-d.jpg" height="180" alt="Stormcaller, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Stormcaller diving over the ridge, an orange strike mark on the grass, his bar.
- **Where:** Spawned 8 m ahead and set on the hero; an elite at its own level.
- **Why:** A roaming elite of the ridge, level 15. Elites and bosses take the big bar.

## The Long Man

<a href="elite-longman-p.jpg"><img src="elite-longman-p.jpg" height="180" alt="The Long Man, portrait 402x874"></a> <a href="elite-longman-l.jpg"><img src="elite-longman-l.jpg" height="180" alt="The Long Man, landscape 874x402"></a> <a href="elite-longman-d.jpg"><img src="elite-longman-d.jpg" height="180" alt="The Long Man, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Long Man among the standing stones, his bar at the top.
- **Where:** Spawned 8 m ahead and set on the hero; an elite at its own level. The landscape and desktop takes turn the other way, off a line of banners that hid the hero.
- **Why:** A roaming elite of the downs, level 18. Elites and bosses take the big bar.

## Moonmother

<a href="elite-moonmother-p.jpg"><img src="elite-moonmother-p.jpg" height="180" alt="Moonmother, portrait 402x874"></a> <a href="elite-moonmother-l.jpg"><img src="elite-moonmother-l.jpg" height="180" alt="Moonmother, landscape 874x402"></a> <a href="elite-moonmother-d.jpg"><img src="elite-moonmother-d.jpg" height="180" alt="Moonmother, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Moonmother over the glowing caves, her sweep across the floor, her bar.
- **Where:** Spawned 8 m ahead and set on the hero; an elite at its own level.
- **Why:** A roaming elite of the glowworm caves, level 15. Elites and bosses take the big bar.

## The Foreman, Who Never Finished

<a href="boss-foreman-p.jpg"><img src="boss-foreman-p.jpg" height="180" alt="The Foreman, Who Never Finished, portrait 402x874"></a> <a href="boss-foreman-l.jpg"><img src="boss-foreman-l.jpg" height="180" alt="The Foreman, Who Never Finished, landscape 874x402"></a> <a href="boss-foreman-d.jpg"><img src="boss-foreman-d.jpg" height="180" alt="The Foreman, Who Never Finished, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Foreman towering over the hero among his wardens, an orange sweep round the hero, "Who Never Finished" and his bar at the top.
- **Where:** Spawned 8 m ahead and set on the hero; a boss at its own level.
- **Why:** The giant's boss, level 14 (src/game/giantclimb.ts). Elites and bosses take the big bar.

## The Sleeper King

<a href="boss-sleeperking-p.jpg"><img src="boss-sleeperking-p.jpg" height="180" alt="The Sleeper King, portrait 402x874"></a> <a href="boss-sleeperking-l.jpg"><img src="boss-sleeperking-l.jpg" height="180" alt="The Sleeper King, landscape 874x402"></a> <a href="boss-sleeperking-d.jpg"><img src="boss-sleeperking-d.jpg" height="180" alt="The Sleeper King, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Sleeper King, a crowned sheet ghost, over the hero on the hall floor with his orange sweep round them, his bar at the top; in the landscape take he stands ahead of the hero at the end of his orange strike line.
- **Where:** The King's Hall on the Barrow Roads (-150, 118), his own hall; spawned 9 m ahead and set on the hero, a boss at its own level. The landscape take looks along the hero's back from further out, so the king at his side stays in frame.
- **Why:** The barrow's boss, level 18. Elites and bosses take the big bar.

## Old Hush, the Last Snuffer

<a href="boss-oldhush-p.jpg"><img src="boss-oldhush-p.jpg" height="180" alt="Old Hush, the Last Snuffer, portrait 402x874"></a> <a href="boss-oldhush-l.jpg"><img src="boss-oldhush-l.jpg" height="180" alt="Old Hush, the Last Snuffer, landscape 874x402"></a> <a href="boss-oldhush-d.jpg"><img src="boss-oldhush-d.jpg" height="180" alt="Old Hush, the Last Snuffer, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Old Hush, a tall snuffer in a candle crown, over the hero on the Cold Hearth's grey floor, "The Last Snuffer" and his bar at the top; on desktop the log at the lower left has his lesson (light the hearth and fight him in its light).
- **Where:** Spawned 8 m ahead and set on the hero; a boss at its own level.
- **Why:** The final boss at the Cold Hearth, level 20. Elites and bosses take the big bar.

## The Thorn Queen

<a href="boss-thornqueen-p.jpg"><img src="boss-thornqueen-p.jpg" height="180" alt="The Thorn Queen, portrait 402x874"></a> <a href="boss-thornqueen-l.jpg"><img src="boss-thornqueen-l.jpg" height="180" alt="The Thorn Queen, landscape 874x402"></a> <a href="boss-thornqueen-d.jpg"><img src="boss-thornqueen-d.jpg" height="180" alt="The Thorn Queen, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Thorn Queen's bar at the Thornring, its heart-fire burning by the hero.
- **Where:** Spawned 8 m ahead and set on the hero; a boss at its own level.
- **Why:** The Thornring's endgame, level 20. Elites and bosses take the big bar.
