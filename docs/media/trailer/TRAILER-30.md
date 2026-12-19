# The polished 30 s trailer

`mossgate-trailer-30s.mp4`: 1920x1080, 30 fps, about 11 Mbps, 43 MB,
-14 LUFS. Made 2026-12-18 against the shared trailer bar (B1-B30, the
thirty points a polished trailer is held to). Shot from a production
build of `68d32952`. The edit is `trailer-30` in
`tools/media/trailer/cuts.json`, its shots are the `t30-*` scenes in
`tools/media/trailer/shots.js`, the card is the adapter's `thirty`, and
the sound-design layer is `tools/media/trailer/design-30.json`.

The second cut, the same day, after a blind review gave the first 7 of 10:

- Both boss fights restaged. The blow now waits for the staff to reach
  the body (`blow()` in shots.js), the hero keeps his ground
  (`planted()`), and a struck body keeps its own colours instead of
  washing to cream (`hitFlash` in the adapter, in capture only).
- The barrel shot from ahead and in the sun, over the weir and down to
  the splash, half a second longer. The half second came from the idle
  end of the Nine Wicks.
- The score pinned to the cut's 120 bpm and carried through the play
  act, with no fade between states (`steps` in cuts.json).
- Every frame of the footage shown once: the encode used to drop one
  frame in six and repeat its neighbour.
- The greatsword without its flame, and the beacon's flame whole.

The third cut, the same day, after a second blind review gave 7 again:

- Drawn at the full 1920x1080. The first two cuts were recorded at
  1680x945, the game's phone tier, and enlarged (`fullSize()` in the
  adapter).
- The hero sits in the barrel and tips with it, hands on the rim
  (`inBarrel()` in shots.js).
- The Thorn Queen charges in and the staff stops her; both bosses' steps
  now match the ground they cover (`staged()`).
- The boar gallops, with a stride as long as its speed asks for
  (`gallop()`).
- The hoops' hanging streamers drawn up, the fire rings laid flat on the
  turf, a bigger burst on the ram, and the stampede framed lower. The
  herd still reaches the second wall in its last few frames.

## What the room is proud of (B26)

Ticked: in the cut and readable on screen. 19 of 26 are in (73%).

- [x] The Hollow, its pond and turf roofs (t30-hollow, the card)
- [x] The High Beacon over the ridge (t30-ridge, t30-morning)
- [x] The Lantern Market, under the hills (t30-market)
- [x] The Walking Hill, striding (t30-hill)
- [x] The boar at full charge (t30-boar)
- [x] Thistledown flight (t30-glide)
- [x] The Thistledown Drift's hoops (t30-glide)
- [x] The small forest spirits (t30-glide, t30-rain)
- [x] Light wakes the land: mist to colour (t30-wake)
- [x] The Millrace, down the white water in a barrel (t30-millrace)
- [x] Rain, and a leaf shared with a spirit (t30-rain)
- [x] A lit night (t30-night)
- [x] The Burning Arc and the Nine Wicks (t30-wicks)
- [x] The bronze greatsword, on the ridge rams (t30-greatsword)
- [x] The glowworm sky (t30-glowworms)
- [x] The boar stampede over the old wall (t30-stampede)
- [x] The Thorn Queen at the Thornring (t30-thornqueen)
- [x] Old Hush at the Cold Hearth (t30-hush)
- [x] Morning breaks from the High Beacon (t30-morning)
- [ ] Mistfall and the snuffers: the staff fight was shot and cut, as
      the hero ran past his foe in every take
- [ ] The Great Barrow and the Sleeper King: no slot left
- [ ] The quarry and the Foreman: no slot left
- [ ] The Moonmother: no slot left
- [ ] The Stormcaller: no slot left
- [ ] The longbow and the ember sling: both aim in first person
- [ ] Hob's Crag and the Canopy Walk: no slot left

## The storyboard (B21)

