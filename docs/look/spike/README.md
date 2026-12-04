# The style spike: ink, paint, paper

> Written by: Claude (Fable 5.2, lane S)

Three looks behind one URL dial, `?look=ink|paint|paper`, as a tech
demo for the board. Render level only: shading, the post chain, sky,
fog and grass colour. No model, asset or palette-map work. The spike
was stopped early by the owner (the look moves to the lead), so each
look is a first pass with one tuning round on `ink` and none on the
other two. Code: `src/render/look.ts`, commit `715babe`.

With no `?look=` every hook is an empty string and every shader
compiles from the text it had at `715babe^` (checked by substituting
the null values and diffing every template literal in `src/render/`).
`engine.ts` picks the old last pass and builds the old targets.

## The frames

`<camera>-<look>-<d|p>.jpg`: 24 frames, HUD off, quality 85.

| Camera   | Pose and state                                   | Hour  |
|----------|--------------------------------------------------|-------|
| `yard`   | 33 m from the pond, 10 m up, bearing 2.9;        | 07:30 |
|          | save at The Meadow Wakes, seven fires lit        |       |
| `meadow` | 46 m from (46, 96), 11 m up, bearing 3.6;        | 09:30 |
|          | the same save: near land awake, far land asleep  |       |
| `market` | the golden 14 boom at (-38, 32); late save       | 09:00 |

`d` is 1440 x 900 at 1x. `p` is 402 x 874 at 2x (804 x 1748). Both ran
on the **high** tier: the game picks its tier from a coarse pointer and
the headless browser has a mouse. `yard-<look>-low.jpg` is the phone
view with the low tier set after load (503 x 1093 render pixels, no
MSAA, 1024 shadow map, 3 bloom levels); grass density and draw distance
stay at high's, because they are fixed when the world is built.

## What each look does

| Look  | Shading                 | Post                    | Sky, fog, grass  |
|-------|-------------------------|-------------------------|------------------|
| ink   | two tones, soft         | line from depth, in     | thinner mist;    |
|       | half-tone; shade tinted | tones after the grade;  | grass in the     |
|       | by the sky; darker rim  | wobble; paper tooth     | ground's pigment |
|       | at the shade edge; wash |                         | and light; sky   |
|       | where asleep            |                         | as today         |
| paint | one broad soft turn;    | lower contrast, a small | haze from 22 m,  |
|       | sky-blue ambient; warm  | lift; no line           | bluer; lobed     |
|       | bounce into shade       |                         | cloud; calm tips |
| paper | lit or not, no          | extra pass: pale cut    | fog in 7 steps;  |
|       | gradient; fibre in the  | edge, drop shadow; then | two-sheet        |
|       | albedo; short palette   | tilt-shift, fibre       | blades           |

The ink line is found in the last pass from the scene's depth alone.
`w = near / z` is linear across the screen on any plane, so its second
difference is zero except at a jump or a crease. A silhouette is drawn
on the nearer surface only (negative second difference over 2.2% of
`w`); a crease is a turn of more than about 35 degrees between the
slopes either side, with no jump, faded out from 110 to 340 m. Scene
alpha is a veil: grass and opaque glow write 0, particles and flame
take it down by their own alpha, and the line is multiplied by it.

## Cost

Camera `yard`, this Mac's GPU, headless Chrome. `Frame` is the median
`requestAnimationFrame` gap over 160 frames; `Render` is the median of
`engine.render()` plus `gl.finish()`.

| Look  | View | Draws | Triangles | Frame ms | Render ms |
|-------|------|-------|-----------|----------|-----------|
| today | d    | 450   | 1,394,107 | 16.7     | 1.8       |
| ink   | d    | 450   | 1,394,063 | 16.7     | 1.9       |
| paint | d    | 450   | 1,394,067 | 16.7     | 2.1       |
| paper | d    | 451   | 1,394,108 | 16.7     | 1.7       |
| today | p    | 426   | 1,363,677 | 16.7     | 2.0       |
| ink   | p    | 426   | 1,363,671 | 16.7     | 1.9       |
| paint | p    | 426   | 1,363,643 | 16.7     | 2.0       |
| paper | p    | 427   | 1,363,638 | 16.7     | 2.2       |
| today | low  | 349   | 1,257,661 | 16.7     | 2.3       |
| ink   | low  | 349   | 1,257,657 | 16.7     | 1.8       |
| paint | low  | 349   | 1,257,679 | 16.7     | 2.0       |
| paper | low  | 350   | 1,257,676 | 16.7     | 2.2       |

Read this table with care. Every look sits on the 60 Hz cap on this
machine, and the render times differ by less than their own noise, so
it shows only that no look adds draws or triangles (paper adds one
full-screen draw). It says nothing about a phone's fill rate; that
reading is owed. What each look adds per pixel, by my count:

| Look  | Added work                                                   |
|-------|--------------------------------------------------------------|
| ink   | last pass: 5 depth, 1 scene and 4 noise reads; every lit     |
|       | fragment: 2 noise reads for the paint front; one depth       |
|       | texture at scene size, resolved from MSAA each frame         |
| paint | nothing in post; the sky trades 5 noise reads for 8          |
| paper | one more pass (8 depth, 1 scene read) into one more          |
|       | half-float target; 8 more scene reads for the blur; the      |
|       | depth texture as ink; 1 noise read per lit fragment          |

