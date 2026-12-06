# Open meadow oaks and birches

Round 80 replaces pointed foliage shelves with branching rounded masses and broken sun-facing collars in the open meadow. The white-barked birches have slimmer clusters. The wet shrine controls retain the measured root placements from Round 79. The candidate is `7b56c1ef`.

All fourteen named frames match the frozen camera and recorded scene states. The new crown surface can still read too pale in portrait return views. Those views remain in visual review alongside the 16 concealed views that were locked on actual visible oak geometry.

A raw portrait return receipt appeared to lose 83 draws. A pass-by-pass check at the native portrait framebuffer measured 418 draws on both versions with the same reflection cadence, and 501 when the water reflection refreshed. The paired stable frames use 2,390,908 and 2,445,292 triangles. The shadow pass accounts for 36,894 of the 54,384 additional triangles. Hardware stability and independent visual approval remain open.

The production build passed. The full test suite recorded 894 passes and one skip.

[Crown authoring comparison](crown-study.jpg) · [Ordinary walk study](walking-study.jpg) · [Exact integrated capture receipts](named-captures.json) · [R79 portrait render passes](r79-portrait-passes.json) · [R80 portrait render passes](r80-portrait-passes.json)

## Lower-detail shadow trial

The lower-detail oak caster reduced the portrait return shadow pass from 596,470 to 513,374 triangles. The same-frame comparison produced a visible change of more than eight channel values on 14,144 pixels in the fork view and 40,871 in the golden view. Repeating the active candidate in the same context produced zero changed pixels. GPU medians moved in opposite directions in the two views. The current game retains the authored near shadow caster.

[Fork shadow and timing data](shadow-probe/fork.json) · [Golden shadow and timing data](shadow-probe/golden.json)
