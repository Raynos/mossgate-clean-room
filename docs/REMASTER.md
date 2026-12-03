# Remaster: Mossgate Hollow

A graphics remaster takes this room to the maximum look and feel. The
method is `docs/HOW-TO-GRAPHICS-BIBLE.md`: read its ten laws first,
then each area's section whole before building in it. It starts when
Jake says to remaster this room, not before.

## Keep

The glowing cave and the soft palette (the audit's read of its
strength), and the mechanic the picture serves: every brazier lit
brings the morning on. The look, in `ZONE-DESCRIPTION.md`:

> Stylised low-poly toon, friendly and storybook: cosy, never grim.
> Soft greens and mossy stone, dew and mist in the hollows, warm first
> light on the hilltops, and fire that really burns.
> Under the hills: glowing roots, glowworms and warm firelight.
> Days turn, and soft rain comes and goes.

## What reads as prototype

Graphics scored 5.7 of 10 at `4891818`, which is still the room's
head; the lowest of the nine rooms. The audit's read: banded hills,
flat light. The room's own captions add: "the meadow shot is hazy and
flat"; "the morning haze flattens" the crag; "the rain is thin at
phone size"; foes and standing stones are small at distance. In the
stills the grass is one lime green end to end, and at night only the
lit brazier pools light on the ground *(inference)*. The weakest areas:
light (bible §2), atmosphere (§3), form and terrain (§5).

## Where the picture is made today

- `src/render/engine.ts`: three's `WebGLRenderer` (line 168), the sun
  shadow pass and the post chain (HDR, bloom with threshold 0.92 and
  strength 0.55, an eye that stops down in full sun, grade). Three
  tiers: shadow maps 1024 to 2048 over 46 to 70 m, bloom levels, grass
  density, draw distance.
- `src/render/glsl.ts`: shared GLSL. Everything is lit by `shade()` and
  fogged by `applyFog()`: toon bands, coloured shadow, mist, a cave fog.
- `src/render/toon.ts`: the one toon material, with options for flat
  facets (from screen derivatives), rim, wind sway, mottle and moss.
- `grass.ts`, `sky.ts` (two drifting cloud layers lit on the sun
  side), `water.ts`, `fx.ts`.
- 25 hand-written `ShaderMaterial` uses in 12 files, no
  `onBeforeCompile`, three 0.187. No model files: creatures and people
  are made in code (`src/art/`).

## Numbers to hold

None measured. `NEXT.md`: every look so far was a 402 x 874 headless
browser; frame rate on the iPhone 17 Pro is unchecked. Measure the
baseline there first.

## Already in the room

- `docs/media/`: three-view stills; 18 golden frames (morning, night,
  meadow asleep and awake, glowworms); "Weak:" captions.
- `tools/look.sh <out.png>` for one look against `pnpm dev --port
  5183`; `window.__mg` is the game. `npx tsc --noEmit` and
  `npx vitest run` before every commit.
- No look doc yet. Start `docs/LOOK.md` with the look lines above.

## First five from the bible

In build order, light first:

1. **bible §2.5, fill light as a light, not a pile of terms.** Flat
   light: shade needs a colour and a direction, from one sky term and
   one ground bounce.
2. **bible §2.4, contact: GTAO, and a disc under every figure.** Trees,
   stones and the hero sit on the grass.
3. **bible §2.8, fixed lamps baked into a map.** Braziers, lamps,
   glowworms and roots: "warm firelight" as pools, each place its own
   hue, at no draw cost.
4. **bible §3.1–3.2, one atmosphere model.** `applyFog()` is already
   shared; start the haze tens of metres out so the subject keeps its
   contrast, and let far hills take the sky's colour.
5. **bible §5.4–5.6, beds, ledges and outcrops in the mesh.** Banded
   hills: find the band in the height function first (law 2), then give
   ridges and ledges form in the mesh (law 1).

## Traps that apply

- **Law 3.** The morning comes on as braziers are lit. Light that
  changes with the world's state invites frame-by-frame colour tuning;
  set key, sky and fill as light, grade once at the end.
- **Law 2.** Banding across hills is a function fault until a debug
  view (normals, light only) says otherwise.
- **Trees and grass (bible §6).** Trees with volume and grass as a lit
  field both failed in the Western room's ecosystem kit. Change the blob
  trees with care, and frame against frame.
- **Law 5.** Thin rain and small stones: detail below a few pixels at
  the phone's camera moves nothing.
- **Flat shading (bible §1.7).** Facets from screen derivatives lose
  precision far out on the phone; give far meshes their normal.
- **Law 10.** Shoot the low tier with every change.

## One night, in order

1. Baseline: shoot the golden frames in three views, HUD off; write
   the read receipt and the look lines into `docs/LOOK.md`.
2. Render base: `WebGPURenderer` with the bridge (bible §1.1, §1.6),
   or stay on WebGL (§1.8).
3. Rebuild the fill in `shade()` as one sky term and a bounce (§2.5).
4. Contact discs, then GTAO on desktop (§2.4).
5. Brazier and lamp pools baked into a map, lit and unlit (§2.8).
6. Haze pushed out and shared with sky and far hills (§3).
7. Re-shoot morning, meadow and night frames, low tier included.
