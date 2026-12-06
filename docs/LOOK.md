# The look of Mossgate Hollow

## Cel Adventure

The gold cap and red scarf lead the eye through a rainy green village. A single ribbed leaf shelters the lamplighter and the round sprout spirit. The village uses curved turf roofs and exposed timber gables. High Beacon rises out of a wooded valley. The four approved plates and their in-game cameras are in the [Cel Adventure plan](CEL-ADVENTURE-PLAN.md).

The default renderer uses the cel palette. Sleeping land starts as paper and gains colour around fires. Both the close view and the usual player camera use the same rig, spirit, planting and weather. The gallery captures this live world in three layouts. The shader comparison is available at `?look=ink`.

### Construction notes

| Bible section | Application |
|---|---|
| §§1.8b, 2.4–2.5, 10.12–10.13 | The sunlight ramp, aerial colour, rim, post grade and water treatment share a cel look. A change to a ramp is checked at noon, in rain, on sleeping ground, at night and under the hills. |
| §§5.4–5.6, 6.2–6.3 | Seeded tree crowns join real branches. Near and far crown geometry share a silhouette. Overlapping skyline meshes extend the vista beyond the walkable boundary. |
| §§4.9, 5.9, 11.7 | Turf eaves, gables, tower window reveals, lamp cages and mill arches get their depth from mesh geometry. The mushroom margins curl over their gills. Below ground, neighbouring flagstones share clipped cell edges and sample the playable floor. |
| §§6.1–6.3, 7 | Human eyes, hair, garment edges and trade tools attach to animated bones. The moss spirit has a folded sprout and a belly patch that follows its body. The shelter leaf carries its ribs and droplets; rings expand in rain pools at foot level. |

## Ink and wash · V2 record

> Written by: Claude (Fable 5.2, lead of the V2 build)

The declaration comes first (bible §11.2.2). Read receipts for each
area follow it, written before that area is built. The plan is
`docs/REMASTER-PLAN.md`.

### The V2 look, declared

**A picture book that colours itself in.** Mossgate is drawn, not
rendered: low-poly toon forms under an ink line, lit in two tones of
gouache on paper. Where the land still sleeps it is an ink wash, cool
and nearly one colour, with the line showing through the mist. Light a
fire and paint floods out from it: the colour of the land is the
reward the game hands you.

From `ZONE-DESCRIPTION.md`, kept word for word:

> Stylised low-poly toon, friendly and storybook: cosy, never grim.
> Soft greens and mossy stone, dew and mist in the hollows, warm first
> light on the hilltops, and fire that really burns.
> Under the hills: glowing roots, glowworms and warm firelight.
> Days turn, and soft rain comes and goes.

- **Time and weather.** A 26-minute day, biased to the long light of
  morning and evening; the sun never stands overhead. Soft rain.
  Mistfall is the wash taking the land back.
- **Brightest point.** Fire, always: the flame on your staff, a
  brazier, a beacon, a hearth. Under the hills, lanterns and glowworms.
  Nothing else glows.
- **Must not change.** Light wakes the land; the glowing caves; the
  soft palette; cosy, never grim; the parchment, ink and serif of the
  HUD and map, which are pages of the same book.

## Ten rules

1. **The ink line.** A warm dark line (brown-violet, never black) on
   every silhouette and hard crease, about 1.5 px on the phone and
   thicker on what is near, with a little wobble of the hand. No line
   on cloud, mist, fire, water foam or glow.
2. **Two tones and a coloured shade.** Lit colour and one shade, with a
   soft half-tone between; the shade takes the sky's colour and is
   never grey or black.
3. **Asleep is wash, awake is paint.** Unwoken land is low in chroma
   and cool, its line intact. The waking front is a visible wet edge
   of colour moving over the ground, not a tint fading in.
4. **Fire is the only saturated orange** and the only thing that
   blooms. Bloom is tight; an emitter is a lamp, not neon (law 9).
5. **Paper.** A fine tooth over the whole picture and wash that pools
   a little darker at the edge of a shade. Dither, never bands.
6. **Round, chunky, tapered.** Nothing is a plain box or cylinder:
   walls lean, stones are worn, roofs sag, trunks swell at the foot.
   Shape is in the mesh (law 1).
7. **Each country its own ground, tree and light**, told apart in a
   portrait crop with no landmark in it.
8. **Faces read at 20 pixels.** Dot eyes, brows, a blush, a mouth that
   moves. One face model for hero, folk and adventurers.
9. **Detail is several pixels at the phone's camera** (law 5), or it
   is not built.
10. **The page is quiet.** At rest the HUD shows what the next minute
    needs and no more.

## Palettes, by country

Lit colour, shade colour, accent. Values are starting points; light is
set first and colour graded once at the end (law 3).

