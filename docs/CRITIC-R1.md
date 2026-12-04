# Mossgate Hollow | independent playtest

**Overall 6.19/10.** Fourteen of 56 criteria fall below 6. The opening
quest works on desktop and touch. Getting back onto the road and seeing
who is attacking cost more play time than learning the controls.

## Ten changes that would most raise the score

1. **Put the attacker in the picture.** Light the Cold Hearth, turn
   toward the two snuffers, then try to dodge Old Hush. The boss bar
   stayed legible while the boss himself was out of frame. Give the
   lighting interaction an exit angle that includes his approach.
   See `m22boss.png` and `m25hit.png`.
2. **Give the Ford an obvious way back to the lane.** Walk from its
   bowl toward the Millrace flag. I slid below the bridge and spent
   79.5 seconds trying to make progress. From the water, frame the
   reachable ramp with a break in the bank and a post on the crest.
   See `d48bank.png` and the later retest below.
3. **Bring the bogtoads' tells above the water.** Engage the natural
   level-8 camp near (209, 108). A sweep, a health bar and reflected
   strokes were often all I could see of the melee. Keep each head,
   windup and landing readable against the surface. See `m049.png`.
4. **Make Continue honour Last Rest.** Light the rest fire and the
   Cold Hearth, leave the session near the hearth, then carry on from
   the title. I woke within striking distance and Old Hush spawned at
   full health. Use the safe checkpoint already honoured on death.
   See `r2ringcontinue.png`.
5. **Give the Long Stair room for a fight camera.** Descend from the
   well and meet the first hushlings in the sloping tunnel. A dark
   ceiling and the back of the hood filled the shot while a hostile
   bar and a direction arrow remained. Test a lower, closer camera
   against the ceiling before increasing its fight distance.
   See `m18flight.png`.
6. **Leave the final village fire in the player's hands sooner.**
   After lighting the gate fire, steer back toward Wren. The scene
   held position through about 17 seconds of attempted steering.
   A single advance or explicit skip would preserve the reveal.
   See `p14gate.png` and `p15return.png`.
7. **Draw the far hillside as carefully as the village.** Orbit at
   the Stile. Bright horizontal rectangles cross the distant slope,
   and repeated tree crowns stand out against broad uniform turf.
   Break the value transitions along the contours. See `p38orbit1.png`.
8. **Give winning and learning different course results.** Start
   archery and finish with zero hits. It declares a personal best and
   prints zero twice. Give one result with a tip on how to land the
   first shot. At the Millrace, make gold require steering through a
   meaningful choice. See `m10arch.png` and `d59finish.png`.
9. **Face a rider toward the course.** Borrow the boar from its flag
   in portrait. The crossbeam cuts across the mount and the gate's
   back faces the camera. Put the first two gates in view as the timer
   starts. See `p31loaner.png`.
10. **Show the objective the player is advancing.** On the phone,
    accept The Meadow Wakes and hit the pack at the Stile with fires
    outstanding. The tracker stays on braziers. Surface the kill
    count for a few seconds after a kill. See `p26fight25.png`.

Fresh opening runs used `20723bd`, late play used `bb3c2dc`, and
follow-up checks used `7d79a2c`. Each was an archive of a commit with
zero overlays. Evidence filenames refer to `astra/shots/`.

## Desktop field notes

Started at 19:55:54 local, fresh level 1, 1440 x 900. Enter left the
title. One click on Wren from across the pond walked into conversation.
The quest, small flame and three named braziers made sense together.
Wren's typewritten lines responded to Enter and the numbered choices.
Her brazier took up the lower half of the conversation camera (d05).
The first fire changed the roof and ground colours dramatically (d13).
The distant hill stayed almost blank. In the lit yard, taking a flame
and lighting the next brazier were distinct actions with clear prompts.
Tuft answered E at the shrine. Walking directly from the shrine to the
gate fire caught the hero against Osier's wares (d16).

All three Hollow fires lit. Wren paid 5 acorns. Granny offered two
level-1 errands and grey future ones. Dunmow opened by mouse and E.
His cheapest food cost 6. Selling one starter cake raised the purse
from 5 to 8. Buying a crumpet left 2 and put one in the pack (d37bought).
Map (d33map), journal (d30journal), bag (d31bag) and settings
(d32settings) opened. Escape from a shop returned to its owner.

In the meadow I killed two level-1 mosslings with staff and skill.
The camera looked into the sky after I drew and moved the mouse. The
red crescents still warned of attackers. Burrbacks joined the pack,
and I died and woke at the lit Stile with full health (d43). A coffer
paid 23 acorns, a tuft and a cap. The Ford lit without attracting
Old Gulper (d46ford), but its bowl sits on a steep bank. Moving toward
the mill slid me below the bridge (d48bank). A timed 32.3 s of input
and a second 47.2 s of input advanced no quest, triggered no encounter
and gave no notice. These exclude time spent reading the captures.
Eight jump-and-walk attempts gained about five metres upstream.

I got out by moving west at the top of the stream, walking north and
approaching the Millrace flag from the far side. E started the barrel.
One left and one right input earned gold at 15.67 s, six gates, level 1
to 3. No elite attacked at the landing. Reloading through the title
kept level 3, 146 acorns, five fires, two mossling kills, the medal and
the tracked chapter. The hero resumed above the Ford. Trying to walk
back uphill from that spawn kept the hero beside the bowl. Desktop
input ran from 19:55:54 to approximately 20:16. Time spent generating
art after that is excluded.

## Portrait field notes

Used a separate fresh origin at 402 x 874 CSS pixels, coarse pointer,
five-point touch capability and the automatic medium render tier.
Tap started the title at 20:32:30. A left-thumb drag walked around the
pond, the left talk prompt opened Wren, and tapping the dialogue and
Accept advanced First Light. All three braziers, Tuft, Wren's hand-in
and Dunmow worked by touch. Sold one cake, bought a crumpet. The shop
truncates its introduction and dims nearly every item after the sale
(p21buy). The purse and inventory counts are legible.

Bag, journal, map and settings all fit the viewport. The close buttons
are 44 px square. The journal detail stays readable while its list
scrolls. The default map crops the nearest neighbouring country name
at the right edge. Its legend wraps to a second line (p19map).
The book button opens five unlabelled icons near the upper left
(p17tray). The attack button is 84 px, jump, dodge and skill 60 px.
The upper-left book and upper-right map require a reach or a second
hand. Actual thumb comfort needs a handset.

The first pack took a real staff kill, dodge and skill. A cake healed
72 to 100 HP. The compact tracker showed only the light objective while
I fought the kill objective (p26fight25). After roughly 17 seconds of
steering back toward Wren during the last yard-fire sequence, my
position still read (-4.24, 28.72). A later attempt worked.
The Stile coffer paid out and the fire lit. The Boar Run lent a mount,
tracked a gate and accepted a held Give up. Retry returned me to the
start. Its timer had a clear slot, but the starting gantry cut across
the centre of the camera (p31loaner).

A second ride passed gates one through three. Releasing the thumb did
not stop the mount immediately. The physical bounty board opened on
touch and listed the hunts. No bounty was ready to claim. Four swipes
of 93 CSS pixels made almost one complete orbit at the Stile (p38orbit0
to p38orbit3). In the second view the far rock face has conspicuous
rectangular green bands. The last view puts the bowl over the hero.
One 3 s sample during the portrait meadow pass gave a median 16.7 ms
and p95 16.7 ms between animation callbacks on the host Mac.

## Midgame and finale

These encounters used commit `bb3c2dc`. I set the chapter, equipment
and starting location, then moved, aimed, fired, dodged, talked and
operated the braziers with game controls. The camps supplied their
own enemies.

- **Band 7 to 9.** Five level-8 bogtoads engaged a level-8 hero at
  (209, 108). I killed three before dying. A staff sweep was visible
  above the water while the target and its preparation disappeared
  under the bright reflection. The camp fought back appropriately.
  It was difficult to tell which direction was safe (`m049.png`).
- **Archery Green.** The timed loan weapon and reset worked. I aimed
  and released shots for a full minute, saw sparks and finished with
  zero points. The targets were distinguishable. The result taught
  me little about why my shots missed (`m05arch.png`, `m10arch.png`).
- **Lantern Market.** Walked up to Glim, opened his named trade and
  quest choices, and lit the Market Hearth. The warm caps and strings
  of lights distinguish the hub from the approach. Beneath them the
  stalls and floor repeat. The underground map communicates connections
  more clearly than the places along them (`m11market.png`,
  `m12glim.png`, `m14undermap.png`). The channel mentioned the newly
  lit hearth. On a later visit I told a joke and Hazel Thimble answered
  with a snort (`r2chatreply.png`).
- **Long Stair.** I entered at the well on foot and descended from
  height 236 to about 189. Seven hushlings had aggro near (106, -22).
  I died before the upper lamp. The tunnel was traversable. Reading the
  fight near its low ceiling was the problem (`m18flight.png`).
  Separately I staged beside each landing and lit each lantern with E.
  Each registered in the lit-fire state (`r2firstlanding.png`,
  `r2lowerlanding.png`). I did not clear the connecting flight.
- **Old Hush.** I staged at level 20 with an unupgraded staff and sling,
  both stair lamps lit, and Last Rest and the Cold Hearth unlit. Last
  Rest was safe. I lit it, took its flame, walked to the hearth and lit
  that myself. Old Hush reacted, two snuffers appeared, and no ending
  fired. With 480 HP the hero took hits of 62, healed from 232 to 348,
  and landed attacks on a boss with 22,842 starting HP. I died. I woke
  at full health near (131, 30) by Last Rest, outside the ring. The
  freely chosen approach and safe retry work. The vulnerable boss,
  the snuffers and the bowl are hard to keep in view together.
  See `m20rest.png`, `m22boss.png`, `m25hit.png`, `m27aftermath.png`.

## Checks against later commits

On `7d79a2c`, I opened Wren, Granny Teasel and Dunmow once each with E
and once each by clicking their bodies. All six opened the right
conversation. Wren and the bowl both fitted from the tested south
approach (`r2wrenkey.png`, `r2wrenclick.png`). This improves on the
opening build's pond shot. It does not test every approach to the bowl.

The stream-bank change in `1f1913b` added escape routes. In the
`7d79a2c` retest I started at the Ford (80, 112) and walked toward the
Millrace flag (134, 56) for 16 seconds. The tab stayed visible and the
game clock advanced 17 seconds. I ended at (82.7, 109.6), roughly 3.6 m
from the start, looking at a steep bank (`r2milldirect.png`). The
detour on the original build proves there is a way out. The obvious
direction remains a poor instruction for someone in the water.

I also repeated the boss checkpoint with the normal title screen.
Before leaving, the persisted position was (101.5, 75.4, 32.6), the
Cold Hearth was lit and the respawn ID was `hush_rest`. Enter on Carry
On put me at (102.4, 75.4, 32.6) beside the Cold Hearth, with Old Hush
spawning at 22,842 HP. I entered at 418 HP and was down to 170 shortly
afterward (`r2ringtitle.png`, `r2ringcontinue.png`, `r2bossawake.png`).

The starter-pack retest also improved. At level 1 with the staff in
the camp at (60, 50), I killed three mosslings, had 72 HP left and had
only one mossling on my aggro list at the end. No burrback joined that
attempt. The feed displayed one title as earned twice (`r2packend.png`).

## Defects

Each entry starts with its ID, severity and location. The following
rows give the input, outcome, expected behaviour and evidence.

