# Round 1 item check

Build `f91b975cf983872b27cebac454260236cabef88c`, pulled main, 4 December 2026. I ran an isolated archive in Chromium at 1440 by 900 with mouse and keys and at 402 by 874 CSS pixels with touch input. The portrait device was emulated. Each layout started with a fresh save. For locked and late-game checks I staged chapter, level, equipment, lit fires or arrival position, then used the game controls for travel, purchases, claims and combat. Timings use the game clock and screenshot dimensions use CSS pixels.

## Fix 01. Loading

**done**. Each fresh launch showed the painted pond, a rotating lore or control line, and loading progress before the title accepted input. The slope, house and pond stayed upright across the sampled loading, title and first playable frames in both layouts.

[loading desktop](media/v2/round1/fix01-loading-d.jpg) · [portrait](media/v2/round1/fix01-loading-p.jpg)  
[title desktop](media/v2/round1/fix01-title-d.jpg) · [portrait](media/v2/round1/fix01-title-p.jpg)

## Fix 02. Walkable waypoints

**partial**. On a fresh save the marker correctly chose pond, shrine and gate, and on portrait I lit all three on foot. On desktop the shrine-to-gate bearing caught me beside Osier at (-8.6, 14.3) after 19 s of walking, about 16 m short of the marked bowl. Interact opened the basket-maker’s conversation.

[pond desktop](media/v2/round1/fix02-pond-d.jpg) · [portrait](media/v2/round1/fix02-pond-p.jpg)  
[shrine desktop](media/v2/round1/fix02-shrine-d.jpg) · [portrait](media/v2/round1/fix02-shrine-p.jpg)  
[gate desktop](media/v2/round1/fix02-gate-d.jpg) · [portrait](media/v2/round1/fix02-gate-p.jpg)

## Fix 03. Ford and Millrace safety

**done**. I took the Ford flame at (80, 112) with Old Gulper at (150, 152), about 81 m away and unaggroed. Both barrel runs finished at (87.5, 123.6) in about 17.15 s with 140/140 health, no pursuing foe, and a retry prompt.

[ford brazier desktop](media/v2/round1/fix03-ford-brazier-d.jpg) · [portrait](media/v2/round1/fix03-ford-brazier-p.jpg)  
[millrace landing desktop](media/v2/round1/fix03-millrace-landing-d.jpg) · [portrait](media/v2/round1/fix03-millrace-landing-p.jpg)

## Fix 04. Roads, stairs and drops

**partial**. Both layouts climbed from the Ford floor at y 223 onto the mill shoulder and back onto the walk, and climbed the quarry road from (150, -134) to (122, -100). Four walking legs down the Long Stair averaged 26.4 to 30.3 degrees, below 35 degrees. The six road samples and these two exits leave maximum local pitch, the bottom of the quarry pit and the other drops uncertified.

[long stair 2 desktop](media/v2/round1/fix04-long-stair-2-d.jpg) · [portrait](media/v2/round1/fix04-long-stair-2-p.jpg)  
[ford exit desktop](media/v2/round1/fix04-ford-exit-d.jpg) · [portrait](media/v2/round1/fix04-ford-exit-p.jpg)  
[quarry desktop](media/v2/round1/borrow4-quarry-d.jpg) · [portrait](media/v2/round1/borrow4-quarry-p.jpg)

## Fix 05. Tracker clearance

**done**. I opened a coffer, started archery and finished the Millrace with the quest tracked. On desktop the archery clock occupied x 644 to 797 and the tracker started at 1189. On portrait the timed run hid the tracker, the bronze result sat below the restored tracker with about 6 px clearance, and the coffer notices used the lower lane.

[toast desktop](media/v2/round1/fix05-toast-d.jpg) · [portrait](media/v2/round1/fix05-toast-p.jpg)  
[archery clock desktop](media/v2/round1/fix05-archery-clock-d.jpg) · [portrait](media/v2/round1/fix05-archery-clock-p.jpg)  
[millrace result desktop](media/v2/round1/fix05-millrace-result-d.jpg) · [portrait](media/v2/round1/fix05-millrace-result-p.jpg)

## Fix 06. Bounty board

**done**. I beat Burrbeard with the staff, opened Wanted and claimed his notice. Both purses went from 3,640 to 3,684 acorns and stayed there after closing and reopening the board. The second visit had no Claim button for Burrbeard.

