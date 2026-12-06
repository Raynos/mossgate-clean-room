# Playable Meadow fork at noon

`reachable/meadow-fork-noon` uses the existing Meadow fork walking route and chase-camera sightline at 12:00. Both layouts use 100 W ticks and finish grounded at `[9.1635, 241.8027, 82.5110]`. A centred touch-stick release keeps the original touch build aligned with current controls.

The [canonical camera lock](benchmarks/meadow-fork-noon-camera-lock.json) comes from the exact original `01d4b2e` production bundle. Both fresh R36 `5f8147b` captures and both independently collected R41 discovery frames from the same R36 build match camera position, orientation, FOV and story state exactly.

Original and current native files are under `/tmp/mossgate-fork-noon-01d4b2e/reachable/` and `/tmp/mossgate-fork-noon-r36/reachable/`. The R41 discovery frames are under `/tmp/mg41-discovery/reachable/`. Collect a production run with `node tools/media/shoot.mjs --url http://127.0.0.1:PORT --out NEW-DIRECTORY --q look=cel --view p,d --workers 1 --receipts reachable/meadow-fork-noon`.

The frozen R41 bundle `fb44645` independently replayed the actual W and camera inputs in both layouts. The canonical verifier measured zero translation, rotation and FOV deltas and matched story and render settings. Both layouts ended grounded after 100 W ticks, with 0.552 m of settling after key release. The original native JPEG and route receipts are in `/tmp/mossgate-r41-noon-native/reachable/`.

| Layout | Image SHA-256 | Route receipt SHA-256 |
| --- | --- | --- |
| Portrait | `5977558639d31ee7d089994f227fdebef62a3a6354d28f118bb801334cc806a0` | `e25c7d476ee50ff5d29ab9dab990d64e38a249af0a6ad63bcf12ef024ca9a15c` |
| Desktop | `e6b879ddbc73a2430e3c91c3ce72767afe92f53f856f4f397f3952008c334a5d` | `42b5ac255e01ecdffa70d655c0cfb8576e355c97a6ad3e4b6357bfc05e4fa648` |