| ID | Severity or field | Observation |
|----|-------------------|-------------|
| D01 | major | Cold Hearth ring |
| | Input | Light the hearth and attack while watching the |
| |  | snuffers. |
| | Actual | The boss bar appeared while its owner and tell were |
| |  | off-screen. |
| | Expected | Frame the first approach and mark the direction of |
| |  | the next blow. |
| | Evidence | m22boss.png, m25hit.png |
| D02 | major | Ford toward the Millrace |
| | Input | From the bowl, head directly for the flag, then try |
| |  | to jump out. |
| | Actual | The hero slid below the bridge. The nearest bank |
| |  | stopped forward input. |
| | Expected | Show a walkable exit from the water and a visible |
| |  | route to the mill. |
| | Evidence | d48bank.png, r2milldirect.png |
| D03 | major | Level-8 bogtoads near (209, 108) |
| | Input | Engage the pack with staff, dodge and skill at the |
| |  | waterline. |
| | Actual | Reflections covered bodies and early windups. The |
| |  | health bar floated above the bank. |
| | Expected | Show the attacking head or its tell above the water |
| |  | at melee distance. |
| | Evidence | m049.png |
| D04 | major | Last Rest, title Continue |
| | Input | Light both fires. Let position save beside the Cold |
| |  | Hearth. Return through the normal title. |
| | Actual | The saved checkpoint was Last Rest. Continue woke |
| |  | me at the Cold Hearth with Old Hush spawning. |
| | Expected | Apply the same safe-ring exception on Continue as |
| |  | after death. |
| | Evidence | r2ringcontinue.png, r2bossawake.png |
| D05 | major | Long Stair, upper flight |
| | Input | Walk down from the well until the first group |
| |  | engages. |
| | Actual | The view pressed against the ceiling. I could see |
| |  | the foe bar and an arrow over the hero's head. |
| | Expected | Keep an unobstructed view of the next several steps |
| |  | and the attacking body. |
| | Evidence | m18flight.png |
| D06 | major | First Light, gate lantern |
| | Input | Light the third fire and immediately steer toward |
| |  | Wren. |
| | Actual | The cinematic held my position through about 17 |
| |  | seconds of attempted steering. |
| | Expected | Let a movement or advance input release the camera, |
| |  | or show a skip control. |
| | Evidence | p14gate.png, p15return.png |
| D07 | minor | Stile, far hillside |
| | Input | Swipe the look area four times in portrait. |
| | Actual | One heading exposed blocky green stripes. On |
| |  | another the bowl covered the hero. |
| | Expected | Blend the hillside edges and keep the near bowl |
| |  | outside the orbit. |
| | Evidence | p38orbit1.png, p38orbit3.png |
| D08 | minor | Archery Green finish |
| | Input | Play the full 60 seconds and score zero. |
| | Actual | A personal-best notice and parallel score card |
| |  | repeated zero. |
| | Expected | Give one result, with the first medal target and an |
| |  | aiming cue. |
| | Evidence | m10arch.png |
| D09 | minor | Millrace |
| | Input | Steer once left and once right during a first run. |
| | Actual | Six gates, gold and two level-ups for little input. |
| |  | The barrel faced the camera partway through. |
| | Expected | Face the run, and reserve gold for a clean line |
| |  | that needs steering. |
| | Evidence | d57race.png, d59finish.png |
| D10 | minor | Boar Run start, portrait |
| | Input | Tap Ride at the course flag. |
| | Actual | The gantry filled the middle of the screen at the |
| |  | start of the timer. |
| | Expected | Set the opening camera behind the rider with the |
| |  | first gate visible. |
| | Evidence | p31loaner.png |
| D11 | minor | The Meadow Wakes, phone |
| | Input | Fight mosslings while the lighting objective is |
| |  | incomplete. |
| | Actual | The compact tracker kept showing light progress |
| |  | during the kill objective. |
| | Expected | Briefly promote the objective whose count just |
| |  | changed. |
| | Evidence | p26fight25.png |
| D12 | minor | Hollow region map, phone |
| | Input | Open the map near Wren and read the nearby country |
| |  | names. |
| | Actual | The right-hand neighbouring country's lettering ran |
| |  | off the canvas. |
| | Expected | Place a fully visible label when there is room, or |
| |  | use an edge label. |
| | Evidence | p19map.png |
| D13 | minor | Dunmow's shop, phone |
| | Input | Spend down to two acorns and read the first shop |
| |  | page. |
| | Actual | The introduction clipped, and disabled item names |
| |  | faded nearly into the paper. |
| | Expected | Wrap the introduction and keep names legible when |
| |  | Buy is disabled. |
| | Evidence | p21buy.png |
| D14 | minor | Wren at the pond, opening build |
| | Input | Click Wren from across the pond, then return after |
| |  | all three fires. |
| | Actual | The bowl took the lower foreground. At hand-in the |
| |  | flame filled the right half. |
| | Expected | Preserve Wren's framing from the two natural |
| |  | approach angles. |
| | Evidence | d05.png, d21.png |
| D15 | minor | Archery Green tutorial |
| | Input | Start archery with the boar unlocked and equip the |
| |  | loan weapon. |
| | Actual | The hint said to whistle up the boar underneath the |
| |  | course timer. |
| | Expected | Delay mount prompts during an activity with a |
| |  | borrowed weapon. |
| | Evidence | m05arch.png |
| D16 | minor | Hollow yard, shrine to gate |
| | Input | Walk directly toward the next fire past the market |
| |  | stand. |
| | Actual | The hero caught on the foreground stacks and needed |
| |  | to go around. |
| | Expected | Leave a shoulder-width passage along the visible |
| |  | quest route. |
| | Evidence | d16.png |
| D17 | minor | First task reward, Dunmow |
| | Input | Hand in First Light and visit the inn without |
| |  | opening a chest. |
| | Actual | The purse held five acorns. The first crumpet cost |
| |  | six, so I sold a starter cake. |
| | Expected | Let the first reward buy one food or teach selling |
| |  | at the point of need. |
| | Evidence | d28.png, d37bought.png |
| D18 | minor | Book tray, portrait |
| | Input | Open the upper-left book after the hand-in. |
| | Actual | Five small symbols opened without names. Reading |
| |  | destinations required trial taps. |
| | Expected | Give the open tray brief names and keep the action |
| |  | buttons reachable. |
| | Evidence | p17tray.png |
| D19 | minor | First title, meadow combat feed |
| | Input | Earn Lawn Botherer in the mossling fight. |
| | Actual | One unlock was printed with a count of two. |
| | Expected | Announce a unique title once. |
| | Evidence | r2packend.png |
| C01 | minor | src/render/contact.ts:100 |
| | Input | Trace the contact update with multiple visible |
| |  | bodies. |
| | Actual | It allocates five-number arrays per body per frame |
| |  | then sorts the batch for eight slots. |
| | Expected | Reuse records or select into eight fixed slots. |
| | Evidence | Code trace only |
| C02 | minor | src/game/life/life.ts:106 |
| | Input | Observe the speakers array for 60 consecutive |
| |  | callbacks at rest. |
| | Actual | All 60 arrays differed, including new traveller |
| |  | records. The final array held 20 speakers. |
| | Expected | Reuse speaker records and rebuild membership when |
| |  | it changes. |
| | Evidence | Runtime identity sample |

## Review of the night's diffs

I read the 12-hour commit log and compared gameplay, rendering, HUD
and save paths through `7d79a2c`. Line numbers below refer to that
commit. D04, D11 and D12 have runtime reproductions in the table.

- **D04, checkpoint mismatch.** The new exception in
  `src/game/foes.ts:514` remaps the respawn fire for death. Continue
  independently picks the nearest lit fire to the saved position at
  `src/game/resume.ts:77` and chooses its footing at line 88. Entering
  the ring immediately satisfies the spawn test at
  `src/game/trials.ts:148`. Resolve the fire through the same safe-rest
  rule in both paths, before picking the footing.
- **D11, tracker selects by definition order.** At `src/ui/hud.ts:696`
  the compact line always selects the first unfinished objective.
  Lighting is listed first. A kill can therefore update the expanded
  journal while the phone continues showing only the brazier count.
  Retain the changed objective ID briefly when producing the short line.
- **D12, labels clamp to the wrong rectangle for partial views.**
  `src/ui/win-map.ts:177` computes the extents of the entire scaled
  map. Line 189 passes those extents to the label routine. Line 365
  clamps names inside that sheet, which can extend beyond the visible
  canvas. The collision check at line 368 also accepts vertical
  offsets without rechecking the visible bounds. Use the intersection
  of sheet and viewport for labels meant to remain visible.
- **D19, one title is counted twice.** One call to
  `src/sim/sim.ts:679` emits both the title event and a generic toast
  on the next line. `src/ui/hud.ts:270` and line 282 forward both.
  `src/ui/notice-logic.ts:185` combines the identical feed entries
  into a count of two. Keep one producer of the display notice.
- **C01, body shadows create garbage every rendered frame.**
  `src/game/world.ts:220` updates Contact. At
  `src/render/contact.ts:100` each eligible body creates a new
  five-number array. Line 104 sorts the list to keep eight uniforms.
  The outer array is reused but its elements are discarded next frame.
  This path runs on the phone tier too. I did not attribute a measured
  frame drop to it.
- **C02, idle chat rebuilds the speaker roster every frame.**
  `src/game/life/life.ts:106` calls `speakersNow()` before polling the
  director. Lines 190 and 193 allocate a list and an object per active
  traveller. The call also runs at zero gameplay delta. While standing
  still I sampled 60 callbacks and got 60 distinct speaker arrays.
  The last contained 20 speakers. Most frames produced no new line.
  Reuse records or collect speakers when the director needs them.

For D08 the existing course code at `src/game/courses.ts:355` treats a
first zero as a personal best. Lines 366 and 369 show the banner and the
course result simultaneously. This interaction predates the nightly
HUD changes but is still visible on the played build.

## Scores

**6.19/10** using REVIEW-R1's mean of the six category scores. Across
56 equally weighted criteria the mean is 6.23. Fourteen scored below 6.
The acceptance bar is 7.5 overall with every row at least 6.
Group means were graphics 6.50, zone 6.42, MMO 6.33, animation 5.88,
UI 6.45 and polish 5.57. Scores reflect the playable snapshots above.
The concept paintings are excluded. Each observation applies to the
part of that criterion sampled in this review.

### Graphics

- **G1 Look and feel** | 7/10 | played. The first pond fire brought colour into a drawn village (d04, d13).
- **G2 Detail of the zone** | 6/10 | played. The pedlar has stocked shelves. The Stile hillside repeats crowns.
- **G3 Light and image** | 7/10 | played. Flame changed the yard's value and colour. Bog reflections hid prey.
- **G4 Composition** | 5/10 | played. Wren's face read on the phone. A ceiling took the Long Stair shot.
- **G5 Biomes look distinct** | 7/10 | played. The meadow, wet toad camp and lantern-lit market had distinct reads.
- **G6 Effects** | 7/10 | played. I could see a staff sweep, a fire catch and an off-screen attack cue.

### Zone and content

- **W1 First five minutes** | 8/10 | played. I found Wren, lit three named fires and turned in on both layouts.
- **W2 Zone depth** | 7/10 | played. I found a coffer, a ford, three courses and a second hub underfoot.
- **W3 Zone quests** | 7/10 | played. Teasel offered two errands and Wren tracked my fire and kill counts.
- **W4 Zone enemies** | 6/10 | played. I could pick out individual mosslings. Toads vanished at the waterline.
- **W5 Special bosses** | 5/10 | played. The rest and hearth worked. The opening hid Old Hush behind my view.
- **W6 Combat activities** | 5/10 | played. The hunt board opened. Holding the hearth drew two hard-to-track snuffers.
- **W7 Non-combat activities** | 7/10 | played. The loaner retried for free. Six Millrace gates paid gold too easily.
- **W8 Exploring pays** | 8/10 | played. The Stile chest gave a cap, a tuft and 23 acorns on the outward walk.
- **W9 Density and flow** | 5/10 | played. Two timed Ford attempts totalled 79.5 s without a new interaction.
- **W10 Built well** | 5/10 | played. Walking under the bridge stranded me on a bank facing a sheer wall.
- **W11 Happenings** | 6/10 | played. Rain at the shrine was announced. Chat reported two named rare foes.
- **W12 Pillars and signature** | 8/10 | played. Fetching a flame, carrying it and waking three places drove my route.

### MMO systems and play

- **M1 Feels alive** | 7/10 | played. Named travellers traded sightings and Hazel answered my joke.
- **M2 Levels and bands** | 6/10 | played. A gold at level 1 took me to 3. The level-8 bog pack killed my equal.
- **M3 A hub** | 8/10 | played. On foot I found Wren, an inn, a pedlar, quest givers and a hunt board.
- **M4 Quests, chat, shops as systems** | 8/10 | played. I accepted work, traded food and sent a quick reply that got an answer.
- **M5 Loot and economy** | 6/10 | played. The first payout fell one acorn short of the inn's cheapest food.
- **M6 Core loop** | 7/10 | played. Fight, loot, cake and relight all worked. I resumed the earned medal.
- **M7 Combat is fun** | 5/10 | played. Dodge and skill helped at the Stile. In the bog I lost sight of tells.
- **M8 Movement and mounts** | 6/10 | played. The boar held momentum through gates. A steep bank stopped walking.
- **M9 Camera controls** | 5/10 | played. I orbited on touch. The tunnel and the starting gantry hid play.
- **M10 Audio (coverage)** | 6/10 | played. Music, ambience and effects all reached the mixer in a meadow fight.
- **M11 World systems and return** | 6/10 | played. Continue kept my early progress but put me inside the final fight.
- **M12 Verdict** | 6/10 | played. I wanted to light the next fire. The Ford and Stair broke that rhythm.

### Animation and detail

- **A1 Main character model** | 7/10 | played. Hood, staff and scarf identify the hero on the phone and in the cave.
- **A2 Main character motion** | 6/10 | played. The hero ran, rolled and rode. The face and hood stayed fairly rigid.
- **A3 Combat animations** | 6/10 | played. Staff arcs and hit reactions read in grass. Water swallowed the toads.
- **A4 Enemy models** | 6/10 | played. A cap identifies a mossling at a distance. The bogtoads lost their form.
- **A5 Enemy animations** | 5/10 | played. I read nearby staff hits better than the toads' underwater windups.
- **A6 NPC models** | 6/10 | played. Wren's hat, Teasel's seat and the innkeeper's clothes separated them.
- **A7 NPC animations** | 5/10 | played. Wren reacted to talk. Repeated close-ups held much the same expression.
- **A8 Mounts and creatures** | 6/10 | played. The boar carried the rider through turns. The gantry hid its first pose.

### UI and HUD

- **U1 Title screen** | 7/10 | played. The warm pond view and Carry On prompt made a clear front door.
- **U2 Loading screen** | 7/10 | seen in a shot. The live loading tip and named build stages held a stable opening view.
- **U3 HUD minimal** | 6/10 | played. The yard rested quietly. Course finishes still gave two result cards.
- **U4 HUD on the phone** | 6/10 | played. I fought and bought by touch. The menu tray sits in the far top corner.
- **U5 HUD on desktop** | 7/10 | played. Talk, numbered choices and Escape worked for three named villagers.
- **U6 Minimap** | 7/10 | played. The lit-fire dots and heading helped me return to the Stile after a fall.
- **U7 Zone map** | 6/10 | played. The drawn surface map was legible on desktop. A phone cut a region name.
- **U8 Character and inventory** | 7/10 | played. I found starter cakes, their heal value, and the crumpet I bought.
- **U9 Quest HUD and log** | 6/10 | played. The journal showed both objectives. The phone tracker hid my kill count.
- **U10 Chat and shop UI** | 6/10 | played. A named reply arrived. Grey shop rows were hard to read in portrait.
- **U11 Hints once, no dev chrome** | 6/10 | played. Archery kept a boar hint up while I aimed the borrowed weapon.

### Polish

- **P1 No placeholder** | 5/10 | played. The Cold Hearth floor and repeated stone spikes looked unfinished.
- **P2 No slop** | 5/10 | played. Two identical zero scores and the swim-bank dead time survived play.
- **P3 Holds up in a 360° orbit** | 5/10 | played. Four Stile swipes revealed a striped far hill and a bowl over the hero.
- **P4 Physics** | 5/10 | played. Wading and riding worked. Jumping repeatedly barely advanced at the Ford.
- **P5 Stability** | 7/10 | played. Both timed passes and staged fights ran. The ordinary early save resumed.
- **P6 Frame rate** | 7/10 | played. Two host samples held near 16.7 ms p95, including emulated portrait.
- **P7 Sanity check of done** | 5/10 | played. Death used Last Rest, but Continue restarted Old Hush at full health.

## Measurement and limits

- Desktop ran at 1440 x 900. Portrait ran in Chrome on the same Mac,
  emulating a 402 x 874 device at DPR 3. Movement, talk, attack, roll,
  menus, purchase, heal and the loaner used dispatched touch events.
  The two fresh opening sessions had separate origin storage.
  Screen geometry and reachable controls were checked. Physical thumb
  stretch, Mobile Safari, thermal throttling and sustained device frame
  rate need a handset.
- Desktop and portrait each returned 181 animation callbacks in about
  3.01 seconds during meadow gameplay. Desktop median/p95 intervals
  were 16.7/16.8 ms. Portrait median/p95 were 16.7/16.7 ms. These are
  short callback samples. GPU time and one-percent lows were unmeasured.