[bounty board desktop](media/v2/round1/fix06-bounty-board-d.jpg) · [portrait](media/v2/round1/fix06-bounty-board-p.jpg)  
[reopen desktop](media/v2/round1/fix06-reopen-d.jpg) · [portrait](media/v2/round1/fix06-reopen-p.jpg)

## Fix 07. Stable and root lift

**done**. I took Bryony's loaner through the dialogue, received one boar treat and saw Turnip arrive and carry the hero in both layouts. At the unlocked lift I used the top prompt at (-36.5, 5.5) and reached the bottom prompt at the same coordinates, descending from y 236.2 to 150.1.

[stable desktop](media/v2/round1/fix07-stable-d.jpg) · [portrait](media/v2/round1/fix07-stable-p.jpg)  
[root lift desktop](media/v2/round1/fix07-root-lift-d.jpg) · [portrait](media/v2/round1/fix07-root-lift-p.jpg)

## Fix 08. Lamp Oil

**done**. I bought one flask for 14 acorns from Glim, selected Lamp Oil in the pack and used it with the flame out. On both layouts the stack fell from one to zero and the carried flame relit underground without visiting a brazier.

[lamp oil desktop](media/v2/round1/fix08-lamp-oil-d.jpg) · [portrait](media/v2/round1/fix08-lamp-oil-p.jpg)

## Fix 09. Finale order

**done**. I lit the Cold Hearth with Old Hush still alive at 28,188 HP and fought him to zero on each layout. The dawn and Wren's epilogue followed his fall, and advancing the final line produced the Zone complete card with a Keep playing button. For the hand-in I separately earned the last ember from The Long Stair and restored the post-fight checkpoint, because the initial late-chapter setup omitted that item.

[hush alive desktop](media/v2/round1/fix09-hush-alive-d.jpg) · [portrait](media/v2/round1/fix09-hush-alive-p.jpg)  
[fight outcome desktop](media/v2/round1/fix09-fight-outcome-d.jpg) · [portrait](media/v2/round1/fix09-fight-outcome-p.jpg)  
[zone card desktop](media/v2/round1/fix09-zone-card-d.jpg) · [portrait](media/v2/round1/fix09-zone-card-p.jpg)

## Fix 10. Aim toggle

**done**. With the sling equipped and the desktop pointer captured, two right clicks changed melee to ranged and back to melee. On portrait the corresponding two taps on Swap produced the same three states.

[aim desktop](media/v2/round1/fix10-aim-d.jpg) · [portrait](media/v2/round1/fix10-aim-p.jpg)

## Fix 11. Staff against wisps

**done**. I entered the bog camp with a staff and attacked during recovery, without jumping or swapping to ranged. Both saves recorded three wisp kills. The portrait sample included a recovering wisp at 3/183 HP, and the desktop dip brought a target within 0.8 m horizontally.

[wisp dip desktop](media/v2/round1/fix11-wisp-dip-d.jpg) · [portrait](media/v2/round1/fix11-wisp-dip-p.jpg)

## Borrow 1. Camera

**partial**. At the fresh pond spawn the portrait hero occupied about 17% of the height near y 69% to 85%, but near Wren a standing-body projection reached 28%. Talking pulled the lens to about 2.9 m and the Burrbeard exchange kept both figures visible. A portrait edge mark preceded the next health loss by 0.55 s in a pack, desktop took two hits without a sampled mark, and the tested wall approach did not reliably shorten the boom.

[hud at rest desktop](media/v2/round1/borrow3-hud-at-rest-d.jpg) · [portrait](media/v2/round1/borrow3-hud-at-rest-p.jpg)  
[talk desktop](media/v2/round1/borrow1-talk-d.jpg) · [portrait](media/v2/round1/borrow1-talk-p.jpg)  
[foe frame desktop](media/v2/round1/borrow1-foe-frame-d.jpg) · [portrait](media/v2/round1/borrow1-foe-frame-p.jpg)  
[wall desktop](media/v2/round1/borrow1-wall-d.jpg) · [portrait](media/v2/round1/borrow1-wall-p.jpg)

## Borrow 2. Travellers and chatter

**done**. The running roster contained 12 named travellers and the camera saw six on desktop and seven on portrait in the first five game minutes. The unread badge appeared and a quick-reply joke drew a reply after about 3 s on desktop and 2.4 s on portrait. After the initial line, sampled unsolicited lines were about 30 to 49 s apart, and Fennick, Ashby, Bryony and Osier visited 2, 2, 3 and 2 distinct stops respectively on each layout.