| Country         | Lit            | Shade         | Accent          |
|-----------------|----------------|---------------|-----------------|
| The Hollow      | moss green     | plum blue     | lamp amber      |
| Dewfall Meadow  | spring green   | teal blue     | buttercup       |
| Oldoak Thicket  | deep viridian  | indigo        | russet leaf     |
| Sedgemere Bog   | olive, ochre   | slate teal    | reed rust       |
| Giant's Quarry  | chalk cream    | slate blue    | rope tan        |
| Beacon Ridge    | bleached straw | heather       | pennant red     |
| Barrow Downs    | sage, bone     | grey violet   | lichen gold     |
| Root Halls      | amber bark     | moss umber    | root glow green |
| Lantern Market  | toadstool red  | warm umber    | lantern teal    |
| Glowworm Caves  | night blue     | ink blue      | glowworm cyan   |
| Drowned Places  | sea green      | black teal    | wet bronze      |
| Barrow Roads    | grave grey     | violet        | candle yellow   |
| Cold Hearth     | ice blue       | deep indigo   | the hearth, lit |

## Never

- A grey or black shadow, a noon sun, a flat sky card.
- Lime grass lit from inside; mist that is a white sheet.
- A plain cuboid wall, a plain cylinder stone, a flat untextured floor.
- A line drawn round fog, fire or cloud.
- A colour tuned to a picture frame by frame (law 3).

## Read receipts

One per area, before it is built: the bible entry, the API, the values
started from. No receipt, no build.

### Lane S: the style spike (`?look=ink|paint|paper`)

> Written by: Claude (Fable 5.2, lane S)

Read: the ten laws, §1.8, §2.4, §2.5, §3.2, §3.4, §10 whole, §11. A
spike, not the look: `src/render/look.ts` holds all of it, behind one
URL dial (§10.9), and the default picture compiles from the same
shader text as before. Results: `docs/look/spike/README.md`.

| Built                | Bible entry and API            | Started from       |
|----------------------|--------------------------------|--------------------|
| Stay on WebGL        | §1.8; the room's own `Pass`    | no composer        |
| Ink line             | §2.4 (depth, the veil trap)    | 1.5 px, 30 to 52   |
|                      | a `DepthTexture` on the scene  | degrees of crease  |
| No line on glow      | §2.4 trap: coverage in alpha   | alpha 0 from glow  |
| Line drawn in tones  | §10.1: edges after the curve   | after the grade    |
| Two tones, sky shade | §2.5: one sky term, one bounce | shade x1.55 sky    |
| One atmosphere       | §3.2: one fog call, grass too  | haze from 22 m     |
| Lobed cloud (paint)  | §3.4: lobes on a level base    | 26 and 15 a turn   |
| Bloom untouched      | §10.5: only emitters glow      | 0.92, 0.55 as now  |
| Paper tooth          | §10.6: in the last pass        | 5% of value        |
| Low tier shot        | law 10                         | one frame a look   |

### Lead: the look built (light and atmosphere)

> Written by: Claude (Fable 5.2, lead)

Read: the ten laws, §2 whole, §11, and lane S's notes above. The
room stays on WebGL (§1.8), so each entry is built in the room's own
GLSL, in `src/render/look.ts`.

| Built               | Bible entry                     | Started from        |
|---------------------|---------------------------------|---------------------|
| One sky term        | §2.5: two numbers, not eleven   | sky x1.55, 40% plum |
| Lamp pools          | §2.8: a baked plan of the       | 512 over 500 m,     |
|                     | ground, zero draws              | decay 1.6, reach 12 |
| Fires in the bake   | §2.8: more, smaller pools       | reach 15, beacon 40 |
| Flicker stays live  | §2.7: a fixed pool of lights    | 4 lights, as before |
| Sun kept pale       | §2.9: colour in the sky         | the room's own keys |
| Asleep as paper     | LOOK rule 3 (not in the bible)  | paper 0.86 0.79 0.64|
| Contact discs       | §2.4: one draw for all bodies   | not built yet       |

Not taken: §2.1 to §2.3 (the room has one sun map and a moving sun),
§2.4 GTAO (no normal target on this path; the line and the disc do
the job of contact in this look), §2.6 (the room already has one
switch for under the hills).

## Rounds

Each critic round is a table here: Seen, Cause, Fix, commit.

### Round 1 (lead, by eye, six staged cameras)

| Seen                         | Cause                    | Fix               |
|------------------------------|--------------------------|-------------------|
| Asleep land reads as snow    | a cold blue tint on      | paper, one blue   |
|                              | everything, blue haze    | wash in the shade |
| Hero grey in asleep land     | the wash took the living | rigs always paint |
| Night line glows orange      | ink lighter than a dark  | ink never above   |
|                              | scene                    | 42% of its ground |
| Lime grass                   | a loud biome palette     | repainted to the  |
|                              |                          | LOOK.md countries |
| Lanterns light nothing       | four live lights only    | baked lamp pools  |

Commits `0eb627f`, `26e8b9c`. Frames in `docs/look/ink/`.
