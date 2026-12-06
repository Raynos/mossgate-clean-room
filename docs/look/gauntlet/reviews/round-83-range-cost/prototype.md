# Distant terrain submissions

The current probe groups the original triangles by direction and bounds each group conservatively. It limits the existing terrain draw to a contiguous range that covers every visible group. It preserves the original vertices, normals and materials. The source checkpoint is `2b29982c`.

The original Meadow golden and actual summit portrait each submitted 9,304 of the 37,216 distant terrain triangles. Both direct same-context RGBA comparisons had zero changed RGB pixels at 704 × 1530. The rim join test passed with every playable perimeter segment still represented exactly once.

The Meadow median was 5.722 to 5.339 ms with 64 interleaved measurements. The matching no-change comparison was 5.090 to 4.796 ms. The summit median was 2.067 to 1.986 ms and its p95 was 3.944 to 2.685 ms. These samples establish the rendering and geometry checks for these two cameras. A stable frame-time recovery remains open.

[Meadow comparison](meadow-sector.json) · [Summit comparison](summit-sector.json) · [Unchanged-render timing control](r78-repeat.json)

The implementation is in build `87884241`. Each render pass uses its own camera and restores the full index range afterward so raycasts see the complete mesh. All 16 independently sealed desktop and portrait poses, including both sides of the east seam and the far shoulder, produced byte-identical images across R82 and R83. Four repeated capture controls were byte-identical. The full suite passed 895 tests with one skip.

[Sealed camera receipt](../round-83-holdout.json) · [Integrated native comparison](integrated-native.json)
