// How much of a foe's guard (poise) a hero's blow breaks: one rule for the
// game's player and the test bots. world.strike() starts from the weapon's
// own numbers (a light's first-move stagger times power, the heavy's stagger,
// the skill's stagger); this works out the `poise` multiplier a strike passes
// so the total comes to the move's own stagger, once:
//  - a light: its move's stagger;
//  - a heavy: the heavy's stagger, scaled by how far it was charged;
//  - a skill: the skill's stagger, split over its hits like its damage.
import type { MoveDef, WeaponData } from '../../sim/data/weapons';

/** The `poise` multiplier for a PlayerStrike, given what world.strike() starts from. */
export function strikePoise(d: WeaponData, kind: 'light' | 'heavy' | 'skill', move: MoveDef, power: number): number {
  if (kind === 'light') return move.stagger / Math.max(1e-3, d.light[0].stagger * power);
  return power / Math.max(1e-3, move.mult);
}