[yard travellers desktop](media/v2/round1/borrow2-yard-travellers-d.jpg) · [portrait](media/v2/round1/borrow2-yard-travellers-p.jpg)  
[quick reply desktop](media/v2/round1/borrow2-quick-reply-d.jpg) · [portrait](media/v2/round1/borrow2-quick-reply-p.jpg)

## Borrow 3. Resting HUD

**partial**. At the fresh pond I counted four groups (menu, map, tracker and actions), with health absent at rest and present in combat. The phone had five fixed buttons initially and seven during archery, while desktop already had 13 separately visible buttons at rest. Each sampled tutorial appeared once on that save, and the ordinary coffer messages came one at a time with a 2.5 s duration setting, but queued messages displaced them after about 1.4 to 1.5 s.

[hud at rest desktop](media/v2/round1/borrow3-hud-at-rest-d.jpg) · [portrait](media/v2/round1/borrow3-hud-at-rest-p.jpg)  
[toast desktop](media/v2/round1/fix05-toast-d.jpg) · [portrait](media/v2/round1/fix05-toast-p.jpg)  
[foe frame desktop](media/v2/round1/borrow1-foe-frame-d.jpg) · [portrait](media/v2/round1/borrow1-foe-frame-p.jpg)

## Borrow 4. Countries and roads

**partial**. I walked a 34 to 50 m road leg in each of Meadow, Thicket, Bog, Downs, Ridge and Quarry on both layouts, then opened the map. The bog water, thicket canopy and quarry steps were recognisable, but Ridge and Meadow still shared the bright grass, pale daylight and rounded trees in these views. The fork approaches and stretches of bare road did not establish a level-labelled sign at every fork or a dressed group every 40 to 60 m, even with the map's country bands available.

[map bands desktop](media/v2/round1/borrow4-map-bands-d.jpg) · [portrait](media/v2/round1/borrow4-map-bands-p.jpg)  
[meadow fork desktop](media/v2/round1/borrow4-meadow-fork-d.jpg) · [portrait](media/v2/round1/borrow4-meadow-fork-p.jpg)  
[quarry fork desktop](media/v2/round1/borrow4-quarry-fork-d.jpg) · [portrait](media/v2/round1/borrow4-quarry-fork-p.jpg)  
[ridge desktop](media/v2/round1/borrow4-ridge-d.jpg) · [portrait](media/v2/round1/borrow4-ridge-p.jpg)  
[meadow desktop](media/v2/round1/borrow4-meadow-d.jpg) · [portrait](media/v2/round1/borrow4-meadow-p.jpg)  
[thicket desktop](media/v2/round1/borrow4-thicket-d.jpg) · [portrait](media/v2/round1/borrow4-thicket-p.jpg)  
[bog desktop](media/v2/round1/borrow4-bog-d.jpg) · [portrait](media/v2/round1/borrow4-bog-p.jpg)  
[downs desktop](media/v2/round1/borrow4-downs-d.jpg) · [portrait](media/v2/round1/borrow4-downs-p.jpg)  
[quarry desktop](media/v2/round1/borrow4-quarry-d.jpg) · [portrait](media/v2/round1/borrow4-quarry-p.jpg)

## Borrow 5. Old Hush

**partial**. At the Last Rest Brazier both heroes had a safe respawn before entering the ring, and Hush showed a narrow marked lane with walkable ground on either side. I measured the lunge wind-up at 1.45 s on desktop and 1.41 s on portrait, and lighting the hearth set a 3.00 s exposure. The first snuffer targeting the hearth arrived 31.43 s after ignition on desktop and 30.96 s on portrait, leaving about 28 s between the opening expiring and the keepers targeting the fire.

[last rest desktop](media/v2/round1/borrow5-last-rest-d.jpg) · [portrait](media/v2/round1/borrow5-last-rest-p.jpg)  
[safe lane desktop](media/v2/round1/borrow5-safe-lane-d.jpg) · [portrait](media/v2/round1/borrow5-safe-lane-p.jpg)  
[open hearth desktop](media/v2/round1/borrow5-open-hearth-d.jpg) · [portrait](media/v2/round1/borrow5-open-hearth-p.jpg)
