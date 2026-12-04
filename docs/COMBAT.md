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
| Glowmoth     | Hovers; spores; dive, then drops  | Roll the dive; hit it low |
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
| 1-3   | 12/12      | 7.8   | 30%         | 12/12      | 10.0 | 8%   |
| 4-6   | 12/12      | 12.5  | 36%         | 12/12      | 9.2  | 6%   |
| 7-9   | 14/18      | 54.0  | 50%         | 18/18      | 12.9 | 10%  |
| 10-12 | 14/18      | 52.7  | 65%         | 18/18      | 11.3 | 7%   |
| 13-15 | 2/18       | 162.9 | 97%         | 18/18      | 14.3 | 13%  |
| 16-18 | 15/18      | 48.2  | 73%         | 18/18      | 16.8 | 16%  |
| 19-20 | 5/6        | 54.5  | 76%         | 6/6        | 17.7 | 8%   |

(Measured after a heavy and a skill stopped counting their poise twice; the
thornhound's poise went from 2 to 1.4 to keep its pounce worth answering.)

## Every weapon (weapons.test.ts)

The same bots and bands with each kit. The axe, the greatsword, the kettle
and the longbow (both with the staff) keep every band fair. Billhooks did
not: fast and short, they out-cut a heavy through a hard hide. Their reach
went from 1.8 to 2.0 m and the Cross Cut from 2.0x (stagger 24) to 2.4x
(stagger 32). That fixed the barrows (16-18). Then quick snips began to
glance off a shut hide (they keep 40% of what a hide lets through), and the
answer bot with a fast blade cuts an open foe with lights instead of a
heavy. Against the toads a masher now loses 61% (was 35%). Still short: on
the thicket mashing is as quick as the answer (11.1 s against 10.8 s), and
on the bog a masher wins 15 of 18 losing 43%, under the half the rule asks.
The answer wins every fight there with under half the harm.

Now a fast blade dulls on an unbroken chain into a foe that is not open
(world.ts `snip*`): blows under 0.75 s apart are one chain, the first
three cut in full, the fourth keeps 60% and each after it 25%. A blow into
an open foe (a wind-up spent, a guard broken) cuts in full and starts the
chain again, and so does any pause. The answer bot's numbers do not move
to the tenth of a second, because it never cuts three into a shut foe
without a break; only the masher pays. The test no longer lets any kit off.

| Billhooks band     | Masher, before   | Masher, now      | Answer         |
|--------------------|------------------|------------------|----------------|
| 4-6, time          | 11.4 s           | 18.1 s           | 10.3 s         |
| 4-6, answer/masher | 0.90             | 0.57             | (rule: < 0.9)  |
| 7-9, won and lost  | 18 of 18, 42%    | 14 of 18, 51%    | 18 of 18, 10%  |

| Kit        | Answer lost, worst band | Masher lost, 7-9 | Bands fully fair |
|------------|-------------------------|------------------|------------------|
| axe        | 26% (16-18)             | 63%              | all              |
| greatsword | 19% (16-18, 19-20)      | 69%              | all              |
| billhooks  | 20% (16-18)             | 51%              | all              |
| kettle     | 14% (13-15)             | 50%              | all              |
| longbow    | 16% (16-18)             | 50%              | all              |

## Fair elites (elites.test.ts)

- Every field elite leashes home and heals to full when the hero runs.
- A roaming elite's aggro radius does not reach a road. A gate elite holds
  its own road and no other.
- No level 1-3 quest objective, and no trial start or finish, lies inside
  any elite's aggro radius (plus 3 m).

## One fight at a time (camps.ts, camps.test.ts)

A level 1 playtester killed two mosslings, then a burrback camp 16 m away
noticed them and finished them. Packs already called only their own camp;
the burrbacks saw the hero for themselves. Now:

- A hero busy with one camp is noticed by another only within 6 m, and
  never by a foe more than two levels above them.
- A gate elite more than one level above the hero waits until they come
  within 6 m. By real input a fresh hero was twice taken by Burrbeard
  (level 4) on the walk between the second and third mossling camps.
- Starter camps (level 1 to 3) keep an edge gap of the larger notice range
  plus 6 m. Five meadow camps moved 3 to 6 m.
- No bog camp holds more than four toads. The two camps of five (one of
  them killed a level 8 hero near (209, 108)) now have four.

The test walks a level 1 hero up to every starter camp and drags the fight
10 m toward its nearest neighbour: on the old meadow, with the rule off, 7
of 15 camps woke a neighbour; now none do. By real input on a fresh save, a
level 1 hero walked from the Hollow gate through the first three mossling
camps (13 kills, 10 HP lost, level 2 at the third), and only those camps
ever noticed them.

## Old Hush, a fight you choose (hush.test.ts)

- The rest brazier `hush_rest` before the ring heals in full when lit or
  when its flame is taken, and is the respawn fire, even after the hearth
  is lit mid-fight (the real game woke the hero by the hearth, inside his
  ring, until the wake was handed to the brazier). It stands at (130, 29)
  on the Cold Hearth floor: 30 m from the hearth (100, 32), outside the 27 m
  wake ring, and 34 m from where he rises (100, 45), outside his cloak.
- His big blow, the hush-lunge, winds up for 1.4 s on a marked lane.
- With every fire near him out he is cloaked: blows do 30%.
- Light the hearth: 3 s wide open (double damage), and he stays bare while
  it burns. Once lit it holds 30 s against snuffers, 30 s longer for each
  time it has gone out (30, 60, 90 s). When it gives, two snuffers walk to
  it. Hit them (a hit pulls a snuffer off for 8 s) or the hearth goes out.
  He never snuffs a fire from afar.
- No more than three of his little ones (hushlings and snuffers) are about
  at once, whatever calls them.
- After his ring (hushwave, and deephush in the last phase) he stands
  spent for 2.2 s (`HUSH.spent`, the ring's recover): open to double
  damage whether the ring caught the hero or not, with the stars over his
  head. That is the time to step in (CRITIC-R1 W5). The creature anim
  input carries `spent`, 1 as the window opens and falling to 0 as it
  shuts; until a pose is drawn for it, the window borrows the stagger
  slump.
- Health 2.9x (was 2.7x before the spent window, 2.35x before that), blows
  0.7x (hush.ts). A level-20 bot in quest gear
  (staff, sling, flame, 3 honey cakes, 2 tarts) with human limits wins in 3 to
  5 minutes; one that never lights the hearth loses; a masher dies in 35 s.

Why the hold: by real input the hearth went out 8 times in one fight, one
spell went 87 s without a hit landed, and two of three fights were lost.
Twelve bot fights (seeds 1 to 12), before and after:

| Twelve bot fights        | Before (part two) | After        |
|--------------------------|-------------------|--------------|
| Won                      | 12                | 11           |
| Time to win              | 189 to 317 s      | 196 to 313 s |
| Hearth put out, per bout | 0 to 11, median 4 | 0 to 2       |
| His adds about at once   | up to 7           | up to 3      |
| Longest spell, no answer | 5.2 s             | 6.3 s        |

With only the old rules and the instant-relight hole closed, 4 of 12 died
and the hearth went out up to 15 times. "No answer" is the longest spell
with no foe in the open within 8 m and no blow winding up at the hero;
hush.test.ts holds it under 15 s, and the snuffs at 3 or fewer, in every
fight. A snuff in his ring makes him look again at once, so relighting
within half a second still counts as a new light (window and hold). A
snuffer about to put a fire out makes him look first too, so a fire lit a
frame before a second keeper's blow lands already holds (the hold test
once saw two snuffs 0.1 s apart).

### The keepers set out as the window shuts (ROUND-1-CHECK Borrow 5)

The item check timed the first snuffer to go for the hearth at 31.43 s
after it was lit on desktop and 30.96 s on the phone: the keepers waited
out the 30 s hold, so a lit hearth bought half a minute with nothing
coming for it. Now they are called as the 3 s window shuts (`keeperT`:
the window and 0.5 s) and walk at the hearth at once, a fire that still
holds included. While it holds they stand guard 3.5 m off it, facing it
(`keeperWait`), and put it out when it gives unless the hero pulls them
off. A keeper picks its fire the moment it is up, and two keepers'
snuffs on one frame count once. hush.test.ts holds it: a keeper is on
its way within 3 s of the window, both stand by the fire, and the fire
is still lit a second before the hold gives.

By real input, desktop 1440x900, the fight driver (staff, sling, the
flame, the hearth relit from the rest brazier), eight fights a build:

| Build                    | Won    | Time to win  | First keeper at it |
|--------------------------|--------|--------------|--------------------|
| Before (5763475)         | 1 of 8 | 117 s        | 30.9 to 36.2 s     |
| Now                      | 4 of 8 | 109 to 130 s | 3.55 to 3.93 s     |

"First keeper at it" is from the light to the first snuffer to take the
hearth as its fire: now 0.55 to 0.93 s after the window shuts. The last
measure (six of eight, 106 to 190 s) was on an older build; the losses
on both builds here are early (49 to 96 s) and in 8 of 11 the driver ate
nothing, so they are not the keepers. Twelve bot fights: 12 of 12 won,
160 to 233 s, against 171 to 232 s before. The phone driver walks with
keys, which the touch layout does not take, so the phone fights were not
run; the phone's keeper timing is with problem 57 below.

## A pack is a crowd (world.ts, pack.test.ts)

The third blind pass saw stair hushlings advance in step and wind up as
one body (A5), and could not pick the next attacker out of the pile (M7).

- Each foe walks in at its own pace, up to 8% either side of its kind's
  (`TUNING.paceSpread`), taken from its uid, not the fight's dice. Within
  3 m of its preferred distance (`paceNear`) it moves like the rest, so the
  close fight is unchanged.
- Each foe's walk cycle starts at its own place (a golden-angle step per
  uid, foes.ts), so no two feet land together.
