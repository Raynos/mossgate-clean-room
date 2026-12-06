# Ordinary boundary walks

The six selectors `reachable/boundary-{east,north,south}-{outward,along}` capture the world perimeter in both desktop and portrait. Each starts from a staged legal position on the playable surface. Normal W input reaches the recorded stop. The desktop right-mouse drag or portrait touch drag then looks straight outward or turns about 76–79 degrees along the same edge. Chase collision and camera damping remain active through the capture.

| Edge | Start X,Z | Requested stop X,Z | W ticks | Final distance inside edge | Worst sampled foot-to-surface distance |
| --- | --- | --- | ---: | ---: | ---: |
| East | 239, −12.5 | 247.5, −12.5 | 80 | 3.47 m | 0.046 m |
| North | 137.5, −240 | 137.5, −247 | 64 | 4.05 m | 0.234 m |
| South | −212.5, 239 | −212.5, 247.5 | 80 | 3.47 m | 0.102 m |

On R52 `73169f4`, all 896 samples across the 12 captures passed the dry capsule and solid, non-hole terrain checks. All 12 finished grounded. The receipt records world and normalized screen coordinates at sampled points on the 250 m edge, including clearance above the playable heightfield along each sightline. Within-frame projections support visual inspection of the seam. The ordinary east and north captures show blue or white openings from both headings, and the outward south capture crosses a clear strip in the foreground. The along-edge south view also documents the adjacent nearly closed join.

The observed R52 frames and trace receipts are in `/tmp/mossgate-r56-native-r52-trial/reachable/`. Run `tools/media/shoot.mjs` with the six selectors, `--view p,d --receipts --no-same-stage`. These walks augment the five literal defect poses and the independently selected all-side and corner sample described in the [public discovery](reviews/round-56-boundary-discovery.json).

All 12 R52 camera and environment receipts matched the [ordinary camera lock](benchmarks/boundary-walking-camera-lock.json) independently captured from the original `01d4b2e` production bundle. Original captures and route receipts are in `/tmp/mossgate-r56-native-original/reachable/`.

The shared evidence archive contains byte-verified copies under `round-56/ordinary-original/` and `round-56/ordinary-r52/`.

## West edge travel

A supplemental route walks 80 W ticks from `[-239, 137.5]` toward `[-247.5, 137.5]`. The outward chase aims at `[-260, 137.5]` and the along-edge chase at `[-251, 156]`, with the same pitches and settle times as the registered routes. The hero remains 3.462 m inside the west edge.

Frozen R55 `cad1e644` and R56 `4526ed3` match in all four lenses and in every sampled projection of the west seam. All 640 capsule checks passed, and the faint join visible in the R55 outward view disappeared in R56. The shared archive stores both sets of raw images and receipts under `round-56/ordinary-west-prior/` and `round-56/ordinary-west-candidate/`. The fingerprinted comparison is `round-56/ordinary-west-receipt.json`. These observations supplement the registered set.
