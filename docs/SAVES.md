# Saves, the world stamp and the unstuck facility

## What is saved

All of it lives in the browser's localStorage. The showcase serves every room
from one origin, so every key starts with `mossgate.`, and only this room's
keys are ever removed.

| key                       | what                                         |
|---------------------------|----------------------------------------------|
| `mossgate.save.v2`        | the save envelope (below)                    |
| `mossgate.quests.v2`      | the quest log's own slot (written per event) |
| `mossgate.trials.v2`      | lairs beaten, Thornring rings, beacons held  |
| `mossgate.giant.v2`       | the Giant's arenas reached and cleared       |
| `mossgate.courseSplits.v2`| best splits per course                       |
| `mossgate.settings.v1`    | settings: a preference, kept through all     |

The envelope (`src/sim/sim.ts` exportJson) is
`{ v: SAVE_VERSION, world, savedAt, ...progress, pos }`:

- `v`: `SAVE_VERSION` (`src/sim/saves.ts`). A save of an older version (or
  none) is dropped with all four side slots (`dropProgress`). Nothing is
  half-loaded.
- A **newer** version's save (a higher `v`: several builds share one origin,
  and an older one may be cached) is left alone (`Sim.newer`). It is not
  loaded, not removed, never written over, and Start over leaves it. Its
  side slots are not read, written or cleared either. That session plays a
  fresh game that keeps nothing.
- `world`: the world stamp of the build that wrote it.
- progress: level, pack, fires, flags, quests and so on (`SaveData`,
  `src/sim/state.ts`). `migrate()` checks every field and drops ids this build
  does not know.
- `pos`: the last open ground the hero stood on, `{ x, y, z, yaw }`, or null.

Checkpoints are fires, by id (`respawnFire`, `litFires`), never coordinates.

## The rules

- **Change the world and the stamp changes by itself.** `worldStamp`
  (`src/game/world-stamp.ts`) fingerprints every fixed Rapier collider (the
  land, the cave shells, every prop and trunk) and the water that decides
  swimming. `stampWorld` in `src/game/game.ts` takes it once at boot, right
  after `addTrunks`. That is before anything progress places (the root lid,
  the stair bar, the folk) and before the save's spot is trusted. Nobody bumps
  it by hand.
- **Change the save's shape: bump `SAVE_VERSION`, then migrate or drop.**
- On load, a `pos` from another world is forgotten (`trustSpot`,
  `src/game/resume.ts`). The progress loads and the hero wakes by the respawn
  fire.
- With a matching stamp, the spot only picks the fire to wake by: the nearest
  lit fire on the same layer, as before. The hero is never set down at the raw
  spot.
