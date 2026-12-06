# Playable Hollow approach at dusk

The 18:36 variant walks the established public road from beside Ashby's eaves toward the market and pond. Both layouts use 89 W ticks via the game input handler, then the ordinary chase camera with a touch drag or right mouse drag. The player finishes grounded at `[0.2000, 236.1354, -23.0180]` with 0.307 m of settling after key release.

The [camera lock](benchmarks/hollow-ashby-road-dusk-camera-lock.json) comes from original build `01d4b2e`, SHA-256 `67a69867b2141130c6de252dd0e6f63b3624e25b0bf60fa8824a109067071883`. Exact R41 build `fb44645` matched its position, FOV, story state and lighting time in both layouts. The desktop verifier reported a rotation delta of 0.0000017 degrees and portrait reported zero. The original native files are in `/tmp/mossgate-ashby-dusk-01d4b2e/reachable/`; the R41 files are in `/tmp/mossgate-ashby-dusk-r41/reachable/`.

| R41 layout | Image SHA-256 | Route receipt SHA-256 |
| --- | --- | --- |
| Portrait | `716559d7b0c1d48fa3ff7b10ff1e68423e1b2d146af9a0e1da6d7eba246e1e1c` | `b93f43ac6c6e06f7cff6601d62d5fcff558a204fc421e90044432b4e721b1ed3` |
| Desktop | `aee5cf0a77e377a743796deb4fff8e79c3d5108fd5136479af97e0991a600011` | `bcb14ef665e769481a9a37fd0cdebdfb53e77e7733e3ec4dc3de1d7f36ab085b` |
