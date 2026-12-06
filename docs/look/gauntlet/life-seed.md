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
