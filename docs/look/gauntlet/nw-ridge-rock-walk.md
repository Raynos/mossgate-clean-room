# Northwest ridge rock walk

The fixed R56 survey lens `dense-desktop/cell-00-02@10` looked at the northwest face from under 1.4 m, with no sky in frame. Its rays met the opaque heightfield. The same face can fill the ordinary first-person lens after a legal approach.

All three controls start at `[-190, -242]`, walk 67 W ticks toward `[-188, -236]` and settle grounded. The ordinary shoulder is about 8 m from the rock. The close control draws the bow with R, climbs for 28 W ticks and uses a normal aim drag to centre the surveyed rock point at `[-188.439829, 415.029282, -237.132417]`. The camera is about 1.176 m from that point and 1.635 m above its own terrain support. The reverse control puts the bow away, turns uphill and retreats for 41 S ticks to a chase view about 10.5 m away. All sampled capsules fit. A failed steeper flank approach was recorded separately.

R64 and R66 match all six original camera controls in both layouts. Near rays meet the real surface at around 0.96–2.50 m. The CEL shader introduces its distance haze after 10 m, and the surveyed location lies inside the painted terrain perimeter. From the close pose the rock appears as broad soft tones. From the shoulder the bedding reads distinctly, with a clear rock silhouette against the sky. Improving the near surface calls for material detail.

Use `reachable/nw-ridge-rock-shoulder`, `reachable/nw-ridge-rock-first-person` and `reachable/nw-ridge-rock-reverse`. The [camera lock](benchmarks/nw-ridge-rock-camera-lock.json) comes from original production `01d4b2e`. Raw images and input receipts sit in the shared archive under `round-67/ordinary-original/`, `round-67/ordinary-r64/` and `round-67/ordinary-r66/`.