17 picture slots and the card, 120 bpm, 60 beats, every cut on its beat
(`"grid": true`). Times are seconds on the trailer's clock.

### 0-8 s, the world

1. 0.0, **t30-hollow**. The whole Hollow from the air, a long crane
   down. Boom.
2. 2.5, **t30-ridge**. The High Beacon burning over the hills, an orbit.
3. 4.5, **t30-market**. The Lantern Market, a push in as the hero walks
   out to meet it.
4. 6.5, **t30-hill**. The Walking Hill takes a stride. A footfall, then
   the riser into 8 s.

### 8-20 s, the play

5. 8.0, **t30-boar**. The boar charge, the lens leading. Boom, hit.
6. 9.5, **t30-glide**. On thistledown among the spirits and the hoops.
7. 11.0, **t30-wake**. He lights the Pondside Brazier (11.5) and the
   colour rolls out over the mist.
8. 12.5, **t30-millrace**. The barrel, over the weir and down; the
   splash at 13.5.
9. 14.0, **t30-rain**. Under one leaf with a small wet spirit.
10. 15.5, **t30-night**. Running the gate road with the flame.
11. 16.5, **t30-wicks**. One sweep of the staff and nine bowls catch
    (17.0).
12. 17.5, **t30-greatsword**. The heavy comes down on a ram (18.0).
13. 18.5, **t30-glowworms**. He lifts his flame and the roof takes off.

### 20-26 s, the spectacle

14. 20.0, **t30-stampede**. The herd clears the wall, the hero riding
    among them. Boom.
15. 22.0, **t30-thornqueen**. She charges in from the right and the
    burning staff stops her (22.5).
16. 23.0, **t30-hush**. The burning staff into Old Hush's robe, and he
    buckles (23.5).
17. 24.0, **t30-morning**. The hero at the lit beacon as the morning
    walks out over the land.

### 26-30 s, the card

18. 26.0, **the card**. The title over the Hollow, the lens drifting in.

## The bar

Read by its maker, not by a blind reviewer. The sound was checked by
measurement and against the cue list, not by ear.

| Line | State | Note                                                   |
|------|-------|--------------------------------------------------------|
| B1   | pass  | 1920x1080, 30 fps, H.264 High, 30.0 s                  |
| B2   | pass  | 11.3 Mbps, 43 MB                                       |
| B3   | pass  | -14 LUFS, -2.4 dBTP; no drop-out, no frame repeated    |
| B4   | pass  | frame 0 is the Hollow in full colour                   |
| B5   | pass  | no flat frame                                          |
| B6   | pass  | no freeze; shots 1.0-2.5 s                             |
| B7   | pass  | one shot from behind, t30-glowworms, on purpose        |
| B8   | pass  | none seen                                              |
| B9   | pass  | on the beacon he stands on the drawn deck              |
| B10  | pass  |                                                        |
| B11  | pass  | 4 contacts read at full size, each on a beat           |
| B12  | pass  | ground warnings and course rings off (`clean()`)       |
| B13  | pass  |                                                        |
| B14  | pass  | none seen                                              |
| B15  | pass  |                                                        |
| B16  | pass  | the Hollow opens and closes; the beacon returns lit    |
| B17  | pass  |                                                        |
| B18  | nit   | the hero is small in the market and the stampede       |
| B19  | pass  |                                                        |
| B20  | nit   | the ram fight stands on a plain, shaded slope          |
| B21  | pass  |                                                        |
| B22  | pass  | cuts on the grid, blows on beats                       |
| B23  | nit   | the greatsword opens on a short wind-up                |
| B24  | pass  | no lines besides the card                              |
| B25  | pass  |                                                        |
| B26  | short | 73%, under the bar's 80%: see the list above           |
| B27  | pass  | 17 places or systems, none twice but the beacon        |
| B28  | pass  | stampede, two bosses and the morning in the last 10 s  |
| B29  | pass  | each effect has its picture                            |
| B30  | pass  | 32 layers                                              |
