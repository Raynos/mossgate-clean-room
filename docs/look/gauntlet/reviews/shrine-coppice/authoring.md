# Shrine coppice authoring study

Twelve multi-stem shrubs grow on the western bank above the shrine wall. The two forms share their branch endpoints across detail levels. Overlapping leaf pairs shade the center, with brighter outer sprays and small openings between the groups. All geometry belongs to the Cel Adventure world and appears in both weather states.

The signed shelter baseline at `87884241` already had all 56 fires lit and full rain. Its camera faces a pale, exposed hillside. The new foliage gives the cap, hands and flower heads a darker background. The wide waiting-spirit view keeps the road opening on the left and the lit shrine on the right. In the chase-camera rain approach, the player turns far enough west that the timber gate remains prominent. In the dry First Light control, the same shrubs take the game's pale dormant coloration.

[Approved targets, playable baseline and coppice](shrine.webp) · [Native routes and wet yard](paths.webp) · [Portrait shelter and waiting spirit](portrait.webp) · [Camera, geometry and renderer receipts](receipts.json)

Fifteen before/after pairs used the production bundles, deterministic media seed 1007 and one browser at a time. The evidence includes the two opposing wet shrine approaches, the western hazel lane and return, a dry turn toward the shrine, the turn back toward the pond, the first-quest turn with zero fires, and the wide rainy yard. Each pair matched camera pose, time, weather, story and route data to 0.0000001. The portrait shelter also matched its leaf transform, player and spirit positions, grounded flag and scene time at 3.5333 seconds.

The Round 79 collision probe matched all 3,302 static collider records, the 150 colliders near its western shrine walk, all 388 trunk and canopy records and the baked terrain. Downward rays against the rendered terrain put all 864 sampled points from the new stems' lower caps beneath the ground in both detail levels. The shallowest measured burial was 0.328 m. The dry routes recorded zero invalid floor samples.

The first coppice version at `46bc0768` costs four additional draw calls and 106,478 additional submitted triangles, a 3.97% triangle increase in this shot. The existing western hazel lane added zero calls. Frame-time impact on physical phones is unmeasured. The play build and 895 tests passed, with one existing skip.

The close view still has broad canopy shapes above the arch, and its masonry reads flatter than the target. The wet native approach retains the gate timbers at the center of its sightline. This is an author comparison for independent review.

## Geometry cost follow-up

The signed desktop shelter adds 45,698 submitted triangles over the same game build without the grove. The first version added 106,478. The portrait shelter adds 45,594 against 106,362 previously. Both cuts exceed 57%. Each signed shot adds two draw calls. The wider waiting-spirit shot saves 41% of the added triangles in both layouts.

The low-detail model keeps all seven sprays, three leaf tiers, branch heights and curved outer tips. Inner leaves use four faces around their midrib. At a distance, the pair buried at each spray's base uses two faces and the same edge normals. A two-tier prototype left conspicuous holes behind the hero's cap. At the planted bank, the player reached the same dry footing in 32 input frames on both layouts. The twelve plant positions and lower stem cap contacts matched the first version.

Across the pond, the fuller distant model submits 9,076 more triangles than the first coppice version. The close bank walk differed by six triangles on desktop across the full frame. These are renderer counts. Device frame times remain unmeasured.

[Matched desktop, portrait and bank walk](geometry-cost.webp) · [Camera and geometry receipts](geometry-cost.json)

## Integrated game

The two geometry variants shipped together in `5bfba648`. Thirteen signed pairs match the exact camera and ordinary path controls. The desktop shelter adds 45,638 triangles and two draws. Portrait adds 45,630 triangles and two draws. The western lane return differs by four submitted triangles and keeps the same draw count.

Sixteen separate sealed native views replayed at 09:30 in full rain, 3.5 seconds into the held-leaf action. Both builds used identical timing and camera transforms. All four repeated pictures were byte-identical to their original takes. The full suite passed 895 tests with one skip.

The calibrated Codex judge preferred the updated grove in thirteen views and tied two. On one western-approach portrait it preferred the earlier gap beneath a small tree. The new shrubs merge its trunk and crown with the foreground leaves in that view. Ten views gained the requested separation between foliage, stone and path. All sixteen fall short of approved parity. Claude’s separate review remains open.

[Matched shelter and painting](integrated-shelter.webp) · [Integrated game measurements](integrated-native.json) · [Sealed camera and weather receipt](../round-87-shrine-grove-holdout.json) · [Calibrated review](independent-diagnostic-summary.json)
