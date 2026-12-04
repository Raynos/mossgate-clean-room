// The arrow on the Unfinished Giant (PLAYTHROUGH-R1 problem 34). The climb is
// one walkable line from his boots to the crown (GIANT.route): the stair tower,
// the knee, the plank stair, the belt walk, the sleeve steps, the palm, the
// forearm, the arm scaffold, the shoulder, the stair past his ear. A goal up on
// him is pointed at a few metres ahead along that line from wherever you stand
// on it, so the arrow leads landing by landing and round every turn, instead
// of straight at the crown (or, for the climb's own step, at the boots).
type V = readonly [number, number, number] | readonly number[];
type P3 = { x: number; y: number; z: number };

/** How far ahead along the climb the arrow points (metres of walking). */
export const GIANT_LEAD = 8;
/** Off the line by more than this, you are not on the climb. */
const ON_LINE = 6;
/** A goal this near the line is up on the Giant. */
const GOAL_NEAR = 8;
/** On the quarry floor this near the boots, the arrow points at the boots first. */
const FOOT_NEAR = 70;

/** A corner this near counts as reached: the arrow looks on round it. */
const REACHED = 2.2;

/** Does the way bend at b (on the ground, by more than about 30 degrees)? */
function turns(a: V, b: V, c: V): boolean {
  const ux = b[0] - a[0], uz = b[2] - a[2], vx = c[0] - b[0], vz = c[2] - b[2];
  const lu = Math.hypot(ux, uz), lv = Math.hypot(vx, vz);
  if (lu < 0.3 || lv < 0.3) return lu + lv > 0.3 && Math.abs((b[1] - a[1]) - (c[1] - b[1])) > 0.5;
  return (ux * vx + uz * vz) / (lu * lv) < 0.86;
}

/** How far apart two points are, a metre up or down counted double (the flights of a stair are stacked). */
function gap(a: V, x: number, y: number, z: number): number {
  return Math.hypot(a[0] - x, (a[1] - y) * 2, a[2] - z);
}

function nearest(route: readonly V[], x: number, y: number, z: number): { i: number; d: number } {
  let i = 0, d = Infinity;
  for (let k = 0; k < route.length; k++) {
    const e = gap(route[k], x, y, z);
    if (e < d) { d = e; i = k; }
  }
  return { i, d };
}

/**
 * Where the arrow points for a hero at `from` whose goal is `to`, or null to
 * leave the arrow alone (the goal is not on the Giant, or the hero is far from
 * him).
 */
export function giantLead(route: readonly V[], from: P3, to: P3, lead = GIANT_LEAD): P3 | null {
  if (route.length < 2) return null;
  const goal = nearest(route, to.x, to.y, to.z);
  if (goal.d > GOAL_NEAR || goal.i === 0) return null;
  const at = nearest(route, from.x, from.y, from.z);
  const foot = route[0];
  if (at.d > ON_LINE) {
    // not on the climb: from the quarry floor round his feet, the way up starts at the boots
    const flat = Math.hypot(from.x - foot[0], from.z - foot[2]);
    const low = from.y < foot[1] + 4;
    return flat < FOOT_NEAR && low ? { x: foot[0], y: foot[1], z: foot[2] } : null;
  }
  // there (or past it): the goal itself
  if (at.i >= goal.i) return { x: to.x, y: to.y, z: to.z };
  // walk the line forward from where you stand, `lead` metres, never past the goal, and never round a turn
  // not yet reached: a straight line across a bend runs into the wall the bend goes round
  let left = lead;
  for (let k = at.i; k < goal.i; k++) {
    const a = route[k], b = route[k + 1];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (L >= left) {
      const t = L > 0 ? left / L : 1;
      return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, z: a[2] + (b[2] - a[2]) * t };
    }
    left -= L;
    const c = route[k + 2];
    if (k + 1 < goal.i && c && turns(a, b, c) && Math.hypot(b[0] - from.x, b[1] - from.y, b[2] - from.z) > REACHED) return { x: b[0], y: b[1], z: b[2] };
  }
  const g = route[goal.i];
  return { x: g[0], y: g[1], z: g[2] };
}
