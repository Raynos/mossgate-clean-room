# Round 85 matched avatar and Character menu captures

The official R85 candidate `5b82525a` replayed all 16 optics sealed on R84 `bf69d396`. The [verification receipt](round-85-native-pairs.json) records both production modules and the sealed draw hash.

- Camera position, quaternion and field of view matched exactly. The fixed frame, player controls, motion, story, time of day, and wet shelter state also matched.
- Legacy body transforms and the `spine`, `weapL`, and `weapR` attachments matched. The candidate adds two eye bones and deliberately changes lid animation. The head and torso visibility screen passed at all 16 matched optics.
- Both native Character menu layouts showed the full published illustration. R84 and R85 served different Git-verified illustration bytes at the same 780 × 520 resolution. The menu plate bounds differed by less than 0.01 CSS pixels.
- The independent R84 replay had the same optical and gameplay state. Three of its 16 JPEGs repeated byte for byte. The paired packet uses the original sealed R84 JPEGs.

The private handoff has five packets with four playable views each for staged daylight, ordinary chase, the native wet shelter cinematic, and staged underhill firelight. The separate Character menu packet has two views. Each uses locked references, native-resolution comparison panels, and the existing gauntlet ranking and panel renderer. The automatic promotion validator is scoped to registered reachable units. The private packet prompts distinguish the scene types for independent review.

The packet manifest and image keys remain with the sealed draw. This record includes the alignment and identity checks. Art judgments remain pending independent review.

## Independent diagnostic review

The tool-free Codex Astra reviewer passed all five calibration packets. It preferred the updated player in all sixteen sealed gameplay frames and the new illustration in both menu frames. Dry portraits, chase, firelight and menu frames reached borderline parity. All four rain shelter frames fell short of parity. The reviewer called out the wet leaf rim, foliage light, moss texture and the shrine orb’s spill. Claude’s separate review is waiting on its account reset.

The two earlier menu captures caught the panel during its entrance fade. Follow-up on both builds verified the settled paper is opaque and the illustration remains fully on screen at both layouts. A separate calibrated Codex packet preferred the new illustration and passed the defined HUD comparison in both settled layouts. These menu results cover the printed illustration and interface in the measured frames.

[Calibrated review summary](round-85-lamplighter/independent-diagnostic-summary.json) · [Settled Character menu review](round-85-lamplighter/character-sheet-settled.json)
