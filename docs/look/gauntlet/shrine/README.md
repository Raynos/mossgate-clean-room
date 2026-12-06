# Moss Shrine in rain

[Matched comparison](reference-before-after.jpg) shows the approved plate, the live game before this shrine edit and the game after the edit, left to right. The upper row is the shared-leaf interaction at 3.5 seconds. The lower row is the playable approach to the wet spirit at 09:30. Both game builds include concurrent world and renderer work from this checkout. The plates at left have their original composition and aspect ratio.

[Portrait interaction and approach](portrait-interaction.jpg) shows both characters on a tall screen. Runoff now falls from the pointed leaf margins, and the spirit's feet follow the slope during its hops. Wet-ground reflections read in the foreground. The background tree crowns and stone joints still form larger, simpler shapes than the painted targets.

[Portrait approaches](portrait-approaches.jpg) and [desktop approaches](desktop-approaches.jpg) show the rain encounter from four sides, rendered with the player follow camera. The position changes between directions. In some directions the player overlaps the spirit at this distance. The [positions and cameras](approaches.json) record the sampled coordinates.

Reproduce against a local production build with the commands below. The media runner stages the encounter and uses its own in-game lens for the sharing sequence. The approach runner sets rain and prior progression, places the player on terrain 3.2 m from the spirit and allows the normal follow camera to settle.

```sh
pnpm build
node tools/media/serve.mjs --dir dist --port 5393
# In a second terminal
MEDIA_SESSION=shrine-check node tools/media/shoot.mjs --url http://127.0.0.1:5393 --workers 2 --out /tmp/shrine-views --view p,l,d features/rain-at-the-shrine features/wet-spirit
node tools/look/shrine-orbits.mjs http://127.0.0.1:5393 /tmp/shrine-portrait portrait
node tools/look/shrine-orbits.mjs http://127.0.0.1:5393 /tmp/shrine-desktop desktop
```
