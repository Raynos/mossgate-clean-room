// Which camp a kill objective's waypoint points at. The nearest camp of the
// kind, but not the rare's lonely hideout (unless the quest asks for the rare),
// not a camp a long way above the hero when a fairer one stands, and not the
// camp the hero has just emptied while its foes are still coming back.
import type { Camp } from './combat/types';

export interface CampSpec { kind: string; zone: string; rare: boolean }

/** `kind@zone`, either may be empty, `*` on the end for the rare's hideout. */
export function campSpec(spec: string): CampSpec {
  const rare = spec.endsWith('*');
  const [kind = '', zone = ''] = (rare ? spec.slice(0, -1) : spec).split('@');
  return { kind, zone, rare };
}

/** A camp this many levels over the hero counts as far further away than it is. */
const OVER = 2;
/** How much further: a fair camp up to this many times as far still wins. */
const OVER_COST = 4;
/** An emptied camp costs this many metres more (its foes are on their way back). */
const SPENT_COST = 160;

export interface CampPick { camp: Camp; y: number; under: boolean }

/**
 * The camp to point at. `y` gives a camp's ground (surface or cave floor), `live` how many of its foes
 * stand now (null when it is too far away to know), `level` the hero's.
 */
export function pickCamp(
  lists: readonly { camps: readonly Camp[]; under: boolean }[],
  spec: CampSpec,
  at: { x: number; y: number; z: number },
  level: number,
  y: (c: Camp, under: boolean) => number,
  live: (c: Camp, under: boolean) => number | null,
  rares = spec.rare,
): CampPick | null {
  let best: CampPick | null = null, bd = Infinity;
  for (const { camps, under } of lists) {
    for (const c of camps) {
      const isRare = c.id.includes('_rare_');
      if ((spec.kind && c.kind !== spec.kind) || (spec.zone && c.zone !== spec.zone) || (spec.rare && !isRare) || (!rares && isRare)) continue;
      const cy = y(c, under);
      let d = Math.hypot(c.x - at.x, c.z - at.z) + Math.abs(cy - at.y) * 3;
      if (c.level > level + OVER) d *= OVER_COST;
      if (live(c, under) === 0) d += SPENT_COST;
      if (d < bd) { bd = d; best = { camp: c, y: cy, under }; }
    }
  }
  // a kind found only in a rare's hideout: point there after all
  if (!best && !rares) return pickCamp(lists, spec, at, level, y, live, true);
  return best;
}
