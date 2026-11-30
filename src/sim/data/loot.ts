// Drop tables. Acorns from kills are rolled from enemyStats().acorns by the Sim.
import type { EnemyTier } from '../../core/events';
import { ENEMIES, type EnemyId, type OddmentId } from '../../data/roster';
import { mobAcorns } from '../rules';
import type { ConsumableId } from './items';

export interface ItemStack {
  item: string;
  count: number;
}

const pick = <T>(list: readonly T[], rng: () => number): T => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];

function add(out: ItemStack[], item: string, count = 1): void {
  const s = out.find((x) => x.item === item);
  if (s) s.count += count;
  else out.push({ item, count });
}

function oddmentOf(k: EnemyId, rng: () => number): OddmentId {
  const drops = ENEMIES[k].drops as readonly OddmentId[];
  // The first listed drop is the common one.
  return rng() < 0.65 ? drops[0] : drops[1];
}

/** A food drop that stays useful at the given level. */
export function foodFor(level: number, rng: () => number): ConsumableId {
  const r = rng();
  if (r < 0.12) return 'thistle_seed';
  if (r < 0.22) return 'lamp_oil';
  if (level < 8) return 'honey_cake';
  if (level < 14) return 'mushroom_pasty';
  return 'blackberry_tart';
}

/** Uncommon treasure for elites, bosses and barrow chests. */
export function treasureFor(level: number, rng: () => number): OddmentId {
  const pool: OddmentId[] = level < 8 ? ['boar_tusk', 'river_pearl'] : level < 15 ? ['river_pearl', 'bright_button', 'boar_tusk'] : ['bright_button', 'night_thread'];
  return pick(pool, rng);
}

export function rollDrops(k: EnemyId, level: number, tier: EnemyTier, rng: () => number): ItemStack[] {
  const out: ItemStack[] = [];
  switch (tier) {
    case 'normal':
      if (rng() < 0.55) add(out, oddmentOf(k, rng));
      if (rng() < 0.05) add(out, foodFor(level, rng));
      break;
    case 'rare':
      add(out, oddmentOf(k, rng));
      if (rng() < 0.5) add(out, oddmentOf(k, rng));
      if (rng() < 0.2) add(out, foodFor(level, rng));
      break;
    case 'elite': {
      const n = 2 + (rng() < 0.5 ? 1 : 0);
      for (let i = 0; i < n; i++) add(out, oddmentOf(k, rng));
      add(out, foodFor(level, rng));
      if (rng() < 0.3) add(out, treasureFor(level, rng));
      break;
    }
    case 'boss': {
      const n = 4 + Math.floor(rng() * 2);
      for (let i = 0; i < n; i++) add(out, oddmentOf(k, rng));
      add(out, foodFor(level, rng));
      add(out, foodFor(level, rng));
      add(out, treasureFor(level, rng));
      if (rng() < 0.5) add(out, 'ember_tea');
      break;
    }
  }
  return out;
}

/** Enemy kinds whose band is nearest the given level, for zone-flavoured chest loot. */
export function kindsNearLevel(level: number): EnemyId[] {
  const kinds = Object.keys(ENEMIES) as EnemyId[];
  const dist = (k: EnemyId): number => {
    const [lo, hi] = ENEMIES[k].band;
    return level < lo ? lo - level : level > hi ? level - hi : 0;
  };
  const best = Math.min(...kinds.map(dist));
  return kinds.filter((k) => dist(k) === best);
}

export interface ChestLoot {
  acorns: number;
  items: ItemStack[];
}

export function rollChest(tier: 'coffer' | 'barrow', bandLevel: number, rng: () => number): ChestLoot {
  const kinds = kindsNearLevel(bandLevel);
  const items: ItemStack[] = [];
  const base = mobAcorns(bandLevel);
  if (tier === 'coffer') {
    // A mossy coffer is worth about three kills.
    const acorns = Math.round(base * (2.5 + rng() * 1.5));
    for (let i = 0; i < 2; i++) add(items, oddmentOf(pick(kinds, rng), rng));
    if (rng() < 0.4) add(items, foodFor(bandLevel, rng));
    if (rng() < 0.12) add(items, 'thistle_seed');
    if (rng() < 0.08) add(items, 'boar_tusk');
    return { acorns, items };
  }
  // A barrow chest is worth about eight kills and always has something good.
  const acorns = Math.round(base * (6 + rng() * 3));
  const n = 3 + (rng() < 0.5 ? 1 : 0);
  for (let i = 0; i < n; i++) add(items, oddmentOf(pick(kinds, rng), rng));
  add(items, foodFor(bandLevel, rng));
  if (rng() < 0.3) add(items, treasureFor(bandLevel, rng));
  if (rng() < 0.2) add(items, 'ember_tea');
  return { acorns, items };
}
