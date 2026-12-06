# Mossgate Hollow · Cel Adventure remaster

The [whole-game production plan](REMASTER-MEGA-PLAN.md) governs the ongoing build and independent visual acceptance.

## Goal

Make walking through Mossgate feel like stepping into the four selected Cel Adventure pictures. The close-up sets character appeal, the rainy shrine sets the player camera, noon in the Hollow sets the village kit, and High Beacon sets distance and scale. Build the forms in code and let lighting reveal them. Carry the flame from pencil into colour. Judge the result in movement on desktop and phone.

Run `pnpm dev` from the game repository and open the local URL printed by Vite. The game starts at [src/main.ts](../src/main.ts). The first playable pass at `01d4b2e` is the baseline for further work. The [shelter comparison](look/cel-adventure/rain-at-the-shrine.webp) pairs that pass with the original and the selected study.

## The four targets

The game reference library was shot on `f985a3c`. Start this implementation from `550e4fc`. The atlas pictures are visual targets. Each link below pairs the chosen plate with the corresponding game camera. They can be compared in the [private remaster atlas](https://mossgate-hollow-remaster-atlas.raynos.chatgpt.site).

| Target | Original | What must read in play |
|---|---|---|
| [Lamplighter and sprout under the leaf](look/targets/cel-adventure/rain-at-the-shrine.webp) | [Shelter event](media/features/rain-at-the-shrine-d.jpg) | Crooked gold cap, dark swept hair, visible eyes, red scarf, teal coat and grounded boots. A round spirit, seedling and cream belly read beneath a single veined leaf. |
| [Rainy shrine approach](look/targets/cel-adventure/wet-spirit.webp) | [Spirit at the shrine](media/features/wet-spirit-d.jpg) | Follow the gold cap through wet grass. Pick out the spirit, green altar and amber flame separately. Read the rain from the ground as well as the sky. |
| [Sunlit starting village](look/targets/cel-adventure/day-noon.webp) | [Noon from the hill](media/features/day-noon-d.jpg) | Roof ridges, thick irregular turf eaves, timber ends and stone courses identify buildings. Trace a continuous path from the gate around the blue pond and into the hills. |
| [High Beacon](look/targets/cel-adventure/10-high-beacon.webp) | [Beacon vista](media/golden/10-high-beacon-d.jpg) | A tapering tower with weight, slit windows and a hot crown anchors the foreground. Tree groups, road bends and successive hill silhouettes give the far country scale. |

## Build order and acceptance

| Step | Work in the game | Evidence to keep |
|---|---|---|
| 1. Capture and establish the light | Freeze the four cameras before editing. Make a Cel Adventure look in the existing WebGL renderer. Use two broad light groups, sky-coloured shade, restrained ink and selective glow. Carry the same sun and weather through actors, terrain, grass and sky. Preserve the sleeping paper landscape, fire-driven wake front and living colours. | Shoot the same cameras with the original ink and cel looks. Compare shadow-side faces, distant hill edges, unlit paper, ignition, night and underground fire. |
| 2. Build the playable shrine | Reshape the lamplighter’s cap, hair, mantle and boots on the current rig. Give the spirit a sprout, cheek patches and a light belly. Shape the shelter leaf around its ribs. Build a moss-topped stone arch, distinct altar and brazier, flower clusters and legible wet ground. | Walk to the shrine, approach the spirit, trigger shelter and regain control. Shoot the close-up and the over-shoulder view in portrait and desktop. Check both faces from the side and back, footsteps, hands and weapon sockets. |
| 3. Rebuild the starting village kit | Generate roof profiles, eaves, structural timbers, recessed doors, shutters and stone bases from seeded house dimensions. Vary the inn, cottages and stable. Dress the cart, gate and pond edge with forms visible from the road. Use exclusions around gates, paths, doors and interactables. | Walk gate → pond → inn → shrine → stable → gate. Open a vendor, light a fire and follow the colour front. Compare all ten Hollow views, including night and rain. Check Wren’s silhouette and grounded feet in the talk camera. |
| 4. Build the hills and beacon | Give the tower a foot, distinct courses, real window reveals and a readable flame basket. Group tree crowns by growth and slope. Break the skyline into near, middle and distant layers and keep road bends visible. Preserve working routes, gliding hoops, collisions and beacon interactions. | Shoot the High Beacon, ride the approach, turn through four headings and launch the glide. Check the near tower and far silhouette on the narrow screen. |
| 5. Carry the kit through the zone | Reuse geometry and shading families with region-specific shapes. Meadow needs grass islands and a visible wake front; Thicket needs gaps around rope bridges; Bog needs reed banks against water; Quarry needs cut faces; Downs needs a recognisable stone skyline. Underground, separate market lamps, glowworm ledges, mill timber and Cold Hearth floor courses. | Compare all 18 goldens and include player-height walk/fight views. Check Brindle under canopy, Old Hush at close range, and the defeat cameras. Retain individual region palettes and landmark identities. |
| 6. Integrate, measure and review | Make cel the normal entry after comparing the slice. Run typecheck, tests and production build. Test a fresh save, the shelter event, village interactions, awake transition and normal progress. Inspect draw and triangle counts, long frames, render scale and grass density on expensive views. | Publish a before/target/after board with build SHA, lens, layout, quality, hour and weather. Record desktop and phone-viewport observations separately from physical iPhone measurements. |

## Implementation map

- **Rendering.** Work in `src/render/look.ts`, `glsl.ts`, `engine.ts`, `grass.ts`, `sky.ts` and `air.ts`. Reuse the existing lamp bake and contact shading. Keep the old ink look available for comparison. A grass clump, a face and a plaster wall should all agree about the sun. Check distant edges and cutout foliage while moving. Bible §§1.8b, 2.4–2.5, 2.8, 3.2, 10.5 and 10.12–10.13.
- **Characters and weather.** Extend `buildHuman` and the existing pose hooks in `src/art/human.ts`. Check draw, ride, glide, talk and rest poses. In `src/game/happenings.ts`, share the spirit construction between appearances, preserve shelter timing, and attach leaf, ribs and drops to one coherent shape. Seed rain and local planting where existing world conventions allow. Bible §§6.1–6.3 and 7.
- **Village and props.** Extend `cottage`, `brazier`, `stoneWall` and the existing static kit in `src/art/kit.ts`. Assign variants in `src/world/hollow.ts`. Keep named spots, sockets, collision footprints and interaction reach coherent with visible surfaces. Merge repeated materials and instance scattered plants. Bible §§4.9, 5.9, 6.2 and 11.7.
- **Terrain and distance.** Use `src/world/flora.ts` for branching crowns and placement, the existing grass shaders for field detail, `src/world/terrainMesh.ts` for land and far-country meshes, and `src/world/landmarks.ts` and `src/world/dressing-ridge.ts` for the tower and approach. Keep walkable grade and collision height aligned. Bible §§5.1, 5.4–5.6, 6.2–6.3.
- **When Blender earns its place.** First try a shaped mesh on the existing rig. If a specific face or garment still fails its dialogue or mounted pose, pilot just that piece in Blender. Verify pivot, scale, deformation, material slots, shadow, low-detail representation and compatibility with the custom rig before expanding the pipeline.

## Validation and rollout

1. Stage desktop, phone portrait and touch landscape from the same state. Keep a scratch output directory per build and look so the reference library remains usable. Use real input for camera, collision, pose and interaction checks.
2. Run the fixed lenses below with the media server running. Repeat with `--q look=ink` for an A/B. Shoot `golden/` for the full golden set and the ten `zone/hollow-*` IDs listed in the village media library for rollout. Use the actual layout/tier recorded by the harness in the board.
3. Use the round‑2 brief for the camera and route checks. Look for hero and foe in frame in 95% of fight frames, foliage below one fifth, and a clear two-to-three-second boss fall. Check a villager’s trade tool at 10 m. Orbit eight focal locations at four headings in daylight and at night. Track unrelated quest, economy and combat fixes on the existing round‑2 backlog.
4. Target a sustained 60 fps at the intended playable settings. Measure colour and shadow work separately where counters permit. A headless portrait run provides scene cost and layout evidence. Record real-device model, settings, frame-time distribution and sustained play interval for a handset claim.
5. For each weak picture, record the lens, one visible fault, its likely system, a change and the repeat shot. If the same fault returns, inspect normals, lighting, masks or camera traces before dressing it again. Promote a technique through the zone once it survives the playable shrine and the noon village.

~~~sh
pnpm typecheck
pnpm test
pnpm build
node tools/media/shoot.mjs --out /tmp/mossgate-cel-slice --view p,l,d --q look=cel features/rain-at-the-shrine features/wet-spirit features/day-noon golden/10-high-beacon
~~~

## Project record

Use this document for the selected round‑2 visual direction. The [V2 plan](REMASTER-PLAN.md) and [look receipts](LOOK.md) explain the existing implementation. The [graphics bible](HOW-TO-GRAPHICS-BIBLE.md), [round‑2 review](REVIEW-R2.md), [build brief](BORROW-R2.md), [capture guide](../tools/media/README.md) and [zone camera index](media/zone/README.md) provide the technical and review evidence.

### Implemented in the game

| Area | What changed | Review material |
|---|---|---|
| Renderer and weather | Broad cel lighting, cooler rain shadows, grouped clouds, distance colour, water highlights and a paper-to-colour wake transition. The new loading stills come from the playable title. | [All golden pairs](look/cel-adventure/golden-comparisons.webp) |
| Hollow and ridge | Seeded turf eaves, varied cottage roofs, visible gables and dormers, masonry shrine, flower beds, connected tree trunks, grove planting, recessed tower lights and three successive mountain ranges. | [Ten starting village pairs](look/cel-adventure/zone-comparisons.webp) |
| Living cast | Newly shaped lamplighter, twenty residents, all thirteen enemy families, normal and rare variants, named elites, both boars and all seven weapons. Eighteen residents carry trade gear; Maeve and Dunmow use their working hand tools. | [84 rendered model views](look/cel-adventure/model-lineup.webp) · [Character camera pairs](look/cel-adventure/cast-comparisons.webp) |
| Shrine and equipment | Ribbed shelter leaf with droplets, sprout spirit with a shaped belly patch, new foxgloves and daisies, local rain pools and ground rings. The raft, quarry bucket, coffer and character-sheet portrait also changed. | [Eight village-life pairs](look/cel-adventure/features-comparisons.webp) |
| Under the hills | Clipped polygon floor courses and ceiling shelves follow seven regional palettes. Folded mushroom margins, caged lanterns, true deep mill openings, iron wheel joints and underwater caustics give the regions distinct materials. | [Market through Root Halls, goldens 14–18](look/cel-adventure/golden-comparisons.webp) |

### Changes made after looking at the game

| What the camera exposed | Revision and repeat check |
|---|---|
| The shelter silhouette was a flat disk, the creature's front was hard to read, and rain patches flashed white. | Shaped the ribbed leaf and rounded belly, then reduced the footprint and glare of the pools. Lowered the flower bed after the portrait repeat. [Shelter, original → study → playable](look/cel-adventure/rain-at-the-shrine.webp) |
| The slope behind the shrine was open lawn and the shelter camera cropped out the higher crowns. | Added short trees and a lower, seeded shrub band outside the wall. The hillside now carries 26 trunks across its depth. [Rainy approach](look/cel-adventure/wet-spirit.webp) |
| Turf roofs hid their timbers and the hero's fringe pierced the cap brim. | Moved the trusses to the facades, added dormers and clarified the roof ridges. Reshaped the cap, hairline, cuffs and boots, then rechecked close-up, mounted and normal follow cameras. [Village at noon](look/cel-adventure/day-noon.webp) |
| The tower's surroundings collapsed into blue haze; mill stone, water and timber shared a slate value. | Rebalanced the outer ranges, lit the openings through real reveals, and differentiated warm timber, amber lights and teal water. [Beacon comparison](look/cel-adventure/10-high-beacon.webp) |
| The title and Mistfall disappeared into pale fog, and the character study placed Marigold between the camera and the hero. | Lowered the sleeping haze and kept timber, hills and rooflines visible in sepia. Repeated the four sleeping views and checked an awake control. Reframed the hero on the south bank with both boots and the pond in view. |
| Old Hush vanished early in the defeat animation. | The fall now settles into its final pose and remains visible for 2.4 seconds. Both actor cores remained in frame in sampled encounters with Old Hush and Mother Brindle. [Route, interaction and fight checks](look/cel-adventure/interaction-checks.md) |

### Replay the review

Run a production build, start the preview at the repository root, and run the atlas script against its URL. It captures the 18 goldens, 10 Hollow views, 8 village-life scenes and 2 cast studies in desktop, portrait and landscape. Each JPEG has a JSON receipt with camera position and orientation, vertical FOV, light, tier, resolution, bundle, draw count and submitted triangles. The [release camera data](look/cel-adventure/camera-receipts.json) gathers all 114 receipts. The source view of the hero is a V2 portrait. All other original plates come from the media library.

~~~sh
pnpm build
pnpm preview --host 127.0.0.1 --port 5211
# In a second terminal
node tools/look/cel-atlas.mjs http://127.0.0.1:5211 /tmp/mossgate-cel-review 3
~~~

The [performance report](look/cel-adventure/performance.md) identifies the hardware, build, sample duration and governor settings. The [interaction report](look/cel-adventure/interaction-checks.md) includes 128 staged orbit views and separates movement, input and state staging. Physical handset timing remains open. The noon village is brighter than its selected painting, the mill stone runs greener, and the portrait follow camera crops the beacon crown when standing directly beneath it.
