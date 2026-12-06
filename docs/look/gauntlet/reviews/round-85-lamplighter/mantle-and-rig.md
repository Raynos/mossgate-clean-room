# Playable lamplighter mantle and rig

The mantle has overlapping scarf folds, one continuous gold shoulder piece with diagonal folds, and a cream edge with small variations along the hem. The back follows the original cape bone. The brass clasp sits beside the scarf tuck. The source is `06d9ca90`, integrated as `48abbd6f` after `05a78348` restored the ordinary NPC hood. The close-ups compare the costume on the running player rig.

Five paired views show the same camera transform, lens and draw counts. The new cloth reduces the hero mesh from 14,816 to 14,660 triangles. A normal keyboard walk covered 3.23 m. The measured leaf attachment remained exactly at the hand socket. The movement test found 480 blended cloth vertices following the cape through the walk. The creases read at portrait distance and the changing hem reads from the follow camera.

An independent engine audit compared `05a78348` with the R81 game. All 32 measured resident and traveller rigs kept their original eye and cap data, including Hazel Thimble and Sorrel Dunning. The player kept the folded cap and new eye geometry. The real Character menu, equipment draw, first-person aim, sun-shadow cast and return matched all five R81 socket and renderer-state checks. This engine audit predates the mantle commit. Independent visual parity remains open.

[Mantle and scarf crops](mantle-and-scarf.jpg) · [Ordinary walk and leaf sharing](walk-and-shelter.jpg) · [Matched cloth receipt](cloth-validation.json)
