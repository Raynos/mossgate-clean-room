// The answers a fight asks for, named the moment each first matters, so the
// hints-once tips (src/ui/tips.ts) can teach it once: a hard hide turning a
// light blow, mist shrugging off an unlit one, a bogle's riposte, a foe left
// open after its big blow missed.

import type { EnemyId } from '../../data/roster';
import type { HitStrength } from './types';
import { KINDS } from './kinds';

export type Lesson = 'hide' | 'mist' | 'riposte' | 'open';

/** Seconds a lesson stays the fact of the moment once it is seen. */
export const LESSON_SECONDS = 5;

/** A melee blow of the hero's landed: which answer, if any, it shows was needed. */
export function lessonFromHit(kind: EnemyId, h: { strength: HitStrength; onFire: boolean; ranged: boolean; exposed: boolean }): Lesson | null {
  if (h.ranged || h.exposed) return null;
  const p = KINDS[kind];
  if (!p) return null;
  if (p.mist && !h.onFire) return 'mist';
  // a turned blow: the bogle's riposte teaches itself as it starts, the rest is the hide
  if (h.strength === 'block' && (p.hide ?? 0) > 0 && !p.riposte) return 'hide';
  return null;
}

/** A foe starts a blow: a riposte is the bogle's answer to a light blow. */
export function lessonFromWindup(kind: EnemyId, attackId: string): Lesson | null {
  const p = KINDS[kind];
  return p?.riposte && p.riposte === attackId ? 'riposte' : null;
}

/** A foe near the hero stands open after its missed big blow. */
export function lessonFromOpen(exposed: boolean, aggro: boolean, dist: number): Lesson | null {
  return exposed && aggro && dist < 8 ? 'open' : null;
}