## What worked

- **ink.** The line carries the picture. Far land asleep is a pale
  wash with every hill, stone ring and tower still drawn
  (`meadow-ink-d`), which today's frame loses to haze. It holds under
  the hills (`market-ink-d`) with no line on bulbs, flame or smoke. It
  survives the low tier (`yard-ink-low`). Zero added draws. Grass now
  takes the turf's own pigment and light, so it no longer glows apart
  from the ground.
- **paint.** Shadows turn blue and the grass tips calm down. It is
  the smallest change and the safest.
- **paper.** The tilt-shift alone reads as a table-top model, most of
  all under the hills (`market-paper-d`). The pale edge on far hills
  is a nice white-pencil line.

## What failed or looks wrong

- **ink: the wet edge is not in the frame.** The front is ragged and
  has a darker rim in the shader, but at `meadow` it lies far out,
  under the mist, and reads as a soft fade. It needs a closer camera
  to judge and probably a wider, darker rim.
- **ink: shade and wash are the same blue.** At 07:30 most of the
  yard is in hill shadow, and awake shade (teal) sits close to asleep
  wash (`yard-ink-d`, left third). Asleep must differ from shade by
  more than hue: value, the paper showing, or no cast shadow at all.
- **ink: the lime is half fixed.** Grass and turf are one family now,
  but that family is still a loud yellow-green. The cap on chroma in
  the shader is not enough; the biome map wants repainting.
- **ink: lines in the grass.** Blades pick up short dark strokes. The
  veil is read with a bilinear tap and blades are a pixel or two wide,
  so their edges keep half a line. It looks like pen hatching and may
  be worth keeping, but it is an accident.
- **ink: two tones make banded hills louder.** A hillside near the
  terminator flips lit and shade band by band, green against plum.
  The bands are in the height function (law 2), not in this shader.
- **ink: the line is coarse on the low tier**, 2 to 3 device pixels
  with stair-steps, since the scene is 503 pixels wide with no MSAA.
- **ink: sky untouched.** No wash or reserved white in the sky yet.
- **paint: it reads as today's picture, a little calmer.** Under the
  hills it is nearly the same frame. The haze, tuned for awake land,
  buries asleep land in a pale blue sheet (`meadow-paint-d`), which
  the look doc bans. The lobed cloud is barely in any of the three
  cameras, so it is unjudged.
- **paper: washed out.** Lifted blacks plus the short palette plus
  the stepped fog leave little contrast outdoors. The screen-space
  fibre reads as scan lines on dark ceilings and sky. Drop shadows
  barely show at these three cameras. Fog steps draw contour lines
  across far ground and sky.

## Ranking for this game

1. **ink.** The only one that makes the wake mechanic a picture: wash
   and line where asleep, paint where awake.
2. **paper.** Distinct and charming at once, but the blur and flat
   light fight a third-person action camera and a phone HUD.
3. **paint.** Pleasant and cheap, and not a style anyone would name.

## Building ink for real

**Passes.** Keep it to the one scene pass plus the last pass. Attach a
`DepthTexture` to the scene target; three resolves it from the MSAA
buffer. No normal prepass and no MRT: the room's `ShaderMaterial`s
write only `gl_FragColor`, a second target would have to be written
by all 25, and an override prepass cannot place the grass (its
position is worked out in its own vertex shader).

**Where the line comes from.** Depth only, as above: silhouettes from
the signed second difference of `near / z`, creases from the turn
between slopes. Draw it after the tone map and grade, before the
dither. Keep the veil in scene alpha.

**What the phone tier keeps.** All of it: the line costs ten texture
reads in a pass that already runs. Drop the wobble and the crease
term first if a reading says so; never the silhouette.

**Next steps, in order.**

1. Read the veil at texel centres (`texelFetch`), then decide on
   purpose whether grass gets hatching.
2. Split asleep from shade (see above), then tune the wet edge at a
   camera 10 to 20 m from the front.
3. Repaint the biome greens toward moss; take the chroma cap out of
   the shader once the map is right.
4. Fix the banded hills in the height function before judging tones.
5. On the low tier draw the line at device resolution, or give it one
   FXAA-like smoothing tap; shoot it again.
6. The sky as a wash, and the far range drawn by line alone.
7. Bake the dial: delete `paint` and `paper` and the `?look=` switch.

**Traps hit.**

- Raw depth near 1.0 has 24 bits: creases turn to noise past about
  400 m. Fade them; the silhouette test stays sound to the far plane.
- A depth step and a surface at a grazing angle look the same to a
  slope test. A round limb gets no crease line; only the signed jump
  test finds it, and only from the near side.
- Drawing the silhouette on both sides puts a line round every grass
  blade and on the ground beside it. Near side only, then the veil.
- Normal blending raises alpha, so fire and smoke cannot lower a veil
  without a separate alpha blend (`veilBlend` in `look.ts`).
- Brightness cannot stand in for the veil: a sunlit cream wall is as
  bright in linear light as the edge of a flame.
- Other lanes' edits reload the dev page and drop a staged camera;
  check the staging flag after each shot and shoot again.
- Vite 8 refuses a second dev server in one checkout without
  `--bypass-lock`.