- **Every teleport goes through open ground.** `Player.teleport` settles
  the spot (`settle`, `src/game/openground.ts`): a body put in a solid goes
  to the nearest open ground it can reach. That covers Continue, waking
  after a fall, a respawn, unstuck, Return to the road, the fall catch and
  mounting the boar. A ride, a lift, a course or a scene that holds the body
  places it itself; when it lets go, the body is settled too
  (`Player.released`). The course fade settles its start itself (the Canopy
  Walk's mark is under the foot of its ramp).
- A body is clear (`bodyClear`) when it is:
  - finite, and inside the world;
  - not inside the hill, nor its feet more than 0.3 m under the land's
    height (`H.h` matches the land's mesh to under 1 mm);
  - the capsule clear of every solid;
  - the feet sunk into nothing: a 0.2 m ball 1 cm over the feet sees the few
    centimetres the capsule test (5 cm up) leaves (`Physics.feetSunk`);
  - inside no closed mesh. Rapier sees only a trimesh's skin, so
    `insideMesh` counts ray crossings per mesh (`src/game/neverstuck.ts`,
    the shared file). The land's sheets are left out; today the zone has no
    other mesh, so it costs nothing.
- Open ground (`openGround`) is a clear body with ground within a short drop,
  not in deep water. The Drowned Places allow a wake afloat.
- `spotBy` checks the whole capsule. If nothing by the fire passes, it takes
  the nearest open ground.
- The save only keeps a spot on open ground that the hero is not going
  nowhere on (`keepSpot`, `suspect`). Otherwise it keeps the last safe spot.
- **Old builds.** At boot, before anything reads a save, `nukeLegacySaves`
  removes every key the builds before this fix wrote. Those are the `.v1`
  save, where, quests, trials, giant and courseSplits keys. The settings stay.
- **Start over** drops the save and every side slot, and writes nothing more
  on the way out.

## Unstuck

`StuckWatch` (`src/game/openground.ts`) runs every frame. The Unstuck system
(`src/game/unstuck.ts`) sets the hero down when a stuck state has lasted:

| state                                  | after  | to                     |
|----------------------------------------|--------|------------------------|
| buried: capsule in a solid             | 0.5 s  | nearest open ground    |
| wedged: pushing, airborne, not moving  | 0.5 s  | nearest open ground    |
| crease: airborne, not moving           | 0.75 s | nearest open ground    |
| V-notch: on steep faces, pushing       | 1.25 s | nearest open ground    |
| held under water                       | 3 s    | nearest open ground    |
| fallen through the land                | 0.25 s | last safe spot         |
| trapped: pushed, going nowhere         | 1.5 s  | nearest open ground    |
| out of bounds, below the kill floor    | now    | last safe spot         |
| NaN position or velocity               | now    | respawn fire           |

- "Nearest open ground" searches rings out to 10 m and keeps to the hero's
  level. It only takes a spot the hero can reach: nothing on the lines at
  knee and chest but the solids the body is in (a spot within 0.9 m needs no
  line). So it never goes through a wall, a gate, the Long Stair's bar or
  the Thornring's hedge. With nothing found, the hero goes to the last safe
  spot (in the air, wedged: the ground just stood on), then the respawn
  fire. A safe spot is used only if it is still open ground.
- **Trapped** is the no-progress watch (`NoProgressWatch`,
  `src/game/neverstuck.ts`). It looks at no geometry, only at the stick and
  the body. Pushed 1.5 s and staying within 0.2 m counts as a trap only when:
  - dead pushes are 135 degrees or more apart (one way, then back);
  - or a jump went nowhere;
  - or the body is in a solid.

  Walking into a wall, a corner, a post or one of the folk is never a trap.
- The last safe spot is looked at four times a second, and only while
  standing on dry open ground that is part of the fixed world (not a lift or
  a raft), and not going nowhere. It is kept only once the hero has walked
  0.5 m off it: a trap is never walked off, so it is never kept. Every
  teleport clears it.
- A ride, a glide, a scene or the title owns the body. Then only NaN and the
  bounds count.
- `player.ts` still has its gentle rule for a walker held 2 s against a post.

The menu's **Unstuck** button (Game tab) goes to the nearest open ground,
taking a spot with a clear way to it first. A second press within 8 s, or a
press with nowhere near to go, wakes the hero by the respawn fire. The fire is
refused in a fight unless there is nowhere else. **Return to the road**
stays beside it. On the boar or in a glide, both let go of the ride first.
On a lift, a rail, a course or in a scene they answer "Not now: you are on a
ride.", because the ride would carry the hero straight back.

## The tests' world

`buildSnagWorld` (`src/game/snagwalk.ts`) builds the land, the caves and
every collider in `game.ts`'s order. The solids the game's systems place
after the stamp come from the same functions the systems use
(`src/game/placed.ts`): the giant thistles, the course posts, the Long
Stair's bar (`bar: true`) and a Thornring hedge (`hedge: n`). Designed spots
are tested at the exact height the game sets the hero down
(`src/game/neverstuck.test.ts`): the fires, the course starts, the updraft's
end, the root lift's two stops, every rope's ends, every rail's end and
every road point.

## The audit (2026-12-08)

Every shipped pin was rebuilt headlessly, and each one's world stamp differs.

- The pre-fix Continue never put the hero at the raw `where.v1` spot. It woke
  them by the nearest lit fire, so V1 to V3 saves could not reproduce
  Driftwood's trap.
- Old spots really were buried in today's world. Of the V1 open ground,
  355 of 9941 surface spots are now inside a solid and 204 have no ground.
- The wake spots beside the fires were not all clean. 63 of 728 put the
  capsule a few centimetres into a hearth, a plinth or a slope. Every one
  could still walk out.
- Start over left the quest log's slot behind.
- There was no net for these states: buried, airborne wedged, V-notch, out of
  bounds, fallen through, NaN.

All of these are fixed above.

## Round two (2026-12-08)

An adversarial review found Mossgate held, with holes. Each is fixed and
held by `src/game/neverstuck.test.ts`:

- Unstuck during a ride was undone by the ride but reported success. It now
  lets go of the boar or a glide first, and otherwise answers "Not now".
- Feet sunk 4 cm were not seen. The feet ball sees them: 40 of 40 prop tops
  and 15 of 30 land spots unseen before, 0 after; 3 stuck before, 0 after.
- The test world lacked the bar, the hedges, the thistles and the posts.
  With them in, the snag audit found a thistle and the Drift's start post
  standing in the ridge trail; both moved off the roads (`placed.ts`).
- Walking into a wall on its +x or +z side read as a V-notch and moved the
  hero after 1.25 s: the flatness probes reached into the wall. They now
  stay inside the body's footprint.
- A rope's end set the hero at the land's height only, so a crag's ledge took
  them in, and a root under the hills set them at the height of the land above
  (`zipFeet`).
