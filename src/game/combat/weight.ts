// Hit weight, the rule side: how hard each landed blow is, and a suggested
// hit-pause, so whoever draws it does not have to guess. CombatWorld puts the
// answer on every enemyHit and playerHit event.
import type { EnemyTier } from '../../core/events';
import type { HitStrength } from './types';

/** Suggested hit-pause in milliseconds. */
export const PAUSE_MS = {
  light: 50,
  /** a light shot from the sling or the bow */
  lightRanged: 20,
  heavy: 90,
  stagger: 120,
  /** the blow glanced off a guard: a short, dull stop */
  block: 35,
  kill: { normal: 80, rare: 110, elite: 180, boss: 260 } as Record<EnemyTier, number>,
  /** a blow on the hero */
  hurt: 45,
  hurtHeavy: 90,
  /** the hero slipped a blow in the i-frames */
  dodge: 50,
} as const;

/** A blow that does less than this share of its full damage reads as blocked. */
export const BLOCK_BELOW = 0.6;

export interface EnemyHitFacts {
  killed: boolean;
  staggered: boolean;
  heavy: boolean;
  skill: boolean;
  ranged: boolean;
  /** share of the blow's full damage that got through (guards, hides, cloaks) */
  through: number;
  /** a burn tick, not a blow */
  burn?: boolean;
  tier: EnemyTier;
}

/** How hard a landed blow on an enemy is, and its suggested pause. */
export function enemyHitWeight(f: EnemyHitFacts): { strength: HitStrength; pause: number } {
  if (f.killed) return { strength: 'kill', pause: PAUSE_MS.kill[f.tier] };
  if (f.burn) return { strength: 'light', pause: 0 };
  if (f.staggered) return { strength: 'stagger', pause: PAUSE_MS.stagger };
  if (f.through < BLOCK_BELOW) return { strength: 'block', pause: PAUSE_MS.block };
  if (f.heavy || f.skill) return { strength: 'heavy', pause: PAUSE_MS.heavy };
  return { strength: 'light', pause: f.ranged ? PAUSE_MS.lightRanged : PAUSE_MS.light };
}

/** A blow on the hero is heavy when it takes more than this share of their health, or was telegraphed on the ground. */
export const HEAVY_HURT = 0.13;

export function playerHitWeight(amount: number, maxHp: number, marked: boolean): { strength: 'heavy' | 'light'; pause: number } {
  const heavy = amount > maxHp * HEAVY_HURT || marked;
  return heavy ? { strength: 'heavy', pause: PAUSE_MS.hurtHeavy } : { strength: 'light', pause: PAUSE_MS.hurt };
}

/**
 * The hero's swing holds its contact pose this many seconds of play after a blow that lands, on top of the
 * hit-pause (CRITIC-R1 A3: two more frames at 60 fps). A miss holds nothing.
 */
export const CONTACT_HOLD = 2 / 60;

/** One step of the hero's swing clock: while `hold` lasts the swing stands still, then runs on with what is left of dt. */
export function swingClock(t: number, hold: number, dt: number): { t: number; hold: number } {
  if (hold <= 0) return { t: t + dt, hold: 0 };
  if (dt <= hold) return { t, hold: hold - dt };
  return { t: t + dt - hold, hold: 0 };
}
