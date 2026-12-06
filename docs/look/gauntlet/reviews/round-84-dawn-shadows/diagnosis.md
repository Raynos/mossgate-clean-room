# Hollow dawn foreground shade

The foreground wall in the approved dawn study catches more warm direct light than the current game. A focused Astra probe tested the signed dawn camera on the Round 81 wall prototype. The live shadow camera covered all eight measured wall receivers and aligned with the visible sun.

The east ridge intercepted seven of the eight rays toward the current 18.78° sun. First terrain contact was 41.5–56.1 m from the wall. Other village geometry blocked the eighth ray. Removing terrain from the shadow pass exposed five receivers completely and a sixth partly. One central stone changed from sRGB [98, 98, 108] to [217, 169, 123]. Restoring the original casters reproduced all eight original pixels.

The ridge lies about 19.7°–23.0° above the tested receivers. A small increase in solar elevation at fixed azimuth could let the sun reach parts of the coping. This is recorded as a graphics study awaiting native comparison, with the visible sun, shadows, and neighboring paths all included in the acceptance check.

[Wall receiver and shadow probe](probe.json)

## Native elevation study

The matched game frames preserve position, azimuth, geometry, and time. They move the sun disk and shadow camera together. At 20°, one of the eight registered wall samples gained at least 25 sRGB luma values. At 21°, four reached that threshold. At 22°, the same four brightened. The share of two foreground ground patches that crossed the threshold increased from 4.3% at 20° to 15.9% at 21° and 26.9% at 22°. Three central stones and the right return stayed in shade at 21°.

The 21° sample gives selective first sun with less change across open ground than 22°. The continuous warm band in the approved painting still needs an art solution. The runtime sun schedule has yet to receive a candidate change. Restoring the original sun reproduced the baseline frame pixel for pixel.

[Matched angle comparison](elevations.jpg) · [Pixel and sun direction receipts](elevations.json)

## Integrated clear dawn

Build `bf69d396` lights the exposed coping at 06:24 from the existing sky direction. Fifteen signed camera and ordinary walking pairs matched. The sixteen additional sealed optics cover the Hollow wall and shaded walk, a Meadow valley slope, and the western Downs valley.

The calibrated Codex judge preferred the candidate in twelve of the sixteen sealed images, tied two and preferred the earlier version in two. The western Downs and one Meadow slope lost value and grounding votes. Seven comparisons gained the requested warm edge. The Downs loss also lost that feature. All sixteen remain below target parity and are awaiting Claude's separate verdict.

[Integrated native survey](integrated-native.json) · [Independent diagnostic summary](independent-diagnostic-summary.json)

The 06:24 survey covers 2,640 exact matching views in 528 sheets across the 500 × 500 m zone and the underground network. On surface sheets, about 16% of RGB pixels on average changed by more than eight code values in at least one channel. Underground that average was 0.23%. Four underground sheets crossed a 1% changed-pixel share and all stayed below 5%. These are image-change measurements. The raw sheets and review queue are in the sibling artifact directory under `round-84-dawn-overview-comparison` and `round-84-dawn-sheet-queue`.

[Dawn spatial pixel measurements](zone-overview.json)