- One second of meadow audio gave peak signal of 0.093 on music, 0.057
  on ambience, 0.084 on effects and 0.103 on master. This verifies
  coverage at the mixer. I could not judge the mix by ear or confirm
  that individual cues were distinguishable on phone speakers.
- Chapter jumps bypassed the continuous level 1 to 20 economy and
  equipment curve. I did not beat Old Hush, play the epilogue or see
  the completion card. I also did not complete every dungeon, claim a
  bounty reward, hear a full day of channel dialogue or test a new
  game after completing the zone. Those outcomes are unverified.
- The desktop aim-to-sky shot followed an automated mouse movement
  while the pointer was locked. I excluded it as evidence of a camera
  defect. I also excluded the archery retry prompt that followed a
  chapter jump into the market. Natural traversal did not produce it.

The screenshot archive is in
`/private/tmp/claude-501/s/350859987179/scratchpad/astra/shots/`.

## Second pass

Tested `322d683c85793c6aa3c03e266b5a66426e349e29`, the verified head
of origin/main when archived. The archive contained zero overlays.
Second-pass screenshot names refer to `astra/shots/second/`.

**6.75/10 overall, up from 6.19.** Seventeen of the original 21
findings passed their retest. Two improved in part and two remain open.
Four criteria still score below 6, down from fourteen. The 7.5 overall
and minimum-6 acceptance bar is still unmet.

### Defect retest

| ID | Status | Evidence from this build |
|----|--------|--------------------------|
| D01 | fixed | Boss body and tell stayed in frame at ignition. |
| D02 | open | 19 s toward flag moved 2.7 m. Eight jumps gained under 0.1 m. |
| D03 | fixed | Four level-8 heads and a dodge were visible above water. |
| D04 | fixed | Continue woke at Last Rest with 480 HP and no boss spawned. |
| D05 | fixed | At height 184, I could see stairs and three attacking bodies. |
| D06 | partly | Held W released the scene. Four steering swipes did not. |
| D07 | partly | Far stripes were less apparent. Bowl and bank hid the hero. |
| D08 | fixed | One zero-point card gave an aiming tip and 300 for bronze. |
| D09 | fixed | Two steering inputs earned bronze on both layouts. |
| D10 | open | The boar faced me and the gantry crossed the countdown. |
| D11 | fixed | First kill showed 1/6 alongside the unfinished fire count. |
| D12 | fixed | All six region names fitted the 402 px map near Wren. |
| D13 | fixed | Greeting wrapped. Item names stayed legible at two acorns. |
| D14 | fixed | Wren's face and torso stayed clear on approach and hand-in. |
| D15 | fixed | The timed shoot kept its own instruction with boar unlocked. |
| D16 | fixed | One direct shrine-to-gate walk ended within E range. |
| D17 | fixed | First Light paid 12. A crumpet cost 6 and entered the pack. |
| D18 | fixed | All six tray buttons displayed names on portrait. |
| D19 | fixed | First kill earned Lawn Botherer once in the feed. |
| C01 | fixed | Shadow pool and first record survived all 181 frame samples. |
| C02 | fixed | Speaker list and first record kept identity for 181 samples. |

**Where the four remaining findings cost time or visibility**

- **D02, Ford.** From (80, 112) I held a line toward the Millrace flag
  at (134, 56). The hero stopped at about (82.64, 111.25). In a repeat
  I added eight jump-and-walk attempts and ended at (82.63, 111.25).
  The nearby bridge is visible from below. The way onto it is unclear.
  See `ford-direct.png` and `ford-jumps.png`.
- **D06, gate scene.** On desktop a 3.1-second held W dismissed the
  narration and moved the player. On portrait four stick drags,
  spanning 4.65 game seconds, left the player at (-4.30, 28.45).
  Tapping the parchment and steering again moved the hero. Keep that
  working tap and let the old stick area release the scene too.
  See `desk-gate-steer.png` and `p-gate-walk.png`.
- **D07, Stile.** Four successive 93 CSS px swipes gave a clearer
  distant hillside than in the original pass. The bowl still covered
  the hero at one heading. At another the bank filled most of the
  phone and the hero disappeared. See `p-orbit0.png` to `p-orbit3.png`.
- **D10, Boar Run.** The timer started with the boar facing the camera,
  a crossbeam through the middle and the gate above the rider's head.
  At gate two I had a clear riding view. Move that view forward to the
  countdown. See `p-boar-start.png`, `p-boar-go.png`, `p-boar-ride.png`.

**Combat and return.** At the original bog camp near (209, 108), four
level-8 toads surfaced. I could count their heads, see a dodge and land
a kill by touch. I finished that exchange at 28/240 HP. On the Long
Stair I walked from the well at (16.5, -4) to (111, -28), where the
floor was at height 184. The camera showed the flight and the pack
ahead through the approach that previously filled the screen with
ceiling. See `p-toad-retest6.png` and `stair3.png`.

I lit the Cold Hearth in reach of Old Hush. The camera turned toward
his body, and I followed and hit him while circling the ring. With a
level-20 staff at tier 4 I reduced him from 26,244 to 21,705 HP during
the recorded exchange. In a separate save test, the persisted position
was (101.4, 75.4, 32.6) beside the lit Cold Hearth. Normal title
Continue put me at (128.1, 75.7, 29.2) beside Last Rest, at 480 HP,
with zero Old Hush instances. See `boss-rise.png`, `boss-swing0.png`
and `lit-continue.png`.

**Courses.** A 60-second zero in archery produced a single result card
with an aiming instruction and a bronze target. The quiet feed still
recorded the score. The boar whistle hint stayed away while aiming
with the boar unlocked. One left and one right input on the Millrace
earned bronze at 17.33 s on desktop and 17.13 s on portrait. I stayed
level 1 after the desktop medal. In the portrait run from a normal
camera pitch I could see the next ring ahead of the barrel. An earlier
desktop attempt inherited an upward pitch from a missed archery shot.
I excluded that angle when judging the course camera. See
`arch-result.png`, `p-mill-turn1.png` and `p-mill-result.png`.

**HUD, economy and allocation checks.** The normal First Light hand-in
paid 12 acorns. I spent 6 at Dunmow's and confirmed the crumpet in the
pack. On the phone I started the shop retest with 12, bought a honey
cake for 10, and read the introduction and unavailable rows at a
balance of two. A mossling kill displayed 1/6 immediately and a single
Lawn Botherer notice. See `wren-reward.png`, `first-meal.png`,
`p-inn-after.png` and `p-firstkill.png`.

For the other route and interface checks, `wren-open.png` and
`wren-return.png` show the two conversation angles. `d16direct.png`
shows the gate prompt after the direct walk. `p-tray.png` and
`p-map.png` show the labels at portrait width, and `arch-aim.png`
shows the tutorial during the live timed shoot.

I compared object identities over 181 consecutive callbacks in a
populated yard. The body-shadow pool had 29 records and the roster had
20 speakers at the end. Both containers and their first records kept
the same identities. The archived `src/render/contact.ts` reuses each
record by index before sorting. `src/game/life/speakers.ts` reuses
traveller records by ID. These checks address C01 and C02 directly.

### Scores and changes

Each change is in points against the first pass. The overall figure
gives each of the six groups equal weight. The mean of all 56 rows
is 6.84. Graphics scored 6.83, zone 7.08, MMO 7.08, animation 6.25,
UI 7.27 and polish 6.00.

#### Graphics

- **G1 Look and feel** | 7/10 (0) | played. Wren and the hood hold colour against the paper yard. Distant turf is plain.
- **G2 Detail of the zone** | 6/10 (0) | played. The stocked cart reads up close. The bog bank repeats evenly spaced marks.
- **G3 Light and image** | 7/10 (0) | played. The lit hearth warms its slab floor. Its flame washes out the hero at close range.
- **G4 Composition** | 7/10 (+2) | played. Wren and the stair fight fit the frame. The boar still starts behind a beam.
- **G5 Biomes look distinct** | 7/10 (0) | played. The dry meadow, flooded bog and crystal-lined Stair have different silhouettes.
- **G6 Effects** | 7/10 (0) | played. The ring, flame and dodge cue read together even amid four toads.

#### Zone and content

- **W1 First five minutes** | 8/10 (0) | played. A click reached Wren. Her first reward bought a crumpet with six acorns left.
- **W2 Zone depth** | 7/10 (0) | played. I found a coffer, two timed courses, an underground shop and a second way home.
- **W3 Zone quests** | 8/10 (+1) | played. First Light paid a usable reward. The tracker showed the next chapter and kill.
- **W4 Zone enemies** | 7/10 (+1) | played. Four level-8 toads kept their heads up. I could pick a target and dodge its attack.
- **W5 Special bosses** | 7/10 (+2) | played. Old Hush rose in view. I could find him again after healing and land a staff hit.
- **W6 Combat activities** | 6/10 (+1) | played. The hunt board showed kill progress. Several hushlings attacked together on the Stair.
- **W7 Non-combat activities** | 8/10 (+1) | played. Archery explained a miss. The barrel and loan boar asked for different steering.
- **W8 Exploring pays** | 8/10 (0) | played. I opened the Stile coffer on touch and saw 25 acorns credited immediately.
- **W9 Density and flow** | 5/10 (0) | played. The direct Ford line stopped after 2.7 m. Nineteen seconds of steering earned nothing.
- **W10 Built well** | 6/10 (+1) | played. The shrine-to-gate route and upper Stair worked. The Ford bank still blocked me.
- **W11 Happenings** | 7/10 (+1) | played. A snuffer raid put out the Gate Brazier. Travellers shared rumours on the channel.
- **W12 Pillars and signature** | 8/10 (0) | played. The same carry-and-light action woke the yard and exposed Old Hush at the hearth.

#### MMO systems and play

- **M1 Feels alive** | 7/10 (0) | played. Sorrel Dunning answered my joke about the quarry. Travellers passed the inn.
- **M2 Levels and bands** | 7/10 (+1) | played. A level-1 bronze kept me at level 1. An even-level bog pack remained dangerous.
- **M3 A hub** | 8/10 (0) | played. I traded with Dunmow and Glim and opened the physical board with touch.
- **M4 Quests, chat, shops as systems** | 8/10 (0) | played. Turn-in, a purchase, a tracked objective and a named chat reply worked in play.
- **M5 Loot and economy** | 7/10 (+1) | played. Twelve acorns bought a crumpet with change. A honey cake cost ten on the phone.
- **M6 Core loop** | 8/10 (+1) | played. Fighting advanced the kill count, food healed 80 to 100, and the coffer paid out.
- **M7 Combat is fun** | 7/10 (+2) | played. Body, windup, dodge and damage were legible in the water and on the Stair.
- **M8 Movement and mounts** | 6/10 (0) | played. The boar carried me through a gate. Its back-facing start and the bank still interrupt movement.
- **M9 Camera controls** | 6/10 (+1) | played. The automatic boss turn and downhill view helped. The Stile orbit still lost the hero.
- **M10 Audio (coverage)** | 6/10 (0) | played. Music, ambience and effects produced distinct mixer signals during the ride.
- **M11 World systems and return** | 8/10 (+2) | played. Carry On respected Last Rest even after the closer Cold Hearth was lit.
- **M12 Verdict** | 7/10 (+1) | played. I could follow fights and afford supplies. The Ford still broke a straightforward journey.

#### Animation and detail

- **A1 Main character model** | 7/10 (0) | played. The hood curl, shoulder strap and scarf read from behind on the phone.
- **A2 Main character motion** | 6/10 (0) | played. The player ran, rolled and leaned in the barrel. The hood held much the same shape.
- **A3 Combat animations** | 7/10 (+1) | played. Staff sweeps, the skill burst and a toad hit were readable within one portrait fight.
- **A4 Enemy models** | 7/10 (+1) | played. Toad heads and backs broke the surface. The snuffer's mantle and cuffs showed in the stair light.
- **A5 Enemy animations** | 6/10 (+1) | played. I saw toads turn and lunge and the dodge register while other attackers stayed in view.
- **A6 NPC models** | 6/10 (0) | played. Wren, seated Teasel and Glim were distinct. Villagers still share a similar face.
- **A7 NPC animations** | 5/10 (0) | played. Wren raised a hand under the dialogue. Her face held nearly the same expression through hand-in.
- **A8 Mounts and creatures** | 6/10 (0) | played. The loaner turned and carried the player. Its face filled the starting shot from the wrong side.

#### UI and HUD

- **U1 Title screen** | 7/10 (0) | played. The pond and Carry On cue worked on desktop. The phone title also accepted a tap.
- **U2 Loading screen** | 7/10 (0) | seen in a shot. The portrait loading frame had a readable tip, progress bar and named stage.
- **U3 HUD minimal** | 7/10 (+1) | played. One archery result card remained. The quieter feed repeated the score underneath.
- **U4 HUD on the phone** | 7/10 (+1) | played. The named tray and wrapped shop header helped. Top-corner controls still required a reach.
- **U5 HUD on desktop** | 8/10 (+1) | played. Click, numbered replies, Enter to buy and Escape to leave all worked at the inn.
- **U6 Minimap** | 7/10 (0) | played. Gate direction and the nearby enemy dots stayed visible while the main view was crowded.
- **U7 Zone map** | 7/10 (+1) | played. All six surface names fitted the phone map. Their level bands were small at fit-to-page scale.
- **U8 Character and inventory** | 7/10 (0) | played. The pack separated the honey cake's heal and sell values. I could use food from the quick slot.
- **U9 Quest HUD and log** | 8/10 (+2) | played. The journal listed both goals and the phone showed 1/6 immediately after the first kill.
- **U10 Chat and shop UI** | 8/10 (+2) | played. Dunmow's greeting wrapped and item names stayed legible with two acorns. Chat returned a reply.
- **U11 Hints once, no dev chrome** | 7/10 (+1) | played. The archery countdown kept its own instructions with a boar available. No mount hint interrupted aim.

#### Polish

- **P1 No placeholder** | 6/10 (+1) | played. The slate slabs and actual shop wares helped. Cave spikes still read as simple pyramids.
- **P2 No slop** | 6/10 (+1) | played. One kill produced one title notice. The initial race camera still looked through course scenery.
- **P3 Holds up in a 360° orbit** | 5/10 (0) | played. Four Stile swipes still put a whole bowl over the hero and the camera into the bank.
- **P4 Physics** | 5/10 (0) | played. The Stair was walkable. Eight jump-and-walk attempts at the Ford ended in the same spot.
- **P5 Stability** | 7/10 (0) | played. Fights, courses and a normal title reload completed. Last Rest was safe after resuming.
- **P6 Frame rate** | 7/10 (0) | played. Host p95 callback intervals were 22.5 ms on desktop and 20.8 ms in emulated portrait.
- **P7 Sanity check of done** | 6/10 (+1) | played. The safe resume, paid meal and single title held up. The Ford and boar start still failed retest.

