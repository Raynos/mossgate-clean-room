# The trailer

![Poster: the title over the Hollow](mossgate-trailer-30s-poster.jpg)

## Mossgate Hollow in 30 s

A young lamplighter wakes a sleeping land by lighting its fires, and
colour rolls back over the hills from every flame. On the way you ride
a boar, drift on thistledown, go over the weir in a barrel and find a
whole lantern-lit world under the hills, before the Thorn Queen, Old
Hush and the morning. Every shot is the game itself, cut to its own
score.

## The files

| File                              | What it is                | Size    |
|-----------------------------------|---------------------------|---------|
| `mossgate-trailer-30s.mp4`        | The master, 1080p, sound  | 43.2 MB |
| `mossgate-trailer-30s-web.mp4`    | The same, for a website   | 22.9 MB |
| `mossgate-trailer-30s-loop.mp4`   | 720p, silent, no card     | 7.6 MB  |
| `mossgate-trailer-30s-poster.jpg` | The title card, 1080p     | 0.7 MB  |

Watch [the master](mossgate-trailer-30s.mp4), [the web
copy](mossgate-trailer-30s-web.mp4) or [the
loop](mossgate-trailer-30s-loop.mp4). All are H.264 High at 30 fps.
The loop is the shots before the title card, so it crops cleanly on a
tall screen. It stops at 25.97 s, one frame short of 26: this master has
899 frames, and its card comes up one frame early. `cut.mjs` no longer
drops that frame, so a remake has all 900, with the card at 26 s and a
loop of 26 s.

- What: 17 shots and a card in three acts: the world (the Hollow, the
  High Beacon, the Lantern Market, the Walking Hill), the play (the
  boar, thistledown, the first brazier, the barrel, rain, night, the
  Nine Wicks, the greatsword, the glowworm sky), and the spectacle (the
  stampede, the Thorn Queen, Old Hush, the morning).
- Where: every shot is a scene in `tools/media/trailer/shots.js`; the
  edit is `trailer-30` in `cuts.json`, the sound design
  `design-30.json`, the card `trailer.cards.thirty` in
  `tools/media/adapter.js`. The storyboard and the checks are in
  [TRAILER-30.md](TRAILER-30.md).
- Why: the zone's one idea is a lamplighter who wakes a sleeping land by
  lighting its fires (ZONE-DESCRIPTION.md).
- How: the HUD is off and every frame is recorded on a fixed clock. The
  sound is the game's own score and effects, rendered offline, over a
  layer of booms, risers and hits. Staging is the same as the stills: a
  save is written by script, foes are spawned, the hero cannot die,
  lenses are held.

## Remaking it

One command, with `serve.mjs` running on a build ("Re-shooting it" in
`../README.md`):

```sh
node tools/media/shoot.mjs trailer
```

It records the shots and the card, renders the score, cuts, masters and
reviews, and replaces the four files here only when the review passes.
After a change to the edit or the sound alone, `trailer/make.mjs --from
<frames>` does the same from frames already recorded, in one to two
minutes.
