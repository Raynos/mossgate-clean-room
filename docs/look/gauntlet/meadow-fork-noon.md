# Playable Meadow fork at noon

`reachable/meadow-fork-noon` uses the existing Meadow fork walking route and chase-camera sightline at 12:00. Both layouts use 100 W ticks and finish grounded at `[9.1635, 241.8027, 82.5110]`. A centred touch-stick release keeps the original touch build aligned with current controls.

The [canonical camera lock](benchmarks/meadow-fork-noon-camera-lock.json) comes from the exact original `01d4b2e` production bundle. Both fresh R36 `5f8147b` captures and both independently collected R41 discovery frames from the same R36 build match camera position, orientation, FOV and story state exactly.

Original and current native files are under `/tmp/mossgate-fork-noon-01d4b2e/reachable/` and `/tmp/mossgate-fork-noon-r36/reachable/`. The R41 discovery frames are under `/tmp/mg41-discovery/reachable/`. Collect a production run with `node tools/media/shoot.mjs --url http://127.0.0.1:PORT --out NEW-DIRECTORY --q look=cel --view p,d --workers 1 --receipts reachable/meadow-fork-noon`.
