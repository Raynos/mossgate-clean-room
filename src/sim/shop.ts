// Turns the price tables into a live stock list for one shop, given the save.
import { COLLECTIBLES, WEAPONS, type CollectibleId, type OddmentId, type WeaponId } from '../data/roster';
import { itemDef, TRINKETS, type Rarity } from './data/items';
import {
  GOODS, KILN_TIERS, kilnCost, PACK_TIERS, TRINKET_STOCK, WEAPON_PRICES, trinketCost, upgradeCost,
  type Cost, type ShopNpc,
} from './data/shops';
import { WEAPON_DATA, WEAPON_TIER_MAX } from './data/weapons';
import type { SaveData } from './state';

export type ShopEntryType = 'weapon' | 'goods' | 'upgrade' | 'kiln' | 'pack' | 'trinket';

export interface ShopEntry {
  /** Pass to Sim.buy(npc, id). Weapon/item/trinket id, `upgrade:<weapon>`, `kiln` or `pack`. */
  id: string;
  type: ShopEntryType;
  name: string;
  blurb: string;
  rarity: Rarity;
  /** Acorn part of the cost (0 for Tuft's trinkets). */
  price: number;
  cost: Cost;
  costText: string;
  affordable: boolean;
  /** Why it cannot be bought yet (level, owned, maxed). Absent when buyable. */
  locked?: string;
  owned?: boolean;
}

export interface ShopView {
  readonly state: SaveData;
  countItem(item: string): number;
  collectibleBalance(kind: CollectibleId): number;
}

export function canAfford(view: ShopView, cost: Cost): boolean {
  if (view.state.acorns < cost.acorns) return false;
  for (const [id, n] of Object.entries(cost.items ?? {}) as [OddmentId, number][]) if (view.countItem(id) < n) return false;
  for (const [id, n] of Object.entries(cost.collectibles ?? {}) as [CollectibleId, number][]) if (view.collectibleBalance(id) < n) return false;
  return true;
}

export function costText(cost: Cost): string {
  const parts: string[] = [];
  if (cost.acorns > 0) parts.push(`${cost.acorns} acorns`);
  for (const [id, n] of Object.entries(cost.items ?? {})) parts.push(`${n} ${itemDef(id).name}`);
  for (const [id, n] of Object.entries(cost.collectibles ?? {}) as [CollectibleId, number][]) parts.push(`${n} ${COLLECTIBLES[id].name}`);
  return parts.join(' · ') || 'Free';
}

function entry(view: ShopView, e: Omit<ShopEntry, 'affordable' | 'costText' | 'price'>): ShopEntry {
  return { ...e, price: e.cost.acorns, costText: costText(e.cost), affordable: canAfford(view, e.cost) };
}

const levelLock = (level: number, need: number): string | undefined => (level < need ? `Reach level ${need}` : undefined);

export function buildStock(view: ShopView, npc: ShopNpc): ShopEntry[] {
  const s = view.state;
  switch (npc) {
    case 'marigold': {
      const weapons = (Object.keys(WEAPONS) as WeaponId[]).filter((w) => w !== 'staff').map((w) => {
        const owned = w in s.weapons;
        return entry(view, {
          id: w, type: 'weapon', name: WEAPONS[w].name, blurb: WEAPONS[w].blurb, rarity: 'rare',
          cost: { acorns: WEAPON_PRICES[w] }, owned,
          locked: owned ? 'Already yours' : levelLock(s.level, WEAPONS[w].unlock),
        });
      });
      return [...weapons, ...goods(view, npc)];
    }
    case 'dunmow':
    case 'glim':
      return goods(view, npc);
    case 'maeve': {
      const ups = (Object.keys(s.weapons) as WeaponId[]).map((w) => {
        const tier = s.weapons[w] ?? 0;
        if (tier >= WEAPON_TIER_MAX) {
          return entry(view, { id: `upgrade:${w}`, type: 'upgrade', name: `${WEAPONS[w].name} +${tier}`, blurb: 'Fully upgraded.', rarity: 'epic', cost: { acorns: 0 }, locked: 'Fully upgraded' });
        }
        const c = upgradeCost(w, tier + 1, s.level);
        return entry(view, {
          id: `upgrade:${w}`, type: 'upgrade', name: `${WEAPONS[w].name} +${tier + 1}`,
          blurb: `+12% damage on every ${WEAPON_DATA[w].kind === 'melee' ? 'swing' : 'shot'}.`, rarity: tier + 1 >= 4 ? 'epic' : 'rare',
          cost: { acorns: c.acorns, items: c.items }, locked: levelLock(s.level, c.minLevel),
        });
      });
      const k = s.kilnTier;
      const kiln = k >= KILN_TIERS.length
        ? entry(view, { id: 'kiln', type: 'kiln', name: `Kiln at full heat`, blurb: 'Every weapon burns as hot as it can.', rarity: 'epic', cost: { acorns: 0 }, locked: 'Kiln at full heat' })
        : entry(view, {
          id: 'kiln', type: 'kiln', name: `Kiln tier ${k + 1}`, blurb: 'Every weapon burns hotter, and its flame lasts longer.', rarity: 'epic',
          cost: { acorns: KILN_TIERS[k].acorns, items: kilnCost(k + 1, s.level).items }, locked: levelLock(s.level, KILN_TIERS[k].minLevel),
        });
      return [kiln, ...ups];
    }
    case 'osier': {
      const next = PACK_TIERS[s.packTier + 1];
      if (!next) {
        return [entry(view, { id: 'pack', type: 'pack', name: PACK_TIERS[s.packTier].name, blurb: 'The biggest basket Osier makes.', rarity: 'epic', cost: { acorns: 0 }, locked: 'Biggest basket already' })];
      }
      return [entry(view, {
        id: 'pack', type: 'pack', name: next.name, blurb: `Holds ${next.slots} stacks (now ${PACK_TIERS[s.packTier].slots}).`,
        rarity: 'uncommon', cost: { acorns: next.acorns }, locked: levelLock(s.level, next.minLevel),
      })];
    }
    case 'tuft':
      return TRINKET_STOCK.map((t) => {
        const owned = s.trinkets.includes(t);
        return entry(view, {
          id: t, type: 'trinket', name: TRINKETS[t].name, blurb: TRINKETS[t].flavour, rarity: TRINKETS[t].rarity,
          cost: trinketCost(t), owned, locked: owned ? 'Already yours' : undefined,
        });
      });
  }
}

function goods(view: ShopView, npc: keyof typeof GOODS): ShopEntry[] {
  return GOODS[npc].map((g) => {
    const def = itemDef(g.id);
    return entry(view, {
      id: g.id, type: 'goods', name: def.name, blurb: def.flavour, rarity: def.rarity,
      cost: { acorns: g.acorns }, locked: levelLock(view.state.level, g.minLevel ?? 1),
    });
  });
}
