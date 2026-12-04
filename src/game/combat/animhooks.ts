// What a creature's pose can be drawn against, beyond its state and stage:
// rule-side values that foes.ts puts on the creature anim input each frame.
//   lunge  0..1 through the windup of a leap or lunge (the toad's hop, the
//          hound's pounce), 0 otherwise: a throat that swells, haunches
//          that gather (CRITIC-R1 W4)
//   spent  1 as a spent window opens, falling to 0 as it shuts (Old Hush
//          after his ring), 0 otherwise (CRITIC-R1 W5)
//   rise   0 through a spent window until its last RISE_SECONDS, then 0..1
//          to the end: he lifts his head, the window is closing (CRITIC-R1
//          W5, fourth pass)
//   next   1 while this foe is the next to strike and winding up, 0.5 while
//          its blow is due, 0 otherwise (CombatWorld.nextStriker, M7)
import type { AttackSpec } from './kinds';
import type { Enemy } from './types';

export interface AnimHooks { lunge: number; spent: number; rise: number; next: number }

/** The last seconds of a spent window, in which `rise` climbs from 0 to 1. */
export const RISE_SECONDS = 0.5;

export function lungeOf(e: Enemy): number {
  const a = e.attack as AttackSpec | null;
  if (e.state !== 'windup' || !a || !(a.leap || a.shape === 'lunge')) return 0;
  return Math.min(1, Math.max(0, e.attackT));
}

export function spentOf(e: Enemy): number {
  const a = e.attack as AttackSpec | null;
  if (e.state !== 'recover' || !e.exposed || !a?.spent) return 0;
  return Math.min(1, Math.max(0, 1 - e.attackT));
}

export function riseOf(e: Enemy): number {
  const left = spentOf(e) * ((e.attack as AttackSpec | null)?.recover ?? 0);
  if (left <= 0 || left >= RISE_SECONDS) return 0;
  return Math.min(1, Math.max(0, 1 - left / RISE_SECONDS));
}

export function animHooks(e: Enemy, next: { enemy: Enemy; winding: boolean } | null): AnimHooks {
  return { lunge: lungeOf(e), spent: spentOf(e), rise: riseOf(e), next: next && next.enemy === e ? (next.winding ? 1 : 0.5) : 0 };
}
