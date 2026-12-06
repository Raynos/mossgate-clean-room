# Folded cloth cap and tapered hair

The second playable lamplighter pass is `19639fdb`, based on the painted face pass. The cap bends into a cloth fold and narrower uneven brim. Swept temple locks and nape curls separate against the scarf and skyline.

Six comparison cameras match their original camera transforms. The normal walk and blink run, cap attachment and the precise rain-leaf grip are exercised in the native renderer. All 894 tests passed with one skip.

The hero increases from 14,400 to 14,816 triangles and its captured draw counts match. Pooled Apple M5 Pro median GPU time was 8.58 ms before and 8.21 ms after, with variation between runs. The bends at the cloth rim read at chase distance where individual locks are harder to distinguish. The measured hardware is the desktop development machine.

[Detail comparison](cap-and-hair.jpg) · [Chase and shelter](chase-and-shelter.jpg) · [Runtime measurements](validation.json)