- A foe's first windup of a fight waits until 0.4 s after the last windup
  of a foe it overlaps on screen (`windupGap`): seen from the hero, with
  the camera behind them, its body within 1.5 m of the other's line of
  sight (`windupNear`, `overlapsFrom`). A boss, a foe's own combo, and a
  snuff are never held.

Why only overlapping foes and only the first blow: holding every windup
0.4 s apart moved the speed and harm rules in skills.test.ts and
weapons.test.ts. The answer bot has fewer free windows to swing when
blows come one after another, and a thornhound fight is won by punishing
lunges, so later lunges mean a later win. Over 40 seeds the band 4 to 6
answer bot takes 0.90 of the masher's time with this rule, as before it
(0.906; the rule asks under 0.9 on its six seeds). Holding every windup
gave 0.96. The roadbogle at 17 with a greatsword costs the answer bot 39%
of its health over 30 seeds (34% before), with no death.

### Who strikes next (M7)

With two or more foes on the hero (within 14 m), one is marked over its
head on both layouts: a red `!` while it winds up, an amber mark while its
blow is due. `CombatWorld.nextStriker()` picks it:

- a foe winding up comes first, the one whose blow lands soonest;
- else the foe whose next blow is due soonest, with a plan or within 2 m
  of its preferred distance;
- the mark stays put unless a new windup starts or another foe is 0.35 s
  sooner (`strikerHold`), so it moves a few times a fight, not every frame.

