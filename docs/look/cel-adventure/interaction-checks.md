# Cel Adventure interaction checks

Worktree QA on 2026-12-05, starting at `550e4fc`. The orbit and village checks used the in-progress production bundle `index-CHSjHxvJ.js`. The fight repeat used `index-C0oKfQeT.js`, with the longer boss fall. Both ran headless Chromium through agent-browser on an Apple M5 Pro using ANGLE Metal. The Cel look was active.

## Play through the village and ridge

[Interaction contact sheet](play-interactions.webp)

The fresh save started in the village with no flags, lit fires or wake. The walk harness planned against Rapier colliders and drove the movement and jump inputs. It auto-stepped game frames, gave the hero damage protection and allowed jumps where needed. Interaction, dialogue, weapon draw, ride summons and glide taps used browser keyboard events.

- Walked from spawn to Wren, spoke to her and accepted First Light. The hero had the first flame and the quest became active. Wren's conversation used the normal talk camera with the hero grounded.
- Walked gate → pond → inn → shrine → stable → gate across the check. All legs arrived without a fall. Inn → shrine and stable → gate each used one jump. The walk harness used its local approach when starting from a blocked grid cell at some anchors.
- Ignited the shrine, gate and pond with E. The first shrine ignition took local wake from 0 to 1 and the sample 25 m closer to the pond only rose to 0.059. After the gate ignited, wake spread to the yard and reached 0.796 at `(45, 45)` before the pond ignition, then 0.965 on the walk away. First Light reached the turn-in step.
- The rain started through the weather system after the First Light flag. Walked from the lit shrine brazier to the spirit, chose **Share your leaf** with E and watched the shelter. At 3.5 s the leaf was visible and the cine camera live. At the end the flag and quest registered, the leaf came down, the cine released and the same walk continued to the stable.
- Opened Marigold's cart through the greeting and **Browse the cart**. The shop displayed live stock and prices. Toggled staff draw with X and checked the runtime equipment state. In a separate visit to Dunmow, **Sit by the hearth** completed and restored staged health from 37 to 100.
- In a staged 10 m inspection at 47° vertical FOV, Wren's warm lantern and raised handle are visible beside her face. The metal cage is small at that scale. The low inspection lens looks through a rise in the field, and the foreground grass masks her feet. The normal Wren conversation kept the hero grounded and the faces legible above the dialogue.
- Staged a tamed boar, cleared combat camps and started at the Thistledown Drift. F summoned the boar. Steered through five road waypoints to the final approach, gaining 24 m of elevation over about 55 m of trail. F dismounted. Walked to the beacon foot and lit it with E. The fire caught, the morning scene ran, and `morning_broke` and global wake followed.
- At the summit, collected a thistle head with E, then double-tapped Space. The hero entered the airborne glide pose. Separately, staged at the Drift start, used E for the course and flew through the first three hoops with input-driven steering. The late hoops and medal were outside this check.

## Follow-camera orbits

[Desktop contact sheet](orbit-desktop.webp) · [Phone-portrait contact sheet](orbit-portrait.webp)

Each sheet has eight locations and four compass headings. The first four tiles per row are noon, and the last four are midnight, with north, east, south and west in each set. The order is pond, shrine, Thicket, bog, High Beacon, Lantern Market, Glowworm Caves and Cold Hearth. The orbit harness stages a woken world with fires burning, places the hero, sets heading and pitch, then runs the normal collision-aware follow camera. HUD discovery notices can carry over from the previous placement. The underground rows keep their local fire and cave lighting when the surface hour changes.

The hero remained visible with `bodyShown = 1` at all 128 checkpoints. The pond keeps its road and roof lines around the orbit. Shrine grass and flowers reach into the lower half of the shot. In the desktop shelter, the gold cap, face and sprout read together, although flowers overlap the lower coat and belly. The Thicket has a clear path by the fire, with crowns dominating several portrait headings. At the High Beacon the outward directions show the ridge drop and hoop line. The normal follow camera at the tower foot clips the crown in the north-facing portrait tile. At the Lantern Market and Glowworm Caves the caps and lights remain distinct as the camera turns. The Cold Hearth floor holds throughout its orbit, with subdued contrast in the directions away from a fire.

## Fight and fall camera

