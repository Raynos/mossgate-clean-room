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

- `v`: `SAVE_VERSION` (`src/sim/saves.ts`). A save of any other version is
  dropped with all four side slots (`dropProgress`). Nothing is half-loaded.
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
- Wherever the game sets the hero down by itself (Continue, waking after a
  fall, unstuck), the spot is open ground (`openGround`,
  `src/game/openground.ts`):
  - finite, and inside the world;
  - the capsule clear of every solid;
  - ground within a short drop;
  - not inside the hill;
  - not in deep water. The Drowned Places allow a wake afloat.
- `spotBy` checks the whole capsule. If nothing by the fire passes, it takes
  the nearest open ground.
- The save only keeps a spot on open ground (`keepSpot`). Otherwise it keeps
  the last safe spot.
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
| out of bounds, below the kill floor    | now    | last safe spot         |
| NaN position or velocity               | now    | respawn fire           |

- "Nearest open ground" searches rings out to 10 m and keeps to the hero's
  level. With nothing found, the hero goes to the last safe spot, then the
  respawn fire.
- The last safe spot is recorded twice a second, and only while standing on
  dry open ground that is part of the fixed world (not a lift or a raft).
- A ride, a glide, a scene or the title owns the body. Then only NaN and the
  bounds count.
- `player.ts` still has its gentle rule for a walker held 2 s against a post.

The menu's **Unstuck** button (Game tab) goes to the nearest open ground,
taking a spot with a clear way to it first. A second press within 8 s, or a
press with nowhere near to go, wakes the hero by the respawn fire. The fire is
refused in a fight unless there is nowhere else. **Return to the road**
stays beside it.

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
