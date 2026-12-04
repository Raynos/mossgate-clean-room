// The maths of the fight shot and of the warnings at the screen's edge, pure.
import { EDGE_LEAD } from './combat/blowclock';

/** How much a foe pulls the shot toward itself: near ones, big ones and ones about to strike count for more. */
export function weigh(dist: number, big: boolean, striking: boolean): number {
  return ((big ? 3 : 1) * (striking ? 2 : 1)) / (1 + dist * 0.15);
}

/** The boom length (metres) that holds the hero and a foe this far off and this big in one picture. */
export function fightNeed(dist: number, height: number, radius: number): number {
  return dist * 0.55 + height * 1.6 + radius * 2;
}

/**
 * How much longer than the travel boom the fight wants it: 1 for a mossling at arm's length,
 * up to 1.7 for something the size of Old Hush. `k` is 0..1 into the fight.
 */
export function fightDepth(need: number, depth: number, k: number): number {
  return 1 + k * Math.max(0, Math.min(0.7, need / depth - 0.75));
}

/** How far the look may stray from the fight before a touch camera eases back, in radians. A portrait screen sees a narrow slice. */
export function freeCone(portrait: boolean): number { return portrait ? 0.16 : 0.36; }

export interface ThreatIn {
  /** seconds until the blow lands */
  left: number;
  /** flat distance from the hero */
  dist: number;
  /** how far the blow reaches, from the foe's middle */
  reach: number;
  /** the foe on the screen, -1..1, and whether it is behind the lens */
  ndcX: number; ndcY: number; behind: boolean;
}

/** How long before a blow the warning shows (ROUND-1-CHECK Borrow 1: at least 0.6 s). */
export const WARN = EDGE_LEAD;

/**
 * A warning for a blow that will land from outside the view: the angle round the screen
 * (0 right, pi/2 up) and 0..1 urgency, or null when the foe is in view, out of reach or not yet due.
 */
export function threatFor(t: ThreatIn): { angle: number; urgency: number } | null {
  if (t.left > WARN || t.left < 0) return null;
  if (t.dist > t.reach + 3) return null;
  const seen = !t.behind && Math.abs(t.ndcX) < 0.88 && t.ndcY > -0.92 && t.ndcY < 0.92;
  if (seen) return null;
  // behind the lens the projection is mirrored
  let x = t.behind ? -t.ndcX : t.ndcX, y = t.behind ? -t.ndcY : t.ndcY;
  // straight behind reads as "below": the blow comes from where the hero's back is
  if (t.behind && Math.abs(x) < 0.25) { x = x < 0 ? -0.25 : 0.25; y = Math.min(y, -0.6); }
  return { angle: Math.atan2(y, x), urgency: 1 - t.left / WARN };
}