### Test conditions and limits

Desktop was 1440 x 900. Portrait was 402 x 874 at DPR 3, with five
emulated touch points, a coarse pointer and the game's medium tier.
The opening began with empty storage on both origins. I used chapter
and location staging for repeat attempts, then used keys, mouse or
dispatched touch events for the actions. The round-four art comparisons
were separate from the playable build.

Desktop median/p95 animation-callback intervals were 16.6/22.5 ms in
the yard. Portrait measured 16.6/20.8 ms during a ride on the same Mac.
Both samples covered 181 callbacks. Peak mixer signal on the phone
layout was 0.094 for music, 0.079 for ambience and 0.282 for effects.
Handset ergonomics, sustained mobile GPU performance and the speaker
mix by ear remain unverified. I did not defeat Old Hush, see the
epilogue or replay progression continuously from level 1 to 20.

## Third pass

I tested `2f24fe8fe8cde0e59c73c8ddcce73beb244028fd`, the head of
`origin/main` when I made the fresh archive. Both layouts used that
archive with zero overlays. Desktop was 1440 x 900. Portrait was
402 x 874 at DPR 3, with five emulated touch points on the medium
graphics tier. Each layout began at the title on its own browser
origin. The screenshots named below are under `astra/shots/third/`.

### Retests

| ID | Result | Evidence |
|----|--------|----------|
| D02 | Fixed | Walked up from the bowl, crossed the sluice, started the ride. |
| D06 | Fixed | A drag on the story card released the hero on the second drag. |
| D07 | Partly | All four swipes kept the hood in view. The rim hid the legs. |
| D10 | Fixed | Both countdowns framed the first hoop from behind the rider. |

**D02, Ford to Millrace.** At level 1, the same keyboard line from
(80, 112) that previously stopped after 2.7 m took me up the bank,
past a coffer and as far as the mill wall. The flag was still about
9 m away on the other side. On a separate walk I followed the path
to its bend, bore left along the bank and crossed the sluice walk.
The Ride prompt appeared 0.93 m from the flag. E started the course.
On portrait the direct line also ended at the wall. Following the
path by thumb reached the flag in 29 seconds, and tapping Ride
started the countdown. Neither crossing required a jump or recovery.
A marker at the bend would make the crossing easier to find from below.
See `ford0.png`, `ford3.png`, `path4.png`, `path6.png` and `p-path6.png`.

**D06, third First Light fire.** I verified the gate was unlit and
the objective read 2/3 before each attempt. On desktop the third
flame opened the story card. Holding the A key closed it and moved
the player 9.6 m. On portrait I put my thumb on the card at (90, 705)
and dragged upward. The first drag left the sentence visible. The
second closed it and began movement. After four drags the player was
9.6 m from the starting point, with the return objective visible.
See `gate-scene.png`, `p-gate-reveal.png` and `p-gate3.png`.

**D07, lit Stile.** Four successive 93 px portrait swipes each turned
the camera about 89.6 degrees. The horizon and hood stayed in view
through all four headings. On the first quarter turn the flame showed
through the staff outline and the bowl hid the lower body from the
waist down. The old full-screen bank obstruction did not recur.
The same four desktop headings left more space around the bowl.
See `p-stile0.png` through `p-stile3.png` and `stile1.png`.

**D10, loan boar.** I approached the flag facing back along the course
on both layouts. Starting the run put the rider's back in the lower
frame, the blue hoop above it and the countdown between the flags.
One forward input took each run to gate 2/11. The horizontal gantry
stayed out of the start picture. See `boar-count2.png`,
`p-boar-start.png` and `p-boar-go.png`.

**Other checks.** At level 8, four bogtoads surfaced together. The
attack ring and the word “Dodged” were legible above the water. At
level 19 I walked the Long Stair to (94.6, -22.8) by touch. At the
upper bend, around (30, -5), a dark ceiling face filled most of the
forward view. Farther down I could see the next steps, attackers and
their health bars. Four hushlings still looked alike when they closed
together. See `bog-dodge.png` and `p-stair0.png` through `p-stair2.png`.

At Cold Hearth I saw Old Hush rise in frame, lit the bowl and used a
staff and a skill. His health fell from 26,244 to 23,748 in two attack
sequences while mine fell from 480 to 294. I could read the pale ring
under his raised arms and see my damage numbers. The unlit arena
showed stepped dripstone, scattered rubble and slate seams. See
`boss-rise.png`, `boss-adds.png` and `boss-swing1.png`.

At conversation distance Wren, Teasel and Dunmow were distinguishable
by face as well as dress. I sampled each displayed face for 235 frames
of a real conversation. All three blinked. Wren's and Dunmow's mouths
and brows moved. Seated Teasel's mouth and brows stayed still through
her line. The archived `src/game/folk.ts:348` selects the sitting
pose for her. In `src/art/human.ts:697` the speech motion depends
on the talking pose. The hero's hood tip tilted 18 to 36 degrees back in a real
thumb run, versus 2 to 4 degrees at rest. See `face-wren.png`,
`face-teasel.png`, `face-dunmow.png` and `run.png`.

I bought a honey cake on the phone. It cost 10 of 12 acorns and
increased the stack from three to four. Opening the Stile coffer
raised my balance from two to 23. My first mossling kill displayed
1/6 in the tracker and one Lawn Botherer title. The minimap, full map,
journal, pack and settings remained usable at portrait width. See
`shop-actual.png`, `coffer.png`, `pack-kill.png` and `p-map.png`.

On portrait I left the active hearth fight with 418 HP and resumed
through the title. I woke at Last Rest with the same 418 HP, no active
boss, and Cold Hearth still lit. The title, the wake-up notice and the
checkpoint are visible in `p-continue-title.png` and `p-continue.png`.
At Archery Green a full minute without a hit produced one zero-point
card with an aiming tip and the 300-point bronze target. With the
boar unlocked, the ordinary look hint briefly accompanied the
countdown. See `arch-count.png`, `arch-aim.png` and `arch-result.png`.

### Scores against the second pass

**7.15/10 overall, up 0.40 from 6.75.** All 56 rows score at least
6. The 7.5 overall target is still 0.35 away. Each of the six groups has equal
weight in the overall score. The unweighted mean across the rows is 7.18.
The number in parentheses is the change from the second pass.

| Group | Second | Third |
|-------|-------:|------:|
| Graphics | 6.83 | 7.17 |
| Zone and content | 7.08 | 7.33 |
| MMO systems and play | 7.08 | 7.25 |
| Animation and detail | 6.25 | 6.75 |
| UI and HUD | 7.27 | 7.27 |
| Polish | 6.00 | 7.14 |

#### Graphics

- **G1 Look and feel** | 7/10 (0) | played. The coloured hood at the paper pond tells me where to look. On the awake slopes, straw drifts still form bands across the hill.
  **For 8/10** Break the longest drift at the Stile into two tapering patches.
- **G2 Detail of the zone** | 7/10 (+1) | played. The coffer sits naturally beside the Ford path. The marks around the bog gather in patches, but their strokes share a length.
  **For 8/10** Shorten the hatch strokes at the edge of each bog-bank patch.
- **G3 Light and image** | 7/10 (0) | played. The staff and boss silhouette held together at the hearth. The lit Stile flame bleached the staff where the two overlapped.
  **For 8/10** Fade the flame further in the small area where it crosses the hero.
- **G4 Composition** | 8/10 (+1) | played. I could see the loan rider and the first hoop throughout both countdowns. The first Cold Hearth blow also had its attacker in shot.
- **G5 Biomes look distinct** | 7/10 (0) | played. The flooded toad camp, sunny meadow lane and slate stair were identifiable without their location names.
  **For 8/10** Give the bare skyline behind the Ford its own stand of wind-bent meadow trees.
- **G6 Effects** | 7/10 (0) | played. The toad's orange danger ring read against water. At the hearth the pale shock ring spread across the floor and my feet.
  **For 8/10** Darken the outer edge of the shock ring so it stays visible on pale slate.

#### Zone and content

- **W1 First five minutes** | 8/10 (0) | played. From the pond, Wren's marker and a click led into a readable conversation. Walking away from the third fire now gives control back on both layouts.
- **W2 Zone depth** | 7/10 (0) | played. The same meadow climb passed a coffer and led to a barrel ride. I also met Glim underground and found the hunt board above.
  **For 8/10** Place a clue at the coffer that points to the sluice crossing.
- **W3 Zone quests** | 8/10 (0) | played. The gate objective switched from 2/3 to return-to-Wren. The meadow journal and first-kill tracker agreed on the two goals.
- **W4 Zone enemies** | 7/10 (0) | played. I could identify all four toads above the water and dodge a lunge. Similar approach poses made the next attacker harder to pick.
  **For 8/10** Give the next lunging toad a distinctive throat inflation before launch.
- **W5 Special bosses** | 7/10 (0) | played. Old Hush rose in frame. Two attack sequences took roughly 2,500 HP from him, and his expanding ring stayed visible.
  **For 8/10** Give the end of the ring attack a distinct recovery pose that tells me when to step in.
- **W6 Combat activities** | 6/10 (0) | played. The board credited my mossling kill toward 15. Several nearby hunts again asked for a body count.
  **For 7/10** Make one board hunt end by interrupting a snuffer trying to extinguish a named fire.
- **W7 Non-combat activities** | 8/10 (0) | played. I steered a barrel to bronze, took a loan boar through a hoop and used a timed archery lane. Each demanded a different input.
- **W8 Exploring pays** | 8/10 (0) | played. Opening the Stile coffer by touch raised my balance from two to 23, enough for another honey cake.
- **W9 Density and flow** | 7/10 (+2) | played. The first stretch from Ford bowl to meadow coffer now has forward progress. Following the flag directly still ends at the mill wall.
  **For 8/10** Put a visible turn marker where the ascent bends away from the flag.
- **W10 Built well** | 7/10 (+1) | played. I reached the Millrace flag across the planks. At the upper Long Stair bend, the low ceiling briefly occupied most of the forward view.
  **For 8/10** Raise the soffit at the first covered bend by one hero height.
- **W11 Happenings** | 7/10 (0) | played. A traveller named the Downs Wall Brazier in a live Goldcap sighting, and another commented on my newly lit gate.
  **For 8/10** Make the named brazier in the sighting tappable to locate it on the map.
- **W12 Pillars and signature** | 8/10 (0) | played. Lighting the last yard fire opened the way back to Wren. Lighting Cold Hearth committed me to an encounter with Old Hush.

#### MMO systems and play

- **M1 Feels alive** | 7/10 (0) | played. Fergus Brack reported a sighting in zone chat. When I told a mossling joke, Wren answered in character.
  **For 8/10** Let the reporting traveller answer a follow-up asking where they last saw the creature.
- **M2 Levels and bands** | 7/10 (0) | played. The level-1 Millrace bronze left me at level 1. Four even-level toads drew a real dodge in the bog.
  **For 8/10** Display the enemy level on the minimap marker when I select a bogtoad.
- **M3 A hub** | 8/10 (0) | played. I reached Dunmow's meal list, Glim's lantern-seller greeting and the physical hunt board. The board retained my mossling count.
- **M4 Quests, chat, shops as systems** | 8/10 (0) | played. The gate updated the quest, the inn deducted the price from my purse, and zone chat answered a quick reply.
- **M5 Loot and economy** | 7/10 (0) | played. A ten-acorn cake spent most of my starting purse. A single nearby coffer then paid enough for two.
  **For 8/10** Show the resulting balance beside the price before confirming a purchase.
- **M6 Core loop** | 8/10 (0) | played. A field kill advanced a quest and a bounty. The shop and coffer both changed the balance shown in my pack.
- **M7 Combat is fun** | 7/10 (0) | played. I could dodge the bog pack and trade staff hits with Old Hush. In the Stair group, overlapping bodies made it hard to pick the next threat.
  **For 8/10** Put a windup marker over the next stair attacker.
- **M8 Movement and mounts** | 7/10 (+1) | played. The boar set off in the correct direction. The Ford was climbable on foot, with a usable crossing above the race.
  **For 8/10** Bank the rider's torso visibly into a course turn.
- **M9 Camera controls** | 7/10 (+1) | played. The boar start and boss reveal framed their subjects immediately. One close Stile angle still obscured the player's legs.
  **For 8/10** Extend the near-object cutout down to the hero's boots.
- **M10 Audio (coverage)** | 6/10 (0) | played. I measured signal on the music, ambience and effects buses during the hearth fight. Speaker playback was outside this setup.
  **For 7/10** Verify the ring warning can be picked out from the fire on handset speakers.
- **M11 World systems and return** | 8/10 (0) | played. Carry On returned me to Last Rest with 418 HP. Cold Hearth was still lit, and there was no active Old Hush at the checkpoint.
- **M12 Verdict** | 7/10 (0) | played. I could run a course, earn and spend acorns, advance a hunt and return to a safe fire. The mill flag still drew me toward a wall.
  **For 8/10** Put the next navigation cue at the usable end of the sluice walk.

#### Animation and detail

- **A1 Main character model** | 7/10 (0) | played. The scarf, staff and curled hood read at normal portrait distance, even against grass. At the pond the back of the hood reads as one broad plane.
  **For 8/10** Give the back fold one darker crease that survives phone scale.
- **A2 Main character motion** | 7/10 (+1) | played. The hood streamed back through a held thumb run and settled near upright at rest. The curl now contributes to the gait.
  **For 8/10** Give the cloth at the scarf's free end a delayed swing when the stride stops.
- **A3 Combat animations** | 7/10 (0) | played. A staff swing, a skill flash, a dodge and a 21-damage hit remained distinguishable in the mossling pack.
  **For 8/10** Hold the staff's contact pose for two more frames on a confirmed hit.
- **A4 Enemy models** | 7/10 (0) | played. The bogtoads' heads rose cleanly out of the water. The lower bodies of the Stair hushlings merged against violet stone.
  **For 8/10** Give the foot of each stair robe a lighter broken hem.
- **A5 Enemy animations** | 6/10 (0) | played. The toads lunged through their rings. Several stair foes advanced together in nearly identical poses.
  **For 7/10** Stagger the first windup across a group of approaching hushlings.
- **A6 NPC models** | 7/10 (+1) | played. Wren's round cheeks, Teasel's spectacles and Dunmow's heavy brows were distinguishable in conversation at normal portrait size.
  **For 8/10** Give the innkeeper a wider jaw silhouette that reads even in side view.
