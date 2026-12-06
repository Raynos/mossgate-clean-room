# Exterior sky at the cave mouths

Build `502cd355` restores the visible sky at the Barrow door and the Well-house cut. The earlier camera used its enclosed state to turn the visible sky black. It could show a black wedge behind the actual lintel even with the distant hills visible through the same opening.

The rendered roof and banks provide the occlusion. The sky adjusts separately from the cave exposure as the camera approaches either cut. The original lighting, shadow and adaptation use their existing cave-depth state. In the isolated Barrow diagnostic, restoring the sky changed 18,994 native pixels and restoring the original setting reproduced the original image. The enclosed King's Hall showed no changed pixels.

All sixteen fresh holdout poses match the exact predecessor camera, lens, lighting fixture and story. The four Barrow views looking inward and the four enclosed Hall views are byte-identical. All eight views looking out through the two real cuts change. The route checks used ordinary input at the Barrow and the Well-house in both desktop and portrait. The two Barrow route frames were already showing daylight. The Well-house route records now show the visible sky improving at the first bend. The full suite passed 895 tests with one skip.

The calibrated Codex reviewer preferred the update and recorded a newly visible exterior sky in all eight outward views. It tied every enclosed view and confirmed the shadowed stone in each. All sixteen remain short of approved art parity. Claude’s independent review is pending.

[Matched cave photos](open-and-enclosed.jpg) · [Sealed viewpoints and geometry checks](../round-86-sky-holdout.json) · [Integrated capture and image comparison](integrated-native.json) · [Calibrated review](independent-diagnostic-summary.json)
