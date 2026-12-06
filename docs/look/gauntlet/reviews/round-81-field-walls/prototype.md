# Dry field walls in the village and on the roads

The working prototype builds 49 Hollow perimeter spans from irregular masonry courses, narrower joints and unequal capstones. The kit also serves dry walls elsewhere in the zone. The pond rim has its own bank geometry. The village stone mesh grows from 17,184 to 31,192 triangles.

All 123 village colliders and the registered location map match the prototype’s predecessor. Both ordinary stile crossings and the north-yard walk keep their input paths and footing in desktop and portrait. Their recorded camera position, lens and scene time match. The outward desktop camera differs by less than 1.4 × 10⁻¹⁷ in a quaternion component.

These comparisons record the authoring prototype. The blind and hardware checks on the final adjacent builds remain open.

[Signed dawn wall crops](dawn-walls.jpg) · [Ordinary walking views](ordinary-paths.jpg) · [Geometry and route receipts](collider-and-route-probe.json)

## Integrated build

The wall source is in playable build `19368b26`. All 18 registered integrated camera and route receipts match the R80 comparison. The full source suite recorded 894 passes and one skip.

[Integrated dawn and stile comparison](integrated-dawn-and-walk.webp) · [Integrated receipts](integrated-receipts.json)

The two builds have 72,336 exactly matched camera poses across the 500 × 500 m zone. That covers 2,640 overview views, 57,600 dense desktop and portrait views, and 12,096 boundary desktop and portrait views. The comparison report includes every sheet and queues 1,343 changed origin and layout combinations for independent visual inspection. The report and source sheets are in the sibling artifacts directory under `round-81-current-zone-comparison`, `current-pair-7b56c1e` and `current-pair-19368b2`.

[Spatial coverage](../round-81-spatial-coverage.json) · [Perimeter and corner coverage](../round-81-boundary-coverage.json)

Thirty-two calibrated Codex packets now cover 128 overview and perimeter sheets, including all four corners on desktop and portrait. They report reading 2,784 paired tiles. The first native follow-up reproduced four steep overview cameras pixel for pixel. Eight further portrait perimeter retakes all passed geometric clearance. Both frames in each pair looked down at nearby grass and foliage with the same orientation. Four were pixel-identical. These checks keep the flagged views traceable while the paired Claude review remains pending.

[Independent diagnostic coverage and native retakes](spatial-diagnostic-review.json)