- **A7 NPC animations** | 6/10 (+1) | played. Wren and Dunmow moved their mouths and brows. Teasel blinked, but her mouth stayed still through her line.
  **For 7/10** Apply the speech-mouth pose to seated speakers.
- **A8 Mounts and creatures** | 7/10 (+1) | played. The loaner's back, saddle and ears stayed visible through the countdown and the first hoop. Its small rear silhouette changes little at speed.
  **For 8/10** Make the boar's hips dip on hind-foot contact.

#### UI and HUD

- **U1 Title screen** | 7/10 (0) | played. The desktop title led straight to the paper pond. The portrait return screen offered Carry On above the same landmark.
  **For 8/10** Increase the contrast of the desktop start prompt over the pale pond bank.
- **U2 Loading screen** | 7/10 (0) | seen in a shot. The portrait boot frame showed a readable lore line, stage name and progress bar. Its buildings had a different value from the live paper village.
  **For 8/10** Use the paper-yard exposure for the portrait loading still.
- **U3 HUD minimal** | 7/10 (0) | played. The result from my barrel run was still on the desktop screen at the start of the next boar countdown.
  **For 8/10** Dismiss the previous result as soon as a new countdown starts.
- **U4 HUD on the phone** | 7/10 (0) | played. The named menu, shop, journal and chat fitted portrait. Their close controls still sat at the far top corner.
  **For 8/10** Add a bottom-edge swipe to dismiss the open panel.
- **U5 HUD on desktop** | 8/10 (0) | played. I could click Wren, dismiss conversation with Escape, light the gate with E and start a race from its prompt without reaching for another input device.
- **U6 Minimap** | 7/10 (0) | played. The minimap kept the Ford's landmarks visible. Its goal arrow gave me little help choosing which end of the sluice to approach.
  **For 8/10** Mark the accessible end of the sluice on the minimap.
- **U7 Zone map** | 7/10 (0) | played. All six names fitted the phone map. The small lettering for level bands took more effort to read than the region names.
  **For 8/10** Raise the fit-to-page level-band type by two CSS pixels.
- **U8 Character and inventory** | 7/10 (0) | played. The phone pack distinguished a cake's 35% heal, stack count and three-acorn sale value. I had to translate the percentage into health.
  **For 8/10** Show the HP the selected food would restore at current health.
- **U9 Quest HUD and log** | 8/10 (0) | played. The journal showed the fire and kill counts together. After the first mossling, the tracker displayed 1/6 immediately.
- **U10 Chat and shop UI** | 8/10 (0) | played. The two-acorn shop still showed the greeting, item names and disabled purchase. The chat quick reply returned a named response.
- **U11 Hints once, no dev chrome** | 7/10 (0) | played. The timed shoot kept its own countdown with the boar unlocked. The first hint still taught generic camera movement at the shooting line.
  **For 8/10** Give the archery aiming hint priority over the generic look hint at the flag.

#### Polish

- **P1 No placeholder** | 7/10 (+1) | played. The hearth's slate, broken stone and layered dripstone held up in motion. Some distant pillars still had straight, parallel sides.
  **For 8/10** Offset a middle course of each tall dripstone to break its vertical profile.
- **P2 No slop** | 7/10 (+1) | played. The title for my first kill appeared once and the boar countdown was clear. A prior race result lingered into the next start.
  **For 8/10** Clear the previous course card on accepting the next ride.
- **P3 Holds up in a 360° orbit** | 7/10 (+2) | played. Four phone swipes completed an orbit with the hood visible throughout. At one angle the bowl hid the lower body.
  **For 8/10** Expand the foreground cutout vertically to include the legs.
- **P4 Physics** | 7/10 (+2) | played. I walked from the Ford to the flag without jumping and descended the Stair by touch. Both direct approaches to the flag stopped at the mill wall.
  **For 8/10** Add a walkable shoulder from the wall back onto the sluice approach.
- **P5 Stability** | 8/10 (+1) | played. Two courses, the bog pack, the Stair and the hearth encounter ran. A normal Carry On preserved health and returned me to a safe fire.
- **P6 Frame rate** | 7/10 (0) | played. Across 181 host callbacks per layout, desktop and emulated portrait both had a 16.7 ms median. Handset thermal behaviour is unmeasured.
  **For 8/10** Demonstrate a ten-minute medium-tier run on a physical phone with p95 below 33 ms.
- **P7 Sanity check of done** | 7/10 (+1) | played. The gate steer, the Ford exit and the boar start passed. The Stile's foreground bowl still masked part of the player.
  **For 8/10** Keep the hero's whole silhouette visible at the worst Stile heading.

### Test limits

I used the unmodified game's chapter and placement adapter to reach
the stated setups. Starting, hiking, steering, orbiting, talking,
buying, fighting and resuming used keys, mouse or dispatched touch.
The nine round-five art comparisons were separate from the scored
play sessions. I excluded inputs from the desktop boss trial after the page
changed. These runs covered portions of the level 1 to
20 progression, including the opening of Old Hush. The boss kill
and epilogue were outside the observed play.

The desktop yard and portrait ride each supplied 181 animation
callback intervals. Median/p95 were 16.7/16.8 ms and 16.7/16.7 ms
respectively on this Mac. During the portrait boss encounter the
music, ambience and effects buses peaked at 0.295, 0.104 and 0.636.
Physical handset frame times, thumb reach in hand and playback
through device speakers remain unverified. The remote advanced
after I pinned the archive. Later commits are outside these scores.

## Fourth pass

I pulled main into an isolated checkout and archived
`0ae5576061adaba8b717a7a6069534e2895a97bb` with zero overlays.
Desktop was 1440 x 900. Portrait was 402 x 874 at DPR 3 with five
emulated touch points. Each layout started at level 1 on a separate
origin. I used the chapter and position adapter for later setups.
Movement, attacks, conversations, menus and purchases used player
input. Images named in this section are in `astra/shots/fourth/`.

### What changed in play

**Selected foe and minimap.** In Sedgemere Bog the desktop target
frame read “8 Bogtoad, 189 / 189”. The chosen toad was about 7 m
away. Its ring, level and ordinary enemy dot were missing from the
minimap. The archived `src/ui/hud.ts:771` subtracts player X for
both axes. The ordinary dots at line 774 and the focus at line 790
both project world Z through that X calculation. With the hero near
(207, 107) and the toad near (212, 112), the map treats it as 95 m
north of the hero. That falls outside the drawing radius. See
`toad-focus.png` and `toad-windup.png`.

**Sighting and reply.** I opened an actual chat report about
Silverquill. Clicking “the Archery Green Brazier” opened the map
with that brazier ringed and named. There had since been another
sighting. Choosing “Where was it?” asked about that latest creature,
Goldcap Mossling. Its teller, Fergus Brack, answered that it was
south-west of the Gate Brazier and a short walk away. The follow-up
serves the newest sighting even if you just inspected an older one.
See `d-sighting-map.png`.

**Ford and mill.** I walked the direct line from the Ford bowl to
the mill. It still meets the round tower near (132.6, 66.2). This
time I could turn alongside it, walk through the shoulder between
buildings and reach Ride the Millrace at (133.7, 56.8), without a
jump or relocation. See `d-mill-wall.png` and `shoulder3.png`.

**Old Hush.** The ring began with the boss upright. He bowed forward
with his arms down during recovery, with stars above him. The black
outer edge made the ring visible on pale slate. I healed, returned
to melee and reduced his health from 28,188 to 16,559 before the
fight turned. After my defeat I woke at Last Rest. A normal title
reload also restored me there with 480 HP and no active boss.
See `boss-ring.png`, `boss-bowed.png`, `boss-combat.png` and
`resume.png`.

**Portrait controls.** Tapping the visible text of “the Stile
Brazier” in a wrapped chat report opened the map with a named pin
at (41, 80). In a separate sighting Hazel Thimble answered “Where
was it?” with a bearing and an estimate of 80 paces. Dragging from
(176, 790) to (177, 851) closed the map, journal, character sheet
and pack on the first attempt. Return to the road moved the hero
from (9, -5) to (0, -9). During a bog fight the menu explained why
it refused. From Glim's safe underground market it returned me to
the surface, about 87 m above where I had been. See
`p-link-real.png`, `p-chat-reply.png`, `p-fight-road.png` and
`market-road.png`.

**Bog pack and Snuffer Hunt.** On portrait I repeated the bog approach
until the game selected a level-8 toad at (211.7, 105.0) with the hero
at (207, 107). Again the minimap omitted it. In both layouts the
toads showed pale throats as they crouched. The next striker carried
a small coloured mark above its head. At fight speed it competed with
the name and health bar. See `p-bogselect0.png`, `toad-mark.png` and
`p-toad-reach.png`. At Thicket-edge I lit the brazier and struck a
level-4 snuffer during its reach. Afterwards the board showed 1/3
and I still had zero snuffer kills. Other snuffers got through to the
fire. This is a distinct activity even in the first encounter.
See `snuff0.png`, `interrupt0.png` and `p-hunt-board.png`.

**Crossing and courses.** The Ford coffer's inscription told me to go
up to the signpost, left and across the planks. The fingerpost has a
dark arrow visible against its pale board. Following that route by
touch put me 0.97 m from the flag and opened the Ride prompt. Two
steering corrections earned bronze at 17.10 s. At the loan-boar start
the bronze card cleared. Straight thumb input reached gate 2/11.
Archery ran its full minute with the boar unlocked. Zero hits gave a
single result card with a crosshair tip and the 300-point bronze
target. See `p-finger.png`, `p-path4.png`, `p-mill-medal.png`,
`p-loan-gate.png` and `arch-result.png`.

**Long Stair and Stile.** Following the stair by touch, I saw a dark
roof face dominate the first bend at (29.9, -4.7). By (58.8, -10.9)
I could see the stair and attackers clearly. On a second approach
with short forward stick holds, rock hid the whole hero at about
(32.7, -3.1) and (35.8, -3.2). Two approaches point to a local camera
problem in an otherwise walkable stair. At the Stile, four quarter
turns kept the hood visible. The foreground flame was thinner than
on the third pass, but the bowl and stand still covered some of the
lower legs on the first turn. See `p-stair0.png`, `p-stair1.png`,
`p-bend4.png`, `p-bend5.png` and `p-orbit0.png`.

**Faces, inventory and performance.** On the phone, Teasel's seated
conversation now moved her brows, lids and mouth. The mouth rotated
through about one radian over 235 frames. At Dunmow's, the price
preview correctly predicted a two-acorn balance. The purchase added
one cake to the stack. Desktop and portrait each produced a 16.7 ms
median and p95 across 181 animation-callback intervals on the same
Mac. During a separate boss encounter the mixer was running and the
music gain fell as low as 0.12 during the sampled ring windup.
Concurrent sounds also affected that gain. See `face-teasel.png`,
`p-purse-preview.png` and `shop-actual.png`.

### Scores against the third pass

**7.67/10 overall, up from 7.15.** The equal-weight average of the
six groups passes the 7.5 bar. The lowest row is U6 at 6/10. The
mean across all 56 individual rows is 7.70. Parentheses give the
row's change from the third pass. Each row has one concrete ask
for the requested 8/10 or 9/10 target.

| Group | Third | Fourth |
|-------|------:|-------:|
| Graphics | 7.17 | 7.67 |
| Zone and content | 7.33 | 7.92 |
| MMO systems and play | 7.25 | 7.67 |
| Animation and detail | 6.75 | 7.50 |
| UI and HUD | 7.27 | 7.82 |
| Polish | 7.14 | 7.43 |

#### Graphics

- **G1 Look and feel** | 8/10 (+1) | played. The paper pond gave the coloured hood a clear place in the opening. From the Stile the distant turf now breaks into patches.
  **For 9/10** Carry the distant wash through the steep banks, where a hard colour boundary still outlines the slope.
- **G2 Detail of the zone** | 7/10 (0) | played. The Ford coffer, the small pennants and the shelf wares rewarded a closer look. At normal play distance the bog-bank marks read as rows again.
  **For 8/10** Vary the spacing between neighbouring hatch clusters on the bare bog bank.
- **G3 Light and image** | 7/10 (0) | played. Old Hush and the hero kept their silhouettes against the cold floor. The Stile flame still laid yellow over the player's shoulder at one angle.
  **For 8/10** Reduce the flame opacity where it crosses the near shoulder.
- **G4 Composition** | 8/10 (0) | played. The loaner's first hoop stayed above its ears. The hearth reveal held both the hero and Old Hush through the first ring.
  **For 9/10** Ease the camera sideways as a foreground stone enters the line between player and boss.
- **G5 Biomes look distinct** | 8/10 (+1) | played. The open bog, grassy Ford approach and purple-lit Stair could be identified without reading their region labels.
  **For 9/10** Give the bog's far bank a broken line of reeds that reads across the water at combat distance.
- **G6 Effects** | 8/10 (+1) | played. The shock ring's dark outer edge stayed visible across the slate. The dodge and the warning could be read in the same fight.
  **For 9/10** Keep the outline one pixel wider on the pale floor seams directly in front of the hero.

#### Zone and content

- **W1 First five minutes** | 8/10 (0) | played. I walked from the paper pond, clicked Wren and accepted First Light. The third fire released my steering and Wren paid 12 acorns.
  **For 9/10** Include the innkeeper's name in the first reward line so the player knows where the new money goes.
- **W2 Zone depth** | 8/10 (+1) | played. The Ford path linked a coffer, a sign, the sluice crossing and a playable ride. I could return by the mill shoulder.
  **For 9/10** Let the player inspect the coffer's route inscription again after opening it.
- **W3 Zone quests** | 8/10 (0) | played. The gate fire advanced the return objective. Hand-in completed First Light and named the new chapter. My first mossling advanced its hunt immediately.
  **For 9/10** Show the next giver's location on the chapter-complete card.
- **W4 Zone enemies** | 8/10 (+1) | played. With four toads in the water, the pale throat and lowered body showed a leap coming. Overlapping heads still made it hard to tell which one would travel.
  **For 9/10** Keep the incoming toad's throat visible above the waterline through its deepest crouch.
- **W5 Special bosses** | 8/10 (+1) | played. Old Hush bowed after the ring. I got back into range, traded damage and healed before ultimately dying.
  **For 9/10** Give the last half-second of his recovery a distinct rising-head pose so I can judge my final safe swing.
