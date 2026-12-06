# Historical High Beacon and Mistfall views

The [camera lock](benchmarks/high-beacon-historical-camera-lock.json) records original `01d4b2e` desktop and portrait frames for the high summit, lower tower and Mistfall lenses. The original production bundle SHA-256 is `67a69867b2141130c6de252dd0e6f63b3624e25b0bf60fa8824a109067071883`.

R42 `c786120` reproduced all six historical lenses with zero position and FOV differences. The largest rotation difference was 0.0000025 degrees. The verifier also matched environment, render settings and story state. These are exact staged lens checks. The normal beacon walks and physical ridge probes have separate receipts.

Original images and camera receipts are in `/tmp/mossgate-r42-ridge-01d4b2e`, the immediate predecessor takes in `/tmp/mg42-r41-before`, and the R42 native takes in `/tmp/mg42-official`. The complete R42 catalogue queue uses the six historical locks alongside the 40 existing walking and camera controls.
