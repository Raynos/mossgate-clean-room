# Traveller startup seed

A media seed previously controlled the process-wide `Math.random` stream. Three.js resource creation advanced that stream before Life sampled it. A change in resource creation could move the point at which the same capture read the traveller seed, changing actor placements in otherwise fixed shots. The live game now chooses independent session entropy before building the world. Media and spatial captures supply their explicit seed through their normal browser bootstrap. The traveller map, actor roster and save data are unchanged. A deliberate change in route geometry can still change an actor's position.

The production-browser probe observes `__mg` at startup before the first simulation tick. Its extra-draw cases move the startup global random stream by four draws and observe the same production bundle again. For the pre-fix bundles, the probe matches the live state against the same bundle's traveller constructor and route map to infer the old seed. All eight cases contain 12 actors at simulation time zero.

| Build | Case | Global draws at observation | Traveller seed | Actor state SHA-256 prefix |
| --- | --- | ---: | ---: | --- |
| `17dbf36` | Media | 580470 | 20261543 | `5566bd1d98be` |
| `fffdfd9` | Media | 581942 | 20261341 | `b351727fab2a` |
| `19188f6` | Media | 582206 | 20261556 | `2019319466b2` |
| `19188f6` | Media, four extra draws | 582210 | 20262137 | `08606e633dd1` |
| `5fde74f` | Media | 582204 | 49734321 | `46650ca44eb4` |
| `5fde74f` | Media, four extra draws | 582208 | 49734321 | `46650ca44eb4` |
| `5fde74f` | Ordinary boot A | 582204 | 3822889283 | `736e492f4a2f` |
| `5fde74f` | Ordinary boot B | 582204 | 1225186058 | `240cdb862454` |

Media cases use `0x2f6e2b1`. Five states differed between each adjacent pre-fix pair. Four additional global draws in the same R18 build changed six states, including Tobias, from standing at X/Z 3.90/33.60 to walking at 0.00/−8.00. The patched media states match for all 12 actors despite the additional draws. The two ordinary boots differed for four actors.

To reproduce, build and serve each revision on a separate local port. Pass a JSON array of `{"name":"R18","url":"http://127.0.0.1:5414"}` cases to `node tools/look/life-seed-probe.mjs PLAN.json NEW-RECEIPT.json`. Use `"extra":4` for the shifted global stream and `"ordinary":true` for a browser boot without media seed. The receipt contains IDs, positions, modes, errands, route progress and seed values for each case. Hash `JSON.stringify(case.actors)` to compare the full initial states.

Production build and all 39 life tests passed.

## Official R22 and R23 fixed-input controls

This diagnostic used the served R22 `13693c7` and R23 `7e94b58` production bundles. Each page staged its registered road start through the media adapter. It ran the real rendered game at 60 game ticks per second, dispatched normal keyboard events, then sampled at departure, W release, and 18 ticks after release. The fixed-input lanes followed the Meadow fork approach in both layouts and the Inn approach in desktop. The Meadow used 100 W ticks and the Inn used 74. The camera stayed under its ordinary chase rig. This probe measures the approach and actor state, with Inn service interaction and framing judged separately.

| Lane | R22 changed travellers at departure, approach, stop | R23 changed travellers at departure, approach, stop | R23 player movement |
| --- | --- | --- | ---: |
| Meadow desktop | 5, 5, 5 | 0, 0, 0 | 9.19 m |
| Meadow portrait | 4, 5, 5 | 0, 0, 0 | 9.19 m |
| Inn desktop | 5, 5, 5 | 0, 0, 0 | 6.94 m |

Four extra ambient startup draws changed observable legacy traveller positions and activity in R22. Its biggest enabled rig displacement was 46.64 m in Meadow desktop and 14.98 m in Meadow portrait. The R23 comparison matched all 12 IDs, modes, assignments, world coordinates, headings and enabled rig roots exactly at every sampling tick. The player and camera positions matched within each pair. Fergus Brack was still walking on the R23 Meadow route, with his enabled rig at `[6.9664, 238.8986, 72.8710]` when the player stopped in either layout. An enabled rig can be outside the image.

Three ordinary R23 boots used fresh seeds `965367567`, `180012044` and `2109681179`. Each got the same desktop Meadow input trace. Each pair differed for five or six traveller states at stop, and all three had enabled walking rigs.

Run the same CLI with `"route":"d"` or `"route":"p"` for the Meadow lane, and `"lane":"inn"` to select the Inn approach. The coordinator receipt `/tmp/mossgate-r23-life-route-receipt.json` has SHA-256 `b56a41e5b61c5130f5ba6d127f27db25f48643ccf0899773927a3c5606dcd4d0` and holds all 15 cases, actor names, live positions, modes and headings. The comparison tolerances were 1 mm and 0.1°.
