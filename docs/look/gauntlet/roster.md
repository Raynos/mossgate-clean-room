# Production roster diagnostics

The roster lens uses the real game renderer and model data from a frozen clean build. The yard fixes the light and uses a 38-degree camera on each rig from the front, side and rear. It includes all equipment, residents, enemy variants, elites, mounts and the Lamplighter in the same capture scheme.

```sh
node tools/look/roster.mjs /tmp/frozen-gauntlet http://127.0.0.1:5390 /tmp/roster
```

The run writes a JSON manifest with camera poses, weapon attachment geometry and SHA-256 hashes for each native image, plus section contact sheets. The preview URL must serve the same JavaScript bytes as the frozen run. Captures are isolated previews, and live animation and walk evidence have separate receipts.

## 69f792c

The frozen bundle produced 240 native 640×640 images for 80 subjects. That includes 17 ordinary enemies, 17 rare variants, 16 elites, 20 residents, two mounts, seven equipped weapon rigs and the hero. The output is in `/tmp/mossgate-roster-69f792c`.

- `resident/wren-0.jpg` and `resident/wren-90.jpg` show the ring around Wren's visible eye inserts.
- `weapon/longbow-0.jpg`, `weapon/longbow-90.jpg` and `weapon/longbow-180.jpg` show the weapon silhouette in the isolated stance. The side view places the lowest bow vertex 0.259 m below the yard surface. The held bow uses bone 12, weapL, with local position [0, 0, 0]. These measurements are in `/tmp/mossgate-roster-69f792c-sockets/roster.json`.
- `probe.js` records the live control setup and reads the actual equipped bow geometry. `hero-walk-bow-stowed.png` and `hero-walk-bow-drawn.png` are native 804×1748 frames from a 402×874 viewport at DPR 2. The screenshots show the bow under way in third person and first person respectively.

| Live sample | Bone | Local attachment in metres | Bottom vertex above the hero root | Walk distance |
| --- | --- | --- | ---: | ---: |
| Stowed | 1, spine | [-0.06, 0.04, -0.33] | 0.330 m | 3.041 m |
| Drawn | 12, weapL | [0, 0, 0] | 0.363 m | 2.805 m |
| Idle, drawn | 12, weapL | [0, 0, 0] | 0.141 m | — |

Walking used KeyW with a 36-frame interval in the actual frame loop. The drawn run used KeyR. The probe stages the initial spawn once in a public Hollow lane. The sampled geometry stayed above the hero root. The three measurements establish clearance only at the sampled ticks.

## Longbow carry and Wren's eyes

The comparison uses the fifth-build production asset `index-C_9qgzEa.js` and a build from the same source with four character and attachment modules replaced, `index-DAmnbhHj.js`. The side preview puts the lowest bow vertex 0.336 m above the yard surface, up from −0.259 m. Its model spans 1.484 m tip to tip along the local vertical axis at unit scale. The grip sits in the left palm and the lower limb swings clear of the boots as the arm takes its weight. Across 112 pose updates per state, minimum clearance was 0.318 m in carry, 0.273 m in a stride and 0.027 m through the stride-to-aim transition.

On a normal 402×874 gameplay viewport, KeyW carried the drawn bow 3.067 m. Over 40 movement ticks its lowest vertex cleared the terrain under that vertex by at least 0.304 m. Holding and releasing attack fired one shot. KeyR returned the weapon to the spine and restored third person. The stowed walk covered 3.729 m and retained 0.400 m of clearance. Native frames and control receipts are in `/tmp/astra-char-release-live/charcheck`. The corresponding yard views and geometry measurements are in `/tmp/astra-char-release-exact`.

Wren's eyes use curved painted surfaces and her pupils turn toward the visitor. The village portrait captured 0.037 radians of eye rotation alongside a 0.354-radian head turn, then sampled the resident's blink at 0.291 m on the lid bone's local Z axis. The closed skin covers the catchlights and both irises. Front, turned and blinking portraits are paired in `/tmp/astra-char-wren-pairs.jpg`. The earlier frames are in `/tmp/astra-char-live-prior/charcheck`.
