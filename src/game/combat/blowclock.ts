// When a foe's blow will land on the hero: for the marks at the screen's edge
// (fightcam.ts) and for the lead an off-screen quick blow waits out before its
// wind-up (world.ts startAttack). ROUND-1-CHECK Borrow 1: every blow from a foe
// off the screen is preceded by an edge mark for at least 0.6 s.
import { isRangedShape, type AttackSpec } from './kinds';
import type { Enemy, Projectile } from './types';

/** Seconds an edge mark shows before the blow it warns of lands: the 0.6 s asked, and a few frames to spare. */
export const EDGE_LEAD = 0.65;

/** On the screen, by normalised device coordinates (the edge marks' own test, fightshot.ts threatFor). */
export function inView(ndcX: number, ndcY: number, behind: boolean): boolean {
  return !behind && Math.abs(ndcX) < 0.88 && ndcY > -0.92 && ndcY < 0.92;
}

/** How far a blow reaches from the foe's middle, metres: a shot as far as it is thrown. */
export function blowReach(a: AttackSpec, radius: number): number {
  return isRangedShape(a.shape) && a.shape !== 'beam' ? a.maxDist ?? 12 : (a.range ?? a.radius ?? 2) + radius;
}

/**
 * Seconds until a foe's blow lands on a hero `dist` metres off (flat), or null when none is on its way:
 * the rest of the wind-up (and of the lead it waits out first), a lunge's run, a leap's flight, a shot's.
 */
export function blowLeft(e: Enemy, dist: number): number | null {
  const a = e.attack as AttackSpec | null;
  if (!a || a.dmg <= 0) return null;
  const d = Math.max(0, dist - e.radius);
  const shot = isRangedShape(a.shape) && a.shape !== 'beam';
  // a shot leaves from the foe's front and lands as it touches the hero's edge
  const far = Math.max(0, d - 1);
  const fly = shot ? (a.shape === 'lob' ? Math.max(0.6, far / (a.speed ?? 12)) : far / (a.speed ?? 12)) : 0;
  // a lunge closes at its own speed; it lands on reaching the hero, or not at all
  const run = a.shape === 'lunge' ? Math.max(0, d - (a.width ?? 0.6) - 0.34) / ((a.range ?? 4) / Math.max(0.05, a.active)) : 0;
  if (e.state === 'windup') return Math.max(0, -e.stateT) + a.windup * (1 - e.attackT) + (a.leap ? a.active : 0) + run + fly;
  if (e.state !== 'attack') return null;
  const rest = Math.max(0, a.active - e.stateT);
  // under way: a lunge's run, a leap's flight, a swing's or a ring's active frames; a shot leaves the hand as
  // they start, so its flight is all that is left (and shotLeft takes it from there)
  return a.shape === 'lunge' ? Math.min(rest, run) : shot ? fly : rest;
}

/** Seconds until a foe's shot reaches a hero at (x, z), or null when it is spent or going by. */
export function shotLeft(s: Projectile, x: number, z: number): number | null {
  if (!s.alive || s.friendly) return null;
  const v = Math.hypot(s.vx, s.vz);
  if (v < 0.1) return null;
  const dx = x - s.x, dz = z - s.z;
  const along = (dx * s.vx + dz * s.vz) / v;
  if (along <= 0 || Math.abs(dx * s.vz - dz * s.vx) / v > 2.5) return null;
  // it lands as it touches the hero's edge
  return Math.max(0, along - s.radius - 0.4) / v;
}
