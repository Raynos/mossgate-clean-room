# Camera lane: handover

> Written by: Claude (Fable 5.2, lane C), stopped 2026-12-03 on `b87e752`

The lane was stopped while still reading and measuring. **No camera
code was written or committed.** `src/game/camera.ts` is as it was, no
new source files exist, and no file outside the lane was edited. What
is here: three baseline shots, the measured baseline, and the design
that was about to be built.

## The seven items

| # | Item            | State     |
|---|-----------------|-----------|
| 1 | Travel camera   | untouched |
| 2 | Walls           | untouched |
| 3 | Talk camera     | untouched |
| 4 | Fight camera    | untouched |
| 5 | Threat marks    | untouched |
| 6 | The swing reads | untouched |
| 7 | First person    | untouched |

Nothing is partial, so nothing needs finishing or removing.

## Measured baseline (before)

Hero at the spawn, default camera, `?title=0`. Height is feet to the
tip of the hood, 1.94 m (the crown of the head is 1.72 m), as a share
of screen height. Screen positions count from the bottom and the left.

| Layout    | Size     | Hero | Feet | Tip  | Hero x | vfov |
|-----------|----------|------|------|------|--------|------|
| Portrait  | 402x874  | 0.24 | 0.27 | 0.52 | 0.50   | 78.9 |
| Landscape | 874x402  | 0.41 | 0.17 | 0.58 | 0.46   | 56.0 |
| Desktop   | 1440x900 | 0.41 | 0.17 | 0.58 | 0.45   | 56.0 |

Portrait fails the brief twice: taller than a fifth, and dead centre.
Shots: `before-travel-p.jpg`, `before-travel-l.jpg`,
`before-travel-d.jpg`. The script is in "Measuring" below.

## The design that was about to be built

Numbers are worked out on paper from the baseline, not yet tried.

- **Keep `pitch` as the view pitch.** Add a tilt: the boom orbits the
  head at `pitch - tilt`, the lens still looks along `pitch`. The hero
  drops in the frame, and the third to first person blend keeps its
  view direction. Fade tilt and shoulder by `1 - fp`.
- **Solve tilt from depth**, so the feet hold one screen height at any
  zoom: `tilt = atan(-(feetNdc * tan(vfov/2) + 1.45 / depth))`,
  clamped at 0, with the anchor 1.45 m above the feet.
- **Starting values.**

| Layout    | Depth | Hero | Feet | Tilt | Shoulder |
|-----------|-------|------|------|------|----------|
| Portrait  | 6.6 m | 0.18 | 0.15 | 0.34 | 0.50 m   |
| Landscape | 5.7 m | 0.32 | 0.10 | 0.17 | 0.60 m   |
| Desktop   | 6.1 m | 0.30 | 0.10 | 0.19 | 0.70 m   |

- **Walls.** `physics.world.castShape` with a ball of 0.22 m (the near
  plane is 0.12), from the chest to the shoulder point, then along the
  boom. Clamp in at once, ease out at about 2 per second; two whisker
  rays at 20 degrees to start the pull early. A `filterPredicate` on
  `shapeType()` and `radius()` skips cylinders under 0.5 m: posts,
  thin trunks and folk.
- **Screen door.** Trees are one `toon` material with `WIND`, which
  already dithers within 3.4 m of the lens (`toon.ts`). The hero's rig
  has its own material, so a uniform and a `discard` can be added to
  that one instance. Kit posts are merged into wall meshes and cannot
  be masked alone without an attribute (bible 9.4).
- **Talk.** Showcase `npcs.ts` 328 to 406 ports almost as is. Solve
  the fov from the talk box's measured top edge. `engine.setFov`
  widens in portrait, so invert it:
  `base = max(hfov / 0.74, vfov / 1.45)`. Step the hero back through
  `player.override`, not `teleport`. Give `cineShot` an owner, since
  the title, trials and set pieces use it too.
- **Fight.** Brasscap `fightcam-logic.ts` (`frameFor`, `turnBy`,
  `weigh`) fits `foes.combat.enemies` directly. At the portrait
  boom a foe 2 m ahead sits behind the hood, so raise the boom by
  about 0.2 rad while engaged. `foes.ts` sets `cam.assist` for bosses
  on touch only; the new framing should replace it.
- **Threat marks.** Time left is `(1 - attackT) * attack.windup`
  while `state === 'windup'`. Hostile projectiles need a closest
  approach test of their own.

## Hooks outside the lane

None were added. Two will be needed:

- `game.ts`: one import and one `g.systems.push(...)` after
  `g.windows = win`, because `CameraRig` is built with only the engine
  and the physics and cannot see the game.
- `Talk` keeps `voice` and `npc` private. A public `speaker` on
  `Windows` is the clean way to frame a named speaker in a scene.
  `npcTalked` on the bus covers plain talks only.

## Traps

- **A second dev server is refused.** Vite 8 finds the other lane's
  process; pass `--bypass-lock`.
- **The shared tree does not always load.** Other lanes' half-written
  edits break the page (`win-dialogue.ts` imported a `keys.css` that
  did not exist yet), and hot reload restarts the page on every save,
  so `tools/look.sh` times out. What worked: `git archive HEAD` into a
  scratch folder, `node_modules` linked in, a Vite config with that
  root and `server.hmr: false`, lane files copied over before a look.
- **`git commit -- <file>` takes the whole file.** If another lane has
  unsaved hunks in `game.ts` or `windows.ts`, a hook commit carries
  them along. `game.ts` was modified by another lane when checked.
- **The scratchpad is shared by all lanes of a session.** A log
  written there was overwritten by another lane; use a subfolder.
- **The shell hook blocks a redirect to a path held in a variable.**
  Write the path out in full, or use the edit tools.
- **`player.ts` hides the body on `cam.squeezed`** by layers at one
  step. Keep the flag for "fully gone" and dither above it.
- **Old Hush and the folk have cylinder colliders** of about 0.3 m. A
  sweep that skips thin cylinders passes through folk, so they need
  their own fade (brasscap `BodyLens`).

## Measuring

Run with `tools/look.sh <out.png> <this.js> 2500 <w> <h> "?title=0"`:

```js
(() => {
  const g = window.__mg, p = g.player, cam = g.engine.camera;
  const V = p.pos.constructor;
  cam.updateMatrixWorld();
  const tip = new V(p.pos.x, p.pos.y + 1.94, p.pos.z).project(cam);
  const feet = new V(p.pos.x, p.pos.y, p.pos.z).project(cam);
  return JSON.stringify({
    hero: (tip.y - feet.y) / 2, feet: (feet.y + 1) / 2,
    tip: (tip.y + 1) / 2, x: (feet.x + 1) / 2, fov: cam.fov,
  });
})()
```