For a drawn mark: `nextStriker()` returns `{ enemy, winding, inS }` every
frame (null with fewer than two foes); `inS` is seconds until the blow
lands while winding, or until the windup is due. The plain tag is drawn in
foes.ts after the name tags.

### Anim hooks for drawing (animhooks.ts, animhooks.test.ts)

foes.ts puts three values on each creature's anim input every frame:

| Field   | Value                                       | For         |
|---------|---------------------------------------------|-------------|
| `lunge` | 0 to 1 through a leap or lunge windup       | W4 throat   |
|         | (toad hop, hound pounce), else 0            |             |
| `spent` | 1 as a spent window opens, to 0 as it shuts | W5 recovery |
|         | (Old Hush after his ring), else 0           |             |
| `rise`  | 0 to 1 over the spent window's last 0.5 s   | W5 head up  |
|         | (`RISE_SECONDS`), else 0                    |             |
| `next`  | 1 next to strike and winding up, 0.5 while  | M7 mark     |
|         | its blow is due, else 0                     |             |

They are not yet in `CreatureAnim` (src/art/creatures.ts); add them there
when a pose reads them.

## The Snuffer Hunt: caught in the act (snuffhunt.test.ts)

The third blind pass found the hunts near the Hollow all asked for a body
count (W6). The Snuffer Hunt now asks for three snuffers caught in the
act: a blow that lands while a snuffer winds up to put out a fire stops
it (the fire stays lit), and the world sends `snuffStopped` with the fire.
The sim counts these (`snuffsStopped`, saved), and each catch before the
last says where: "Caught a snuffer at the Gate Brazier! 1 of 3 for the
Snuffer Hunt." Kills no longer count toward it. Any named fire will do:
the snuffer raid on the Gate Brazier is the sure place, but the raid
stops once its happening is done. Two wild camps sit within the 24 m a
snuffer looks for a fire (`snuffSeek`): by the Thicket-edge Brazier
(21.8 m) and the Downs Wall Brazier (21.5 m). The reward is that of
twelve kills, as before. The economy playthrough catches one snuffer in
four. Only the hunt's own kind counts: a hushling struck as it reaches
for a stair lantern does not (the first hand check counted three).

By real input (desktop) the driver struck a snuffer reaching for the
Gate Brazier: "Caught a snuffer at the Gate Brazier! 1 of 3 for the
Snuffer Hunt." The board's card reads "Catch three in the act ... 0/3".

## Third pass asks, by hand (desktop 1440x900, phone 402x874)

- A5: four level-19 hushlings on the Long Stair, by real input: their
  first windups came 0.45 s apart (26.60, 27.05, 27.50 s).
- M7: the mark stood over one foe in 46% of frames on the stair (red 612,
  amber 967 frames) and 37% on the phone against three mosslings. It
  reads, but it is small; a drawn mark should replace the tag.
- A3: every landed blow held its contact pose (10 of 10 on the stair, 8
  of 8 on the phone); misses held nothing.
- W5: in a hand fight he rang 8 times; the hero was open to him for
  18.1 s (8 x 2.2 s) and landed 23 blows in those windows. Hand fights on
  this build: 2 won (104, 117 s) and 4 lost (87 to 100 s) with the window
  and 2.9x; with both undone in the page, 1 won (106 s) and 1 not won in
  247 s. The losses are not from the window; the bots win 12 of 12.
- M10: measured above. Real handset speakers not tried.

### Old Hush by hand, eight fresh runs on HEAD (1e4357d)