- **W6 Combat activities** | 8/10 (+2) | played. I struck a level-4 snuffer during its reach at the Thicket-edge Brazier. The board moved from 0/3 to 1/3 with zero snuffer kills.
  **For 9/10** Let selecting the Snuffer Hunt mark one eligible lit brazier on the map.
- **W7 Non-combat activities** | 8/10 (0) | played. At level 1 the barrel paid bronze in 17.10 seconds. A loan boar reached gate 2/11 and archery scored a full minute independently.
  **For 9/10** Show which barrel gate cost time on the result card.
- **W8 Exploring pays** | 8/10 (0) | played. The Stile coffer raised my purse from two to 24 acorns. The Ford coffer paired its reward with directions to another activity.
  **For 9/10** Display the coin gain beside the scratched route clue long enough to read both.
- **W9 Density and flow** | 8/10 (+1) | played. The old dead end became a loop. I could take the marked crossing or recover from the direct line at the tower without jumping.
  **For 9/10** Set the fingerpost against a darker backing so the turn can be recognised before the player reaches the crest.
- **W10 Built well** | 7/10 (0) | played. The sluice and mill shoulder were walkable. A dark roof face still filled most of the phone view at the first covered stair bend.
  **For 8/10** Cut back the side of the overhang visible from the normal approach near (30, -5).
- **W11 Happenings** | 8/10 (+1) | played. A live Silverquill sighting opened the named brazier on the map. The teller of the latest Goldcap sighting answered my follow-up.
  **For 9/10** Attach the follow-up to the individual sighting the player has just opened.
- **W12 Pillars and signature** | 8/10 (0) | played. The same act of lighting a fire woke the yard, advanced the quest and changed the terms of the last fight.
  **For 9/10** Give the Cold Hearth relight a brief travelling band of colour that reaches the boss.

#### MMO systems and play

- **M1 Feels alive** | 8/10 (+1) | played. Fergus Brack answered my question about his Goldcap sighting with a bearing, distance and landmark. Other residents reported events independently.
  **For 9/10** Keep a small timestamp on sighting lines so I can judge which report is still timely.
- **M2 Levels and bands** | 7/10 (0) | played. A level-8 pack punished mistakes and the boss remained dangerous at level 20. The selected toad's level reached the target frame and disappeared from the bog minimap.
  **For 8/10** Project the selected foe's level badge from its position relative to the hero on both axes.
- **M3 A hub** | 8/10 (0) | played. Wren, Dunmow, Glim and the physical board supplied a quest, two distinct shopkeeper conversations and my current bounty tally.
  **For 9/10** Let the innkeeper's bounty-board line place a temporary marker on the gate.
- **M4 Quests, chat, shops as systems** | 8/10 (0) | played. The first reward, cake purchase, field kill and clickable chat report all changed the expected quest, economy or map state.
  **For 9/10** Offer a Track button on the map pin created from a chat report.
- **M5 Loot and economy** | 8/10 (+1) | played. The shop preview said two acorns would remain after the ten-acorn cake. Buying it left exactly two and increased the stack by one.
  **For 9/10** Show how many additional cakes I can afford beside the selected price.
- **M6 Core loop** | 8/10 (0) | played. A mossling advanced my quest, earned a title and paid acorns. Food restored HP during the hearth fight.
  **For 9/10** Show the active hunt's progress alongside the payout when a kill advances both.
- **M7 Combat is fun** | 7/10 (0) | played. The crowd had a single next-striker mark. In the bog the small warning above a nameplate was easy to miss while watching the ring at my feet.
  **For 8/10** Enlarge the next-striker glyph on portrait and give it a dark backing.
- **M8 Movement and mounts** | 8/10 (+1) | played. I walked through the narrow mill shoulder and rode a loan boar from a correctly aligned start. The first gate accepted my steering.
  **For 9/10** Let the rider shift weight into the bend just before the boar commits to the turn.
- **M9 Camera controls** | 7/10 (0) | played. The boss reveal and loan start framed their subjects. Repeating the first stair bend under forward thumb input took the camera completely into rock.
  **For 8/10** Shorten the camera boom before it enters the roof at the first covered stair bend.
- **M10 Audio (coverage)** | 7/10 (+1) | played. I sampled 85 animation frames of ring windup with the mixer running. The music gain fell during the encounter. Handset playback remains unverified.
  **For 8/10** Verify the warning can be picked out on a physical phone at its normal game volume.
- **M11 World systems and return** | 8/10 (0) | played. Defeat charged the displayed mending cost. I woke at Last Rest with full health, and Carry On returned there with no boss active.
  **For 9/10** Put the safe fire's name directly under Carry On on the title.
- **M12 Verdict** | 8/10 (+1) | played. The Ford, first quest, shop, chat and checkpoint held together across separate play sessions. A wrong minimap bearing was the clearest navigation failure.
  **For 9/10** Make a foe directly ahead occupy the correct minimap position anywhere in the zone.

#### Animation and detail

- **A1 Main character model** | 8/10 (+1) | played. The hood curl, scarf and staff stayed distinct against the paper pond. At normal phone scale the hood read as a folded shape from behind.
  **For 9/10** Give the two boots slightly different highlights so their overlap still reads in side view.
- **A2 Main character motion** | 8/10 (+1) | played. The hood tipped back during a real thumb run and settled near upright at rest. The loose cloth helped sell the stop.
  **For 9/10** Let the planted foot finish its step before the standing idle takes over after a short stick drag.
- **A3 Combat animations** | 7/10 (0) | played. The staff sweep, dodge and bright hit numbers were readable. In the crowded phone fight several numbers landed nearly on top of the staff hand.
  **For 8/10** Offset simultaneous hit numbers sideways by impact order.
- **A4 Enemy models** | 7/10 (0) | played. The toads' heads read above the water. Four robed bodies on the Stair still merged around their feet against purple stone.
  **For 8/10** Light the lower edge of the nearest attacker's robe against the stair tread.
- **A5 Enemy animations** | 7/10 (+1) | played. The toad crouch and Old Hush's spent pose gave attacks recognisable ends. Nearby bogtoads still took similar resting poses between attacks.
  **For 8/10** Give the next waiting toad an asymmetric weight shift before its attack tell.
- **A6 NPC models** | 8/10 (+1) | played. Wren, seated Teasel and Dunmow were distinguishable in portrait conversation. Dunmow's broad lower face read clearly in profile.
  **For 9/10** Carry the innkeeper's cheek and jaw shape through the beard at the three-quarter angle.
- **A7 NPC animations** | 8/10 (+2) | played. Teasel blinked and moved her mouth and brows while seated. In the previous pass only her lids moved during the line.
  **For 9/10** Pause the speech-mouth cycle during a full stop in the displayed sentence.
- **A8 Mounts and creatures** | 7/10 (0) | played. The saddle and ears stayed clear during the loan start. The rump dip was subtler than the rider movement at portrait distance.
  **For 8/10** Increase the vertical motion of the outside haunch on the first fast turn.

#### UI and HUD

- **U1 Title screen** | 8/10 (+1) | played. The desktop title offered click or key on a dark strip. The portrait prompt was readable and accepted a tap.
  **For 9/10** Keep a brief visible pressed state while the live title hands over control.
- **U2 Loading screen** | 8/10 (+1) | seen in a shot. The portrait loading still used the paper village and handed over to the same view. I could read the stage and the bounty-board tip.
  **For 9/10** Leave the current tip available on the title screen until the player taps Begin.
- **U3 HUD minimal** | 8/10 (+1) | played. The bronze result showed the 0.2 seconds needed for silver, then cleared when I accepted the boar run. The new countdown had its own space.
  **For 9/10** Collapse the Give up prompt during the countdown, restoring it once the race clock starts.
- **U4 HUD on the phone** | 8/10 (+1) | played. One 61 px downward drag from the foot closed each of the map, journal, character sheet and bag.
  **For 9/10** Add a small grip where the swipe starts so a first-time player can discover it.
- **U5 HUD on desktop** | 8/10 (0) | played. Clicking Wren, using the number keys, opening a map link and starting a ride from the keyboard all worked at desktop size.
  **For 9/10** Give a keyboard focus stop to each named place link in zone chat.
- **U6 Minimap** | 6/10 (-1) | played. The bogtoad was selected within striking distance. The minimap lost its ring and level because its vertical coordinate used the hero's X position.
  **For 8/10** Use the hero's Z coordinate for the vertical projection of both individual markers and the selected ring.
- **U7 Zone map** | 8/10 (+1) | played. All six region names fitted portrait and the level bands were readable. A chat link zoomed to the named brazier.
  **For 9/10** Keep the pinned place label clear of nearby course icons at the chat-opened zoom.
- **U8 Character and inventory** | 8/10 (+1) | played. The pack showed the cake count, sale value and a full-health message. I could use food from the quick slot during combat.
  **For 9/10** Show the time left on the food cooldown beside the pack's Use one button.
- **U9 Quest HUD and log** | 8/10 (0) | played. I could see the two meadow goals in the journal. The first kill produced 1/6 without opening a menu.
  **For 9/10** Keep the fire count visible for a moment when the kill tracker takes focus.
- **U10 Chat and shop UI** | 8/10 (0) | played. Dunmow's inventory remained readable with two acorns. A place in a sighting opened the map, and the reporting traveller answered a question.
  **For 9/10** Put a reply affordance beside the linked place in each sighting.
- **U11 Hints once, no dev chrome** | 8/10 (+1) | played. Archery started with its own controls, with the boar unlocked. Jenny's unrelated line remained on screen at the shooting lane.
  **For 9/10** Defer nearby encounter dialogue during a timed activity's opening countdown.

#### Polish

- **P1 No placeholder** | 7/10 (0) | played. The cold chamber had slab seams, vein marks and domed mushrooms. At combat distance several distant pillars still read as plain blocks.
  **For 8/10** Cut a recognisable tapered silhouette into the three tallest background pillars.
- **P2 No slop** | 8/10 (+1) | played. The first title paid out once and the course-to-course transition cleared the previous result. The portrait shop showed the unaffordable purchase state correctly.
  **For 9/10** Give the Ford coffer inscription priority over unrelated notices when its lid opens.
- **P3 Holds up in a 360° orbit** | 7/10 (0) | played. A complete Stile orbit left part of the lower body behind the rim. On the second stair descent, the roof hid the entire hero for two samples.
  **For 8/10** Apply an occlusion cutout to cave roof faces that lie between the camera and the hero.
- **P4 Physics** | 8/10 (+1) | played. I walked the mill shoulder and sluice. Return to the road worked in the yard, and in the Lantern Market it sent me 87 m up to the surface.
  **For 9/10** Choose the nearest walkable approach on the current underground level when returning to a road.
- **P5 Stability** | 8/10 (0) | played. Combat, defeat and a normal title reload completed. Last Rest restored full health after defeat, and repeated phone panel dismissals did not stall input.
  **For 9/10** Add a resume test that quits during the 2.2-second boss recovery and verifies the safe checkpoint.
- **P6 Frame rate** | 7/10 (0) | played. Both layouts ran on the same Mac. A short emulated phone run cannot establish sustained handset frame times.
  **For 8/10** Measure p95 below 33 ms over ten minutes of medium-tier play on a physical phone.
- **P7 Sanity check of done** | 7/10 (0) | played. The phone panel gesture, safe return and mill shoulder held up. A nearby foe still disappeared from the minimap in a live fight.
  **For 8/10** Add a rendered minimap regression check with the hero's X and Z about 100 m apart.

### Test limits

These are observations from the pinned game. I compared the supplied
round-six frames against their targets separately. The first quest
acceptance and reward were real inputs, with the first two lit fires
staged for the third-fire retest. Midgame and endgame checks also
used staged chapters. I observed the defeat and return path from
Old Hush. I did not see his victory sequence or play every level
continuously. Phone input, layout and frame timing were emulated.
Sustained physical-device GPU performance, one-handed reach in hand
and speaker playback remain unverified.


## Fifth pass

Build `e3844f1ae01839c900e9a91252cec064ff3036f7`, archived from
main after pulling. The game loaded from that archive with its normal
clock and HUD. Desktop used a new save at 1440 by 900. On the opening
walk I took Wren's quest and lit the pond, shrine and gate in that
order. First Light paid 12 acorns. Buying a Honey Cake at Dunmow's
counter left two. The six screenshots from loading through purchase
are in `astra/shots/fifth/`.

### Opening route

On desktop I finished The Meadow Wakes in the same save, with all four
fires lit and six mosslings defeated. Teasel paid 30 acorns, three
Honey Cakes and an Ember Sling. I could see the red health bar in
combat and the gold objective on the map. The purchase preview, bag,
journal and settings were all reachable from the keyboard. The pedlar
at her cart opened a close view from the Talk prompt. The cart wheel,
cloth bolts and the shape of her hat all remained in frame.

At level 3 I held movement into the well-house. The rope stopped me
at (15.5, -5.4) and the prompt gave both the level band and Wren's
reason for barring the stair. From about a metre away the roof and
the back of the hero's hood took up most of the right half of the
screen. See `yard-bar-d.jpg`. At the board I could read the
Snuffer Hunt's distinction between striking at a brazier and killing
a snuffer. Sorrel Dunning answered my question about Rosethorn with
the Toadstool Dell Brazier, south-west, 170 paces.

The desktop save cleared A Wick Gone Missing, descended at the Great
Oak and reached the Lantern Market. An ascent from the market floor
at y 150 landed at y 236. I walked west off the deck and returned to
Wren. At the Great Oak the lighting change made a useful landmark.
Over the pool in the Root Halls several dark, straight root shafts
ended in a line above the water. See `roots-field-d.jpg` in the
preliminary frames.

After my first thistledown glide I landed in the cut east of the hill.
Near (97.7, 87.9), the arrow pointed straight at Bryony in the Hollow.
Walking on that bearing for 8.98 s moved me 2.05 m across the ground
and 3.35 m up the bank. The next useful landmark was outside the
frame. Return to the road put me on a walkable line and I reached
Bryony. Reuse the exit path for goals beyond this bank.
See `ford-bank-bearing-d.jpg` and `ford-bank-road-d.jpg`.

### Test setup correction

During a preliminary run I found that closing a browser measurement
session could restore a 1280 by 577 viewport. I repeated the opening
from new saves with a persistent viewport and sampled both the game
canvas and browser dimensions throughout. The preliminary route
measurements above describe world coordinates. The layout scores use
the repeated runs. Portrait input used Chromium touch events.

