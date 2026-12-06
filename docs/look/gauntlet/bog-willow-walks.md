# East-bog willow walking controls

Two ordinary routes observe the same rooted `willow1` instance at `[235.1117, 257.9896, 227.2191]`. The near approach walks 82 W ticks upslope and looks at the detailed crown and trunk. The distant approach walks 21 W ticks on the high eastern rim, then turns back about 125 degrees at the normal camera pivot. The native distant branch uses its lower-detail mesh. In both layouts each viewpoint records where the actual trunk and crown project and verifies the terrain clears those lines of sight. All 103 capsule samples per layout passed.

The [camera lock](benchmarks/bog-willow-walking-camera-lock.json) comes from original build `01d4b2e`. Official R51 `0af4e24` matched both endpoints, all four camera positions and FOV values, exposure and story state. The maximum rotation difference was 0.000004 degrees. Original files are in `/tmp/mossgate-r54-willow-01d4b2e/reachable/`, and R51 files are in `/tmp/mossgate-r54-willow-r51-final/reachable/`.

Use `tools/media/shoot.mjs` with the selectors `reachable/bog-willow-near` and `reachable/bog-willow-far-turn`, both `p,d` layouts and `--receipts`. The two walking routes have separate initial positions. The already adjudicated southeast exact lens has its own spatial receipt and stays separate.

Official R54 `55602f0` independently repeated both walks and both layouts. Camera position and FOV matched the original lock exactly, with a maximum rotation difference below 0.000004 degrees. The four native frames and receipts are in `round-54/ordinary-willow/` in the shared evidence archive.
