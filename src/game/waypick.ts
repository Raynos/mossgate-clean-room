// Which of a step's targets the arrow points at: the nearest thing you can do
// for it, a climb counting thrice (a cave floor under your feet is far). With a
// flame in hand a cold fire the step wants comes first: the flame is burning
// down, and a camp of foes will still be there afterwards.

export type At = { x: number; y: number; z: number };

/** a fire within this many metres per second of flame left is worth the walk */
const FLAME_REACH = 4;

export function pickTarget<T>(targets: readonly T[], locate: (t: T) => At | null, from: At, flame: number, isFire: (t: T) => boolean): T | null {
  let best: T | null = null, bd = Infinity;
  for (const t of targets) {
    const at = locate(t);
    if (!at) continue;
    let d = Math.hypot(at.x - from.x, at.z - from.z) + Math.abs(at.y - from.y) * 3;
    // (the reach is straight-line: a fire down in a pit is a short run with a flame, if a long climb back)
    if (flame > 0 && isFire(t) && Math.hypot(at.x - from.x, at.y - from.y, at.z - from.z) < flame * FLAME_REACH) d -= 1e6;
    if (d < bd) { bd = d; best = t; }
  }
  return best;
}