On the repeated portrait opening, the projected standing body occupied
16.3% of the screen from 68.6% to 84.8% of its height. A single tap
started play. I bought the same cake and closed each of the map,
journal, bag and character sheet with a 61 CSS pixel downward drag.
At Marigold's first greeting the camera briefly framed the flowers
while her line was already typing. A second approach centred her face
at (201, 229) on the 402 by 874 display once the shot settled.
Compare `pedlar-talk-p.jpg` with `cart-settled-p.jpg`.

Before the location jumps the verified saves showed 20.6 game minutes
on desktop and 10.6 on portrait. Desktop completed four chapters and
glided into the meadow in chapter five. Portrait finished the meadow,
fought Burrbeard and returned to the snuffers after a death. During
the measured part of that opening I recorded 1,038 trusted touch
presses, zero mouse presses and zero key presses on the portrait page.

### Ten changes I would make first

The names in the evidence column refer to JPEGs in `astra/shots/fifth/`.
Coordinates give world X and Z unless a height is stated.

| ID | Severity | Where to reproduce | Evidence |
|----|----------|--------------------|----------|
| F01 | Major | Quarry tower (196, -133) | `pit-leg32-p.jpg` |
| F02 | Major | Long Stair (52, -9) | `bend-52-p.jpg` |
| F03 | Major | First-glide bank (98, 88) | `ford-bank-bearing-d.jpg` |
| F04 | Major | Lantern Market, Return to the road | `market-roadback-p.jpg` |
| F05 | Major | Level-8 bog pack, turning in melee | `bog-sweep-p.jpg` |
| F06 | Minor | Cold Hearth, light the bowl | `arena-ring-p.jpg` |
| F07 | Minor | First greeting across Marigold's cart | `pedlar-talk-p.jpg` |
| F08 | Minor | Chat, tap a place then ask about it | `sighting-map-d.jpg` |
| F09 | Minor | Take several hits in the bog | `watch-numbers-d.jpg` |
| F10 | Minor | Orbit the lit Stile from the bank | `stile-1-p.jpg` |

1. **Keep the quarry exit marker on the near side of each corner.**
   I followed the rolling marker towards Flint. At (196.1, -132.6) it
   pointed to (200.5, -131.1) through the stair tower. I kept pushing
   and a Geode Cobble reached me. I went from 340 HP to death. I repeated
   the approach from (196.6, -133.8), steering first to (194.4, -130.8)
   and then to (199.1, -128.7). I walked up the ramp to Flint with all
   340 HP in 42.8 game seconds. Neither exit test used a jump. The
   desktop marker run from the pit floor reached Flint in 60.5 seconds.
   See also `posts-recovered-p.jpg` and `pit-result-d.jpg`.
2. **Keep one tread and the hero visible through the first covered bend.**
   Both 93-sample stair approaches reached the 0.4 m minimum camera
   distance. The roof occupied the phone view near (52, -9) and the
   body faded completely in the sequence. The pale hushling hems were
   readable on the open flight. Cut back the roof between lens and
   hero before reducing body opacity.
3. **Give the return to Bryony a first waypoint on the road.** After
   the glide the objective was 107 m away. Walking directly toward it
   for nearly nine seconds gained two metres horizontally. The Ford's
   plank route to the mill worked on both layouts. The failed bearing
   goes from the landing bank back toward the Hollow.
4. **Make Return to the road preserve the underground layer.** At the
   market counter both layouts moved from (-44.5, 149.9, 23.8) to
   (-52.0, 237.0, 7.3), a rise of 87.1 m. Offer the market path or
   lift foot when the menu action begins in the market.
5. **Keep the warning readable as a leaping toad leaves the frame.**
   On each layout one off-screen hop hit without a matching edge mark
   in my samples. Another gave 0.05 s on desktop and 0.02 s on portrait.
   Two desktop tongue hits gave 0.65 and 0.67 s. I matched damage to
   the attacker's bearing frame by frame. Turning could have carried
   a previously visible attacker off screen just before impact. The
   measurement establishes what warning was visible at the edge.
6. **Protect the near ring stroke from the ignition flare.** I lit the
   bowl while Old Hush was in frame. On portrait its pale flame washed
   across the hood and the near orange arc. Mask the flare across the
   hero and the first two metres of the warning circle.
7. **Wait for Marigold to enter the shot before typing.** Approach from
   the flowers and tap Talk. Her first line began over the flowers.
   From the opposite approach the camera settled on her face at
   (201, 229) CSS pixels. Use the face crossing the central half of
   the screen as the signal to start the first line.
8. **Attach the reply to the sighting I opened.** The Quarry Road link
   opened the map at (107, -67). Once a newer sighting arrived,
   “Where was it?” followed that newer conversation. Keep the speaker
   and sighting together on the selected message.
9. **Keep overlapping damage numbers in separate horizontal lanes.**
   A group sweep produced a readable fan. In the same kind of packed
   fight successive red damage values could rise on nearly the same
   line before the earlier one expired. Reserve a lane for the
   lifetime of each number.
10. **Cut the Stile bowl rim back over the lower body.** Drag around
    the lit bowl on the bank. The hood stayed visible around the orbit,
    but the rim and flame still crossed the lower body. Start the cut
    at the hero's belt on the near side of the rim.

### What held up in play

The selected level-8 bogtoad had a ring and a legible 8 on the actual
minimap on portrait. The next striker showed a mark as its pale throat
swelled. The new faces also read in motion. I sampled Wren, Teasel and
Dunmow for 185 rendered frames each on each layout and saw movement in
the lips, brows and lids. See `bog-focus-p.jpg`, `watch-toad-p.jpg`
and `face-teasel-p.jpg`.

I started the mill course and the Boar Run on each layout. The mill
awarded bronze on both, 0.1 s short of silver. The boar started
facing through its first hoop. Each archery attempt recorded a
completed zero-point run. The desktop card gave aiming advice and
the 300-point bronze threshold. In the market 14 acorns bought one
oil, raising my stack from one to two. I used it from the pack.
On the portrait weapons list, one continuous drag moved the list
161 CSS pixels and I equipped the Thistle Longbow. The six portrait
tray buttons were each 48 pixels wide and had readable names.

**Mistfall on the Giant.** My first chapter setup left the earlier
giant encounter active. Its foreman joined the hold, so I excluded
that death from the balance verdict. I repeated with the preceding
giant encounter marked complete and food bought from Dunmow. In
66.04 game seconds I defeated all 16 attackers in three waves using
the touch combat controls. Their sampled heights were 280.00 to
281.70 m and the farthest was 14.39 m from the crown centre. I had
251 HP at the end and the beacon objective advanced. No attacker
was moved or given damage by the setup. The airborne-wave blocker
from the earlier phone playthrough did not recur. See
`prepared-crown-result-p.jpg`.

**Old Hush and the ending.** Both layouts lit the bowl and beat the
28,194 HP boss with an axe. Desktop ended at 103 HP. On portrait I
first died with 5,678 boss HP remaining and returned at Last Rest
with the arena empty. I won the provisioned repeat with 418 HP.
From the first to last live boss samples the winning fights spanned
38.3 s and 41.8 s. Old Hush bowed after his ring and began to raise
his head near the end of recovery. Both keepers took the bowl as
their target 3.50 s after ignition. A desktop reload retained the
victory. For a separate ending check I staged the last two chapter
hand-ins, collected the ember from Wren, lit the hearth and returned
to her. The desktop card read “Morning, all the way down.” See
`arena-outcome-p.jpg` and `fix09-zone-card-d.jpg`.

### Code findings on the archived build

The diff from the fourth-pass build touched 149 files under `src/`.
I checked the recent commit log, then read the changed paths behind
the failures above.

- `src/game/roadback.ts:30` selects the nearest road using horizontal
  coordinates. Line 33 places the hero at the surface terrain height.
  This accounts for the measured market-to-surface jump on both layouts.
- `src/game/vias.ts:208` classifies the west side of the quarry tower.
  Lines 209 to 212 project the hero onto a route segment and return
  a point farther along it. Test the segment from (196.1, -132.6) to
  (200.5, -131.1) against the tower when changing that projection.
- `src/game/game.ts:190` updates the camera each frame. During an
  obstructed view, `src/game/camera.ts:270` creates arrays of pitch
  candidates with `flatMap` and line 271 copies them into another
  array at the extreme pitches. Iterating the existing pitch tables
  directly would avoid those allocations. I did not measure a frame
  stall attributable to them.
- In a live 181-frame desktop sample, both the contact-shadow pool
  and the speaker list kept the same array and first record. The
  original C01 and C02 allocation regressions stayed fixed.

### Scores against the fourth pass

**7.78/10 overall**, against 7.67 in the fourth pass. The six groups have equal weight. The mean of the 56 individual scores is 7.80. The lowest score is 7/10.

| Group | Fourth | Fifth | Change |
|-------|-------:|------:|-------:|
| Graphics | 7.67 | 7.67 | +0.00 |
| Zone and content | 7.92 | 7.83 | -0.08 |
| MMO systems and play | 7.67 | 7.75 | +0.08 |
| Animation and detail | 7.50 | 8.00 | +0.50 |
| UI and HUD | 7.82 | 8.00 | +0.18 |
| Polish | 7.43 | 7.43 | +0.00 |

#### Graphics

- **G1 Look and feel** | 8/10 (0) | played. The ochre coat and blue water give the sleeping yard two points of colour. I could see the hills turn green from inside the yard at the third fire.
  **For 9/10** Break the hard line between the green hillside and its still-white upper slope.
- **G2 Detail of the zone** | 8/10 (+1) | played. The cart had individual cloth bolts, the quarry had cut steps and pennants, and the bogtoads had spots I could see at attack distance.
  **For 9/10** Give the root shafts over the Root Halls pool irregular tips where they enter the water.
- **G3 Light and image** | 7/10 (0) | played. The unlit arena separated the hood from the slate. At ignition the pale flare covered the portrait hero and the near edge of the orange warning.
  **For 8/10** Mask the brightest part of the flare over the hero and the nearest two metres of the ring.
- **G4 Composition** | 7/10 (-1) | played. Old Hush rose inside the shot and Wren settled into a close-up. From one approach Marigold’s first words appeared over flowers before she came into view.
  **For 8/10** Start typing the first line when the speaker’s face enters the central half of the portrait frame.
- **G5 Biomes look distinct** | 8/10 (0) | played. I could tell the chalky pond, the reed-lined bog, the giant’s cut quarry and the slate hearth apart even with the location label covered.
  **For 9/10** Give the wet bog bank one patch of tall reeds that also reads against the night sky.
- **G6 Effects** | 8/10 (0) | played. The expanding orange circle, projectile and damage numbers each had distinct shapes in the bog. Fire and the ring competed at the hearth.
  **For 9/10** Keep the warning’s dark outer stroke visible through the ignition bloom.

#### Zone and content

- **W1 First five minutes** | 8/10 (0) | played. On both fresh saves Wren gave me First Light. The third fire woke the coloured yard, and the return paid 12 acorns.
  **For 9/10** Name Dunmow and the price of a crumpet on the first reward card.
- **W2 Zone depth** | 8/10 (0) | played. The Ford coffer, fingerpost, plank crossing, mill starting flag and water landing formed a walkable circuit on both layouts.
  **For 9/10** Leave the coffer’s route inscription available to inspect after it opens.
- **W3 Zone quests** | 8/10 (0) | played. The Meadow Wakes counted four fires and six mosslings. The Wick quest kept running after I had all five snuffers and still needed another wick.
  **For 9/10** After the fifth snuffer, change the highlighted line to the remaining wick count.
- **W4 Zone enemies** | 8/10 (0) | played. I fought mosslings, snuffers, bogtoads and robed hushlings. The toad’s pale throat showed up during a real windup.
  **For 9/10** Hold the pale throat above the surface through the lowest part of the pre-leap crouch.
- **W5 Special bosses** | 8/10 (0) | played. I beat Old Hush with the axe on both layouts. His head came up at the end of recovery, and two keepers targeted the hearth 3.50 s after I lit it.
  **For 9/10** Give each keeper a visible path to the bowl while the ignition flare is still on screen.
- **W6 Combat activities** | 8/10 (0) | played. I fought all three Mistfall waves on the Giant’s crown on portrait. All 16 enemies stayed within 1.71 m of crown height and the hold completed.
  **For 9/10** Show the number of attackers still standing beside the current wave number.
- **W7 Non-combat activities** | 8/10 (0) | played. Both mill runs awarded bronze, 0.1 s short of silver. On portrait the loaner started facing down-course and passed gate 1.
  **For 9/10** Name the missed gate or slow split when the barrel result quotes the silver margin.
- **W8 Exploring pays** | 8/10 (0) | played. At the two meadow coffers the portrait purse rose from two to 26 to 47. On desktop it went from two to 28 to 52.
  **For 9/10** Keep the route clue beside the open lid while the reward feed counts the items.
- **W9 Density and flow** | 7/10 (-1) | played. After the first glide the 107 m marker for Bryony pointed into the bank. Nearly nine seconds on that bearing gained 2.05 m horizontally.
  **For 8/10** Lead the player down to the nearest road before pointing across the bank near (98, 88).
- **W10 Built well** | 7/10 (0) | played. The Ford and the desktop pit exit were walkable. On portrait the direct marker led me into the tower wall, where the pack killed me. Steering around its north corner got me to Flint with full health.
  **For 8/10** Put a turn marker at the tower’s north corner so a thumb following the arrow clears the flight.
- **W11 Happenings** | 8/10 (0) | played. The Quarry Road sighting opened a map pin at (107, -67). A quick reply asked about the latest sighting, which could be a different one.
  **For 9/10** Attach the follow-up question to the particular sighting I tapped.
- **W12 Pillars and signature** | 8/10 (0) | played. The first fires coloured the yard, a market hearth opened a travel route, and the Cold Hearth gave me a timed attack opening against Old Hush.
  **For 9/10** Send a narrow band of colour from the bowl to the boss when that opening begins.

#### MMO systems and play

- **M1 Feels alive** | 8/10 (0) | played. Sorrel Dunning answered the Rosethorn question with a brazier, bearing and distance. Other travellers posted sightings while I played the chapter.
  **For 9/10** Show the age of a sighting beside the speaker’s name.
- **M2 Levels and bands** | 8/10 (+1) | played. In the bog I could read 8 on the minimap beside the foe at striking distance. The level-3 well-house prompt explained the band ahead.
  **For 9/10** Print the enemy family beside the level when I keep a minimap target selected.
- **M3 A hub** | 8/10 (0) | played. Wren supplied the quest, Dunmow sold me food, Marigold had weapons, and the gate board showed my current Mossling Hunt tally.
  **For 9/10** Let the innkeeper put a short-lived pin on the gate board when I ask for work.
