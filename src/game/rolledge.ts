// A dodge roll in a boss fight stops at an edge with a long drop under it. On the Giant's crown (and on any ledge a
// fight is held on) a roll toward the rim carried the hero off and down the whole climb (lane K's fights). Walking,
// running and jumping still go over an edge, and outside a fight so does a roll: off a crown with no fight on it a
// glide down into the pit is a way down, and a roll off a low bank is a way of moving. Only the roll is held, as it
// takes the stick away for half a second and a hero who rolls to dodge a blow does not mean to leave the arena.
// (Chosen over a kerb round the crown: a kerb would hold every way off it, all the time, and a crown is not the only
// high place a fight is held on.)

/** A roll stops short of an edge with more than this much fall under it (metres). */
export const ROLL_DROP = 2.5;
/** How far ahead of the hero's middle the ground is looked for, beyond this frame's step: a little over his radius. */
export const ROLL_PROBE = 0.35;

/**
 * Whether a roll from feet (x, y, z) heading (dx, dz), moving `step` this frame, would carry the hero over an edge
 * with more than ROLL_DROP of fall under it. `down(x, y, z, max)` is how far below a point solid ground is, or `max`.
 */
export function rollOverEdge(down: (x: number, y: number, z: number, max: number) => number, x: number, y: number, z: number, dx: number, dz: number, step: number): boolean {
  const l = Math.hypot(dx, dz);
  if (l < 1e-6) return false;
  const ahead = step + ROLL_PROBE, ax = x + (dx / l) * ahead, az = z + (dz / l) * ahead;
  const max = ROLL_DROP + 0.5;
  return down(ax, y + 0.5, az, max) >= max - 1e-3;
}