The fight check spawns the two foes at the positions used by the media kit, runs eight seconds of the real fight camera at 60 simulation steps per second and drives strafes and melee input. The hero is protected so every run yields a full camera sample. The death routine is then invoked directly to isolate the fall. A core counts as in frame when its low, torso and near-top sample points all project inside the image. The body intersection check uses the foe's gameplay radius and height. These measures miss thin extremities and occlusion by background geometry.

| Layout | Mother Brindle, both cores in frame | Old Hush, both cores in frame | Old Hush, fall model in frame |
|---|---:|---:|---:|
| Desktop | 469/469 active frames | 479/479 active frames | 2.40 s |
| Phone portrait | 474/474 active frames | 479/479 active frames | 2.40 s |
| Touch landscape | 470/470 active frames | 470/470 active frames | 2.40 s |

No sampled lens entered either foe's body. By default the model disappeared after about 0.88 s. A boss now falls over 1.25 s, holds the pose and bursts at 2.4 s. Elites retain their existing timing, including Brindle. The sampled Old Hush fall stayed in the live follow camera for all 2.4 s in each layout.

In three Brindle fight frames per layout, hiding the `flora` and `grass` groups and rerendering changed 31–34% of desktop pixels, 20–25% in portrait and 34–36% in touch landscape. This measures all vegetation across the scene plus secondary shading changes, counting a pixel when an RGB channel changes by at least 24 on a downsampled image. The broad footprint exceeds the one-fifth brief. The body projection results above show both performers in frame throughout this particular route. Foliage occlusion on different approach routes remains open.

## Renderer samples

The orbit harness kept the governor active. These are short stationary samples from every staged heading. The table reports total renderer calls and triangles, with the shadow pass counted separately. The balance includes the colour scene and post passes.

| Layout and sample | Total calls / triangles | Shadow calls / triangles |
|---|---:|---:|
| Desktop, pond west at noon | 483 / 3,162,601 | 206 / 910,348 |
| Desktop, shrine east at midnight | 557 / 3,111,836 | 183 / 955,312 |
| Desktop, Thicket east at noon | 551 / 2,760,780 | 134 / 551,414 |
| Desktop, beacon south at noon | 462 / 2,057,142 | 38 / 43,292 |
| Desktop, market north at midnight | 145 / 783,314 | 0 / 0 |
| Portrait, pond west at noon | 438 / 3,038,619 | 205 / 885,799 |
| Portrait, shrine east at midnight | 410 / 2,894,808 | 184 / 965,048 |
| Portrait, Thicket east at noon | 398 / 2,540,063 | 134 / 551,414 |
| Portrait, beacon south at noon | 261 / 1,767,183 | 38 / 43,292 |
| Portrait, market north at midnight | 92 / 375,154 | 0 / 0 |

Both layouts selected High. Desktop rendered at 960 × 540 with DPR 1 and full resolution and grass density. The 402 × 874 portrait viewport had DPR 2 and used 804 × 1748, 724 × 1573 or 643 × 1398 render targets as the governor changed scale. Portrait fine-scatter detail fell to 0.625. There were 768 sampled animation-frame intervals per layout. Median and p95 were 16.7 and 16.8 ms in desktop, and both rounded to 16.7 ms in portrait. No sampled interval exceeded 25 ms. The short samples exclude browser screenshots, transfers between sites and shader warm-up. They do not establish sustained 60 fps or measure a physical handset.

## Reproduce

Serve a production build on localhost. The orbit script writes stills and per-view JSON to a scratch directory.

```sh
node tools/media/cel-orbits.mjs http://127.0.0.1:5196/ /tmp/mossgate-orbit-desktop
node tools/media/cel-orbits.mjs http://127.0.0.1:5196/ /tmp/mossgate-orbit-portrait --portrait
```

The fight script runs in a fresh browser page. For desktop use `960 540 1` with the second argument `false`. For touch landscape use `874 402 1` and `true`.

```sh
export AGENT_BROWSER_SESSION=mossgate-fight-qa
agent-browser open 'http://127.0.0.1:5196/?title=0'
agent-browser set viewport 402 874 1
agent-browser wait --fn 'window.__mg?.time > 0.5'
agent-browser eval --stdin < tools/media/cel-fight.js
agent-browser eval '__celFight("brindle", true)'
agent-browser eval '__celFight("oldhush", true)'
agent-browser close
```