- **M4 Quests, chat, shops as systems** | 8/10 (0) | played. Buying changed my pack and purse, snuffer kills advanced the story, and a place link in chat opened the matching map pin.
  **For 9/10** Keep the selected sighting highlighted when I return from its map pin.
- **M5 Loot and economy** | 8/10 (0) | played. First Light paid 12, a Honey Cake cost 10, and the receipt left two acorns and four cakes in the pack on both layouts.
  **For 9/10** Keep the last purchase price beside the new stack count until I leave the counter.
- **M6 Core loop** | 8/10 (0) | played. The first chapter funded a purchase. Meadow kills and four fires advanced the next chapter, and the hand-in paid coins, food and a new weapon.
  **For 9/10** Put an Equip action on the reward card when the first sling arrives.
- **M7 Combat is fun** | 7/10 (0) | played. I beat the quarry hold and Old Hush by touch. Two portrait hops hit from off screen. For one I found no matching edge mark. For the other I found one just 0.02 s before impact.
  **For 8/10** Keep the same attacker’s edge cue visible through the camera turn into a hop.
- **M8 Movement and mounts** | 8/10 (0) | played. I glided from Thistle Hill, rode the market lift and steered a loan boar through its first gate. The glide could leave me below an unmarked bank.
  **For 9/10** Mark a safe first-glide landing on the Hollow side of the cut.
- **M9 Camera controls** | 7/10 (0) | played. On portrait the wall reduced the boom from 7.11 m to 0.19 m. At the stair bend the rig briefly withdrew the entire body, and a rock face filled the view near x 52.
  **For 8/10** Preserve a view of the next tread when the follow camera reaches its 0.4 m minimum.
- **M10 Audio (coverage)** | 7/10 (0) | played. The running audio graph ducked during Old Hush’s windups. Both layouts reached a music gain of 0.25 in the ring samples.
  **For 8/10** Check the ring cue against music and rain on a handset speaker at normal volume.
- **M11 World systems and return** | 8/10 (0) | played. After defeat on portrait, Carry On restored the hero to Last Rest. After desktop victory, reloading preserved the boss flag and left the ring empty.
  **For 9/10** Put the saved brazier’s name directly under Carry On.
- **M12 Verdict** | 8/10 (0) | played. I could finish four chapters from a new desktop save and navigate a marked level-8 fight. Route recovery at the Ford bank still called for the menu.
  **For 9/10** Give return objectives a route off the steep bank west of the mill stream.

#### Animation and detail

- **A1 Main character model** | 8/10 (0) | seen in a shot. The orange hood, bent lamp staff and separate boots remained legible on the pale pond bank at normal portrait scale.
  **For 9/10** Break the single dark shape where the right boot meets the end of the staff.
- **A2 Main character motion** | 8/10 (0) | played. The hood and staff moved separately as I left the pond. I could see the turn into the run and the return to a standing pose on portrait.
  **For 9/10** Let the planted foot finish the last short step before switching to idle.
- **A3 Combat animations** | 8/10 (+1) | played. The staff sweep connected with several bodies. Hits in a tight sequence spread sideways, but successive red damage numbers could still sit on the same vertical line.
  **For 9/10** Reserve separate lanes for incoming damage numbers whose lifetimes overlap.
- **A4 Enemy models** | 8/10 (+1) | played. Dappled toad heads stood above the bog water. On the stair, a pale robe hem made the nearest hushling separable from its tread.
  **For 9/10** Separate the hands from the robe silhouette when two hushlings approach shoulder to shoulder.
- **A5 Enemy animations** | 8/10 (+1) | played. The next toad had the striker mark as its throat swelled. During Old Hush’s recovery I could see his head rise before he resumed chasing.
  **For 9/10** Keep one side of the toad’s crouch lit when the next attacker turns away from the fire.
- **A6 NPC models** | 8/10 (0) | played. Marigold’s brim, beard and blue coat and Wren’s lamp made their settled close-ups easy to distinguish. The shop counter kept the speaker’s name visible.
  **For 9/10** Keep the pedlar’s eyes clear of the hat brim at the first three-quarter angle.
- **A7 NPC animations** | 8/10 (0) | played. Across 185 rendered frames per speaker, Wren, Teasel and Dunmow moved mouth, brow and lids. The close views made the performance legible.
  **For 9/10** Pause the mouth at punctuation long enough to match a visible pause in the line.
- **A8 Mounts and creatures** | 8/10 (+1) | played. The loan boar carried the rider through a fast turn and the next gate. The ears and saddle stayed distinct in the countdown view.
  **For 9/10** Let the outside rear hoof hold its plant long enough to read at portrait scale.

#### UI and HUD

- **U1 Title screen** | 8/10 (0) | played. The desktop title accepted Enter. The portrait title accepted a tap on the live pond view. Both started level 1 with First Light available.
  **For 9/10** Hold the pressed Begin label through the first step of the camera move.
- **U2 Loading screen** | 8/10 (0) | seen in a shot. The pond, title lettering, progress bar and a readable tip were visible while the game loaded on portrait.
  **For 9/10** Keep the last loading tip available until the player dismisses the title.
- **U3 HUD minimal** | 8/10 (0) | played. The fresh desktop pond had one menu glyph and no health plate. On portrait the four action circles left the quest and minimap visible.
  **For 9/10** Delay the dodge lesson until the current danger cue is clear of the tracker.
- **U4 HUD on the phone** | 8/10 (0) | played. A downward drag from the foot closed the map, journal, bag and character sheet on the fresh portrait save.
  **For 9/10** Give the four windows the same small grab handle at their foot.
- **U5 HUD on desktop** | 8/10 (0) | played. Enter began play. The keyboard opened every book, E opened conversations, and mouse input picked replies and bought food.
  **For 9/10** Give keyboard focus to each linked place in the chat history.
- **U6 Minimap** | 8/10 (+2) | played. With the hero near (207, 107), a nearby toad had both a ring and a legible 8 beside the player arrow on the actual minimap.
  **For 9/10** Shift the selection badge outward when the foe and hero markers nearly coincide.
- **U7 Zone map** | 8/10 (0) | played. The portrait hills map fitted all six region labels; tapping the Quarry Road Brazier in chat opened that location at (107, -67).
  **For 9/10** Offset the selected label when it covers another nearby course or quest symbol.
- **U8 Character and inventory** | 8/10 (0) | played. The Longbow initially sat behind the portrait detail pane. A continuous upward swipe moved the list 161 CSS pixels, exposed its row and let me equip it.
  **For 9/10** Leave a visible scroll indicator on the weapons list while a ranged weapon is below the fold.
- **U9 Quest HUD and log** | 8/10 (0) | played. The journal showed a completed First Light and the next giver. It let me read the two meadow objectives while the compact line followed the current one.
  **For 9/10** Keep a small second counter visible while both meadow objectives are in progress.
- **U10 Chat and shop UI** | 8/10 (0) | played. Dunmow’s counter clearly showed the price and remaining purse, and the named location in a traveller’s report opened the map.
  **For 9/10** Add a reply button beside the linked place in each sighting.
- **U11 Hints once, no dev chrome** | 8/10 (0) | played. The roll lesson appeared in my first meadow fight. After a chapter jump a previously queued boar tip appeared on the stair. I saw no duplicate roll lesson in the fresh opening.
  **For 9/10** Discard a queued activity tip when the player leaves that activity.

#### Polish

- **P1 No placeholder** | 8/10 (+1) | played. The Cold Hearth had tapered pillars, a slab floor and a distinct standing bowl. The quarry had a built ramp, cut steps and warning pennants.
  **For 9/10** Give the otherwise straight Root Halls shafts a fork or taper at the waterline.
- **P2 No slop** | 8/10 (0) | played. The third fire, first hand-in and shop receipt agreed across the two new saves. The desktop save completed the snuffer hand-in and reached the next two chapters.
  **For 9/10** Time the first dialogue letters to the completed speaker cut, particularly at Marigold’s cart.
- **P3 Holds up in a 360° orbit** | 7/10 (0) | played. The lit Stile orbit kept the hood in view. In the stair approach the minimum boom reached 0.4 m on both layouts and the hero briefly disappeared.
  **For 8/10** Cut the overhang in the line of sight near x 52, z -9 before fading the hero completely.
- **P4 Physics** | 7/10 (-1) | played. The desktop hero climbed out of the pit. In the market, Return to the road moved me from y 149.9 to y 237.0 on both layouts.
  **For 8/10** Choose a walkable point on the current underground route for Return to the road.
- **P5 Stability** | 8/10 (0) | played. The old chapter 3 hand-in advanced. A normal reload after desktop victory preserved Old Hush’s defeat and the quest to light the hearth.
  **For 9/10** Add a resume check for leaving the game while the hearth’s three-second opening is active.
- **P6 Frame rate** | 7/10 (0) | played. On this Mac, 38,579 portrait animation-frame intervals over the opening gave a 16.7 ms p95. The verified desktop opening gave 16.8 ms across 74,231 intervals.
  **For 8/10** Measure ten minutes on a physical medium-tier handset with a p95 below 33 ms.
- **P7 Sanity check of done** | 7/10 (0) | played. The minimap projection and crown-wave reach both survived live checks. The remaining quarry failure took the phone player from full health to defeat beside the tower.
  **For 8/10** Add a portrait arrival test that follows the quarry marker from the tower’s south side under ordinary combat pressure.

### Scope and limits

The fresh timings end at the first chapter or location jump. Later tests
used chapter, level, equipment, checkpoint and starting-position setups
in the isolated build. Running the courses, buying supplies, walking
the pit, fighting and taking the final quest rewards used the game
controls. In the first portrait stair attempt the hero was still down
from the bog fight. I discarded it and repeated the full approach
alive. This pass includes a desktop Grindle attempt at level 9. I dealt
771 of 5,547 HP before dying. I did not complete that dungeon here.
The continuous portrait story and its disclosed interventions are in
`docs/PLAYTHROUGH-PHONE-R1.md` on the earlier build.

The late camera, UI and combat comparisons used a Mac running Chromium
at 1440 by 900 with mouse and keyboard or at 402 by 874 with emulated
touch, DPR 3. Animation-frame intervals and audio gain came from that
machine. Physical thumb reach, performance on a medium-tier phone and
the mix through handset speakers remain unmeasured. I did not test
every possible quarry fall, time the first-title notification again,
or replay all 13 chapters continuously on the fifth-pass build.

## Sixth look

All seven picture changes are **better**. The largest difference is
visible from the Thornring. The Great Barrow now has a dark entrance
where I previously saw blue sky through the hill. The smallest change
is in the distant tree crowns at ordinary framing.

I pulled `efa838624bfec316546608e09f24d4672b847d34` and ran it
beside the fifth-pass archive, `e3844f1`. Each linked comparison has
the fifth pass on the left and the pulled build on the right. I used
the same world-space camera, lens, clear weather, hour and story setup
in both builds. Each half is a real 1440 by 900 desktop frame at high
quality. The HUD is hidden to expose the scenery. Coordinates are X
and Z in metres.

1. **Better** for meadow flowers close up. On the Stile approach at
   (50, 65), the white flower at the bottom has a gold eye and a gap
   between each blunt petal. At left the pink bells hang off alternating
   sides of a stalk. The old head was a white star, and the old pink
   spike was a straight string of diamonds. Even in shade the yellow
   flower heads make a third silhouette.
   [Meadow flowers][six-flowers]
2. **Better** for the night yard and pond. At 23:00 from (8, 19), the
   garland formerly made an almost continuous white oval. On the new
   water the near rim is a cool, interrupted line, while the orange
   reflection leads back to the lamps across the yard. The flower
   flecks on the slope behind the house have receded. The near-left
   reeds and bank are still visible.
   [Night yard and pond][six-night]
3. **Better** for standing stone lichen. From (-101, 157) the blue-marked
   stone on the left has several irregular pale crusts descending one
   side of its face. Stone still shows between them. Even on the
   shadowed side I can distinguish those patches from the luminous
   concentric sign. The same face used to be nearly uniform grey.
   [Standing stone lichen][six-lichen]
4. **Better** for the well-house roof. From the yard side at (10, 10),
   dark moss breaks the long lower edge, pale rounded patches pick up
   the ridge light, and loose straw hangs below the trim. Previously
   most of the slope was a single striped yellow plane. The biggest
   foreground moss clumps still have conspicuously straight sides.
   [Well-house roof][six-roof]
5. **Better** for roots and dripstone in the Root Halls. Across the pool from
   (-142, 55) the hanging roots narrow, bend and fork at several
   heights. The dark pole that crossed the old right foreground has
   gone. In the lower pair, the stone rising from the pool has curved
   shoulders between courses. It still has a sharp cap, but the old
   hexagonal shelf halfway up has softened enough to read as stone.
   [Root Halls, pool and dripstone detail][six-roots]
6. **Better** for the Great Barrow doorway from the Thornring. From inside
   the rings at (-125, 133), about 70 m from the entrance, I could see
   blue between the uprights and above the lintel in the old picture.
   Both openings now contain shadowed rock. The sunlit cut in the
   hillside leads the eye straight to a dark, recessed doorway.
   [Great Barrow from the Thornring][six-barrow]
7. **Better** for far tree crowns. The upper pair shows the hillside from
   (4, 22). Look at the broadleaf trees at lower left. At ordinary
   scale the change is slight. The lower pair narrows the lens from
   the same position. The oak about 168 m away has a small raised
   lobe and an uneven lit shoulder where the earlier outline turned
   along long straight edges. The conifers help locate the same trees
   in both frames.
   [Far tree crowns, hillside and detail][six-crowns]

[six-flowers]: /private/tmp/claude-501/s/350859987179/scratchpad/astra/shots/sixth/meadow-flowers.jpg
[six-night]: /private/tmp/claude-501/s/350859987179/scratchpad/astra/shots/sixth/night-yard-pond.jpg
[six-lichen]: /private/tmp/claude-501/s/350859987179/scratchpad/astra/shots/sixth/standing-stone-lichen.jpg
[six-roof]: /private/tmp/claude-501/s/350859987179/scratchpad/astra/shots/sixth/well-house-roof.jpg
[six-roots]: /private/tmp/claude-501/s/350859987179/scratchpad/astra/shots/sixth/root-halls.jpg
[six-barrow]: /private/tmp/claude-501/s/350859987179/scratchpad/astra/shots/sixth/barrow-from-thornring.jpg
[six-crowns]: /private/tmp/claude-501/s/350859987179/scratchpad/astra/shots/sixth/far-tree-crowns.jpg