The lead asked why the driver won 2 of 6. Eight fresh real-input runs
(desktop, level 20, story gear: staff, sling, kiln 0, 60 s a light), each
hit on the hero logged with its source, its attack and where the hero
stood (a ring, a lunge lane, an add's crossfire):

| Run | Result | Time  | Snuffs | Top hit | Ate | Note                     |
|-----|--------|-------|--------|---------|-----|--------------------------|
| 1   | won    | 190 s | 1      | 17%     | 3   | 13 add bolts             |
| 2   | won    | 149 s | 1      | 17%     | 5   | his bolts 7 times        |
| 3   | won    | 117 s | 0      | 9%      | 1   |                          |
| 4   | won    | 127 s | 3      | 17%     | 3   | 14 add bolts             |
| 5   | won    | 146 s | 1      | 17%     | 1   |                          |
| 6   | won    | 106 s | 0      | 13%     | 2   |                          |
| 7   | lost   | 228 s | 3      | 17%     | 4   | him at 6%: rings, lunge  |
| 8   | lost   | 97 s  | 0      | 17%     | 0   | him at 29%; never ate    |

Six of eight won (75%), in 106 to 190 s (median 137 s); no hit took more
than 17% of full health (the hush-lunge on its lane). Run 7 fell to three
deep-hush rings and two lunges in the last 30 s with him at 6%; run 8 to
a ring at 97 s with food left in the pack, uneaten. Nothing points at one
attack or at tonight's changes, so the 2 of 6 before was the driver's
noise and nothing was retuned. The most harm came from the hushlings'
bolts (a third of all hits) rather than from him.

By real input (keys and mouse on the desktop view, a level 20 hero in
story gear: staff, sling, kiln 0, 60 s a light), three fights with the
hold and the cap at health 2.35x were all won, in 122, 123 and 154 s, with
the hearth put out 0, 2 and 1 times. No spell went past 10.3 s without a
hit landed, or 9.4 s without a foe in reach or a blow to answer. The hand
reads every tell the moment it shows, so health went up to 2.7x to put a
careful player nearer 3 minutes; a fourth fight at 2.7x was won in 149 s
with the hearth never put out (11.3 s the longest without a hit landed).

The spent window cut the bots' wins from 196 to 313 s to 135 to 231 s at
2.7x (12 seeds); at 2.9x they win in 171 to 232 s, all 12.

## The ring warning over the fire and the score (M10)

The blind pass could not tell whether Old Hush's ring warning can be
picked out on handset speakers. His ring windup played `snuffer_hiss`:
noise near 3.4 kHz, in the band of a fire's crackle. No fire loop plays
at the hearth (the `fire` loop exists but nothing starts it); in the fight
the cue competes with the score (music bus) and the cave drone (ambience).

Now a ring windup (hushwave, deephush) plays `ring_warn`: a triangle tone
pulsing at 8 Hz that climbs from 880 to 1320 Hz over 1.3 s, with a quiet
octave above. The score ducks to 0.25 (12 dB down) for the windup and
0.2 s more (`AudioEngine.duckMusic`).

Measured in the real game (desktop, 48 kHz): analysers on the effects
bus, the ambience bus and the music after its duck, by Old Hush at the
Cold Hearth, boss music playing, 1.4 s windows (0.8 s for the hiss), dBFS.
Above 400 Hz is roughly what a handset speaker plays.

| Window           | Bus      | RMS   | Centroid | 0.7-1.5 kHz | Above 400 |
|------------------|----------|-------|----------|-------------|-----------|
| Fight, no cue    | music    | -21.0 | 282 Hz   | -37.5       | -37.0     |
|                  | ambience | -31.5 | 96 Hz    | -79.3       | -67.1     |
| Old hiss, 15 m   | effects  | -58.8 | 3606 Hz  | -84.8       | -67.7     |
|                  | music    | -21.3 | 468 Hz   | -47.7       | -36.0     |
| ring_warn, 15 m  | effects  | -30.8 | 1230 Hz  | -39.5       | -39.0     |
| (music ducked)   | music    | -30.8 | 491 Hz   | -57.9       | -45.4     |
|                  | ambience | -31.1 | 90 Hz    | -79.4       | -67.0     |

So above 400 Hz the old hiss sat 31 dB under the score; `ring_warn` sits
6 to 8 dB over the score and ambience together, and 8 to 18 dB over them
in its own band (two runs). Its centroid, 1.2 kHz, is apart from the
score (0.3 to 0.5 kHz), the drone (0.1 kHz) and the old hiss (3.6 kHz).
In a natural 45 s fight all four hushwave windups played it and ducked
the score. Not verified: real handset speakers.

The hearth now crackles while it burns: foes.ts starts the `fire` loop at
the Cold Hearth when it is lit and stops it when it is snuffed (looked at
every 0.5 s), at full loop volume (`HEARTH_FIRE_VOLUME`). Measured on the
effects bus, the fire above 400 Hz is -45.9 dBFS 3 m from the hearth and
-51.4 at 10 m; the ring cue from 15 m is -37.4. So the fire sits 8.5 dB
under the cue at its loudest, 14 dB at 10 m, and 15 dB under it in the
cue's own band (0.7 to 1.5 kHz).

## In the real game (desktop 1440x900, phone 402x874)

Fought by real keys, mouse and touch; scenes set by script. Held up:

- Meadow pack (band 2): cleared, 32 of 120 lost; lights 13 to 18.
- Bog pack of three toads (band 8): three tokens, three attack at once.
  Answering (roll the hop, hit it open) left 144 of 240; open blows did
  62 (light) and 98 (heavy) against 31 shut.
- Hard hide: a light into a shut toad or bogle does 11 to 17 (block).
- Mist: an unlit staff does 17 to a wisp, a lit one 53 plus burns.
- Bogle: lights draw two ripostes in 37 s; a heavy breaks the guard and
  the fight ends in 7 s.
- Brindle: tells read, open after a missed pounce (120 heavy), leashes
  home and heals to 874 of 874.
- Old Hush: lost twice, won once by real input (about 100 s of fighting).

Changed because of it:

- Blows that leave a foe open on a miss now draw their lane (see Tells).
- The hero woke by the hearth, inside his ring, after lighting it; the
  wake now goes to the Last Rest Brazier while it burns.
- Snuffers never put out a rest fire.
- Tips: a hard hide, mist, a riposte and an open foe each get one tip
  (combat/lessons.ts, src/ui/tips.ts).

## Flyers come down after every attack (world.ts, world.test.ts)

PLAYTHROUGH-R1 problem 30: glowmoths shed spores from 2.5 to 5 m up and 6 m
off; an axe landed 1 blow in 56 clicks and two moth packs killed a level 11
hero in 6 and 13 s. Only a dive, a swoop or a dip ever brought a flyer into
reach; spores, gusts, motes, feathers and the Moonmoth's ring never did.

- After any attack that hurts, a flyer drops to 1.2 m (`flyerSettle`, or
  the attack's own settle) and comes in to 0.8 m of the hero (`flyerNear`)
  at 6 m/s or its own speed if faster (`flyerDart`). It stays there 1.6 s
  (`flyerOpen`) in its recover, open to a full blow, then climbs again. A
  dive the hero rolled ends metres past him: it comes back in too.
- Not after a move that hurts nothing (a blink), and not when a follow-up
  is the window (a wisp's mote is followed by its dip).
- world.test.ts holds every flying kind, a pack of four with a rare: after
  each attack (or its follow-up) a standing staff swung at it lands at
  least 9 times in 10, and a hero with a melee weapon and no sling wins a
  glowmoth pack of three every time, losing under a third.
- The wisp, now in reach after its fan of motes, was no longer worth
  mashing against (band 7-9 lost 36%, the rule wants half). It attacks
  more often (pace 0.8 to 0.6) and each mote of the fan hits 1.0x (was
  0.75x): the masher loses 61% to a wisp pack, the answer 3%.

Standing hero, share of attacks with a window in staff reach (sim, 4
seeds, a pack of four with a rare):

| Flyer    | Attack   | Before | After   |
|----------|----------|--------|---------|
| Glowmoth | Spores   | 0/60   | 48/48   |
| Glowmoth | Moonring | 0/7    | 2/2     |
| Galecrow | Gust     | 0/58   | 42/42   |
| Galecrow | Feathers | 0/16   | 9/9     |
| Wisp     | Motes    | 0/42   | 46/46   |

Harm to a hero who never moves, per second of a pack of four with a rare:
glowmoths 12.9% before, 10.4% after; galecrows 7.0%, 5.4%; wisps 5.0%,
4.3%. A flyer that comes in strikes less often.

The answer bot with a melee weapon and no sling, six seeds, glowmoths on
level (14), share of health lost per fight:

| Weapon, pack | Before: won, lost | After: won, lost |
|--------------|-------------------|------------------|
| Staff, 3     | 6/6, 31%          | 6/6, 7%          |
| Staff, 4     | 6/6, 35%          | 6/6, 9%          |
| Axe, 3       | 6/6, 45%          | 6/6, 16%         |
| Axe, 4       | 5/6, 59%          | 6/6, 18%         |

The band rule holds: the masher still loses a glowmoth or galecrow pack
(96% and 77% of health), the answer with a sling loses 2% and 4%. The
pack's blows: the dive hits 11 to 14% of a level 11 to 13 hero, a spore
cloud tick 3 to 4%, under the 25% rule.

By real input, desktop 1440x900, axe, hero level 13, a camp of four level
13 glowmoths (one a Moonmoth) under the Glowworm Sky at (84, -104), the
driver waits for a moth to come down instead of swinging under it, 120 s:

| Build  | Moths killed per run | Blows landed | Spores in reach |
|--------|----------------------|--------------|-----------------|
| Before | 1, 3, 1              | 4, 9, 3      | 0 of 30         |
| After  | 4 (in 11 s), 3, 3    | 10, 11, 10   | 14 of 14        |

On the phone (402x874, touch buttons), two runs after: the camp cleared
in 22 s with 10 blows landed, and a death in 22 s with one moth down (the
driver stood in the spore clouds). Every window came in reach, 33 of 33.

## A foe going home (world.ts, giantclimb.ts)

PLAYTHROUGH-R1 problem 35: the Open Palm's Stone Warden stood in "return"
at (151.3, 238.5, -157.1), whole and unhittable, so the palm never
cleared. Its plinth is on the sleeve steps, 20 m off the landing; the
landing sets anyone who strays more than 12 m from its middle back on it,
so each step home put it back on the palm. Reproduced on the old build at
(151.7, 238.5, -156.7).

- The giant's landings now set each foe back toward its own post: a
  warden whose plinth is off the landing keeps 18 m of its plinth.
- A foe going home that gets no nearer for 2.5 s (`returnStuck`: a wall,
  a drop, the world setting it back) gives up the way, makes where it
  stands its home, and fights the hero if he is about; otherwise it rests
  there whole. world.test.ts holds both: one walks home and is whole, one
  set back each step is fighting and hittable within 4 s.

## The Foreman: his health, and falling off his crown (world.ts)

PLAYTHROUGH-R1 problem 36: the Foreman has 10,699 health at level 14
(Grindle 5,644 at 10), and each of three falls off the crown found him
whole again.

His health is a boss's 22x on a cobble's 1.7x (the stone shell), so in
light staff blows of an on-level hero at the story's tier he is the
longest of the dungeon bosses. But the shell turns light blows until a
heavy or a miss opens him, and the answer is to open him, so the fight
itself is the shortest of the three. Bot fights, the answer bot with
human limits (staff or axe at the story's tier, sling, flame, three
pasties), six seeds:

| Boss         | Level | Health | Light blows | Staff, won | Axe, won   |
|--------------|-------|--------|-------------|------------|------------|
| Grindle      | 10    | 5,644  | 123         | 5/6, 97 s  | 4/6, 74 s  |
| The Foreman  | 14    | 10,699 | 161         | 6/6, 77 s  | 6/6, 80 s  |
| Sleeper King | 18    | 9,362  | 104         | 6/6, 98 s  | 1/6, 147 s |

By hand he fell in 70 s without rolling. His health is within the band
of the other two by the time and the harm it costs, so it stays.

Falling off: his lair takes him off the map when the hero is 30 m below
(trials.ts), and that made him whole. Now a boss taken off mid-fight while
the hero lives keeps his wounds and phase for five minutes
(`woundsKeep`); a death resets him as before. By real input, desktop: the
Foreman at 5,884 of 10,699, the hero put at the boots and back on the
crown: whole again before, 5,884 now.

## Food per chapter (watch items 19 and 20)

PLAYTHROUGH-R1 problem 20: ten pasties went in the Drowned Places and ten
under the Glowworm Sky; problem 19: at level 8 with a +0 staff. Health
comes back between fights, so food is spent only inside one. Measured with
the answer bot made more careless (reacts in 0.35 s, misses one roll in
three, eats a pasty, half of health, below 45%), a +0 weapon, no sling,
eight seeds per row, pasties eaten per camp fought:

| Camp (the chapter's own)       | Hero | Staff, before | Staff | Axe  |
|--------------------------------|------|---------------|-------|------|
| 3 mudlurks, level 8 (Drowned)  | 8    | 0             | 0     | 0    |
| 4 mudlurks, level 9            | 8    | 0.75          | 0.75  | 0.75 |
| 4 mudlurks, level 10           | 9    | 0.75          | 0.75  | 0.63 |
| 3 glowmoths, level 12 (Sky)    | 11   | 0.88          | 0     | 0.38 |
| 4 glowmoths, level 12          | 11   | 1.38          | 0     | 0.25 |
| 4 glowmoths, level 13          | 12   | 1.25          | 0.13  | 0.25 |

"Before" is the build before the flyer change (5584203); the moth camps
then also ran out the clock 2 to 5 times in 8.

- The Drowned Places: eight mudlurk camps on the road, about five or six
  pasties for a player who misses one roll in three, more one who misses
  more or comes under-levelled. Ten by hand at level 8 with a +0 staff is
  at the careless end but within what the chapter is built for: as
  designed.
- Under the Glowworm Sky the ten came from problem 30, moths a melee hero
  could not reach. With flyers in reach after every attack the nine moth
  camps should cost about two to four. Not as designed before; as
  designed now.

## An edge mark before every blow from off the screen (blowclock.ts)

ROUND-1-CHECK Borrow 1 asked for an edge mark at least 0.6 s before every
blow from a foe off the screen. The marks showed only while a foe wound
up, from a lead of 0.6 s, and went at the end of the wind-up: a lunge's
run, a shot's flight and a quick wind-up (a mossling's 0.45 s) landed
with no mark up, and some never had one.

- The time a blow has left (`blowLeft`) now runs to where it lands: the
  wind-up, a leap's flight, a lunge's run to the hero, a shot's flight
  from where it is thrown. A shot already in the air is marked from where
  it is (`shotLeft`). fightcam.ts draws from these; `WARN` is
  `EDGE_LEAD`, 0.65 s.
- A blow with a wind-up under 0.65 s from a foe off the screen waits out
  the rest of the lead before its wind-up runs (world.ts `startAttack`):
  it stands in the wind-up's first pose with the mark already up. On the
  screen nothing changes.
- blowclock.test.ts: a pack of three of every kind 6 m behind the hero,
  the lens never seeing them, two seeds of 40 s: every blow that lands
  has a mark up at least 0.6 s before it.

By real input, a pack of three behind the hero at level 8, 30 s a run.
"Warned" is how long before the blow the hero had, without a gap, a mark
at the edge or the foe on the screen; blows from foes off the screen as
their wind-up began:

| Build, layout          | Thornhounds         | Mosslings           |
|------------------------|---------------------|---------------------|
| Before, desktop        | 4 of 7 under 0.6 s  | 3 of 5 under 0.6 s  |
| Before, phone          | 6 of 8 under 0.6 s  | 9 of 11 under 0.6 s |
| Now, desktop           | 0 of 4 (0.66-0.68)  | 0 of 5 (0.66-0.70)  |
| Now, phone             | 0 of 8 (0.66-1.40)  | 0 of 6 (0.66-1.13)  |

The fault was the timing, not the drawing.

## Boss health: how long each main boss lasts (bosspace.ts)

PLAYTHROUGH-R1 problems 36 and 41: the Foreman fell in 70 s by hand, the
Sleeper King took about six minutes. Each main boss's health is now set
in one table from how long he should last against the hero who comes to
him: the level between his chapter's opening and the next one's, with
the staff at the tier the story gives by then (a tier every four
levels, a kiln tier every six). His pool is the seconds times what that
hero takes off him a second: the light staff blow (base hit, tier, power
and the level gap) times the boss's pace, light blows' worth a second
his fight lets land (his openings, armour, cloak, the fire he fears),
measured with the answer bot.

| Boss         | Lv | Hero | Pace | Seconds | Health, was | Health  |
|--------------|----|------|------|---------|-------------|---------|
| Grindle      | 10 | 9    | 1.3  | 90      | 5,644       | 4,539   |
| The Foreman  | 14 | 13   | 2.2  | 110     | 10,699      | 13,928  |
| Sleeper King | 18 | 15   | 1.35 | 110     | 9,362       | 1,676   |
| Old Hush     | 20 | 20   | 2.63 | 100     | 28,188      | 28,194  |

bosspace.test.ts holds every pool at 90 to 180 s of its hero's expected
damage a second, and plays each fight with the answer bot to keep the
paces honest (within a quarter). Eight bot fights each at the table's
hero, staff, sling, the flame, three pasties:

| Boss         | Won, was | Time, was         | Won now | Time now     |
|--------------|----------|-------------------|---------|--------------|
| Grindle      | 3 of 8   | 99 to 112 s       | 3 of 8  | 98 to 120 s  |
| The Foreman  | 8 of 8   | 77 to 95 s        | 8 of 8  | 97 to 120 s  |
| Sleeper King | 0 of 8   | dies, 59 to 152 s | 2 of 8  | 106 to 110 s |
| Old Hush     | 8 of 8   | 62 to 144 s       | 8 of 8  | the same     |

By hand the Foreman's 70 s at 10,699 becomes about 90 s, and the
Sleeper King at level 15 now needs 6,503 where he had 9,362. His fight
is still lost more often than won at 15, three levels under him: he and
his road-wardens hit hard enough to kill the hero in 60 to 120 s
whatever his health. That is his level (18, the Barrow's 17) against a
chapter that opens at 14, not his pool; it is for the lead (his level,
or his blows). Grindle at level 9 is the same at one level under.

## A beacon hold's foes stand on its floor (encounters.ts)

PLAYTHROUGH-R1 problem 48: the Giant's Head beacon's mist snuffers
floated at y 284 over his crown (its floor 280) and one fell to the pit
floor (192); none could be hit, so the hold never ended. The hold is on
the crown, a deck in the air, and its spawn ring (15 m) runs past the
deck's edge: there the ground the fight is given (giantclimb.ts) finds
nothing within 7 m and answers the height it was asked from, so a foe
put there hung in the air where it was put.

- A hold's foe now comes up only where it could walk from the hold's
  centre on the hold's own floor (`holdFloor`): every half-metre step no
  steeper than a foe can climb, and the floor under each a real one
  (asked from two heights it answers the same). If its place on the ring
  is not, the nearest bearing either side that is, then closer in.
- It keeps to the ring (its `pen`, the ring and 1 m): no step out past
  it, no drop off a ledge, and a flyer is set back on its edge. A
  snuffer a hold's foe calls keeps the same pen.
- holds.test.ts walks all four beacons' waves on the real ground (the
  land, and the Giant's colliders under the crown), three seeds each:
  every foe comes up on the hold's floor inside the ring, and keeps to
  it while it fights. On the old placement the quarry's first wave came
  up at y 284.5 with no floor under it.

By real input, desktop, level 17 (billhooks, the chapter's level), the
Mistfall staged and the hero put on the crown: all three waves came up
on the crown's floor (y 280) and stayed on it, every foe in reach, none
floating and none fallen. With health kept above 85% by script (as the
play-through's god mode) the hold ended: "The beacon is yours". Without
it the hero died in wave 2 at 17 and in wave 3 at 20: the waves took
1,138 health at 17 (snuffers 698, hushlings 234, the cobble 106, the
pelters 100), and with rolls on the driver rolled off the crown's edge
(it has no lip, problem 36). The hold's weight at 17 is a watch item.

The phone play-through's quarry hold (docs/PLAYTHROUGH-PHONE-R1.md: eight
of 16 foes moved by hand from y 284.5 onto the crown) ran on 42114a5,
four minutes before this fix (127b04b); y 284.5 is the old placement's
own mark. One way into the air was left after it: a blink (the
hushlings', 6 m from the hero) asked the ground once at 3 m over the
hero, and off the crown the ground answers that very height, so the
check "within 3 m of the hero" passed and the hushling stood 3 m over
the drop (of 480 blinks round a hero at the crown's edge, ones at y 283).
A blink now asks twice and takes only a floor that answers the same;
a hold's foe also needs a walk on the floor from the hero to the spot
(`floorWalk`, the same walk a spawn needs from the hold's centre).
holds.test.ts adds both: every spawn of every hold, six seeds, has a
floor within 0.3 m under it and a walk to it from the hero's place,
and every blink lands on the crown.

By real input on HEAD with this (desktop, level 18, health kept up by
script): all 16 quarry foes came up at y 280 (one at 280.4, on the
stair head's kerb), the floor under every walking foe was sampled
every 0.2 s (4,066 samples) and the hold ended, "The beacon is yours".
The ridge's two positions the phone run gave stand on the land there
(407.72 and 401.21 under 407.75 and 401.15), not in the air.

## No foe enters the Hollow (world.ts, safe.test.ts)

PLAYTHROUGH-R1 problem 52: a Tor Ram followed the hero into the Hollow,
the safe place, to (7.4, -7.9). The game now tells the fight where the
safe place is (`safe`: the Hollow's 38 m round, on the land, foes.ts):

- No foe sets foot in it: whatever would move one in (a step, a shove,
  a leap, a dive, a lunge) it stops at the edge.
- With the hero in it the leash breaks: a foe fighting him walks home,
  and none takes him up from outside.
- A hold's own foes (the snuffer raid on the Gate Brazier, which is in
  the Hollow) still fight in it.

safe.test.ts: for six kinds (Tor Ram, thornhound, bog toad, glowmoth,
mossling, pelter), three seeds, a pack chasing the hero as he walks in
never stands in the round and is back home after; four thornhounds at
the edge land nothing on a hero just inside it; a raid's snuffer still
hits him there.

By real input, three level 12 Tor Rams homed 12 m outside the Hollow's
edge (so their 34 m leash reaches well into it) chase the hero, who walks
in with W on desktop and the stick on the phone (three runs): the rams
came to 38.0 m from its middle and no nearer, landed nothing once he was
in, and were back by their home within 15 s.

The Snuffer Raid (happenings.ts) is a hold: its foes have a pen and
fight on at the Gate Brazier. When it starts (the first time the hero
comes within 26 m of the lit Gate Brazier) is happenings.ts, not this.

## Old Hush keeps to the hearth's light (world.ts `lightPen`)

PLAYTHROUGH-R1 problem 57: his blink and his hush-lunge carried the
fight north out of the Cold Hearth's 30 m ring, and the first by-hand
fight died there, him cloaked at 30%. His blinks were kept 20 m from
where he rose, 13 m north of the hearth, so they could land 33 m from
it; a lunge ran on past the hero.

Now while a lit fire bares a cloaked boss he keeps to its light: his
walk and his lunges stop 2 m inside his cloak's radius round that fire
(`lightEdge`, 28 m for Old Hush), and his blinks land 3 m further in
again (`lightBlink`), never on top of the hero. With the hearth out he
roams as before. The hero can still walk out of the light; Hush follows
to its edge and no further.

In the bot sim with the hero at the ring's north edge (four places,
four seeds, 240 s each, kept lit), Hush stood out of the ring 13 to 25%
of the time and as far as 33 m before; now never, 28 m at most.
hush.test.ts holds it for every blink and lunge. Twelve bot fights in
quest gear: 12 of 12 won, 160 to 307 s (160 to 233 before); the
quest-gear person bot's eight are the same fights as before to the
second.

The keepers on the phone (402x874 touch, Borrow 5): Old Hush woken by
real taps, the hearth lit beside him, three times: the first keeper
took the hearth as its fire 3.58, 3.67 and 3.92 s after the light, as
on desktop.

By real input, desktop, the fight driver, eight fights on the build
with the light kept, against the eight of Borrow 5 just before:

| Build                    | Won    | Time to win  | Losses at          |
|--------------------------|--------|--------------|--------------------|
| Before (Borrow 5)        | 4 of 8 | 109 to 130 s | 49 to 96 s         |
| Light kept               | 3 of 8 | 109 to 154 s | 54 to 90 s         |

So he is no easier. Every loss is the driver worn
down by his ring and grasp (none of the eight ate); none came from a
fight that had drifted.
Sampled every 2 s over the eight, he stood at most 27.4 m from the
hearth while it burned (286 samples), never past its 28 m edge.

## Every main boss, the driver eating (ROUND-1 items 1 and 2)

The by-hand counts above came from a fight driver that never ate. It now
uses the food hand as a player does: under half health with food on the
button (the count the HUD shows), when no blow lands in the next 0.3 s,
by the 1 key. Each boss is staged as the story leaves the hero who comes
to him: the table's level, the staff at the story's tier and kiln tier,
the sling, a flame taken at the lair's mouth (and again at the lair's
fire where there is one), and three of what that chapter drops for food:
mushroom pasties (half of health) before level 14, blackberry tarts
(seven tenths) from it. Desktop 1440x900, real keys and mouse, eight
fights a row; a fight still going at 300 s counts as lost.

At HEAD (1393832) as it was:

| Boss          | Hero, gear     | Won    | Win time  | Losses at          |
|---------------|----------------|--------|-----------|--------------------|
| Grindle       | 9, staff +2    | 1 of 7 | 147 s     | 82 to 107 s        |
| The Foreman   | 13, staff +3   | 2 of 5 | 123, 135  | 77, 120; 294 (cap) |
| Sleeper King  | 15, staff +3   | 0 of 8 |           | 61 to 159 s        |
| Old Hush      | 20, staff +5   | 7 of 8 | 75 to 159 | 288 s              |

Grindle's eighth fight ended with him back asleep, the driver knocked off
his quay; three more Foreman fights ended with the driver rolled off the
crown's west lip (lane G's 78494f0 now stops a roll short of a drop in a
boss fight). Every lost fight ate all three. The King's blows did it:
his grave cleave took 41% of a level-15 hero, his lantern beam 30%, his
slash 24%, and his road-wardens (level 17, two every 28 s) the rest.

What changed (bosspace.ts table, bosses.ts, underpop.ts):

- Grindle: his blows at 0.65 and his pool at 90 s of the bot's pace
  (4,539, was 5,547). Measured at 0.75 with 110 s (0 of 3) and 0.7 with
  125 s (0 of 3) as well; those were stopped early.
- The Sleeper King: his blows at 0.6; his road-wardens at level 16 and
  every 40 s, not his 17 every 28; and his pool from what a hand lands.
  The driver took 13 to 16 points a second off him and a hand by touch
  on a phone 15.6 (6,503 in 416 s, 18 road-wardens drawn): a fifth of the
  bot's. The table keeps the bot's pace (1.35, which bosspace.test.ts
  holds) and a new `hand` share, 0.21, so his pool is 110 s of a hand's
  (1,676, was 6,503).
- The King's Hall: its two packs by his lair are three road bogles at 17,
  not four at 18. At 18, four of them cost a level-14 hero 72% of his
  health with the answer bot and 87% careless (each pack, back to back
  before the King); three at 17 cost 30% and 49%. The band's 18 is the
  south crypt's, off the road.

| Boss          | Setting                  | Won    | Win time   | Losses at  |
|---------------|--------------------------|--------|------------|------------|
| Grindle       | blows 0.65, 90 s         | 5 of 8 | 58 to 74   | 137 to 182 |
| Sleeper King  | blows 0.6, hand 0.21     | 6 of 8 | 48 to 86   | 73, 136    |
| Sleeper King  | blows 0.6, 90 s, no hand | 0 of 2 |            | 200; 293   |
| The Foreman   | as at HEAD               | 7 of 8 | 102 to 132 | 68         |

The Foreman is left as he was. Measured again on a build with lane G's
78494f0 (a roll stops short of a big drop while a boss is on the bar),
none of the driver's rolls went over the west lip; he won seven of eight
in 102 to 132 s, and the one loss was the driver walked off the crown's
edge at 68 s with the Foreman at 70%. The Boss health table above now
reads Grindle 4,539 (90 s) and the Sleeper King 1,676 (a hand's pace).

What a hero of the chapter meets in the Great Barrow: with the main line
alone he arrives at 14 (49cf56e) and leaves at 16. The road's packs are
three road bogles at 15, 15, 16 and 16, each costing a quarter of his
health with the answer bot and two fifths careless; the south crypt's
three at 18 are a detour. The King's Hall then had two packs of four at
18 within 25 m of the King, which is where the play-through's four deaths
were; those are now three at 17.

Still to prove: Grindle's fights are short when he stays at the quay
(58 to 74 s) and long when he surfaces away and the hand chases him
(137 to 182 s), so no pool puts both in 90 to 130 s. The King's wins
(48 to 86 s) rest on two hands' pace; a slower hand meets a longer
fight. Old Hush at
the chapter's full gear (kiln 3) and with tarts falls in 75 to 159 s,
four of seven wins under 80 s: quicker than the 90 s floor, left as it
is.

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

The hero's contact pose (A3): when a melee blow lands on anything, the
swing clock in player.ts stands still for `CONTACT_HOLD` (2 frames at
60 fps) after the hit-pause ends, so the staff stays on the foe a beat
before it follows through; the swing's step forward waits too. A swing
that hits nothing holds nothing. The hit-pause plays at 4% speed, so the
hold is spent after it (`swingClock`, weight.test.ts). The bots keep
their own swing timing, so the balance tests do not see the hold.
