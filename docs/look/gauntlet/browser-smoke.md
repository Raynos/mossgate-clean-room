# Browser survival and WebGL validation

Run the browser smoke against a frozen production preview. Use the SHA-256 of its served JavaScript bundle.

```sh
node tools/look/cel-smoke.mjs http://127.0.0.1:5404 <bundle-sha256> /tmp/survival.json
```

The test taps the title in a portrait touch viewport, holds a movement key in the running game and releases it. It checks game time, player movement and health, draw calls, runtime errors, context loss and the exact bundle hash. After the title transition and again after the walk, it checks `LINK_STATUS` for every cached program in the game's renderer and `COMPILE_STATUS` for each attached shader. The report keeps the program identifiers, shader types and driver logs for any failures.

Add `--wet-day` to stage rain at 09:30 after the same walk reaches the Hollow pond road. The test waits for an additional second of live simulation and overcast of at least 0.95, then inspects the live program cache again. The eleventh build linked 38 dry programs and 39 after the shower began, with all 78 wet-day shaders compiled and the player at full health.

The clean ninth bundle validated all 38 programs and 76 attached shaders. The negative control used the exact ninth source in a scratch archive and duplicated `vec3 N = normalize(vN);` inside the terrain fragment shader's `main`. Its ordinary production build finished, the player moved 13.61 m at 100 HP, and the rendering context stayed live. The smoke exited nonzero because three cached terrain programs failed to link. The browser's fragment compiler reported `N: redefinition` in each case.

The clean tenth build also validated 38 programs and 76 attached shaders. Its first boot probe timed out while another shader control was running. The readiness poll now tolerates a temporarily busy browser until the overall startup deadline. The retry passed with 13.56 m of movement and a live WebGL 2 context.

- [Clean ninth build receipt](browser-smoke/round-09.json)
- [Clean tenth build receipt](browser-smoke/round-10.json)
- [Dry and wet eleventh build receipt](browser-smoke/round-11.json)
- [Broken terrain control receipt](browser-smoke/terrain-duplicate-declaration.json)
