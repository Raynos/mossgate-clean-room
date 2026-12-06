# First sunlight on the Hollow yard wall

The clear-dawn candidate on R81 geometry gives the exposed coping its first warm light. The center of the wall and the right return remain in ridge shade. The approved painting carries a warm band much farther round the yard. This is a selective improvement and remains a candidate.

[Approved painting](../../../targets/approved/day-dawn.webp) · [Comparison and weather controls](comparison.jpg) · [Lossless native game frame](day-dawn.webp) · [Measurements](verification.json)

## Physical change

The cel sky's existing morning lift peaks at 0.305 instead of 0.26 before normalizing the sun direction. Its smooth window opens at about 05:53, reaches full weight at 06:23, and fades from 06:30 to 07:20. Overcast and Mistfall attenuate it. The normalized sun drives the visible disk, direct light and terrain shadow camera. All three directions agreed to within 4 × 10⁻¹⁶ per component at the signed 06:24 camera. The azimuth measured from +X toward +Z was 14.86287° on both builds.

## Native comparison

Both production builds used the desktop features/day-dawn camera at 1440 × 900 and the signed position, orientation, field of view, hour, tier and scale. The frame was read directly from the game canvas at that pose. The clear baseline reproduced all eight Round 84 receiver colors. The candidate reproduced all eight colors from the 21° probe with the runtime sky advancing normally.

| Same village camera | R81 elevation | Candidate elevation | Pixels with an absolute luma change ≥25 |
| --- | ---: | ---: | ---: |
| 05:48 clear | −2.528° | −2.528° | 13 |
| 06:24 clear | 18.784° | 20.999° | 88,129 |
| 06:24 full rain | 4.996° | 4.996° | 0 |
| 07:24 clear | 30.649° | 30.649° | 100 |

The controls used the game's clock and weather at the same village pose. Directions matched between builds for each control. Small inter-run image differences persisted, with less than 0.007 mean absolute sRGB luma change on a 0–255 scale for each control.

At 06:24 four of the eight wall receivers gained at least 25 luma values. The east ridge still leaves three middle samples and the right return in shade. Across the two registered foreground ground patches, 15.91% gained at least 25 values. Across the full view, 6.41% gained and 0.39% lost at least 25 values. Paths, grass and roofs also respond to the changed light. The sun direction is shared across the zone, so other clear-dawn ridge shadows and reflections can shift. The measured coverage applies to this village view.
