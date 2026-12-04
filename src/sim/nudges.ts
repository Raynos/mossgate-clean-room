// Nudges toward the shops (PLAYTHROUGH-R1 problems 54 and 55): nothing in the story sends you to Maeve for
// upgrades or to Osier for a bigger basket, so at level 20 a player held 13,000 acorns, a +2 axe and the
// 12-slot Satchel. Each nudge speaks once for the save, the first time it is true, then retires (a `nudge:<id>`
// flag). A player who has already found the shop (bought a basket, raised a weapon) never hears it.
import { WEAPONS, type WeaponId } from '../data/roster';
import { PACK_TIERS } from './data/shops';
import type { Sim } from './sim';

export type NudgeId = 'osier' | 'maeve';
export const NUDGES: readonly NudgeId[] = ['osier', 'maeve'];
export const nudgeFlag = (id: NudgeId): string => `nudge:${id}`;

/** The owned weapons in the order a nudge names them: the one in hand first, then the bow side, then the rest. */
function weaponsByUse(sim: Sim): WeaponId[] {
  const s = sim.state, own = Object.keys(s.weapons) as WeaponId[];
  const first = [s.equipped.melee, s.equipped.ranged].filter((w): w is WeaponId => !!w && own.includes(w));
  return [...first, ...own.filter((w) => !first.includes(w))];
}

/** What the nudge says now, or null when it is not the moment. */
export function nudgeText(id: NudgeId, sim: Sim): string | null {
  const s = sim.state;
  if (id === 'osier') {
    const next = PACK_TIERS[s.packTier + 1];
    if (!next || s.pack.length < sim.packSlots()) return null;
    if (sim.level() < next.minLevel || s.acorns < next.acorns) return null;
    return `Your pack is full. Osier in the Hollow weaves a ${next.name}: ${next.slots} slots for ${next.acorns} acorns.`;
  }
  for (const w of weaponsByUse(sim)) {
    const cost = sim.nextUpgradeCost(w);
    if (!cost || sim.level() < cost.minLevel || !sim.canAfford(cost)) continue;
    return `Cinder Maeve in the Hollow can raise your ${WEAPONS[w].name} to +${(s.weapons[w] ?? 0) + 1}. You have the acorns and the drops.`;
  }
  return null;
}

/** The player already knows the shop: the nudge retires unheard. */
export function nudgeKnown(id: NudgeId, sim: Sim): boolean {
  const s = sim.state;
  return id === 'osier' ? s.packTier > 0 : Object.values(s.weapons).some((t) => (t ?? 0) > 0);
}

/**
 * One check: retire what is known, and return the first nudge due (its flag is set: it never speaks again).
 */
export function nudgeStep(sim: Sim): { id: NudgeId; text: string } | null {
  const flags = sim.state.flags;
  for (const id of NUDGES) {
    const f = nudgeFlag(id);
    if (flags.includes(f)) continue;
    if (nudgeKnown(id, sim)) { flags.push(f); continue; }
    const text = nudgeText(id, sim);
    if (text) { flags.push(f); return { id, text }; }
  }
  return null;
}
