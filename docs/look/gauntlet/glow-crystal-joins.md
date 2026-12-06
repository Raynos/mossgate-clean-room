# Cave crystal tips and playable checks

The two public Market-to-Glowworm tunnel views showed blue tips disconnected from their shafts. Both geometry primitives stand on their local base. The shaft uses a two-axis rotation, and the old approximate cone offsets put its base off the actual rotated shaft axis. The repair uses that same rotation to move the cone base to the shaft's end, with a small overlap at the joint.

The procedural probe intercepted all 1,337 generated shaft-tip pairs across five colour combinations. The largest lateral error fell from 3.506 m to less than 0.000001 m. The completed join overlaps by 5.3–40 mm along the shared axis, including shafts tilted up to 37.24 degrees. Shaft properties, cave colliders and spots, lights, and route-prop fingerprints matched across the two builds. Build, waypoints, cave population and dressing verification passed all 44 cases.

The isolated repair pairs official R47 `5616d73` with patch `0e41876`. The exact historical camera transforms `overview/tunnel-market_glow-1-0@3` and `@4` reproduced the defect and the connected points. They are preserved in `/tmp/mossgate-r49-public-crystal-natives/`, with the camera receipt and repeat-control JPEG beside each native frame.

Both native layouts complete a lower 32-tick W approach and an upper 12-tick W approach to the same cluster. Their chase cameras look at the cluster from opposing bearings 175.08 degrees apart. Both runs finish grounded and under the hills. All 44 per-layout dry capsule samples pass in both builds. The lower route shows the full blue cluster beside the market. The upper portrait shows the cluster above a foreground red cap, with the live camera cutaway preserving the hero. The original and repaired native pairs are in `/tmp/mossgate-r49-crystal-route-{prior,candidate}/reachable/`.

The exact geometry-audit JSON SHA-256 values are `7b5fccc2514de5a55285356a3c6debcb6b0065767874d164559c3aaba897ebe4` before and `3dfbaa5752ac500ebef2cd7fde70c6f0133d8a2553bc56158377684835660286` after. The local procedural probe is `/tmp/mossgate-r49-crystal-audit.mjs`. The independently judged official R49 packet uses the registered R48 predecessor.
