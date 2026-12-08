// "Return to the road": anywhere out of a fight, the hero can be set back on
// the nearest road, facing along it, for the times the land has them stuck
// and the unstuck rule (player.ts) has not freed them. The menu calls
// `returnToRoad(game)`; it says why when it will not.
import { segDist } from '../core/math';
import { ROADS } from '../world/layout';
import type { Game } from './game';

/** Foes that have the hero in mind this close keep the road out of reach. */
export const FIGHT_RANGE = 30;
/** The menu's answer while a ride, a lift, a course or a scene holds the body and cannot let go of it. */
export const RIDING = 'Not now: you are on a ride.';

/** The nearest point on the middle of any road to (x, z), and the road's heading there. */
export function nearestRoad(x: number, z: number): { x: number; z: number; yaw: number; d: number } {
  let best = { x, z, yaw: 0, d: 1e9 };
  for (const r of ROADS) for (let i = 0; i < r.pts.length - 1; i++) {
    const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1];
    const [d, t] = segDist(x, z, ax, az, bx, bz);
    if (d < best.d) best = { x: ax + (bx - ax) * t, z: az + (bz - az) * t, yaw: Math.atan2(bx - ax, bz - az), d };
  }
  return best;
}

/** Put the hero on the nearest road; returns null when done, or the reason it was not. */
export function returnToRoad(g: Game): string | null {
  const p = g.player.pos;
  if (!g.player.alive) return 'Not now.';
  // (a ride would carry the hero straight back: the boar and a glide let go, anything else says so, unstuck.ts)
  if (g.player.override) g.travel?.release();
  if (g.player.override) return RIDING;
  for (const e of g.foes.combat.enemies) {
    if (e.state !== 'dead' && e.aggro && Math.hypot(e.x - p.x, e.z - p.z) < FIGHT_RANGE) return 'Not in the middle of a fight.';
  }
  const r = nearestRoad(p.x, p.z);
  // facing on along the road the way the hero was already facing, not back the way they came
  const yaw = Math.cos(r.yaw - g.player.yaw) >= 0 ? r.yaw : r.yaw + Math.PI;
  g.player.teleport(r.x, g.world.H.h(r.x, r.z) + 0.05, r.z, yaw);
  return null;
}
