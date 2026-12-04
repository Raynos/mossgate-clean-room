// The fairness floor, as rules: every blow that can hurt the hero has a tell a
// person can read and answer, and no single blow takes more than a fair share
// of a same-level hero's health. tells.test.ts holds every attack in the game
// to these numbers; docs/COMBAT.md quotes them.
import type { EnemyTier } from '../../core/events';
import { ELITES, ENEMIES, type EliteId, type EnemyId } from '../../data/roster';
import { ENEMY_KINDS, TIER_SCALARS } from '../../sim/rules';
import { BOSSES } from './bosses';
import { KINDS, TELL, type AttackSpec } from './kinds';

export { TELL };

/** One blow, as a share of a same-level hero's health, at most. */
export const BLOW_CAP: Record<EnemyTier, number> = { normal: 0.25, rare: 0.25, elite: 0.45, boss: 0.45 };

/** How hard a blow is next to a standard hit (a twelfth of an on-level hero), before tier: 1.3 or more is heavy. */
export function weight(kind: EnemyId, a: AttackSpec): number {
  return ENEMY_KINDS[kind].dmg * a.dmg;
}

/** A heavy blow or one that covers ground: it gets the longer tell. */
export function heavyOrArea(kind: EnemyId, a: AttackSpec): boolean {
  if (a.dmg <= 0) return false;
  return weight(kind, a) >= 1.3 || !!a.armored || !!a.marker || a.shape === 'slam' || a.shape === 'nova' || a.shape === 'lob' || a.shape === 'beam';
}

/** The shortest fair wind-up for this attack, thrown by this kind at this tier. */
export function tellFloor(kind: EnemyId, tier: EnemyTier, a: AttackSpec): number {
  if (a.dmg <= 0) return 0;
  let floor: number = tier === 'elite' || tier === 'boss' ? TELL.big : TELL.normal;
  if (heavyOrArea(kind, a)) floor = Math.max(floor, TELL.heavy);
  if (tier === 'boss' && (weight(kind, a) >= 1.3 || a.armored)) floor = Math.max(floor, TELL.bossBig);
  return floor;
}

const PROJ_R: Record<string, number> = { pebble: 0.15, arrow: 0.12, scatter: 0.12, rock: 0.35, spit: 0.3, wisp: 0.3, gust: 0.7, thorn: 0.15, spore: 0.3, hush: 0.35, ember: 0.2 };
const HERO_R = 0.34;

/**
 * How many pieces of one attack can land on one hero: the fan of a volley at
 * the closest distance it is thrown from; for a spread of lobs, the first plus
 * the share of the others whose circles can fall on the same spot.
 */
export function blowHits(a: AttackSpec): number {
  const n = Math.max(1, a.count ?? 1);
  if (n === 1) return 1;
  if (a.shape === 'volley') {
    const d = Math.max(2, a.minDist ?? 2);
    const size = 2 * Math.atan((HERO_R + (PROJ_R[a.projectile ?? 'pebble'] ?? 0.2)) / d);
    const spread = a.spread ?? 0.6;
    const gap = spread >= Math.PI * 2 - 0.01 ? (Math.PI * 2) / n : spread / (n - 1);
    return Math.min(n, Math.floor(size / gap) + 1);
  }
  if (a.shape === 'lob') {
    const spread = a.spread ?? 3, reach = (a.radius ?? 2) + HERO_R;
    const p = Math.min(1, Math.max(0, (reach / spread - 0.4) / 0.6));
    return 1 + (n - 1) * p;
  }
  return 1;
}

/** One blow of this attack as a share of a same-level hero's health (no armour). */
export function blowShare(kind: EnemyId, tier: EnemyTier, a: AttackSpec): number {
  // enemy base damage is a twelfth of an on-level hero's health
  return (ENEMY_KINDS[kind].dmg * TIER_SCALARS[tier].dmg * a.dmg * blowHits(a)) / 12;
}

export interface Blow {
  /** who throws it: a kind, a kind's rare, or an elite */
  who: string;
  kind: EnemyId;
  tier: EnemyTier;
  elite: EliteId | null;
  a: AttackSpec;
}

/** Every attack in the game that deals damage, with who throws it. */
export function everyBlow(): Blow[] {
  const out: Blow[] = [];
  for (const kind of Object.keys(ENEMIES) as EnemyId[]) {
    const k = KINDS[kind];
    for (const a of k.attacks) if (a.dmg > 0) out.push({ who: kind, kind, tier: 'normal', elite: null, a });
    for (const a of [...k.attacks, k.rare]) if (a.dmg > 0) out.push({ who: `${kind} (rare)`, kind, tier: 'rare', elite: null, a });
  }
  for (const id of Object.keys(BOSSES) as EliteId[]) {
    const b = BOSSES[id];
    for (const a of b.attacks) if (a.dmg > 0) out.push({ who: id, kind: ELITES[id].kind, tier: b.tier, elite: id, a });
  }
  return out;
}

/** The blows an attack chains into (feints and pounces with `next`), itself first. */
export function chainOf(list: AttackSpec[], a: AttackSpec): AttackSpec[] {
  const out = [a];
  let cur = a;
  while (cur.next && out.length < 6) {
    const n = list.find((x) => x.id === cur.next);
    if (!n) break;
    out.push(n);
    cur = n;
  }
  return out;
}
