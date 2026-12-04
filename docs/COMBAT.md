# Combat

The rules of a fight, as data and code under `src/game/combat/`. Everything
here is held by a test; the test is named after each part.

## The hero, by level

Health is 100 + 20 per level after the first. A staff blow at tier 0 (quest
gear, no upgrades) does 10 + 3 per level after the first. Upgrades add 12% a
tier; a lit weapon adds 15% (+7% a kiln level).

| Level | Health | Staff blow | Level | Health | Staff blow |
|-------|--------|------------|-------|--------|------------|
| 1     | 100    | 10         | 13    | 340    | 46         |
| 3     | 140    | 16         | 15    | 380    | 52         |
| 5     | 180    | 22         | 18    | 440    | 61         |
| 8     | 240    | 31         | 20    | 480    | 67         |
| 10    | 280    | 37         |       |        |            |

## Tells (tells.test.ts)

Every attack in the game is checked:

- Wind-up at least 0.45 s; 0.6 s for an elite or a boss; 0.8 s for a heavy
  or area blow (a slam, a ring, a lob, a beam, a marked or armoured move, or
  one that hits for 1.3x or more); 1.4 s for a boss's big blow.
- One blow from a same-level normal or rare foe takes at most 25% of the
  hero's health; from an elite or boss, at most 45%.
- No elite's chain of blows kills a hero one level below it from full.
- Every blow that leaves its foe open on a miss is marked on the ground:
  in the real game a hound pouncing from the screen's edge is read by its
  lane, not its pose (the thornhound pounce, glowmoth dive and galecrow
  swoop gained lanes; the dive's wind-up went from 0.7 to 0.8 s).

## A skill asked by each kind (skills.test.ts)

Rules used: a hard hide (light blows and their poise do a share until the foe
is open), a big blow that misses leaves its foe open (double damage and
poise), a heavy that breaks a guard leaves it open, mist turns unlit blows,
bogles riposte a turned blow, packs press with a third attacker from level 7.

| Kind         | What it does                      | What beats it             |
|--------------|-----------------------------------|---------------------------|
| Mossling     | Nips; a pack pounces (0.8 s tell) | Lights. Roll the pounce   |
| Burrback     | Curls and rolls, armoured         | Roll aside, hit it dizzy  |
| Snuffer      | Walks to fires and snuffs; mist   | Carried flame; hit it     |
| Thornhound   | Circles, then pounces (0.8 s)     | Roll pounce, heavy it     |
| Gloomling    | Swarms; the pack flashes (0.9 s)  | Circular skill; roll out  |
| Bogtoad      | Hard hide; tongue pull; hop slam  | Roll the hop, heavy it    |
| Marsh wisp   | Hovers high; motes; fan of motes  | Sling; flame; staff dips  |
| Mudlurk      | Hide; surfaces under you, marked  | Step off, heavy it open   |
| Cobble       | Stone shell turns lights; slams   | Heavy; punish a miss      |
| Pelter       | Keeps away, runs fast, pelts      | Sling                     |
| Glowmoth     | Hovers out of reach; spores; dive | Sling; roll the dive      |
| Gale crow    | High flier; gusts; swoops         | Sling; roll the swoop     |
| Tor ram      | Long marked charge, armoured      | Sidestep; hit it open     |
| Barrow bogle | Blade turns lights and ripostes   | Heavy breaks its guard    |
| Stone warden | Sleeps; stone hide; ring slam     | Roll the slam, heavy it   |
| Road bogle   | Bogle with a lantern beam; feints | Heavy; step out of beam   |
| Hushling     | Under-hill kin: mist, drains      | Flame; roll the grasp     |

Proof: two headless heroes with the same kit (staff, sling, a carried
flame) fight an on-level pack of three of each kind, six seeds each. The
masher swings lights at the nearest foe. The answer bot reacts 250 ms late,
misses one dodge in five and uses the answers above. Time counts a lost
fight as 180 s.

| Band  | Masher won | Time  | Health lost | Answer won | Time | Lost |
|-------|------------|-------|-------------|------------|------|------|
| 1-3   | 12/12      | 7.9   | 30%         | 12/12      | 9.9  | 6%   |
| 4-6   | 12/12      | 11.0  | 31%         | 12/12      | 9.3  | 3%   |
| 7-9   | 14/18      | 54.4  | 52%         | 18/18      | 10.6 | 9%   |
| 10-12 | 14/18      | 53.3  | 64%         | 18/18      | 11.1 | 7%   |
| 13-15 | 2/18       | 162.9 | 97%         | 18/18      | 14.1 | 11%  |
| 16-18 | 16/18      | 40.0  | 69%         | 18/18      | 14.1 | 16%  |
| 19-20 | 6/6        | 28.3  | 62%         | 6/6        | 17.2 | 12%  |

## Fair elites (elites.test.ts)

- Every field elite leashes home and heals to full when the hero runs.
- A roaming elite's aggro radius does not reach a road. A gate elite holds
  its own road and no other.
- No level 1-3 quest objective, and no trial start or finish, lies inside
  any elite's aggro radius (plus 3 m).

## Old Hush, a fight you choose (hush.test.ts)

- The rest brazier `hush_rest` before the ring heals in full when lit or
  when its flame is taken, and is the respawn fire, even after the hearth
  is lit mid-fight (the real game woke the hero by the hearth, inside his
  ring, until the wake was handed to the brazier). It stands at (130, 29)
  on the Cold Hearth floor: 30 m from the hearth (100, 32), outside the 27 m
  wake ring, and 34 m from where he rises (100, 45), outside his cloak.
- His big blow, the hush-lunge, winds up for 1.4 s on a marked lane.
- With every fire near him out he is cloaked: blows do 30%.
- Light the hearth: 3 s wide open (double damage), then two snuffers walk to
  the hearth. Hit them (a hit pulls a snuffer off for 8 s) or the hearth
  goes out. He never snuffs a fire from afar.
- Health 2.35x, blows 0.7x (hush.ts). A level-20 bot in quest gear (staff,
  sling, flame, 3 honey cakes, 2 tarts) with human limits wins in about 3 to
  4 minutes; one that never lights the hearth loses; a masher dies in 35 s.

## Hit weight (weight.ts, weight.test.ts)

Every landed blow carries a strength and a suggested hit-pause in ms.

| Event       | Field    | Values                                         |
|-------------|----------|------------------------------------------------|
| enemyHit    | strength | kill, stagger, block, heavy, light             |
| enemyHit    | pause    | light 50, ranged light 20, heavy 90, block 35  |
|             |          | stagger 120, kill 80 / 110 / 180 / 260 by tier |
| enemyHit    | dirX/Z   | the way the blow pushed, unit, planar          |
| enemyHit    | through  | (in weight.ts) under 60% of the blow reads as  |
|             |          | block: a hide, a cloak, rolling armour         |
| playerHit   | strength | heavy (over 13% of health, or marked), light   |
| playerHit   | pause    | heavy 90, light 45                             |
| playerHit   | knockX/Z | the shove on the hero, m/s                     |

Burn ticks come through enemyHit as light with pause 0 (or kill). Other
events the game can draw from: windup, struck, playerDodged, enemyDied,
markerShown, phase, bark.
