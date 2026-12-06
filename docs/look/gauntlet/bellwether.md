# Bellwether portrait coverage

The fifth and sixth full sweeps preserve the original Meadow motion fixture. Its opening hold pointed 0.35 radians off the player's heading and cut the ram against the right edge. During the roll, the staged angle let a foreground boulder obscure it. The separate clip retake starts the hero at `(15.5, -170)` on the High Pass, uses the same third-person boom and starts Bellwether eight metres ahead along the road. The hold follows the opening heading, then releases to the normal fight camera before the roll.

The frozen fifth build rendered all five retake frames with both actors readable. The camera probe tested three points on each actor against the frustum and swept a 0.035 m radius along each sightline, allowing the same thin-post exclusion used by the live camera. All six points fit and passed all solid geometry checks on 480 consecutive recorded frames. The decoded sixth-build retake likewise shows both actors in each of its five native frames. Some views place the ram near the right controls during the fast repositioning.

The live encounter also ran independently at the actual Bellwether camp. The probe stages a level-16 hero outside the wake radius at `(-12, -207)` and uses movement input via the brazier until the populated camp engages. The three 480-frame sequences used three dodge inputs. Chest-to-chest cover broke the hero's line of sight on 148–353 frames, depending on the route and enemy motion. With the hero's sightline clear, the camera alone lost one or more of the actor sample points on 0, 6 and 0 frames. The terrain cover explains most of the live occlusion.

The seventh build `f08bd88` ran the same live approach. The three sequences placed the full ram in the frame on 480, 470 and 460 of 480 frames. Both actors passed the frustum and solid-geometry checks in 480, 470 and 266 frames. In all three sequences, the camera passed the foe's solid-geometry checks whenever the hero had a clear chest-to-chest sightline. The revised gallery take showed both actors in all five native frames.

- Original motion under `/tmp/mossgate-look-gauntlet-candidate-69f792c/captures/clips/elite-motion-{1..5}.jpg`
- Instrumented fifth-build retake under `/tmp/mg-bell-media-j/proof/clips/elite-motion-{1..5}.{jpg,json}`
- Sixth-build retake under `/tmp/mossgate-bellwether-reframe-d461d96/clips/elite-motion-{1..5}.{jpg,json}`
- Live route probe under `/tmp/mg-bellwether-natural-cover.{mjs,json,log}`
- Seventh build native gallery strip at `/tmp/mossgate-bellwether-r07/strip.jpg` and live route measurements at `/tmp/mg-bellwether-natural-r07.json`
