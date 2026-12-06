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

## The western oak

From the western portrait camera, the nearest coppice at (−39, −8.8) covered most of the small oak. Removing one instance at a time exposed two more overlapping fans from (−36.4, −16.3) and (−33.4, −19.1). Five stools now step back along the slope, including two smaller ones near the oak. The same twelve instances use the same meshes and planting seed.

The registered 400 × 872 portrait now shows the forked trunk and daylight at its right. Some foliage still overlaps the far left beneath the crown. Against the pre-grove frame, mean absolute RGB error in the tree patch at (0, 288)–(155, 437) fell from 28.48 to 4.40 on a 0–255 scale. The camera transform, 09:30 light, full rain and 3.5-second shelter phase matched. This measurement describes recovery of that specific opening.

The signed shelter keeps a shaded background behind the cap. Mean luminance in the desktop bank patch left of the cap at (20, 244)–(330, 415) is 61, compared with 56 in the integrated grove and 95 before the grove. The wide wet view retains the planted bank above the wall. The pond view retains the roof and lane openings.

The frozen western frame submitted exactly 3,427,798 triangles in 537 calls in both builds. The signed desktop shelter changed by 14 fewer triangles and kept its draw count. Both ordinary wet routes reached the same stop and heading. The full static collider fingerprint (3,302 records), western corridor fingerprint (150 records), trunk and canopy footprints (388 each) and baked terrain matched. All 864 root cap samples stayed below the rendered terrain, with the shallowest at −0.275 m. The production build and 895 tests passed, with one skipped test.

[Western portrait and tree detail](west-gap.webp) · [Shelter, wide and across-pond controls](west-gap-controls.webp) · [Authoring receipts](west-gap-receipts.json)

## Independent review of the western gap

Build `d4a74736` matched all 13 named camera locks and replayed the exact rainy portrait where the Round 87 reviewer lost sight of the low tree. The blind recheck preferred the new spacing and could see the trunk and the opening under its canopy. Both repeats matched the original replay bytes.

The 16 newly selected rain views matched lens, footing, weather and the held-leaf action. Calibrated Codex preferred the new grove in nine views, tied four and preferred the previous spacing in three. The remaining losses are a portrait shelter view, a portrait western entry and a desktop western return. Those three scenes remain open. All views remain short of the painting. Claude’s separate review is pending.

[Matched game receipts](west-gap-integrated-native.json) · [Blind diagnostic judgments](west-gap-independent-review.json)

The first dry full-zone replay also showed changes in the silhouettes of distant flames. Changing the number of meshes built at startup moved subsequent random draws, including flame phases. The survey now derives each flame's phase from its placement and the survey seed. The normal game and the native wet action captures still use their original effects.

The strongest remote desktop tile sheets fell from 10.83% and 7.69% of decoded pixels differing by more than eight RGB codes to 1.88% and 2.17%. Their remaining differences above 24 codes were under 0.04%. A third distant sheet became byte-identical. The sheet nearest the western grove retained its large material and silhouette change.

With flame phases fixed, the dry replay matched all **72,336** camera views from `38d78822` to `d4a74736`. All **10,201** ground probes matched, and **1,184 of 1,496** contact sheets were byte-identical. The seven sheets with more than one percent of pixels changing by over 24 RGB codes came from the surface within 28 metres of the shrine. [Spatial coverage](../round-91-spatial-coverage.json) · [Perimeter coverage](../round-91-boundary-coverage.json) · [Pixel deltas](../round-91-phase-locked-delta-summary.json)

## Western depth follow-up

Build `8366a738` adjusts three shrubs to expose forked branches, distant flowers and the hillside beside the held leaf. It matched sixteen fresh views and all seven historical controls in full rain. All four same-build repeats matched image bytes. The roof, routes, terrain contacts, colliders and render counts matched the immediate predecessor. An independent terrain probe checked all 12 stools in both detail levels. The shallowest sampled root cap remained 0.275 metres below the rendered ground.

The three exact previously losing views all changed. In the shelter portrait, the visible changes are limited to an area at the left edge. In the western entry and return, the changes include the flowers and hillside beside the shelter.

Calibrated blind Codex preferred the new spacing in two of 23 views, tied 17 and preferred the previous spacing in four. The four losses cluster on the western entry, including one view that had scored better in Round 91. The playable branch restored the R94 placement. These pairs retain the exact angles for the next grove correction. Claude’s separate review is pending.

[Native game evidence](west-depth-integrated-native.json) · [Root contact measurements](west-depth-root-contact.json) · [Blind diagnostic judgments](west-depth-independent-review.json)
