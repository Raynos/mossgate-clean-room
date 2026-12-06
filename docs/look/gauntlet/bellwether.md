# Bellwether portrait coverage

The fifth and sixth full sweeps preserve the original Meadow motion fixture. Its opening hold pointed 0.35 radians off the player's heading and cut the ram against the right edge. During the roll, the staged angle let a foreground boulder obscure it. The separate clip retake starts the hero at `(15.5, -170)` on the High Pass, uses the same third-person boom and starts Bellwether eight metres ahead along the road. The hold follows the opening heading, then releases to the normal fight camera before the roll.

The frozen fifth build rendered all five retake frames with both actors readable. The camera probe tested three points on each actor against the frustum and swept a 0.035 m radius along each sightline, allowing the same thin-post exclusion used by the live camera. All six points fit and passed all solid geometry checks on 480 consecutive recorded frames. The decoded sixth-build retake likewise shows both actors in each of its five native frames. Some views place the ram near the right controls during the fast repositioning.

The live encounter also ran independently at the actual Bellwether camp. Starting outside the wake radius at `(-12, -207)`, input walked via the brazier and reached the active boss without a camp spawn or position override during the approach. The three 480-frame sequences used three different dodge inputs. Chest-to-chest cover broke the hero's line of sight on 148–353 frames, depending on the route and enemy motion. With the hero's sightline clear, the camera alone lost one or more of the actor sample points on 0, 6 and 0 frames. The terrain cover explains most of the live occlusion. The HUD and the live camera retain their existing behavior.

- Original motion under `/tmp/mossgate-look-gauntlet-candidate-69f792c/captures/clips/elite-motion-{1..5}.jpg`
- Instrumented fifth-build retake under `/tmp/mg-bell-media-j/proof/clips/elite-motion-{1..5}.{jpg,json}`
- Sixth-build retake under `/tmp/mossgate-bellwether-reframe-d461d96/clips/elite-motion-{1..5}.{jpg,json}`
- Live route probe under `/tmp/mg-bellwether-natural-cover.{mjs,json,log}`
