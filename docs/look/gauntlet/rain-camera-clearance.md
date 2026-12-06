# Rain particles near the camera

The published R43 wet East Pond portrait showed a broad bright streak running from the upper-left sky through the pond to the bottom edge. Two new sessions reproduced the same image byte for byte. The head-on width and length came from rain billboards close to the camera plane. In the live particle pool, some billboard endpoints crossed the plane even though their centres were several metres away in world space.

Weather drops keep the same spawn rates, velocity, colour, timing and wind. Their quad fades before it reaches the camera plane, and the visible span is limited along and across the direction of motion. The fragment still draws the familiar tapered stroke. The separate drop shape used for combat spray and the ground ring used for rain ripples follow their existing paths.

An R43 build with only the rain engine patch ran the same 33 W ticks and matched the original camera translation, rotation, FOV, 06:24 game time and full overcast. The full-height stripe disappeared. Regular diagonal rain and pond ripples remained visible in the native screenshot.

| R43 fixed-camera portrait | Native image SHA-256 |
| --- | --- |
| Stock repeated twice | `fd08add22d3c578d75eb8be251dea829fca78192492d41bf22f14b280a011907` |
| With only the rain engine patch | `69c10931ec3cde429b160b09cf741ca186caecfa2b8a400e60599f6e46ff96bf` |

The R44 battery ran 22 paired normal-input captures at the pond, shrine and meadow. It includes both native layouts, three independently seeded pond showers, supplemental shrine and meadow seeds, and the pond stop held for six, twelve and eighteen extra ticks. All pairs matched player position, input tick count, camera, hour, FOV and full overcast. The old projected particle geometry yielded up to five camera-plane crossings per portrait sample and fifteen per desktop sample. The revised geometry yielded zero. The longest fully forward rain segments fell from 751 to 122 px in portrait and from 1,400 to 126 px in desktop. The geometry probe counted 34–57 visible-frustum drops in portrait and 53–76 in desktop after clipping. These are projected quad measurements, with final fragment opacity feathering the edges.

The R44 diagnostic's live WebGL browser check linked all 41 dry and 42 wet programs with no runtime or context failures. Raw files are under `/tmp/mossgate-r47-field-{prior,candidate}/reachable/`, with per-file image fingerprints in `/tmp/mossgate-r47-rain-field-summary.json` and browser evidence in `/tmp/mossgate-r47-rain-webgl.json`. The direct R43 repeat is under `/tmp/mossgate-r43-rain-repeat-1/reachable/`, and its patched counterpart under `/tmp/mossgate-r47-r43-exact-rain-fixed/reachable/`. These are engineering diagnostics for the rain path. The combined R47 candidate and pond reflection changes have separate official review evidence.
